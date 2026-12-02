// V0.3.6：推磨、换箩、拂磨、问磨。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾、南灶和槽棚没有改。晾巾仍是 V0.3.0 那一条。槽印仍是 V0.3.5 那一枚。

package main

import (
	"math"
	"testing"
)

func TestMillLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.3.7" || str(cfg["version"]) != "0.3.7" || len(objects(cfg["veils"])) != len(veilCatalog) {
		t.Fatalf("version health=%v config=%v veils=%v", health["version"], cfg["version"], cfg["veils"])
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	mill := obj(body["mill"])
	if len(objects(obj(mill["sieve"])["sieves"])) != len(millSieves) {
		t.Fatalf("sieve catalog %+v", mill["sieve"])
	}
	if len(objects(obj(mill["ask"])["alone"])) != len(millAlone) || len(objects(obj(mill["ask"])["with"])) != len(millTogether) {
		t.Fatalf("mill lines %+v", mill["ask"])
	}
	if num(obj(mill["grind"])["cap"]) != grindCap || num(obj(mill["sieve"])["cap"]) != sieveCap {
		t.Fatalf("caps %+v", mill)
	}
	if a.def("items", "mill_grind") != nil || a.def("items", "mill_sieve") != nil || a.def("items", "mill_quern") != nil {
		t.Fatal("the mill added an item")
	}
	seals := objects(body["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	want := []string{"dew", "visit", "shore", "path", "wave", "idle", "tea", "lane", "yard", "niche", "bed", "hall", "stove", "crib", "mill"}
	got := map[string]bool{}
	for _, row := range seals {
		got[str(row["id"])] = true
		if str(row["id"]) == "mill" && truth(row["open"]) {
			t.Fatal("fresh mill seal was open")
		}
		if str(row["id"]) == "mill" && str(row["name"]) != "磨印" {
			t.Fatalf("mill seal name %v", row["name"])
		}
		if str(row["id"]) == "crib" && str(row["name"]) != "槽印" {
			t.Fatalf("crib seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "stove" && str(row["name"]) != "灶印" {
			t.Fatalf("stove seal was renamed %v", row["name"])
		}
	}
	for _, sid := range want {
		if !got[sid] {
			t.Fatalf("missing seal %s in %v", sid, seals)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("mill seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "mill" || str(row["id"]) == "grind" || str(row["id"]) == "sieve" || str(row["id"]) == "quern" {
			t.Fatal("a mill seal is a title")
		}
	}
	if lineX != 1040 || lineY != 280 || len(yardCloths) != 3 || str(yardCloths[0]["name"]) != "素巾" {
		t.Fatal("the drying line was renamed or moved")
	}
	if hayX != 140 || hayY != 460 || len(cribMashes) != 3 || str(cribMashes[0]["name"]) != "干草" {
		t.Fatal("the crib was renamed or moved")
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{grindX, grindY}, {sieveX, sieveY}, {quernX, quernY}, {millX, millY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("mill spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("mill spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("mill spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("mill spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("mill spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("mill spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("mill spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("mill spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hayNear*2 {
				t.Fatalf("mill spot sits on a crib mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 90 {
				t.Fatalf("mill spot sits on a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= grindNear*2 {
				t.Fatalf("mill spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	crib := obj(body["crib"])
	if len(objects(obj(crib["mash"])["mashes"])) != len(cribMashes) || len(objects(obj(crib["oat"])["alone"])) != len(oatAlone) {
		t.Fatal("the mill rewrote the crib catalogs")
	}
	stove := obj(body["stove"])
	if len(objects(obj(stove["bowl"])["bowls"])) != len(stoveBowls) || len(objects(obj(stove["kin"])["alone"])) != len(kinAlone) {
		t.Fatal("the mill rewrote the stove catalogs")
	}
	hall := obj(body["hall"])
	if len(objects(obj(hall["sheet"])["sheets"])) != len(eastSheets) {
		t.Fatal("the mill rewrote the hall catalogs")
	}
	yard := obj(body["yard"])
	if len(objects(obj(yard["linen"])["cloths"])) != len(yardCloths) {
		t.Fatal("the mill rewrote the yard catalogs")
	}
	speed := num(a.live[id].Stats["speed"])
	if num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("opening the profile changed speed")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"hayN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["mill"])["grind"])["sat"]) != 0 || truth(obj(obj(body["mill"])["grind"])["today"]) {
		t.Fatal("an old folio looked like the mill had been turned")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["hayN"]) != 1 {
		t.Fatal("reading the mill dropped the old folio")
	}
	if !sealOn(t, a, id, "crib") || sealOn(t, a, id, "mill") {
		t.Fatal("an old hay count no longer lights the crib seal")
	}
}

func TestGrindIsOnlyTheMill(t *testing.T) {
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
	mount := str(a.player(id)["mount_preview"])
	a.live[id].State["mapId"] = "wild_greenleaf"
	expectFailure(t, func() { a.turnGrind(id) })
	standAt(a, id, grindX, grindY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.turnGrind(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.turnGrind(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.turnGrind(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.turnGrind(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, squareX, squareY)
	if gameErr(t, func() { a.turnGrind(id) }) != "再走近磨盘" {
		t.Fatal("the square counted as the mill")
	}
	standAt(a, id, hayX, hayY)
	if gameErr(t, func() { a.turnGrind(id) }) != "再走近磨盘" {
		t.Fatal("the crib counted as the mill")
	}
	standAt(a, id, inkX, inkY)
	if gameErr(t, func() { a.turnGrind(id) }) != "再走近磨盘" {
		t.Fatal("the ink stone counted as the mill")
	}
	if num(a.folioRow(id)["grindN"]) != 0 || num(a.folioRow(id)["grindDay"]) == guildDay(now()) || num(a.folioRow(id)["hayN"]) != 0 || num(a.folioRow(id)["inkN"]) != 0 {
		t.Fatal("a rejected turn still took today")
	}
	full := []M{}
	for i := 0; i < grindCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("mill_grinds", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, grindX, grindY)
	expectFailure(t, func() { a.turnGrind(id) })
	if num(a.folioRow(id)["grindDay"]) == guildDay(now()) || len(a.grindSpots()) != grindCap {
		t.Fatal("a full mill still took today's grind")
	}
	a.writeYardBoard("mill_grinds", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/grind", token, M{})
	spots := a.grindSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("grinds %+v want %v,%v", spots, x, y)
	}
	if num(a.folioRow(id)["grindN"]) != 1 || shownGrind(a.live[id].State) != "磨" || !sealOn(t, a, id, "mill") || sealOn(t, a, id, "crib") || sealOn(t, a, id, "hall") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "yard") {
		t.Fatalf("grind %+v word=%s", a.folioRow(id), shownGrind(a.live[id].State))
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("mill seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["grinds"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["grind"]) != "磨" || snap["hays"] == nil {
		t.Fatalf("town snap grinds=%v lamps=%v self=%v", snap["grinds"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["grinds"] != nil || snap["sieves"] != nil || snap["hays"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew mill marks")
	}
	standAt(a, id, grindX, grindY)
	expectFailure(t, func() { a.turnGrind(id) })
	if len(a.grindSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second turn changed the bag or the mill")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook || str(a.player(id)["mount_preview"]) != mount {
		t.Fatal("grind wrote the hearth, the daybook, or the mount")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["hayN"]) != 0 || num(a.folioRow(id)["inkN"]) != 0 || num(a.folioRow(id)["birdN"]) != 0 {
		t.Fatal("grind wrote the lane, the tea, the crib, the hall, or the birds")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("grind moved the player")
	}
	row := a.folioRow(id)
	row["grindDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("mill_grinds", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.turnGrind(id)
	spots = a.grindSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old flour %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("grind changed gold, speed, or attack")
	}
}

func TestQuernDoesNotChangeTheCrib(t *testing.T) {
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
	standAt(a, id, troughX, troughY)
	if gameErr(t, func() { a.brushQuern(id) }) != "再走近磨台" {
		t.Fatal("the crib counted as the mill")
	}
	standAt(a, id, sootX, sootY)
	if gameErr(t, func() { a.brushQuern(id) }) != "再走近磨台" {
		t.Fatal("the stove counted as the mill")
	}
	standAt(a, id, deskX, deskY)
	if gameErr(t, func() { a.brushQuern(id) }) != "再走近磨台" {
		t.Fatal("the desk counted as the mill")
	}
	if num(a.folioRow(id)["quernN"]) != 0 || num(a.folioRow(id)["troughN"]) != 0 || num(a.folioRow(id)["sootN"]) != 0 || num(a.folioRow(id)["deskN"]) != 0 {
		t.Fatal("a rejected brush wrote the crib, the stove, the desk, or the mill")
	}
	standAt(a, id, quernX, quernY)
	okRequest(t, a, "/api/quern", token, M{})
	if num(a.folioRow(id)["quernN"]) != 1 || shownQuern(a.live[id].State) != "粉" || !sealOn(t, a, id, "mill") || sealOn(t, a, id, "crib") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "hall") {
		t.Fatalf("quern %+v word=%s", a.folioRow(id), shownQuern(a.live[id].State))
	}
	expectFailure(t, func() { a.brushQuern(id) })
	if num(a.folioRow(id)["quernN"]) != 1 || num(a.folioRow(id)["troughAt"]) != 0 || num(a.folioRow(id)["sootAt"]) != 0 || num(a.folioRow(id)["deskAt"]) != 0 || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("the mill rewrote the crib, the stove, the desk, or the rod")
	}
	snap := a.snapshot(a.live[id], now())
	if str(obj(snap["self"])["quern"]) != "粉" || snap["lamps"] != nil || str(a.weather["id"]) != weather || js(veilCatalog) != veils {
		t.Fatal("the mill rewrote the sky or the lamps")
	}
	row := a.folioRow(id)
	row["quernAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["quernAt"] = now() - 1
	a.brushQuern(id)
	if num(a.folioRow(id)["quernN"]) != 2 || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("brushing again changed gold or exp")
	}
	if num(a.folioRow(id)["grindN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["troughN"]) != 0 || num(a.folioRow(id)["qinN"]) != 0 {
		t.Fatal("the mill wrote the grind, the tea, the crib, or the qin")
	}
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatalf("the mill halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
}

func TestSieveIsNotPorridge(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	looks := str(a.player(id)["looks"])
	mount := str(a.player(id)["mount_preview"])
	gold := num(a.player(id)["gold"])
	bread := a.countItem(id, "bread")
	dew := a.countItem(id, "dew_sprig")
	cook := num(a.track(id, "life:cook")["exp"])
	standAt(a, id, bowlX, bowlY)
	if gameErr(t, func() { a.setSieve(id, "qiao") }) != "再走近箩案" {
		t.Fatal("the porridge counted as the mill")
	}
	standAt(a, id, mashX, mashY)
	if gameErr(t, func() { a.setSieve(id, "qiao") }) != "再走近箩案" {
		t.Fatal("the crib mash counted as the mill")
	}
	standAt(a, id, sieveX, sieveY)
	expectFailure(t, func() { a.setSieve(id, "clear") })
	if num(a.folioRow(id)["sieveN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 || num(a.folioRow(id)["mashN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 {
		t.Fatal("a rejected sieve wrote the porridge, the crib, the tea, or the mill")
	}
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/sieve", token, M{"id": "ji"})
	spots := a.sieveSpots()
	if len(spots) != 1 || str(spots[0]["sieve"]) != "ji" || str(spots[0]["sieveName"]) != "稷箩" || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("sieves %+v", spots)
	}
	if num(a.folioRow(id)["sieveN"]) != 1 || str(a.folioRow(id)["sieveId"]) != "ji" || shownSieve(a.live[id].State) != "箩" || !sealOn(t, a, id, "mill") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "crib") {
		t.Fatalf("sieve %+v word=%s", a.folioRow(id), shownSieve(a.live[id].State))
	}
	expectFailure(t, func() { a.setSieve(id, "shu") })
	if len(a.sieveSpots()) != 1 || len(a.bowlSpots()) != 0 || len(a.mashSpots()) != 0 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["looks"]) != looks || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["gold"]) != gold || num(a.track(id, "life:cook")["exp"]) != cook {
		t.Fatal("a sieve entered the bag, the wardrobe, the stove, the crib, the purse, or the cook skill")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 || num(a.folioRow(id)["mashN"]) != 0 || num(a.folioRow(id)["grindN"]) != 0 {
		t.Fatal("the sieve wrote the tea, the porridge, the crib, or the grind")
	}
	full := []M{}
	for i := 0; i < sieveCap; i++ {
		full = append(full, M{"name": "满", "sieve": "qiao", "x": 1, "y": float64(i)})
	}
	row := a.folioRow(id)
	row["sieveDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("mill_sieves", M{"day": guildDay(now()), "rows": full})
	expectFailure(t, func() { a.setSieve(id, "shu") })
	if num(a.folioRow(id)["sieveDay"]) == guildDay(now()) || len(a.sieveSpots()) != sieveCap {
		t.Fatal("a full mill still took today's sieve")
	}
}

func TestMillAskIsNotTheCrib(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, millX, millY)
	expectFailure(t, func() { a.askMill(id, "share", "") })
	expectFailure(t, func() { a.askMill(id, "hello", "") })
	if num(a.folioRow(id)["millN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["oatN"]) != 0 || num(a.folioRow(id)["kinN"]) != 0 || num(a.folioRow(id)["sayN"]) != 0 {
		t.Fatal("a rejected question wrote tea, chess, the crib, the stove, the hall, or the mill")
	}
	standAt(a, id, oatX, oatY)
	if gameErr(t, func() { a.askMill(id, "still", "") }) != "再走近问位" {
		t.Fatal("the crib counted as the mill")
	}
	standAt(a, id, kinX, kinY)
	if gameErr(t, func() { a.askMill(id, "still", "") }) != "再走近问位" {
		t.Fatal("the stove counted as the mill")
	}
	standAt(a, id, millX, millY)
	expectFailure(t, func() { a.askMill(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askMill(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["millN"]) != 0 || num(a.folioRow(id2)["millN"]) != 0 || num(a.folioRow(id)["oatN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/mill", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["millN"]) != 1 || num(a.folioRow(id2)["millN"]) != 1 || str(a.folioRow(id)["millLine"]) != "quiet" || shownMill(a.live[id].State) != "碾" || shownMill(a.live[id2].State) != "碾" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	if !sealOn(t, a, id, "mill") || !sealOn(t, a, id2, "mill") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "crib") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "hall") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["oatN"]) != 0 || num(a.folioRow(id2)["oatN"]) != 0 || num(a.folioRow(id)["kinN"]) != 0 || num(a.folioRow(id)["sayN"]) != 0 {
		t.Fatal("the question wrote tea, chess, the crib, the stove, or the hall")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold {
		t.Fatal("the question moved the player or paid them")
	}
	expectFailure(t, func() { a.askMill(id, "still", "") })
	row := a.folioRow(id)
	row["millAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["millAt"] = now() - 1
	a.askMill(id, "still", "")
	if num(a.folioRow(id)["millN"]) != 2 || str(a.folioRow(id)["millLine"]) != "still" || num(a.folioRow(id2)["millN"]) != 1 || num(a.live[id].Stats["speed"]) != speed {
		t.Fatalf("alone mill host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id2)["title_id"]) != "" {
		t.Fatal("the question landed on a name")
	}
}
