// 花铺：插花、换花、拂瓶、问花。
// 只在星落镇、北屋东侧的空地上停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场、星台、酒肆和扇庄。
// 花和瓶都不进背包，也不进衣橱。插花不是插枝。拂瓶不扫阶，也不拂案，也不拂台，也不拂桌，也不拂扇。问花不进茶席，也不进师席。
// 酒肆仍在北屋西侧。鸢场仍在北屋北边。西圃仍在西边。龛前仍在镇北。扇庄仍在东北屋西侧。

package main

import "strings"

// vaseWait 拂完一下要歇这么久。人不被钉在瓶边，步速也不读它。
const vaseWait = 20000.0

// vaseShow 旁边的人看见「瓶」的这一小会儿。
const vaseShow = 8000.0

const arrangeShow = 8000.0
const bloomShow = 8000.0
const floraWait = 20000.0
const floraShow = 8000.0

// 铺上同时留着的插痕和换上的花。满了就等下一天，不挤掉别人的。
const arrangeCap = 6
const bloomCap = 6

// 花架在北屋东侧、屋子北头的空地上。从广场直线走得到，不穿屋子，也不在鸢场。
const arrangeX = 276.0
const arrangeY = 56.0
const arrangeNear = 12.0

// 花案在花架东边。花不进背包，也不进衣橱。
const bloomX = 312.0
const bloomY = 56.0
const bloomNear = 12.0

// 瓶台在花架南边。拂瓶不扫阶，也不拂案。
const vaseX = 276.0
const vaseY = 92.0
const vaseNear = 12.0

// 问位在瓶台东边。人要站在这里才能问。不进茶席，也不进师席。
const floraX = 302.0
const floraY = 92.0
const floraNear = 12.0

// floraBlooms 只能换现成的三枝。不能自己写，也不进背包。
var floraBlooms = []M{
	{"id": "orchid", "name": "兰", "color": "#d7e2c4", "text": "一枝兰，停在案上。"},
	{"id": "mum", "name": "菊", "color": "#e2c48a", "text": "一枝菊，不进背包。"},
	{"id": "plum", "name": "梅", "color": "#e7a0c4", "text": "一枝梅，不是巾。"},
}

// floraAlone 自己问这一铺。应句是写死的，不加金币。
var floraAlone = []M{
	{"id": "still", "text": "花还开着。", "reply": "架不应。这一句已经问过了。"},
	{"id": "road", "text": "瓶还在，人先停一下。", "reply": "问过花。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这花。", "reply": "铺认这个停。不加金币。"},
}

// floraTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var floraTogether = []M{
	{"id": "share", "text": "一同在瓶边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一花。"},
	{"id": "meet", "text": "人到了，先在花铺见一面。"},
}

func floraBloomByID(id string) M {
	for _, row := range floraBlooms {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func floraLine(id string, with bool) M {
	list := floraAlone
	if with {
		list = floraTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownArrange(s M) string { return shownMark(s, "arrangeUntil", "arrangeWord", "插") }
func shownBloom(s M) string   { return shownMark(s, "bloomUntil", "bloomWord", "花") }
func shownVase(s M) string    { return shownMark(s, "vaseUntil", "vaseWord", "瓶") }
func shownFlora(s M) string   { return shownMark(s, "floraUntil", "floraWord", "问") }

func (a *App) arrangeSpots() []M {
	_, rows := a.yardBoard("flora_arranges")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) bloomSpots() []M {
	_, rows := a.yardBoard("flora_blooms")
	out := []M{}
	for _, row := range rows {
		bloom := floraBloomByID(str(row["bloom"]))
		color, name := "#d7e2c4", "兰"
		if bloom != nil {
			color, name = str(bloom["color"]), str(bloom["name"])
		}
		out = append(out, M{
			"name": row["name"], "bloom": str(row["bloom"]), "bloomName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// arrangeFlora 在花架上插一瓶。一天一次。花不进背包。
func (a *App) arrangeFlora(id string) {
	l := a.laneLive(id, "切回冒险才能插花", "战斗里不能插花", "收了摊再插", "交易时不能插", "花铺只在星落镇")
	a.nearYard(l, arrangeX, arrangeY, arrangeNear, "再走近花架")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["arrangeDay"]) != day, "今天已经插过花")
	board, rows := a.yardBoard("flora_arranges")
	check(float64(len(rows)) < arrangeCap, "架上的花已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("flora_arranges", board)
	row["arrangeDay"] = day
	row["arrangeN"] = num(row["arrangeN"]) + 1
	a.writeFolio(id, row)
	l.State["arrangeUntil"] = now() + arrangeShow
	l.State["arrangeWord"] = "插"
	a.toast(id, "插过一瓶花。花不进背包")
	a.notify(id)
}

// setBloom 在花案上换一枝现成的花。一天一次。花不进背包，也不进衣橱。
func (a *App) setBloom(id, bloomID string) {
	l := a.laneLive(id, "切回冒险才能换花", "战斗里不能换花", "收了摊再换", "交易时不能换", "花铺只在星落镇")
	bloom := floraBloomByID(bloomID)
	check(bloom != nil, "没有这一枝")
	a.nearYard(l, bloomX, bloomY, bloomNear, "再走近花案")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["bloomDay"]) != day, "今天已经换过花")
	board, rows := a.yardBoard("flora_blooms")
	check(float64(len(rows)) < bloomCap, "案上的花已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "bloom": str(bloom["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("flora_blooms", board)
	row["bloomDay"] = day
	row["bloomN"] = num(row["bloomN"]) + 1
	row["bloomId"] = str(bloom["id"])
	a.writeFolio(id, row)
	l.State["bloomUntil"] = now() + bloomShow
	l.State["bloomWord"] = "花"
	a.toast(id, "换上了"+str(bloom["name"])+"。花不进背包，也不进衣橱")
	a.notify(id)
}

// wipeVase 在瓶台上拂一下。歇 20 秒。不改步速，也不扫阶。
func (a *App) wipeVase(id string) {
	l := a.laneLive(id, "切回冒险才能拂瓶", "战斗里不能拂瓶", "收了摊再拂", "交易时不能拂", "花铺只在星落镇")
	a.nearYard(l, vaseX, vaseY, vaseNear, "再走近瓶台")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "vaseAt"), "瓶还没拂完")
	next := t + vaseWait
	row["vaseAt"] = next
	row["vaseN"] = num(row["vaseN"]) + 1
	a.writeFolio(id, row)
	l.State["vaseAt"] = next
	l.State["vaseUntil"] = t + vaseShow
	l.State["vaseWord"] = "瓶"
	a.toast(id, "拂过一下瓶。步子没变")
	a.notify(id)
}

func (a *App) markFlora(l *Live, until, show float64) {
	l.State["floraAt"] = until
	l.State["floraUntil"] = show
	l.State["floraWord"] = "问"
}

// askFlora 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askFlora(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问花", "战斗里不能问花", "收了摊再问", "交易时不能问", "问花只在星落镇")
	a.nearYard(l, floraX, floraY, floraNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := floraLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "floraAt"), "花还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "floraAt"), "对方的花还没问完")
		name = str(p["name"])
	}
	next := t + floraWait
	show := t + floraShow
	row["floraAt"] = next
	row["floraN"] = num(row["floraN"]) + 1
	row["floraLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markFlora(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["floraAt"] = next
		themRow["floraN"] = num(themRow["floraN"]) + 1
		themRow["floraLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markFlora(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在花铺问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了花。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillFlora(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, arranges := a.yardBoard("flora_arranges")
	_, blooms := a.yardBoard("flora_blooms")
	vaseUntil := a.laneReadyAt(id, row, "vaseAt")
	floraUntil := a.laneReadyAt(id, row, "floraAt")
	s["flora"] = M{
		"arrange": M{
			"today": num(row["arrangeDay"]) == day, "sat": num(row["arrangeN"]),
			"count": len(arranges), "cap": arrangeCap, "rows": a.arrangeSpots(),
			"spot": yardSpot(arrangeX, arrangeY, arrangeNear),
		},
		"bloom": M{
			"today": num(row["bloomDay"]) == day, "sat": num(row["bloomN"]), "bloom": str(row["bloomId"]),
			"blooms": floraBlooms, "count": len(blooms), "cap": bloomCap, "rows": a.bloomSpots(),
			"spot": yardSpot(bloomX, bloomY, bloomNear),
		},
		"vase": M{
			"until": vaseUntil, "ready": now() >= vaseUntil, "wait": vaseWait, "sat": num(row["vaseN"]),
			"spot": yardSpot(vaseX, vaseY, vaseNear),
		},
		"ask": M{
			"until": floraUntil, "ready": now() >= floraUntil, "wait": floraWait,
			"sat": num(row["floraN"]), "line": str(row["floraLine"]),
			"alone": floraAlone, "with": floraTogether,
			"spot": yardSpot(floraX, floraY, floraNear),
		},
	}
}
