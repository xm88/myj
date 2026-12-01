// 南灶：添柴、温粥、拂灶、问灶。
// 只在星落镇南边的灶边停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃和东塾。
// 柴和粥都不是物品，不进背包，也不跟采露、抛竿、料理、合剂、贴笺、晾巾、上香、插枝、研墨共用任何计数。

package main

import "strings"

// sootWait 拂完一下要歇这么久。人不被钉在灶边，步速也不读它。
const sootWait = 20000.0

// sootShow 旁边的人看见「灶」的这一小会儿。
const sootShow = 8000.0

const woodShow = 8000.0
const bowlShow = 8000.0
const kinWait = 20000.0
const kinShow = 8000.0

// 灶上同时留着的柴和粥。满了就等下一天，不挤掉别人的。
const woodCap = 6
const bowlCap = 6

// 柴架在镇南，广场南边、石阶东边。不在广场、石阶、井台和书案上。
const woodX = 400.0
const woodY = 660.0
const woodNear = 56.0

// 粥案在柴架东边。粥不进背包，也不是茶。
const bowlX = 620.0
const bowlY = 640.0
const bowlNear = 56.0

// 灶台在柴架北边。拂灶不扫阶，不拂案，也不拂叶。
const sootX = 460.0
const sootY = 520.0
const sootNear = 56.0

// 问位在粥案东边。人要站在这里才能问。不在句位，也不在圃边。
const kinX = 760.0
const kinY = 660.0
const kinNear = 56.0

// stoveBowls 只能温现成的三碗。不能自己写，也不进背包。
var stoveBowls = []M{
	{"id": "clear", "name": "清粥", "color": "#f4ead4", "text": "一碗清粥，温在灶上。"},
	{"id": "millet", "name": "粟粥", "color": "#e6c56a", "text": "一碗粟粥，不进背包。"},
	{"id": "date", "name": "枣粥", "color": "#c4513a", "text": "一碗枣粥，不是茶。"},
}

// kinAlone 自己问这一灶。应句是写死的，不加金币。
var kinAlone = []M{
	{"id": "still", "text": "灶还热着。", "reply": "火不应。这一句已经问过了。"},
	{"id": "road", "text": "粥还在，人先停一下。", "reply": "问过灶。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这灶。", "reply": "灶认这个停。不加金币。"},
}

// kinTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var kinTogether = []M{
	{"id": "share", "text": "一同在灶边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一灶。"},
	{"id": "meet", "text": "人到了，先在南灶见一面。"},
}

func bowlByID(id string) M {
	for _, row := range stoveBowls {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func kinLine(id string, with bool) M {
	list := kinAlone
	if with {
		list = kinTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownWood(s M) string { return shownMark(s, "woodUntil", "woodWord", "柴") }
func shownBowl(s M) string { return shownMark(s, "bowlUntil", "bowlWord", "粥") }
func shownSoot(s M) string { return shownMark(s, "sootUntil", "sootWord", "灶") }
func shownKin(s M) string  { return shownMark(s, "kinUntil", "kinWord", "火") }

func (a *App) woodSpots() []M {
	_, rows := a.yardBoard("stove_woods")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) bowlSpots() []M {
	_, rows := a.yardBoard("stove_bowls")
	out := []M{}
	for _, row := range rows {
		bowl := bowlByID(str(row["bowl"]))
		color, name := "#f4ead4", "清粥"
		if bowl != nil {
			color, name = str(bowl["color"]), str(bowl["name"])
		}
		out = append(out, M{
			"name": row["name"], "bowl": str(row["bowl"]), "bowlName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// stackWood 在南灶柴架上添一下。一天一次。柴不进背包。
func (a *App) stackWood(id string) {
	l := a.laneLive(id, "切回冒险才能添柴", "战斗里不能添柴", "收了摊再添", "交易时不能添", "灶只在星落镇")
	a.nearYard(l, woodX, woodY, woodNear, "再走近柴架")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["woodDay"]) != day, "今天已经添过柴")
	board, rows := a.yardBoard("stove_woods")
	check(float64(len(rows)) < woodCap, "灶上的柴已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("stove_woods", board)
	row["woodDay"] = day
	row["woodN"] = num(row["woodN"]) + 1
	a.writeFolio(id, row)
	l.State["woodUntil"] = now() + woodShow
	l.State["woodWord"] = "柴"
	a.toast(id, "添过一把柴。柴不进背包")
	a.notify(id)
}

// warmBowl 在粥案上温一碗现成的。一天一次。粥不进背包，也不是茶，不涨料理熟练。
func (a *App) warmBowl(id, bowlID string) {
	l := a.laneLive(id, "切回冒险才能温粥", "战斗里不能温粥", "收了摊再温", "交易时不能温", "灶只在星落镇")
	bowl := bowlByID(bowlID)
	check(bowl != nil, "没有这一碗")
	a.nearYard(l, bowlX, bowlY, bowlNear, "再走近粥案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["bowlDay"]) != day, "今天已经温过粥")
	board, rows := a.yardBoard("stove_bowls")
	check(float64(len(rows)) < bowlCap, "灶上的粥已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "bowl": str(bowl["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("stove_bowls", board)
	row["bowlDay"] = day
	row["bowlN"] = num(row["bowlN"]) + 1
	row["bowlId"] = str(bowl["id"])
	a.writeFolio(id, row)
	l.State["bowlUntil"] = now() + bowlShow
	l.State["bowlWord"] = "粥"
	a.toast(id, "温上了"+str(bowl["name"])+"。粥不进背包，也不是茶")
	a.notify(id)
}

// brushStove 在灶台上拂一下。歇 20 秒。不改步速，也不扫阶。
func (a *App) brushStove(id string) {
	l := a.laneLive(id, "切回冒险才能拂灶", "战斗里不能拂灶", "收了摊再拂", "交易时不能拂", "灶只在星落镇")
	a.nearYard(l, sootX, sootY, sootNear, "再走近灶台")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "sootAt"), "灶还没歇")
	next := t + sootWait
	row["sootAt"] = next
	row["sootN"] = num(row["sootN"]) + 1
	a.writeFolio(id, row)
	l.State["sootAt"] = next
	l.State["sootUntil"] = t + sootShow
	l.State["sootWord"] = "灶"
	a.toast(id, "拂过一下灶。步子没变")
	a.notify(id)
}

func (a *App) markKin(l *Live, until, show float64) {
	l.State["kinAt"] = until
	l.State["kinUntil"] = show
	l.State["kinWord"] = "火"
}

// askStove 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askStove(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问灶", "战斗里不能问灶", "收了摊再问", "交易时不能问", "问灶只在星落镇")
	a.nearYard(l, kinX, kinY, kinNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := kinLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "kinAt"), "灶还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "kinAt"), "对方的灶还没问完")
		name = str(p["name"])
	}
	next := t + kinWait
	show := t + kinShow
	row["kinAt"] = next
	row["kinN"] = num(row["kinN"]) + 1
	row["kinLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markKin(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["kinAt"] = next
		themRow["kinN"] = num(themRow["kinN"]) + 1
		themRow["kinLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markKin(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在南灶问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了灶。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillStove(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, woods := a.yardBoard("stove_woods")
	_, bowls := a.yardBoard("stove_bowls")
	sootUntil := a.laneReadyAt(id, row, "sootAt")
	kinUntil := a.laneReadyAt(id, row, "kinAt")
	s["stove"] = M{
		"wood": M{
			"today": num(row["woodDay"]) == day, "sat": num(row["woodN"]),
			"count": len(woods), "cap": woodCap, "rows": a.woodSpots(),
			"spot": yardSpot(woodX, woodY, woodNear),
		},
		"bowl": M{
			"today": num(row["bowlDay"]) == day, "sat": num(row["bowlN"]), "bowl": str(row["bowlId"]),
			"bowls": stoveBowls, "count": len(bowls), "cap": bowlCap, "rows": a.bowlSpots(),
			"spot": yardSpot(bowlX, bowlY, bowlNear),
		},
		"soot": M{
			"until": sootUntil, "ready": now() >= sootUntil, "wait": sootWait, "sat": num(row["sootN"]),
			"spot": yardSpot(sootX, sootY, sootNear),
		},
		"kin": M{
			"until": kinUntil, "ready": now() >= kinUntil, "wait": kinWait,
			"sat": num(row["kinN"]), "line": str(row["kinLine"]),
			"alone": kinAlone, "with": kinTogether,
			"spot": yardSpot(kinX, kinY, kinNear),
		},
	}
}
