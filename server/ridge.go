// 北坪：炼药、合宠、打造、炼金。
// 只在星落镇、广场北边的空坪上停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚和窑棚。
// 药和窝都不是物品，不进背包，也不跟采露、抛竿、料理、合剂、晾巾、贴笺、铺纸、换箩、换样、培土、添柴、揉坯共用任何计数。
// 合剂仍是凝胶丸和露茶包。合灵仍只收召唤兽。制造、淬炼和打造任务仍走原来的窗口。
// 磨坊仍在东北屋西南。晾巾仍在东北屋南边。龛前仍在镇北石龛。广场喂雀仍在中间。

package main

import "strings"

// anvilWait 敲完一下要歇这么久。人不被钉在砧边，步速也不读它。
const anvilWait = 20000.0

// anvilShow 旁边的人看见「砧」的这一小会儿。
const anvilShow = 8000.0

const brewShow = 8000.0
const pairShow = 8000.0
const giltWait = 20000.0
const giltShow = 8000.0

// 坪上同时留着的药和窝。满了就等下一天，不挤掉别人的。
const brewCap = 6
const pairCap = 6

// 药臼在镇北坪，广场北边、北门南边。不在龛前，也不在磨盘上。
const brewX = 552.0
const brewY = 307.0
const brewNear = 32.0

// 宠窝在药臼东边。合宠不改召唤兽，也不走合灵。
const pairX = 618.0
const pairY = 307.0
const pairNear = 32.0

// 砧台在宠窝东边。打造不进制造窗口，也不淬炼。
const anvilX = 684.0
const anvilY = 307.0
const anvilNear = 32.0

// 问位在砧台东边。人要站在这里才能炼金。不加金币。
const giltX = 750.0
const giltY = 307.0
const giltNear = 32.0

// ridgePairs 只能合现成的三样。不能自己写，也不改宠物根骨。
var ridgePairs = []M{
	{"id": "beside", "name": "并坐", "color": "#e7c9a8", "text": "并坐一处。根骨不动。"},
	{"id": "meal", "name": "同食", "color": "#d2a15a", "text": "同食一窝。不喂元息。"},
	{"id": "paw", "name": "歇爪", "color": "#8fafa0", "text": "歇一下爪。不出战。"},
}

// giltAlone 自己问这一金。应句是写死的，不加金币。
var giltAlone = []M{
	{"id": "still", "text": "屑还在。", "reply": "屑不应。这一句已经问过了。"},
	{"id": "road", "text": "屑还在，人先停一下。", "reply": "问过金。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这屑。", "reply": "屑认这个停。不加金币。"},
}

// giltTogether 请已经在镇上的好友。仍是现成的三句，不转物品，也不转金币。
var giltTogether = []M{
	{"id": "share", "text": "一同在坪上看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一屑。"},
	{"id": "meet", "text": "人到了，先在北坪见一面。"},
}

func pairByID(id string) M {
	for _, row := range ridgePairs {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func giltLine(id string, with bool) M {
	list := giltAlone
	if with {
		list = giltTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownBrew(s M) string  { return shownMark(s, "brewUntil", "brewWord", "药") }
func shownPair(s M) string  { return shownMark(s, "pairUntil", "pairWord", "宠") }
func shownAnvil(s M) string { return shownMark(s, "anvilUntil", "anvilWord", "砧") }
func shownGilt(s M) string  { return shownMark(s, "giltUntil", "giltWord", "金") }

// carriedPet 读已经带着的宠物。召唤兽仍走合灵，这里不读它们，也不改任何一栏。
func (a *App) carriedPet(id string) M {
	rows := a.rows("SELECT id, template_id, active FROM player_pets WHERE player_id=? ORDER BY active DESC, created_at ASC", id)
	var fallback M
	for _, row := range rows {
		if petRole(a.def("pets", str(row["template_id"]))) != "pet" {
			continue
		}
		if truth(row["active"]) {
			return row
		}
		if fallback == nil {
			fallback = row
		}
	}
	return fallback
}

func (a *App) petLabel(owner, petID string) string {
	if petID == "" {
		return ""
	}
	row := a.one("SELECT template_id FROM player_pets WHERE id=? AND player_id=?", petID, owner)
	if row == nil {
		return ""
	}
	return str(a.def("pets", str(row["template_id"]))["name"])
}

func (a *App) brewSpots() []M {
	_, rows := a.yardBoard("ridge_brews")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) nestSpots() []M {
	_, rows := a.yardBoard("ridge_nests")
	out := []M{}
	for _, row := range rows {
		pair := pairByID(str(row["pair"]))
		color, name := "#e7c9a8", "并坐"
		if pair != nil {
			color, name = str(pair["color"]), str(pair["name"])
		}
		out = append(out, M{
			"name": row["name"], "pair": str(row["pair"]), "pairName": name, "pet": str(row["pet"]), "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// brewDose 在北坪药臼上碾一下。一天一次。药不进背包，也不算合剂。
func (a *App) brewDose(id string) {
	l := a.laneLive(id, "切回冒险才能炼药", "战斗里不能炼药", "收了摊再炼", "交易时不能炼", "北坪只在星落镇")
	a.nearYard(l, brewX, brewY, brewNear, "再走近药臼")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["brewDay"]) != day, "今天已经炼过药")
	board, rows := a.yardBoard("ridge_brews")
	check(float64(len(rows)) < brewCap, "坪上的药已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("ridge_brews", board)
	row["brewDay"] = day
	row["brewN"] = num(row["brewN"]) + 1
	a.writeFolio(id, row)
	l.State["brewUntil"] = now() + brewShow
	l.State["brewWord"] = "药"
	a.toast(id, "碾过一剂。药不进背包，也不算合剂")
	a.notify(id)
}

// pairNest 在宠窝上合一下现成的样子。一天一次。只记下带着的宠物，不改根骨，也不走合灵。
func (a *App) pairNest(id, pairID string) {
	l := a.laneLive(id, "切回冒险才能合宠", "战斗里不能合宠", "收了摊再合", "交易时不能合", "北坪只在星落镇")
	pair := pairByID(pairID)
	check(pair != nil, "没有这一样")
	a.nearYard(l, pairX, pairY, pairNear, "再走近宠窝")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["pairDay"]) != day, "今天已经合过宠")
	board, rows := a.yardBoard("ridge_nests")
	check(float64(len(rows)) < pairCap, "坪上的窝已经够多了")
	pet := a.carriedPet(id)
	petID, petName := "", ""
	if pet != nil {
		petID = str(pet["id"])
		petName = str(a.def("pets", str(pet["template_id"]))["name"])
	}
	rows = append(rows, M{
		"name": str(l.State["name"]), "pair": str(pair["id"]), "pet": petName,
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("ridge_nests", board)
	row["pairDay"] = day
	row["pairN"] = num(row["pairN"]) + 1
	row["pairId"] = str(pair["id"])
	row["pairPet"] = petID
	a.writeFolio(id, row)
	l.State["pairUntil"] = now() + pairShow
	l.State["pairWord"] = "宠"
	if petName != "" {
		a.toast(id, "和"+petName+str(pair["name"])+"。根骨没动，合灵也不读这里")
	} else {
		a.toast(id, "记下了一处"+str(pair["name"])+"。身边还没有宠物")
	}
	a.notify(id)
}

// tapAnvil 在砧台上敲一下。歇 20 秒。不改步速，不涨制造熟练，也不算打造任务。
func (a *App) tapAnvil(id string) {
	l := a.laneLive(id, "切回冒险才能打造", "战斗里不能打造", "收了摊再敲", "交易时不能敲", "北坪只在星落镇")
	a.nearYard(l, anvilX, anvilY, anvilNear, "再走近砧台")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "anvilAt"), "砧还没歇")
	next := t + anvilWait
	row["anvilAt"] = next
	row["anvilN"] = num(row["anvilN"]) + 1
	a.writeFolio(id, row)
	l.State["anvilAt"] = next
	l.State["anvilUntil"] = t + anvilShow
	l.State["anvilWord"] = "砧"
	a.toast(id, "敲过一下砧。制造熟练没涨，打造任务也不算")
	a.notify(id)
}

func (a *App) markGilt(l *Live, until, show float64) {
	l.State["giltAt"] = until
	l.State["giltUntil"] = show
	l.State["giltWord"] = "金"
}

// askGilt 在问位炼一下金。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askGilt(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能炼金", "战斗里不能炼金", "收了摊再炼", "交易时不能炼", "炼金只在星落镇")
	a.nearYard(l, giltX, giltY, giltNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := giltLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "giltAt"), "金还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "giltAt"), "对方的金还没问完")
		name = str(p["name"])
	}
	next := t + giltWait
	show := t + giltShow
	row["giltAt"] = next
	row["giltN"] = num(row["giltN"]) + 1
	row["giltLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markGilt(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["giltAt"] = next
		themRow["giltN"] = num(themRow["giltN"]) + 1
		themRow["giltLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markGilt(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在北坪问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了金。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillRidge(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, brews := a.yardBoard("ridge_brews")
	_, nests := a.yardBoard("ridge_nests")
	anvilUntil := a.laneReadyAt(id, row, "anvilAt")
	giltUntil := a.laneReadyAt(id, row, "giltAt")
	s["ridge"] = M{
		"brew": M{
			"today": num(row["brewDay"]) == day, "sat": num(row["brewN"]),
			"count": len(brews), "cap": brewCap, "rows": a.brewSpots(),
			"spot": yardSpot(brewX, brewY, brewNear),
		},
		"pair": M{
			"today": num(row["pairDay"]) == day, "sat": num(row["pairN"]), "pair": str(row["pairId"]),
			"pet": a.petLabel(id, str(row["pairPet"])),
			"pairs": ridgePairs, "count": len(nests), "cap": pairCap, "rows": a.nestSpots(),
			"spot": yardSpot(pairX, pairY, pairNear),
		},
		"anvil": M{
			"until": anvilUntil, "ready": now() >= anvilUntil, "wait": anvilWait, "sat": num(row["anvilN"]),
			"spot": yardSpot(anvilX, anvilY, anvilNear),
		},
		"ask": M{
			"until": giltUntil, "ready": now() >= giltUntil, "wait": giltWait,
			"sat": num(row["giltN"]), "line": str(row["giltLine"]),
			"alone": giltAlone, "with": giltTogether,
			"spot": yardSpot(giltX, giltY, giltNear),
		},
	}
}
