// 糖画摊：画糖、换糖、拂板、问糖。
// 只在星落镇、东北屋北边东头、师席东侧和星台西侧之间的空地上停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场、星台、酒肆、扇庄、花铺、伞铺和糕饼铺。
// 糖都不进背包，也不进衣橱。画糖不是蒸糕，也不是温酒。拂板不扫阶，也不拂屉，也不拂伞。问糖不进茶席，也不进师席。
// 师席仍在东北屋北边。星台仍在东北屋东侧。糕饼铺仍在北面。

package main

import "strings"

// plankWait 拂完一下要歇这么久。人不被钉在板边，步速也不读它。
const plankWait = 20000.0

// plankShow 旁边的人看见「板」的这一小会儿。
const plankShow = 8000.0

const paintShow = 8000.0
const candyShow = 8000.0
const sugarWait = 20000.0
const sugarShow = 8000.0

// 摊上同时留着的画痕和换上的糖。满了就等下一天，不挤掉别人的。
const paintCap = 6
const candyCap = 6

// 糖锅在东北屋北边东头、师席东侧和星台西侧之间。从广场直线走得到，不穿屋子，也不在师席或星台。
const paintX = 1092.0
const paintY = 20.0
const paintNear = 8.0

// 糖案在糖锅东边。糖不进背包，也不进衣橱。
const candyX = 1109.0
const candyY = 20.0
const candyNear = 8.0

// 糖板在糖案东边。拂板不扫阶，也不拂屉。
const plankX = 1126.0
const plankY = 20.0
const plankNear = 8.0

// 问位在糖板东边。人要站在这里才能问。不进茶席，也不进师席。
const sugarX = 1143.0
const sugarY = 20.0
const sugarNear = 8.0

// sugarCandies 只能换现成的三块。不能自己写，也不进背包。
var sugarCandies = []M{
	{"id": "dragon", "name": "龙糖", "color": "#e2b15a", "text": "一块龙糖，停在案上。"},
	{"id": "phoenix", "name": "凤糖", "color": "#d4786a", "text": "一块凤糖，不进背包。"},
	{"id": "fish", "name": "鱼糖", "color": "#7eb0c9", "text": "一块鱼糖，不是糕。"},
}

// sugarAlone 自己问这一摊。应句是写死的，不加金币。
var sugarAlone = []M{
	{"id": "still", "text": "糖还亮着。", "reply": "锅不应。这一句已经问过了。"},
	{"id": "road", "text": "糖还在，人先停一下。", "reply": "问过糖。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这糖。", "reply": "摊认这个停。不加金币。"},
}

// sugarTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var sugarTogether = []M{
	{"id": "share", "text": "一同在糖边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一糖。"},
	{"id": "meet", "text": "人到了，先在糖画摊见一面。"},
}

func sugarCandyByID(id string) M {
	for _, row := range sugarCandies {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func sugarLine(id string, with bool) M {
	list := sugarAlone
	if with {
		list = sugarTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownPaint(s M) string { return shownMark(s, "paintUntil", "paintWord", "画") }
func shownCandy(s M) string { return shownMark(s, "candyUntil", "candyWord", "糖") }
func shownPlank(s M) string { return shownMark(s, "plankUntil", "plankWord", "板") }
func shownSugar(s M) string { return shownMark(s, "sugarUntil", "sugarWord", "问") }

func (a *App) paintSpots() []M {
	_, rows := a.yardBoard("sugar_paints")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) candySpots() []M {
	_, rows := a.yardBoard("sugar_candies")
	out := []M{}
	for _, row := range rows {
		candy := sugarCandyByID(str(row["candy"]))
		color, name := "#e2b15a", "龙糖"
		if candy != nil {
			color, name = str(candy["color"]), str(candy["name"])
		}
		out = append(out, M{
			"name": row["name"], "candy": str(row["candy"]), "candyName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// paintSugar 在糖锅上画一块。一天一次。糖不进背包。
func (a *App) paintSugar(id string) {
	l := a.laneLive(id, "切回冒险才能画糖", "战斗里不能画糖", "收了摊再画", "交易时不能画", "糖画摊只在星落镇")
	a.nearYard(l, paintX, paintY, paintNear, "再走近糖锅")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["paintDay"]) != day, "今天已经画过糖")
	board, rows := a.yardBoard("sugar_paints")
	check(float64(len(rows)) < paintCap, "锅上的糖已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("sugar_paints", board)
	row["paintDay"] = day
	row["paintN"] = num(row["paintN"]) + 1
	a.writeFolio(id, row)
	l.State["paintUntil"] = now() + paintShow
	l.State["paintWord"] = "画"
	a.toast(id, "画过一块糖。糖不进背包")
	a.notify(id)
}

// setCandy 在糖案上换一块现成的糖。一天一次。糖不进背包，也不进衣橱。
func (a *App) setCandy(id, candyID string) {
	l := a.laneLive(id, "切回冒险才能换糖", "战斗里不能换糖", "收了摊再换", "交易时不能换", "糖画摊只在星落镇")
	candy := sugarCandyByID(candyID)
	check(candy != nil, "没有这一块")
	a.nearYard(l, candyX, candyY, candyNear, "再走近糖案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["candyDay"]) != day, "今天已经换过糖")
	board, rows := a.yardBoard("sugar_candies")
	check(float64(len(rows)) < candyCap, "案上的糖已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "candy": str(candy["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("sugar_candies", board)
	row["candyDay"] = day
	row["candyN"] = num(row["candyN"]) + 1
	row["candyId"] = str(candy["id"])
	a.writeFolio(id, row)
	l.State["candyUntil"] = now() + candyShow
	l.State["candyWord"] = "糖"
	a.toast(id, "换上了"+str(candy["name"])+"。糖不进背包，也不进衣橱")
	a.notify(id)
}

// wipePlank 在糖板上拂一下。歇 20 秒。不改步速，也不扫阶。
func (a *App) wipePlank(id string) {
	l := a.laneLive(id, "切回冒险才能拂板", "战斗里不能拂板", "收了摊再拂", "交易时不能拂", "糖画摊只在星落镇")
	a.nearYard(l, plankX, plankY, plankNear, "再走近糖板")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "plankAt"), "板还没拂完")
	next := t + plankWait
	row["plankAt"] = next
	row["plankN"] = num(row["plankN"]) + 1
	a.writeFolio(id, row)
	l.State["plankAt"] = next
	l.State["plankUntil"] = t + plankShow
	l.State["plankWord"] = "板"
	a.toast(id, "拂过一下板。步子没变")
	a.notify(id)
}

func (a *App) markSugar(l *Live, until, show float64) {
	l.State["sugarAt"] = until
	l.State["sugarUntil"] = show
	l.State["sugarWord"] = "问"
}

// askSugar 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askSugar(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问糖", "战斗里不能问糖", "收了摊再问", "交易时不能问", "问糖只在星落镇")
	a.nearYard(l, sugarX, sugarY, sugarNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := sugarLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "sugarAt"), "糖还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "sugarAt"), "对方的糖还没问完")
		name = str(p["name"])
	}
	next := t + sugarWait
	show := t + sugarShow
	row["sugarAt"] = next
	row["sugarN"] = num(row["sugarN"]) + 1
	row["sugarLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markSugar(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["sugarAt"] = next
		themRow["sugarN"] = num(themRow["sugarN"]) + 1
		themRow["sugarLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markSugar(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在糖画摊问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了糖。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillSugar(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, paints := a.yardBoard("sugar_paints")
	_, candies := a.yardBoard("sugar_candies")
	plankUntil := a.laneReadyAt(id, row, "plankAt")
	sugarUntil := a.laneReadyAt(id, row, "sugarAt")
	s["sugar"] = M{
		"paint": M{
			"today": num(row["paintDay"]) == day, "sat": num(row["paintN"]),
			"count": len(paints), "cap": paintCap, "rows": a.paintSpots(),
			"spot": yardSpot(paintX, paintY, paintNear),
		},
		"candy": M{
			"today": num(row["candyDay"]) == day, "sat": num(row["candyN"]), "candy": str(row["candyId"]),
			"candies": sugarCandies, "count": len(candies), "cap": candyCap, "rows": a.candySpots(),
			"spot": yardSpot(candyX, candyY, candyNear),
		},
		"plank": M{
			"until": plankUntil, "ready": now() >= plankUntil, "wait": plankWait, "sat": num(row["plankN"]),
			"spot": yardSpot(plankX, plankY, plankNear),
		},
		"ask": M{
			"until": sugarUntil, "ready": now() >= sugarUntil, "wait": sugarWait,
			"sat": num(row["sugarN"]), "line": str(row["sugarLine"]),
			"alone": sugarAlone, "with": sugarTogether,
			"spot": yardSpot(sugarX, sugarY, sugarNear),
		},
	}
}
