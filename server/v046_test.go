// V0.5.2：插花、换花、拂瓶、问花。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场、星台、酒肆和扇庄没有改。
// 茶席仍是原来那一张。鸢场仍在北屋北边。扇印仍是扇庄那一枚。河灯和抛竿仍不在这里。
// 花印只挂在原来的功绩板上，不进称谓。

package main

import (
	"math"
	"testing"
)

func TestFloraLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.6.0" || str(cfg["version"]) != "0.6.0" || len(objects(cfg["veils"])) != len(veilCatalog) || len(objects(cfg["blends"])) != 2 || len(objects(cfg["emotes"])) != len(emoteCatalog) {
		t.Fatalf("version health=%v config=%v veils=%v blends=%v emotes=%v", health["version"], cfg["version"], cfg["veils"], len(objects(cfg["blends"])), cfg["emotes"])
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	flora := obj(body["flora"])
	if len(objects(obj(flora["bloom"])["blooms"])) != len(floraBlooms) || str(floraBlooms[0]["name"]) != "兰" || str(floraBlooms[1]["name"]) != "菊" || str(floraBlooms[2]["name"]) != "梅" {
		t.Fatalf("bloom catalog %+v", flora["bloom"])
	}
	if len(objects(obj(flora["ask"])["alone"])) != len(floraAlone) || len(objects(obj(flora["ask"])["with"])) != len(floraTogether) {
		t.Fatalf("flora lines %+v", flora["ask"])
	}
	if num(obj(flora["arrange"])["cap"]) != arrangeCap || num(obj(flora["bloom"])["cap"]) != bloomCap {
		t.Fatalf("caps %+v", flora)
	}
	if a.def("items", "flora_arrange") != nil || a.def("items", "flora_bloom") != nil || a.def("items", "flora_vase") != nil {
		t.Fatal("the flower shop added an item")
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
		if str(row["id"]) == "flora" && (truth(row["open"]) || str(row["name"]) != "花印" || str(row["band"]) != "镇上") {
			t.Fatalf("fresh flora seal %+v", row)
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
	floraSeal := seals[26]
	for _, pair := range [][2]string{{"arrange", "插花"}, {"bloom", "换花"}, {"vase", "拂瓶"}, {"ask", "问花"}} {
		if markName(t, floraSeal, pair[0]) != pair[1] || markOn(t, floraSeal, pair[0]) || truth(floraSeal["open"]) {
			t.Fatalf("flora mark %s %+v", pair[0], floraSeal)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("the flora seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "flora" || str(row["id"]) == "arrange" || str(row["name"]) == "花印" || str(row["name"]) == "插花" {
			t.Fatal("a flora seal is a title")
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
	town := a.def("maps", laneTown)
	spots := [][2]float64{{arrangeX, arrangeY}, {bloomX, bloomY}, {vaseX, vaseY}, {floraX, floraY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("flora spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("flora spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("flora spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("flora spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("flora spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("flora spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("flora spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("flora spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hayNear*2 {
				t.Fatalf("flora spot sits on a crib mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{grindX, grindY}, {sieveX, sieveY}, {quernX, quernY}, {millX, millY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= grindNear*2 {
				t.Fatalf("flora spot sits on a mill mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{needleX, needleY}, {motifX, motifY}, {frameX, frameY}, {loomX, loomY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= needleNear*2 {
				t.Fatalf("flora spot sits on a loom mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{blankX, blankY}, {glazeX, glazeY}, {wheelX, wheelY}, {kilnX, kilnY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= blankNear*2 {
				t.Fatalf("flora spot sits on a kiln mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{brewX, brewY}, {pairX, pairY}, {anvilX, anvilY}, {giltX, giltY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= brewNear*2 {
				t.Fatalf("flora spot sits on a ridge mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{seatX, seatY}, {drillX, drillY}, {errandX, errandY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= seatNear*2 {
				t.Fatalf("flora spot sits on a school mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{liftX, liftY}, {faceX, faceY}, {reelX, reelY}, {kiteX, kiteY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= liftNear*2 {
				t.Fatalf("flora spot sits on a kite mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{gazeX, gazeY}, {chartX, chartY}, {wipeX, wipeY}, {starX, starY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= gazeNear*2 {
				t.Fatalf("flora spot sits on a star mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{warmX, warmY}, {mugX, mugY}, {slabX, slabY}, {wineX, wineY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= warmNear*2 {
				t.Fatalf("flora spot sits on a wine mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{spreadX, spreadY}, {vaneX, vaneY}, {swishX, swishY}, {fanX, fanY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= spreadNear*2 {
				t.Fatalf("flora spot sits on a fan mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 220 {
				t.Fatalf("flora spot sits in a gate hint: %v,%v -> %v", spot[0], spot[1], portal)
			}
			if math.Abs(spot[0]-num(portal["x"])) <= 140 && math.Abs(spot[1]-num(portal["y"])) <= 140 && spot[1] >= num(portal["y"])-8 {
				t.Fatalf("flora spot would cross a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= arrangeNear*2 {
				t.Fatalf("flora spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	fan := obj(body["fan"])
	if len(objects(obj(fan["vane"])["vanes"])) != len(fanVanes) || len(objects(obj(fan["ask"])["alone"])) != len(fanAlone) {
		t.Fatal("the flower shop rewrote the fan catalogs")
	}
	wine := obj(body["wine"])
	if len(objects(obj(wine["mug"])["mugs"])) != len(wineMugs) || len(objects(obj(wine["ask"])["alone"])) != len(wineAlone) {
		t.Fatal("the flower shop rewrote the wine catalogs")
	}
	kite := obj(body["kite"])
	if len(objects(obj(kite["face"])["faces"])) != len(kiteFaces) || len(objects(obj(kite["ask"])["alone"])) != len(kiteAlone) {
		t.Fatal("the flower shop rewrote the kite catalogs")
	}
	bed := obj(body["bed"])
	if len(objects(obj(bed["twig"])["twigs"])) != len(bedTwigs) {
		t.Fatal("the flower shop rewrote the bed catalogs")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"seatN":1,"lampN":1,"liftN":1,"gazeN":1,"warmN":1,"spreadN":1,"twigN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if truth(obj(obj(body["flora"])["arrange"])["today"]) || num(obj(obj(body["flora"])["arrange"])["sat"]) != 0 || num(obj(obj(body["flora"])["bloom"])["sat"]) != 0 || num(obj(obj(body["flora"])["vase"])["sat"]) != 0 || num(obj(obj(body["flora"])["ask"])["sat"]) != 0 {
		t.Fatal("an old folio looked like the flower shop had been used")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["seatN"]) != 1 || num(a.folioRow(id)["lampN"]) != 1 || num(a.folioRow(id)["liftN"]) != 1 || num(a.folioRow(id)["gazeN"]) != 1 || num(a.folioRow(id)["warmN"]) != 1 || num(a.folioRow(id)["spreadN"]) != 1 || num(a.folioRow(id)["twigN"]) != 1 {
		t.Fatal("reading the flower shop dropped the old folio")
	}
	if !sealOn(t, a, id, "school") || !sealOn(t, a, id, "yard") || !sealOn(t, a, id, "lamp") || !sealOn(t, a, id, "kite") || !sealOn(t, a, id, "star") || !sealOn(t, a, id, "wine") || !sealOn(t, a, id, "fan") || !sealOn(t, a, id, "tea") || !sealOn(t, a, id, "bed") || sealOn(t, a, id, "flora") {
		t.Fatal("an old spread count no longer lights the fan seal")
	}
}

func TestArrangeIsOnlyTheFlowerShop(t *testing.T) {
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
	expectFailure(t, func() { a.arrangeFlora(id) })
	standAt(a, id, arrangeX, arrangeY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.arrangeFlora(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.arrangeFlora(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.arrangeFlora(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.arrangeFlora(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.arrangeFlora(id) }) != "再走近花架" {
		t.Fatal("the eave counted as the flower shop")
	}
	standAt(a, id, liftX, liftY)
	if gameErr(t, func() { a.arrangeFlora(id) }) != "再走近花架" {
		t.Fatal("the kite field counted as the flower shop")
	}
	standAt(a, id, warmX, warmY)
	if gameErr(t, func() { a.arrangeFlora(id) }) != "再走近花架" {
		t.Fatal("the wine shop counted as the flower shop")
	}
	standAt(a, id, twigX, twigY)
	if gameErr(t, func() { a.arrangeFlora(id) }) != "再走近花架" {
		t.Fatal("the west bed counted as the flower shop")
	}
	standAt(a, id, spreadX, spreadY)
	if gameErr(t, func() { a.arrangeFlora(id) }) != "再走近花架" {
		t.Fatal("the fan shop counted as the flower shop")
	}
	if num(a.folioRow(id)["arrangeN"]) != 0 || num(a.folioRow(id)["arrangeDay"]) == guildDay(now()) || num(a.folioRow(id)["eaveN"]) != 0 || num(a.folioRow(id)["liftN"]) != 0 || num(a.folioRow(id)["warmN"]) != 0 || num(a.folioRow(id)["twigN"]) != 0 || num(a.folioRow(id)["spreadN"]) != 0 {
		t.Fatal("a rejected arrange still took today")
	}
	full := []M{}
	for i := 0; i < arrangeCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("flora_arranges", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, arrangeX, arrangeY)
	if gameErr(t, func() { a.arrangeFlora(id) }) != "架上的花已经够多了" {
		t.Fatal("a full shop did not refuse with the capacity reason")
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["flora"])["arrange"])["count"]) != arrangeCap || truth(obj(obj(body["flora"])["arrange"])["today"]) {
		t.Fatal("a full shop hid the capacity from the panel")
	}
	if num(a.folioRow(id)["arrangeDay"]) == guildDay(now()) || len(a.arrangeSpots()) != arrangeCap {
		t.Fatal("a full shop still took today's arrange")
	}
	a.writeYardBoard("flora_arranges", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/arrange", token, M{})
	spots := a.arrangeSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("arranges %+v want %v,%v", spots, x, y)
	}
	row := sealOf(t, a, id, "flora")
	if num(a.folioRow(id)["arrangeN"]) != 1 || shownArrange(a.live[id].State) != "插" || !truth(row["open"]) || num(row["got"]) != 1 || !markOn(t, row, "arrange") || markOn(t, row, "bloom") || markOn(t, row, "vase") || markOn(t, row, "ask") {
		t.Fatalf("arrange %+v seal %+v word=%s", a.folioRow(id), row, shownArrange(a.live[id].State))
	}
	if sealOn(t, a, id, "school") || sealOn(t, a, id, "kite") || sealOn(t, a, id, "star") || sealOn(t, a, id, "wine") || sealOn(t, a, id, "fan") || sealOn(t, a, id, "lane") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "bed") {
		t.Fatal("arranging a flower lit another seal")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("flora seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["arranges"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["arrange"]) != "插" || snap["spreads"] == nil {
		t.Fatalf("town snap arranges=%v lamps=%v self=%v", snap["arranges"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["arranges"] != nil || snap["blooms"] != nil || snap["spreads"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew flora marks")
	}
	standAt(a, id, arrangeX, arrangeY)
	expectFailure(t, func() { a.arrangeFlora(id) })
	if len(a.arrangeSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second arrange changed the bag or the shop")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("arrange wrote the hearth, the daybook, the mount, or the rod")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["liftN"]) != 0 || num(a.folioRow(id)["warmN"]) != 0 || num(a.folioRow(id)["spreadN"]) != 0 || num(a.folioRow(id)["twigN"]) != 0 {
		t.Fatal("arrange wrote the lane, the tea, the school, the lamp, the kite, the wine, the fan, or the bed")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("arrange moved the player")
	}
	saved := a.folioRow(id)
	saved["arrangeDay"] = guildDay(now()) - 1
	a.writeFolio(id, saved)
	a.writeYardBoard("flora_arranges", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.arrangeFlora(id)
	spots = a.arrangeSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old arranges %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("arrange changed gold, speed, or attack")
	}
}

func TestVaseDoesNotSweep(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	castAt := num(a.player(id)["cast_at"])
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.wipeVase(id) }) != "再走近瓶台" {
		t.Fatal("the eave counted as the flower stand")
	}
	standAt(a, id, vaseX, vaseY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/vase", token, M{})
	if num(a.folioRow(id)["vaseN"]) != 1 || shownVase(a.live[id].State) != "瓶" || !sealOn(t, a, id, "flora") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "kite") || sealOn(t, a, id, "wine") || sealOn(t, a, id, "fan") || sealOn(t, a, id, "bed") {
		t.Fatal("wiping the vase lit the wrong seal")
	}
	if num(a.player(id)["cast_at"]) != castAt || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["swishN"]) != 0 || num(a.folioRow(id)["slabN"]) != 0 || num(a.folioRow(id)["leafN"]) != 0 {
		t.Fatal("wiping the vase wrote the rod, the lamp, the steps, the fan, the wine table, or the leaves")
	}
	expectFailure(t, func() { a.wipeVase(id) })
	if num(a.folioRow(id)["vaseN"]) != 1 {
		t.Fatal("a second wipe ignored the rest")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("wiping the vase moved the player, paid them, or changed their pace")
	}
	row := a.folioRow(id)
	if num(row["vaseAt"])-now() > vaseWait || num(row["vaseAt"])-now() < vaseWait-2000 {
		t.Fatalf("vase wait %v", num(row["vaseAt"])-now())
	}
}

func TestBloomIsNotATwig(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	mount := str(a.player(id)["mount_preview"])
	standAt(a, id, bloomX, bloomY)
	expectFailure(t, func() { a.setBloom(id, "plain") })
	expectFailure(t, func() { a.setBloom(id, "yan") })
	expectFailure(t, func() { a.setBloom(id, "bamboo") })
	expectFailure(t, func() { a.setBloom(id, "rush") })
	if num(a.folioRow(id)["bloomN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["faceN"]) != 0 || num(a.folioRow(id)["vaneN"]) != 0 || num(a.folioRow(id)["twigN"]) != 0 {
		t.Fatal("a rejected bloom wrote the cloth, the lamp, the kite, the fan, or the twig")
	}
	standAt(a, id, lineX, lineY)
	if gameErr(t, func() { a.setBloom(id, "orchid") }) != "再走近花案" {
		t.Fatal("the drying line counted as the flower bloom")
	}
	full := []M{}
	for i := 0; i < bloomCap; i++ {
		full = append(full, M{"name": "灰", "bloom": "orchid", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("flora_blooms", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, bloomX, bloomY)
	if gameErr(t, func() { a.setBloom(id, "mum") }) != "案上的花已经够多了" {
		t.Fatal("a full bloom board did not refuse")
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["flora"])["bloom"])["count"]) != bloomCap || truth(obj(obj(body["flora"])["bloom"])["today"]) {
		t.Fatal("a full bloom board hid the capacity from the panel")
	}
	a.writeYardBoard("flora_blooms", M{"day": guildDay(now()) - 1, "rows": full})
	standAt(a, id, bloomX, bloomY)
	okRequest(t, a, "/api/bloom", token, M{"id": "mum"})
	spots := a.bloomSpots()
	if len(spots) != 1 || str(spots[0]["bloomName"]) != "菊" || str(spots[0]["color"]) != "#e2c48a" {
		t.Fatalf("blooms %+v", spots)
	}
	if num(a.folioRow(id)["bloomN"]) != 1 || str(a.folioRow(id)["bloomId"]) != "mum" || shownBloom(a.live[id].State) != "花" || !sealOn(t, a, id, "flora") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "kite") || sealOn(t, a, id, "fan") || sealOn(t, a, id, "bed") {
		t.Fatal("changing the bloom lit the wrong seal")
	}
	expectFailure(t, func() { a.setBloom(id, "plum") })
	if str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["gold"]) != gold {
		t.Fatal("the bloom rewrote the wardrobe or paid the player")
	}
	if num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["faceN"]) != 0 || num(a.folioRow(id)["vaneN"]) != 0 || num(a.folioRow(id)["twigN"]) != 0 || len(a.listMail(id)) != 0 {
		t.Fatal("the bloom wrote a cloth, a lamp, a kite, a fan, a twig, or a letter")
	}
}

func TestFloraAskIsNotTheTeaSeat(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, floraX, floraY)
	expectFailure(t, func() { a.askFlora(id, "share", "") })
	expectFailure(t, func() { a.askFlora(id, "hello", "") })
	if num(a.folioRow(id)["floraN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["fanN"]) != 0 || num(a.folioRow(id)["wineN"]) != 0 {
		t.Fatal("a rejected question wrote tea, chess, the school, the fan, the wine, or the flora")
	}
	standAt(a, id, seatX, seatY)
	if gameErr(t, func() { a.askFlora(id, "still", "") }) != "再走近问位" {
		t.Fatal("the school counted as the flower shop")
	}
	standAt(a, id, fanX, fanY)
	if gameErr(t, func() { a.askFlora(id, "still", "") }) != "再走近问位" {
		t.Fatal("the fan shop counted as the flower shop")
	}
	standAt(a, id, wineX, wineY)
	if gameErr(t, func() { a.askFlora(id, "still", "") }) != "再走近问位" {
		t.Fatal("the wine shop counted as the flower shop")
	}
	standAt(a, id, plotX, plotY)
	if gameErr(t, func() { a.askFlora(id, "still", "") }) != "再走近问位" {
		t.Fatal("the west bed counted as the flower shop")
	}
	standAt(a, id, floraX, floraY)
	expectFailure(t, func() { a.askFlora(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askFlora(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["floraN"]) != 0 || num(a.folioRow(id2)["floraN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/flora", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["floraN"]) != 1 || num(a.folioRow(id2)["floraN"]) != 1 || str(a.folioRow(id)["floraLine"]) != "quiet" || shownFlora(a.live[id].State) != "问" || shownFlora(a.live[id2].State) != "问" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	host := sealOf(t, a, id, "flora")
	if !truth(host["open"]) || !markOn(t, host, "ask") || markOn(t, host, "arrange") || !sealOn(t, a, id2, "flora") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "school") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "fan") || sealOn(t, a, id, "wine") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "bed") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id2)["seatN"]) != 0 || num(a.folioRow(id)["fanN"]) != 0 || num(a.folioRow(id)["wineN"]) != 0 || num(a.folioRow(id)["plotN"]) != 0 {
		t.Fatal("the question wrote tea, chess, the school, the fan, the wine, or the bed")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("the question moved someone, paid them, or changed their pace")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.plateOf(a.live[id2])) != "" {
		t.Fatal("flora ask landed on a name")
	}
}
