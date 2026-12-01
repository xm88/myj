// 东塾：研墨、铺纸、拂案、问句。
// 只在星落镇东边的书案停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前和西圃。
// 墨和纸都不是物品，不进背包，也不跟采露、抛竿、贴笺、晾巾、上香、插枝共用任何计数。

package main

import "strings"

// deskWait 拂完一下要歇这么久。人不被钉在案边，步速也不读它。
const deskWait = 20000.0

// deskShow 旁边的人看见「案」的这一小会儿。
const deskShow = 8000.0

const inkShow = 8000.0
const sheetShow = 8000.0
const sayWait = 20000.0
const sayShow = 8000.0

// 案上同时留着的墨和纸。满了就等下一天，不挤掉别人的。
const inkCap = 6
const sheetCap = 6

// 墨案在镇东，东北屋南边、晾绳西边。不在晾绳、广场和香案上。
const inkX = 820.0
const inkY = 400.0
const inkNear = 56.0

// 纸案在墨案东边。纸不进背包，也不是墙笺。
const sheetX = 980.0
const sheetY = 400.0
const sheetNear = 56.0

// 书案在墨案南边。拂案不扫阶，也不拂叶。
const deskX = 820.0
const deskY = 540.0
const deskNear = 56.0

// 句位靠近东南屋北面。人要站在这里才能问。不在墙笺下，也不在圃边。
const sayX = 1000.0
const sayY = 540.0
const sayNear = 56.0

// eastSheets 只能铺现成的三张。不能自己写，也不进背包。
var eastSheets = []M{
	{"id": "bare", "name": "素纸", "color": "#f4ead4", "text": "一张素纸，铺在案上。"},
	{"id": "bamboo", "name": "竹纸", "color": "#e6d7a8", "text": "一张竹纸，不进背包。"},
	{"id": "reed", "name": "芦纸", "color": "#d7e2c4", "text": "一张芦纸，不是墙笺。"},
}

// sayAlone 自己问这一案。应句是写死的，不加金币。
var sayAlone = []M{
	{"id": "still", "text": "案上安静。", "reply": "墨不应。这一句已经问过了。"},
	{"id": "road", "text": "纸还在，人先停一下。", "reply": "问过句。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这案。", "reply": "塾认这个停。不加金币。"},
}

// sayTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var sayTogether = []M{
	{"id": "share", "text": "一同在案边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一句。"},
	{"id": "meet", "text": "人到了，先在东塾见一面。"},
}

func sheetByID(id string) M {
	for _, row := range eastSheets {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func sayLine(id string, with bool) M {
	list := sayAlone
	if with {
		list = sayTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownInk(s M) string   { return shownMark(s, "inkUntil", "inkWord", "墨") }
func shownSheet(s M) string { return shownMark(s, "sheetUntil", "sheetWord", "纸") }
func shownDesk(s M) string  { return shownMark(s, "deskUntil", "deskWord", "案") }
func shownSay(s M) string   { return shownMark(s, "sayUntil", "sayWord", "句") }

func (a *App) inkSpots() []M {
	_, rows := a.yardBoard("hall_inks")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) sheetSpots() []M {
	_, rows := a.yardBoard("hall_sheets")
	out := []M{}
	for _, row := range rows {
		sheet := sheetByID(str(row["sheet"]))
		color, name := "#f4ead4", "素纸"
		if sheet != nil {
			color, name = str(sheet["color"]), str(sheet["name"])
		}
		out = append(out, M{
			"name": row["name"], "sheet": str(row["sheet"]), "sheetName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// grindInk 在东塾墨案上研一下。一天一次。墨不进背包。
func (a *App) grindInk(id string) {
	l := a.laneLive(id, "切回冒险才能研墨", "战斗里不能研墨", "收了摊再研", "交易时不能研", "塾只在星落镇")
	a.nearYard(l, inkX, inkY, inkNear, "再走近墨案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["inkDay"]) != day, "今天已经研过墨")
	board, rows := a.yardBoard("hall_inks")
	check(float64(len(rows)) < inkCap, "案上的墨已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("hall_inks", board)
	row["inkDay"] = day
	row["inkN"] = num(row["inkN"]) + 1
	a.writeFolio(id, row)
	l.State["inkUntil"] = now() + inkShow
	l.State["inkWord"] = "墨"
	a.toast(id, "研过一池墨。墨不进背包")
	a.notify(id)
}

// laySheet 在纸案上铺一张现成的。一天一次。纸不进背包，也不是墙笺。
func (a *App) laySheet(id, sheetID string) {
	l := a.laneLive(id, "切回冒险才能铺纸", "战斗里不能铺纸", "收了摊再铺", "交易时不能铺", "塾只在星落镇")
	sheet := sheetByID(sheetID)
	check(sheet != nil, "没有这一张")
	a.nearYard(l, sheetX, sheetY, sheetNear, "再走近纸案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["sheetDay"]) != day, "今天已经铺过纸")
	board, rows := a.yardBoard("hall_sheets")
	check(float64(len(rows)) < sheetCap, "案上的纸已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "sheet": str(sheet["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("hall_sheets", board)
	row["sheetDay"] = day
	row["sheetN"] = num(row["sheetN"]) + 1
	row["sheetId"] = str(sheet["id"])
	a.writeFolio(id, row)
	l.State["sheetUntil"] = now() + sheetShow
	l.State["sheetWord"] = "纸"
	a.toast(id, "铺上了"+str(sheet["name"])+"。纸不进背包，也不是墙笺")
	a.notify(id)
}

// dustDesk 在书案上拂一下。歇 20 秒。不改步速，也不扫阶。
func (a *App) dustDesk(id string) {
	l := a.laneLive(id, "切回冒险才能拂案", "战斗里不能拂案", "收了摊再拂", "交易时不能拂", "案只在星落镇")
	a.nearYard(l, deskX, deskY, deskNear, "再走近书案")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "deskAt"), "案还没歇")
	next := t + deskWait
	row["deskAt"] = next
	row["deskN"] = num(row["deskN"]) + 1
	a.writeFolio(id, row)
	l.State["deskAt"] = next
	l.State["deskUntil"] = t + deskShow
	l.State["deskWord"] = "案"
	a.toast(id, "拂过一下案。步子没变")
	a.notify(id)
}

func (a *App) markSay(l *Live, until, show float64) {
	l.State["sayAt"] = until
	l.State["sayUntil"] = show
	l.State["sayWord"] = "句"
}

// askSay 在句位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askSay(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问句", "战斗里不能问句", "收了摊再问", "交易时不能问", "问句只在星落镇")
	a.nearYard(l, sayX, sayY, sayNear, "再走近句位")
	name = strings.TrimSpace(name)
	line := sayLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "sayAt"), "句还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "sayAt"), "对方的句还没问完")
		name = str(p["name"])
	}
	next := t + sayWait
	show := t + sayShow
	row["sayAt"] = next
	row["sayN"] = num(row["sayN"]) + 1
	row["sayLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markSay(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["sayAt"] = next
		themRow["sayN"] = num(themRow["sayN"]) + 1
		themRow["sayLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markSay(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在东塾问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了句。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillHall(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, inks := a.yardBoard("hall_inks")
	_, sheets := a.yardBoard("hall_sheets")
	deskUntil := a.laneReadyAt(id, row, "deskAt")
	sayUntil := a.laneReadyAt(id, row, "sayAt")
	s["hall"] = M{
		"ink": M{
			"today": num(row["inkDay"]) == day, "sat": num(row["inkN"]),
			"count": len(inks), "cap": inkCap, "rows": a.inkSpots(),
			"spot": yardSpot(inkX, inkY, inkNear),
		},
		"sheet": M{
			"today": num(row["sheetDay"]) == day, "sat": num(row["sheetN"]), "sheet": str(row["sheetId"]),
			"sheets": eastSheets, "count": len(sheets), "cap": sheetCap, "rows": a.sheetSpots(),
			"spot": yardSpot(sheetX, sheetY, sheetNear),
		},
		"desk": M{
			"until": deskUntil, "ready": now() >= deskUntil, "wait": deskWait, "sat": num(row["deskN"]),
			"spot": yardSpot(deskX, deskY, deskNear),
		},
		"say": M{
			"until": sayUntil, "ready": now() >= sayUntil, "wait": sayWait,
			"sat": num(row["sayN"]), "line": str(row["sayLine"]),
			"alone": sayAlone, "with": sayTogether,
			"spot": yardSpot(sayX, sayY, sayNear),
		},
	}
}
