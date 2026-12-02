// 磨坊：推磨、换箩、拂磨、问磨。
// 只在星落镇东北、东北屋南边、书案北边的磨坊停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶和槽棚。
// 粉和箩都不是物品，不进背包，也不跟采露、抛竿、料理、合剂、添料、研墨、温粥共用任何计数。

package main

import "strings"

// quernWait 拂完一下要歇这么久。人不被钉在磨边，步速也不读它。
const quernWait = 20000.0

// quernShow 旁边的人看见「粉」的这一小会儿。
const quernShow = 8000.0

const grindShow = 8000.0
const sieveShow = 8000.0
const millWait = 20000.0
const millShow = 8000.0

// 磨上同时留着的粉和箩。满了就等下一天，不挤掉别人的。
const grindCap = 6
const sieveCap = 6

// 磨盘在镇东北，东北屋西南、晾绳西边。不在晾绳、墨案、料架和广场上。
const grindX = 848.0
const grindY = 260.0
const grindNear = 52.0

// 箩案在磨盘东边。箩不进背包，也不是粥，也不是麸料。
const sieveX = 964.0
const sieveY = 284.0
const sieveNear = 52.0

// 磨台在箩案东南。拂磨不扫阶，不拂槽，也不拂灶。
const quernX = 1084.0
const quernY = 344.0
const quernNear = 52.0

// 问位在磨台东北、东北屋南边。人要站在这里才能问。不在槽的问位，也不在灶的问位。
const millX = 1096.0
const millY = 220.0
const millNear = 52.0

// millSieves 只能换现成的三箩。不能自己写，也不进背包。
var millSieves = []M{
	{"id": "qiao", "name": "荞箩", "color": "#c6a15a", "text": "一箩荞，停在磨边。"},
	{"id": "ji", "name": "稷箩", "color": "#7f9a62", "text": "一箩稷，不进背包。"},
	{"id": "shu", "name": "黍箩", "color": "#e6c56a", "text": "一箩黍，不是粥。"},
}

// millAlone 自己问这一磨。应句是写死的，不加金币。
var millAlone = []M{
	{"id": "still", "text": "磨还在。", "reply": "磨不应。这一句已经问过了。"},
	{"id": "road", "text": "箩还在，人先停一下。", "reply": "问过磨。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这磨。", "reply": "磨认这个停。不加金币。"},
}

// millTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var millTogether = []M{
	{"id": "share", "text": "一同在磨边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一磨。"},
	{"id": "meet", "text": "人到了，先在磨坊见一面。"},
}

func sieveByID(id string) M {
	for _, row := range millSieves {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func millLine(id string, with bool) M {
	list := millAlone
	if with {
		list = millTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownGrind(s M) string { return shownMark(s, "grindUntil", "grindWord", "磨") }
func shownSieve(s M) string { return shownMark(s, "sieveUntil", "sieveWord", "箩") }
func shownQuern(s M) string { return shownMark(s, "quernUntil", "quernWord", "粉") }
func shownMill(s M) string  { return shownMark(s, "millUntil", "millWord", "碾") }

func (a *App) grindSpots() []M {
	_, rows := a.yardBoard("mill_grinds")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) sieveSpots() []M {
	_, rows := a.yardBoard("mill_sieves")
	out := []M{}
	for _, row := range rows {
		sieve := sieveByID(str(row["sieve"]))
		color, name := "#c6a15a", "荞箩"
		if sieve != nil {
			color, name = str(sieve["color"]), str(sieve["name"])
		}
		out = append(out, M{
			"name": row["name"], "sieve": str(row["sieve"]), "sieveName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// turnGrind 在磨坊磨盘上推一下。一天一次。粉不进背包。
func (a *App) turnGrind(id string) {
	l := a.laneLive(id, "切回冒险才能推磨", "战斗里不能推磨", "收了摊再推", "交易时不能推", "磨坊只在星落镇")
	a.nearYard(l, grindX, grindY, grindNear, "再走近磨盘")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["grindDay"]) != day, "今天已经推过磨")
	board, rows := a.yardBoard("mill_grinds")
	check(float64(len(rows)) < grindCap, "磨上的粉已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("mill_grinds", board)
	row["grindDay"] = day
	row["grindN"] = num(row["grindN"]) + 1
	a.writeFolio(id, row)
	l.State["grindUntil"] = now() + grindShow
	l.State["grindWord"] = "磨"
	a.toast(id, "推过一圈。粉不进背包")
	a.notify(id)
}

// setSieve 在箩案上换一箩现成的。一天一次。箩不进背包，也不是粥，不涨料理熟练。
func (a *App) setSieve(id, sieveID string) {
	l := a.laneLive(id, "切回冒险才能换箩", "战斗里不能换箩", "收了摊再换", "交易时不能换", "磨坊只在星落镇")
	sieve := sieveByID(sieveID)
	check(sieve != nil, "没有这一箩")
	a.nearYard(l, sieveX, sieveY, sieveNear, "再走近箩案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["sieveDay"]) != day, "今天已经换过箩")
	board, rows := a.yardBoard("mill_sieves")
	check(float64(len(rows)) < sieveCap, "案上的箩已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "sieve": str(sieve["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("mill_sieves", board)
	row["sieveDay"] = day
	row["sieveN"] = num(row["sieveN"]) + 1
	row["sieveId"] = str(sieve["id"])
	a.writeFolio(id, row)
	l.State["sieveUntil"] = now() + sieveShow
	l.State["sieveWord"] = "箩"
	a.toast(id, "换上了"+str(sieve["name"])+"。箩不进背包，也不是粥")
	a.notify(id)
}

// brushQuern 在磨台上拂一下。歇 20 秒。不改步速，也不拂槽。
func (a *App) brushQuern(id string) {
	l := a.laneLive(id, "切回冒险才能拂磨", "战斗里不能拂磨", "收了摊再拂", "交易时不能拂", "磨坊只在星落镇")
	a.nearYard(l, quernX, quernY, quernNear, "再走近磨台")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "quernAt"), "磨还没歇")
	next := t + quernWait
	row["quernAt"] = next
	row["quernN"] = num(row["quernN"]) + 1
	a.writeFolio(id, row)
	l.State["quernAt"] = next
	l.State["quernUntil"] = t + quernShow
	l.State["quernWord"] = "粉"
	a.toast(id, "拂过一下磨。步子没变")
	a.notify(id)
}

func (a *App) markMill(l *Live, until, show float64) {
	l.State["millAt"] = until
	l.State["millUntil"] = show
	l.State["millWord"] = "碾"
}

// askMill 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askMill(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问磨", "战斗里不能问磨", "收了摊再问", "交易时不能问", "问磨只在星落镇")
	a.nearYard(l, millX, millY, millNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := millLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "millAt"), "磨还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "millAt"), "对方的磨还没问完")
		name = str(p["name"])
	}
	next := t + millWait
	show := t + millShow
	row["millAt"] = next
	row["millN"] = num(row["millN"]) + 1
	row["millLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markMill(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["millAt"] = next
		themRow["millN"] = num(themRow["millN"]) + 1
		themRow["millLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markMill(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在磨坊问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了磨。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillMill(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, grinds := a.yardBoard("mill_grinds")
	_, sieves := a.yardBoard("mill_sieves")
	quernUntil := a.laneReadyAt(id, row, "quernAt")
	millUntil := a.laneReadyAt(id, row, "millAt")
	s["mill"] = M{
		"grind": M{
			"today": num(row["grindDay"]) == day, "sat": num(row["grindN"]),
			"count": len(grinds), "cap": grindCap, "rows": a.grindSpots(),
			"spot": yardSpot(grindX, grindY, grindNear),
		},
		"sieve": M{
			"today": num(row["sieveDay"]) == day, "sat": num(row["sieveN"]), "sieve": str(row["sieveId"]),
			"sieves": millSieves, "count": len(sieves), "cap": sieveCap, "rows": a.sieveSpots(),
			"spot": yardSpot(sieveX, sieveY, sieveNear),
		},
		"quern": M{
			"until": quernUntil, "ready": now() >= quernUntil, "wait": quernWait, "sat": num(row["quernN"]),
			"spot": yardSpot(quernX, quernY, quernNear),
		},
		"ask": M{
			"until": millUntil, "ready": now() >= millUntil, "wait": millWait,
			"sat": num(row["millN"]), "line": str(row["millLine"]),
			"alone": millAlone, "with": millTogether,
			"spot": yardSpot(millX, millY, millNear),
		},
	}
}
