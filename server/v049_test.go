// V0.5.2：画糖、换糖、拂板、问糖。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场、星台、酒肆、扇庄、花铺、伞铺和糕饼铺没有改。
// 茶席仍是原来那一张。温粥仍在南灶。糕印仍是糕饼铺那一枚。河灯和抛竿仍不在这里。
// 糖印只挂在原来的功绩板上，不进称谓。

package main

import (
	"math"
	"testing"
)

func TestSugarLeavesTheOldRules(t *testing.T) {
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
	sugar := obj(body["sugar"])
	if len(objects(obj(sugar["candy"])["candies"])) != len(sugarCandies) || str(sugarCandies[0]["name"]) != "龙糖" || str(sugarCandies[1]["name"]) != "凤糖" || str(sugarCandies[2]["name"]) != "鱼糖" {
		t.Fatalf("candy catalog %+v", sugar["candy"])
	}
	if len(objects(obj(sugar["ask"])["alone"])) != len(sugarAlone) || len(objects(obj(sugar["ask"])["with"])) != len(sugarTogether) {
		t.Fatalf("sugar lines %+v", sugar["ask"])
	}
	if num(obj(sugar["paint"])["cap"]) != paintCap || num(obj(sugar["candy"])["cap"]) != candyCap {
		t.Fatalf("caps %+v", sugar)
	}
	if a.def("items", "sugar_paint") != nil || a.def("items", "sugar_candy") != nil || a.def("items", "sugar_plank") != nil {
		t.Fatal("the sugar stall added an item")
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
		if str(row["id"]) == "sugar" && (truth(row["open"]) || str(row["name"]) != "糖印" || str(row["band"]) != "镇上") {
			t.Fatalf("fresh sugar seal %+v", row)
		}
		if str(row["id"]) == "pastry" && str(row["name"]) != "糕印" {
			t.Fatalf("pastry seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "parasol" && str(row["name"]) != "伞印" {
			t.Fatalf("parasol seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "flora" && str(row["name"]) != "花印" {
			t.Fatalf("flora seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "wine" && str(row["name"]) != "酒印" {
			t.Fatalf("wine seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "tea" && str(row["name"]) != "茶印" {
			t.Fatalf("tea seal was renamed %v", row["name"])
		}
	}
	sugarSeal := seals[29]
	for _, pair := range [][2]string{{"paint", "画糖"}, {"candy", "换糖"}, {"plank", "拂板"}, {"ask", "问糖"}} {
		if markName(t, sugarSeal, pair[0]) != pair[1] || markOn(t, sugarSeal, pair[0]) || truth(sugarSeal["open"]) {
			t.Fatalf("sugar mark %s %+v", pair[0], sugarSeal)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("the sugar seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "sugar" || str(row["id"]) == "paint" || str(row["name"]) == "糖印" || str(row["name"]) == "画糖" {
			t.Fatal("a sugar seal is a title")
		}
	}
	if lineX != 1040 || lineY != 280 || len(yardCloths) != 3 || str(yardCloths[0]["name"]) != "素巾" {
		t.Fatal("the drying line was renamed or moved")
	}
	if porchX != 150 || porchY != 210 {
		t.Fatal("the eave moved")
	}
	if steamX != 678 || steamY != 242 || len(pastryCakes) != 3 || str(pastryCakes[0]["name"]) != "糖糕" {
		t.Fatal("the pastry shop was renamed or moved")
	}
	if hoistX != 128 || hoistY != 24 || len(parasolCanopies) != 3 || str(parasolCanopies[0]["name"]) != "油伞" {
		t.Fatal("the parasol shop was renamed or moved")
	}
	if warmX != 24 || warmY != 40 || len(wineMugs) != 3 || str(wineMugs[0]["name"]) != "陶杯" {
		t.Fatal("the wine shop was renamed or moved")
	}
	if bowlX != 620 || bowlY != 640 || len(stoveBowls) != 3 || str(stoveBowls[0]["name"]) != "清粥" {
		t.Fatal("the south stove was renamed or moved")
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{paintX, paintY}, {candyX, candyY}, {plankX, plankY}, {sugarX, sugarY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("sugar spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("sugar spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("sugar spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("sugar spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("sugar spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("sugar spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("sugar spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("sugar spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hayNear*2 {
				t.Fatalf("sugar spot sits on a crib mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{grindX, grindY}, {sieveX, sieveY}, {quernX, quernY}, {millX, millY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= grindNear*2 {
				t.Fatalf("sugar spot sits on a mill mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{needleX, needleY}, {motifX, motifY}, {frameX, frameY}, {loomX, loomY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= needleNear*2 {
				t.Fatalf("sugar spot sits on a loom mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{blankX, blankY}, {glazeX, glazeY}, {wheelX, wheelY}, {kilnX, kilnY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= blankNear*2 {
				t.Fatalf("sugar spot sits on a kiln mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{brewX, brewY}, {pairX, pairY}, {anvilX, anvilY}, {giltX, giltY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= brewNear*2 {
				t.Fatalf("sugar spot sits on a ridge mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{seatX, seatY}, {drillX, drillY}, {errandX, errandY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= seatNear*2 {
				t.Fatalf("sugar spot sits on a school mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{liftX, liftY}, {faceX, faceY}, {reelX, reelY}, {kiteX, kiteY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= liftNear*2 {
				t.Fatalf("sugar spot sits on a kite mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{gazeX, gazeY}, {chartX, chartY}, {wipeX, wipeY}, {starX, starY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= gazeNear*2 {
				t.Fatalf("sugar spot sits on a star mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{warmX, warmY}, {mugX, mugY}, {slabX, slabY}, {wineX, wineY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= warmNear*2 {
				t.Fatalf("sugar spot sits on a wine mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{spreadX, spreadY}, {vaneX, vaneY}, {swishX, swishY}, {fanX, fanY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= spreadNear*2 {
				t.Fatalf("sugar spot sits on a fan mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{arrangeX, arrangeY}, {bloomX, bloomY}, {vaseX, vaseY}, {floraX, floraY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= arrangeNear*2 {
				t.Fatalf("sugar spot sits on a flora mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hoistX, hoistY}, {canopyX, canopyY}, {whiskX, whiskY}, {parasolX, parasolY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hoistNear*2 {
				t.Fatalf("sugar spot sits on a parasol mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{steamX, steamY}, {cakeX, cakeY}, {trayX, trayY}, {pastryX, pastryY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= steamNear*2 {
				t.Fatalf("sugar spot sits on a pastry mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 220 {
				t.Fatalf("sugar spot sits in a gate hint: %v,%v -> %v", spot[0], spot[1], portal)
			}
			if math.Abs(spot[0]-num(portal["x"])) <= 140 && math.Abs(spot[1]-num(portal["y"])) <= 140 && spot[1] >= num(portal["y"])-8 {
				t.Fatalf("sugar spot would cross a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= paintNear*2 {
				t.Fatalf("sugar spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	pastry := obj(body["pastry"])
	if len(objects(obj(pastry["cake"])["cakes"])) != len(pastryCakes) || len(objects(obj(pastry["ask"])["alone"])) != len(pastryAlone) {
		t.Fatal("the sugar stall rewrote the pastry catalogs")
	}
	parasol := obj(body["parasol"])
	if len(objects(obj(parasol["canopy"])["canopies"])) != len(parasolCanopies) || len(objects(obj(parasol["ask"])["alone"])) != len(parasolAlone) {
		t.Fatal("the sugar stall rewrote the parasol catalogs")
	}
	wine := obj(body["wine"])
	if len(objects(obj(wine["mug"])["mugs"])) != len(wineMugs) || len(objects(obj(wine["ask"])["alone"])) != len(wineAlone) {
		t.Fatal("the sugar stall rewrote the wine catalogs")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"seatN":1,"lampN":1,"liftN":1,"gazeN":1,"warmN":1,"spreadN":1,"twigN":1,"arrangeN":1,"hoistN":1,"steamN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if truth(obj(obj(body["sugar"])["paint"])["today"]) || num(obj(obj(body["sugar"])["paint"])["sat"]) != 0 || num(obj(obj(body["sugar"])["candy"])["sat"]) != 0 || num(obj(obj(body["sugar"])["plank"])["sat"]) != 0 || num(obj(obj(body["sugar"])["ask"])["sat"]) != 0 {
		t.Fatal("an old folio looked like the sugar stall had been used")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["seatN"]) != 1 || num(a.folioRow(id)["lampN"]) != 1 || num(a.folioRow(id)["liftN"]) != 1 || num(a.folioRow(id)["gazeN"]) != 1 || num(a.folioRow(id)["warmN"]) != 1 || num(a.folioRow(id)["spreadN"]) != 1 || num(a.folioRow(id)["twigN"]) != 1 || num(a.folioRow(id)["arrangeN"]) != 1 || num(a.folioRow(id)["hoistN"]) != 1 || num(a.folioRow(id)["steamN"]) != 1 {
		t.Fatal("reading the sugar stall dropped the old folio")
	}
	if !sealOn(t, a, id, "school") || !sealOn(t, a, id, "yard") || !sealOn(t, a, id, "lamp") || !sealOn(t, a, id, "kite") || !sealOn(t, a, id, "star") || !sealOn(t, a, id, "wine") || !sealOn(t, a, id, "fan") || !sealOn(t, a, id, "flora") || !sealOn(t, a, id, "parasol") || !sealOn(t, a, id, "pastry") || !sealOn(t, a, id, "tea") || !sealOn(t, a, id, "bed") || sealOn(t, a, id, "sugar") {
		t.Fatal("an old steam count no longer lights the pastry seal")
	}
}

func TestPaintIsOnlyTheSugarStall(t *testing.T) {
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
	expectFailure(t, func() { a.paintSugar(id) })
	standAt(a, id, paintX, paintY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.paintSugar(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.paintSugar(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.paintSugar(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.paintSugar(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.paintSugar(id) }) != "再走近糖锅" {
		t.Fatal("the eave counted as the sugar stall")
	}
	standAt(a, id, warmX, warmY)
	if gameErr(t, func() { a.paintSugar(id) }) != "再走近糖锅" {
		t.Fatal("the wine shop counted as the sugar stall")
	}
	standAt(a, id, hoistX, hoistY)
	if gameErr(t, func() { a.paintSugar(id) }) != "再走近糖锅" {
		t.Fatal("the parasol shop counted as the sugar stall")
	}
	standAt(a, id, steamX, steamY)
	if gameErr(t, func() { a.paintSugar(id) }) != "再走近糖锅" {
		t.Fatal("the pastry shop counted as the sugar stall")
	}
	standAt(a, id, bowlX, bowlY)
	if gameErr(t, func() { a.paintSugar(id) }) != "再走近糖锅" {
		t.Fatal("the south stove counted as the sugar stall")
	}
	if num(a.folioRow(id)["paintN"]) != 0 || num(a.folioRow(id)["paintDay"]) == guildDay(now()) || num(a.folioRow(id)["warmN"]) != 0 || num(a.folioRow(id)["hoistN"]) != 0 || num(a.folioRow(id)["steamN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 {
		t.Fatal("a rejected paint still took today")
	}
	full := []M{}
	for i := 0; i < paintCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("sugar_paints", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, paintX, paintY)
	if gameErr(t, func() { a.paintSugar(id) }) != "锅上的糖已经够多了" {
		t.Fatal("a full stall did not refuse with the capacity reason")
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["sugar"])["paint"])["count"]) != paintCap || truth(obj(obj(body["sugar"])["paint"])["today"]) {
		t.Fatal("a full stall hid the capacity from the panel")
	}
	if num(a.folioRow(id)["paintDay"]) == guildDay(now()) || len(a.paintSpots()) != paintCap {
		t.Fatal("a full stall still took today's paint")
	}
	a.writeYardBoard("sugar_paints", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/paint", token, M{})
	spots := a.paintSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("paints %+v want %v,%v", spots, x, y)
	}
	row := sealOf(t, a, id, "sugar")
	if num(a.folioRow(id)["paintN"]) != 1 || shownPaint(a.live[id].State) != "画" || !truth(row["open"]) || num(row["got"]) != 1 || !markOn(t, row, "paint") || markOn(t, row, "candy") || markOn(t, row, "plank") || markOn(t, row, "ask") {
		t.Fatalf("paint %+v seal %+v word=%s", a.folioRow(id), row, shownPaint(a.live[id].State))
	}
	if sealOn(t, a, id, "pastry") || sealOn(t, a, id, "parasol") || sealOn(t, a, id, "wine") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "lane") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "tea") {
		t.Fatal("painting sugar lit another seal")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("sugar seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["paints"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["paint"]) != "画" || snap["steams"] == nil {
		t.Fatalf("town snap paints=%v lamps=%v self=%v", snap["paints"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["paints"] != nil || snap["candies"] != nil || snap["steams"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew sugar marks")
	}
	standAt(a, id, paintX, paintY)
	expectFailure(t, func() { a.paintSugar(id) })
	if len(a.paintSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second paint changed the bag or the stall")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("paint wrote the hearth, the daybook, the mount, or the rod")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["steamN"]) != 0 || num(a.folioRow(id)["hoistN"]) != 0 || num(a.folioRow(id)["warmN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 {
		t.Fatal("paint wrote the lane, the tea, the pastry, the parasol, the wine, or the porridge")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("paint moved the player")
	}
	saved := a.folioRow(id)
	saved["paintDay"] = guildDay(now()) - 1
	a.writeFolio(id, saved)
	a.writeYardBoard("sugar_paints", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.paintSugar(id)
	spots = a.paintSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old paints %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("paint changed gold, speed, or attack")
	}
}

func TestPlankDoesNotSweep(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	castAt := num(a.player(id)["cast_at"])
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.wipePlank(id) }) != "再走近糖板" {
		t.Fatal("the eave counted as the sugar stand")
	}
	standAt(a, id, plankX, plankY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/plank", token, M{})
	if num(a.folioRow(id)["plankN"]) != 1 || shownPlank(a.live[id].State) != "板" || !sealOn(t, a, id, "sugar") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "pastry") || sealOn(t, a, id, "parasol") || sealOn(t, a, id, "wine") || sealOn(t, a, id, "stove") {
		t.Fatal("wiping the plank lit the wrong seal")
	}
	if num(a.player(id)["cast_at"]) != castAt || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["trayN"]) != 0 || num(a.folioRow(id)["whiskN"]) != 0 || num(a.folioRow(id)["sootN"]) != 0 {
		t.Fatal("wiping the plank wrote the rod, the lamp, the steps, the tray, the parasol, or the stove")
	}
	expectFailure(t, func() { a.wipePlank(id) })
	if num(a.folioRow(id)["plankN"]) != 1 {
		t.Fatal("a second wipe ignored the rest")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("wiping the plank moved the player, paid them, or changed their pace")
	}
	row := a.folioRow(id)
	if num(row["plankAt"])-now() > plankWait || num(row["plankAt"])-now() < plankWait-2000 {
		t.Fatalf("plank wait %v", num(row["plankAt"])-now())
	}
}

func TestCandyIsNotCake(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	mount := str(a.player(id)["mount_preview"])
	standAt(a, id, candyX, candyY)
	expectFailure(t, func() { a.setCandy(id, "plain") })
	expectFailure(t, func() { a.setCandy(id, "sugar") })
	expectFailure(t, func() { a.setCandy(id, "oil") })
	expectFailure(t, func() { a.setCandy(id, "clear") })
	if num(a.folioRow(id)["candyN"]) != 0 || num(a.folioRow(id)["cakeN"]) != 0 || num(a.folioRow(id)["canopyN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 {
		t.Fatal("a rejected candy wrote the cake, the parasol, or the porridge")
	}
	standAt(a, id, cakeX, cakeY)
	if gameErr(t, func() { a.setCandy(id, "dragon") }) != "再走近糖案" {
		t.Fatal("the pastry shop counted as the sugar candy")
	}
	full := []M{}
	for i := 0; i < candyCap; i++ {
		full = append(full, M{"name": "灰", "candy": "dragon", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("sugar_candies", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, candyX, candyY)
	if gameErr(t, func() { a.setCandy(id, "phoenix") }) != "案上的糖已经够多了" {
		t.Fatal("a full candy board did not refuse")
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["sugar"])["candy"])["count"]) != candyCap || truth(obj(obj(body["sugar"])["candy"])["today"]) {
		t.Fatal("a full candy board hid the capacity from the panel")
	}
	a.writeYardBoard("sugar_candies", M{"day": guildDay(now()) - 1, "rows": full})
	standAt(a, id, candyX, candyY)
	okRequest(t, a, "/api/candy", token, M{"id": "phoenix"})
	spots := a.candySpots()
	if len(spots) != 1 || str(spots[0]["candyName"]) != "凤糖" || str(spots[0]["color"]) != "#d4786a" {
		t.Fatalf("candies %+v", spots)
	}
	if num(a.folioRow(id)["candyN"]) != 1 || str(a.folioRow(id)["candyId"]) != "phoenix" || shownCandy(a.live[id].State) != "糖" || !sealOn(t, a, id, "sugar") || sealOn(t, a, id, "pastry") || sealOn(t, a, id, "parasol") || sealOn(t, a, id, "stove") {
		t.Fatal("changing the candy lit the wrong seal")
	}
	expectFailure(t, func() { a.setCandy(id, "fish") })
	if str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["gold"]) != gold {
		t.Fatal("the candy rewrote the wardrobe or paid the player")
	}
	if num(a.folioRow(id)["cakeN"]) != 0 || num(a.folioRow(id)["canopyN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 || len(a.listMail(id)) != 0 {
		t.Fatal("the candy wrote a cake, a parasol, a porridge, or a letter")
	}
}

func TestSugarAskIsNotTheTeaSeat(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, sugarX, sugarY)
	expectFailure(t, func() { a.askSugar(id, "share", "") })
	expectFailure(t, func() { a.askSugar(id, "hello", "") })
	if num(a.folioRow(id)["sugarN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["pastryN"]) != 0 || num(a.folioRow(id)["parasolN"]) != 0 || num(a.folioRow(id)["wineN"]) != 0 {
		t.Fatal("a rejected question wrote tea, the pastry, the parasol, the wine, or the sugar")
	}
	standAt(a, id, pastryX, pastryY)
	if gameErr(t, func() { a.askSugar(id, "still", "") }) != "再走近问位" {
		t.Fatal("the pastry shop counted as the sugar stall")
	}
	standAt(a, id, parasolX, parasolY)
	if gameErr(t, func() { a.askSugar(id, "still", "") }) != "再走近问位" {
		t.Fatal("the parasol shop counted as the sugar stall")
	}
	standAt(a, id, wineX, wineY)
	if gameErr(t, func() { a.askSugar(id, "still", "") }) != "再走近问位" {
		t.Fatal("the wine shop counted as the sugar stall")
	}
	standAt(a, id, sugarX, sugarY)
	expectFailure(t, func() { a.askSugar(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askSugar(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["sugarN"]) != 0 || num(a.folioRow(id2)["sugarN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/sugar", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["sugarN"]) != 1 || num(a.folioRow(id2)["sugarN"]) != 1 || str(a.folioRow(id)["sugarLine"]) != "quiet" || shownSugar(a.live[id].State) != "问" || shownSugar(a.live[id2].State) != "问" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	host := sealOf(t, a, id, "sugar")
	if !truth(host["open"]) || !markOn(t, host, "ask") || markOn(t, host, "paint") || !sealOn(t, a, id2, "sugar") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "pastry") || sealOn(t, a, id, "parasol") || sealOn(t, a, id, "wine") || sealOn(t, a, id, "lamp") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["pastryN"]) != 0 || num(a.folioRow(id)["parasolN"]) != 0 || num(a.folioRow(id)["wineN"]) != 0 {
		t.Fatal("the question wrote tea, the pastry, the parasol, or the wine")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("the question moved someone, paid them, or changed their pace")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.plateOf(a.live[id2])) != "" {
		t.Fatal("sugar ask landed on a name")
	}
}
