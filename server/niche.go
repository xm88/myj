// 龛前：上香、摇铃、供果、问安。
// 只在星落镇北面的石龛停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席和院落。
// 香、铃和果都不是物品，不进背包，也不跟采露、抛竿、衣橱、扫阶共用任何计数。

package main

import "strings"

// bellWait 摇完一下要歇这么久。人不被钉在铃边，步速也不读它。
const bellWait = 20000.0

// bellShow 旁边的人看见「铃」的这一小会儿。
const bellShow = 8000.0

const scentShow = 8000.0
const offerShow = 8000.0
const greetWait = 20000.0
const greetShow = 8000.0

// 龛前同时留着的香和果。满了就等下一天，不挤掉别人的。
const scentCap = 6
const offerCap = 6

// 香案在镇北，西北屋东边的空地上。不在石阶、井台和广场圈里。
const scentX = 400.0
const scentY = 130.0
const scentNear = 52.0

// 铃柱在香案东边。摇铃不改招呼，也不进聊天。
const bellX = 520.0
const bellY = 130.0
const bellNear = 52.0

// 供案再往东。果和盏都不进仓库。
const offerX = 680.0
const offerY = 130.0
const offerNear = 52.0

// 安位靠近东北屋西边，人要站在这里才能问。不在晾绳下。
const greetX = 800.0
const greetY = 160.0
const greetNear = 52.0

// nicheScents 只能上现成的三支。不能自己写，也不进背包。
var nicheScents = []M{
	{"id": "plain", "name": "素香", "color": "#e7d3a4", "text": "一缕素香，只停在龛前。"},
	{"id": "cypress", "name": "柏香", "color": "#8f9a72", "text": "柏香很淡，不进背包。"},
	{"id": "rush", "name": "苇香", "color": "#d7c4a2", "text": "苇香绕着石龛，不改天色。"},
}

// nicheOffers 只能供现成的三份。不是井水，也不是茶。
var nicheOffers = []M{
	{"id": "plum", "name": "青梅", "color": "#7f9a62", "text": "一枚青梅，供在案上。"},
	{"id": "ear", "name": "麦穗", "color": "#e2b15a", "text": "一枝麦穗，不进仓库。"},
	{"id": "cup", "name": "清盏", "color": "#c5d5d8", "text": "一盏清水，不是井水，也不是茶。"},
}

// greetAlone 自己问石龛。应句是写死的，不加金币。
var greetAlone = []M{
	{"id": "still", "text": "龛前安静。", "reply": "石龛不应。这一声已经问过了。"},
	{"id": "road", "text": "路上顺，回来看一眼。", "reply": "问过安。步子还是原来的。"},
	{"id": "return", "text": "人回来了，先在这里停一下。", "reply": "石龛认这个停。不加金币。"},
}

// greetTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var greetTogether = []M{
	{"id": "share", "text": "一同在龛前问个安。"},
	{"id": "quiet", "text": "不谈路上的事，只问安。"},
	{"id": "meet", "text": "回来了，先在这里见一面。"},
}

func scentByID(id string) M {
	for _, row := range nicheScents {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func offerByID(id string) M {
	for _, row := range nicheOffers {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func greetLine(id string, with bool) M {
	list := greetAlone
	if with {
		list = greetTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownScent(s M) string { return shownMark(s, "scentUntil", "scentWord", "香") }
func shownBell(s M) string  { return shownMark(s, "bellUntil", "bellWord", "铃") }
func shownOffer(s M) string { return shownMark(s, "offerUntil", "offerWord", "供") }
func shownGreet(s M) string { return shownMark(s, "greetUntil", "greetWord", "安") }

func (a *App) scentSpots() []M {
	_, rows := a.yardBoard("niche_scents")
	out := []M{}
	for _, row := range rows {
		scent := scentByID(str(row["scent"]))
		color, name := "#e7d3a4", "素香"
		if scent != nil {
			color, name = str(scent["color"]), str(scent["name"])
		}
		out = append(out, M{
			"name": row["name"], "scent": str(row["scent"]), "scentName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

func (a *App) offerSpots() []M {
	_, rows := a.yardBoard("niche_offers")
	out := []M{}
	for _, row := range rows {
		offer := offerByID(str(row["offer"]))
		color, name := "#7f9a62", "青梅"
		if offer != nil {
			color, name = str(offer["color"]), str(offer["name"])
		}
		out = append(out, M{
			"name": row["name"], "offer": str(row["offer"]), "offerName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// lightScent 在镇北香案上上一支现成的香。一天一次。香不进背包。
func (a *App) lightScent(id, scentID string) {
	l := a.laneLive(id, "切回冒险才能上香", "战斗里不能上香", "收了摊再上香", "交易时不能上香", "石龛只在星落镇")
	scent := scentByID(scentID)
	check(scent != nil, "没有这支香")
	a.nearYard(l, scentX, scentY, scentNear, "再走近香案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["scentDay"]) != day, "今天已经上过香")
	board, rows := a.yardBoard("niche_scents")
	check(float64(len(rows)) < scentCap, "香案上的香已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "scent": str(scent["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("niche_scents", board)
	row["scentDay"] = day
	row["scentN"] = num(row["scentN"]) + 1
	row["scentId"] = str(scent["id"])
	a.writeFolio(id, row)
	l.State["scentUntil"] = now() + scentShow
	l.State["scentWord"] = "香"
	a.toast(id, "上了"+str(scent["name"])+"。香不进背包")
	a.notify(id)
}

// ringBell 在铃柱上摇一下。歇 20 秒。不改招呼，也不改步速。
func (a *App) ringBell(id string) {
	l := a.laneLive(id, "切回冒险才能摇铃", "战斗里不能摇铃", "收了摊再摇", "交易时不能摇", "铃柱只在星落镇")
	a.nearYard(l, bellX, bellY, bellNear, "再走近铃柱")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "bellAt"), "铃还没歇")
	next := t + bellWait
	row["bellAt"] = next
	row["bellN"] = num(row["bellN"]) + 1
	a.writeFolio(id, row)
	l.State["bellAt"] = next
	l.State["bellUntil"] = t + bellShow
	l.State["bellWord"] = "铃"
	a.toast(id, "铃响了一下。步子没变")
	a.notify(id)
}

// placeOffer 在供案上放一份现成的果或盏。一天一次。不进仓库。
func (a *App) placeOffer(id, offerID string) {
	l := a.laneLive(id, "切回冒险才能供果", "战斗里不能供果", "收了摊再供", "交易时不能供", "供案只在星落镇")
	offer := offerByID(offerID)
	check(offer != nil, "没有这一份")
	a.nearYard(l, offerX, offerY, offerNear, "再走近供案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["offerDay"]) != day, "今天已经供过了")
	board, rows := a.yardBoard("niche_offers")
	check(float64(len(rows)) < offerCap, "案上的果已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "offer": str(offer["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("niche_offers", board)
	row["offerDay"] = day
	row["offerN"] = num(row["offerN"]) + 1
	row["offerId"] = str(offer["id"])
	a.writeFolio(id, row)
	l.State["offerUntil"] = now() + offerShow
	l.State["offerWord"] = "供"
	a.toast(id, "供上了"+str(offer["name"])+"。不进仓库，也不是茶")
	a.notify(id)
}

func (a *App) markGreet(l *Live, until, show float64) {
	l.State["greetAt"] = until
	l.State["greetUntil"] = show
	l.State["greetWord"] = "安"
}

// askGreet 在安位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askGreet(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问安", "战斗里不能问安", "收了摊再问", "交易时不能问", "问安只在星落镇")
	a.nearYard(l, greetX, greetY, greetNear, "再走近石龛")
	name = strings.TrimSpace(name)
	line := greetLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "greetAt"), "安还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "greetAt"), "对方的安还没问完")
		name = str(p["name"])
	}
	next := t + greetWait
	show := t + greetShow
	row["greetAt"] = next
	row["greetN"] = num(row["greetN"]) + 1
	row["greetLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markGreet(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["greetAt"] = next
		themRow["greetN"] = num(themRow["greetN"]) + 1
		themRow["greetLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markGreet(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在龛前问你安："+str(line["text"]))
		a.toast(id, "和"+name+"问了安。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillNiche(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, scents := a.yardBoard("niche_scents")
	_, offers := a.yardBoard("niche_offers")
	bellUntil := a.laneReadyAt(id, row, "bellAt")
	greetUntil := a.laneReadyAt(id, row, "greetAt")
	s["niche"] = M{
		"scent": M{
			"today": num(row["scentDay"]) == day, "sat": num(row["scentN"]), "scent": str(row["scentId"]),
			"scents": nicheScents, "count": len(scents), "cap": scentCap, "rows": a.scentSpots(),
			"spot": yardSpot(scentX, scentY, scentNear),
		},
		"bell": M{
			"until": bellUntil, "ready": now() >= bellUntil, "wait": bellWait, "sat": num(row["bellN"]),
			"spot": yardSpot(bellX, bellY, bellNear),
		},
		"offer": M{
			"today": num(row["offerDay"]) == day, "sat": num(row["offerN"]), "offer": str(row["offerId"]),
			"offers": nicheOffers, "count": len(offers), "cap": offerCap, "rows": a.offerSpots(),
			"spot": yardSpot(offerX, offerY, offerNear),
		},
		"greet": M{
			"until": greetUntil, "ready": now() >= greetUntil, "wait": greetWait,
			"sat": num(row["greetN"]), "line": str(row["greetLine"]),
			"alone": greetAlone, "with": greetTogether,
			"spot": yardSpot(greetX, greetY, greetNear),
		},
	}
}
