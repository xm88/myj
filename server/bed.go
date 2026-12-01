// 西圃：培土、插枝、拂叶、问圃。
// 只在星落镇西边的土畦停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落和龛前。
// 土和枝都不是物品，不进背包，也不跟采露、抛竿、汲水、晾巾、上香共用任何计数。

package main

import "strings"

// leafWait 拂完一下要歇这么久。人不被钉在叶边，步速也不读它。
const leafWait = 20000.0

// leafShow 旁边的人看见「叶」的这一小会儿。
const leafShow = 8000.0

const soilShow = 8000.0
const twigShow = 8000.0
const plotWait = 20000.0
const plotShow = 8000.0

// 畦上同时留着的土和枝。满了就等下一天，不挤掉别人的。
const soilCap = 6
const twigCap = 6

// 土畦在镇西，广场西边、井台南边。不在石阶、井圈和广场圈里。
const soilX = 300.0
const soilY = 370.0
const soilNear = 56.0

// 枝畦在土畦东北。枝不进背包，也不是露芽。
const twigX = 450.0
const twigY = 250.0
const twigNear = 56.0

// 叶畦在土畦东边。拂叶不改细雨，也不喂雀。
const leafX = 440.0
const leafY = 380.0
const leafNear = 56.0

// 圃边靠近西北屋外。人要站在这里才能问。不在檐下，也不在香案前。
const plotX = 320.0
const plotY = 210.0
const plotNear = 56.0

// bedTwigs 只能插现成的三枝。不能自己写，也不进背包。
var bedTwigs = []M{
	{"id": "rush", "name": "芦枝", "color": "#d7e2c4", "text": "一枝芦，插在圃边。"},
	{"id": "bamboo", "name": "竹枝", "color": "#7f9a62", "text": "一枝竹，不进背包。"},
	{"id": "willow", "name": "柳枝", "color": "#c9a15a", "text": "一枝柳，不改步速。"},
}

// plotAlone 自己问这畦。应句是写死的，不加金币。
var plotAlone = []M{
	{"id": "still", "text": "圃里安静。", "reply": "土不应。这一句已经问过了。"},
	{"id": "road", "text": "叶还在，人先停一下。", "reply": "问过圃。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这畦。", "reply": "圃认这个停。不加金币。"},
}

// plotTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var plotTogether = []M{
	{"id": "share", "text": "一同在圃边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这畦。"},
	{"id": "meet", "text": "人到了，先在西圃见一面。"},
}

func twigByID(id string) M {
	for _, row := range bedTwigs {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func plotLine(id string, with bool) M {
	list := plotAlone
	if with {
		list = plotTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownSoil(s M) string { return shownMark(s, "soilUntil", "soilWord", "土") }
func shownTwig(s M) string { return shownMark(s, "twigUntil", "twigWord", "枝") }
func shownLeaf(s M) string { return shownMark(s, "leafUntil", "leafWord", "叶") }
func shownPlot(s M) string { return shownMark(s, "plotUntil", "plotWord", "圃") }

func (a *App) soilSpots() []M {
	_, rows := a.yardBoard("bed_soils")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) twigSpots() []M {
	_, rows := a.yardBoard("bed_twigs")
	out := []M{}
	for _, row := range rows {
		twig := twigByID(str(row["twig"]))
		color, name := "#d7e2c4", "芦枝"
		if twig != nil {
			color, name = str(twig["color"]), str(twig["name"])
		}
		out = append(out, M{
			"name": row["name"], "twig": str(row["twig"]), "twigName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// heapSoil 在西圃土畦上培一下。一天一次。土不进背包。
func (a *App) heapSoil(id string) {
	l := a.laneLive(id, "切回冒险才能培土", "战斗里不能培土", "收了摊再培", "交易时不能培", "圃只在星落镇")
	a.nearYard(l, soilX, soilY, soilNear, "再走近土畦")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["soilDay"]) != day, "今天已经培过土")
	board, rows := a.yardBoard("bed_soils")
	check(float64(len(rows)) < soilCap, "畦上的土已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("bed_soils", board)
	row["soilDay"] = day
	row["soilN"] = num(row["soilN"]) + 1
	a.writeFolio(id, row)
	l.State["soilUntil"] = now() + soilShow
	l.State["soilWord"] = "土"
	a.toast(id, "培过一畦土。土不进背包")
	a.notify(id)
}

// plantTwig 在枝畦上插一枝现成的。一天一次。枝不进背包，也不是露芽。
func (a *App) plantTwig(id, twigID string) {
	l := a.laneLive(id, "切回冒险才能插枝", "战斗里不能插枝", "收了摊再插", "交易时不能插", "圃只在星落镇")
	twig := twigByID(twigID)
	check(twig != nil, "没有这一枝")
	a.nearYard(l, twigX, twigY, twigNear, "再走近枝畦")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["twigDay"]) != day, "今天已经插过枝")
	board, rows := a.yardBoard("bed_twigs")
	check(float64(len(rows)) < twigCap, "畦上的枝已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "twig": str(twig["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("bed_twigs", board)
	row["twigDay"] = day
	row["twigN"] = num(row["twigN"]) + 1
	row["twigId"] = str(twig["id"])
	a.writeFolio(id, row)
	l.State["twigUntil"] = now() + twigShow
	l.State["twigWord"] = "枝"
	a.toast(id, "插上了"+str(twig["name"])+"。枝不进背包，也不是露芽")
	a.notify(id)
}

// brushLeaf 在叶畦上拂一下。歇 20 秒。不改步速，也不改细雨。
func (a *App) brushLeaf(id string) {
	l := a.laneLive(id, "切回冒险才能拂叶", "战斗里不能拂叶", "收了摊再拂", "交易时不能拂", "叶只在星落镇")
	a.nearYard(l, leafX, leafY, leafNear, "再走近叶畦")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "leafAt"), "叶还没歇")
	next := t + leafWait
	row["leafAt"] = next
	row["leafN"] = num(row["leafN"]) + 1
	a.writeFolio(id, row)
	l.State["leafAt"] = next
	l.State["leafUntil"] = t + leafShow
	l.State["leafWord"] = "叶"
	a.toast(id, "拂过一下叶。步子没变")
	a.notify(id)
}

func (a *App) markPlot(l *Live, until, show float64) {
	l.State["plotAt"] = until
	l.State["plotUntil"] = show
	l.State["plotWord"] = "圃"
}

// askPlot 在圃边问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askPlot(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问圃", "战斗里不能问圃", "收了摊再问", "交易时不能问", "问圃只在星落镇")
	a.nearYard(l, plotX, plotY, plotNear, "再走近圃边")
	name = strings.TrimSpace(name)
	line := plotLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "plotAt"), "圃还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "plotAt"), "对方的圃还没问完")
		name = str(p["name"])
	}
	next := t + plotWait
	show := t + plotShow
	row["plotAt"] = next
	row["plotN"] = num(row["plotN"]) + 1
	row["plotLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markPlot(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["plotAt"] = next
		themRow["plotN"] = num(themRow["plotN"]) + 1
		themRow["plotLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markPlot(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在西圃问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了圃。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillBed(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, soils := a.yardBoard("bed_soils")
	_, twigs := a.yardBoard("bed_twigs")
	leafUntil := a.laneReadyAt(id, row, "leafAt")
	plotUntil := a.laneReadyAt(id, row, "plotAt")
	s["bed"] = M{
		"soil": M{
			"today": num(row["soilDay"]) == day, "sat": num(row["soilN"]),
			"count": len(soils), "cap": soilCap, "rows": a.soilSpots(),
			"spot": yardSpot(soilX, soilY, soilNear),
		},
		"twig": M{
			"today": num(row["twigDay"]) == day, "sat": num(row["twigN"]), "twig": str(row["twigId"]),
			"twigs": bedTwigs, "count": len(twigs), "cap": twigCap, "rows": a.twigSpots(),
			"spot": yardSpot(twigX, twigY, twigNear),
		},
		"leaf": M{
			"until": leafUntil, "ready": now() >= leafUntil, "wait": leafWait, "sat": num(row["leafN"]),
			"spot": yardSpot(leafX, leafY, leafNear),
		},
		"plot": M{
			"until": plotUntil, "ready": now() >= plotUntil, "wait": plotWait,
			"sat": num(row["plotN"]), "line": str(row["plotLine"]),
			"alone": plotAlone, "with": plotTogether,
			"spot": yardSpot(plotX, plotY, plotNear),
		},
	}
}
