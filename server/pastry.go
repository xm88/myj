// 糕饼铺：蒸糕、换糕、拂屉、问糕。
// 只在星落镇、石龛南边和北坪北边之间的空地上停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场、星台、酒肆、扇庄、花铺和伞铺。
// 糕都不进背包，也不进衣橱。蒸糕不是温粥，也不是温酒。拂屉不扫阶，也不拂灶，也不拂瓶，也不拂伞。问糕不进茶席，也不进师席。
// 龛前仍在镇北石龛。北坪仍在广场北边。南灶仍在南边。酒肆仍在北屋西侧。

package main

import "strings"

// trayWait 拂完一下要歇这么久。人不被钉在屉边，步速也不读它。
const trayWait = 20000.0

// trayShow 旁边的人看见「屉」的这一小会儿。
const trayShow = 8000.0

const steamShow = 8000.0
const cakeShow = 8000.0
const pastryWait = 20000.0
const pastryShow = 8000.0

// 铺上同时留着的蒸痕和换上的糕。满了就等下一天，不挤掉别人的。
const steamCap = 6
const cakeCap = 6

// 糕笼在石龛南边、北坪北边的空地上。从广场直线走得到，不穿屋子，也不在龛前。
const steamX = 678.0
const steamY = 242.0
const steamNear = 12.0

// 糕案在糕笼东边。糕不进背包，也不进衣橱。
const cakeX = 702.0
const cakeY = 244.0
const cakeNear = 12.0

// 屉台在糕案北边。拂屉不扫阶，也不拂灶。
const trayX = 720.0
const trayY = 228.0
const trayNear = 12.0

// 问位在屉台东边。人要站在这里才能问。不进茶席，也不进师席。
const pastryX = 738.0
const pastryY = 244.0
const pastryNear = 12.0

// pastryCakes 只能换现成的三块。不能自己写，也不进背包。
var pastryCakes = []M{
	{"id": "sugar", "name": "糖糕", "color": "#e2c48a", "text": "一块糖糕，停在案上。"},
	{"id": "jujube", "name": "枣糕", "color": "#c47a5a", "text": "一块枣糕，不进背包。"},
	{"id": "osman", "name": "桂糕", "color": "#e7d7a0", "text": "一块桂糕，不是粥。"},
}

// pastryAlone 自己问这一铺。应句是写死的，不加金币。
var pastryAlone = []M{
	{"id": "still", "text": "糕还热着。", "reply": "笼不应。这一句已经问过了。"},
	{"id": "road", "text": "糕还在，人先停一下。", "reply": "问过糕。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这糕。", "reply": "铺认这个停。不加金币。"},
}

// pastryTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var pastryTogether = []M{
	{"id": "share", "text": "一同在糕边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一糕。"},
	{"id": "meet", "text": "人到了，先在糕饼铺见一面。"},
}

func pastryCakeByID(id string) M {
	for _, row := range pastryCakes {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func pastryLine(id string, with bool) M {
	list := pastryAlone
	if with {
		list = pastryTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownSteam(s M) string  { return shownMark(s, "steamUntil", "steamWord", "蒸") }
func shownCake(s M) string   { return shownMark(s, "cakeUntil", "cakeWord", "糕") }
func shownTray(s M) string   { return shownMark(s, "trayUntil", "trayWord", "屉") }
func shownPastry(s M) string { return shownMark(s, "pastryUntil", "pastryWord", "问") }

func (a *App) steamSpots() []M {
	_, rows := a.yardBoard("pastry_steams")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) cakeSpots() []M {
	_, rows := a.yardBoard("pastry_cakes")
	out := []M{}
	for _, row := range rows {
		cake := pastryCakeByID(str(row["cake"]))
		color, name := "#e2c48a", "糖糕"
		if cake != nil {
			color, name = str(cake["color"]), str(cake["name"])
		}
		out = append(out, M{
			"name": row["name"], "cake": str(row["cake"]), "cakeName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// steamPastry 在糕笼上蒸一块。一天一次。糕不进背包。
func (a *App) steamPastry(id string) {
	l := a.laneLive(id, "切回冒险才能蒸糕", "战斗里不能蒸糕", "收了摊再蒸", "交易时不能蒸", "糕饼铺只在星落镇")
	a.nearYard(l, steamX, steamY, steamNear, "再走近糕笼")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["steamDay"]) != day, "今天已经蒸过糕")
	board, rows := a.yardBoard("pastry_steams")
	check(float64(len(rows)) < steamCap, "笼上的糕已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("pastry_steams", board)
	row["steamDay"] = day
	row["steamN"] = num(row["steamN"]) + 1
	a.writeFolio(id, row)
	l.State["steamUntil"] = now() + steamShow
	l.State["steamWord"] = "蒸"
	a.toast(id, "蒸过一块糕。糕不进背包")
	a.notify(id)
}

// setCake 在糕案上换一块现成的糕。一天一次。糕不进背包，也不进衣橱。
func (a *App) setCake(id, cakeID string) {
	l := a.laneLive(id, "切回冒险才能换糕", "战斗里不能换糕", "收了摊再换", "交易时不能换", "糕饼铺只在星落镇")
	cake := pastryCakeByID(cakeID)
	check(cake != nil, "没有这一块")
	a.nearYard(l, cakeX, cakeY, cakeNear, "再走近糕案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["cakeDay"]) != day, "今天已经换过糕")
	board, rows := a.yardBoard("pastry_cakes")
	check(float64(len(rows)) < cakeCap, "案上的糕已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "cake": str(cake["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("pastry_cakes", board)
	row["cakeDay"] = day
	row["cakeN"] = num(row["cakeN"]) + 1
	row["cakeId"] = str(cake["id"])
	a.writeFolio(id, row)
	l.State["cakeUntil"] = now() + cakeShow
	l.State["cakeWord"] = "糕"
	a.toast(id, "换上了"+str(cake["name"])+"。糕不进背包，也不进衣橱")
	a.notify(id)
}

// wipeTray 在屉台上拂一下。歇 20 秒。不改步速，也不扫阶。
func (a *App) wipeTray(id string) {
	l := a.laneLive(id, "切回冒险才能拂屉", "战斗里不能拂屉", "收了摊再拂", "交易时不能拂", "糕饼铺只在星落镇")
	a.nearYard(l, trayX, trayY, trayNear, "再走近屉台")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "trayAt"), "屉还没拂完")
	next := t + trayWait
	row["trayAt"] = next
	row["trayN"] = num(row["trayN"]) + 1
	a.writeFolio(id, row)
	l.State["trayAt"] = next
	l.State["trayUntil"] = t + trayShow
	l.State["trayWord"] = "屉"
	a.toast(id, "拂过一下屉。步子没变")
	a.notify(id)
}

func (a *App) markPastry(l *Live, until, show float64) {
	l.State["pastryAt"] = until
	l.State["pastryUntil"] = show
	l.State["pastryWord"] = "问"
}

// askPastry 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askPastry(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问糕", "战斗里不能问糕", "收了摊再问", "交易时不能问", "问糕只在星落镇")
	a.nearYard(l, pastryX, pastryY, pastryNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := pastryLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "pastryAt"), "糕还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "pastryAt"), "对方的糕还没问完")
		name = str(p["name"])
	}
	next := t + pastryWait
	show := t + pastryShow
	row["pastryAt"] = next
	row["pastryN"] = num(row["pastryN"]) + 1
	row["pastryLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markPastry(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["pastryAt"] = next
		themRow["pastryN"] = num(themRow["pastryN"]) + 1
		themRow["pastryLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markPastry(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在糕饼铺问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了糕。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillPastry(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, steams := a.yardBoard("pastry_steams")
	_, cakes := a.yardBoard("pastry_cakes")
	trayUntil := a.laneReadyAt(id, row, "trayAt")
	pastryUntil := a.laneReadyAt(id, row, "pastryAt")
	s["pastry"] = M{
		"steam": M{
			"today": num(row["steamDay"]) == day, "sat": num(row["steamN"]),
			"count": len(steams), "cap": steamCap, "rows": a.steamSpots(),
			"spot": yardSpot(steamX, steamY, steamNear),
		},
		"cake": M{
			"today": num(row["cakeDay"]) == day, "sat": num(row["cakeN"]), "cake": str(row["cakeId"]),
			"cakes": pastryCakes, "count": len(cakes), "cap": cakeCap, "rows": a.cakeSpots(),
			"spot": yardSpot(cakeX, cakeY, cakeNear),
		},
		"tray": M{
			"until": trayUntil, "ready": now() >= trayUntil, "wait": trayWait, "sat": num(row["trayN"]),
			"spot": yardSpot(trayX, trayY, trayNear),
		},
		"ask": M{
			"until": pastryUntil, "ready": now() >= pastryUntil, "wait": pastryWait,
			"sat": num(row["pastryN"]), "line": str(row["pastryLine"]),
			"alone": pastryAlone, "with": pastryTogether,
			"spot": yardSpot(pastryX, pastryY, pastryNear),
		},
	}
}
