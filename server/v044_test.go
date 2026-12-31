// V0.5.1：温酒、换杯、拂桌、问酒。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场和星台没有改。
// 茶席仍是原来那一张。北屋南檐仍是躲雨的地方。星印仍是星台那一枚。河灯和抛竿仍不在这里。
// 酒印只挂在原来的功绩板上，不进称谓。

package main

import (
	"math"
	"testing"
)

func TestWineLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.5.1" || str(cfg["version"]) != "0.5.1" || len(objects(cfg["veils"])) != len(veilCatalog) || len(objects(cfg["blends"])) != 2 || len(objects(cfg["emotes"])) != len(emoteCatalog) {
		t.Fatalf("version health=%v config=%v veils=%v blends=%v emotes=%v", health["version"], cfg["version"], cfg["veils"], len(objects(cfg["blends"])), cfg["emotes"])
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	wine := obj(body["wine"])
	if len(objects(obj(wine["mug"])["mugs"])) != len(wineMugs) || str(wineMugs[0]["name"]) != "陶杯" || str(wineMugs[1]["name"]) != "竹杯" || str(wineMugs[2]["name"]) != "瓷杯" {
		t.Fatalf("mug catalog %+v", wine["mug"])
	}
	if len(objects(obj(wine["ask"])["alone"])) != len(wineAlone) || len(objects(obj(wine["ask"])["with"])) != len(wineTogether) {
		t.Fatalf("wine lines %+v", wine["ask"])
	}
	if num(obj(wine["warm"])["cap"]) != warmCap || num(obj(wine["mug"])["cap"]) != mugCap {
		t.Fatalf("caps %+v", wine)
	}
	if a.def("items", "wine_warm") != nil || a.def("items", "wine_mug") != nil || a.def("items", "wine_slab") != nil {
		t.Fatal("the wine shop added an item")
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
		if str(row["id"]) == "wine" && (truth(row["open"]) || str(row["name"]) != "酒印" || str(row["band"]) != "镇上") {
			t.Fatalf("fresh wine seal %+v", row)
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
	wineSeal := seals[24]
	for _, pair := range [][2]string{{"warm", "温酒"}, {"mug", "换杯"}, {"slab", "拂桌"}, {"ask", "问酒"}} {
		if markName(t, wineSeal, pair[0]) != pair[1] || markOn(t, wineSeal, pair[0]) || truth(wineSeal["open"]) {
			t.Fatalf("wine mark %s %+v", pair[0], wineSeal)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("the wine seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "wine" || str(row["id"]) == "warm" || str(row["name"]) == "酒印" || str(row["name"]) == "温酒" {
			t.Fatal("a wine seal is a title")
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
	town := a.def("maps", laneTown)
	spots := [][2]float64{{warmX, warmY}, {mugX, mugY}, {slabX, slabY}, {wineX, wineY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("wine spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("wine spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("wine spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("wine spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("wine spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("wine spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("wine spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("wine spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hayNear*2 {
				t.Fatalf("wine spot sits on a crib mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{grindX, grindY}, {sieveX, sieveY}, {quernX, quernY}, {millX, millY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= grindNear*2 {
				t.Fatalf("wine spot sits on a mill mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{needleX, needleY}, {motifX, motifY}, {frameX, frameY}, {loomX, loomY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= needleNear*2 {
				t.Fatalf("wine spot sits on a loom mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{blankX, blankY}, {glazeX, glazeY}, {wheelX, wheelY}, {kilnX, kilnY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= blankNear*2 {
				t.Fatalf("wine spot sits on a kiln mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{brewX, brewY}, {pairX, pairY}, {anvilX, anvilY}, {giltX, giltY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= brewNear*2 {
				t.Fatalf("wine spot sits on a ridge mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{seatX, seatY}, {drillX, drillY}, {errandX, errandY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= seatNear*2 {
				t.Fatalf("wine spot sits on a school mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{liftX, liftY}, {faceX, faceY}, {reelX, reelY}, {kiteX, kiteY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= liftNear*2 {
				t.Fatalf("wine spot sits on a kite mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{gazeX, gazeY}, {chartX, chartY}, {wipeX, wipeY}, {starX, starY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= gazeNear*2 {
				t.Fatalf("wine spot sits on a star mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 220 {
				t.Fatalf("wine spot sits in a gate hint: %v,%v -> %v", spot[0], spot[1], portal)
			}
			if math.Abs(spot[0]-num(portal["x"])) <= 140 && math.Abs(spot[1]-num(portal["y"])) <= 140 && spot[1] >= num(portal["y"])-8 {
				t.Fatalf("wine spot would cross a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= warmNear*2 {
				t.Fatalf("wine spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	star := obj(body["star"])
	if len(objects(obj(star["chart"])["charts"])) != len(starCharts) || len(objects(obj(star["ask"])["alone"])) != len(starAlone) {
		t.Fatal("the wine shop rewrote the star catalogs")
	}
	kite := obj(body["kite"])
	if len(objects(obj(kite["face"])["faces"])) != len(kiteFaces) || len(objects(obj(kite["ask"])["alone"])) != len(kiteAlone) {
		t.Fatal("the wine shop rewrote the kite catalogs")
	}
	school := obj(body["school"])
	if len(objects(obj(school["drill"])["drills"])) != len(schoolDrills) || len(objects(obj(school["errand"])["errands"])) != len(schoolErrands) {
		t.Fatal("the wine shop rewrote the school catalogs")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"seatN":1,"lampN":1,"liftN":1,"gazeN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if truth(obj(obj(body["wine"])["warm"])["today"]) || num(obj(obj(body["wine"])["warm"])["sat"]) != 0 || num(obj(obj(body["wine"])["mug"])["sat"]) != 0 || num(obj(obj(body["wine"])["slab"])["sat"]) != 0 || num(obj(obj(body["wine"])["ask"])["sat"]) != 0 {
		t.Fatal("an old folio looked like the wine shop had been used")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["seatN"]) != 1 || num(a.folioRow(id)["lampN"]) != 1 || num(a.folioRow(id)["liftN"]) != 1 || num(a.folioRow(id)["gazeN"]) != 1 {
		t.Fatal("reading the wine shop dropped the old folio")
	}
	if !sealOn(t, a, id, "school") || !sealOn(t, a, id, "yard") || !sealOn(t, a, id, "lamp") || !sealOn(t, a, id, "kite") || !sealOn(t, a, id, "star") || !sealOn(t, a, id, "tea") || sealOn(t, a, id, "wine") {
		t.Fatal("an old gaze count no longer lights the star seal")
	}
}

func TestWarmIsOnlyTheWineShop(t *testing.T) {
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
	expectFailure(t, func() { a.warmWine(id) })
	standAt(a, id, warmX, warmY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.warmWine(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.warmWine(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.warmWine(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.warmWine(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.warmWine(id) }) != "再走近酒炉" {
		t.Fatal("the eave counted as the wine shop")
	}
	standAt(a, id, liftX, liftY)
	if gameErr(t, func() { a.warmWine(id) }) != "再走近酒炉" {
		t.Fatal("the kite field counted as the wine shop")
	}
	standAt(a, id, gazeX, gazeY)
	if gameErr(t, func() { a.warmWine(id) }) != "再走近酒炉" {
		t.Fatal("the star terrace counted as the wine shop")
	}
	if num(a.folioRow(id)["warmN"]) != 0 || num(a.folioRow(id)["warmDay"]) == guildDay(now()) || num(a.folioRow(id)["eaveN"]) != 0 || num(a.folioRow(id)["liftN"]) != 0 || num(a.folioRow(id)["gazeN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 {
		t.Fatal("a rejected warm still took today")
	}
	full := []M{}
	for i := 0; i < warmCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("wine_warms", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, warmX, warmY)
	expectFailure(t, func() { a.warmWine(id) })
	if num(a.folioRow(id)["warmDay"]) == guildDay(now()) || len(a.warmSpots()) != warmCap {
		t.Fatal("a full shop still took today's warm")
	}
	a.writeYardBoard("wine_warms", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/warm", token, M{})
	spots := a.warmSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("warms %+v want %v,%v", spots, x, y)
	}
	row := sealOf(t, a, id, "wine")
	if num(a.folioRow(id)["warmN"]) != 1 || shownWarm(a.live[id].State) != "温" || !truth(row["open"]) || num(row["got"]) != 1 || !markOn(t, row, "warm") || markOn(t, row, "mug") || markOn(t, row, "slab") || markOn(t, row, "ask") {
		t.Fatalf("warm %+v seal %+v word=%s", a.folioRow(id), row, shownWarm(a.live[id].State))
	}
	if sealOn(t, a, id, "school") || sealOn(t, a, id, "kite") || sealOn(t, a, id, "star") || sealOn(t, a, id, "lane") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "stove") {
		t.Fatal("warming lit another seal")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("wine seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["warms"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["warm"]) != "温" || snap["gazes"] == nil {
		t.Fatalf("town snap warms=%v lamps=%v self=%v", snap["warms"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["warms"] != nil || snap["mugs"] != nil || snap["gazes"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew wine marks")
	}
	standAt(a, id, warmX, warmY)
	expectFailure(t, func() { a.warmWine(id) })
	if len(a.warmSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second warm changed the bag or the shop")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("warm wrote the hearth, the daybook, the mount, or the rod")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["liftN"]) != 0 || num(a.folioRow(id)["gazeN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 {
		t.Fatal("warm wrote the lane, the tea, the school, the lamp, the kite, the star, or the porridge")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("warm moved the player")
	}
	saved := a.folioRow(id)
	saved["warmDay"] = guildDay(now()) - 1
	a.writeFolio(id, saved)
	a.writeYardBoard("wine_warms", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.warmWine(id)
	spots = a.warmSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old warms %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("warm changed gold, speed, or attack")
	}
}

func TestSlabDoesNotSweep(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	castAt := num(a.player(id)["cast_at"])
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.wipeSlab(id) }) != "再走近酒桌" {
		t.Fatal("the eave counted as the wine table")
	}
	standAt(a, id, slabX, slabY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/slab", token, M{})
	if num(a.folioRow(id)["slabN"]) != 1 || shownSlab(a.live[id].State) != "桌" || !sealOn(t, a, id, "wine") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "kite") || sealOn(t, a, id, "star") || sealOn(t, a, id, "school") {
		t.Fatal("wiping lit the wrong seal")
	}
	if num(a.player(id)["cast_at"]) != castAt || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["wipeN"]) != 0 || num(a.folioRow(id)["deskN"]) != 0 {
		t.Fatal("wiping wrote the rod, the lamp, the steps, the terrace, or the desk")
	}
	expectFailure(t, func() { a.wipeSlab(id) })
	if num(a.folioRow(id)["slabN"]) != 1 {
		t.Fatal("a second wipe ignored the rest")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("wiping moved the player, paid them, or changed their pace")
	}
	row := a.folioRow(id)
	if num(row["slabAt"])-now() > slabWait || num(row["slabAt"])-now() < slabWait-2000 {
		t.Fatalf("slab wait %v", num(row["slabAt"])-now())
	}
}

func TestMugIsNotTea(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	mount := str(a.player(id)["mount_preview"])
	standAt(a, id, mugX, mugY)
	expectFailure(t, func() { a.setMug(id, "plain") })
	expectFailure(t, func() { a.setMug(id, "cup") })
	expectFailure(t, func() { a.setMug(id, "sparse") })
	if num(a.folioRow(id)["mugN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["chartN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 {
		t.Fatal("a rejected mug wrote the cloth, the lamp, the chart, or the tea")
	}
	standAt(a, id, lineX, lineY)
	if gameErr(t, func() { a.setMug(id, "clay") }) != "再走近杯架" {
		t.Fatal("the drying line counted as the wine mug")
	}
	standAt(a, id, mugX, mugY)
	okRequest(t, a, "/api/mug", token, M{"id": "bamboo"})
	spots := a.mugSpots()
	if len(spots) != 1 || str(spots[0]["mugName"]) != "竹杯" || str(spots[0]["color"]) != "#d7e2c4" {
		t.Fatalf("mugs %+v", spots)
	}
	if num(a.folioRow(id)["mugN"]) != 1 || str(a.folioRow(id)["mugId"]) != "bamboo" || shownMug(a.live[id].State) != "杯" || !sealOn(t, a, id, "wine") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "star") {
		t.Fatal("changing the mug lit the wrong seal")
	}
	expectFailure(t, func() { a.setMug(id, "china") })
	if str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["gold"]) != gold {
		t.Fatal("the mug rewrote the wardrobe or paid the player")
	}
	if num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["chartN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || len(a.listMail(id)) != 0 {
		t.Fatal("the mug wrote a cloth, a lamp, a chart, tea, or a letter")
	}
}

func TestWineAskIsNotTheTeaSeat(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, wineX, wineY)
	expectFailure(t, func() { a.askWine(id, "share", "") })
	expectFailure(t, func() { a.askWine(id, "hello", "") })
	if num(a.folioRow(id)["wineN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["starN"]) != 0 {
		t.Fatal("a rejected question wrote tea, chess, the school, the star, or the wine")
	}
	standAt(a, id, seatX, seatY)
	if gameErr(t, func() { a.askWine(id, "still", "") }) != "再走近问位" {
		t.Fatal("the school counted as the wine shop")
	}
	standAt(a, id, starX, starY)
	if gameErr(t, func() { a.askWine(id, "still", "") }) != "再走近问位" {
		t.Fatal("the star terrace counted as the wine shop")
	}
	standAt(a, id, wineX, wineY)
	expectFailure(t, func() { a.askWine(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askWine(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["wineN"]) != 0 || num(a.folioRow(id2)["wineN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/wine", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["wineN"]) != 1 || num(a.folioRow(id2)["wineN"]) != 1 || str(a.folioRow(id)["wineLine"]) != "quiet" || shownWine(a.live[id].State) != "酒" || shownWine(a.live[id2].State) != "酒" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	host := sealOf(t, a, id, "wine")
	if !truth(host["open"]) || !markOn(t, host, "ask") || markOn(t, host, "warm") || !sealOn(t, a, id2, "wine") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "school") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "star") || sealOn(t, a, id, "lamp") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id2)["seatN"]) != 0 || num(a.folioRow(id)["starN"]) != 0 || num(a.folioRow(id)["drillN"]) != 0 {
		t.Fatal("the question wrote tea, chess, the school, the star, or the drill")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("the question moved someone, paid them, or changed their pace")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.plateOf(a.live[id2])) != "" {
		t.Fatal("wine ask landed on a name")
	}
}
