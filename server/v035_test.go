// V0.3.5：添料、换料、拂槽、问槽。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾和南灶没有改。晾巾仍是 V0.3.0 那一条。灶印仍是 V0.3.4 那一枚。

package main

import (
	"math"
	"testing"
)

func TestCribLeavesTheOldRules(t *testing.T) {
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
	crib := obj(body["crib"])
	if len(objects(obj(crib["mash"])["mashes"])) != len(cribMashes) {
		t.Fatalf("mash catalog %+v", crib["mash"])
	}
	if len(objects(obj(crib["oat"])["alone"])) != len(oatAlone) || len(objects(obj(crib["oat"])["with"])) != len(oatTogether) {
		t.Fatalf("oat lines %+v", crib["oat"])
	}
	if num(obj(crib["hay"])["cap"]) != hayCap || num(obj(crib["mash"])["cap"]) != mashCap {
		t.Fatalf("caps %+v", crib)
	}
	if a.def("items", "crib_hay") != nil || a.def("items", "crib_mash") != nil || a.def("items", "crib_trough") != nil {
		t.Fatal("the crib added an item")
	}
	seals := objects(body["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	want := []string{"dew", "visit", "shore", "path", "wave", "idle", "tea", "lane", "yard", "niche", "bed", "hall", "stove", "crib"}
	got := map[string]bool{}
	for _, row := range seals {
		got[str(row["id"])] = true
		if str(row["id"]) == "crib" && truth(row["open"]) {
			t.Fatal("fresh crib seal was open")
		}
		if str(row["id"]) == "crib" && str(row["name"]) != "槽印" {
			t.Fatalf("crib seal name %v", row["name"])
		}
		if str(row["id"]) == "stove" && str(row["name"]) != "灶印" {
			t.Fatalf("stove seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "hall" && str(row["name"]) != "塾印" {
			t.Fatalf("hall seal was renamed %v", row["name"])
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
		t.Fatal("crib seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "crib" || str(row["id"]) == "hay" || str(row["id"]) == "oat" || str(row["id"]) == "mash" {
			t.Fatal("a crib seal is a title")
		}
	}
	if lineX != 1040 || lineY != 280 || len(yardCloths) != 3 || str(yardCloths[0]["name"]) != "素巾" {
		t.Fatal("the drying line was renamed or moved")
	}
	if woodX != 400 || woodY != 660 || len(stoveBowls) != 3 || str(stoveBowls[0]["name"]) != "清粥" {
		t.Fatal("the stove was renamed or moved")
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("crib spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("crib spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("crib spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("crib spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("crib spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("crib spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("crib spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("crib spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 90 {
				t.Fatalf("crib spot sits on a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= hayNear*2 {
				t.Fatalf("crib spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	stove := obj(body["stove"])
	if len(objects(obj(stove["bowl"])["bowls"])) != len(stoveBowls) || len(objects(obj(stove["kin"])["alone"])) != len(kinAlone) {
		t.Fatal("the crib rewrote the stove catalogs")
	}
	hall := obj(body["hall"])
	if len(objects(obj(hall["sheet"])["sheets"])) != len(eastSheets) || len(objects(obj(hall["say"])["alone"])) != len(sayAlone) {
		t.Fatal("the crib rewrote the hall catalogs")
	}
	yard := obj(body["yard"])
	if len(objects(obj(yard["linen"])["cloths"])) != len(yardCloths) || len(objects(obj(yard["slip"])["lines"])) != len(yardSlips) {
		t.Fatal("the crib rewrote the yard catalogs")
	}
	bed := obj(body["bed"])
	if len(objects(obj(bed["twig"])["twigs"])) != len(bedTwigs) || len(objects(obj(bed["plot"])["alone"])) != len(plotAlone) {
		t.Fatal("the crib rewrote the bed catalogs")
	}
	lane := obj(body["lane"])
	if len(objects(obj(lane["qin"])["tunes"])) != len(qinTunes) {
		t.Fatal("the crib rewrote the qin catalog")
	}
	speed := num(a.live[id].Stats["speed"])
	if num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("opening the profile changed speed")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"woodN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["crib"])["hay"])["sat"]) != 0 || truth(obj(obj(body["crib"])["hay"])["today"]) {
		t.Fatal("an old folio looked like hay had been stacked")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["woodN"]) != 1 {
		t.Fatal("reading the crib dropped the old folio")
	}
	if !sealOn(t, a, id, "stove") || sealOn(t, a, id, "crib") {
		t.Fatal("an old wood count no longer lights the stove seal")
	}
}

func TestHayIsOnlyTheCrib(t *testing.T) {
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
	expectFailure(t, func() { a.stackHay(id) })
	standAt(a, id, hayX, hayY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.stackHay(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.stackHay(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.stackHay(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.stackHay(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, squareX, squareY)
	if gameErr(t, func() { a.stackHay(id) }) != "再走近料架" {
		t.Fatal("the square counted as the crib")
	}
	standAt(a, id, woodX, woodY)
	if gameErr(t, func() { a.stackHay(id) }) != "再走近料架" {
		t.Fatal("the woodpile counted as the crib")
	}
	standAt(a, id, soilX, soilY)
	if gameErr(t, func() { a.stackHay(id) }) != "再走近料架" {
		t.Fatal("the furrow counted as the crib")
	}
	if num(a.folioRow(id)["hayN"]) != 0 || num(a.folioRow(id)["hayDay"]) == guildDay(now()) || num(a.folioRow(id)["woodN"]) != 0 || num(a.folioRow(id)["soilN"]) != 0 {
		t.Fatal("a rejected stack still took today")
	}
	full := []M{}
	for i := 0; i < hayCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("crib_hays", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, hayX, hayY)
	expectFailure(t, func() { a.stackHay(id) })
	if num(a.folioRow(id)["hayDay"]) == guildDay(now()) || len(a.haySpots()) != hayCap {
		t.Fatal("a full crib still took today's hay")
	}
	a.writeYardBoard("crib_hays", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/hay", token, M{})
	spots := a.haySpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("hays %+v want %v,%v", spots, x, y)
	}
	if num(a.folioRow(id)["hayN"]) != 1 || shownHay(a.live[id].State) != "料" || !sealOn(t, a, id, "crib") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "bed") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "lane") {
		t.Fatalf("hay %+v word=%s", a.folioRow(id), shownHay(a.live[id].State))
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("crib seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["hays"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["hay"]) != "料" || snap["woods"] == nil {
		t.Fatalf("town snap hays=%v lamps=%v self=%v", snap["hays"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["hays"] != nil || snap["mashes"] != nil || snap["woods"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew crib marks")
	}
	standAt(a, id, hayX, hayY)
	expectFailure(t, func() { a.stackHay(id) })
	if len(a.haySpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second stack changed the bag or the crib")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook || str(a.player(id)["mount_preview"]) != mount {
		t.Fatal("hay wrote the hearth, the daybook, or the mount")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["woodN"]) != 0 || num(a.folioRow(id)["soilN"]) != 0 || num(a.folioRow(id)["birdN"]) != 0 {
		t.Fatal("hay wrote the lane, the tea, the stove, the bed, or the birds")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("hay moved the player")
	}
	row := a.folioRow(id)
	row["hayDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("crib_hays", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.stackHay(id)
	spots = a.haySpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old hay %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("hay changed gold, speed, or attack")
	}
}

func TestTroughDoesNotChangeTheStove(t *testing.T) {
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
	standAt(a, id, sootX, sootY)
	if gameErr(t, func() { a.brushTrough(id) }) != "再走近槽台" {
		t.Fatal("the stove counted as the crib")
	}
	standAt(a, id, stepX, stepY)
	if gameErr(t, func() { a.brushTrough(id) }) != "再走近槽台" {
		t.Fatal("the steps counted as the crib")
	}
	standAt(a, id, leafX, leafY)
	if gameErr(t, func() { a.brushTrough(id) }) != "再走近槽台" {
		t.Fatal("the leaves counted as the crib")
	}
	if num(a.folioRow(id)["troughN"]) != 0 || num(a.folioRow(id)["sootN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["leafN"]) != 0 {
		t.Fatal("a rejected brush wrote the stove, the steps, the leaves, or the crib")
	}
	standAt(a, id, troughX, troughY)
	okRequest(t, a, "/api/trough", token, M{})
	if num(a.folioRow(id)["troughN"]) != 1 || shownTrough(a.live[id].State) != "槽" || !sealOn(t, a, id, "crib") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "bed") {
		t.Fatalf("trough %+v word=%s", a.folioRow(id), shownTrough(a.live[id].State))
	}
	expectFailure(t, func() { a.brushTrough(id) })
	if num(a.folioRow(id)["troughN"]) != 1 || num(a.folioRow(id)["sootAt"]) != 0 || num(a.folioRow(id)["sweepAt"]) != 0 || num(a.folioRow(id)["leafAt"]) != 0 || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("the crib rewrote the stove, the steps, the leaves, or the rod")
	}
	snap := a.snapshot(a.live[id], now())
	if str(obj(snap["self"])["trough"]) != "槽" || snap["lamps"] != nil || str(a.weather["id"]) != weather || js(veilCatalog) != veils {
		t.Fatal("the crib rewrote the sky or the lamps")
	}
	row := a.folioRow(id)
	row["troughAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["troughAt"] = now() - 1
	a.brushTrough(id)
	if num(a.folioRow(id)["troughN"]) != 2 || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("brushing again changed gold or exp")
	}
	if num(a.folioRow(id)["hayN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["sootN"]) != 0 || num(a.folioRow(id)["qinN"]) != 0 {
		t.Fatal("the crib wrote the hay, the tea, the stove, or the qin")
	}
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatalf("the crib halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
}

func TestMashIsNotPorridge(t *testing.T) {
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
	if gameErr(t, func() { a.setMash(id, "dry") }) != "再走近料案" {
		t.Fatal("the porridge counted as the crib")
	}
	standAt(a, id, wellX, wellY)
	if gameErr(t, func() { a.setMash(id, "dry") }) != "再走近料案" {
		t.Fatal("the well counted as the crib")
	}
	standAt(a, id, mashX, mashY)
	expectFailure(t, func() { a.setMash(id, "clear") })
	if num(a.folioRow(id)["mashN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["twigN"]) != 0 {
		t.Fatal("a rejected mash wrote the porridge, the tea, the twigs, or the crib")
	}
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/mash", token, M{"id": "bean"})
	spots := a.mashSpots()
	if len(spots) != 1 || str(spots[0]["mash"]) != "bean" || str(spots[0]["mashName"]) != "豆秸" || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("mashes %+v", spots)
	}
	if num(a.folioRow(id)["mashN"]) != 1 || str(a.folioRow(id)["mashId"]) != "bean" || shownMash(a.live[id].State) != "草" || !sealOn(t, a, id, "crib") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "tea") {
		t.Fatalf("mash %+v word=%s", a.folioRow(id), shownMash(a.live[id].State))
	}
	expectFailure(t, func() { a.setMash(id, "bran") })
	if len(a.mashSpots()) != 1 || len(a.bowlSpots()) != 0 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["looks"]) != looks || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["gold"]) != gold || num(a.track(id, "life:cook")["exp"]) != cook {
		t.Fatal("a mash entered the bag, the wardrobe, the stove, the purse, or the cook skill")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 || num(a.folioRow(id)["twigN"]) != 0 || num(a.folioRow(id)["hayN"]) != 0 {
		t.Fatal("the mash wrote the tea, the porridge, the twigs, or the hay")
	}
	full := []M{}
	for i := 0; i < mashCap; i++ {
		full = append(full, M{"name": "满", "mash": "dry", "x": 1, "y": float64(i)})
	}
	row := a.folioRow(id)
	row["mashDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("crib_mashes", M{"day": guildDay(now()), "rows": full})
	expectFailure(t, func() { a.setMash(id, "bran") })
	if num(a.folioRow(id)["mashDay"]) == guildDay(now()) || len(a.mashSpots()) != mashCap {
		t.Fatal("a full crib still took today's mash")
	}
}

func TestOatIsNotKin(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, oatX, oatY)
	expectFailure(t, func() { a.askCrib(id, "share", "") })
	expectFailure(t, func() { a.askCrib(id, "hello", "") })
	if num(a.folioRow(id)["oatN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["kinN"]) != 0 || num(a.folioRow(id)["plotN"]) != 0 || num(a.folioRow(id)["greetN"]) != 0 {
		t.Fatal("a rejected oat wrote tea, chess, the stove, the bed, the niche, or the crib")
	}
	standAt(a, id, kinX, kinY)
	if gameErr(t, func() { a.askCrib(id, "still", "") }) != "再走近问位" {
		t.Fatal("the stove counted as the crib")
	}
	standAt(a, id, plotX, plotY)
	if gameErr(t, func() { a.askCrib(id, "still", "") }) != "再走近问位" {
		t.Fatal("the bed counted as the crib")
	}
	standAt(a, id, oatX, oatY)
	expectFailure(t, func() { a.askCrib(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askCrib(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["oatN"]) != 0 || num(a.folioRow(id2)["oatN"]) != 0 || num(a.folioRow(id)["kinN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/oat", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["oatN"]) != 1 || num(a.folioRow(id2)["oatN"]) != 1 || str(a.folioRow(id)["oatLine"]) != "quiet" || shownOat(a.live[id].State) != "秣" || shownOat(a.live[id2].State) != "秣" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	if !sealOn(t, a, id, "crib") || !sealOn(t, a, id2, "crib") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "stove") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "bed") || sealOn(t, a, id, "niche") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["kinN"]) != 0 || num(a.folioRow(id2)["kinN"]) != 0 || num(a.folioRow(id)["plotN"]) != 0 || num(a.folioRow(id)["greetN"]) != 0 {
		t.Fatal("the question wrote tea, chess, the stove, the bed, or the niche")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold {
		t.Fatal("the question moved the player or paid them")
	}
	expectFailure(t, func() { a.askCrib(id, "still", "") })
	row := a.folioRow(id)
	row["oatAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["oatAt"] = now() - 1
	a.askCrib(id, "still", "")
	if num(a.folioRow(id)["oatN"]) != 2 || str(a.folioRow(id)["oatLine"]) != "still" || num(a.folioRow(id2)["oatN"]) != 1 || num(a.live[id].Stats["speed"]) != speed {
		t.Fatalf("alone oat host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id2)["title_id"]) != "" {
		t.Fatal("the question landed on a name")
	}
}
