// 窑棚：揉坯、换釉、拂轮、问窑。
// 只在星落镇西南、西南屋南侧停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊和绣棚。
// 坯和釉都不是物品，不进背包，也不跟采露、抛竿、料理、合剂、晾巾、贴笺、铺纸、换箩、换样、培土、添柴共用任何计数。
// 南灶仍在石阶东边的柴架上。绣棚仍在东南屋外侧。月光湖的抛竿和河灯都不在这里。

package main

import "strings"

// wheelWait 拂完一下要歇这么久。人不被钉在轮边，步速也不读它。
const wheelWait = 20000.0

// wheelShow 旁边的人看见「轮」的这一小会儿。
const wheelShow = 8000.0

const blankShow = 8000.0
const glazeShow = 8000.0
const kilnWait = 20000.0
const kilnShow = 8000.0

// 棚里同时留着的坯和釉。满了就等下一天，不挤掉别人的。
const blankCap = 6
const glazeCap = 6

// 坯架在镇西南，西南屋南侧。不在石阶、柴架、针架和湖门上。
const blankX = 24.0
const blankY = 776.0
const blankNear = 52.0

// 釉案在坯架东边。釉不进背包，也不是巾，也不是纹。
const glazeX = 136.0
const glazeY = 776.0
const glazeNear = 52.0

// 轮台在釉案东边。拂轮不扫阶，不拂灶，也不拂架。
const wheelX = 248.0
const wheelY = 776.0
const wheelNear = 52.0

// 问位在轮台东边、湖门西边。人要站在这里才能问。不进湖门的提示圈。
const kilnX = 360.0
const kilnY = 776.0
const kilnNear = 52.0

// kilnGlazes 只能换现成的三釉。不能自己写，也不进背包。
var kilnGlazes = []M{
	{"id": "qing", "name": "青釉", "color": "#8fafa0", "text": "一层青釉，停在案上。"},
	{"id": "ash", "name": "灰釉", "color": "#c4b8a8", "text": "一层灰釉，不进背包。"},
	{"id": "shi", "name": "柿釉", "color": "#c46a3a", "text": "一层柿釉，不是粥。"},
}

// kilnAlone 自己问这一窑。应句是写死的，不加金币。
var kilnAlone = []M{
	{"id": "still", "text": "窑还在。", "reply": "窑不应。这一句已经问过了。"},
	{"id": "road", "text": "坯还在，人先停一下。", "reply": "问过窑。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这窑。", "reply": "窑认这个停。不加金币。"},
}

// kilnTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var kilnTogether = []M{
	{"id": "share", "text": "一同在窑边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一窑。"},
	{"id": "meet", "text": "人到了，先在窑棚见一面。"},
}

func glazeByID(id string) M {
	for _, row := range kilnGlazes {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func kilnLine(id string, with bool) M {
	list := kilnAlone
	if with {
		list = kilnTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownBlank(s M) string { return shownMark(s, "blankUntil", "blankWord", "坯") }
func shownGlaze(s M) string { return shownMark(s, "glazeUntil", "glazeWord", "釉") }
func shownWheel(s M) string { return shownMark(s, "wheelUntil", "wheelWord", "轮") }
func shownKiln(s M) string  { return shownMark(s, "kilnUntil", "kilnWord", "窑") }

func (a *App) blankSpots() []M {
	_, rows := a.yardBoard("kiln_blanks")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) glazeSpots() []M {
	_, rows := a.yardBoard("kiln_glazes")
	out := []M{}
	for _, row := range rows {
		glaze := glazeByID(str(row["glaze"]))
		color, name := "#8fafa0", "青釉"
		if glaze != nil {
			color, name = str(glaze["color"]), str(glaze["name"])
		}
		out = append(out, M{
			"name": row["name"], "glaze": str(row["glaze"]), "glazeName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// kneadBlank 在窑棚坯架上揉一下。一天一次。坯不进背包。
func (a *App) kneadBlank(id string) {
	l := a.laneLive(id, "切回冒险才能揉坯", "战斗里不能揉坯", "收了摊再揉", "交易时不能揉", "窑棚只在星落镇")
	a.nearYard(l, blankX, blankY, blankNear, "再走近坯架")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["blankDay"]) != day, "今天已经揉过坯")
	board, rows := a.yardBoard("kiln_blanks")
	check(float64(len(rows)) < blankCap, "棚里的坯已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("kiln_blanks", board)
	row["blankDay"] = day
	row["blankN"] = num(row["blankN"]) + 1
	a.writeFolio(id, row)
	l.State["blankUntil"] = now() + blankShow
	l.State["blankWord"] = "坯"
	a.toast(id, "揉过一坯。坯不进背包")
	a.notify(id)
}

// setGlaze 在釉案上换一层现成的釉。一天一次。釉不进背包，也不是巾，不进衣橱。
func (a *App) setGlaze(id, glazeID string) {
	l := a.laneLive(id, "切回冒险才能换釉", "战斗里不能换釉", "收了摊再换", "交易时不能换", "窑棚只在星落镇")
	glaze := glazeByID(glazeID)
	check(glaze != nil, "没有这一釉")
	a.nearYard(l, glazeX, glazeY, glazeNear, "再走近釉案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["glazeDay"]) != day, "今天已经换过釉")
	board, rows := a.yardBoard("kiln_glazes")
	check(float64(len(rows)) < glazeCap, "案上的釉已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "glaze": str(glaze["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("kiln_glazes", board)
	row["glazeDay"] = day
	row["glazeN"] = num(row["glazeN"]) + 1
	row["glazeId"] = str(glaze["id"])
	a.writeFolio(id, row)
	l.State["glazeUntil"] = now() + glazeShow
	l.State["glazeWord"] = "釉"
	a.toast(id, "换上了"+str(glaze["name"])+"。釉不进背包，也不是巾")
	a.notify(id)
}

// brushWheel 在轮台上拂一下。歇 20 秒。不改步速，也不拂灶。
func (a *App) brushWheel(id string) {
	l := a.laneLive(id, "切回冒险才能拂轮", "战斗里不能拂轮", "收了摊再拂", "交易时不能拂", "窑棚只在星落镇")
	a.nearYard(l, wheelX, wheelY, wheelNear, "再走近轮台")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "wheelAt"), "轮还没歇")
	next := t + wheelWait
	row["wheelAt"] = next
	row["wheelN"] = num(row["wheelN"]) + 1
	a.writeFolio(id, row)
	l.State["wheelAt"] = next
	l.State["wheelUntil"] = t + wheelShow
	l.State["wheelWord"] = "轮"
	a.toast(id, "拂过一下轮。步子没变")
	a.notify(id)
}

func (a *App) markKiln(l *Live, until, show float64) {
	l.State["kilnAt"] = until
	l.State["kilnUntil"] = show
	l.State["kilnWord"] = "窑"
}

// askKiln 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askKiln(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问窑", "战斗里不能问窑", "收了摊再问", "交易时不能问", "问窑只在星落镇")
	a.nearYard(l, kilnX, kilnY, kilnNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := kilnLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "kilnAt"), "窑还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "kilnAt"), "对方的窑还没问完")
		name = str(p["name"])
	}
	next := t + kilnWait
	show := t + kilnShow
	row["kilnAt"] = next
	row["kilnN"] = num(row["kilnN"]) + 1
	row["kilnLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markKiln(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["kilnAt"] = next
		themRow["kilnN"] = num(themRow["kilnN"]) + 1
		themRow["kilnLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markKiln(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在窑棚问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了窑。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillKiln(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, blanks := a.yardBoard("kiln_blanks")
	_, glazes := a.yardBoard("kiln_glazes")
	wheelUntil := a.laneReadyAt(id, row, "wheelAt")
	kilnUntil := a.laneReadyAt(id, row, "kilnAt")
	s["kiln"] = M{
		"blank": M{
			"today": num(row["blankDay"]) == day, "sat": num(row["blankN"]),
			"count": len(blanks), "cap": blankCap, "rows": a.blankSpots(),
			"spot": yardSpot(blankX, blankY, blankNear),
		},
		"glaze": M{
			"today": num(row["glazeDay"]) == day, "sat": num(row["glazeN"]), "glaze": str(row["glazeId"]),
			"glazes": kilnGlazes, "count": len(glazes), "cap": glazeCap, "rows": a.glazeSpots(),
			"spot": yardSpot(glazeX, glazeY, glazeNear),
		},
		"wheel": M{
			"until": wheelUntil, "ready": now() >= wheelUntil, "wait": wheelWait, "sat": num(row["wheelN"]),
			"spot": yardSpot(wheelX, wheelY, wheelNear),
		},
		"ask": M{
			"until": kilnUntil, "ready": now() >= kilnUntil, "wait": kilnWait,
			"sat": num(row["kilnN"]), "line": str(row["kilnLine"]),
			"alone": kilnAlone, "with": kilnTogether,
			"spot": yardSpot(kilnX, kilnY, kilnNear),
		},
	}
}
