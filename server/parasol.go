// 伞铺：撑伞、换伞、拂伞、问伞。
// 只在星落镇、北屋北边西头的空地上停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场、星台、酒肆、扇庄和花铺。
// 伞都不进背包，也不进衣橱。撑伞不是起鸢。拂伞不扫阶，也不拂案，也不拂台，也不拂桌，也不拂扇，也不拂瓶。问伞不进茶席，也不进师席。
// 鸢场仍在北屋北边靠东。酒肆仍在北屋西侧。花铺仍在北屋东侧。檐下躲雨仍在北屋南檐。

package main

import "strings"

// whiskWait 拂完一下要歇这么久。人不被钉在伞边，步速也不读它。
const whiskWait = 20000.0

// whiskShow 旁边的人看见「拂」的这一小会儿。
const whiskShow = 8000.0

const hoistShow = 8000.0
const canopyShow = 8000.0
const parasolWait = 20000.0
const parasolShow = 8000.0

// 铺上同时留着的撑痕和换上的伞。满了就等下一天，不挤掉别人的。
const hoistCap = 6
const canopyCap = 6

// 伞架在北屋北边西头的空地上。从广场直线走得到，不穿屋子，也不在鸢场。
const hoistX = 128.0
const hoistY = 24.0
const hoistNear = 12.0

// 伞案在伞架东边。伞不进背包，也不进衣橱。
const canopyX = 164.0
const canopyY = 24.0
const canopyNear = 12.0

// 伞台在伞案东边。拂伞不扫阶，也不拂瓶。
const whiskX = 200.0
const whiskY = 24.0
const whiskNear = 12.0

// 问位在伞台东边。人要站在这里才能问。不进茶席，也不进师席。
const parasolX = 236.0
const parasolY = 24.0
const parasolNear = 12.0

// parasolCanopies 只能换现成的三把。不能自己写，也不进背包。
var parasolCanopies = []M{
	{"id": "oil", "name": "油伞", "color": "#c4a484", "text": "一把油伞，停在案上。"},
	{"id": "stem", "name": "竹伞", "color": "#d7e2c4", "text": "一把竹伞，不进背包。"},
	{"id": "azure", "name": "青伞", "color": "#8fb8c9", "text": "一把青伞，不是鸢。"},
}

// parasolAlone 自己问这一铺。应句是写死的，不加金币。
var parasolAlone = []M{
	{"id": "still", "text": "伞还撑着。", "reply": "架不应。这一句已经问过了。"},
	{"id": "road", "text": "伞还在，人先停一下。", "reply": "问过伞。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这伞。", "reply": "铺认这个停。不加金币。"},
}

// parasolTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var parasolTogether = []M{
	{"id": "share", "text": "一同在伞边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一伞。"},
	{"id": "meet", "text": "人到了，先在伞铺见一面。"},
}

func parasolCanopyByID(id string) M {
	for _, row := range parasolCanopies {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func parasolLine(id string, with bool) M {
	list := parasolAlone
	if with {
		list = parasolTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownHoist(s M) string   { return shownMark(s, "hoistUntil", "hoistWord", "撑") }
func shownCanopy(s M) string  { return shownMark(s, "canopyUntil", "canopyWord", "伞") }
func shownWhisk(s M) string   { return shownMark(s, "whiskUntil", "whiskWord", "拂") }
func shownParasol(s M) string { return shownMark(s, "parasolUntil", "parasolWord", "问") }

func (a *App) hoistSpots() []M {
	_, rows := a.yardBoard("parasol_hoists")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) canopySpots() []M {
	_, rows := a.yardBoard("parasol_canopies")
	out := []M{}
	for _, row := range rows {
		canopy := parasolCanopyByID(str(row["canopy"]))
		color, name := "#c4a484", "油伞"
		if canopy != nil {
			color, name = str(canopy["color"]), str(canopy["name"])
		}
		out = append(out, M{
			"name": row["name"], "canopy": str(row["canopy"]), "canopyName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// hoistParasol 在伞架上撑一把。一天一次。伞不进背包。
func (a *App) hoistParasol(id string) {
	l := a.laneLive(id, "切回冒险才能撑伞", "战斗里不能撑伞", "收了摊再撑", "交易时不能撑", "伞铺只在星落镇")
	a.nearYard(l, hoistX, hoistY, hoistNear, "再走近伞架")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["hoistDay"]) != day, "今天已经撑过伞")
	board, rows := a.yardBoard("parasol_hoists")
	check(float64(len(rows)) < hoistCap, "架上的伞已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("parasol_hoists", board)
	row["hoistDay"] = day
	row["hoistN"] = num(row["hoistN"]) + 1
	a.writeFolio(id, row)
	l.State["hoistUntil"] = now() + hoistShow
	l.State["hoistWord"] = "撑"
	a.toast(id, "撑过一把伞。伞不进背包")
	a.notify(id)
}

// setCanopy 在伞案上换一把现成的伞。一天一次。伞不进背包，也不进衣橱。
func (a *App) setCanopy(id, canopyID string) {
	l := a.laneLive(id, "切回冒险才能换伞", "战斗里不能换伞", "收了摊再换", "交易时不能换", "伞铺只在星落镇")
	canopy := parasolCanopyByID(canopyID)
	check(canopy != nil, "没有这一把")
	a.nearYard(l, canopyX, canopyY, canopyNear, "再走近伞案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["canopyDay"]) != day, "今天已经换过伞")
	board, rows := a.yardBoard("parasol_canopies")
	check(float64(len(rows)) < canopyCap, "案上的伞已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "canopy": str(canopy["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("parasol_canopies", board)
	row["canopyDay"] = day
	row["canopyN"] = num(row["canopyN"]) + 1
	row["canopyId"] = str(canopy["id"])
	a.writeFolio(id, row)
	l.State["canopyUntil"] = now() + canopyShow
	l.State["canopyWord"] = "伞"
	a.toast(id, "换上了"+str(canopy["name"])+"。伞不进背包，也不进衣橱")
	a.notify(id)
}

// whiskParasol 在伞台上拂一下。歇 20 秒。不改步速，也不扫阶。
func (a *App) whiskParasol(id string) {
	l := a.laneLive(id, "切回冒险才能拂伞", "战斗里不能拂伞", "收了摊再拂", "交易时不能拂", "伞铺只在星落镇")
	a.nearYard(l, whiskX, whiskY, whiskNear, "再走近伞台")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "whiskAt"), "伞还没拂完")
	next := t + whiskWait
	row["whiskAt"] = next
	row["whiskN"] = num(row["whiskN"]) + 1
	a.writeFolio(id, row)
	l.State["whiskAt"] = next
	l.State["whiskUntil"] = t + whiskShow
	l.State["whiskWord"] = "拂"
	a.toast(id, "拂过一下伞。步子没变")
	a.notify(id)
}

func (a *App) markParasol(l *Live, until, show float64) {
	l.State["parasolAt"] = until
	l.State["parasolUntil"] = show
	l.State["parasolWord"] = "问"
}

// askParasol 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askParasol(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问伞", "战斗里不能问伞", "收了摊再问", "交易时不能问", "问伞只在星落镇")
	a.nearYard(l, parasolX, parasolY, parasolNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := parasolLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "parasolAt"), "伞还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "parasolAt"), "对方的伞还没问完")
		name = str(p["name"])
	}
	next := t + parasolWait
	show := t + parasolShow
	row["parasolAt"] = next
	row["parasolN"] = num(row["parasolN"]) + 1
	row["parasolLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markParasol(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["parasolAt"] = next
		themRow["parasolN"] = num(themRow["parasolN"]) + 1
		themRow["parasolLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markParasol(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在伞铺问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了伞。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillParasol(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, hoists := a.yardBoard("parasol_hoists")
	_, canopies := a.yardBoard("parasol_canopies")
	whiskUntil := a.laneReadyAt(id, row, "whiskAt")
	parasolUntil := a.laneReadyAt(id, row, "parasolAt")
	s["parasol"] = M{
		"hoist": M{
			"today": num(row["hoistDay"]) == day, "sat": num(row["hoistN"]),
			"count": len(hoists), "cap": hoistCap, "rows": a.hoistSpots(),
			"spot": yardSpot(hoistX, hoistY, hoistNear),
		},
		"canopy": M{
			"today": num(row["canopyDay"]) == day, "sat": num(row["canopyN"]), "canopy": str(row["canopyId"]),
			"canopies": parasolCanopies, "count": len(canopies), "cap": canopyCap, "rows": a.canopySpots(),
			"spot": yardSpot(canopyX, canopyY, canopyNear),
		},
		"whisk": M{
			"until": whiskUntil, "ready": now() >= whiskUntil, "wait": whiskWait, "sat": num(row["whiskN"]),
			"spot": yardSpot(whiskX, whiskY, whiskNear),
		},
		"ask": M{
			"until": parasolUntil, "ready": now() >= parasolUntil, "wait": parasolWait,
			"sat": num(row["parasolN"]), "line": str(row["parasolLine"]),
			"alone": parasolAlone, "with": parasolTogether,
			"spot": yardSpot(parasolX, parasolY, parasolNear),
		},
	}
}
