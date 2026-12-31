// V0.5.2：编结、换结、拂结、问结。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场、星台、酒肆、扇庄、花铺、伞铺、糕饼铺和糖画摊没有改。
// 茶席仍是原来那一张。温粥仍在南灶。糖印仍是糖画摊那一枚。河灯和抛竿仍不在这里。
// 结印只挂在原来的功绩板上，不进称谓。

package main

import (
	"math"
	"testing"
)

func TestKnotLeavesTheOldRules(t *testing.T) {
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
	knot := obj(body["knot"])
	if len(objects(obj(knot["cord"])["cords"])) != len(knotCords) || str(knotCords[0]["name"]) != "盘长" || str(knotCords[1]["name"]) != "如意" || str(knotCords[2]["name"]) != "双钱" {
		t.Fatalf("cord catalog %+v", knot["cord"])
	}
	if len(objects(obj(knot["ask"])["alone"])) != len(knotAlone) || len(objects(obj(knot["ask"])["with"])) != len(knotTogether) {
		t.Fatalf("knot lines %+v", knot["ask"])
	}
	if num(obj(knot["braid"])["cap"]) != braidCap || num(obj(knot["cord"])["cap"]) != cordCap {
		t.Fatalf("caps %+v", knot)
	}
	if a.def("items", "knot_braid") != nil || a.def("items", "knot_cord") != nil || a.def("items", "knot_fray") != nil {
		t.Fatal("the knot stall added an item")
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
		if str(row["id"]) == "knot" && (truth(row["open"]) || str(row["name"]) != "结印" || str(row["band"]) != "镇上") {
			t.Fatalf("fresh knot seal %+v", row)
		}
		if str(row["id"]) == "sugar" && str(row["name"]) != "糖印" {
			t.Fatalf("sugar seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "pastry" && str(row["name"]) != "糕印" {
			t.Fatalf("pastry seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "kiln" && str(row["name"]) != "窑印" {
			t.Fatalf("kiln seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "yard" && str(row["name"]) != "院印" {
			t.Fatalf("yard seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "tea" && str(row["name"]) != "茶印" {
			t.Fatalf("tea seal was renamed %v", row["name"])
		}
	}
	knotSeal := seals[30]
	for _, pair := range [][2]string{{"braid", "编结"}, {"cord", "换结"}, {"fray", "拂结"}, {"ask", "问结"}} {
		if markName(t, knotSeal, pair[0]) != pair[1] || markOn(t, knotSeal, pair[0]) || truth(knotSeal["open"]) {
			t.Fatalf("knot mark %s %+v", pair[0], knotSeal)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("the knot seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "knot" || str(row["id"]) == "braid" || str(row["name"]) == "结印" || str(row["name"]) == "编结" {
			t.Fatal("a knot seal is a title")
		}
	}
	if lineX != 1040 || lineY != 280 || len(yardCloths) != 3 || str(yardCloths[0]["name"]) != "素巾" {
		t.Fatal("the drying line was renamed or moved")
	}
	if porchX != 150 || porchY != 210 {
		t.Fatal("the eave moved")
	}
	if paintX != 1092 || paintY != 20 || len(sugarCandies) != 3 || str(sugarCandies[0]["name"]) != "龙糖" {
		t.Fatal("the sugar stall was renamed or moved")
	}
	if steamX != 678 || steamY != 242 || len(pastryCakes) != 3 || str(pastryCakes[0]["name"]) != "糖糕" {
		t.Fatal("the pastry shop was renamed or moved")
	}
	if blankX != 24 || blankY != 776 || len(kilnGlazes) != 3 || str(kilnGlazes[0]["name"]) != "青釉" {
		t.Fatal("the kiln shed was renamed or moved")
	}
	if stepX != 300 || stepY != 680 {
		t.Fatal("the courtyard steps moved")
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{braidX, braidY}, {cordX, cordY}, {frayX, frayY}, {knotX, knotY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("knot spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("knot spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("knot spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("knot spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("knot spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("knot spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("knot spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("knot spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hayNear*2 {
				t.Fatalf("knot spot sits on a crib mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{grindX, grindY}, {sieveX, sieveY}, {quernX, quernY}, {millX, millY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= grindNear*2 {
				t.Fatalf("knot spot sits on a mill mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{needleX, needleY}, {motifX, motifY}, {frameX, frameY}, {loomX, loomY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= needleNear*2 {
				t.Fatalf("knot spot sits on a loom mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{blankX, blankY}, {glazeX, glazeY}, {wheelX, wheelY}, {kilnX, kilnY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= blankNear*2 {
				t.Fatalf("knot spot sits on a kiln mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{brewX, brewY}, {pairX, pairY}, {anvilX, anvilY}, {giltX, giltY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= brewNear*2 {
				t.Fatalf("knot spot sits on a ridge mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{seatX, seatY}, {drillX, drillY}, {errandX, errandY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= seatNear*2 {
				t.Fatalf("knot spot sits on a school mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{liftX, liftY}, {faceX, faceY}, {reelX, reelY}, {kiteX, kiteY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= liftNear*2 {
				t.Fatalf("knot spot sits on a kite mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{gazeX, gazeY}, {chartX, chartY}, {wipeX, wipeY}, {starX, starY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= gazeNear*2 {
				t.Fatalf("knot spot sits on a star mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{warmX, warmY}, {mugX, mugY}, {slabX, slabY}, {wineX, wineY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= warmNear*2 {
				t.Fatalf("knot spot sits on a wine mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{spreadX, spreadY}, {vaneX, vaneY}, {swishX, swishY}, {fanX, fanY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= spreadNear*2 {
				t.Fatalf("knot spot sits on a fan mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{arrangeX, arrangeY}, {bloomX, bloomY}, {vaseX, vaseY}, {floraX, floraY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= arrangeNear*2 {
				t.Fatalf("knot spot sits on a flora mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hoistX, hoistY}, {canopyX, canopyY}, {whiskX, whiskY}, {parasolX, parasolY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hoistNear*2 {
				t.Fatalf("knot spot sits on a parasol mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{steamX, steamY}, {cakeX, cakeY}, {trayX, trayY}, {pastryX, pastryY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= steamNear*2 {
				t.Fatalf("knot spot sits on a pastry mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{paintX, paintY}, {candyX, candyY}, {plankX, plankY}, {sugarX, sugarY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= paintNear*2 {
				t.Fatalf("knot spot sits on a sugar mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 220 {
				t.Fatalf("knot spot sits in a gate hint: %v,%v -> %v", spot[0], spot[1], portal)
			}
			if math.Abs(spot[0]-num(portal["x"])) <= 140 && math.Abs(spot[1]-num(portal["y"])) <= 140 && spot[1] >= num(portal["y"])-8 {
				t.Fatalf("knot spot would cross a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= braidNear*2 {
				t.Fatalf("knot spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	sugar := obj(body["sugar"])
	if len(objects(obj(sugar["candy"])["candies"])) != len(sugarCandies) || len(objects(obj(sugar["ask"])["alone"])) != len(sugarAlone) {
		t.Fatal("the knot stall rewrote the sugar catalogs")
	}
	pastry := obj(body["pastry"])
	if len(objects(obj(pastry["cake"])["cakes"])) != len(pastryCakes) || len(objects(obj(pastry["ask"])["alone"])) != len(pastryAlone) {
		t.Fatal("the knot stall rewrote the pastry catalogs")
	}
	kiln := obj(body["kiln"])
	if len(objects(obj(kiln["glaze"])["glazes"])) != len(kilnGlazes) || len(objects(obj(kiln["ask"])["alone"])) != len(kilnAlone) {
		t.Fatal("the knot stall rewrote the kiln catalogs")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"seatN":1,"lampN":1,"liftN":1,"gazeN":1,"warmN":1,"spreadN":1,"twigN":1,"arrangeN":1,"hoistN":1,"steamN":1,"paintN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if truth(obj(obj(body["knot"])["braid"])["today"]) || num(obj(obj(body["knot"])["braid"])["sat"]) != 0 || num(obj(obj(body["knot"])["cord"])["sat"]) != 0 || num(obj(obj(body["knot"])["fray"])["sat"]) != 0 || num(obj(obj(body["knot"])["ask"])["sat"]) != 0 {
		t.Fatal("an old folio looked like the knot stall had been used")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["seatN"]) != 1 || num(a.folioRow(id)["lampN"]) != 1 || num(a.folioRow(id)["liftN"]) != 1 || num(a.folioRow(id)["gazeN"]) != 1 || num(a.folioRow(id)["warmN"]) != 1 || num(a.folioRow(id)["spreadN"]) != 1 || num(a.folioRow(id)["twigN"]) != 1 || num(a.folioRow(id)["arrangeN"]) != 1 || num(a.folioRow(id)["hoistN"]) != 1 || num(a.folioRow(id)["steamN"]) != 1 || num(a.folioRow(id)["paintN"]) != 1 {
		t.Fatal("reading the knot stall dropped the old folio")
	}
	if !sealOn(t, a, id, "school") || !sealOn(t, a, id, "yard") || !sealOn(t, a, id, "lamp") || !sealOn(t, a, id, "kite") || !sealOn(t, a, id, "star") || !sealOn(t, a, id, "wine") || !sealOn(t, a, id, "fan") || !sealOn(t, a, id, "flora") || !sealOn(t, a, id, "parasol") || !sealOn(t, a, id, "pastry") || !sealOn(t, a, id, "sugar") || !sealOn(t, a, id, "tea") || !sealOn(t, a, id, "bed") || sealOn(t, a, id, "knot") {
		t.Fatal("an old paint count no longer lights the sugar seal")
	}
}

func TestBraidIsOnlyTheKnotStall(t *testing.T) {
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
	expectFailure(t, func() { a.braidKnot(id) })
	standAt(a, id, braidX, braidY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.braidKnot(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.braidKnot(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.braidKnot(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.braidKnot(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.braidKnot(id) }) != "再走近结架" {
		t.Fatal("the eave counted as the knot stall")
	}
	standAt(a, id, blankX, blankY)
	if gameErr(t, func() { a.braidKnot(id) }) != "再走近结架" {
		t.Fatal("the kiln shed counted as the knot stall")
	}
	standAt(a, id, stepX, stepY)
	if gameErr(t, func() { a.braidKnot(id) }) != "再走近结架" {
		t.Fatal("the courtyard steps counted as the knot stall")
	}
	standAt(a, id, paintX, paintY)
	if gameErr(t, func() { a.braidKnot(id) }) != "再走近结架" {
		t.Fatal("the sugar stall counted as the knot stall")
	}
	standAt(a, id, steamX, steamY)
	if gameErr(t, func() { a.braidKnot(id) }) != "再走近结架" {
		t.Fatal("the pastry shop counted as the knot stall")
	}
	if num(a.folioRow(id)["braidN"]) != 0 || num(a.folioRow(id)["braidDay"]) == guildDay(now()) || num(a.folioRow(id)["blankN"]) != 0 || num(a.folioRow(id)["paintN"]) != 0 || num(a.folioRow(id)["steamN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 {
		t.Fatal("a rejected braid still took today")
	}
	full := []M{}
	for i := 0; i < braidCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("knot_braids", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, braidX, braidY)
	if gameErr(t, func() { a.braidKnot(id) }) != "架上的结已经够多了" {
		t.Fatal("a full stall did not refuse with the capacity reason")
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["knot"])["braid"])["count"]) != braidCap || truth(obj(obj(body["knot"])["braid"])["today"]) {
		t.Fatal("a full stall hid the capacity from the panel")
	}
	if num(a.folioRow(id)["braidDay"]) == guildDay(now()) || len(a.braidSpots()) != braidCap {
		t.Fatal("a full stall still took today's braid")
	}
	a.writeYardBoard("knot_braids", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/braid", token, M{})
	spots := a.braidSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("braids %+v want %v,%v", spots, x, y)
	}
	row := sealOf(t, a, id, "knot")
	if num(a.folioRow(id)["braidN"]) != 1 || shownBraid(a.live[id].State) != "编" || !truth(row["open"]) || num(row["got"]) != 1 || !markOn(t, row, "braid") || markOn(t, row, "cord") || markOn(t, row, "fray") || markOn(t, row, "ask") {
		t.Fatalf("braid %+v seal %+v word=%s", a.folioRow(id), row, shownBraid(a.live[id].State))
	}
	if sealOn(t, a, id, "sugar") || sealOn(t, a, id, "pastry") || sealOn(t, a, id, "kiln") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "lane") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "tea") {
		t.Fatal("braiding a knot lit another seal")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("knot seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["braids"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["braid"]) != "编" || snap["paints"] == nil {
		t.Fatalf("town snap braids=%v lamps=%v self=%v", snap["braids"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["braids"] != nil || snap["cords"] != nil || snap["paints"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew knot marks")
	}
	standAt(a, id, braidX, braidY)
	expectFailure(t, func() { a.braidKnot(id) })
	if len(a.braidSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second braid changed the bag or the stall")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("braid wrote the hearth, the daybook, the mount, or the rod")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["paintN"]) != 0 || num(a.folioRow(id)["steamN"]) != 0 || num(a.folioRow(id)["blankN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 {
		t.Fatal("braid wrote the lane, the tea, the sugar, the pastry, the kiln, or the steps")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("braid moved the player")
	}
	saved := a.folioRow(id)
	saved["braidDay"] = guildDay(now()) - 1
	a.writeFolio(id, saved)
	a.writeYardBoard("knot_braids", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.braidKnot(id)
	spots = a.braidSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old braids %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("braid changed gold, speed, or attack")
	}
}

func TestFrayDoesNotSweep(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	castAt := num(a.player(id)["cast_at"])
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.wipeFray(id) }) != "再走近结台" {
		t.Fatal("the eave counted as the knot stand")
	}
	standAt(a, id, frayX, frayY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/fray", token, M{})
	if num(a.folioRow(id)["frayN"]) != 1 || shownFray(a.live[id].State) != "拂" || !sealOn(t, a, id, "knot") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "sugar") || sealOn(t, a, id, "kiln") || sealOn(t, a, id, "pastry") || sealOn(t, a, id, "stove") {
		t.Fatal("wiping the knot lit the wrong seal")
	}
	if num(a.player(id)["cast_at"]) != castAt || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["plankN"]) != 0 || num(a.folioRow(id)["wheelN"]) != 0 || num(a.folioRow(id)["sootN"]) != 0 {
		t.Fatal("wiping the knot wrote the rod, the lamp, the steps, the plank, the wheel, or the stove")
	}
	expectFailure(t, func() { a.wipeFray(id) })
	if num(a.folioRow(id)["frayN"]) != 1 {
		t.Fatal("a second wipe ignored the rest")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("wiping the knot moved the player, paid them, or changed their pace")
	}
	row := a.folioRow(id)
	if num(row["frayAt"])-now() > frayWait || num(row["frayAt"])-now() < frayWait-2000 {
		t.Fatalf("fray wait %v", num(row["frayAt"])-now())
	}
}

func TestCordIsNotCandy(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	mount := str(a.player(id)["mount_preview"])
	standAt(a, id, cordX, cordY)
	expectFailure(t, func() { a.setCord(id, "plain") })
	expectFailure(t, func() { a.setCord(id, "dragon") })
	expectFailure(t, func() { a.setCord(id, "sugar") })
	expectFailure(t, func() { a.setCord(id, "qing") })
	if num(a.folioRow(id)["cordN"]) != 0 || num(a.folioRow(id)["candyN"]) != 0 || num(a.folioRow(id)["cakeN"]) != 0 || num(a.folioRow(id)["glazeN"]) != 0 {
		t.Fatal("a rejected cord wrote the candy, the cake, or the glaze")
	}
	standAt(a, id, candyX, candyY)
	if gameErr(t, func() { a.setCord(id, "panchang") }) != "再走近结案" {
		t.Fatal("the sugar stall counted as the knot cord")
	}
	full := []M{}
	for i := 0; i < cordCap; i++ {
		full = append(full, M{"name": "灰", "cord": "panchang", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("knot_cords", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, cordX, cordY)
	if gameErr(t, func() { a.setCord(id, "ruyi") }) != "案上的结已经够多了" {
		t.Fatal("a full cord board did not refuse")
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["knot"])["cord"])["count"]) != cordCap || truth(obj(obj(body["knot"])["cord"])["today"]) {
		t.Fatal("a full cord board hid the capacity from the panel")
	}
	a.writeYardBoard("knot_cords", M{"day": guildDay(now()) - 1, "rows": full})
	standAt(a, id, cordX, cordY)
	okRequest(t, a, "/api/cord", token, M{"id": "ruyi"})
	spots := a.cordSpots()
	if len(spots) != 1 || str(spots[0]["cordName"]) != "如意" || str(spots[0]["color"]) != "#e2b15a" {
		t.Fatalf("cords %+v", spots)
	}
	if num(a.folioRow(id)["cordN"]) != 1 || str(a.folioRow(id)["cordId"]) != "ruyi" || shownCord(a.live[id].State) != "结" || !sealOn(t, a, id, "knot") || sealOn(t, a, id, "sugar") || sealOn(t, a, id, "pastry") || sealOn(t, a, id, "kiln") {
		t.Fatal("changing the cord lit the wrong seal")
	}
	expectFailure(t, func() { a.setCord(id, "coin") })
	if str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["gold"]) != gold {
		t.Fatal("the cord rewrote the wardrobe or paid the player")
	}
	if num(a.folioRow(id)["candyN"]) != 0 || num(a.folioRow(id)["cakeN"]) != 0 || num(a.folioRow(id)["glazeN"]) != 0 || len(a.listMail(id)) != 0 {
		t.Fatal("the cord wrote a candy, a cake, a glaze, or a letter")
	}
}

func TestKnotAskIsNotTheTeaSeat(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, knotX, knotY)
	expectFailure(t, func() { a.askKnot(id, "share", "") })
	expectFailure(t, func() { a.askKnot(id, "hello", "") })
	if num(a.folioRow(id)["knotN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["sugarN"]) != 0 || num(a.folioRow(id)["pastryN"]) != 0 || num(a.folioRow(id)["kilnN"]) != 0 {
		t.Fatal("a rejected question wrote tea, the sugar, the pastry, the kiln, or the knot")
	}
	standAt(a, id, sugarX, sugarY)
	if gameErr(t, func() { a.askKnot(id, "still", "") }) != "再走近问位" {
		t.Fatal("the sugar stall counted as the knot stall")
	}
	standAt(a, id, pastryX, pastryY)
	if gameErr(t, func() { a.askKnot(id, "still", "") }) != "再走近问位" {
		t.Fatal("the pastry shop counted as the knot stall")
	}
	standAt(a, id, kilnX, kilnY)
	if gameErr(t, func() { a.askKnot(id, "still", "") }) != "再走近问位" {
		t.Fatal("the kiln shed counted as the knot stall")
	}
	standAt(a, id, knotX, knotY)
	expectFailure(t, func() { a.askKnot(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askKnot(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["knotN"]) != 0 || num(a.folioRow(id2)["knotN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/knot", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["knotN"]) != 1 || num(a.folioRow(id2)["knotN"]) != 1 || str(a.folioRow(id)["knotLine"]) != "quiet" || shownKnot(a.live[id].State) != "问" || shownKnot(a.live[id2].State) != "问" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	host := sealOf(t, a, id, "knot")
	if !truth(host["open"]) || !markOn(t, host, "ask") || markOn(t, host, "braid") || !sealOn(t, a, id2, "knot") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "sugar") || sealOn(t, a, id, "pastry") || sealOn(t, a, id, "kiln") || sealOn(t, a, id, "lamp") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["sugarN"]) != 0 || num(a.folioRow(id)["pastryN"]) != 0 || num(a.folioRow(id)["kilnN"]) != 0 {
		t.Fatal("the question wrote tea, the sugar, the pastry, or the kiln")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("the question moved someone, paid them, or changed their pace")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.plateOf(a.live[id2])) != "" {
		t.Fatal("knot ask landed on a name")
	}
}
