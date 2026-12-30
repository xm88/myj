// 酒肆：温酒、换杯、拂桌、问酒。
// 只在星落镇、北屋西侧的空地上停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场和星台。
// 酒和杯都不进背包，也不进衣橱。温酒不是温粥。拂桌不扫阶，也不拂案。问酒不进茶席，也不进师席。
// 茶席仍是原来那一张。北屋南檐仍是躲雨的地方。鸢场仍在北屋北边。星台仍在东北屋东侧。

package main

import "strings"

// slabWait 拂完一下要歇这么久。人不被钉在桌边，步速也不读它。
const slabWait = 20000.0

// slabShow 旁边的人看见「桌」的这一小会儿。
const slabShow = 8000.0

const warmShow = 8000.0
const mugShow = 8000.0
const wineWait = 20000.0
const wineShow = 8000.0

// 肆上同时留着的温痕和换上的杯。满了就等下一天，不挤掉别人的。
const warmCap = 6
const mugCap = 6

// 酒炉在北屋西侧、屋子北头的空地上。从广场直线走得到，不穿屋子，也不在南檐。
const warmX = 24.0
const warmY = 40.0
const warmNear = 16.0

// 杯架在酒炉南边。杯不进背包，也不进衣橱。
const mugX = 24.0
const mugY = 76.0
const mugNear = 16.0

// 酒桌在杯架南边。拂桌不扫阶，也不拂案。
const slabX = 24.0
const slabY = 112.0
const slabNear = 16.0

// 问位在酒桌南边。人要站在这里才能问。不进茶席，也不进师席。
const wineX = 24.0
const wineY = 148.0
const wineNear = 16.0

// wineMugs 只能换现成的三只。不能自己写，也不进背包。
var wineMugs = []M{
	{"id": "clay", "name": "陶杯", "color": "#c4a484", "text": "一只陶杯，停在架上。"},
	{"id": "bamboo", "name": "竹杯", "color": "#d7e2c4", "text": "一只竹杯，不进背包。"},
	{"id": "china", "name": "瓷杯", "color": "#e8eef2", "text": "一只瓷杯，不是茶。"},
}

// wineAlone 自己问这一肆。应句是写死的，不加金币。
var wineAlone = []M{
	{"id": "still", "text": "酒还温着。", "reply": "炉不应。这一句已经问过了。"},
	{"id": "road", "text": "桌还在，人先停一下。", "reply": "问过酒。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这酒。", "reply": "肆认这个停。不加金币。"},
}

// wineTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var wineTogether = []M{
	{"id": "share", "text": "一同在桌边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一酒。"},
	{"id": "meet", "text": "人到了，先在酒肆见一面。"},
}

func wineMugByID(id string) M {
	for _, row := range wineMugs {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func wineLine(id string, with bool) M {
	list := wineAlone
	if with {
		list = wineTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownWarm(s M) string { return shownMark(s, "warmUntil", "warmWord", "温") }
func shownMug(s M) string  { return shownMark(s, "mugUntil", "mugWord", "杯") }
func shownSlab(s M) string { return shownMark(s, "slabUntil", "slabWord", "桌") }
func shownWine(s M) string { return shownMark(s, "wineUntil", "wineWord", "酒") }

func (a *App) warmSpots() []M {
	_, rows := a.yardBoard("wine_warms")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) mugSpots() []M {
	_, rows := a.yardBoard("wine_mugs")
	out := []M{}
	for _, row := range rows {
		mug := wineMugByID(str(row["mug"]))
		color, name := "#c4a484", "陶杯"
		if mug != nil {
			color, name = str(mug["color"]), str(mug["name"])
		}
		out = append(out, M{
			"name": row["name"], "mug": str(row["mug"]), "mugName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// warmWine 在酒炉上温一杯。一天一次。酒不进背包。
func (a *App) warmWine(id string) {
	l := a.laneLive(id, "切回冒险才能温酒", "战斗里不能温酒", "收了摊再温", "交易时不能温", "酒肆只在星落镇")
	a.nearYard(l, warmX, warmY, warmNear, "再走近酒炉")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["warmDay"]) != day, "今天已经温过酒")
	board, rows := a.yardBoard("wine_warms")
	check(float64(len(rows)) < warmCap, "炉上的酒已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("wine_warms", board)
	row["warmDay"] = day
	row["warmN"] = num(row["warmN"]) + 1
	a.writeFolio(id, row)
	l.State["warmUntil"] = now() + warmShow
	l.State["warmWord"] = "温"
	a.toast(id, "温过一杯酒。酒不进背包")
	a.notify(id)
}

// setMug 在杯架上换一只现成的杯。一天一次。杯不进背包，也不进衣橱。
func (a *App) setMug(id, mugID string) {
	l := a.laneLive(id, "切回冒险才能换杯", "战斗里不能换杯", "收了摊再换", "交易时不能换", "酒肆只在星落镇")
	mug := wineMugByID(mugID)
	check(mug != nil, "没有这一只")
	a.nearYard(l, mugX, mugY, mugNear, "再走近杯架")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["mugDay"]) != day, "今天已经换过杯")
	board, rows := a.yardBoard("wine_mugs")
	check(float64(len(rows)) < mugCap, "架上的杯已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "mug": str(mug["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("wine_mugs", board)
	row["mugDay"] = day
	row["mugN"] = num(row["mugN"]) + 1
	row["mugId"] = str(mug["id"])
	a.writeFolio(id, row)
	l.State["mugUntil"] = now() + mugShow
	l.State["mugWord"] = "杯"
	a.toast(id, "换上了"+str(mug["name"])+"。杯不进背包，也不进衣橱")
	a.notify(id)
}

// wipeSlab 在酒桌上拂一下。歇 20 秒。不改步速，也不扫阶。
func (a *App) wipeSlab(id string) {
	l := a.laneLive(id, "切回冒险才能拂桌", "战斗里不能拂桌", "收了摊再拂", "交易时不能拂", "酒肆只在星落镇")
	a.nearYard(l, slabX, slabY, slabNear, "再走近酒桌")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "slabAt"), "桌还没拂完")
	next := t + slabWait
	row["slabAt"] = next
	row["slabN"] = num(row["slabN"]) + 1
	a.writeFolio(id, row)
	l.State["slabAt"] = next
	l.State["slabUntil"] = t + slabShow
	l.State["slabWord"] = "桌"
	a.toast(id, "拂过一下桌。步子没变")
	a.notify(id)
}

func (a *App) markWine(l *Live, until, show float64) {
	l.State["wineAt"] = until
	l.State["wineUntil"] = show
	l.State["wineWord"] = "酒"
}

// askWine 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askWine(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问酒", "战斗里不能问酒", "收了摊再问", "交易时不能问", "问酒只在星落镇")
	a.nearYard(l, wineX, wineY, wineNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := wineLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "wineAt"), "酒还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "wineAt"), "对方的酒还没问完")
		name = str(p["name"])
	}
	next := t + wineWait
	show := t + wineShow
	row["wineAt"] = next
	row["wineN"] = num(row["wineN"]) + 1
	row["wineLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markWine(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["wineAt"] = next
		themRow["wineN"] = num(themRow["wineN"]) + 1
		themRow["wineLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markWine(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在酒肆问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了酒。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillWine(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, warms := a.yardBoard("wine_warms")
	_, mugs := a.yardBoard("wine_mugs")
	slabUntil := a.laneReadyAt(id, row, "slabAt")
	wineUntil := a.laneReadyAt(id, row, "wineAt")
	s["wine"] = M{
		"warm": M{
			"today": num(row["warmDay"]) == day, "sat": num(row["warmN"]),
			"count": len(warms), "cap": warmCap, "rows": a.warmSpots(),
			"spot": yardSpot(warmX, warmY, warmNear),
		},
		"mug": M{
			"today": num(row["mugDay"]) == day, "sat": num(row["mugN"]), "mug": str(row["mugId"]),
			"mugs": wineMugs, "count": len(mugs), "cap": mugCap, "rows": a.mugSpots(),
			"spot": yardSpot(mugX, mugY, mugNear),
		},
		"slab": M{
			"until": slabUntil, "ready": now() >= slabUntil, "wait": slabWait, "sat": num(row["slabN"]),
			"spot": yardSpot(slabX, slabY, slabNear),
		},
		"ask": M{
			"until": wineUntil, "ready": now() >= wineUntil, "wait": wineWait,
			"sat": num(row["wineN"]), "line": str(row["wineLine"]),
			"alone": wineAlone, "with": wineTogether,
			"spot": yardSpot(wineX, wineY, wineNear),
		},
	}
}
