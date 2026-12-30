// 扇庄：开扇、换面、拂扇、问扇。
// 只在星落镇、东北屋西侧的空地上停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场、星台和酒肆。
// 扇和面都不进背包，也不进衣橱。开扇不是起鸢。拂扇不扫阶，也不拂案，也不拂台，也不拂桌。问扇不进茶席，也不进师席。
// 茶席仍是原来那一张。师席仍在东北屋北边。星台仍在东北屋东侧。酒肆仍在北屋西侧。磨坊仍在东北屋西南。晾巾仍在东北屋南边。

package main

import "strings"

// swishWait 拂完一下要歇这么久。人不被钉在扇边，步速也不读它。
const swishWait = 20000.0

// swishShow 旁边的人看见「拂」的这一小会儿。
const swishShow = 8000.0

const spreadShow = 8000.0
const vaneShow = 8000.0
const fanWait = 20000.0
const fanShow = 8000.0

// 庄上同时留着的开痕和换上的面。满了就等下一天，不挤掉别人的。
const spreadCap = 6
const vaneCap = 6

// 扇架在东北屋西侧、屋子北头的空地上。从广场直线走得到，不穿屋子，也不在师席。
const spreadX = 916.0
const spreadY = 80.0
const spreadNear = 16.0

// 面案在扇架南边。面不进背包，也不进衣橱。
const vaneX = 916.0
const vaneY = 113.0
const vaneNear = 16.0

// 扇台在面案南边。拂扇不扫阶，也不拂案。
const swishX = 916.0
const swishY = 146.0
const swishNear = 16.0

// 问位在扇台南边。人要站在这里才能问。不进茶席，也不进师席。
const fanX = 916.0
const fanY = 179.0
const fanNear = 16.0

// fanVanes 只能换现成的三面。不能自己写，也不进背包。
var fanVanes = []M{
	{"id": "bamboo", "name": "竹扇", "color": "#d7e2c4", "text": "一面竹扇，停在案上。"},
	{"id": "cattail", "name": "蒲扇", "color": "#e2c48a", "text": "一面蒲扇，不进背包。"},
	{"id": "fold", "name": "折扇", "color": "#efe2c4", "text": "一面折扇，不是鸢。"},
}

// fanAlone 自己问这一庄。应句是写死的，不加金币。
var fanAlone = []M{
	{"id": "still", "text": "扇还开着。", "reply": "架不应。这一句已经问过了。"},
	{"id": "road", "text": "台还在，人先停一下。", "reply": "问过扇。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这扇。", "reply": "庄认这个停。不加金币。"},
}

// fanTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var fanTogether = []M{
	{"id": "share", "text": "一同在台边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一扇。"},
	{"id": "meet", "text": "人到了，先在扇庄见一面。"},
}

func fanVaneByID(id string) M {
	for _, row := range fanVanes {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func fanLine(id string, with bool) M {
	list := fanAlone
	if with {
		list = fanTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownSpread(s M) string { return shownMark(s, "spreadUntil", "spreadWord", "开") }
func shownVane(s M) string   { return shownMark(s, "vaneUntil", "vaneWord", "面") }
func shownSwish(s M) string  { return shownMark(s, "swishUntil", "swishWord", "拂") }
func shownFan(s M) string    { return shownMark(s, "fanUntil", "fanWord", "扇") }

func (a *App) spreadSpots() []M {
	_, rows := a.yardBoard("fan_spreads")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) vaneSpots() []M {
	_, rows := a.yardBoard("fan_vanes")
	out := []M{}
	for _, row := range rows {
		vane := fanVaneByID(str(row["vane"]))
		color, name := "#d7e2c4", "竹扇"
		if vane != nil {
			color, name = str(vane["color"]), str(vane["name"])
		}
		out = append(out, M{
			"name": row["name"], "vane": str(row["vane"]), "vaneName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// openFan 在扇架上开一面。一天一次。扇不进背包。
func (a *App) openFan(id string) {
	l := a.laneLive(id, "切回冒险才能开扇", "战斗里不能开扇", "收了摊再开", "交易时不能开", "扇庄只在星落镇")
	a.nearYard(l, spreadX, spreadY, spreadNear, "再走近扇架")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["spreadDay"]) != day, "今天已经开过扇")
	board, rows := a.yardBoard("fan_spreads")
	check(float64(len(rows)) < spreadCap, "架上的扇已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("fan_spreads", board)
	row["spreadDay"] = day
	row["spreadN"] = num(row["spreadN"]) + 1
	a.writeFolio(id, row)
	l.State["spreadUntil"] = now() + spreadShow
	l.State["spreadWord"] = "开"
	a.toast(id, "开过一面扇。扇不进背包")
	a.notify(id)
}

// setVane 在面案上换一面现成的扇。一天一次。面不进背包，也不进衣橱。
func (a *App) setVane(id, vaneID string) {
	l := a.laneLive(id, "切回冒险才能换面", "战斗里不能换面", "收了摊再换", "交易时不能换", "扇庄只在星落镇")
	vane := fanVaneByID(vaneID)
	check(vane != nil, "没有这一面")
	a.nearYard(l, vaneX, vaneY, vaneNear, "再走近面案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["vaneDay"]) != day, "今天已经换过面")
	board, rows := a.yardBoard("fan_vanes")
	check(float64(len(rows)) < vaneCap, "案上的面已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "vane": str(vane["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("fan_vanes", board)
	row["vaneDay"] = day
	row["vaneN"] = num(row["vaneN"]) + 1
	row["vaneId"] = str(vane["id"])
	a.writeFolio(id, row)
	l.State["vaneUntil"] = now() + vaneShow
	l.State["vaneWord"] = "面"
	a.toast(id, "换上了"+str(vane["name"])+"。面不进背包，也不进衣橱")
	a.notify(id)
}

// swishFan 在扇台上拂一下。歇 20 秒。不改步速，也不扫阶。
func (a *App) swishFan(id string) {
	l := a.laneLive(id, "切回冒险才能拂扇", "战斗里不能拂扇", "收了摊再拂", "交易时不能拂", "扇庄只在星落镇")
	a.nearYard(l, swishX, swishY, swishNear, "再走近扇台")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "swishAt"), "扇还没拂完")
	next := t + swishWait
	row["swishAt"] = next
	row["swishN"] = num(row["swishN"]) + 1
	a.writeFolio(id, row)
	l.State["swishAt"] = next
	l.State["swishUntil"] = t + swishShow
	l.State["swishWord"] = "拂"
	a.toast(id, "拂过一下扇。步子没变")
	a.notify(id)
}

func (a *App) markFan(l *Live, until, show float64) {
	l.State["fanAt"] = until
	l.State["fanUntil"] = show
	l.State["fanWord"] = "扇"
}

// askFan 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askFan(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问扇", "战斗里不能问扇", "收了摊再问", "交易时不能问", "问扇只在星落镇")
	a.nearYard(l, fanX, fanY, fanNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := fanLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "fanAt"), "扇还没问完")
	var other string
	var them *Live
	if name != "" {
		p := a.one("SELECT id,name FROM players WHERE name=?", name)
		check(p != nil, "找不到这个旅人")
		other = str(p["id"])
		check(other != id, "不能请自己")
		check(a.acceptedFriend(id, other), "先成为好友才能同问")
		them = a.live[other]
		check(them != nil && !truth(them.State["safe"]), "对方这会儿不在镇上")
		check(str(them.State["mapId"]) == laneTown, "对方不在星落镇")
		check(str(them.State["boutId"]) == "", "对方正在战斗")
		check(t >= a.laneReadyAt(other, a.folioRow(other), "fanAt"), "对方的扇还没问完")
		name = str(p["name"])
	}
	next := t + fanWait
	show := t + fanShow
	row["fanAt"] = next
	row["fanN"] = num(row["fanN"]) + 1
	row["fanLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markFan(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["fanAt"] = next
		themRow["fanN"] = num(themRow["fanN"]) + 1
		themRow["fanLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markFan(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在扇庄问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了扇。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillFan(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, spreads := a.yardBoard("fan_spreads")
	_, vanes := a.yardBoard("fan_vanes")
	swishUntil := a.laneReadyAt(id, row, "swishAt")
	fanUntil := a.laneReadyAt(id, row, "fanAt")
	s["fan"] = M{
		"spread": M{
			"today": num(row["spreadDay"]) == day, "sat": num(row["spreadN"]),
			"count": len(spreads), "cap": spreadCap, "rows": a.spreadSpots(),
			"spot": yardSpot(spreadX, spreadY, spreadNear),
		},
		"vane": M{
			"today": num(row["vaneDay"]) == day, "sat": num(row["vaneN"]), "vane": str(row["vaneId"]),
			"vanes": fanVanes, "count": len(vanes), "cap": vaneCap, "rows": a.vaneSpots(),
			"spot": yardSpot(vaneX, vaneY, vaneNear),
		},
		"swish": M{
			"until": swishUntil, "ready": now() >= swishUntil, "wait": swishWait, "sat": num(row["swishN"]),
			"spot": yardSpot(swishX, swishY, swishNear),
		},
		"ask": M{
			"until": fanUntil, "ready": now() >= fanUntil, "wait": fanWait,
			"sat": num(row["fanN"]), "line": str(row["fanLine"]),
			"alone": fanAlone, "with": fanTogether,
			"spot": yardSpot(fanX, fanY, fanNear),
		},
	}
}
