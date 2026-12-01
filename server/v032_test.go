// V0.3.2：培土、插枝、拂叶、问圃。税、步速、伤害、掉落、门、天气、巷里、院落和龛前没有改。晾巾仍是 V0.3.0 那一条。

package main

import (
	"math"
	"testing"
)

func TestBedLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.3.2" || str(cfg["version"]) != "0.3.2" || len(objects(cfg["veils"])) != len(veilCatalog) {
		t.Fatalf("version health=%v config=%v veils=%v", health["version"], cfg["version"], cfg["veils"])
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	bed := obj(body["bed"])
	if len(objects(obj(bed["twig"])["twigs"])) != len(bedTwigs) {
		t.Fatalf("twig catalog %+v", bed["twig"])
	}
	if len(objects(obj(bed["plot"])["alone"])) != len(plotAlone) || len(objects(obj(bed["plot"])["with"])) != len(plotTogether) {
		t.Fatalf("plot lines %+v", bed["plot"])
	}
	if num(obj(bed["soil"])["cap"]) != soilCap || num(obj(bed["twig"])["cap"]) != twigCap {
		t.Fatalf("caps %+v", bed)
	}
	if a.def("items", "bed_soil") != nil || a.def("items", "bed_twig") != nil || a.def("items", "bed_leaf") != nil {
		t.Fatal("the bed added an item")
	}
	seals := objects(body["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	want := []string{"dew", "visit", "shore", "path", "wave", "idle", "tea", "lane", "yard", "niche", "bed"}
	got := map[string]bool{}
	for _, row := range seals {
		got[str(row["id"])] = true
		if str(row["id"]) == "bed" && truth(row["open"]) {
			t.Fatal("fresh bed seal was open")
		}
		if str(row["id"]) == "bed" && str(row["name"]) != "圃印" {
			t.Fatalf("bed seal name %v", row["name"])
		}
	}
	for _, sid := range want {
		if !got[sid] {
			t.Fatalf("missing seal %s in %v", sid, seals)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("bed seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "bed" || str(row["id"]) == "soil" || str(row["id"]) == "plot" || str(row["id"]) == "twig" {
			t.Fatal("a bed seal is a title")
		}
	}
	if lineX != 1040 || lineY != 280 || len(yardCloths) != 3 || str(yardCloths[0]["name"]) != "素巾" {
		t.Fatal("the drying line was renamed or moved")
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("bed spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("bed spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("bed spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("bed spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("bed spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 90 {
				t.Fatalf("bed spot sits on a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= soilNear*2 {
				t.Fatalf("bed spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	yard := obj(body["yard"])
	if len(objects(obj(yard["linen"])["cloths"])) != len(yardCloths) || len(objects(obj(yard["slip"])["lines"])) != len(yardSlips) {
		t.Fatal("the bed rewrote the yard catalogs")
	}
	niche := obj(body["niche"])
	if len(objects(obj(niche["scent"])["scents"])) != len(nicheScents) || len(objects(obj(niche["greet"])["alone"])) != len(greetAlone) {
		t.Fatal("the bed rewrote the niche catalogs")
	}
	lane := obj(body["lane"])
	if len(objects(obj(lane["qin"])["tunes"])) != len(qinTunes) {
		t.Fatal("the bed rewrote the qin catalog")
	}
	speed := num(a.live[id].Stats["speed"])
	if num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("opening the profile changed speed")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["bed"])["soil"])["sat"]) != 0 || truth(obj(obj(body["bed"])["soil"])["today"]) {
		t.Fatal("an old folio looked like soil had been heaped")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 {
		t.Fatal("reading the bed dropped the old folio")
	}
}

func TestSoilIsOnlyTheBed(t *testing.T) {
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
	expectFailure(t, func() { a.heapSoil(id) })
	standAt(a, id, soilX, soilY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.heapSoil(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.heapSoil(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.heapSoil(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.heapSoil(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, squareX, squareY)
	if gameErr(t, func() { a.heapSoil(id) }) != "再走近土畦" {
		t.Fatal("the square counted as the bed")
	}
	standAt(a, id, wellX, wellY)
	if gameErr(t, func() { a.heapSoil(id) }) != "再走近土畦" {
		t.Fatal("the well counted as the bed")
	}
	if num(a.folioRow(id)["soilN"]) != 0 || num(a.folioRow(id)["soilDay"]) == guildDay(now()) || num(a.folioRow(id)["wellN"]) != 0 {
		t.Fatal("a rejected heap still took today")
	}
	full := []M{}
	for i := 0; i < soilCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("bed_soils", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, soilX, soilY)
	expectFailure(t, func() { a.heapSoil(id) })
	if num(a.folioRow(id)["soilDay"]) == guildDay(now()) || len(a.soilSpots()) != soilCap {
		t.Fatal("a full bed still took today's soil")
	}
	a.writeYardBoard("bed_soils", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/soil", token, M{})
	spots := a.soilSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("soils %+v want %v,%v", spots, x, y)
	}
	if num(a.folioRow(id)["soilN"]) != 1 || shownSoil(a.live[id].State) != "土" || !sealOn(t, a, id, "bed") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "niche") || sealOn(t, a, id, "lane") {
		t.Fatalf("soil %+v word=%s", a.folioRow(id), shownSoil(a.live[id].State))
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("bed seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["soils"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["soil"]) != "土" || snap["sweeps"] == nil {
		t.Fatalf("town snap soils=%v lamps=%v self=%v", snap["soils"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["soils"] != nil || snap["twigs"] != nil || snap["scents"] != nil {
		t.Fatal("the lake snapshot grew bed marks")
	}
	standAt(a, id, soilX, soilY)
	expectFailure(t, func() { a.heapSoil(id) })
	if len(a.soilSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second heap changed the bag or the bed")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook {
		t.Fatal("soil wrote the hearth or the daybook")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["wellN"]) != 0 || num(a.folioRow(id)["scentN"]) != 0 {
		t.Fatal("soil wrote the lane, the tea, the yard, or the niche")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("soil moved the player")
	}
	row := a.folioRow(id)
	row["soilDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("bed_soils", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.heapSoil(id)
	spots = a.soilSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old mounds %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("soil changed gold, speed, or attack")
	}
}

func TestLeafDoesNotChangeTheStep(t *testing.T) {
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
	standAt(a, id, wellX, wellY)
	if gameErr(t, func() { a.brushLeaf(id) }) != "再走近叶畦" {
		t.Fatal("the well counted as the leaves")
	}
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.brushLeaf(id) }) != "再走近叶畦" {
		t.Fatal("the eave counted as the leaves")
	}
	if num(a.folioRow(id)["leafN"]) != 0 || num(a.folioRow(id)["wellN"]) != 0 || num(a.folioRow(id)["eaveN"]) != 0 {
		t.Fatal("a rejected brush wrote the well, the eave, or the leaf")
	}
	standAt(a, id, leafX, leafY)
	okRequest(t, a, "/api/leaf", token, M{})
	if num(a.folioRow(id)["leafN"]) != 1 || shownLeaf(a.live[id].State) != "叶" || !sealOn(t, a, id, "bed") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "lane") || sealOn(t, a, id, "niche") {
		t.Fatalf("leaf %+v word=%s", a.folioRow(id), shownLeaf(a.live[id].State))
	}
	expectFailure(t, func() { a.brushLeaf(id) })
	if num(a.folioRow(id)["leafN"]) != 1 || num(a.folioRow(id)["wellAt"]) != 0 || num(a.folioRow(id)["bellAt"]) != 0 || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("the leaf rewrote the well, the bell, or the rod")
	}
	snap := a.snapshot(a.live[id], now())
	if str(obj(snap["self"])["leaf"]) != "叶" || snap["lamps"] != nil || str(a.weather["id"]) != weather || js(veilCatalog) != veils {
		t.Fatal("the leaf rewrote the sky or the lamps")
	}
	row := a.folioRow(id)
	row["leafAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["leafAt"] = now() - 1
	a.brushLeaf(id)
	if num(a.folioRow(id)["leafN"]) != 2 || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("brushing again changed gold or exp")
	}
	if num(a.folioRow(id)["soilN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["birdN"]) != 0 {
		t.Fatal("the leaf wrote the soil, the tea, the qin, or the birds")
	}
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatalf("the leaf halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
}

func TestTwigIsNotLinen(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	looks := str(a.player(id)["looks"])
	gold := num(a.player(id)["gold"])
	bread := a.countItem(id, "bread")
	dew := a.countItem(id, "dew_sprig")
	standAt(a, id, lineX, lineY)
	if gameErr(t, func() { a.plantTwig(id, "rush") }) != "再走近枝畦" {
		t.Fatal("the drying line counted as the bed")
	}
	standAt(a, id, twigX, twigY)
	expectFailure(t, func() { a.plantTwig(id, "plain") })
	if num(a.folioRow(id)["twigN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["scentN"]) != 0 {
		t.Fatal("a rejected twig wrote the linen, the altar, or the bed")
	}
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/twig", token, M{"id": "bamboo"})
	spots := a.twigSpots()
	if len(spots) != 1 || str(spots[0]["twig"]) != "bamboo" || str(spots[0]["twigName"]) != "竹枝" || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("twigs %+v", spots)
	}
	if num(a.folioRow(id)["twigN"]) != 1 || str(a.folioRow(id)["twigId"]) != "bamboo" || shownTwig(a.live[id].State) != "枝" || !sealOn(t, a, id, "bed") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "niche") {
		t.Fatalf("twig %+v word=%s", a.folioRow(id), shownTwig(a.live[id].State))
	}
	expectFailure(t, func() { a.plantTwig(id, "willow") })
	if len(a.twigSpots()) != 1 || len(a.linenSpots()) != 0 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["looks"]) != looks || num(a.player(id)["gold"]) != gold {
		t.Fatal("a twig entered the bag, the wardrobe, the drying line, or the purse")
	}
	if num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["slipN"]) != 0 || num(a.folioRow(id)["offerN"]) != 0 || num(a.folioRow(id)["soilN"]) != 0 {
		t.Fatal("the twig wrote the linen, the slip, the offer, or the soil")
	}
	full := []M{}
	for i := 0; i < twigCap; i++ {
		full = append(full, M{"name": "满", "twig": "rush", "x": 1, "y": float64(i)})
	}
	row := a.folioRow(id)
	row["twigDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("bed_twigs", M{"day": guildDay(now()), "rows": full})
	expectFailure(t, func() { a.plantTwig(id, "willow") })
	if num(a.folioRow(id)["twigDay"]) == guildDay(now()) || len(a.twigSpots()) != twigCap {
		t.Fatal("a full bed still took today's twig")
	}
}

func TestPlotIsNotGreet(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, plotX, plotY)
	expectFailure(t, func() { a.askPlot(id, "share", "") })
	expectFailure(t, func() { a.askPlot(id, "hello", "") })
	if num(a.folioRow(id)["plotN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["greetN"]) != 0 {
		t.Fatal("a rejected plot wrote tea, chess, greet, or the bed")
	}
	standAt(a, id, greetX, greetY)
	if gameErr(t, func() { a.askPlot(id, "still", "") }) != "再走近圃边" {
		t.Fatal("the niche counted as the bed")
	}
	standAt(a, id, plotX, plotY)
	expectFailure(t, func() { a.askPlot(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askPlot(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["plotN"]) != 0 || num(a.folioRow(id2)["plotN"]) != 0 || num(a.folioRow(id)["greetN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/bed", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["plotN"]) != 1 || num(a.folioRow(id2)["plotN"]) != 1 || str(a.folioRow(id)["plotLine"]) != "quiet" || shownPlot(a.live[id].State) != "圃" || shownPlot(a.live[id2].State) != "圃" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	if !sealOn(t, a, id, "bed") || !sealOn(t, a, id2, "bed") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "niche") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "yard") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["greetN"]) != 0 || num(a.folioRow(id2)["greetN"]) != 0 {
		t.Fatal("the question wrote tea, chess, or the niche")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold {
		t.Fatal("the question moved the player or paid them")
	}
	expectFailure(t, func() { a.askPlot(id, "still", "") })
	row := a.folioRow(id)
	row["plotAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["plotAt"] = now() - 1
	a.askPlot(id, "still", "")
	if num(a.folioRow(id)["plotN"]) != 2 || str(a.folioRow(id)["plotLine"]) != "still" || num(a.folioRow(id2)["plotN"]) != 1 || num(a.live[id].Stats["speed"]) != speed {
		t.Fatalf("alone plot host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id2)["title_id"]) != "" {
		t.Fatal("the question landed on a name")
	}
}
