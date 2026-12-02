// V0.3.3：研墨、铺纸、拂案、问句。税、步速、伤害、掉落、门、天气、巷里、院落、龛前和西圃没有改。晾巾仍是 V0.3.0 那一条。龛印仍是 V0.3.1 那一枚。

package main

import (
	"math"
	"testing"
)

func TestHallLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.3.5" || str(cfg["version"]) != "0.3.5" || len(objects(cfg["veils"])) != len(veilCatalog) {
		t.Fatalf("version health=%v config=%v veils=%v", health["version"], cfg["version"], cfg["veils"])
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	hall := obj(body["hall"])
	if len(objects(obj(hall["sheet"])["sheets"])) != len(eastSheets) {
		t.Fatalf("sheet catalog %+v", hall["sheet"])
	}
	if len(objects(obj(hall["say"])["alone"])) != len(sayAlone) || len(objects(obj(hall["say"])["with"])) != len(sayTogether) {
		t.Fatalf("say lines %+v", hall["say"])
	}
	if num(obj(hall["ink"])["cap"]) != inkCap || num(obj(hall["sheet"])["cap"]) != sheetCap {
		t.Fatalf("caps %+v", hall)
	}
	if a.def("items", "hall_ink") != nil || a.def("items", "hall_sheet") != nil || a.def("items", "hall_desk") != nil {
		t.Fatal("the hall added an item")
	}
	seals := objects(body["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	want := []string{"dew", "visit", "shore", "path", "wave", "idle", "tea", "lane", "yard", "niche", "bed", "hall"}
	got := map[string]bool{}
	for _, row := range seals {
		got[str(row["id"])] = true
		if str(row["id"]) == "hall" && truth(row["open"]) {
			t.Fatal("fresh hall seal was open")
		}
		if str(row["id"]) == "hall" && str(row["name"]) != "塾印" {
			t.Fatalf("hall seal name %v", row["name"])
		}
		if str(row["id"]) == "niche" && str(row["name"]) != "龛印" {
			t.Fatalf("niche seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "bed" && str(row["name"]) != "圃印" {
			t.Fatalf("bed seal was renamed %v", row["name"])
		}
	}
	for _, sid := range want {
		if !got[sid] {
			t.Fatalf("missing seal %s in %v", sid, seals)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("hall seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "hall" || str(row["id"]) == "ink" || str(row["id"]) == "say" || str(row["id"]) == "sheet" {
			t.Fatal("a hall seal is a title")
		}
	}
	if lineX != 1040 || lineY != 280 || len(yardCloths) != 3 || str(yardCloths[0]["name"]) != "素巾" {
		t.Fatal("the drying line was renamed or moved")
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("hall spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("hall spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("hall spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("hall spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("hall spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("hall spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 90 {
				t.Fatalf("hall spot sits on a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= inkNear*2 {
				t.Fatalf("hall spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	yard := obj(body["yard"])
	if len(objects(obj(yard["linen"])["cloths"])) != len(yardCloths) || len(objects(obj(yard["slip"])["lines"])) != len(yardSlips) {
		t.Fatal("the hall rewrote the yard catalogs")
	}
	niche := obj(body["niche"])
	if len(objects(obj(niche["scent"])["scents"])) != len(nicheScents) || len(objects(obj(niche["greet"])["alone"])) != len(greetAlone) {
		t.Fatal("the hall rewrote the niche catalogs")
	}
	bed := obj(body["bed"])
	if len(objects(obj(bed["twig"])["twigs"])) != len(bedTwigs) || len(objects(obj(bed["plot"])["alone"])) != len(plotAlone) {
		t.Fatal("the hall rewrote the bed catalogs")
	}
	lane := obj(body["lane"])
	if len(objects(obj(lane["qin"])["tunes"])) != len(qinTunes) {
		t.Fatal("the hall rewrote the qin catalog")
	}
	speed := num(a.live[id].Stats["speed"])
	if num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("opening the profile changed speed")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"soilN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["hall"])["ink"])["sat"]) != 0 || truth(obj(obj(body["hall"])["ink"])["today"]) {
		t.Fatal("an old folio looked like ink had been ground")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["soilN"]) != 1 {
		t.Fatal("reading the hall dropped the old folio")
	}
}

func TestInkIsOnlyTheHall(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	bread := a.countItem(id, "bread")
	dew := a.countItem(id, "dew_sprig")
	hearth := str(a.player(id)["hearth"])
	daybook := str(a.player(id)["daybook"])
	a.live[id].State["mapId"] = "wild_greenleaf"
	expectFailure(t, func() { a.grindInk(id) })
	standAt(a, id, inkX, inkY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.grindInk(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.grindInk(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.grindInk(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.grindInk(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, squareX, squareY)
	if gameErr(t, func() { a.grindInk(id) }) != "再走近墨案" {
		t.Fatal("the square counted as the hall")
	}
	standAt(a, id, lineX, lineY)
	if gameErr(t, func() { a.grindInk(id) }) != "再走近墨案" {
		t.Fatal("the drying line counted as the hall")
	}
	standAt(a, id, soilX, soilY)
	if gameErr(t, func() { a.grindInk(id) }) != "再走近墨案" {
		t.Fatal("the bed counted as the hall")
	}
	if num(a.folioRow(id)["inkN"]) != 0 || num(a.folioRow(id)["inkDay"]) == guildDay(now()) || num(a.folioRow(id)["soilN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 {
		t.Fatal("a rejected grind still took today")
	}
	full := []M{}
	for i := 0; i < inkCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("hall_inks", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, inkX, inkY)
	expectFailure(t, func() { a.grindInk(id) })
	if num(a.folioRow(id)["inkDay"]) == guildDay(now()) || len(a.inkSpots()) != inkCap {
		t.Fatal("a full hall still took today's ink")
	}
	a.writeYardBoard("hall_inks", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/ink", token, M{})
	spots := a.inkSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("inks %+v want %v,%v", spots, x, y)
	}
	if num(a.folioRow(id)["inkN"]) != 1 || shownInk(a.live[id].State) != "墨" || !sealOn(t, a, id, "hall") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "niche") || sealOn(t, a, id, "bed") || sealOn(t, a, id, "lane") {
		t.Fatalf("ink %+v word=%s", a.folioRow(id), shownInk(a.live[id].State))
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("hall seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["inks"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["ink"]) != "墨" || snap["soils"] == nil {
		t.Fatalf("town snap inks=%v lamps=%v self=%v", snap["inks"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["inks"] != nil || snap["sheets"] != nil || snap["soils"] != nil || snap["linens"] != nil {
		t.Fatal("the lake snapshot grew hall marks")
	}
	standAt(a, id, inkX, inkY)
	expectFailure(t, func() { a.grindInk(id) })
	if len(a.inkSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second grind changed the bag or the hall")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook {
		t.Fatal("ink wrote the hearth or the daybook")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["soilN"]) != 0 || num(a.folioRow(id)["scentN"]) != 0 || num(a.folioRow(id)["slipN"]) != 0 {
		t.Fatal("ink wrote the lane, the tea, the yard, the bed, or the niche")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("ink moved the player")
	}
	row := a.folioRow(id)
	row["inkDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("hall_inks", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.grindInk(id)
	spots = a.inkSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old ink %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("ink changed gold, speed, or attack")
	}
}

func TestDeskDoesNotChangeTheStep(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	exp := num(a.player(id)["exp"])
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	weather := str(a.weather["id"])
	veils := js(veilCatalog)
	castAt := num(a.player(id)["cast_at"])
	standAt(a, id, stepX, stepY)
	if gameErr(t, func() { a.dustDesk(id) }) != "再走近书案" {
		t.Fatal("the steps counted as the desk")
	}
	standAt(a, id, leafX, leafY)
	if gameErr(t, func() { a.dustDesk(id) }) != "再走近书案" {
		t.Fatal("the leaves counted as the desk")
	}
	if num(a.folioRow(id)["deskN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["leafN"]) != 0 {
		t.Fatal("a rejected dust wrote the steps, the leaves, or the desk")
	}
	standAt(a, id, deskX, deskY)
	okRequest(t, a, "/api/desk", token, M{})
	if num(a.folioRow(id)["deskN"]) != 1 || shownDesk(a.live[id].State) != "案" || !sealOn(t, a, id, "hall") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "bed") || sealOn(t, a, id, "niche") {
		t.Fatalf("desk %+v word=%s", a.folioRow(id), shownDesk(a.live[id].State))
	}
	expectFailure(t, func() { a.dustDesk(id) })
	if num(a.folioRow(id)["deskN"]) != 1 || num(a.folioRow(id)["sweepAt"]) != 0 || num(a.folioRow(id)["leafAt"]) != 0 || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("the desk rewrote the steps, the leaves, or the rod")
	}
	snap := a.snapshot(a.live[id], now())
	if str(obj(snap["self"])["desk"]) != "案" || snap["lamps"] != nil || str(a.weather["id"]) != weather || js(veilCatalog) != veils {
		t.Fatal("the desk rewrote the sky or the lamps")
	}
	row := a.folioRow(id)
	row["deskAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["deskAt"] = now() - 1
	a.dustDesk(id)
	if num(a.folioRow(id)["deskN"]) != 2 || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("dusting again changed gold or exp")
	}
	if num(a.folioRow(id)["inkN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["leafN"]) != 0 {
		t.Fatal("the desk wrote the ink, the tea, the qin, or the leaves")
	}
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatalf("the desk halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
}

func TestSheetIsNotASlip(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	looks := str(a.player(id)["looks"])
	gold := num(a.player(id)["gold"])
	bread := a.countItem(id, "bread")
	dew := a.countItem(id, "dew_sprig")
	standAt(a, id, wallX, wallY)
	if gameErr(t, func() { a.laySheet(id, "bare") }) != "再走近纸案" {
		t.Fatal("the wall counted as the hall")
	}
	standAt(a, id, lineX, lineY)
	if gameErr(t, func() { a.laySheet(id, "bare") }) != "再走近纸案" {
		t.Fatal("the drying line counted as the paper")
	}
	standAt(a, id, sheetX, sheetY)
	expectFailure(t, func() { a.laySheet(id, "plain") })
	if num(a.folioRow(id)["sheetN"]) != 0 || num(a.folioRow(id)["slipN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["twigN"]) != 0 {
		t.Fatal("a rejected sheet wrote the slip, the linen, the twig, or the hall")
	}
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/sheet", token, M{"id": "bamboo"})
	spots := a.sheetSpots()
	if len(spots) != 1 || str(spots[0]["sheet"]) != "bamboo" || str(spots[0]["sheetName"]) != "竹纸" || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("sheets %+v", spots)
	}
	if num(a.folioRow(id)["sheetN"]) != 1 || str(a.folioRow(id)["sheetId"]) != "bamboo" || shownSheet(a.live[id].State) != "纸" || !sealOn(t, a, id, "hall") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "bed") {
		t.Fatalf("sheet %+v word=%s", a.folioRow(id), shownSheet(a.live[id].State))
	}
	expectFailure(t, func() { a.laySheet(id, "reed") })
	if len(a.sheetSpots()) != 1 || len(a.slipSpots()) != 0 || len(a.linenSpots()) != 0 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["looks"]) != looks || num(a.player(id)["gold"]) != gold {
		t.Fatal("a sheet entered the bag, the wardrobe, the wall, the drying line, or the purse")
	}
	if num(a.folioRow(id)["slipN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["twigN"]) != 0 || num(a.folioRow(id)["inkN"]) != 0 {
		t.Fatal("the sheet wrote the slip, the linen, the twig, or the ink")
	}
	full := []M{}
	for i := 0; i < sheetCap; i++ {
		full = append(full, M{"name": "满", "sheet": "bare", "x": 1, "y": float64(i)})
	}
	row := a.folioRow(id)
	row["sheetDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("hall_sheets", M{"day": guildDay(now()), "rows": full})
	expectFailure(t, func() { a.laySheet(id, "reed") })
	if num(a.folioRow(id)["sheetDay"]) == guildDay(now()) || len(a.sheetSpots()) != sheetCap {
		t.Fatal("a full hall still took today's sheet")
	}
}

func TestSayIsNotPlot(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, sayX, sayY)
	expectFailure(t, func() { a.askSay(id, "share", "") })
	expectFailure(t, func() { a.askSay(id, "hello", "") })
	if num(a.folioRow(id)["sayN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["plotN"]) != 0 || num(a.folioRow(id)["greetN"]) != 0 || num(a.folioRow(id)["slipN"]) != 0 {
		t.Fatal("a rejected say wrote tea, chess, plot, greet, slip, or the hall")
	}
	standAt(a, id, plotX, plotY)
	if gameErr(t, func() { a.askSay(id, "still", "") }) != "再走近句位" {
		t.Fatal("the bed counted as the hall")
	}
	standAt(a, id, wallX, wallY)
	if gameErr(t, func() { a.askSay(id, "still", "") }) != "再走近句位" {
		t.Fatal("the wall counted as the hall")
	}
	standAt(a, id, sayX, sayY)
	expectFailure(t, func() { a.askSay(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askSay(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["sayN"]) != 0 || num(a.folioRow(id2)["sayN"]) != 0 || num(a.folioRow(id)["plotN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/say", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["sayN"]) != 1 || num(a.folioRow(id2)["sayN"]) != 1 || str(a.folioRow(id)["sayLine"]) != "quiet" || shownSay(a.live[id].State) != "句" || shownSay(a.live[id2].State) != "句" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	if !sealOn(t, a, id, "hall") || !sealOn(t, a, id2, "hall") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "bed") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "niche") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["plotN"]) != 0 || num(a.folioRow(id2)["plotN"]) != 0 || num(a.folioRow(id)["greetN"]) != 0 || num(a.folioRow(id)["slipN"]) != 0 {
		t.Fatal("the question wrote tea, chess, the bed, the niche, or the wall")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold {
		t.Fatal("the question moved the player or paid them")
	}
	expectFailure(t, func() { a.askSay(id, "still", "") })
	row := a.folioRow(id)
	row["sayAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["sayAt"] = now() - 1
	a.askSay(id, "still", "")
	if num(a.folioRow(id)["sayN"]) != 2 || str(a.folioRow(id)["sayLine"]) != "still" || num(a.folioRow(id2)["sayN"]) != 1 || num(a.live[id].Stats["speed"]) != speed {
		t.Fatalf("alone say host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id2)["title_id"]) != "" {
		t.Fatal("the question landed on a name")
	}
}
