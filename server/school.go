// 师席：拜师、师门技能、师门任务。
// 只在星落镇、东北屋北边的空席上停一会儿。不加金币，不改伤害、掉落、税、门、步速、天气、茶席、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚和北坪。
// 技能只记在册上，不进心法，不改技能栏、系数、法力和伤害。任务只领镇上已经有的扫阶、喂雀和贴笺，事情仍在原来的地方做。
// 拜过不进称谓，也不进引路。称谓、一日三件事、好友和公会仍走原来的窗口。
// 晾巾仍在东北屋南边。磨坊仍在东北屋西南。龛前仍在镇北石龛。广场喂雀仍在中间。

package main

// seatShow 拜完这一下，旁边的人看见「师」的这一小会儿。
const seatShow = 8000.0

// drillShow 记下这一门之后，旁边的人看见「技」的这一小会儿。
const drillShow = 8000.0

// errandShow 交完这一件之后，旁边的人看见「事」的这一小会儿。
const errandShow = 8000.0

// 席上同时留着的拜师和记技。满了就等下一天，不挤掉别人的。
const seatCap = 6
const drillCap = 6

// 拜师的席在东北屋北边、北缘空地上。不在龛前，也不在磨盘上。
const seatX = 868.0
const seatY = 24.0
const seatNear = 32.0

// 记技的席在拜师席东边。练完不改战斗数字。
const drillX = 948.0
const drillY = 24.0
const drillNear = 32.0

// 交差的席在记技席东边。领的是镇上已有的小事。
const errandX = 1028.0
const errandY = 24.0
const errandNear = 32.0

// schoolDrills 只能记现成的三门。不能自己写，也不进心法。
var schoolDrills = []M{
	{"id": "breath", "name": "敛息", "color": "#c9d4c2", "text": "把气息放平。生命不改。"},
	{"id": "hand", "name": "盘手", "color": "#e2b15a", "text": "手上叠一下。不进技能栏。"},
	{"id": "star", "name": "记星", "color": "#d7e4f2", "text": "记住镇上一颗星。不加伤害。"},
}

// schoolErrands 一天领一件镇上已经有的小事。扫阶、喂雀和贴笺仍在原来的地方做。
var schoolErrands = []M{
	{"id": "sweep", "name": "扫阶", "text": "到西南屋东边的石阶上扫一次，再回来交差。"},
	{"id": "bird", "name": "喂雀", "text": "到广场中间撒一把，再回来交差。"},
	{"id": "slip", "name": "贴笺", "text": "到东南屋西墙贴一句，再回来交差。"},
}

func drillByID(id string) M {
	for _, row := range schoolDrills {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func errandByID(id string) M {
	for _, row := range schoolErrands {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func shownSeat(s M) string   { return shownMark(s, "seatUntil", "seatWord", "师") }
func shownDrill(s M) string  { return shownMark(s, "drillUntil", "drillWord", "技") }
func shownErrand(s M) string { return shownMark(s, "errandUntil", "errandWord", "事") }

func errandReady(row M, id string, day float64) bool {
	switch id {
	case "sweep":
		return num(row["sweepDay"]) == day
	case "bird":
		return num(row["birdDay"]) == day
	case "slip":
		return num(row["slipDay"]) == day
	default:
		return false
	}
}

func errandWait(id string) string {
	switch id {
	case "sweep":
		return "先去扫阶"
	case "bird":
		return "先去喂雀"
	case "slip":
		return "先去贴笺"
	default:
		return "先去做这件"
	}
}

func (a *App) seatSpots() []M {
	_, rows := a.yardBoard("school_seats")
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

func (a *App) drillSpots() []M {
	_, rows := a.yardBoard("school_drills")
	out := []M{}
	for _, row := range rows {
		drill := drillByID(str(row["drill"]))
		color, name := "#c9d4c2", "敛息"
		if drill != nil {
			color, name = str(drill["color"]), str(drill["name"])
		}
		out = append(out, M{
			"name": row["name"], "drill": str(row["drill"]), "drillName": name, "color": color,
			"x": num(row["x"]), "y": num(row["y"]),
		})
	}
	return out
}

func (a *App) bowed(row M) bool {
	return num(row["seatN"]) >= 1
}

// bowSeat 在师席上拜一次。拜过就留着，不按天重来。不进称谓，也不进引路。
func (a *App) bowSeat(id string) {
	l := a.laneLive(id, "切回冒险才能拜师", "战斗里不能拜师", "收了摊再拜", "交易时不能拜", "师席只在星落镇")
	a.nearYard(l, seatX, seatY, seatNear, "再走近师席")
	row := a.folioRow(id)
	check(!a.bowed(row), "已经拜过师")
	day := guildDay(now())
	board, rows := a.yardBoard("school_seats")
	check(float64(len(rows)) < seatCap, "席上已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("school_seats", board)
	row["seatN"] = num(row["seatN"]) + 1
	a.writeFolio(id, row)
	l.State["seatUntil"] = now() + seatShow
	l.State["seatWord"] = "师"
	a.toast(id, "拜过师席。不进称谓，也不进引路")
	a.notify(id)
}

// practiceDrill 在席上记一门现成的师门技能。一天一门。不改技能栏和伤害。
func (a *App) practiceDrill(id, drillID string) {
	l := a.laneLive(id, "切回冒险才能记技", "战斗里不能记技", "收了摊再记", "交易时不能记", "师席只在星落镇")
	drill := drillByID(drillID)
	check(drill != nil, "没有这一门")
	a.nearYard(l, drillX, drillY, drillNear, "再走近记技的席")
	row := a.folioRow(id)
	check(a.bowed(row), "先拜师")
	day := guildDay(now())
	check(num(row["drillDay"]) != day, "今天已经记过")
	board, rows := a.yardBoard("school_drills")
	check(float64(len(rows)) < drillCap, "席上的记号已经够多了")
	rows = append(rows, M{"name": str(l.State["name"]), "drill": str(drill["id"]), "x": num(l.State["x"]), "y": num(l.State["y"])})
	board["day"] = day
	board["rows"] = rows
	a.writeYardBoard("school_drills", board)
	row["drillDay"] = day
	row["drillN"] = num(row["drillN"]) + 1
	row["drillId"] = str(drill["id"])
	a.writeFolio(id, row)
	l.State["drillUntil"] = now() + drillShow
	l.State["drillWord"] = "技"
	a.toast(id, "记下了"+str(drill["name"])+"。心法不读这里，伤害也不改")
	a.notify(id)
}

// runErrand 领一件或交一件师门任务。事情仍是扫阶、喂雀或贴笺，规则不改。
func (a *App) runErrand(id, kind, act string) {
	l := a.laneLive(id, "切回冒险才能交差", "战斗里不能交差", "收了摊再交", "交易时不能交", "师席只在星落镇")
	errand := errandByID(kind)
	check(errand != nil, "没有这一件")
	check(act == "take" || act == "hand", "没有这一手")
	a.nearYard(l, errandX, errandY, errandNear, "再走近交差的席")
	row := a.folioRow(id)
	check(a.bowed(row), "先拜师")
	day := guildDay(now())
	taken := num(row["errandDay"]) == day
	handed := num(row["errandHand"]) == day
	if act == "take" {
		check(!taken, "今天已经领过")
		row["errandDay"] = day
		row["errandId"] = str(errand["id"])
		a.writeFolio(id, row)
		a.toast(id, "领了"+str(errand["name"])+"。事情仍在原来的地方做")
		a.notify(id)
		return
	}
	check(taken, "先领一件")
	check(!handed, "今天已经交过")
	check(str(row["errandId"]) == str(errand["id"]), "领的不是这一件")
	check(errandReady(row, kind, day), errandWait(kind))
	row["errandHand"] = day
	row["errandN"] = num(row["errandN"]) + 1
	a.writeFolio(id, row)
	l.State["errandUntil"] = now() + errandShow
	l.State["errandWord"] = "事"
	a.toast(id, "交了"+str(errand["name"])+"。不加金币，也不算一日三件事")
	a.notify(id)
}

func (a *App) fillSchool(s M, id string) {
	row := a.folioRow(id)
	day := guildDay(now())
	_, seats := a.yardBoard("school_seats")
	_, drills := a.yardBoard("school_drills")
	taken := num(row["errandDay"]) == day
	note := ""
	if a.bowed(row) {
		note = "师席已拜"
	}
	s["school"] = M{
		"seat": M{
			"done": a.bowed(row), "sat": num(row["seatN"]), "note": note,
			"count": len(seats), "cap": seatCap, "rows": a.seatSpots(),
			"spot": yardSpot(seatX, seatY, seatNear),
		},
		"drill": M{
			"today": num(row["drillDay"]) == day, "sat": num(row["drillN"]), "id": str(row["drillId"]),
			"drills": schoolDrills, "count": len(drills), "cap": drillCap, "rows": a.drillSpots(),
			"spot": yardSpot(drillX, drillY, drillNear),
		},
		"errand": M{
			"today": taken, "handed": num(row["errandHand"]) == day, "id": str(row["errandId"]),
			"sat": num(row["errandN"]), "errands": schoolErrands,
			"loops": M{
				"sweep": num(row["sweepDay"]) == day,
				"bird":  num(row["birdDay"]) == day,
				"slip":  num(row["slipDay"]) == day,
			},
			"spot": yardSpot(errandX, errandY, errandNear),
		},
	}
}
