// 槽棚：添料、换料、拂槽、问槽。
// 只在星落镇西边、西圃南边的棚里停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾和南灶。
// 料不是物品，不进背包，也不跟采露、抛竿、料理、合剂、添柴、培土、喂雀、坐骑预览共用任何计数。

package main

import "strings"

// troughWait 拂完一下要歇这么久。人不被钉在槽边，步速也不读它。
const troughWait = 20000.0

// troughShow 旁边的人看见「槽」的这一小会儿。
const troughShow = 8000.0

const hayShow = 8000.0
const mashShow = 8000.0
const oatWait = 20000.0
const oatShow = 8000.0

// 棚里同时留着的料。满了就等下一天，不挤掉别人的。
const hayCap = 6
const mashCap = 6

// 料架在镇西，广场西边、西圃南边。不在土畦、井台、柴架和广场上。
const hayX = 140.0
const hayY = 460.0
const hayNear = 56.0

// 料案在料架东边。料不进背包，也不是粥。
const mashX = 260.0
const mashY = 480.0
const mashNear = 56.0

// 槽台在料架南边。拂槽不扫阶，不拂灶，也不拂叶。
const troughX = 140.0
const troughY = 580.0
const troughNear = 56.0

// 问位在槽台东边。人要站在这里才能问。不在灶的问位，也不在圃边。
const oatX = 260.0
const oatY = 600.0
const oatNear = 56.0

// cribMashes 只能换现成的三槽。不能自己写，也不进背包。
var cribMashes = []M{
	{"id": "dry", "name": "干草", "color": "#c6a15a", "text": "一槽干草，添在棚里。"},
	{"id": "bean", "name": "豆秸", "color": "#7f9a62", "text": "一槽豆秸，不进背包。"},
	{"id": "bran", "name": "麸料", "color": "#e6c56a", "text": "一槽麸料，不是粥。"},
}

// oatAlone 自己问这一槽。应句是写死的，不加金币。
var oatAlone = []M{
	{"id": "still", "text": "槽还在。", "reply": "料不应。这一句已经问过了。"},
	{"id": "road", "text": "料还在，人先停一下。", "reply": "问过槽。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这槽。", "reply": "槽认这个停。不加金币。"},
}

// oatTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var oatTogether = []M{
	{"id": "share", "text": "一同在槽边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一槽。"},
	{"id": "meet", "text": "人到了，先在槽棚见一面。"},
}

func mashByID(id string) M {
	for _, row := range cribMashes {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func oatLine(id string, with bool) M {
	list := oatAlone
	if with {
		list = oatTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownHay(s M) string    { return shownMark(s, "hayUntil", "hayWord", "料") }
func shownMash(s M) string   { return shownMark(s, "mashUntil", "mashWord", "草") }
func shownTrough(s M) string { return shownMark(s, "troughUntil", "troughWord", "槽") }
func shownOat(s M) string    { return shownMark(s, "oatUntil", "oatWord", "秣") }

func (a *App) haySpots() []M {
	_, rows := a.yardBoard("crib_hays")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) mashSpots() []M {
	_, rows := a.yardBoard("crib_mashes")
	out := []M{}
	for _, row := range rows {
		mash := mashByID(str(row["mash"]))
		color, name := "#c6a15a", "干草"
		if mash != nil {
			color, name = str(mash["color"]), str(mash["name"])
		}
		out = append(out, M{
			"name": row["name"], "mash": str(row["mash"]), "mashName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// stackHay 在槽棚料架上添一下。一天一次。料不进背包。
func (a *App) stackHay(id string) {
	l := a.laneLive(id, "切回冒险才能添料", "战斗里不能添料", "收了摊再添", "交易时不能添", "槽棚只在星落镇")
	a.nearYard(l, hayX, hayY, hayNear, "再走近料架")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["hayDay"]) != day, "今天已经添过料")
	board, rows := a.yardBoard("crib_hays")
	check(float64(len(rows)) < hayCap, "棚里的料已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("crib_hays", board)
	row["hayDay"] = day
	row["hayN"] = num(row["hayN"]) + 1
	a.writeFolio(id, row)
	l.State["hayUntil"] = now() + hayShow
	l.State["hayWord"] = "料"
	a.toast(id, "添过一把料。料不进背包")
	a.notify(id)
}

// setMash 在料案上换一槽现成的。一天一次。料不进背包，也不是粥，不涨料理熟练。
func (a *App) setMash(id, mashID string) {
	l := a.laneLive(id, "切回冒险才能换料", "战斗里不能换料", "收了摊再换", "交易时不能换", "槽棚只在星落镇")
	mash := mashByID(mashID)
	check(mash != nil, "没有这一槽")
	a.nearYard(l, mashX, mashY, mashNear, "再走近料案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["mashDay"]) != day, "今天已经换过料")
	board, rows := a.yardBoard("crib_mashes")
	check(float64(len(rows)) < mashCap, "棚里的料已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "mash": str(mash["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("crib_mashes", board)
	row["mashDay"] = day
	row["mashN"] = num(row["mashN"]) + 1
	row["mashId"] = str(mash["id"])
	a.writeFolio(id, row)
	l.State["mashUntil"] = now() + mashShow
	l.State["mashWord"] = "草"
	a.toast(id, "换上了"+str(mash["name"])+"。料不进背包，也不是粥")
	a.notify(id)
}

// brushTrough 在槽台上拂一下。歇 20 秒。不改步速，也不拂灶。
func (a *App) brushTrough(id string) {
	l := a.laneLive(id, "切回冒险才能拂槽", "战斗里不能拂槽", "收了摊再拂", "交易时不能拂", "槽棚只在星落镇")
	a.nearYard(l, troughX, troughY, troughNear, "再走近槽台")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "troughAt"), "槽还没歇")
	next := t + troughWait
	row["troughAt"] = next
	row["troughN"] = num(row["troughN"]) + 1
	a.writeFolio(id, row)
	l.State["troughAt"] = next
	l.State["troughUntil"] = t + troughShow
	l.State["troughWord"] = "槽"
	a.toast(id, "拂过一下槽。步子没变")
	a.notify(id)
}

func (a *App) markOat(l *Live, until, show float64) {
	l.State["oatAt"] = until
	l.State["oatUntil"] = show
	l.State["oatWord"] = "秣"
}

// askCrib 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askCrib(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问槽", "战斗里不能问槽", "收了摊再问", "交易时不能问", "问槽只在星落镇")
	a.nearYard(l, oatX, oatY, oatNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := oatLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "oatAt"), "槽还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "oatAt"), "对方的槽还没问完")
		name = str(p["name"])
	}
	next := t + oatWait
	show := t + oatShow
	row["oatAt"] = next
	row["oatN"] = num(row["oatN"]) + 1
	row["oatLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markOat(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["oatAt"] = next
		themRow["oatN"] = num(themRow["oatN"]) + 1
		themRow["oatLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markOat(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在槽棚问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了槽。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillCrib(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, hays := a.yardBoard("crib_hays")
	_, mashes := a.yardBoard("crib_mashes")
	troughUntil := a.laneReadyAt(id, row, "troughAt")
	oatUntil := a.laneReadyAt(id, row, "oatAt")
	s["crib"] = M{
		"hay": M{
			"today": num(row["hayDay"]) == day, "sat": num(row["hayN"]),
			"count": len(hays), "cap": hayCap, "rows": a.haySpots(),
			"spot": yardSpot(hayX, hayY, hayNear),
		},
		"mash": M{
			"today": num(row["mashDay"]) == day, "sat": num(row["mashN"]), "mash": str(row["mashId"]),
			"mashes": cribMashes, "count": len(mashes), "cap": mashCap, "rows": a.mashSpots(),
			"spot": yardSpot(mashX, mashY, mashNear),
		},
		"trough": M{
			"until": troughUntil, "ready": now() >= troughUntil, "wait": troughWait, "sat": num(row["troughN"]),
			"spot": yardSpot(troughX, troughY, troughNear),
		},
		"oat": M{
			"until": oatUntil, "ready": now() >= oatUntil, "wait": oatWait,
			"sat": num(row["oatN"]), "line": str(row["oatLine"]),
			"alone": oatAlone, "with": oatTogether,
			"spot": yardSpot(oatX, oatY, oatNear),
		},
	}
}
