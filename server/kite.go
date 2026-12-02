// 鸢场：起鸢、换鸢、收线、问鸢。
// 只在星落镇、北屋北边的空地上停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪和师席。
// 鸢不进背包，也不是河灯，不在月光湖。收线不抛竿。问鸢不进茶席，也不进师席。
// 北屋南檐仍是躲雨的地方。龛前仍在镇北石龛。师席仍在东北屋北边。

package main

import "strings"

// reelWait 收完一下要歇这么久。人不被钉在轴边，步速也不读它。
const reelWait = 20000.0

// reelShow 旁边的人看见「轴」的这一小会儿。
const reelShow = 8000.0

const liftShow = 8000.0
const faceShow = 8000.0
const kiteWait = 20000.0
const kiteShow = 8000.0

// 场上同时留着的鸢和换上的面。满了就等下一天，不挤掉别人的。
const liftCap = 6
const faceCap = 6

// 鸢架在北屋北边、屋子东头的空地上。从广场直线走得到，不穿屋子，也不在南檐。
const liftX = 272.0
const liftY = 24.0
const liftNear = 16.0

// 鸢案在鸢架东边。面不进背包，也不是河灯，也不是巾。
const faceX = 308.0
const faceY = 24.0
const faceNear = 16.0

// 线轴在鸢案东边。收线不抛竿，也不放河灯。
const reelX = 344.0
const reelY = 24.0
const reelNear = 16.0

// 问位在线轴东边。人要站在这里才能问。不进师席，也不进茶席。
const kiteX = 378.0
const kiteY = 24.0
const kiteNear = 16.0

// kiteFaces 只能换现成的三面。不能自己写，也不进背包。
var kiteFaces = []M{
	{"id": "yan", "name": "燕鸢", "color": "#e7d7c4", "text": "一面燕鸢，停在案上。"},
	{"id": "die", "name": "蝶鸢", "color": "#d4b4c8", "text": "一面蝶鸢，不进背包。"},
	{"id": "he", "name": "鹤鸢", "color": "#e8eef2", "text": "一面鹤鸢，不是河灯。"},
}

// kiteAlone 自己问这一鸢。应句是写死的，不加金币。
var kiteAlone = []M{
	{"id": "still", "text": "鸢还在。", "reply": "风不应。这一句已经问过了。"},
	{"id": "road", "text": "线还在，人先停一下。", "reply": "问过鸢。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这鸢。", "reply": "鸢认这个停。不加金币。"},
}

// kiteTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var kiteTogether = []M{
	{"id": "share", "text": "一同在鸢边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一鸢。"},
	{"id": "meet", "text": "人到了，先在鸢场见一面。"},
}

func kiteFaceByID(id string) M {
	for _, row := range kiteFaces {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func kiteLine(id string, with bool) M {
	list := kiteAlone
	if with {
		list = kiteTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownLift(s M) string { return shownMark(s, "liftUntil", "liftWord", "鸢") }
func shownFace(s M) string { return shownMark(s, "faceUntil", "faceWord", "面") }
func shownReel(s M) string { return shownMark(s, "reelUntil", "reelWord", "轴") }
func shownKite(s M) string { return shownMark(s, "kiteUntil", "kiteWord", "翔") }

func (a *App) liftSpots() []M {
	_, rows := a.yardBoard("kite_lifts")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) faceSpots() []M {
	_, rows := a.yardBoard("kite_faces")
	out := []M{}
	for _, row := range rows {
		face := kiteFaceByID(str(row["face"]))
		color, name := "#e7d7c4", "燕鸢"
		if face != nil {
			color, name = str(face["color"]), str(face["name"])
		}
		out = append(out, M{
			"name": row["name"], "face": str(row["face"]), "faceName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// raiseLift 在鸢架上起一只。一天一次。鸢不进背包。
func (a *App) raiseLift(id string) {
	l := a.laneLive(id, "切回冒险才能起鸢", "战斗里不能起鸢", "收了摊再起", "交易时不能起", "鸢场只在星落镇")
	a.nearYard(l, liftX, liftY, liftNear, "再走近鸢架")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["liftDay"]) != day, "今天已经起过鸢")
	board, rows := a.yardBoard("kite_lifts")
	check(float64(len(rows)) < liftCap, "场上的鸢已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("kite_lifts", board)
	row["liftDay"] = day
	row["liftN"] = num(row["liftN"]) + 1
	a.writeFolio(id, row)
	l.State["liftUntil"] = now() + liftShow
	l.State["liftWord"] = "鸢"
	a.toast(id, "起过一只鸢。鸢不进背包")
	a.notify(id)
}

// setFace 在鸢案上换一面现成的鸢。一天一次。面不进背包，也不是河灯，不进衣橱。
func (a *App) setFace(id, faceID string) {
	l := a.laneLive(id, "切回冒险才能换鸢", "战斗里不能换鸢", "收了摊再换", "交易时不能换", "鸢场只在星落镇")
	face := kiteFaceByID(faceID)
	check(face != nil, "没有这一面")
	a.nearYard(l, faceX, faceY, faceNear, "再走近鸢案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["faceDay"]) != day, "今天已经换过鸢")
	board, rows := a.yardBoard("kite_faces")
	check(float64(len(rows)) < faceCap, "案上的鸢已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "face": str(face["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("kite_faces", board)
	row["faceDay"] = day
	row["faceN"] = num(row["faceN"]) + 1
	row["faceId"] = str(face["id"])
	a.writeFolio(id, row)
	l.State["faceUntil"] = now() + faceShow
	l.State["faceWord"] = "面"
	a.toast(id, "换上了"+str(face["name"])+"。鸢不进背包，也不是河灯")
	a.notify(id)
}

// windReel 在线轴上收一下。歇 20 秒。不改步速，也不抛竿。
func (a *App) windReel(id string) {
	l := a.laneLive(id, "切回冒险才能收线", "战斗里不能收线", "收了摊再收", "交易时不能收", "鸢场只在星落镇")
	a.nearYard(l, reelX, reelY, reelNear, "再走近线轴")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "reelAt"), "线还没收完")
	next := t + reelWait
	row["reelAt"] = next
	row["reelN"] = num(row["reelN"]) + 1
	a.writeFolio(id, row)
	l.State["reelAt"] = next
	l.State["reelUntil"] = t + reelShow
	l.State["reelWord"] = "轴"
	a.toast(id, "收过一下线。步子没变")
	a.notify(id)
}

func (a *App) markKite(l *Live, until, show float64) {
	l.State["kiteAt"] = until
	l.State["kiteUntil"] = show
	l.State["kiteWord"] = "翔"
}

// askKite 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askKite(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问鸢", "战斗里不能问鸢", "收了摊再问", "交易时不能问", "问鸢只在星落镇")
	a.nearYard(l, kiteX, kiteY, kiteNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := kiteLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "kiteAt"), "鸢还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "kiteAt"), "对方的鸢还没问完")
		name = str(p["name"])
	}
	next := t + kiteWait
	show := t + kiteShow
	row["kiteAt"] = next
	row["kiteN"] = num(row["kiteN"]) + 1
	row["kiteLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markKite(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["kiteAt"] = next
		themRow["kiteN"] = num(themRow["kiteN"]) + 1
		themRow["kiteLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markKite(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在鸢场问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了鸢。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillKite(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, lifts := a.yardBoard("kite_lifts")
	_, faces := a.yardBoard("kite_faces")
	reelUntil := a.laneReadyAt(id, row, "reelAt")
	kiteUntil := a.laneReadyAt(id, row, "kiteAt")
	s["kite"] = M{
		"lift": M{
			"today": num(row["liftDay"]) == day, "sat": num(row["liftN"]),
			"count": len(lifts), "cap": liftCap, "rows": a.liftSpots(),
			"spot": yardSpot(liftX, liftY, liftNear),
		},
		"face": M{
			"today": num(row["faceDay"]) == day, "sat": num(row["faceN"]), "face": str(row["faceId"]),
			"faces": kiteFaces, "count": len(faces), "cap": faceCap, "rows": a.faceSpots(),
			"spot": yardSpot(faceX, faceY, faceNear),
		},
		"reel": M{
			"until": reelUntil, "ready": now() >= reelUntil, "wait": reelWait, "sat": num(row["reelN"]),
			"spot": yardSpot(reelX, reelY, reelNear),
		},
		"ask": M{
			"until": kiteUntil, "ready": now() >= kiteUntil, "wait": kiteWait,
			"sat": num(row["kiteN"]), "line": str(row["kiteLine"]),
			"alone": kiteAlone, "with": kiteTogether,
			"spot": yardSpot(kiteX, kiteY, kiteNear),
		},
	}
}
