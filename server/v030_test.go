// V0.3.0：扫阶、晾巾、汲水、贴笺。税、步速、伤害、掉落、门、天气和巷里没有改。

package main

import (
	"math"
	"testing"
)

func TestYardLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.3.8" || str(cfg["version"]) != "0.3.8" || len(objects(cfg["veils"])) != len(veilCatalog) {
		t.Fatalf("version health=%v config=%v veils=%v", health["version"], cfg["version"], cfg["veils"])
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	yard := obj(body["yard"])
	if len(objects(obj(yard["linen"])["cloths"])) != len(yardCloths) || len(objects(obj(yard["slip"])["lines"])) != len(yardSlips) {
		t.Fatalf("yard catalogs %+v", yard)
	}
	if num(obj(yard["sweep"])["cap"]) != sweepCap || num(obj(yard["linen"])["cap"]) != linenCap || num(obj(yard["slip"])["cap"]) != slipCap {
		t.Fatalf("caps %+v", yard)
	}
	if a.def("items", "well_water") != nil || a.def("items", "yard_cloth") != nil || a.def("items", "yard_slip") != nil {
		t.Fatal("yard added an item")
	}
	seals := objects(body["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	want := []string{"dew", "visit", "shore", "path", "wave", "idle", "tea", "lane", "yard"}
	got := map[string]bool{}
	for _, row := range seals {
		got[str(row["id"])] = true
		if str(row["id"]) == "yard" && truth(row["open"]) {
			t.Fatal("fresh yard seal was open")
		}
	}
	for _, sid := range want {
		if !got[sid] {
			t.Fatalf("missing seal %s in %v", sid, seals)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("yard seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "yard" || str(row["id"]) == "sweep" || str(row["id"]) == "linen" {
			t.Fatal("a yard seal is a title")
		}
	}
	town := a.def("maps", laneTown)
	for _, spot := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("yard spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("yard spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("yard spot sits under the eave: %v,%v", spot[0], spot[1])
		}
	}
	speed := num(a.live[id].Stats["speed"])
	if num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("opening the profile changed speed")
	}
	for _, veil := range veilCatalog {
		if veil["speed"] != nil || veil["atk"] != nil || veil["encounter"] != nil {
			t.Fatal("veil carries a combat field")
		}
	}
	lane := obj(body["lane"])
	if len(objects(obj(lane["qin"])["tunes"])) != len(qinTunes) {
		t.Fatal("yard rewrote the qin catalog")
	}
}

func standAt(a *App, id string, x, y float64) {
	a.live[id].State["mapId"] = laneTown
	a.live[id].State["x"] = x
	a.live[id].State["y"] = y
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = ""
}

func TestSweepIsOnlyTheSteps(t *testing.T) {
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
	expectFailure(t, func() { a.sweepSteps(id) })
	standAt(a, id, stepX, stepY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.sweepSteps(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.sweepSteps(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.sweepSteps(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.sweepSteps(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, squareX, squareY)
	if gameErr(t, func() { a.sweepSteps(id) }) != "再走近石阶" {
		t.Fatal("the square counted as the steps")
	}
	if num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["sweepDay"]) == guildDay(now()) {
		t.Fatal("a rejected sweep still took today")
	}
	full := []M{}
	for i := 0; i < sweepCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("yard_sweeps", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, stepX, stepY)
	expectFailure(t, func() { a.sweepSteps(id) })
	if num(a.folioRow(id)["sweepDay"]) == guildDay(now()) || len(a.sweepSpots()) != sweepCap {
		t.Fatal("a full step still took today's sweep")
	}
	a.writeYardBoard("yard_sweeps", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/sweep", token, M{})
	spots := a.sweepSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("sweeps %+v want %v,%v", spots, x, y)
	}
	if num(a.folioRow(id)["sweepN"]) != 1 || shownSweep(a.live[id].State) != "扫" || !sealOn(t, a, id, "yard") || sealOn(t, a, id, "lane") || sealOn(t, a, id, "tea") {
		t.Fatalf("sweep %+v seals %+v word=%s", a.folioRow(id), a.profile(id)["seals"], shownSweep(a.live[id].State))
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("yard seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["sweeps"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["sweep"]) != "扫" {
		t.Fatalf("town snap sweeps=%v lamps=%v self=%v", snap["sweeps"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["sweeps"] != nil || snap["linens"] != nil || snap["slips"] != nil {
		t.Fatal("the lake snapshot grew yard marks")
	}
	standAt(a, id, stepX, stepY)
	expectFailure(t, func() { a.sweepSteps(id) })
	if len(a.sweepSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second sweep changed the bag or the steps")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook {
		t.Fatal("sweep wrote the hearth or the daybook")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["birdN"]) != 0 || num(a.folioRow(id)["eaveN"]) != 0 {
		t.Fatal("sweep wrote the lane or the tea")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("sweep moved the player")
	}
	row := a.folioRow(id)
	row["sweepDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("yard_sweeps", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.sweepSteps(id)
	spots = a.sweepSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old strokes %+v", spots)
	}
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk || num(a.player(id)["gold"]) != gold {
		t.Fatalf("sweep halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
}

func TestLinenDoesNotEnterTheWardrobe(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	looks := str(a.player(id)["looks"])
	mount := str(a.player(id)["mount_preview"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, lineX, lineY)
	expectFailure(t, func() { a.hangLinen(id, "tea") })
	expectFailure(t, func() { a.hangLinen(id, "plain-sash") })
	if num(a.folioRow(id)["clothN"]) != 0 || str(a.player(id)["dye_id"]) != dye {
		t.Fatal("a rejected cloth dyed the coat or counted")
	}
	standAt(a, id, wellX, wellY)
	if gameErr(t, func() { a.hangLinen(id, "plain") }) != "再走近晾绳" {
		t.Fatal("the well counted as the line")
	}
	standAt(a, id, lineX, lineY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/linen", token, M{"id": "reed"})
	spots := a.linenSpots()
	if len(spots) != 1 || str(spots[0]["cloth"]) != "reed" || str(spots[0]["color"]) != "#d7e2c4" || num(spots[0]["x"]) != x {
		t.Fatalf("linens %+v", spots)
	}
	if num(a.folioRow(id)["clothN"]) != 1 || str(a.folioRow(id)["clothId"]) != "reed" || shownLinen(a.live[id].State) != "晾" || !sealOn(t, a, id, "yard") || sealOn(t, a, id, "lane") {
		t.Fatalf("linen %+v word=%s", a.folioRow(id), shownLinen(a.live[id].State))
	}
	if str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["looks"]) != looks || str(a.player(id)["mount_preview"]) != mount {
		t.Fatal("linen rewrote the wardrobe")
	}
	expectFailure(t, func() { a.hangLinen(id, "tide") })
	if len(a.linenSpots()) != 1 || num(a.folioRow(id)["clothN"]) != 1 {
		t.Fatal("a second cloth hung")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.live[id].Stats["speed"]) != speed || num(a.player(id)["gold"]) != gold {
		t.Fatal("linen moved the player or the purse")
	}
	full := []M{}
	for i := 0; i < linenCap; i++ {
		full = append(full, M{"name": "巾", "cloth": "plain", "x": 1, "y": float64(i)})
	}
	row := a.folioRow(id)
	row["clothDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("yard_linens", M{"day": guildDay(now()), "rows": full})
	expectFailure(t, func() { a.hangLinen(id, "plain") })
	if num(a.folioRow(id)["clothDay"]) == guildDay(now()) || len(a.linenSpots()) != linenCap {
		t.Fatal("a full line still took today")
	}
}

func TestWellIsNotTheLake(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	gold := num(a.player(id)["gold"])
	exp := num(a.player(id)["exp"])
	castAt := num(a.player(id)["cast_at"])
	fish := a.countItem(id, "fish_silver")
	bread := a.countItem(id, "bread")
	weather := str(a.weather["id"])
	veils := js(veilCatalog)
	a.live[id].State["mapId"] = "wild_moonlake"
	a.live[id].State["x"] = wellX
	a.live[id].State["y"] = wellY
	if gameErr(t, func() { a.drawWell(id) }) != "井台只在星落镇" {
		t.Fatal("the lake counted as the well")
	}
	standAt(a, id, squareX, squareY)
	if gameErr(t, func() { a.drawWell(id) }) != "再走近井台" {
		t.Fatal("the square counted as the well")
	}
	if num(a.folioRow(id)["wellN"]) != 0 {
		t.Fatal("a rejected bucket counted")
	}
	standAt(a, id, wellX, wellY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/well", token, M{})
	if num(a.folioRow(id)["wellN"]) != 1 || shownWell(a.live[id].State) != "井" || !sealOn(t, a, id, "yard") || sealOn(t, a, id, "shore") {
		t.Fatalf("well %+v word=%s", a.folioRow(id), shownWell(a.live[id].State))
	}
	if num(a.player(id)["cast_at"]) != castAt || a.countItem(id, "fish_silver") != fish || len(a.lampSpots()) != 0 {
		t.Fatal("the well wrote the rod, the creel, or the lamps")
	}
	if a.countItem(id, "bread") != bread || len(a.listMail(id)) != 0 {
		t.Fatal("the well mailed water or bread")
	}
	snap := a.snapshot(a.live[id], now())
	if str(obj(snap["self"])["well"]) != "井" || snap["lamps"] != nil || str(a.weather["id"]) != weather || js(veilCatalog) != veils {
		t.Fatal("the well rewrote the sky or the lamps")
	}
	expectFailure(t, func() { a.drawWell(id) })
	if num(a.folioRow(id)["wellN"]) != 1 {
		t.Fatal("a second bucket was drawn")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("the well moved the player")
	}
	row := a.folioRow(id)
	row["wellAt"] = 0
	a.writeFolio(id, row)
	a.live[id].State["wellAt"] = 0
	a.drawWell(id)
	if num(a.folioRow(id)["wellN"]) != 2 || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("drawing again changed gold or exp")
	}
	a.live[id].State["inputX"] = 0
	a.live[id].State["inputY"] = 1
	before := num(a.live[id].State["y"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["y"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatalf("the well halted walk y=%v speed=%v", a.live[id].State["y"], a.live[id].Stats["speed"])
	}
}

func TestSlipIsNotMail(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	token3, id3 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	a.attach(id3, nil)
	name2 := str(a.player(id2)["name"])
	name3 := str(a.player(id3)["name"])
	gold := num(a.player(id)["gold"])
	dew := a.countItem(id, "dew_sprig")
	hearth := str(a.player(id)["hearth"])
	a.period = "night"
	standAt(a, id, wallX, wallY)
	expectFailure(t, func() { a.postSlip(id, "own") })
	expectFailure(t, func() { a.postSlip(id, "hello") })
	if num(a.folioRow(id)["slipN"]) != 0 {
		t.Fatal("a rejected slip counted")
	}
	okRequest(t, a, "/api/slip", token, M{"listen": true})
	if num(a.folioRow(id)["slipN"]) != 0 || str(a.folioRow(id)["slipHeard"]) != "open" || shownSlip(a.live[id].State) != "读" || sealOn(t, a, id, "yard") {
		t.Fatalf("read row=%v word=%s", a.folioRow(id), shownSlip(a.live[id].State))
	}
	expectFailure(t, func() { a.readSlip(id) })
	standAt(a, id3, wallX, wallY)
	a.postSlip(id3, "step")
	row := a.folioRow(id)
	row["slipReadAt"] = 0
	a.writeFolio(id, row)
	a.live[id].State["slipReadAt"] = 0
	a.readSlip(id)
	if str(a.folioRow(id)["slipHeard"]) != "open" || num(a.folioRow(id)["slipN"]) != 0 {
		t.Fatal("a stranger's slip was read as a friend's")
	}
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	standAt(a, id2, wallX+10, wallY)
	okRequest(t, a, "/api/slip", token2, M{"id": "well"})
	if num(a.folioRow(id2)["slipN"]) != 1 || !sealOn(t, a, id2, "yard") || sealOn(t, a, id2, "visit") {
		t.Fatalf("friend post %+v", a.profile(id2)["seals"])
	}
	row = a.folioRow(id)
	row["slipReadAt"] = 0
	a.writeFolio(id, row)
	a.live[id].State["slipReadAt"] = 0
	a.readSlip(id)
	if str(a.folioRow(id)["slipHeard"]) != "well" || num(a.folioRow(id)["slipN"]) != 0 || sealOn(t, a, id, "yard") {
		t.Fatalf("hearing a friend counted as posting %+v", a.folioRow(id))
	}
	spots := a.slipSpots()
	foundFriend := false
	for _, spot := range spots {
		if str(spot["name"]) == name2 && str(spot["id"]) == "well" && str(spot["text"]) != "" {
			foundFriend = true
		}
		if str(spot["name"]) == name3 && str(spot["text"]) != "阶扫过了，鞋上别带泥。" {
			t.Fatalf("stranger text %v", spot)
		}
	}
	if !foundFriend {
		t.Fatalf("wall %+v missing %s", spots, name2)
	}
	standAt(a, id, wallX, wallY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/slip", token, M{"id": "open"})
	if num(a.folioRow(id)["slipN"]) != 1 || str(a.folioRow(id)["slipId"]) != "open" || shownSlip(a.live[id].State) != "笺" || !sealOn(t, a, id, "yard") {
		t.Fatalf("post %+v word=%s", a.folioRow(id), shownSlip(a.live[id].State))
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("posting moved the player")
	}
	expectFailure(t, func() { a.postSlip(id, "step") })
	if num(a.folioRow(id)["slipN"]) != 1 || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 || len(a.listMail(id2)) != 0 {
		t.Fatal("a slip sent mail or spent a sprig")
	}
	if str(a.player(id)["hearth"]) != hearth || num(a.player(id)["gold"]) != gold || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["qinN"]) != 0 {
		t.Fatal("a slip wrote gold, hearth, tea, or the qin")
	}
	full := []M{}
	for i := 0; i < slipCap; i++ {
		full = append(full, M{"name": "纸", "id": "open", "x": 1, "y": float64(i)})
	}
	row = a.folioRow(id3)
	row["slipDay"] = guildDay(now()) - 1
	a.writeFolio(id3, row)
	a.writeYardBoard("yard_slips", M{"day": guildDay(now()), "rows": full})
	standAt(a, id3, wallX, wallY)
	expectFailure(t, func() { a.postSlip(id3, "open") })
	if num(a.folioRow(id3)["slipDay"]) == guildDay(now()) || len(a.slipSpots()) != slipCap {
		t.Fatal("a full wall still took today")
	}
	_ = token3
}
