// 地图书签、茶席、放河灯和时令细雨。
// 只记见闻和样子。不传送，不开金币，不改伤害、掉落、税、门和步速。

package main

import (
	"math"
	"strings"
	"unicode/utf8"
)

// pinCap 一个人最多夹四面书签。航标旗仍是三面，两套不相通。
const pinCap = 4

// teaWait 坐下之后要歇这么久才能再坐。人不被钉在椅子上，步速也不读它。
const teaWait = 30000.0

// teaShow 旁边的人看见「茶」的这一小会儿。过了字就收，冷却还按 teaWait。
const teaShow = 12000.0

// teaMap 茶席只摆在星落镇。野外和湖边没有这张桌子。
const teaMap = "town_starfall"

// lampMap 河灯只放在月光湖。一天一盏，不占鱼点。
const lampMap = "wild_moonlake"

// lampCap 湖面上同时留着的灯。满了就等下一天，不挤掉别人的。
const lampCap = 12

// teaAlone 自己坐时只能选现成的一句。不能另写，也不附东西。
var teaAlone = []M{
	{"id": "own", "text": "这一盏就自己喝。"},
	{"id": "wind", "text": "窗边的风刚好。"},
	{"id": "cool", "text": "茶凉之前，先坐一会儿。"},
}

// teaTogether 请好友同坐时的三句。仍是现成的，不转物品，也不加金币。
var teaTogether = []M{
	{"id": "across", "text": "给你留了对面的位子。"},
	{"id": "light", "text": "今天的茶淡一点，坐一会儿。"},
	{"id": "road", "text": "坐一会儿，不谈路上的事。"},
}

// veilCatalog 时令细雨只铺在这两处、这几个时段。不进天气结算。
var veilCatalog = []M{
	{"id": "leaf_drizzle", "mapId": "wild_greenleaf", "name": "林间细雨", "periods": []any{"morning", "day"}},
	{"id": "town_drizzle", "mapId": "town_starfall", "name": "街上细雨", "periods": []any{"day"}},
}

func teaLine(id string, with bool) M {
	list := teaAlone
	if with {
		list = teaTogether
	}
	for _, row := range list {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func (a *App) folioRow(id string) M {
	return obj(parse(str(a.player(id)["folio"])))
}

func (a *App) writeFolio(id string, row M) {
	a.run("UPDATE players SET folio=?,updated_at=? WHERE id=?", js(row), now(), id)
}

func folioPins(row M) []M {
	out := []M{}
	for _, pin := range objects(row["pins"]) {
		if str(pin["id"]) == "" || str(pin["mapId"]) == "" {
			continue
		}
		out = append(out, M{"id": pin["id"], "mapId": pin["mapId"], "name": pin["name"]})
	}
	return out
}

func mapLabel(a *App, id string) string {
	if name := str(a.def("maps", id)["name"]); name != "" {
		return name
	}
	return "路上"
}

// visitedMap 只认旅册里踏过的地图。书签不能给没去过的地方开口。
func (a *App) visitedMap(id, mapID string) bool {
	if a.def("maps", mapID) == nil {
		return false
	}
	j := a.loadJournal(id)
	return truth(obj(j["maps"])[mapID])
}

func (a *App) teaReadyAt(id string, row M) float64 {
	until := num(row["teaAt"])
	if l := a.live[id]; l != nil && l.State["teaAt"] != nil {
		if live := num(l.State["teaAt"]); live > until {
			until = live
		}
	}
	return until
}

// pinPlace 把去过的地图夹进书签。不调用航标，也不改坐标。
func (a *App) pinPlace(id, mapID, name string) {
	check(a.def("maps", mapID) != nil, "没有这张地图")
	check(a.visitedMap(id, mapID), "还没去过那里")
	clean := strings.Join(strings.Fields(strings.TrimSpace(name)), "")
	n := utf8.RuneCountInString(clean)
	check(n >= 1 && n <= 6, "书签要有 1 到 6 个字的名字")
	row := a.folioRow(id)
	pins := folioPins(row)
	check(len(pins) < pinCap, "书签最多四面")
	for _, pin := range pins {
		check(str(pin["mapId"]) != mapID, "这张图已经夹过了")
	}
	pins = append(pins, M{"id": uid(), "mapId": mapID, "name": clean})
	row["pins"] = pins
	row["pinKept"] = true
	a.writeFolio(id, row)
	a.toast(id, "记下了「"+clean+"」。书签不传送")
	a.notify(id)
}

func (a *App) unpinPlace(id, pinID string) {
	row := a.folioRow(id)
	pins := folioPins(row)
	next := []M{}
	found := false
	for _, pin := range pins {
		if str(pin["id"]) == pinID {
			found = true
			continue
		}
		next = append(next, pin)
	}
	check(found, "没有这张书签")
	row["pins"] = next
	if str(row["recall"]) == pinID {
		delete(row, "recall")
	}
	a.writeFolio(id, row)
	a.toast(id, "揭下了一张书签")
	a.notify(id)
}

// openPlace 在地图上把这处圈出来。人不移动，野外也不能靠它回镇。
func (a *App) openPlace(id, pinID string) {
	row := a.folioRow(id)
	var hit M
	for _, pin := range folioPins(row) {
		if str(pin["id"]) == pinID {
			hit = pin
		}
	}
	check(hit != nil, "没有这张书签")
	row["recall"] = pinID
	a.writeFolio(id, row)
	a.toast(id, "记起了"+mapLabel(a, str(hit["mapId"]))+"。要过去仍用航标或门")
	a.notify(id)
}

func (a *App) markTea(l *Live, until, show float64) {
	l.State["teaAt"] = until
	l.State["teaUntil"] = show
	l.State["teaWord"] = "茶"
}

// sitTea 在星落镇坐一会儿。自己坐，或请已经在镇上的好友。不加金币，不送东西。
func (a *App) sitTea(id, lineID, name string) {
	l := a.mustLive(id)
	check(!truth(l.State["safe"]), "切回冒险才能入座")
	check(str(l.State["boutId"]) == "", "战斗里不能入座")
	check(str(l.State["stallId"]) == "", "收了摊再坐")
	check(str(l.State["tradeId"]) == "", "交易时不能入座")
	check(str(l.State["mapId"]) == teaMap, "茶席只在星落镇")
	name = strings.TrimSpace(name)
	line := teaLine(lineID, name != "")
	check(line != nil, "没有这句闲话")
	t := now()
	row := a.folioRow(id)
	check(t >= a.teaReadyAt(id, row), "茶还温着")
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
		check(str(them.State["mapId"]) == teaMap, "对方不在星落镇")
		check(str(them.State["boutId"]) == "", "对方正在战斗")
		check(t >= a.teaReadyAt(other, a.folioRow(other)), "对方的茶还温着")
		name = str(p["name"])
	}
	next := t + teaWait
	show := t + teaShow
	row["teaAt"] = next
	row["teaN"] = num(row["teaN"]) + 1
	a.writeFolio(id, row)
	a.markTea(l, next, show)
	if other != "" {
		themRow := a.folioRow(other)
		themRow["teaAt"] = next
		themRow["teaN"] = num(themRow["teaN"]) + 1
		a.writeFolio(other, themRow)
		a.markTea(them, next, show)
		a.toast(other, str(a.player(id)["name"])+" 请你入座："+str(line["text"]))
		a.toast(id, "和"+name+"坐下了。不加金币")
		a.notify(other)
	} else {
		a.toast(id, str(line["text"]))
	}
	a.notify(id)
}

func (a *App) lampBoard() (M, []M) {
	raw := M{}
	if row := a.one("SELECT value FROM world_state WHERE key='lamps'"); row != nil {
		raw = obj(parse(str(row["value"])))
	}
	day := guildDay(now())
	if num(raw["day"]) != day {
		return M{"day": day}, []M{}
	}
	return raw, objects(raw["rows"])
}

func (a *App) writeLamps(board M) {
	if a.one("SELECT key FROM world_state WHERE key='lamps'") == nil {
		a.run("INSERT INTO world_state(key,value) VALUES('lamps',?)", js(board))
		return
	}
	a.run("UPDATE world_state SET value=? WHERE key='lamps'", js(board))
}

func (a *App) lampSpots() []M {
	_, rows := a.lampBoard()
	out := []M{}
	for _, row := range rows {
		out = append(out, M{"name": row["name"], "x": num(row["x"]), "y": num(row["y"])})
	}
	return out
}

// floatLamp 在月光湖放一盏只供看的灯。一天一次。不钓鱼，也不改抛竿。
func (a *App) floatLamp(id string) {
	l := a.mustLive(id)
	check(!truth(l.State["safe"]), "切回冒险才能放灯")
	check(str(l.State["boutId"]) == "", "战斗里不能放灯")
	check(str(l.State["mapId"]) == lampMap, "得在月光湖边上")
	row := a.folioRow(id)
	day := guildDay(now())
	check(num(row["lampDay"]) != day, "今天已经放过一盏")
	board, rows := a.lampBoard()
	check(float64(len(rows)) < lampCap, "湖面上的灯已经够多了")
	rows = append(rows, M{
		"name": str(l.State["name"]),
		"x":    math.Round(num(l.State["x"])),
		"y":    math.Round(num(l.State["y"])),
	})
	board["day"] = day
	board["rows"] = rows
	a.writeLamps(board)
	row["lampDay"] = day
	row["lampN"] = num(row["lampN"]) + 1
	a.writeFolio(id, row)
	a.toast(id, "放下一盏河灯。不钓鱼，抛竿也没变")
	a.notify(id)
}

// veilNow 按地图和时段挑一层细雨。没有就没有。不改天气 id。
func (a *App) veilNow(mapID, period string) M {
	for _, veil := range veilCatalog {
		if str(veil["mapId"]) != mapID {
			continue
		}
		for _, p := range arr(veil["periods"]) {
			if str(p) == period {
				return M{"id": veil["id"], "name": veil["name"], "mapId": mapID, "period": period}
			}
		}
	}
	return nil
}

func shownTea(s M) string {
	if s == nil || num(s["teaUntil"]) <= now() {
		return ""
	}
	if word := str(s["teaWord"]); word != "" {
		return word
	}
	return "茶"
}

func (a *App) fillFolio(s M, id string) {
	row := a.folioRow(id)
	pins := folioPins(row)
	places := []M{}
	for _, def := range objects(a.data["maps"]) {
		mid := str(def["id"])
		if !a.visitedMap(id, mid) {
			continue
		}
		places = append(places, M{"id": mid, "name": def["name"]})
	}
	s["folio"] = M{"pins": pins, "cap": pinCap, "places": places, "recall": str(row["recall"])}
	until := a.teaReadyAt(id, row)
	s["tea"] = M{
		"until": until, "ready": now() >= until, "wait": teaWait,
		"alone": teaAlone, "with": teaTogether, "sat": num(row["teaN"]),
	}
	_, lamps := a.lampBoard()
	s["lamp"] = M{
		"today": num(row["lampDay"]) == guildDay(now()), "mapId": lampMap, "mapName": mapLabel(a, lampMap),
		"count": len(lamps), "cap": lampCap, "rows": a.lampSpots(),
	}
	s["veils"] = veilCatalog
	a.fillLane(s, id)
	a.fillYard(s, id)
	a.fillNiche(s, id)
	a.fillBed(s, id)
	a.fillHall(s, id)
	a.fillStove(s, id)
	a.fillCrib(s, id)
	a.fillMill(s, id)
	a.fillLoom(s, id)
	a.fillKiln(s, id)
	a.fillRidge(s, id)
	a.fillSchool(s, id)
	a.fillKite(s, id)
	a.fillStar(s, id)
	a.fillWine(s, id)
	a.fillFan(s, id)
	a.fillFlora(s, id)
	a.fillParasol(s, id)
	a.fillPastry(s, id)
	a.fillSugar(s, id)
	a.fillKnot(s, id)
}
