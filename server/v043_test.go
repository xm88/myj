// V0.5.2：望星、换图、拂台、问星。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席和鸢场没有改。
// 记星仍是师门技能。师席仍在东北屋北边。鸢印仍是鸢场那一枚。河灯和抛竿仍不在这里。
// 星印只挂在原来的功绩板上，不进称谓。

package main

import (
	"math"
	"testing"
)

func TestStarLeavesTheOldRules(t *testing.T) {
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
	star := obj(body["star"])
	if len(objects(obj(star["chart"])["charts"])) != len(starCharts) || str(starCharts[0]["name"]) != "疏星" || str(starCharts[1]["name"]) != "弦月" || str(starCharts[2]["name"]) != "河鼓" {
		t.Fatalf("chart catalog %+v", star["chart"])
	}
	if len(objects(obj(star["ask"])["alone"])) != len(starAlone) || len(objects(obj(star["ask"])["with"])) != len(starTogether) {
		t.Fatalf("star lines %+v", star["ask"])
	}
	if num(obj(star["gaze"])["cap"]) != gazeCap || num(obj(star["chart"])["cap"]) != chartCap {
		t.Fatalf("caps %+v", star)
	}
	if a.def("items", "star_gaze") != nil || a.def("items", "star_chart") != nil || a.def("items", "star_wipe") != nil {
		t.Fatal("the star terrace added an item")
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
		if str(row["id"]) == "star" && (truth(row["open"]) || str(row["name"]) != "星印" || str(row["band"]) != "镇上") {
			t.Fatalf("fresh star seal %+v", row)
		}
		if str(row["id"]) == "kite" && str(row["name"]) != "鸢印" {
			t.Fatalf("kite seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "school" && str(row["name"]) != "师印" {
			t.Fatalf("school seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "lamp" && str(row["name"]) != "灯印" {
			t.Fatalf("lamp seal was renamed %v", row["name"])
		}
	}
	starSeal := seals[23]
	for _, pair := range [][2]string{{"gaze", "望星"}, {"chart", "换图"}, {"wipe", "拂台"}, {"ask", "问星"}} {
		if markName(t, starSeal, pair[0]) != pair[1] || markOn(t, starSeal, pair[0]) || truth(starSeal["open"]) {
			t.Fatalf("star mark %s %+v", pair[0], starSeal)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("the star seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "star" || str(row["id"]) == "gaze" || str(row["name"]) == "星印" || str(row["name"]) == "望星" {
			t.Fatal("a star seal is a title")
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
	town := a.def("maps", laneTown)
	spots := [][2]float64{{gazeX, gazeY}, {chartX, chartY}, {wipeX, wipeY}, {starX, starY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("star spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("star spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("star spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("star spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("star spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("star spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("star spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("star spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hayNear*2 {
				t.Fatalf("star spot sits on a crib mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{grindX, grindY}, {sieveX, sieveY}, {quernX, quernY}, {millX, millY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= grindNear*2 {
				t.Fatalf("star spot sits on a mill mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{needleX, needleY}, {motifX, motifY}, {frameX, frameY}, {loomX, loomY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= needleNear*2 {
				t.Fatalf("star spot sits on a loom mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{blankX, blankY}, {glazeX, glazeY}, {wheelX, wheelY}, {kilnX, kilnY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= blankNear*2 {
				t.Fatalf("star spot sits on a kiln mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{brewX, brewY}, {pairX, pairY}, {anvilX, anvilY}, {giltX, giltY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= brewNear*2 {
				t.Fatalf("star spot sits on a ridge mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{seatX, seatY}, {drillX, drillY}, {errandX, errandY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= seatNear*2 {
				t.Fatalf("star spot sits on a school mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{liftX, liftY}, {faceX, faceY}, {reelX, reelY}, {kiteX, kiteY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= liftNear*2 {
				t.Fatalf("star spot sits on a kite mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 220 {
				t.Fatalf("star spot sits in a gate hint: %v,%v -> %v", spot[0], spot[1], portal)
			}
			if math.Abs(spot[0]-num(portal["x"])) <= 140 && math.Abs(spot[1]-num(portal["y"])) <= 140 && spot[1] >= num(portal["y"])-8 {
				t.Fatalf("star spot would cross a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= gazeNear*2 {
				t.Fatalf("star spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	kite := obj(body["kite"])
	if len(objects(obj(kite["face"])["faces"])) != len(kiteFaces) || len(objects(obj(kite["ask"])["alone"])) != len(kiteAlone) {
		t.Fatal("the star terrace rewrote the kite catalogs")
	}
	school := obj(body["school"])
	if len(objects(obj(school["drill"])["drills"])) != len(schoolDrills) || len(objects(obj(school["errand"])["errands"])) != len(schoolErrands) {
		t.Fatal("the star terrace rewrote the school catalogs")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"seatN":1,"lampN":1,"liftN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if truth(obj(obj(body["star"])["gaze"])["today"]) || num(obj(obj(body["star"])["gaze"])["sat"]) != 0 || num(obj(obj(body["star"])["chart"])["sat"]) != 0 || num(obj(obj(body["star"])["wipe"])["sat"]) != 0 || num(obj(obj(body["star"])["ask"])["sat"]) != 0 {
		t.Fatal("an old folio looked like the star terrace had been used")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["seatN"]) != 1 || num(a.folioRow(id)["lampN"]) != 1 || num(a.folioRow(id)["liftN"]) != 1 {
		t.Fatal("reading the star terrace dropped the old folio")
	}
	if !sealOn(t, a, id, "school") || !sealOn(t, a, id, "yard") || !sealOn(t, a, id, "lamp") || !sealOn(t, a, id, "kite") || sealOn(t, a, id, "star") {
		t.Fatal("an old lift count no longer lights the kite seal")
	}
}

func TestGazeIsOnlyTheStarTerrace(t *testing.T) {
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
	expectFailure(t, func() { a.lookGaze(id) })
	standAt(a, id, gazeX, gazeY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.lookGaze(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.lookGaze(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.lookGaze(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.lookGaze(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.lookGaze(id) }) != "再走近望台" {
		t.Fatal("the eave counted as the star terrace")
	}
	standAt(a, id, seatX, seatY)
	if gameErr(t, func() { a.lookGaze(id) }) != "再走近望台" {
		t.Fatal("the school seat counted as the star terrace")
	}
	standAt(a, id, liftX, liftY)
	if gameErr(t, func() { a.lookGaze(id) }) != "再走近望台" {
		t.Fatal("the kite field counted as the star terrace")
	}
	if num(a.folioRow(id)["gazeN"]) != 0 || num(a.folioRow(id)["gazeDay"]) == guildDay(now()) || num(a.folioRow(id)["eaveN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["liftN"]) != 0 {
		t.Fatal("a rejected gaze still took today")
	}
	full := []M{}
	for i := 0; i < gazeCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("star_gazes", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, gazeX, gazeY)
	expectFailure(t, func() { a.lookGaze(id) })
	if num(a.folioRow(id)["gazeDay"]) == guildDay(now()) || len(a.gazeSpots()) != gazeCap {
		t.Fatal("a full terrace still took today's gaze")
	}
	a.writeYardBoard("star_gazes", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/gaze", token, M{})
	spots := a.gazeSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("gazes %+v want %v,%v", spots, x, y)
	}
	row := sealOf(t, a, id, "star")
	if num(a.folioRow(id)["gazeN"]) != 1 || shownGaze(a.live[id].State) != "望" || !truth(row["open"]) || num(row["got"]) != 1 || !markOn(t, row, "gaze") || markOn(t, row, "chart") || markOn(t, row, "wipe") || markOn(t, row, "ask") {
		t.Fatalf("gaze %+v seal %+v word=%s", a.folioRow(id), row, shownGaze(a.live[id].State))
	}
	if sealOn(t, a, id, "school") || sealOn(t, a, id, "kite") || sealOn(t, a, id, "lane") || sealOn(t, a, id, "lamp") {
		t.Fatal("gazing lit another seal")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("star seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["gazes"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["gaze"]) != "望" || snap["lifts"] == nil {
		t.Fatalf("town snap gazes=%v lamps=%v self=%v", snap["gazes"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["gazes"] != nil || snap["charts"] != nil || snap["lifts"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew star marks")
	}
	standAt(a, id, gazeX, gazeY)
	expectFailure(t, func() { a.lookGaze(id) })
	if len(a.gazeSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second gaze changed the bag or the terrace")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("gaze wrote the hearth, the daybook, the mount, or the rod")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["liftN"]) != 0 || num(a.folioRow(id)["drillN"]) != 0 {
		t.Fatal("gaze wrote the lane, the tea, the school, the lamp, the kite, or the drill")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("gaze moved the player")
	}
	saved := a.folioRow(id)
	saved["gazeDay"] = guildDay(now()) - 1
	a.writeFolio(id, saved)
	a.writeYardBoard("star_gazes", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.lookGaze(id)
	spots = a.gazeSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old gazes %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("gaze changed gold, speed, or attack")
	}
}

func TestWipeDoesNotSweep(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	castAt := num(a.player(id)["cast_at"])
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.wipeTerrace(id) }) != "再走近石台" {
		t.Fatal("the eave counted as the terrace")
	}
	standAt(a, id, wipeX, wipeY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/wipe", token, M{})
	if num(a.folioRow(id)["wipeN"]) != 1 || shownWipe(a.live[id].State) != "台" || !sealOn(t, a, id, "star") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "kite") || sealOn(t, a, id, "school") {
		t.Fatal("wiping lit the wrong seal")
	}
	if num(a.player(id)["cast_at"]) != castAt || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["reelN"]) != 0 {
		t.Fatal("wiping wrote the rod, the lamp, the steps, or the reel")
	}
	expectFailure(t, func() { a.wipeTerrace(id) })
	if num(a.folioRow(id)["wipeN"]) != 1 {
		t.Fatal("a second wipe ignored the rest")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("wiping moved the player, paid them, or changed their pace")
	}
	row := a.folioRow(id)
	if num(row["wipeAt"])-now() > wipeWait || num(row["wipeAt"])-now() < wipeWait-2000 {
		t.Fatalf("wipe wait %v", num(row["wipeAt"])-now())
	}
}

func TestChartIsNotALamp(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	mount := str(a.player(id)["mount_preview"])
	standAt(a, id, chartX, chartY)
	expectFailure(t, func() { a.setChart(id, "plain") })
	expectFailure(t, func() { a.setChart(id, "yan") })
	if num(a.folioRow(id)["chartN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["faceN"]) != 0 {
		t.Fatal("a rejected chart wrote the cloth, the lamp, or the kite")
	}
	standAt(a, id, lineX, lineY)
	if gameErr(t, func() { a.setChart(id, "sparse") }) != "再走近图架" {
		t.Fatal("the drying line counted as the star chart")
	}
	standAt(a, id, chartX, chartY)
	okRequest(t, a, "/api/chart", token, M{"id": "crescent"})
	spots := a.chartSpots()
	if len(spots) != 1 || str(spots[0]["chartName"]) != "弦月" || str(spots[0]["color"]) != "#efe2c4" {
		t.Fatalf("charts %+v", spots)
	}
	if num(a.folioRow(id)["chartN"]) != 1 || str(a.folioRow(id)["chartId"]) != "crescent" || shownChart(a.live[id].State) != "图" || !sealOn(t, a, id, "star") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "kite") {
		t.Fatal("changing the chart lit the wrong seal")
	}
	expectFailure(t, func() { a.setChart(id, "drum") })
	if str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["gold"]) != gold {
		t.Fatal("the chart rewrote the wardrobe or paid the player")
	}
	if num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["faceN"]) != 0 || len(a.listMail(id)) != 0 {
		t.Fatal("the chart wrote a cloth, a lamp, a kite, or a letter")
	}
}

func TestStarAskIsNotTheSchool(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, starX, starY)
	expectFailure(t, func() { a.askStar(id, "share", "") })
	expectFailure(t, func() { a.askStar(id, "hello", "") })
	if num(a.folioRow(id)["starN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["kiteN"]) != 0 {
		t.Fatal("a rejected question wrote tea, chess, the school, the kite, or the star")
	}
	standAt(a, id, seatX, seatY)
	if gameErr(t, func() { a.askStar(id, "still", "") }) != "再走近问位" {
		t.Fatal("the school counted as the star terrace")
	}
	standAt(a, id, kiteX, kiteY)
	if gameErr(t, func() { a.askStar(id, "still", "") }) != "再走近问位" {
		t.Fatal("the kite field counted as the star terrace")
	}
	standAt(a, id, starX, starY)
	expectFailure(t, func() { a.askStar(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askStar(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["starN"]) != 0 || num(a.folioRow(id2)["starN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/star", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["starN"]) != 1 || num(a.folioRow(id2)["starN"]) != 1 || str(a.folioRow(id)["starLine"]) != "quiet" || shownStar(a.live[id].State) != "星" || shownStar(a.live[id2].State) != "星" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	host := sealOf(t, a, id, "star")
	if !truth(host["open"]) || !markOn(t, host, "ask") || markOn(t, host, "gaze") || !sealOn(t, a, id2, "star") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "school") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "kite") || sealOn(t, a, id, "lamp") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id2)["seatN"]) != 0 || num(a.folioRow(id)["kiteN"]) != 0 || num(a.folioRow(id)["drillN"]) != 0 {
		t.Fatal("the question wrote tea, chess, the school, the kite, or the drill")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("the question moved someone, paid them, or changed their pace")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.plateOf(a.live[id2])) != "" {
		t.Fatal("star ask landed on a name")
	}
}
