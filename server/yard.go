// 院落：扫阶、晾巾、汲水、贴笺。
// 只在星落镇的院子边上停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气和茶席。
// 扫帚、井水和纸笺都不是物品，不进背包，也不跟采露、抛竿、衣橱共用任何计数。

package main

import "strings"

// wellWait 打完一桶要歇这么久。人不被钉在井边，步速也不读它。
const wellWait = 20000.0

// wellShow 旁边的人看见「井」的这一小会儿。
const wellShow = 8000.0

const sweepShow = 8000.0
const linenShow = 10000.0
const slipShow = 8000.0

// slipReadWait 读完墙上的一句要歇这么久。读完不算自己贴过。
const slipReadWait = 20000.0

// 院子上同时留着的痕迹。满了就等下一天，不挤掉别人的。
const sweepCap = 6
const linenCap = 6
const slipCap = 8

// 西南屋东阶。点在屋子外面，走路的碰撞半径站得下。
const stepX = 300.0
const stepY = 680.0
const stepNear = 72.0

// 东北屋南绳。巾晾在这里，不进衣橱。
const lineX = 1040.0
const lineY = 280.0
const lineNear = 72.0

// 西街井台。不在月光湖，也不在广场圈里。
const wellX = 280.0
const wellY = 280.0
const wellNear = 72.0

// 东南屋西墙。只能贴现成的一句。
const wallX = 880.0
const wallY = 680.0
const wallNear = 72.0

// yardCloths 只能晾现成的三条。不能自己写，也不改衣色和绦带。
var yardCloths = []M{
	{"id": "plain", "name": "素巾", "color": "#f4ead4", "text": "一条素巾，晾在绳上。"},
	{"id": "reed", "name": "芦巾", "color": "#d7e2c4", "text": "芦色的巾，风过才动一下。"},
	{"id": "tide", "name": "潮巾", "color": "#c5d5d8", "text": "潮色的巾，不进衣橱。"},
}

// yardSlips 只能贴现成的三句。自己写的话仍走驿站短信，短信不带东西。
var yardSlips = []M{
	{"id": "open", "text": "院门开着，进来坐。"},
	{"id": "step", "text": "阶扫过了，鞋上别带泥。"},
	{"id": "well", "text": "井水凉，巾还在绳上。"},
}

func clothByID(id string) M {
	for _, row := range yardCloths {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func slipByID(id string) M {
	for _, row := range yardSlips {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

// standingSlip 墙上没有好友的笺时，按时段给一句现成的。不改天气。
func standingSlip(period string) M {
	switch period {
	case "morning", "late":
		return slipByID("well")
	case "dusk", "night":
		return slipByID("open")
	default:
		return slipByID("step")
	}
}

func shownSweep(s M) string { return shownMark(s, "sweepUntil", "sweepWord", "扫") }
func shownLinen(s M) string { return shownMark(s, "linenUntil", "linenWord", "晾") }
func shownWell(s M) string  { return shownMark(s, "wellUntil", "wellWord", "井") }

// shownSlip 贴着的时候优先显示「笺」。只是在读，才显示「读」。
func shownSlip(s M) string {
	if word := shownMark(s, "slipUntil", "slipWord", "笺"); word != "" {
		return word
	}
	return shownMark(s, "slipHearUntil", "slipHearWord", "读")
}

func (a *App) yardBoard(key string) (M, []M) {
	raw := M{}
	if row := a.one("SELECT value FROM world_state WHERE key=?", key); row != nil {
		raw = obj(parse(str(row["value"])))
	}
	day := guildDay(now())
	if num(raw["day"]) != day {
		return M{"day": day}, []M{}
	}
	return raw, objects(raw["rows"])
}

func (a *App) writeYardBoard(key string, board M) {
	if a.one("SELECT key FROM world_state WHERE key=?", key) == nil {
		a.run("INSERT INTO world_state(key,value) VALUES(?,?)", key, js(board))
		return
	}
	a.run("UPDATE world_state SET value=? WHERE key=?", js(board), key)
}

func (a *App) sweepSpots() []M {
	_, rows := a.yardBoard("yard_sweeps")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) linenSpots() []M {
	_, rows := a.yardBoard("yard_linens")
	out := []M{}
	for _, row := range rows {
		cloth := clothByID(str(row["cloth"]))
		color, name := "#f4ead4", "素巾"
		if cloth != nil {
			color, name = str(cloth["color"]), str(cloth["name"])
		}
		out = append(out, M{
			"name": row["name"], "cloth": str(row["cloth"]), "clothName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

func (a *App) slipSpots() []M {
	_, rows := a.yardBoard("yard_slips")
	out := []M{}
	for _, row := range rows {
		line := slipByID(str(row["id"]))
		text := ""
		if line != nil {
			text = str(line["text"])
		}
		out = append(out, M{"name": row["name"], "id": str(row["id"]), "text": text, "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) nearYard(l *Live, x, y, near float64, far string) {
	check(dist(l.State, M{"x": x, "y": y}) <= near, far)
}

// sweepSteps 在西南屋的石阶上扫一下。一天一次。扫帚不进背包。
func (a *App) sweepSteps(id string) {
	l := a.laneLive(id, "切回冒险才能扫阶", "战斗里不能扫阶", "收了摊再扫", "交易时不能扫", "石阶只在星落镇")
	a.nearYard(l, stepX, stepY, stepNear, "再走近石阶")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["sweepDay"]) != day, "今天已经扫过了")
	board, rows := a.yardBoard("yard_sweeps")
	check(float64(len(rows)) < sweepCap, "石阶上的扫痕已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("yard_sweeps", board)
	row["sweepDay"] = day
	row["sweepN"] = num(row["sweepN"]) + 1
	a.writeFolio(id, row)
	l.State["sweepUntil"] = now() + sweepShow
	l.State["sweepWord"] = "扫"
	a.toast(id, "阶扫干净了。扫帚不进背包")
	a.notify(id)
}

// hangLinen 在东北屋的绳子上晾一条现成的巾。不改衣橱。
func (a *App) hangLinen(id, clothID string) {
	l := a.laneLive(id, "切回冒险才能晾巾", "战斗里不能晾巾", "收了摊再晾", "交易时不能晾", "晾绳只在星落镇")
	cloth := clothByID(clothID)
	check(cloth != nil, "没有这条巾")
	a.nearYard(l, lineX, lineY, lineNear, "再走近晾绳")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["clothDay"]) != day, "今天已经晾过一条")
	board, rows := a.yardBoard("yard_linens")
	check(float64(len(rows)) < linenCap, "绳子上的巾已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "cloth": str(cloth["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("yard_linens", board)
	row["clothDay"] = day
	row["clothN"] = num(row["clothN"]) + 1
	row["clothId"] = str(cloth["id"])
	a.writeFolio(id, row)
	l.State["linenUntil"] = now() + linenShow
	l.State["linenWord"] = "晾"
	a.toast(id, "晾上了"+str(cloth["name"])+"。衣橱没换")
	a.notify(id)
}

// drawWell 在西街井台打一桶。井水不进背包，也不改抛竿。
func (a *App) drawWell(id string) {
	l := a.laneLive(id, "切回冒险才能汲水", "战斗里不能汲水", "收了摊再打", "交易时不能打", "井台只在星落镇")
	a.nearYard(l, wellX, wellY, wellNear, "再走近井台")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "wellAt"), "桶还没放稳")
	next := t + wellWait
	row["wellAt"] = next
	row["wellN"] = num(row["wellN"]) + 1
	a.writeFolio(id, row)
	l.State["wellAt"] = next
	l.State["wellUntil"] = t + wellShow
	l.State["wellWord"] = "井"
	a.toast(id, "打了一桶。井水不进背包，步子也没变")
	a.notify(id)
}

// postSlip 在东南屋的墙上贴一句现成的话。不寄信，不留露芽。
func (a *App) postSlip(id, lineID string) {
	l := a.laneLive(id, "切回冒险才能贴笺", "战斗里不能贴笺", "收了摊再贴", "交易时不能贴", "墙笺只在星落镇")
	line := slipByID(lineID)
	check(line != nil, "没有这一句")
	a.nearYard(l, wallX, wallY, wallNear, "再走近墙边")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["slipDay"]) != day, "今天已经贴过一句")
	board, rows := a.yardBoard("yard_slips")
	check(float64(len(rows)) < slipCap, "墙上的笺已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "id": str(line["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("yard_slips", board)
	row["slipDay"] = day
	row["slipN"] = num(row["slipN"]) + 1
	row["slipId"] = str(line["id"])
	a.writeFolio(id, row)
	l.State["slipUntil"] = now() + slipShow
	l.State["slipWord"] = "笺"
	a.toast(id, "贴上了。不寄信，也不留露芽")
	a.notify(id)
}

// friendSlip 只读今天贴在墙上、而且已经是好友的那一张。陌生人的笺不当成听见。
func (a *App) friendSlip(id string) (string, M) {
	_, rows := a.yardBoard("yard_slips")
	for _, row := range rows {
		name := strings.TrimSpace(str(row["name"]))
		if name == "" {
			continue
		}
		p := a.one("SELECT id FROM players WHERE name=?", name)
		if p == nil || str(p["id"]) == id {
			continue
		}
		if !a.acceptedFriend(id, str(p["id"])) {
			continue
		}
		line := slipByID(str(row["id"]))
		if line == nil {
			continue
		}
		return name, line
	}
	return "", nil
}

// readSlip 读好友今天贴的，否则读墙上按时候排好的那句。不记成自己贴过。
func (a *App) readSlip(id string) {
	l := a.laneLive(id, "切回冒险才能读笺", "战斗里不能读笺", "收了摊再读", "交易时不能读", "读笺只在星落镇")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "slipReadAt"), "纸还没看完")
	name, line := a.friendSlip(id)
	if line == nil {
		line = standingSlip(a.period)
	}
	check(line != nil, "没有这一句")
	next := t + slipReadWait
	row["slipReadAt"] = next
	row["slipHeard"] = str(line["id"])
	a.writeFolio(id, row)
	l.State["slipReadAt"] = next
	l.State["slipHearUntil"] = t + slipShow
	l.State["slipHearWord"] = "读"
	var text string
	if name != "" {
		text = "看见" + name + "贴的：「" + str(line["text"]) + "」。"
	} else {
		text = "墙上写着：「" + str(line["text"]) + "」。"
	}
	a.toast(id, text)
	a.notify(id)
}

func yardSpot(x, y, near float64) M {
	return M{"x": x, "y": y, "near": near}
}

func (a *App) fillYard(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, sweeps := a.yardBoard("yard_sweeps")
	_, linens := a.yardBoard("yard_linens")
	_, slips := a.yardBoard("yard_slips")
	wellUntil := a.laneReadyAt(id, row, "wellAt")
	readUntil := a.laneReadyAt(id, row, "slipReadAt")
	s["yard"] = M{
		"sweep": M{
			"today": num(row["sweepDay"]) == day, "sat": num(row["sweepN"]),
			"count": len(sweeps), "cap": sweepCap, "rows": a.sweepSpots(),
			"spot": yardSpot(stepX, stepY, stepNear),
		},
		"linen": M{
			"today": num(row["clothDay"]) == day, "sat": num(row["clothN"]), "cloth": str(row["clothId"]),
			"cloths": yardCloths, "count": len(linens), "cap": linenCap, "rows": a.linenSpots(),
			"spot": yardSpot(lineX, lineY, lineNear),
		},
		"well": M{
			"until": wellUntil, "ready": now() >= wellUntil, "wait": wellWait, "sat": num(row["wellN"]),
			"spot": yardSpot(wellX, wellY, wellNear),
		},
		"slip": M{
			"today": num(row["slipDay"]) == day, "until": readUntil, "ready": now() >= readUntil,
			"wait": slipReadWait, "sat": num(row["slipN"]), "line": str(row["slipId"]), "heard": str(row["slipHeard"]),
			"lines": yardSlips, "count": len(slips), "cap": slipCap, "rows": a.slipSpots(),
			"spot": yardSpot(wallX, wallY, wallNear),
		},
	}
}
