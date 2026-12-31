// V0.5.2：蒸糕、换糕、拂屉、问糕。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场、星台、酒肆、扇庄、花铺和伞铺没有改。
// 茶席仍是原来那一张。温粥仍在南灶。伞印仍是伞铺那一枚。河灯和抛竿仍不在这里。
// 糕印只挂在原来的功绩板上，不进称谓。

package main

import (
	"math"
	"testing"
)

func TestPastryLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.5.2" || str(cfg["version"]) != "0.5.2" || len(objects(cfg["veils"])) != len(veilCatalog) || len(objects(cfg["blends"])) != 2 || len(objects(cfg["emotes"])) != len(emoteCatalog) {
		t.Fatalf("version health=%v config=%v veils=%v blends=%v emotes=%v", health["version"], cfg["version"], cfg["veils"], len(objects(cfg["blends"])), cfg["emotes"])
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	pastry := obj(body["pastry"])
	if len(objects(obj(pastry["cake"])["cakes"])) != len(pastryCakes) || str(pastryCakes[0]["name"]) != "糖糕" || str(pastryCakes[1]["name"]) != "枣糕" || str(pastryCakes[2]["name"]) != "桂糕" {
		t.Fatalf("cake catalog %+v", pastry["cake"])
	}
	if len(objects(obj(pastry["ask"])["alone"])) != len(pastryAlone) || len(objects(obj(pastry["ask"])["with"])) != len(pastryTogether) {
		t.Fatalf("pastry lines %+v", pastry["ask"])
	}
	if num(obj(pastry["steam"])["cap"]) != steamCap || num(obj(pastry["cake"])["cap"]) != cakeCap {
		t.Fatalf("caps %+v", pastry)
	}
	if a.def("items", "pastry_steam") != nil || a.def("items", "pastry_cake") != nil || a.def("items", "pastry_tray") != nil {
		t.Fatal("the pastry shop added an item")
	}
	seals := objects(body["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	want := []string{"dew", "visit", "shore", "path", "wave", "idle", "tea", "lane", "yard", "niche", "bed", "hall", "stove", "crib", "mill", "loom", "kiln", "brew", "pair", "anvil", "gilt", "school", "kite", "star", "wine", "fan", "flora", "parasol", "pastry", "sugar", "knot", "lamp", "pin", "look", "friend"}
	for i, row := range seals {
		if str(row["id"]) != want[i] {
			t.Fatalf("seal order %d %+v", i, row)
		}
		if str(row["id"]) == "pastry" && (truth(row["open"]) || str(row["name"]) != "糕印" || str(row["band"]) != "镇上") {
			t.Fatalf("fresh pastry seal %+v", row)
		}
		if str(row["id"]) == "parasol" && str(row["name"]) != "伞印" {
			t.Fatalf("parasol seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "flora" && str(row["name"]) != "花印" {
			t.Fatalf("flora seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "fan" && str(row["name"]) != "扇印" {
			t.Fatalf("fan seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "wine" && str(row["name"]) != "酒印" {
			t.Fatalf("wine seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "kite" && str(row["name"]) != "鸢印" {
			t.Fatalf("kite seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "tea" && str(row["name"]) != "茶印" {
			t.Fatalf("tea seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "bed" && str(row["name"]) != "圃印" {
			t.Fatalf("bed seal was renamed %v", row["name"])
		}
	}
	pastrySeal := seals[28]
	for _, pair := range [][2]string{{"steam", "蒸糕"}, {"cake", "换糕"}, {"tray", "拂屉"}, {"ask", "问糕"}} {
		if markName(t, pastrySeal, pair[0]) != pair[1] || markOn(t, pastrySeal, pair[0]) || truth(pastrySeal["open"]) {
			t.Fatalf("pastry mark %s %+v", pair[0], pastrySeal)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("the pastry seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "pastry" || str(row["id"]) == "steam" || str(row["name"]) == "糕印" || str(row["name"]) == "蒸糕" {
			t.Fatal("a pastry seal is a title")
		}
	}
	for _, row := range objects(cfg["emotes"]) {
		if str(row["id"]) == "bow" && str(row["name"]) != "作揖" {
			t.Fatalf("the bow emote was renamed %v", row["name"])
		}
	}
	if lineX != 1040 || lineY != 280 || len(yardCloths) != 3 || str(yardCloths[0]["name"]) != "素巾" {
		t.Fatal("the drying line was renamed or moved")
	}
	if porchX != 150 || porchY != 210 {
		t.Fatal("the eave moved")
	}
	if seatX != 868 || seatY != 24 || len(schoolDrills) != 3 || str(schoolDrills[0]["name"]) != "敛息" || str(schoolDrills[2]["name"]) != "记星" {
		t.Fatal("the school seat was renamed or moved")
	}
	if liftX != 272 || liftY != 24 || len(kiteFaces) != 3 || str(kiteFaces[0]["name"]) != "燕鸢" {
		t.Fatal("the kite field was renamed or moved")
	}
	if gazeX != 1172 || gazeY != 40 || len(starCharts) != 3 || str(starCharts[0]["name"]) != "疏星" {
		t.Fatal("the star terrace was renamed or moved")
	}
	if warmX != 24 || warmY != 40 || len(wineMugs) != 3 || str(wineMugs[0]["name"]) != "陶杯" {
		t.Fatal("the wine shop was renamed or moved")
	}
	if spreadX != 916 || spreadY != 80 || len(fanVanes) != 3 || str(fanVanes[0]["name"]) != "竹扇" {
		t.Fatal("the fan shop was renamed or moved")
	}
	if twigX != 450 || twigY != 250 || len(bedTwigs) != 3 || str(bedTwigs[0]["name"]) != "芦枝" {
		t.Fatal("the west bed was renamed or moved")
	}
	if arrangeX != 276 || arrangeY != 56 || len(floraBlooms) != 3 || str(floraBlooms[0]["name"]) != "兰" {
		t.Fatal("the flower shop was renamed or moved")
	}
	if hoistX != 128 || hoistY != 24 || len(parasolCanopies) != 3 || str(parasolCanopies[0]["name"]) != "油伞" {
		t.Fatal("the parasol shop was renamed or moved")
	}
	if bowlX != 620 || bowlY != 640 || len(stoveBowls) != 3 || str(stoveBowls[0]["name"]) != "清粥" {
		t.Fatal("the south stove was renamed or moved")
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{steamX, steamY}, {cakeX, cakeY}, {trayX, trayY}, {pastryX, pastryY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("pastry spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("pastry spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("pastry spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("pastry spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("pastry spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("pastry spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("pastry spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("pastry spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hayNear*2 {
				t.Fatalf("pastry spot sits on a crib mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{grindX, grindY}, {sieveX, sieveY}, {quernX, quernY}, {millX, millY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= grindNear*2 {
				t.Fatalf("pastry spot sits on a mill mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{needleX, needleY}, {motifX, motifY}, {frameX, frameY}, {loomX, loomY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= needleNear*2 {
				t.Fatalf("pastry spot sits on a loom mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{blankX, blankY}, {glazeX, glazeY}, {wheelX, wheelY}, {kilnX, kilnY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= blankNear*2 {
				t.Fatalf("pastry spot sits on a kiln mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{brewX, brewY}, {pairX, pairY}, {anvilX, anvilY}, {giltX, giltY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= brewNear*2 {
				t.Fatalf("pastry spot sits on a ridge mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{seatX, seatY}, {drillX, drillY}, {errandX, errandY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= seatNear*2 {
				t.Fatalf("pastry spot sits on a school mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{liftX, liftY}, {faceX, faceY}, {reelX, reelY}, {kiteX, kiteY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= liftNear*2 {
				t.Fatalf("pastry spot sits on a kite mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{gazeX, gazeY}, {chartX, chartY}, {wipeX, wipeY}, {starX, starY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= gazeNear*2 {
				t.Fatalf("pastry spot sits on a star mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{warmX, warmY}, {mugX, mugY}, {slabX, slabY}, {wineX, wineY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= warmNear*2 {
				t.Fatalf("pastry spot sits on a wine mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{spreadX, spreadY}, {vaneX, vaneY}, {swishX, swishY}, {fanX, fanY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= spreadNear*2 {
				t.Fatalf("pastry spot sits on a fan mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{arrangeX, arrangeY}, {bloomX, bloomY}, {vaseX, vaseY}, {floraX, floraY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= arrangeNear*2 {
				t.Fatalf("pastry spot sits on a flora mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hoistX, hoistY}, {canopyX, canopyY}, {whiskX, whiskY}, {parasolX, parasolY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hoistNear*2 {
				t.Fatalf("pastry spot sits on a parasol mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 220 {
				t.Fatalf("pastry spot sits in a gate hint: %v,%v -> %v", spot[0], spot[1], portal)
			}
			if math.Abs(spot[0]-num(portal["x"])) <= 140 && math.Abs(spot[1]-num(portal["y"])) <= 140 && spot[1] >= num(portal["y"])-8 {
				t.Fatalf("pastry spot would cross a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= steamNear*2 {
				t.Fatalf("pastry spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	fan := obj(body["fan"])
	if len(objects(obj(fan["vane"])["vanes"])) != len(fanVanes) || len(objects(obj(fan["ask"])["alone"])) != len(fanAlone) {
		t.Fatal("the pastry shop rewrote the fan catalogs")
	}
	wine := obj(body["wine"])
	if len(objects(obj(wine["mug"])["mugs"])) != len(wineMugs) || len(objects(obj(wine["ask"])["alone"])) != len(wineAlone) {
		t.Fatal("the pastry shop rewrote the wine catalogs")
	}
	kite := obj(body["kite"])
	if len(objects(obj(kite["face"])["faces"])) != len(kiteFaces) || len(objects(obj(kite["ask"])["alone"])) != len(kiteAlone) {
		t.Fatal("the pastry shop rewrote the kite catalogs")
	}
	bed := obj(body["bed"])
	if len(objects(obj(bed["twig"])["twigs"])) != len(bedTwigs) {
		t.Fatal("the pastry shop rewrote the bed catalogs")
	}
	flora := obj(body["flora"])
	if len(objects(obj(flora["bloom"])["blooms"])) != len(floraBlooms) || len(objects(obj(flora["ask"])["alone"])) != len(floraAlone) {
		t.Fatal("the pastry shop rewrote the flower catalogs")
	}
	parasol := obj(body["parasol"])
	if len(objects(obj(parasol["canopy"])["canopies"])) != len(parasolCanopies) || len(objects(obj(parasol["ask"])["alone"])) != len(parasolAlone) {
		t.Fatal("the pastry shop rewrote the parasol catalogs")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"seatN":1,"lampN":1,"liftN":1,"gazeN":1,"warmN":1,"spreadN":1,"twigN":1,"arrangeN":1,"hoistN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if truth(obj(obj(body["pastry"])["steam"])["today"]) || num(obj(obj(body["pastry"])["steam"])["sat"]) != 0 || num(obj(obj(body["pastry"])["cake"])["sat"]) != 0 || num(obj(obj(body["pastry"])["tray"])["sat"]) != 0 || num(obj(obj(body["pastry"])["ask"])["sat"]) != 0 {
		t.Fatal("an old folio looked like the pastry shop had been used")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["seatN"]) != 1 || num(a.folioRow(id)["lampN"]) != 1 || num(a.folioRow(id)["liftN"]) != 1 || num(a.folioRow(id)["gazeN"]) != 1 || num(a.folioRow(id)["warmN"]) != 1 || num(a.folioRow(id)["spreadN"]) != 1 || num(a.folioRow(id)["twigN"]) != 1 || num(a.folioRow(id)["arrangeN"]) != 1 || num(a.folioRow(id)["hoistN"]) != 1 {
		t.Fatal("reading the pastry shop dropped the old folio")
	}
	if !sealOn(t, a, id, "school") || !sealOn(t, a, id, "yard") || !sealOn(t, a, id, "lamp") || !sealOn(t, a, id, "kite") || !sealOn(t, a, id, "star") || !sealOn(t, a, id, "wine") || !sealOn(t, a, id, "fan") || !sealOn(t, a, id, "flora") || !sealOn(t, a, id, "parasol") || !sealOn(t, a, id, "tea") || !sealOn(t, a, id, "bed") || sealOn(t, a, id, "pastry") {
		t.Fatal("an old hoist count no longer lights the parasol seal")
	}
}

func TestSteamIsOnlyThePastryShop(t *testing.T) {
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
	castAt := num(a.player(id)["cast_at"])
	a.live[id].State["mapId"] = "wild_greenleaf"
	expectFailure(t, func() { a.steamPastry(id) })
	standAt(a, id, steamX, steamY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.steamPastry(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.steamPastry(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.steamPastry(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.steamPastry(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.steamPastry(id) }) != "再走近糕笼" {
		t.Fatal("the eave counted as the pastry shop")
	}
	standAt(a, id, liftX, liftY)
	if gameErr(t, func() { a.steamPastry(id) }) != "再走近糕笼" {
		t.Fatal("the kite field counted as the pastry shop")
	}
	standAt(a, id, warmX, warmY)
	if gameErr(t, func() { a.steamPastry(id) }) != "再走近糕笼" {
		t.Fatal("the wine shop counted as the pastry shop")
	}
	standAt(a, id, bowlX, bowlY)
	if gameErr(t, func() { a.steamPastry(id) }) != "再走近糕笼" {
		t.Fatal("the south stove counted as the pastry shop")
	}
	standAt(a, id, scentX, scentY)
	if gameErr(t, func() { a.steamPastry(id) }) != "再走近糕笼" {
		t.Fatal("the niche counted as the pastry shop")
	}
	standAt(a, id, brewX, brewY)
	if gameErr(t, func() { a.steamPastry(id) }) != "再走近糕笼" {
		t.Fatal("the north pad counted as the pastry shop")
	}
	standAt(a, id, hoistX, hoistY)
	if gameErr(t, func() { a.steamPastry(id) }) != "再走近糕笼" {
		t.Fatal("the parasol shop counted as the pastry shop")
	}
	if num(a.folioRow(id)["steamN"]) != 0 || num(a.folioRow(id)["steamDay"]) == guildDay(now()) || num(a.folioRow(id)["eaveN"]) != 0 || num(a.folioRow(id)["liftN"]) != 0 || num(a.folioRow(id)["warmN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 || num(a.folioRow(id)["scentN"]) != 0 || num(a.folioRow(id)["brewN"]) != 0 || num(a.folioRow(id)["hoistN"]) != 0 {
		t.Fatal("a rejected steam still took today")
	}
	full := []M{}
	for i := 0; i < steamCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("pastry_steams", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, steamX, steamY)
	if gameErr(t, func() { a.steamPastry(id) }) != "笼上的糕已经够多了" {
		t.Fatal("a full shop did not refuse with the capacity reason")
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["pastry"])["steam"])["count"]) != steamCap || truth(obj(obj(body["pastry"])["steam"])["today"]) {
		t.Fatal("a full shop hid the capacity from the panel")
	}
	if num(a.folioRow(id)["steamDay"]) == guildDay(now()) || len(a.steamSpots()) != steamCap {
		t.Fatal("a full shop still took today's steam")
	}
	a.writeYardBoard("pastry_steams", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/steam", token, M{})
	spots := a.steamSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("steams %+v want %v,%v", spots, x, y)
	}
	row := sealOf(t, a, id, "pastry")
	if num(a.folioRow(id)["steamN"]) != 1 || shownSteam(a.live[id].State) != "蒸" || !truth(row["open"]) || num(row["got"]) != 1 || !markOn(t, row, "steam") || markOn(t, row, "cake") || markOn(t, row, "tray") || markOn(t, row, "ask") {
		t.Fatalf("steam %+v seal %+v word=%s", a.folioRow(id), row, shownSteam(a.live[id].State))
	}
	if sealOn(t, a, id, "school") || sealOn(t, a, id, "kite") || sealOn(t, a, id, "star") || sealOn(t, a, id, "wine") || sealOn(t, a, id, "fan") || sealOn(t, a, id, "flora") || sealOn(t, a, id, "parasol") || sealOn(t, a, id, "lane") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "niche") || sealOn(t, a, id, "brew") {
		t.Fatal("steaming a cake lit another seal")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("pastry seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["steams"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["steam"]) != "蒸" || snap["hoists"] == nil {
		t.Fatalf("town snap steams=%v lamps=%v self=%v", snap["steams"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["steams"] != nil || snap["cakes"] != nil || snap["hoists"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew pastry marks")
	}
	standAt(a, id, steamX, steamY)
	expectFailure(t, func() { a.steamPastry(id) })
	if len(a.steamSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second steam changed the bag or the shop")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("steam wrote the hearth, the daybook, the mount, or the rod")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["liftN"]) != 0 || num(a.folioRow(id)["warmN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 || num(a.folioRow(id)["hoistN"]) != 0 {
		t.Fatal("steam wrote the lane, the tea, the school, the lamp, the kite, the wine, the porridge, or the parasol")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("steam moved the player")
	}
	saved := a.folioRow(id)
	saved["steamDay"] = guildDay(now()) - 1
	a.writeFolio(id, saved)
	a.writeYardBoard("pastry_steams", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.steamPastry(id)
	spots = a.steamSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old steams %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("steam changed gold, speed, or attack")
	}
}

func TestTrayDoesNotSweep(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	castAt := num(a.player(id)["cast_at"])
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.wipeTray(id) }) != "再走近屉台" {
		t.Fatal("the eave counted as the pastry stand")
	}
	standAt(a, id, trayX, trayY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/tray", token, M{})
	if num(a.folioRow(id)["trayN"]) != 1 || shownTray(a.live[id].State) != "屉" || !sealOn(t, a, id, "pastry") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "kite") || sealOn(t, a, id, "wine") || sealOn(t, a, id, "fan") || sealOn(t, a, id, "flora") || sealOn(t, a, id, "parasol") || sealOn(t, a, id, "stove") {
		t.Fatal("wiping the tray lit the wrong seal")
	}
	if num(a.player(id)["cast_at"]) != castAt || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["sootN"]) != 0 || num(a.folioRow(id)["whiskN"]) != 0 || num(a.folioRow(id)["vaseN"]) != 0 || num(a.folioRow(id)["leafN"]) != 0 {
		t.Fatal("wiping the tray wrote the rod, the lamp, the steps, the stove, the parasol, the vase, or the leaves")
	}
	expectFailure(t, func() { a.wipeTray(id) })
	if num(a.folioRow(id)["trayN"]) != 1 {
		t.Fatal("a second wipe ignored the rest")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("wiping the tray moved the player, paid them, or changed their pace")
	}
	row := a.folioRow(id)
	if num(row["trayAt"])-now() > trayWait || num(row["trayAt"])-now() < trayWait-2000 {
		t.Fatalf("tray wait %v", num(row["trayAt"])-now())
	}
}

func TestCakeIsNotPorridge(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	mount := str(a.player(id)["mount_preview"])
	standAt(a, id, cakeX, cakeY)
	expectFailure(t, func() { a.setCake(id, "plain") })
	expectFailure(t, func() { a.setCake(id, "clear") })
	expectFailure(t, func() { a.setCake(id, "oil") })
	expectFailure(t, func() { a.setCake(id, "millet") })
	if num(a.folioRow(id)["cakeN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 || num(a.folioRow(id)["canopyN"]) != 0 || num(a.folioRow(id)["bloomN"]) != 0 {
		t.Fatal("a rejected cake wrote the cloth, the lamp, the porridge, the parasol, or the flower")
	}
	standAt(a, id, bowlX, bowlY)
	if gameErr(t, func() { a.setCake(id, "sugar") }) != "再走近糕案" {
		t.Fatal("the south stove counted as the pastry cake")
	}
	full := []M{}
	for i := 0; i < cakeCap; i++ {
		full = append(full, M{"name": "灰", "cake": "sugar", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("pastry_cakes", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, cakeX, cakeY)
	if gameErr(t, func() { a.setCake(id, "jujube") }) != "案上的糕已经够多了" {
		t.Fatal("a full cake board did not refuse")
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["pastry"])["cake"])["count"]) != cakeCap || truth(obj(obj(body["pastry"])["cake"])["today"]) {
		t.Fatal("a full cake board hid the capacity from the panel")
	}
	a.writeYardBoard("pastry_cakes", M{"day": guildDay(now()) - 1, "rows": full})
	standAt(a, id, cakeX, cakeY)
	okRequest(t, a, "/api/cake", token, M{"id": "jujube"})
	spots := a.cakeSpots()
	if len(spots) != 1 || str(spots[0]["cakeName"]) != "枣糕" || str(spots[0]["color"]) != "#c47a5a" {
		t.Fatalf("cakes %+v", spots)
	}
	if num(a.folioRow(id)["cakeN"]) != 1 || str(a.folioRow(id)["cakeId"]) != "jujube" || shownCake(a.live[id].State) != "糕" || !sealOn(t, a, id, "pastry") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "parasol") || sealOn(t, a, id, "flora") {
		t.Fatal("changing the cake lit the wrong seal")
	}
	expectFailure(t, func() { a.setCake(id, "osman") })
	if str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["gold"]) != gold {
		t.Fatal("the cake rewrote the wardrobe or paid the player")
	}
	if num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 || num(a.folioRow(id)["canopyN"]) != 0 || num(a.folioRow(id)["bloomN"]) != 0 || len(a.listMail(id)) != 0 {
		t.Fatal("the cake wrote a cloth, a lamp, a porridge, a parasol, a flower, or a letter")
	}
}

func TestPastryAskIsNotTheTeaSeat(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, pastryX, pastryY)
	expectFailure(t, func() { a.askPastry(id, "share", "") })
	expectFailure(t, func() { a.askPastry(id, "hello", "") })
	if num(a.folioRow(id)["pastryN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["fanN"]) != 0 || num(a.folioRow(id)["wineN"]) != 0 || num(a.folioRow(id)["floraN"]) != 0 || num(a.folioRow(id)["parasolN"]) != 0 {
		t.Fatal("a rejected question wrote tea, chess, the school, the fan, the wine, the flower, the parasol, or the pastry")
	}
	standAt(a, id, seatX, seatY)
	if gameErr(t, func() { a.askPastry(id, "still", "") }) != "再走近问位" {
		t.Fatal("the school counted as the pastry shop")
	}
	standAt(a, id, fanX, fanY)
	if gameErr(t, func() { a.askPastry(id, "still", "") }) != "再走近问位" {
		t.Fatal("the fan shop counted as the pastry shop")
	}
	standAt(a, id, wineX, wineY)
	if gameErr(t, func() { a.askPastry(id, "still", "") }) != "再走近问位" {
		t.Fatal("the wine shop counted as the pastry shop")
	}
	standAt(a, id, kinX, kinY)
	if gameErr(t, func() { a.askPastry(id, "still", "") }) != "再走近问位" {
		t.Fatal("the south stove counted as the pastry shop")
	}
	standAt(a, id, parasolX, parasolY)
	if gameErr(t, func() { a.askPastry(id, "still", "") }) != "再走近问位" {
		t.Fatal("the parasol shop counted as the pastry shop")
	}
	standAt(a, id, pastryX, pastryY)
	expectFailure(t, func() { a.askPastry(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askPastry(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["pastryN"]) != 0 || num(a.folioRow(id2)["pastryN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/pastry", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["pastryN"]) != 1 || num(a.folioRow(id2)["pastryN"]) != 1 || str(a.folioRow(id)["pastryLine"]) != "quiet" || shownPastry(a.live[id].State) != "问" || shownPastry(a.live[id2].State) != "问" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	host := sealOf(t, a, id, "pastry")
	if !truth(host["open"]) || !markOn(t, host, "ask") || markOn(t, host, "steam") || !sealOn(t, a, id2, "pastry") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "school") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "fan") || sealOn(t, a, id, "wine") || sealOn(t, a, id, "flora") || sealOn(t, a, id, "parasol") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "stove") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id2)["seatN"]) != 0 || num(a.folioRow(id)["fanN"]) != 0 || num(a.folioRow(id)["wineN"]) != 0 || num(a.folioRow(id)["floraN"]) != 0 || num(a.folioRow(id)["parasolN"]) != 0 || num(a.folioRow(id)["kinN"]) != 0 {
		t.Fatal("the question wrote tea, chess, the school, the fan, the wine, the flower, the parasol, or the stove")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("the question moved someone, paid them, or changed their pace")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.plateOf(a.live[id2])) != "" {
		t.Fatal("pastry ask landed on a name")
	}
}
