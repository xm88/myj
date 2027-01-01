// V0.5.2：开扇、换面、拂扇、问扇。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场、星台和酒肆没有改。
// 茶席仍是原来那一张。师席仍在东北屋北边。酒印仍是酒肆那一枚。河灯和抛竿仍不在这里。
// 扇印只挂在原来的功绩板上，不进称谓。

package main

import (
	"math"
	"testing"
)

func TestFanLeavesTheOldRules(t *testing.T) {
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
	fan := obj(body["fan"])
	if len(objects(obj(fan["vane"])["vanes"])) != len(fanVanes) || str(fanVanes[0]["name"]) != "竹扇" || str(fanVanes[1]["name"]) != "蒲扇" || str(fanVanes[2]["name"]) != "折扇" {
		t.Fatalf("vane catalog %+v", fan["vane"])
	}
	if len(objects(obj(fan["ask"])["alone"])) != len(fanAlone) || len(objects(obj(fan["ask"])["with"])) != len(fanTogether) {
		t.Fatalf("fan lines %+v", fan["ask"])
	}
	if num(obj(fan["spread"])["cap"]) != spreadCap || num(obj(fan["vane"])["cap"]) != vaneCap {
		t.Fatalf("caps %+v", fan)
	}
	if a.def("items", "fan_spread") != nil || a.def("items", "fan_vane") != nil || a.def("items", "fan_swish") != nil {
		t.Fatal("the fan shop added an item")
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
		if str(row["id"]) == "fan" && (truth(row["open"]) || str(row["name"]) != "扇印" || str(row["band"]) != "镇上") {
			t.Fatalf("fresh fan seal %+v", row)
		}
		if str(row["id"]) == "wine" && str(row["name"]) != "酒印" {
			t.Fatalf("wine seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "star" && str(row["name"]) != "星印" {
			t.Fatalf("star seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "kite" && str(row["name"]) != "鸢印" {
			t.Fatalf("kite seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "tea" && str(row["name"]) != "茶印" {
			t.Fatalf("tea seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "lamp" && str(row["name"]) != "灯印" {
			t.Fatalf("lamp seal was renamed %v", row["name"])
		}
	}
	fanSeal := seals[25]
	for _, pair := range [][2]string{{"spread", "开扇"}, {"vane", "换面"}, {"swish", "拂扇"}, {"ask", "问扇"}} {
		if markName(t, fanSeal, pair[0]) != pair[1] || markOn(t, fanSeal, pair[0]) || truth(fanSeal["open"]) {
			t.Fatalf("fan mark %s %+v", pair[0], fanSeal)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("the fan seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "fan" || str(row["id"]) == "spread" || str(row["name"]) == "扇印" || str(row["name"]) == "开扇" {
			t.Fatal("a fan seal is a title")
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
	town := a.def("maps", laneTown)
	spots := [][2]float64{{spreadX, spreadY}, {vaneX, vaneY}, {swishX, swishY}, {fanX, fanY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("fan spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("fan spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("fan spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("fan spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("fan spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("fan spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("fan spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("fan spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hayNear*2 {
				t.Fatalf("fan spot sits on a crib mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{grindX, grindY}, {sieveX, sieveY}, {quernX, quernY}, {millX, millY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= grindNear*2 {
				t.Fatalf("fan spot sits on a mill mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{needleX, needleY}, {motifX, motifY}, {frameX, frameY}, {loomX, loomY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= needleNear*2 {
				t.Fatalf("fan spot sits on a loom mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{blankX, blankY}, {glazeX, glazeY}, {wheelX, wheelY}, {kilnX, kilnY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= blankNear*2 {
				t.Fatalf("fan spot sits on a kiln mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{brewX, brewY}, {pairX, pairY}, {anvilX, anvilY}, {giltX, giltY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= brewNear*2 {
				t.Fatalf("fan spot sits on a ridge mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{seatX, seatY}, {drillX, drillY}, {errandX, errandY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= seatNear*2 {
				t.Fatalf("fan spot sits on a school mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{liftX, liftY}, {faceX, faceY}, {reelX, reelY}, {kiteX, kiteY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= liftNear*2 {
				t.Fatalf("fan spot sits on a kite mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{gazeX, gazeY}, {chartX, chartY}, {wipeX, wipeY}, {starX, starY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= gazeNear*2 {
				t.Fatalf("fan spot sits on a star mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{warmX, warmY}, {mugX, mugY}, {slabX, slabY}, {wineX, wineY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= warmNear*2 {
				t.Fatalf("fan spot sits on a wine mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 220 {
				t.Fatalf("fan spot sits in a gate hint: %v,%v -> %v", spot[0], spot[1], portal)
			}
			if math.Abs(spot[0]-num(portal["x"])) <= 140 && math.Abs(spot[1]-num(portal["y"])) <= 140 && spot[1] >= num(portal["y"])-8 {
				t.Fatalf("fan spot would cross a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= spreadNear*2 {
				t.Fatalf("fan spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	wine := obj(body["wine"])
	if len(objects(obj(wine["mug"])["mugs"])) != len(wineMugs) || len(objects(obj(wine["ask"])["alone"])) != len(wineAlone) {
		t.Fatal("the fan shop rewrote the wine catalogs")
	}
	star := obj(body["star"])
	if len(objects(obj(star["chart"])["charts"])) != len(starCharts) || len(objects(obj(star["ask"])["alone"])) != len(starAlone) {
		t.Fatal("the fan shop rewrote the star catalogs")
	}
	kite := obj(body["kite"])
	if len(objects(obj(kite["face"])["faces"])) != len(kiteFaces) || len(objects(obj(kite["ask"])["alone"])) != len(kiteAlone) {
		t.Fatal("the fan shop rewrote the kite catalogs")
	}
	school := obj(body["school"])
	if len(objects(obj(school["drill"])["drills"])) != len(schoolDrills) || len(objects(obj(school["errand"])["errands"])) != len(schoolErrands) {
		t.Fatal("the fan shop rewrote the school catalogs")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"seatN":1,"lampN":1,"liftN":1,"gazeN":1,"warmN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if truth(obj(obj(body["fan"])["spread"])["today"]) || num(obj(obj(body["fan"])["spread"])["sat"]) != 0 || num(obj(obj(body["fan"])["vane"])["sat"]) != 0 || num(obj(obj(body["fan"])["swish"])["sat"]) != 0 || num(obj(obj(body["fan"])["ask"])["sat"]) != 0 {
		t.Fatal("an old folio looked like the fan shop had been used")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["seatN"]) != 1 || num(a.folioRow(id)["lampN"]) != 1 || num(a.folioRow(id)["liftN"]) != 1 || num(a.folioRow(id)["gazeN"]) != 1 || num(a.folioRow(id)["warmN"]) != 1 {
		t.Fatal("reading the fan shop dropped the old folio")
	}
	if !sealOn(t, a, id, "school") || !sealOn(t, a, id, "yard") || !sealOn(t, a, id, "lamp") || !sealOn(t, a, id, "kite") || !sealOn(t, a, id, "star") || !sealOn(t, a, id, "wine") || !sealOn(t, a, id, "tea") || sealOn(t, a, id, "fan") {
		t.Fatal("an old warm count no longer lights the wine seal")
	}
}

func TestSpreadIsOnlyTheFanShop(t *testing.T) {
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
	expectFailure(t, func() { a.openFan(id) })
	standAt(a, id, spreadX, spreadY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.openFan(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.openFan(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.openFan(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.openFan(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.openFan(id) }) != "再走近扇架" {
		t.Fatal("the eave counted as the fan shop")
	}
	standAt(a, id, liftX, liftY)
	if gameErr(t, func() { a.openFan(id) }) != "再走近扇架" {
		t.Fatal("the kite field counted as the fan shop")
	}
	standAt(a, id, gazeX, gazeY)
	if gameErr(t, func() { a.openFan(id) }) != "再走近扇架" {
		t.Fatal("the star terrace counted as the fan shop")
	}
	standAt(a, id, warmX, warmY)
	if gameErr(t, func() { a.openFan(id) }) != "再走近扇架" {
		t.Fatal("the wine shop counted as the fan shop")
	}
	standAt(a, id, seatX, seatY)
	if gameErr(t, func() { a.openFan(id) }) != "再走近扇架" {
		t.Fatal("the school seat counted as the fan shop")
	}
	if num(a.folioRow(id)["spreadN"]) != 0 || num(a.folioRow(id)["spreadDay"]) == guildDay(now()) || num(a.folioRow(id)["eaveN"]) != 0 || num(a.folioRow(id)["liftN"]) != 0 || num(a.folioRow(id)["gazeN"]) != 0 || num(a.folioRow(id)["warmN"]) != 0 {
		t.Fatal("a rejected spread still took today")
	}
	full := []M{}
	for i := 0; i < spreadCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("fan_spreads", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, spreadX, spreadY)
	expectFailure(t, func() { a.openFan(id) })
	if num(a.folioRow(id)["spreadDay"]) == guildDay(now()) || len(a.spreadSpots()) != spreadCap {
		t.Fatal("a full shop still took today's spread")
	}
	a.writeYardBoard("fan_spreads", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/spread", token, M{})
	spots := a.spreadSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("spreads %+v want %v,%v", spots, x, y)
	}
	row := sealOf(t, a, id, "fan")
	if num(a.folioRow(id)["spreadN"]) != 1 || shownSpread(a.live[id].State) != "开" || !truth(row["open"]) || num(row["got"]) != 1 || !markOn(t, row, "spread") || markOn(t, row, "vane") || markOn(t, row, "swish") || markOn(t, row, "ask") {
		t.Fatalf("spread %+v seal %+v word=%s", a.folioRow(id), row, shownSpread(a.live[id].State))
	}
	if sealOn(t, a, id, "school") || sealOn(t, a, id, "kite") || sealOn(t, a, id, "star") || sealOn(t, a, id, "wine") || sealOn(t, a, id, "lane") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "stove") {
		t.Fatal("opening a fan lit another seal")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("fan seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["spreads"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["spread"]) != "开" || snap["warms"] == nil {
		t.Fatalf("town snap spreads=%v lamps=%v self=%v", snap["spreads"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["spreads"] != nil || snap["vanes"] != nil || snap["warms"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew fan marks")
	}
	standAt(a, id, spreadX, spreadY)
	expectFailure(t, func() { a.openFan(id) })
	if len(a.spreadSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second spread changed the bag or the shop")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("spread wrote the hearth, the daybook, the mount, or the rod")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["liftN"]) != 0 || num(a.folioRow(id)["gazeN"]) != 0 || num(a.folioRow(id)["warmN"]) != 0 {
		t.Fatal("spread wrote the lane, the tea, the school, the lamp, the kite, the star, or the wine")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("spread moved the player")
	}
	saved := a.folioRow(id)
	saved["spreadDay"] = guildDay(now()) - 1
	a.writeFolio(id, saved)
	a.writeYardBoard("fan_spreads", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.openFan(id)
	spots = a.spreadSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old spreads %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("spread changed gold, speed, or attack")
	}
}

func TestSwishDoesNotSweep(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	castAt := num(a.player(id)["cast_at"])
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.swishFan(id) }) != "再走近扇台" {
		t.Fatal("the eave counted as the fan stand")
	}
	standAt(a, id, swishX, swishY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/swish", token, M{})
	if num(a.folioRow(id)["swishN"]) != 1 || shownSwish(a.live[id].State) != "拂" || !sealOn(t, a, id, "fan") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "kite") || sealOn(t, a, id, "star") || sealOn(t, a, id, "wine") || sealOn(t, a, id, "school") {
		t.Fatal("swishing lit the wrong seal")
	}
	if num(a.player(id)["cast_at"]) != castAt || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["wipeN"]) != 0 || num(a.folioRow(id)["slabN"]) != 0 || num(a.folioRow(id)["deskN"]) != 0 {
		t.Fatal("swishing wrote the rod, the lamp, the steps, the terrace, the wine table, or the desk")
	}
	expectFailure(t, func() { a.swishFan(id) })
	if num(a.folioRow(id)["swishN"]) != 1 {
		t.Fatal("a second swish ignored the rest")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("swishing moved the player, paid them, or changed their pace")
	}
	row := a.folioRow(id)
	if num(row["swishAt"])-now() > swishWait || num(row["swishAt"])-now() < swishWait-2000 {
		t.Fatalf("swish wait %v", num(row["swishAt"])-now())
	}
}

func TestVaneIsNotAKite(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	mount := str(a.player(id)["mount_preview"])
	standAt(a, id, vaneX, vaneY)
	expectFailure(t, func() { a.setVane(id, "plain") })
	expectFailure(t, func() { a.setVane(id, "yan") })
	expectFailure(t, func() { a.setVane(id, "clay") })
	expectFailure(t, func() { a.setVane(id, "sparse") })
	if num(a.folioRow(id)["vaneN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["faceN"]) != 0 || num(a.folioRow(id)["mugN"]) != 0 || num(a.folioRow(id)["chartN"]) != 0 {
		t.Fatal("a rejected vane wrote the cloth, the lamp, the kite, the mug, or the chart")
	}
	standAt(a, id, lineX, lineY)
	if gameErr(t, func() { a.setVane(id, "bamboo") }) != "再走近面案" {
		t.Fatal("the drying line counted as the fan vane")
	}
	standAt(a, id, vaneX, vaneY)
	okRequest(t, a, "/api/vane", token, M{"id": "cattail"})
	spots := a.vaneSpots()
	if len(spots) != 1 || str(spots[0]["vaneName"]) != "蒲扇" || str(spots[0]["color"]) != "#e2c48a" {
		t.Fatalf("vanes %+v", spots)
	}
	if num(a.folioRow(id)["vaneN"]) != 1 || str(a.folioRow(id)["vaneId"]) != "cattail" || shownVane(a.live[id].State) != "面" || !sealOn(t, a, id, "fan") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "kite") || sealOn(t, a, id, "wine") || sealOn(t, a, id, "star") {
		t.Fatal("changing the vane lit the wrong seal")
	}
	expectFailure(t, func() { a.setVane(id, "fold") })
	if str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["gold"]) != gold {
		t.Fatal("the vane rewrote the wardrobe or paid the player")
	}
	if num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["faceN"]) != 0 || num(a.folioRow(id)["mugN"]) != 0 || num(a.folioRow(id)["chartN"]) != 0 || len(a.listMail(id)) != 0 {
		t.Fatal("the vane wrote a cloth, a lamp, a kite, a mug, a chart, or a letter")
	}
}

func TestFanAskIsNotTheTeaSeat(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, fanX, fanY)
	expectFailure(t, func() { a.askFan(id, "share", "") })
	expectFailure(t, func() { a.askFan(id, "hello", "") })
	if num(a.folioRow(id)["fanN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["starN"]) != 0 || num(a.folioRow(id)["wineN"]) != 0 {
		t.Fatal("a rejected question wrote tea, chess, the school, the star, the wine, or the fan")
	}
	standAt(a, id, seatX, seatY)
	if gameErr(t, func() { a.askFan(id, "still", "") }) != "再走近问位" {
		t.Fatal("the school counted as the fan shop")
	}
	standAt(a, id, starX, starY)
	if gameErr(t, func() { a.askFan(id, "still", "") }) != "再走近问位" {
		t.Fatal("the star terrace counted as the fan shop")
	}
	standAt(a, id, wineX, wineY)
	if gameErr(t, func() { a.askFan(id, "still", "") }) != "再走近问位" {
		t.Fatal("the wine shop counted as the fan shop")
	}
	standAt(a, id, fanX, fanY)
	expectFailure(t, func() { a.askFan(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askFan(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["fanN"]) != 0 || num(a.folioRow(id2)["fanN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/fan", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["fanN"]) != 1 || num(a.folioRow(id2)["fanN"]) != 1 || str(a.folioRow(id)["fanLine"]) != "quiet" || shownFan(a.live[id].State) != "扇" || shownFan(a.live[id2].State) != "扇" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	host := sealOf(t, a, id, "fan")
	if !truth(host["open"]) || !markOn(t, host, "ask") || markOn(t, host, "spread") || !sealOn(t, a, id2, "fan") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "school") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "star") || sealOn(t, a, id, "wine") || sealOn(t, a, id, "lamp") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id2)["seatN"]) != 0 || num(a.folioRow(id)["starN"]) != 0 || num(a.folioRow(id)["wineN"]) != 0 || num(a.folioRow(id)["drillN"]) != 0 {
		t.Fatal("the question wrote tea, chess, the school, the star, the wine, or the drill")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("the question moved someone, paid them, or changed their pace")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.plateOf(a.live[id2])) != "" {
		t.Fatal("fan ask landed on a name")
	}
}
