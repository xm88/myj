// 巷里：抚琴、对弈、喂雀、檐下躲雨。
// 只在星落镇停一会儿。不加金币，不改伤害、掉落、税、门、步速和茶席。
// 碎渣不是物品，不进背包，也不跟采露共用任何计数。

package main

import "strings"

const laneTown = "town_starfall"

// qinWait 弹完或听完要歇这么久。人不被钉在琴边，步速也不读它。
const qinWait = 20000.0

// qinShow 旁边的人看见「琴」或「听」的这一小会儿。
const qinShow = 10000.0

const boardWait = 20000.0
const boardShow = 10000.0
const eaveWait = 16000.0
const eaveShow = 8000.0

// birdCap 广场上同时留着的麻雀。满了就等下一天，不挤掉别人的。
const birdCap = 8

// 广场在镇中心。出生点就在这一圈里，不用另开一张采集点。
const squareX = 600.0
const squareY = 460.0
const squareNear = 140.0

// 北屋南檐。点在屋子外面，走路的碰撞半径站得下。
const porchX = 150.0
const porchY = 210.0
const porchNear = 80.0

// qinTunes 只能弹现成的三支。不能自己写曲，也不附东西。
var qinTunes = []M{
	{"id": "fall", "name": "落星", "text": "星落下来的时候，弦慢一点。"},
	{"id": "eave", "name": "檐风", "text": "檐上的风，只弹这一小段。"},
	{"id": "tide", "name": "浅潮", "text": "潮声很远，琴声更近。"},
}

// boardAlone 和石棋对坐。应手是写死的，不算胜负，也不赌。
var boardAlone = []M{
	{"id": "first", "text": "我先落一子。", "reply": "石棋在对角应了一子。这一局不算输赢。"},
	{"id": "yield", "text": "让你一子。", "reply": "石棋把那一子推回。不记胜负。"},
	{"id": "watch", "text": "只看棋盘。", "reply": "石棋也收了手。只看着。"},
}

// boardTogether 请好友同坐。仍是现成的三句，不转物品，也不加金币。
var boardTogether = []M{
	{"id": "quiet", "text": "下完这一手就收。"},
	{"id": "slow", "text": "不争胜负，坐一会儿。"},
	{"id": "corner", "text": "落在角上，不谈路上的事。"},
}

func qinByID(id string) M {
	for _, row := range qinTunes {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func boardLine(id string, with bool) M {
	list := boardAlone
	if with {
		list = boardTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

// standingQin 街上没有人弹的时候，按时段给一支现成的。不改天气。
func standingQin(period string) M {
	switch period {
	case "morning", "late":
		return qinByID("eave")
	case "dusk", "night":
		return qinByID("tide")
	default:
		return qinByID("fall")
	}
}

func (a *App) laneReadyAt(id string, row M, key string) float64 {
	until := num(row[key])
	if l := a.live[id]; l != nil && l.State[key] != nil {
		if live := num(l.State[key]); live > until {
			until = live
		}
	}
	return until
}

func (a *App) laneLive(id, safe, fight, stall, trade, place string) *Live {
	l := a.mustLive(id)
	check(!truth(l.State["safe"]), safe)
	check(str(l.State["boutId"]) == "", fight)
	check(str(l.State["stallId"]) == "", stall)
	check(str(l.State["tradeId"]) == "", trade)
	check(str(l.State["mapId"]) == laneTown, place)
	return l
}

// townDrizzleOn 只问细雨这一层现在铺没铺在星落镇。不改天气 id，也不改细雨目录。
func (a *App) townDrizzleOn() bool {
	veil := a.veilNow(laneTown, a.period)
	return veil != nil && str(veil["id"]) == "town_drizzle"
}

func shownMark(s M, untilKey, wordKey, fallback string) string {
	if s == nil || num(s[untilKey]) <= now() {
		return ""
	}
	if word := str(s[wordKey]); word != "" {
		return word
	}
	return fallback
}

func shownQin(s M) string   { return shownMark(s, "qinUntil", "qinWord", "琴") }
func shownBoard(s M) string { return shownMark(s, "boardUntil", "boardWord", "棋") }
func shownEave(s M) string  { return shownMark(s, "eaveUntil", "eaveWord", "檐") }

// friendQin 只听已经在镇上、并且正在弹的好友。听别人的「听」不算。
func (a *App) friendQin(id string) (string, M) {
	for other, them := range a.live {
		if other == id || them == nil {
			continue
		}
		if str(them.State["mapId"]) != laneTown || shownQin(them.State) != "琴" {
			continue
		}
		if !a.acceptedFriend(id, other) {
			continue
		}
		tune := qinByID(str(them.State["qinTune"]))
		if tune == nil {
			continue
		}
		return str(them.State["name"]), tune
	}
	return "", nil
}

// playQin 在星落镇弹一支现成的曲子。不加金币，也不进茶席。
func (a *App) playQin(id, tuneID string) {
	l := a.laneLive(id, "切回冒险才能抚琴", "战斗里不能抚琴", "收了摊再抚琴", "交易时不能抚琴", "抚琴只在星落镇")
	tune := qinByID(tuneID)
	check(tune != nil, "没有这支曲子")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "qinAt"), "弦还没歇")
	next := t + qinWait
	row["qinAt"] = next
	row["qinN"] = num(row["qinN"]) + 1
	row["qinTune"] = str(tune["id"])
	a.writeFolio(id, row)
	l.State["qinAt"] = next
	l.State["qinUntil"] = t + qinShow
	l.State["qinWord"] = "琴"
	l.State["qinTune"] = str(tune["id"])
	a.toast(id, str(tune["text"]))
	a.notify(id)
}

// hearQin 听好友正在弹的，否则听街上按时候排好的那支。不记成自己弹过。
func (a *App) hearQin(id string) {
	l := a.laneLive(id, "切回冒险才能听", "战斗里不能听", "收了摊再听", "交易时不能听", "听琴只在星落镇")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "qinAt"), "弦还没歇")
	name, tune := a.friendQin(id)
	if tune == nil {
		tune = standingQin(a.period)
	}
	check(tune != nil, "没有这支曲子")
	next := t + qinWait
	row["qinAt"] = next
	row["qinHeard"] = str(tune["id"])
	a.writeFolio(id, row)
	l.State["qinAt"] = next
	l.State["qinUntil"] = t + qinShow
	l.State["qinWord"] = "听"
	var text string
	if name != "" {
		text = "听见" + name + "的「" + str(tune["name"]) + "」。"
	} else {
		text = "街上正弹着「" + str(tune["name"]) + "」。"
	}
	a.toast(id, text)
	a.notify(id)
}

// sitBoard 和石棋，或和已经在镇上的好友，对坐一手。不赌，不记胜负。
func (a *App) sitBoard(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能对弈", "战斗里不能对弈", "收了摊再对弈", "交易时不能对弈", "对弈只在星落镇")
	name = strings.TrimSpace(name)
	line := boardLine(lineID, name != "")
	check(line != nil, "没有这一手")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "boardAt"), "棋还没收")
	var other string
	var them *Live
	if name != "" {
		p := a.one("SELECT id,name FROM players WHERE name=?", name)
		check(p != nil, "找不到这个旅人")
		other = str(p["id"])
		check(other != id, "不能请自己")
		check(a.acceptedFriend(id, other), "先成为好友才能同坐")
		them = a.live[other]
		check(them != nil && !truth(them.State["safe"]), "对方这会儿不在镇上")
		check(str(them.State["mapId"]) == laneTown, "对方不在星落镇")
		check(str(them.State["boutId"]) == "", "对方正在战斗")
		check(t >= a.laneReadyAt(other, a.folioRow(other), "boardAt"), "对方的棋还没收")
		name = str(p["name"])
	}
	next := t + boardWait
	show := t + boardShow
	row["boardAt"] = next
	row["boardN"] = num(row["boardN"]) + 1
	row["boardLine"] = str(line["id"])
	a.writeFolio(id, row)
	l.State["boardAt"] = next
	l.State["boardUntil"] = show
	l.State["boardWord"] = "棋"
	if other != "" {
		themRow := a.folioRow(other)
		themRow["boardAt"] = next
		themRow["boardN"] = num(themRow["boardN"]) + 1
		themRow["boardLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		them.State["boardAt"] = next
		them.State["boardUntil"] = show
		them.State["boardWord"] = "棋"
		a.toast(other, str(a.player(id)["name"])+" 邀你对坐："+str(line["text"]))
		a.toast(id, "和"+name+"对坐。不赌，也不记胜负")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) birdBoard() (M, []M) {
	raw := M{}
	if row := a.one("SELECT value FROM world_state WHERE key='sparrows'"); row != nil {
		raw = obj(parse(str(row["value"])))
	}
	day := guildDay(now())
	if num(raw["day"]) != day {
		return M{"day": day}, []M{}
	}
	return raw, objects(raw["rows"])
}

func (a *App) writeBirds(board M) {
	if a.one("SELECT key FROM world_state WHERE key='sparrows'") == nil {
		a.run("INSERT INTO world_state(key,value) VALUES('sparrows',?)", js(board))
		return
	}
	a.run("UPDATE world_state SET value=? WHERE key='sparrows'", js(board))
}

func (a *App) birdSpots() []M {
	_, rows := a.birdBoard()
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

// feedBirds 在广场撒一把不进背包的碎渣。一天一次。不采露，不寄信。
func (a *App) feedBirds(id string) {
	l := a.laneLive(id, "切回冒险才能喂雀", "战斗里不能喂雀", "收了摊再喂", "交易时不能喂", "麻雀在星落镇的广场上")
	check(dist(l.State, M{"x": squareX, "y": squareY}) <= squareNear, "先走到广场中间")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["birdDay"]) != day, "今天已经撒过一把")
	board, rows := a.birdBoard()
	check(float64(len(rows)) < birdCap, "广场上的麻雀已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]),
		"x":    num(l.State["x"]),
		"y":    num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeBirds(board)
	row["birdDay"] = day
	row["birdN"] = num(row["birdN"]) + 1
	a.writeFolio(id, row)
	a.toast(id, "撒了一把碎渣。麻雀只是看着，背包没变")
	a.notify(id)
}

// stepEave 细雨已经铺在镇上时，在北屋檐下停一小会儿。不改雨，也不改步速。
func (a *App) stepEave(id string) {
	l := a.laneLive(id, "切回冒险才能躲雨", "战斗里不能躲雨", "收了摊再躲", "交易时不能躲", "檐下只在星落镇")
	check(a.townDrizzleOn(), "街上这会儿没下雨")
	check(dist(l.State, M{"x": porchX, "y": porchY}) <= porchNear, "再走近檐下")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "eaveAt"), "衣角还是干的")
	next := t + eaveWait
	row["eaveAt"] = next
	row["eaveN"] = num(row["eaveN"]) + 1
	a.writeFolio(id, row)
	l.State["eaveAt"] = next
	l.State["eaveUntil"] = t + eaveShow
	l.State["eaveWord"] = "檐"
	a.toast(id, "衣角干了。雨还在下，步子没变")
	a.notify(id)
}

func (a *App) fillLane(s M, id string) {
	row := a.folioRow(id)
	qinUntil := a.laneReadyAt(id, row, "qinAt")
	boardUntil := a.laneReadyAt(id, row, "boardAt")
	eaveUntil := a.laneReadyAt(id, row, "eaveAt")
	_, birds := a.birdBoard()
	s["lane"] = M{
		"qin": M{
			"until": qinUntil, "ready": now() >= qinUntil, "wait": qinWait,
			"tunes": qinTunes, "tune": str(row["qinTune"]), "heard": str(row["qinHeard"]), "sat": num(row["qinN"]),
		},
		"board": M{
			"until": boardUntil, "ready": now() >= boardUntil, "wait": boardWait,
			"alone": boardAlone, "with": boardTogether, "line": str(row["boardLine"]),
			"sat": num(row["boardN"]), "foe": "石棋",
		},
		"bird": M{
			"today": num(row["birdDay"]) == guildDay(now()), "sat": num(row["birdN"]),
			"square": M{"x": squareX, "y": squareY, "near": squareNear},
			"count":  len(birds), "cap": birdCap, "rows": a.birdSpots(),
		},
		"eave": M{
			"until": eaveUntil, "ready": now() >= eaveUntil, "wait": eaveWait,
			"raining": a.townDrizzleOn(), "sat": num(row["eaveN"]),
			"porch": M{"x": porchX, "y": porchY, "near": porchNear},
		},
	}
}
