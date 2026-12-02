// 绣棚：穿针、换样、拂架、问绣。
// 只在星落镇东南、东南屋外侧停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶、槽棚和磨坊。
// 线和纹都不是物品，不进背包，也不跟采露、抛竿、料理、合剂、晾巾、贴笺、铺纸、换箩共用任何计数。
// 贴笺仍在东南屋西墙。问句仍在东南屋北面。南灶、磨坊和月光湖都不在这里。

package main

import "strings"

// frameWait 拂完一下要歇这么久。人不被钉在架边，步速也不读它。
const frameWait = 20000.0

// frameShow 旁边的人看见「架」的这一小会儿。
const frameShow = 8000.0

const needleShow = 8000.0
const motifShow = 8000.0
const loomWait = 20000.0
const loomShow = 8000.0

// 架上同时留着的针和纹。满了就等下一天，不挤掉别人的。
const needleCap = 6
const motifCap = 6

// 针架在镇东南，东南屋南侧。不在西墙、句位、灶边和磨上。
const needleX = 940.0
const needleY = 774.0
const needleNear = 52.0

// 纹案在针架东边。纹不进背包，也不是巾，也不是纸。
const motifX = 1064.0
const motifY = 774.0
const motifNear = 52.0

// 绣架在东南屋东侧。拂架不扫阶，不拂灶，也不拂磨。
const frameX = 1174.0
const frameY = 600.0
const frameNear = 52.0

// 问位在绣架南边、东南屋东侧。人要站在这里才能问。不在句位，也不在磨的问位。
const loomX = 1174.0
const loomY = 716.0
const loomNear = 52.0

// loomMotifs 只能换现成的三纹。不能自己写，也不进背包。
var loomMotifs = []M{
	{"id": "yun", "name": "云纹", "color": "#d9e3ea", "text": "一纹云，停在架上。"},
	{"id": "hui", "name": "回纹", "color": "#c4513a", "text": "一纹回，不进背包。"},
	{"id": "ling", "name": "菱纹", "color": "#7f9a62", "text": "一纹菱，不是巾。"},
}

// loomAlone 自己问这一架。应句是写死的，不加金币。
var loomAlone = []M{
	{"id": "still", "text": "架还在。", "reply": "架不应。这一句已经问过了。"},
	{"id": "road", "text": "线还在，人先停一下。", "reply": "问过绣。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这架。", "reply": "架认这个停。不加金币。"},
}

// loomTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var loomTogether = []M{
	{"id": "share", "text": "一同在架边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一绣。"},
	{"id": "meet", "text": "人到了，先在绣棚见一面。"},
}

func motifByID(id string) M {
	for _, row := range loomMotifs {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func loomLine(id string, with bool) M {
	list := loomAlone
	if with {
		list = loomTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownNeedle(s M) string { return shownMark(s, "needleUntil", "needleWord", "针") }
func shownMotif(s M) string  { return shownMark(s, "motifUntil", "motifWord", "纹") }
func shownFrame(s M) string  { return shownMark(s, "frameUntil", "frameWord", "架") }
func shownLoom(s M) string   { return shownMark(s, "loomUntil", "loomWord", "绣") }

func (a *App) needleSpots() []M {
	_, rows := a.yardBoard("loom_needles")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) motifSpots() []M {
	_, rows := a.yardBoard("loom_motifs")
	out := []M{}
	for _, row := range rows {
		motif := motifByID(str(row["motif"]))
		color, name := "#d9e3ea", "云纹"
		if motif != nil {
			color, name = str(motif["color"]), str(motif["name"])
		}
		out = append(out, M{
			"name": row["name"], "motif": str(row["motif"]), "motifName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// threadNeedle 在绣棚针架上穿一下。一天一次。线不进背包。
func (a *App) threadNeedle(id string) {
	l := a.laneLive(id, "切回冒险才能穿针", "战斗里不能穿针", "收了摊再穿", "交易时不能穿", "绣棚只在星落镇")
	a.nearYard(l, needleX, needleY, needleNear, "再走近针架")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["needleDay"]) != day, "今天已经穿过针")
	board, rows := a.yardBoard("loom_needles")
	check(float64(len(rows)) < needleCap, "架上的针已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("loom_needles", board)
	row["needleDay"] = day
	row["needleN"] = num(row["needleN"]) + 1
	a.writeFolio(id, row)
	l.State["needleUntil"] = now() + needleShow
	l.State["needleWord"] = "针"
	a.toast(id, "穿过一针。线不进背包")
	a.notify(id)
}

// setMotif 在纹案上换一纹现成的。一天一次。纹不进背包，也不是巾，不进衣橱。
func (a *App) setMotif(id, motifID string) {
	l := a.laneLive(id, "切回冒险才能换样", "战斗里不能换样", "收了摊再换", "交易时不能换", "绣棚只在星落镇")
	motif := motifByID(motifID)
	check(motif != nil, "没有这一纹")
	a.nearYard(l, motifX, motifY, motifNear, "再走近纹案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["motifDay"]) != day, "今天已经换过样")
	board, rows := a.yardBoard("loom_motifs")
	check(float64(len(rows)) < motifCap, "案上的纹已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "motif": str(motif["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("loom_motifs", board)
	row["motifDay"] = day
	row["motifN"] = num(row["motifN"]) + 1
	row["motifId"] = str(motif["id"])
	a.writeFolio(id, row)
	l.State["motifUntil"] = now() + motifShow
	l.State["motifWord"] = "纹"
	a.toast(id, "换上了"+str(motif["name"])+"。纹不进背包，也不是巾")
	a.notify(id)
}

// brushFrame 在绣架上拂一下。歇 20 秒。不改步速，也不拂灶。
func (a *App) brushFrame(id string) {
	l := a.laneLive(id, "切回冒险才能拂架", "战斗里不能拂架", "收了摊再拂", "交易时不能拂", "绣棚只在星落镇")
	a.nearYard(l, frameX, frameY, frameNear, "再走近绣架")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "frameAt"), "架还没歇")
	next := t + frameWait
	row["frameAt"] = next
	row["frameN"] = num(row["frameN"]) + 1
	a.writeFolio(id, row)
	l.State["frameAt"] = next
	l.State["frameUntil"] = t + frameShow
	l.State["frameWord"] = "架"
	a.toast(id, "拂过一下架。步子没变")
	a.notify(id)
}

func (a *App) markLoom(l *Live, until, show float64) {
	l.State["loomAt"] = until
	l.State["loomUntil"] = show
	l.State["loomWord"] = "绣"
}

// askLoom 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askLoom(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问绣", "战斗里不能问绣", "收了摊再问", "交易时不能问", "问绣只在星落镇")
	a.nearYard(l, loomX, loomY, loomNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := loomLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "loomAt"), "架还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "loomAt"), "对方的架还没问完")
		name = str(p["name"])
	}
	next := t + loomWait
	show := t + loomShow
	row["loomAt"] = next
	row["loomN"] = num(row["loomN"]) + 1
	row["loomLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markLoom(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["loomAt"] = next
		themRow["loomN"] = num(themRow["loomN"]) + 1
		themRow["loomLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markLoom(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在绣棚问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了绣。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillLoom(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, needles := a.yardBoard("loom_needles")
	_, motifs := a.yardBoard("loom_motifs")
	frameUntil := a.laneReadyAt(id, row, "frameAt")
	loomUntil := a.laneReadyAt(id, row, "loomAt")
	s["loom"] = M{
		"needle": M{
			"today": num(row["needleDay"]) == day, "sat": num(row["needleN"]),
			"count": len(needles), "cap": needleCap, "rows": a.needleSpots(),
			"spot": yardSpot(needleX, needleY, needleNear),
		},
		"motif": M{
			"today": num(row["motifDay"]) == day, "sat": num(row["motifN"]), "motif": str(row["motifId"]),
			"motifs": loomMotifs, "count": len(motifs), "cap": motifCap, "rows": a.motifSpots(),
			"spot": yardSpot(motifX, motifY, motifNear),
		},
		"frame": M{
			"until": frameUntil, "ready": now() >= frameUntil, "wait": frameWait, "sat": num(row["frameN"]),
			"spot": yardSpot(frameX, frameY, frameNear),
		},
		"ask": M{
			"until": loomUntil, "ready": now() >= loomUntil, "wait": loomWait,
			"sat": num(row["loomN"]), "line": str(row["loomLine"]),
			"alone": loomAlone, "with": loomTogether,
			"spot": yardSpot(loomX, loomY, loomNear),
		},
	}
}
