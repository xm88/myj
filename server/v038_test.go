// V0.3.8：穿针、换样、拂架、问绣。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾、南灶、槽棚和磨坊没有改。
// 晾巾仍是 V0.3.0 那一条。贴笺仍在东南屋西墙。问句仍在东南屋北面。磨印仍是 V0.3.6 那一枚。绣印只挂在原来的功绩板上。

package main

import (
	"math"
	"testing"
)

func TestLoomLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.5.0" || str(cfg["version"]) != "0.5.0" || len(objects(cfg["veils"])) != len(veilCatalog) {
		t.Fatalf("version health=%v config=%v veils=%v", health["version"], cfg["version"], cfg["veils"])
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	loom := obj(body["loom"])
	if len(objects(obj(loom["motif"])["motifs"])) != len(loomMotifs) {
		t.Fatalf("motif catalog %+v", loom["motif"])
	}
	if len(objects(obj(loom["ask"])["alone"])) != len(loomAlone) || len(objects(obj(loom["ask"])["with"])) != len(loomTogether) {
		t.Fatalf("loom lines %+v", loom["ask"])
	}
	if num(obj(loom["needle"])["cap"]) != needleCap || num(obj(loom["motif"])["cap"]) != motifCap {
		t.Fatalf("caps %+v", loom)
	}
	if a.def("items", "loom_needle") != nil || a.def("items", "loom_motif") != nil || a.def("items", "loom_frame") != nil {
		t.Fatal("the loom added an item")
	}
	seals := objects(body["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	want := []string{"dew", "visit", "shore", "path", "wave", "idle", "tea", "lane", "yard", "niche", "bed", "hall", "stove", "crib", "mill", "loom", "kiln", "brew", "pair", "anvil", "gilt", "school", "kite", "star", "wine", "fan", "flora", "parasol", "pastry", "sugar", "knot", "lamp", "pin", "look", "friend"}
	got := map[string]bool{}
	for i, row := range seals {
		got[str(row["id"])] = true
		if str(row["id"]) != want[i] {
			t.Fatalf("seal order %d %+v", i, row)
		}
		if str(row["id"]) == "loom" && (truth(row["open"]) || str(row["name"]) != "绣印" || str(row["band"]) != "镇上") {
			t.Fatalf("fresh loom seal %+v", row)
		}
		if str(row["id"]) == "mill" && str(row["name"]) != "磨印" {
			t.Fatalf("mill seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "yard" && str(row["name"]) != "院印" {
			t.Fatalf("yard seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "hall" && str(row["name"]) != "塾印" {
			t.Fatalf("hall seal was renamed %v", row["name"])
		}
	}
	for _, sid := range want {
		if !got[sid] {
			t.Fatalf("missing seal %s", sid)
		}
	}
	loomSeal := seals[15]
	for _, pair := range [][2]string{{"needle", "穿针"}, {"motif", "换样"}, {"frame", "拂架"}, {"ask", "问绣"}} {
		if markName(t, loomSeal, pair[0]) != pair[1] || markOn(t, loomSeal, pair[0]) {
			t.Fatalf("loom mark %s %+v", pair[0], loomSeal["marks"])
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("loom seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "loom" || str(row["id"]) == "needle" || str(row["id"]) == "motif" || str(row["id"]) == "frame" || str(row["name"]) == "绣印" {
			t.Fatal("a loom seal is a title")
		}
	}
	if lineX != 1040 || lineY != 280 || len(yardCloths) != 3 || str(yardCloths[0]["name"]) != "素巾" {
		t.Fatal("the drying line was renamed or moved")
	}
	if wallX != 880 || wallY != 680 {
		t.Fatal("the wall slip moved")
	}
	if sayX != 1000 || sayY != 540 {
		t.Fatal("the study ask spot moved")
	}
	if grindX != 848 || grindY != 260 || len(millSieves) != 3 || str(millSieves[0]["name"]) != "荞箩" {
		t.Fatal("the mill was renamed or moved")
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{needleX, needleY}, {motifX, motifY}, {frameX, frameY}, {loomX, loomY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("loom spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("loom spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("loom spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("loom spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("loom spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("loom spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("loom spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("loom spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hayNear*2 {
				t.Fatalf("loom spot sits on a crib mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{grindX, grindY}, {sieveX, sieveY}, {quernX, quernY}, {millX, millY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= grindNear*2 {
				t.Fatalf("loom spot sits on a mill mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 90 {
				t.Fatalf("loom spot sits on a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= needleNear*2 {
				t.Fatalf("loom spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	mill := obj(body["mill"])
	if len(objects(obj(mill["sieve"])["sieves"])) != len(millSieves) || len(objects(obj(mill["ask"])["alone"])) != len(millAlone) {
		t.Fatal("the loom rewrote the mill catalogs")
	}
	yard := obj(body["yard"])
	if len(objects(obj(yard["linen"])["cloths"])) != len(yardCloths) || len(objects(obj(yard["slip"])["lines"])) != len(yardSlips) {
		t.Fatal("the loom rewrote the yard catalogs")
	}
	hall := obj(body["hall"])
	if len(objects(obj(hall["say"])["alone"])) != len(sayAlone) {
		t.Fatal("the loom rewrote the hall catalogs")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"grindN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["loom"])["needle"])["sat"]) != 0 || truth(obj(obj(body["loom"])["needle"])["today"]) {
		t.Fatal("an old folio looked like the loom had been threaded")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["grindN"]) != 1 {
		t.Fatal("reading the loom dropped the old folio")
	}
	if !sealOn(t, a, id, "mill") || !sealOn(t, a, id, "yard") || sealOn(t, a, id, "loom") {
		t.Fatal("an old grind count no longer lights the mill seal")
	}
	if str(a.player(id)["folio"]) == "{}" {
		t.Fatal("fresh check used the wrong row")
	}
}

func TestNeedleIsOnlyTheLoom(t *testing.T) {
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
	expectFailure(t, func() { a.threadNeedle(id) })
	standAt(a, id, needleX, needleY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.threadNeedle(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.threadNeedle(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.threadNeedle(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.threadNeedle(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, squareX, squareY)
	if gameErr(t, func() { a.threadNeedle(id) }) != "再走近针架" {
		t.Fatal("the square counted as the loom")
	}
	standAt(a, id, wallX, wallY)
	if gameErr(t, func() { a.threadNeedle(id) }) != "再走近针架" {
		t.Fatal("the wall slip counted as the loom")
	}
	standAt(a, id, grindX, grindY)
	if gameErr(t, func() { a.threadNeedle(id) }) != "再走近针架" {
		t.Fatal("the mill counted as the loom")
	}
	if num(a.folioRow(id)["needleN"]) != 0 || num(a.folioRow(id)["needleDay"]) == guildDay(now()) || num(a.folioRow(id)["slipN"]) != 0 || num(a.folioRow(id)["grindN"]) != 0 {
		t.Fatal("a rejected thread still took today")
	}
	full := []M{}
	for i := 0; i < needleCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("loom_needles", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, needleX, needleY)
	expectFailure(t, func() { a.threadNeedle(id) })
	if num(a.folioRow(id)["needleDay"]) == guildDay(now()) || len(a.needleSpots()) != needleCap {
		t.Fatal("a full loom still took today's needle")
	}
	a.writeYardBoard("loom_needles", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/needle", token, M{})
	spots := a.needleSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("needles %+v want %v,%v", spots, x, y)
	}
	row := sealOf(t, a, id, "loom")
	if num(a.folioRow(id)["needleN"]) != 1 || shownNeedle(a.live[id].State) != "针" || !truth(row["open"]) || num(row["got"]) != 1 || !markOn(t, row, "needle") || markOn(t, row, "motif") || markOn(t, row, "frame") || markOn(t, row, "ask") {
		t.Fatalf("needle %+v seal %+v word=%s", a.folioRow(id), row, shownNeedle(a.live[id].State))
	}
	if sealOn(t, a, id, "mill") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "hall") || sealOn(t, a, id, "stove") {
		t.Fatal("threading lit another seal")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("loom seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["needles"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["needle"]) != "针" || snap["grinds"] == nil {
		t.Fatalf("town snap needles=%v lamps=%v self=%v", snap["needles"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["needles"] != nil || snap["motifs"] != nil || snap["grinds"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew loom marks")
	}
	standAt(a, id, needleX, needleY)
	expectFailure(t, func() { a.threadNeedle(id) })
	if len(a.needleSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second thread changed the bag or the loom")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook || str(a.player(id)["mount_preview"]) != mount {
		t.Fatal("needle wrote the hearth, the daybook, or the mount")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["grindN"]) != 0 || num(a.folioRow(id)["slipN"]) != 0 || num(a.folioRow(id)["sheetN"]) != 0 {
		t.Fatal("needle wrote the lane, the tea, the mill, the slip, or the hall")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("needle moved the player")
	}
	saved := a.folioRow(id)
	saved["needleDay"] = guildDay(now()) - 1
	a.writeFolio(id, saved)
	a.writeYardBoard("loom_needles", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.threadNeedle(id)
	spots = a.needleSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old needles %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("needle changed gold, speed, or attack")
	}
}

func TestFrameDoesNotChangeTheMill(t *testing.T) {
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
	standAt(a, id, quernX, quernY)
	if gameErr(t, func() { a.brushFrame(id) }) != "再走近绣架" {
		t.Fatal("the mill counted as the loom")
	}
	standAt(a, id, sootX, sootY)
	if gameErr(t, func() { a.brushFrame(id) }) != "再走近绣架" {
		t.Fatal("the stove counted as the loom")
	}
	standAt(a, id, deskX, deskY)
	if gameErr(t, func() { a.brushFrame(id) }) != "再走近绣架" {
		t.Fatal("the desk counted as the loom")
	}
	if num(a.folioRow(id)["frameN"]) != 0 || num(a.folioRow(id)["quernN"]) != 0 || num(a.folioRow(id)["sootN"]) != 0 || num(a.folioRow(id)["deskN"]) != 0 {
		t.Fatal("a rejected brush wrote the mill, the stove, the desk, or the loom")
	}
	standAt(a, id, frameX, frameY)
	okRequest(t, a, "/api/frame", token, M{})
	if num(a.folioRow(id)["frameN"]) != 1 || shownFrame(a.live[id].State) != "架" || !sealOn(t, a, id, "loom") || sealOn(t, a, id, "mill") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "hall") {
		t.Fatalf("frame %+v word=%s", a.folioRow(id), shownFrame(a.live[id].State))
	}
	expectFailure(t, func() { a.brushFrame(id) })
	if num(a.folioRow(id)["frameN"]) != 1 || num(a.folioRow(id)["quernAt"]) != 0 || num(a.folioRow(id)["sootAt"]) != 0 || num(a.folioRow(id)["deskAt"]) != 0 || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("the loom rewrote the mill, the stove, the desk, or the rod")
	}
	snap := a.snapshot(a.live[id], now())
	if str(obj(snap["self"])["frame"]) != "架" || snap["lamps"] != nil || str(a.weather["id"]) != weather || js(veilCatalog) != veils {
		t.Fatal("the loom rewrote the sky or the lamps")
	}
	row := a.folioRow(id)
	row["frameAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["frameAt"] = now() - 1
	a.brushFrame(id)
	if num(a.folioRow(id)["frameN"]) != 2 || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("brushing again changed gold or exp")
	}
	if num(a.folioRow(id)["needleN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["quernN"]) != 0 || num(a.folioRow(id)["qinN"]) != 0 {
		t.Fatal("the loom wrote the needle, the tea, the mill, or the qin")
	}
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatalf("the loom halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
}

func TestMotifIsNotCloth(t *testing.T) {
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
	standAt(a, id, lineX, lineY)
	if gameErr(t, func() { a.setMotif(id, "yun") }) != "再走近纹案" {
		t.Fatal("the drying line counted as the loom")
	}
	standAt(a, id, sheetX, sheetY)
	if gameErr(t, func() { a.setMotif(id, "yun") }) != "再走近纹案" {
		t.Fatal("the paper counted as the loom")
	}
	standAt(a, id, sieveX, sieveY)
	if gameErr(t, func() { a.setMotif(id, "yun") }) != "再走近纹案" {
		t.Fatal("the sieve counted as the loom")
	}
	standAt(a, id, motifX, motifY)
	expectFailure(t, func() { a.setMotif(id, "plain") })
	if num(a.folioRow(id)["motifN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["sheetN"]) != 0 || num(a.folioRow(id)["sieveN"]) != 0 {
		t.Fatal("a rejected motif wrote the cloth, the paper, the sieve, or the loom")
	}
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/motif", token, M{"id": "hui"})
	spots := a.motifSpots()
	if len(spots) != 1 || str(spots[0]["motif"]) != "hui" || str(spots[0]["motifName"]) != "回纹" || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("motifs %+v", spots)
	}
	if num(a.folioRow(id)["motifN"]) != 1 || str(a.folioRow(id)["motifId"]) != "hui" || shownMotif(a.live[id].State) != "纹" || !sealOn(t, a, id, "loom") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "mill") || sealOn(t, a, id, "hall") {
		t.Fatalf("motif %+v word=%s", a.folioRow(id), shownMotif(a.live[id].State))
	}
	expectFailure(t, func() { a.setMotif(id, "ling") })
	if len(a.motifSpots()) != 1 || len(a.linenSpots()) != 0 || len(a.sheetSpots()) != 0 || len(a.sieveSpots()) != 0 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["looks"]) != looks || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["gold"]) != gold || num(a.track(id, "life:cook")["exp"]) != cook {
		t.Fatal("a motif entered the bag, the wardrobe, the line, the study, the mill, the purse, or the cook skill")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["sheetN"]) != 0 || num(a.folioRow(id)["needleN"]) != 0 {
		t.Fatal("the motif wrote the tea, the cloth, the paper, or the needle")
	}
	full := []M{}
	for i := 0; i < motifCap; i++ {
		full = append(full, M{"name": "满", "motif": "yun", "x": 1, "y": float64(i)})
	}
	row := a.folioRow(id)
	row["motifDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("loom_motifs", M{"day": guildDay(now()), "rows": full})
	expectFailure(t, func() { a.setMotif(id, "ling") })
	if num(a.folioRow(id)["motifDay"]) == guildDay(now()) || len(a.motifSpots()) != motifCap {
		t.Fatal("a full loom still took today's motif")
	}
}

func TestLoomAskIsNotTheMill(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, loomX, loomY)
	expectFailure(t, func() { a.askLoom(id, "share", "") })
	expectFailure(t, func() { a.askLoom(id, "hello", "") })
	if num(a.folioRow(id)["loomN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["millN"]) != 0 || num(a.folioRow(id)["sayN"]) != 0 || num(a.folioRow(id)["kinN"]) != 0 {
		t.Fatal("a rejected question wrote tea, chess, the mill, the hall, the stove, or the loom")
	}
	standAt(a, id, millX, millY)
	if gameErr(t, func() { a.askLoom(id, "still", "") }) != "再走近问位" {
		t.Fatal("the mill counted as the loom")
	}
	standAt(a, id, sayX, sayY)
	if gameErr(t, func() { a.askLoom(id, "still", "") }) != "再走近问位" {
		t.Fatal("the study counted as the loom")
	}
	standAt(a, id, loomX, loomY)
	expectFailure(t, func() { a.askLoom(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askLoom(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["loomN"]) != 0 || num(a.folioRow(id2)["loomN"]) != 0 || num(a.folioRow(id)["millN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/loom", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["loomN"]) != 1 || num(a.folioRow(id2)["loomN"]) != 1 || str(a.folioRow(id)["loomLine"]) != "quiet" || shownLoom(a.live[id].State) != "绣" || shownLoom(a.live[id2].State) != "绣" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	host := sealOf(t, a, id, "loom")
	if !truth(host["open"]) || !markOn(t, host, "ask") || markOn(t, host, "needle") || !sealOn(t, a, id2, "loom") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "mill") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "hall") || sealOn(t, a, id, "yard") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["millN"]) != 0 || num(a.folioRow(id2)["millN"]) != 0 || num(a.folioRow(id)["sayN"]) != 0 {
		t.Fatal("the question wrote tea, chess, the mill, or the hall")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("the question moved someone, paid them, or changed their pace")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.plateOf(a.live[id2])) != "" {
		t.Fatal("loom ask landed on a name")
	}
}
