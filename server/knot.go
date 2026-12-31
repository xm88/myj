// 彩结摊：编结、换结、拂结、问结。
// 只在星落镇、西南屋西侧的空地上停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场、星台、酒肆、扇庄、花铺、伞铺、糕饼铺和糖画摊。
// 结都不进背包，也不进衣橱。编结不是穿针，也不是晾巾。拂结不扫阶，也不拂轮，也不拂板。问结不进茶席，也不进师席。
// 窑棚仍在西南屋南侧。扫阶仍在西南屋东边。糖画摊仍在东北屋北边东头。

package main

import "strings"

// frayWait 拂完一下要歇这么久。人不被钉在结边，步速也不读它。
const frayWait = 20000.0

// frayShow 旁边的人看见「拂」的这一小会儿。
const frayShow = 8000.0

const braidShow = 8000.0
const cordShow = 8000.0
const knotWait = 20000.0
const knotShow = 8000.0

// 摊上同时留着的编痕和换上的结。满了就等下一天，不挤掉别人的。
const braidCap = 6
const cordCap = 6

// 结架在西南屋西侧。从广场直线走得到，不穿屋子，也不在窑棚或石阶。
const braidX = 22.0
const braidY = 620.0
const braidNear = 8.0

// 结案在结架南边。结不进背包，也不进衣橱。
const cordX = 22.0
const cordY = 637.0
const cordNear = 8.0

// 结台在结案南边。拂结不扫阶，也不拂轮。
const frayX = 22.0
const frayY = 654.0
const frayNear = 8.0

// 问位在结台南边。人要站在这里才能问。不进茶席，也不进师席。
const knotX = 22.0
const knotY = 671.0
const knotNear = 8.0

// knotCords 只能换现成的三枚。不能自己写，也不进背包。
var knotCords = []M{
	{"id": "panchang", "name": "盘长", "color": "#d4786a", "text": "一枚盘长，停在案上。"},
	{"id": "ruyi", "name": "如意", "color": "#e2b15a", "text": "一枚如意，不进背包。"},
	{"id": "coin", "name": "双钱", "color": "#7eb0c9", "text": "一枚双钱，不是糖。"},
}

// knotAlone 自己问这一摊。应句是写死的，不加金币。
var knotAlone = []M{
	{"id": "still", "text": "结还系着。", "reply": "架不应。这一句已经问过了。"},
	{"id": "road", "text": "结还在，人先停一下。", "reply": "问过结。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这结。", "reply": "摊认这个停。不加金币。"},
}

// knotTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var knotTogether = []M{
	{"id": "share", "text": "一同在结边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一结。"},
	{"id": "meet", "text": "人到了，先在彩结摊见一面。"},
}

func knotCordByID(id string) M {
	for _, row := range knotCords {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func knotLine(id string, with bool) M {
	list := knotAlone
	if with {
		list = knotTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownBraid(s M) string { return shownMark(s, "braidUntil", "braidWord", "编") }
func shownCord(s M) string  { return shownMark(s, "cordUntil", "cordWord", "结") }
func shownFray(s M) string  { return shownMark(s, "frayUntil", "frayWord", "拂") }
func shownKnot(s M) string  { return shownMark(s, "knotUntil", "knotWord", "问") }

func (a *App) braidSpots() []M {
	_, rows := a.yardBoard("knot_braids")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) cordSpots() []M {
	_, rows := a.yardBoard("knot_cords")
	out := []M{}
	for _, row := range rows {
		cord := knotCordByID(str(row["cord"]))
		color, name := "#d4786a", "盘长"
		if cord != nil {
			color, name = str(cord["color"]), str(cord["name"])
		}
		out = append(out, M{
			"name": row["name"], "cord": str(row["cord"]), "cordName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// braidKnot 在结架上编一枚。一天一次。结不进背包。
func (a *App) braidKnot(id string) {
	l := a.laneLive(id, "切回冒险才能编结", "战斗里不能编结", "收了摊再编", "交易时不能编", "彩结摊只在星落镇")
	a.nearYard(l, braidX, braidY, braidNear, "再走近结架")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["braidDay"]) != day, "今天已经编过结")
	board, rows := a.yardBoard("knot_braids")
	check(float64(len(rows)) < braidCap, "架上的结已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("knot_braids", board)
	row["braidDay"] = day
	row["braidN"] = num(row["braidN"]) + 1
	a.writeFolio(id, row)
	l.State["braidUntil"] = now() + braidShow
	l.State["braidWord"] = "编"
	a.toast(id, "编过一枚结。结不进背包")
	a.notify(id)
}

// setCord 在结案上换一枚现成的结。一天一次。结不进背包，也不进衣橱。
func (a *App) setCord(id, cordID string) {
	l := a.laneLive(id, "切回冒险才能换结", "战斗里不能换结", "收了摊再换", "交易时不能换", "彩结摊只在星落镇")
	cord := knotCordByID(cordID)
	check(cord != nil, "没有这一枚")
	a.nearYard(l, cordX, cordY, cordNear, "再走近结案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["cordDay"]) != day, "今天已经换过结")
	board, rows := a.yardBoard("knot_cords")
	check(float64(len(rows)) < cordCap, "案上的结已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "cord": str(cord["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("knot_cords", board)
	row["cordDay"] = day
	row["cordN"] = num(row["cordN"]) + 1
	row["cordId"] = str(cord["id"])
	a.writeFolio(id, row)
	l.State["cordUntil"] = now() + cordShow
	l.State["cordWord"] = "结"
	a.toast(id, "换上了"+str(cord["name"])+"。结不进背包，也不进衣橱")
	a.notify(id)
}

// wipeFray 在结台上拂一下。歇 20 秒。不改步速，也不扫阶。
func (a *App) wipeFray(id string) {
	l := a.laneLive(id, "切回冒险才能拂结", "战斗里不能拂结", "收了摊再拂", "交易时不能拂", "彩结摊只在星落镇")
	a.nearYard(l, frayX, frayY, frayNear, "再走近结台")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "frayAt"), "结还没拂完")
	next := t + frayWait
	row["frayAt"] = next
	row["frayN"] = num(row["frayN"]) + 1
	a.writeFolio(id, row)
	l.State["frayAt"] = next
	l.State["frayUntil"] = t + frayShow
	l.State["frayWord"] = "拂"
	a.toast(id, "拂过一下结。步子没变")
	a.notify(id)
}

func (a *App) markKnot(l *Live, until, show float64) {
	l.State["knotAt"] = until
	l.State["knotUntil"] = show
	l.State["knotWord"] = "问"
}

// askKnot 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askKnot(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问结", "战斗里不能问结", "收了摊再问", "交易时不能问", "问结只在星落镇")
	a.nearYard(l, knotX, knotY, knotNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := knotLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "knotAt"), "结还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "knotAt"), "对方的结还没问完")
		name = str(p["name"])
	}
	next := t + knotWait
	show := t + knotShow
	row["knotAt"] = next
	row["knotN"] = num(row["knotN"]) + 1
	row["knotLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markKnot(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["knotAt"] = next
		themRow["knotN"] = num(themRow["knotN"]) + 1
		themRow["knotLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markKnot(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在彩结摊问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了结。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillKnot(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, braids := a.yardBoard("knot_braids")
	_, cords := a.yardBoard("knot_cords")
	frayUntil := a.laneReadyAt(id, row, "frayAt")
	knotUntil := a.laneReadyAt(id, row, "knotAt")
	s["knot"] = M{
		"braid": M{
			"today": num(row["braidDay"]) == day, "sat": num(row["braidN"]),
			"count": len(braids), "cap": braidCap, "rows": a.braidSpots(),
			"spot": yardSpot(braidX, braidY, braidNear),
		},
		"cord": M{
			"today": num(row["cordDay"]) == day, "sat": num(row["cordN"]), "cord": str(row["cordId"]),
			"cords": knotCords, "count": len(cords), "cap": cordCap, "rows": a.cordSpots(),
			"spot": yardSpot(cordX, cordY, cordNear),
		},
		"fray": M{
			"until": frayUntil, "ready": now() >= frayUntil, "wait": frayWait, "sat": num(row["frayN"]),
			"spot": yardSpot(frayX, frayY, frayNear),
		},
		"ask": M{
			"until": knotUntil, "ready": now() >= knotUntil, "wait": knotWait,
			"sat": num(row["knotN"]), "line": str(row["knotLine"]),
			"alone": knotAlone, "with": knotTogether,
			"spot": yardSpot(knotX, knotY, knotNear),
		},
	}
}
