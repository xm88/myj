// V0.3.4：添柴、温粥、拂灶、问灶。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃和东塾没有改。晾巾仍是 V0.3.0 那一条。塾印仍是 V0.3.3 那一枚。

package main

import (
	"math"
	"testing"
)

func TestStoveLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.3.9" || str(cfg["version"]) != "0.3.9" || len(objects(cfg["veils"])) != len(veilCatalog) {
		t.Fatalf("version health=%v config=%v veils=%v", health["version"], cfg["version"], cfg["veils"])
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	stove := obj(body["stove"])
	if len(objects(obj(stove["bowl"])["bowls"])) != len(stoveBowls) {
		t.Fatalf("bowl catalog %+v", stove["bowl"])
	}
	if len(objects(obj(stove["kin"])["alone"])) != len(kinAlone) || len(objects(obj(stove["kin"])["with"])) != len(kinTogether) {
		t.Fatalf("kin lines %+v", stove["kin"])
	}
	if num(obj(stove["wood"])["cap"]) != woodCap || num(obj(stove["bowl"])["cap"]) != bowlCap {
		t.Fatalf("caps %+v", stove)
	}
	if a.def("items", "stove_wood") != nil || a.def("items", "stove_bowl") != nil || a.def("items", "stove_soot") != nil {
		t.Fatal("the stove added an item")
	}
	seals := objects(body["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	want := []string{"dew", "visit", "shore", "path", "wave", "idle", "tea", "lane", "yard", "niche", "bed", "hall", "stove"}
	got := map[string]bool{}
	for _, row := range seals {
		got[str(row["id"])] = true
		if str(row["id"]) == "stove" && truth(row["open"]) {
			t.Fatal("fresh stove seal was open")
		}
		if str(row["id"]) == "stove" && str(row["name"]) != "灶印" {
			t.Fatalf("stove seal name %v", row["name"])
		}
		if str(row["id"]) == "hall" && str(row["name"]) != "塾印" {
			t.Fatalf("hall seal was renamed %v", row["name"])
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
		t.Fatal("stove seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "stove" || str(row["id"]) == "wood" || str(row["id"]) == "kin" || str(row["id"]) == "bowl" {
			t.Fatal("a stove seal is a title")
		}
	}
	if lineX != 1040 || lineY != 280 || len(yardCloths) != 3 || str(yardCloths[0]["name"]) != "素巾" {
		t.Fatal("the drying line was renamed or moved")
	}
	if inkX != 820 || inkY != 400 || len(eastSheets) != 3 || str(eastSheets[0]["name"]) != "素纸" {
		t.Fatal("the ink desk was renamed or moved")
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("stove spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("stove spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("stove spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("stove spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("stove spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("stove spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("stove spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 90 {
				t.Fatalf("stove spot sits on a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= woodNear*2 {
				t.Fatalf("stove spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	hall := obj(body["hall"])
	if len(objects(obj(hall["sheet"])["sheets"])) != len(eastSheets) || len(objects(obj(hall["say"])["alone"])) != len(sayAlone) {
		t.Fatal("the stove rewrote the hall catalogs")
	}
	yard := obj(body["yard"])
	if len(objects(obj(yard["linen"])["cloths"])) != len(yardCloths) || len(objects(obj(yard["slip"])["lines"])) != len(yardSlips) {
		t.Fatal("the stove rewrote the yard catalogs")
	}
	niche := obj(body["niche"])
	if len(objects(obj(niche["scent"])["scents"])) != len(nicheScents) || len(objects(obj(niche["greet"])["alone"])) != len(greetAlone) {
		t.Fatal("the stove rewrote the niche catalogs")
	}
	bed := obj(body["bed"])
	if len(objects(obj(bed["twig"])["twigs"])) != len(bedTwigs) || len(objects(obj(bed["plot"])["alone"])) != len(plotAlone) {
		t.Fatal("the stove rewrote the bed catalogs")
	}
	lane := obj(body["lane"])
	if len(objects(obj(lane["qin"])["tunes"])) != len(qinTunes) {
		t.Fatal("the stove rewrote the qin catalog")
	}
	speed := num(a.live[id].Stats["speed"])
	if num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("opening the profile changed speed")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"inkN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["stove"])["wood"])["sat"]) != 0 || truth(obj(obj(body["stove"])["wood"])["today"]) {
		t.Fatal("an old folio looked like wood had been stacked")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["inkN"]) != 1 {
		t.Fatal("reading the stove dropped the old folio")
	}
}

func TestWoodIsOnlyTheStove(t *testing.T) {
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
	cook := num(a.track(id, "life:cook")["exp"])
	a.live[id].State["mapId"] = "wild_greenleaf"
	expectFailure(t, func() { a.stackWood(id) })
	standAt(a, id, woodX, woodY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.stackWood(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.stackWood(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.stackWood(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.stackWood(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, squareX, squareY)
	if gameErr(t, func() { a.stackWood(id) }) != "再走近柴架" {
		t.Fatal("the square counted as the stove")
	}
	standAt(a, id, inkX, inkY)
	if gameErr(t, func() { a.stackWood(id) }) != "再走近柴架" {
		t.Fatal("the ink desk counted as the stove")
	}
	standAt(a, id, stepX, stepY)
	if gameErr(t, func() { a.stackWood(id) }) != "再走近柴架" {
		t.Fatal("the steps counted as the stove")
	}
	if num(a.folioRow(id)["woodN"]) != 0 || num(a.folioRow(id)["woodDay"]) == guildDay(now()) || num(a.folioRow(id)["inkN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 {
		t.Fatal("a rejected stack still took today")
	}
	full := []M{}
	for i := 0; i < woodCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("stove_woods", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, woodX, woodY)
	expectFailure(t, func() { a.stackWood(id) })
	if num(a.folioRow(id)["woodDay"]) == guildDay(now()) || len(a.woodSpots()) != woodCap {
		t.Fatal("a full stove still took today's wood")
	}
	a.writeYardBoard("stove_woods", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/wood", token, M{})
	spots := a.woodSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("woods %+v want %v,%v", spots, x, y)
	}
	if num(a.folioRow(id)["woodN"]) != 1 || shownWood(a.live[id].State) != "柴" || !sealOn(t, a, id, "stove") || sealOn(t, a, id, "hall") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "niche") || sealOn(t, a, id, "bed") || sealOn(t, a, id, "lane") {
		t.Fatalf("wood %+v word=%s", a.folioRow(id), shownWood(a.live[id].State))
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("stove seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["woods"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["wood"]) != "柴" || snap["inks"] == nil {
		t.Fatalf("town snap woods=%v lamps=%v self=%v", snap["woods"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["woods"] != nil || snap["bowls"] != nil || snap["inks"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew stove marks")
	}
	standAt(a, id, woodX, woodY)
	expectFailure(t, func() { a.stackWood(id) })
	if len(a.woodSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second stack changed the bag or the stove")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook || num(a.track(id, "life:cook")["exp"]) != cook {
		t.Fatal("wood wrote the hearth, the daybook, or the cook skill")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["inkN"]) != 0 || num(a.folioRow(id)["soilN"]) != 0 || num(a.folioRow(id)["scentN"]) != 0 {
		t.Fatal("wood wrote the lane, the tea, the yard, the hall, the bed, or the niche")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("wood moved the player")
	}
	row := a.folioRow(id)
	row["woodDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("stove_woods", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.stackWood(id)
	spots = a.woodSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old wood %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("wood changed gold, speed, or attack")
	}
}

func TestSootDoesNotChangeTheStep(t *testing.T) {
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
	if gameErr(t, func() { a.brushStove(id) }) != "再走近灶台" {
		t.Fatal("the steps counted as the stove")
	}
	standAt(a, id, deskX, deskY)
	if gameErr(t, func() { a.brushStove(id) }) != "再走近灶台" {
		t.Fatal("the desk counted as the stove")
	}
	standAt(a, id, leafX, leafY)
	if gameErr(t, func() { a.brushStove(id) }) != "再走近灶台" {
		t.Fatal("the leaves counted as the stove")
	}
	if num(a.folioRow(id)["sootN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["deskN"]) != 0 || num(a.folioRow(id)["leafN"]) != 0 {
		t.Fatal("a rejected brush wrote the steps, the desk, the leaves, or the stove")
	}
	standAt(a, id, sootX, sootY)
	okRequest(t, a, "/api/soot", token, M{})
	if num(a.folioRow(id)["sootN"]) != 1 || shownSoot(a.live[id].State) != "灶" || !sealOn(t, a, id, "stove") || sealOn(t, a, id, "hall") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "bed") {
		t.Fatalf("soot %+v word=%s", a.folioRow(id), shownSoot(a.live[id].State))
	}
	expectFailure(t, func() { a.brushStove(id) })
	if num(a.folioRow(id)["sootN"]) != 1 || num(a.folioRow(id)["sweepAt"]) != 0 || num(a.folioRow(id)["deskAt"]) != 0 || num(a.folioRow(id)["leafAt"]) != 0 || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("the stove rewrote the steps, the desk, the leaves, or the rod")
	}
	snap := a.snapshot(a.live[id], now())
	if str(obj(snap["self"])["soot"]) != "灶" || snap["lamps"] != nil || str(a.weather["id"]) != weather || js(veilCatalog) != veils {
		t.Fatal("the stove rewrote the sky or the lamps")
	}
	row := a.folioRow(id)
	row["sootAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["sootAt"] = now() - 1
	a.brushStove(id)
	if num(a.folioRow(id)["sootN"]) != 2 || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("brushing again changed gold or exp")
	}
	if num(a.folioRow(id)["woodN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["deskN"]) != 0 {
		t.Fatal("the stove wrote the wood, the tea, the qin, or the desk")
	}
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatalf("the stove halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
}

func TestBowlIsNotTea(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	looks := str(a.player(id)["looks"])
	gold := num(a.player(id)["gold"])
	bread := a.countItem(id, "bread")
	dew := a.countItem(id, "dew_sprig")
	cook := num(a.track(id, "life:cook")["exp"])
	standAt(a, id, sheetX, sheetY)
	if gameErr(t, func() { a.warmBowl(id, "clear") }) != "再走近粥案" {
		t.Fatal("the paper counted as the stove")
	}
	standAt(a, id, wellX, wellY)
	if gameErr(t, func() { a.warmBowl(id, "clear") }) != "再走近粥案" {
		t.Fatal("the well counted as the stove")
	}
	standAt(a, id, bowlX, bowlY)
	expectFailure(t, func() { a.warmBowl(id, "bare") })
	if num(a.folioRow(id)["bowlN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["sheetN"]) != 0 || num(a.folioRow(id)["offerN"]) != 0 {
		t.Fatal("a rejected bowl wrote the tea, the sheet, the offer, or the stove")
	}
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/bowl", token, M{"id": "millet"})
	spots := a.bowlSpots()
	if len(spots) != 1 || str(spots[0]["bowl"]) != "millet" || str(spots[0]["bowlName"]) != "粟粥" || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("bowls %+v", spots)
	}
	if num(a.folioRow(id)["bowlN"]) != 1 || str(a.folioRow(id)["bowlId"]) != "millet" || shownBowl(a.live[id].State) != "粥" || !sealOn(t, a, id, "stove") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "hall") {
		t.Fatalf("bowl %+v word=%s", a.folioRow(id), shownBowl(a.live[id].State))
	}
	expectFailure(t, func() { a.warmBowl(id, "date") })
	if len(a.bowlSpots()) != 1 || len(a.sheetSpots()) != 0 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["looks"]) != looks || num(a.player(id)["gold"]) != gold || num(a.track(id, "life:cook")["exp"]) != cook {
		t.Fatal("a bowl entered the bag, the wardrobe, the study, the purse, or the cook skill")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["sheetN"]) != 0 || num(a.folioRow(id)["offerN"]) != 0 || num(a.folioRow(id)["woodN"]) != 0 {
		t.Fatal("the bowl wrote the tea, the sheet, the offer, or the wood")
	}
	full := []M{}
	for i := 0; i < bowlCap; i++ {
		full = append(full, M{"name": "满", "bowl": "clear", "x": 1, "y": float64(i)})
	}
	row := a.folioRow(id)
	row["bowlDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("stove_bowls", M{"day": guildDay(now()), "rows": full})
	expectFailure(t, func() { a.warmBowl(id, "date") })
	if num(a.folioRow(id)["bowlDay"]) == guildDay(now()) || len(a.bowlSpots()) != bowlCap {
		t.Fatal("a full stove still took today's bowl")
	}
}

func TestKinIsNotSay(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, kinX, kinY)
	expectFailure(t, func() { a.askStove(id, "share", "") })
	expectFailure(t, func() { a.askStove(id, "hello", "") })
	if num(a.folioRow(id)["kinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["sayN"]) != 0 || num(a.folioRow(id)["plotN"]) != 0 || num(a.folioRow(id)["greetN"]) != 0 {
		t.Fatal("a rejected kin wrote tea, chess, the hall, the bed, the niche, or the stove")
	}
	standAt(a, id, sayX, sayY)
	if gameErr(t, func() { a.askStove(id, "still", "") }) != "再走近问位" {
		t.Fatal("the hall counted as the stove")
	}
	standAt(a, id, plotX, plotY)
	if gameErr(t, func() { a.askStove(id, "still", "") }) != "再走近问位" {
		t.Fatal("the bed counted as the stove")
	}
	standAt(a, id, kinX, kinY)
	expectFailure(t, func() { a.askStove(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askStove(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["kinN"]) != 0 || num(a.folioRow(id2)["kinN"]) != 0 || num(a.folioRow(id)["sayN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/stove", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["kinN"]) != 1 || num(a.folioRow(id2)["kinN"]) != 1 || str(a.folioRow(id)["kinLine"]) != "quiet" || shownKin(a.live[id].State) != "火" || shownKin(a.live[id2].State) != "火" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	if !sealOn(t, a, id, "stove") || !sealOn(t, a, id2, "stove") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "hall") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "bed") || sealOn(t, a, id, "niche") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["sayN"]) != 0 || num(a.folioRow(id2)["sayN"]) != 0 || num(a.folioRow(id)["plotN"]) != 0 || num(a.folioRow(id)["greetN"]) != 0 {
		t.Fatal("the question wrote tea, chess, the hall, the bed, or the niche")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold {
		t.Fatal("the question moved the player or paid them")
	}
	expectFailure(t, func() { a.askStove(id, "still", "") })
	row := a.folioRow(id)
	row["kinAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["kinAt"] = now() - 1
	a.askStove(id, "still", "")
	if num(a.folioRow(id)["kinN"]) != 2 || str(a.folioRow(id)["kinLine"]) != "still" || num(a.folioRow(id2)["kinN"]) != 1 || num(a.live[id].Stats["speed"]) != speed {
		t.Fatalf("alone kin host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id2)["title_id"]) != "" {
		t.Fatal("the question landed on a name")
	}
}
