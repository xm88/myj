// 星台：望星、换图、拂台、问星。
// 只在星落镇、东北屋东侧的空地上停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席和鸢场。
// 星图不进背包，也不进衣橱。拂台不扫阶。问星不进茶席，也不进师席。
// 记星仍是师门技能。师席仍在东北屋北边。晾巾仍在东北屋南边。磨坊仍在东北屋西南。

package main

import "strings"

// wipeWait 拂完一下要歇这么久。人不被钉在台边，步速也不读它。
const wipeWait = 20000.0

// wipeShow 旁边的人看见「台」的这一小会儿。
const wipeShow = 8000.0

const gazeShow = 8000.0
const chartShow = 8000.0
const starWait = 20000.0
const starShow = 8000.0

// 台上同时留着的望痕和换上的图。满了就等下一天，不挤掉别人的。
const gazeCap = 6
const chartCap = 6

// 望台在东北屋东侧、屋子北头的空地上。从广场直线走得到，不穿屋子，也不在师席上。
const gazeX = 1172.0
const gazeY = 40.0
const gazeNear = 16.0

// 图架在望台南边。图不进背包，也不进衣橱。
const chartX = 1172.0
const chartY = 76.0
const chartNear = 16.0

// 石台在图架南边。拂台不扫阶，也不拂案。
const wipeX = 1172.0
const wipeY = 112.0
const wipeNear = 16.0

// 问位在石台南边。人要站在这里才能问。不进师席，也不进茶席。
const starX = 1172.0
const starY = 148.0
const starNear = 16.0

// starCharts 只能换现成的三张。不能自己写，也不进背包。
var starCharts = []M{
	{"id": "sparse", "name": "疏星", "color": "#d7e4f2", "text": "一张疏星，摊在架上。"},
	{"id": "crescent", "name": "弦月", "color": "#efe2c4", "text": "一张弦月，不进背包。"},
	{"id": "drum", "name": "河鼓", "color": "#e7d7c4", "text": "一张河鼓，不是河灯。"},
}

// starAlone 自己问这一台。应句是写死的，不加金币。
var starAlone = []M{
	{"id": "still", "text": "星还在。", "reply": "天不应。这一句已经问过了。"},
	{"id": "road", "text": "台还在，人先停一下。", "reply": "问过星。步子还是原来的。"},
	{"id": "return", "text": "回来看一眼这星。", "reply": "台认这个停。不加金币。"},
}

// starTogether 请已经在镇上的好友。仍是现成的三句，不转物品。
var starTogether = []M{
	{"id": "share", "text": "一同在台边看一眼。"},
	{"id": "quiet", "text": "不谈路上的事，只问这一星。"},
	{"id": "meet", "text": "人到了，先在星台见一面。"},
}

func starChartByID(id string) M {
	for _, row := range starCharts {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func starLine(id string, with bool) M {
	list := starAlone
	if with {
		list = starTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownGaze(s M) string  { return shownMark(s, "gazeUntil", "gazeWord", "望") }
func shownChart(s M) string { return shownMark(s, "chartUntil", "chartWord", "图") }
func shownWipe(s M) string  { return shownMark(s, "wipeUntil", "wipeWord", "台") }
func shownStar(s M) string  { return shownMark(s, "starUntil", "starWord", "星") }

func (a *App) gazeSpots() []M {
	_, rows := a.yardBoard("star_gazes")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) chartSpots() []M {
	_, rows := a.yardBoard("star_charts")
	out := []M{}
	for _, row := range rows {
		chart := starChartByID(str(row["chart"]))
		color, name := "#d7e4f2", "疏星"
		if chart != nil {
			color, name = str(chart["color"]), str(chart["name"])
		}
		out = append(out, M{
			"name": row["name"], "chart": str(row["chart"]), "chartName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

// lookGaze 在望台上望一会儿。一天一次。星不进背包。
func (a *App) lookGaze(id string) {
	l := a.laneLive(id, "切回冒险才能望星", "战斗里不能望星", "收了摊再望", "交易时不能望", "星台只在星落镇")
	a.nearYard(l, gazeX, gazeY, gazeNear, "再走近望台")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["gazeDay"]) != day, "今天已经望过星")
	board, rows := a.yardBoard("star_gazes")
	check(float64(len(rows)) < gazeCap, "台上的星已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("star_gazes", board)
	row["gazeDay"] = day
	row["gazeN"] = num(row["gazeN"]) + 1
	a.writeFolio(id, row)
	l.State["gazeUntil"] = now() + gazeShow
	l.State["gazeWord"] = "望"
	a.toast(id, "望过一会儿星。星不进背包")
	a.notify(id)
}

// setChart 在图架上换一张现成的星图。一天一次。图不进背包，也不进衣橱。
func (a *App) setChart(id, chartID string) {
	l := a.laneLive(id, "切回冒险才能换图", "战斗里不能换图", "收了摊再换", "交易时不能换", "星台只在星落镇")
	chart := starChartByID(chartID)
	check(chart != nil, "没有这一张")
	a.nearYard(l, chartX, chartY, chartNear, "再走近图架")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["chartDay"]) != day, "今天已经换过图")
	board, rows := a.yardBoard("star_charts")
	check(float64(len(rows)) < chartCap, "架上的图已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]), "chart": str(chart["id"]),
		"x": num(l.State["x"]), "y": num(l.State["y"]),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("star_charts", board)
	row["chartDay"] = day
	row["chartN"] = num(row["chartN"]) + 1
	row["chartId"] = str(chart["id"])
	a.writeFolio(id, row)
	l.State["chartUntil"] = now() + chartShow
	l.State["chartWord"] = "图"
	a.toast(id, "换上了"+str(chart["name"])+"。图不进背包，也不进衣橱")
	a.notify(id)
}

// wipeTerrace 在石台上拂一下。歇 20 秒。不改步速，也不扫阶。
func (a *App) wipeTerrace(id string) {
	l := a.laneLive(id, "切回冒险才能拂台", "战斗里不能拂台", "收了摊再拂", "交易时不能拂", "星台只在星落镇")
	a.nearYard(l, wipeX, wipeY, wipeNear, "再走近石台")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "wipeAt"), "台还没拂完")
	next := t + wipeWait
	row["wipeAt"] = next
	row["wipeN"] = num(row["wipeN"]) + 1
	a.writeFolio(id, row)
	l.State["wipeAt"] = next
	l.State["wipeUntil"] = t + wipeShow
	l.State["wipeWord"] = "台"
	a.toast(id, "拂过一下台。步子没变")
	a.notify(id)
}

func (a *App) markStar(l *Live, until, show float64) {
	l.State["starAt"] = until
	l.State["starUntil"] = show
	l.State["starWord"] = "星"
}

// askStar 在问位问一声。自己问，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) askStar(id, lineID, name string) {
	l := a.laneLive(id, "切回冒险才能问星", "战斗里不能问星", "收了摊再问", "交易时不能问", "问星只在星落镇")
	a.nearYard(l, starX, starY, starNear, "再走近问位")
	name = strings.TrimSpace(name)
	line := starLine(lineID, name != "")
	check(line != nil, "没有这一句")
	t := now()
	row := a.folioRow(id)
	check(t >= a.laneReadyAt(id, row, "starAt"), "星还没问完")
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
		check(t >= a.laneReadyAt(other, a.folioRow(other), "starAt"), "对方的星还没问完")
		name = str(p["name"])
	}
	next := t + starWait
	show := t + starShow
	row["starAt"] = next
	row["starN"] = num(row["starN"]) + 1
	row["starLine"] = str(line["id"])
	a.writeFolio(id, row)
	a.markStar(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["starAt"] = next
		themRow["starN"] = num(themRow["starN"]) + 1
		themRow["starLine"] = str(line["id"])
		a.writeFolio(other, themRow)
		a.markStar(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 在星台问你："+str(line["text"]))
		a.toast(id, "和"+name+"问了星。不加金币")
		a.notify(other)
	} else if reply := str(line["reply"]); reply != "" {
		a.toast(id, reply)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) fillStar(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, gazes := a.yardBoard("star_gazes")
	_, charts := a.yardBoard("star_charts")
	wipeUntil := a.laneReadyAt(id, row, "wipeAt")
	starUntil := a.laneReadyAt(id, row, "starAt")
	s["star"] = M{
		"gaze": M{
			"today": num(row["gazeDay"]) == day, "sat": num(row["gazeN"]),
			"count": len(gazes), "cap": gazeCap, "rows": a.gazeSpots(),
			"spot": yardSpot(gazeX, gazeY, gazeNear),
		},
		"chart": M{
			"today": num(row["chartDay"]) == day, "sat": num(row["chartN"]), "chart": str(row["chartId"]),
			"charts": starCharts, "count": len(charts), "cap": chartCap, "rows": a.chartSpots(),
			"spot": yardSpot(chartX, chartY, chartNear),
		},
		"wipe": M{
			"until": wipeUntil, "ready": now() >= wipeUntil, "wait": wipeWait, "sat": num(row["wipeN"]),
			"spot": yardSpot(wipeX, wipeY, wipeNear),
		},
		"ask": M{
			"until": starUntil, "ready": now() >= starUntil, "wait": starWait,
			"sat": num(row["starN"]), "line": str(row["starLine"]),
			"alone": starAlone, "with": starTogether,
			"spot": yardSpot(starX, starY, starNear),
		},
	}
}
