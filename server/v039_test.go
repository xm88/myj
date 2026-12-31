// V0.3.9：揉坯、换釉、拂轮、问窑。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊和绣棚没有改。
// 晾巾仍是 V0.3.0 那一条。南灶仍在石阶东边。绣棚仍在东南屋外侧。绣印仍是 V0.3.8 那一枚。窑印只挂在原来的功绩板上。

package main

import (
	"math"
	"testing"
)

func TestKilnLeavesTheOldRules(t *testing.T) {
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
	kiln := obj(body["kiln"])
	if len(objects(obj(kiln["glaze"])["glazes"])) != len(kilnGlazes) {
		t.Fatalf("glaze catalog %+v", kiln["glaze"])
	}
	if len(objects(obj(kiln["ask"])["alone"])) != len(kilnAlone) || len(objects(obj(kiln["ask"])["with"])) != len(kilnTogether) {
		t.Fatalf("kiln lines %+v", kiln["ask"])
	}
	if num(obj(kiln["blank"])["cap"]) != blankCap || num(obj(kiln["glaze"])["cap"]) != glazeCap {
		t.Fatalf("caps %+v", kiln)
	}
	if a.def("items", "kiln_blank") != nil || a.def("items", "kiln_glaze") != nil || a.def("items", "kiln_wheel") != nil {
		t.Fatal("the kiln added an item")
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
		if str(row["id"]) == "kiln" && (truth(row["open"]) || str(row["name"]) != "窑印" || str(row["band"]) != "镇上") {
			t.Fatalf("fresh kiln seal %+v", row)
		}
		if str(row["id"]) == "loom" && str(row["name"]) != "绣印" {
			t.Fatalf("loom seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "stove" && str(row["name"]) != "灶印" {
			t.Fatalf("stove seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "yard" && str(row["name"]) != "院印" {
			t.Fatalf("yard seal was renamed %v", row["name"])
		}
	}
	for _, sid := range want {
		if !got[sid] {
			t.Fatalf("missing seal %s", sid)
		}
	}
	kilnSeal := seals[16]
	for _, pair := range [][2]string{{"blank", "揉坯"}, {"glaze", "换釉"}, {"wheel", "拂轮"}, {"ask", "问窑"}} {
		if markName(t, kilnSeal, pair[0]) != pair[1] || markOn(t, kilnSeal, pair[0]) {
			t.Fatalf("kiln mark %s %+v", pair[0], kilnSeal["marks"])
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("kiln seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "kiln" || str(row["id"]) == "blank" || str(row["id"]) == "glaze" || str(row["id"]) == "wheel" || str(row["name"]) == "窑印" {
			t.Fatal("a kiln seal is a title")
		}
	}
	if lineX != 1040 || lineY != 280 || len(yardCloths) != 3 || str(yardCloths[0]["name"]) != "素巾" {
		t.Fatal("the drying line was renamed or moved")
	}
	if woodX != 400 || woodY != 660 || len(stoveBowls) != 3 || str(stoveBowls[0]["name"]) != "清粥" {
		t.Fatal("the stove was renamed or moved")
	}
	if needleX != 940 || needleY != 774 || len(loomMotifs) != 3 || str(loomMotifs[0]["name"]) != "云纹" {
		t.Fatal("the loom was renamed or moved")
	}
	if stepX != 300 || stepY != 680 {
		t.Fatal("the steps moved")
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{blankX, blankY}, {glazeX, glazeY}, {wheelX, wheelY}, {kilnX, kilnY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("kiln spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("kiln spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("kiln spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("kiln spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("kiln spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("kiln spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("kiln spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("kiln spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hayNear*2 {
				t.Fatalf("kiln spot sits on a crib mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{grindX, grindY}, {sieveX, sieveY}, {quernX, quernY}, {millX, millY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= grindNear*2 {
				t.Fatalf("kiln spot sits on a mill mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{needleX, needleY}, {motifX, motifY}, {frameX, frameY}, {loomX, loomY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= needleNear*2 {
				t.Fatalf("kiln spot sits on a loom mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 220 {
				t.Fatalf("kiln spot sits in a gate hint: %v,%v -> %v", spot[0], spot[1], portal)
			}
			if math.Abs(spot[0]-num(portal["x"])) <= 140 && math.Abs(spot[1]-num(portal["y"])) <= 140 && spot[1] >= num(portal["y"])-8 {
				t.Fatalf("kiln spot would cross a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= blankNear*2 {
				t.Fatalf("kiln spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	loom := obj(body["loom"])
	if len(objects(obj(loom["motif"])["motifs"])) != len(loomMotifs) || len(objects(obj(loom["ask"])["alone"])) != len(loomAlone) {
		t.Fatal("the kiln rewrote the loom catalogs")
	}
	stove := obj(body["stove"])
	if len(objects(obj(stove["bowl"])["bowls"])) != len(stoveBowls) || len(objects(obj(stove["kin"])["alone"])) != len(kinAlone) {
		t.Fatal("the kiln rewrote the stove catalogs")
	}
	yard := obj(body["yard"])
	if len(objects(obj(yard["linen"])["cloths"])) != len(yardCloths) {
		t.Fatal("the kiln rewrote the yard catalogs")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"needleN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["kiln"])["blank"])["sat"]) != 0 || truth(obj(obj(body["kiln"])["blank"])["today"]) {
		t.Fatal("an old folio looked like the kiln had been kneaded")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["needleN"]) != 1 {
		t.Fatal("reading the kiln dropped the old folio")
	}
	if !sealOn(t, a, id, "loom") || !sealOn(t, a, id, "yard") || sealOn(t, a, id, "kiln") {
		t.Fatal("an old needle count no longer lights the loom seal")
	}
	if str(a.player(id)["folio"]) == "{}" {
		t.Fatal("fresh check used the wrong row")
	}
}

func TestBlankIsOnlyTheKiln(t *testing.T) {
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
	expectFailure(t, func() { a.kneadBlank(id) })
	standAt(a, id, blankX, blankY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.kneadBlank(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.kneadBlank(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.kneadBlank(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.kneadBlank(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, squareX, squareY)
	if gameErr(t, func() { a.kneadBlank(id) }) != "再走近坯架" {
		t.Fatal("the square counted as the kiln")
	}
	standAt(a, id, woodX, woodY)
	if gameErr(t, func() { a.kneadBlank(id) }) != "再走近坯架" {
		t.Fatal("the stove counted as the kiln")
	}
	standAt(a, id, needleX, needleY)
	if gameErr(t, func() { a.kneadBlank(id) }) != "再走近坯架" {
		t.Fatal("the loom counted as the kiln")
	}
	standAt(a, id, soilX, soilY)
	if gameErr(t, func() { a.kneadBlank(id) }) != "再走近坯架" {
		t.Fatal("the bed counted as the kiln")
	}
	if num(a.folioRow(id)["blankN"]) != 0 || num(a.folioRow(id)["blankDay"]) == guildDay(now()) || num(a.folioRow(id)["woodN"]) != 0 || num(a.folioRow(id)["needleN"]) != 0 || num(a.folioRow(id)["soilN"]) != 0 {
		t.Fatal("a rejected knead still took today")
	}
	full := []M{}
	for i := 0; i < blankCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("kiln_blanks", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, blankX, blankY)
	expectFailure(t, func() { a.kneadBlank(id) })
	if num(a.folioRow(id)["blankDay"]) == guildDay(now()) || len(a.blankSpots()) != blankCap {
		t.Fatal("a full kiln still took today's blank")
	}
	a.writeYardBoard("kiln_blanks", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/blank", token, M{})
	spots := a.blankSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("blanks %+v want %v,%v", spots, x, y)
	}
	row := sealOf(t, a, id, "kiln")
	if num(a.folioRow(id)["blankN"]) != 1 || shownBlank(a.live[id].State) != "坯" || !truth(row["open"]) || num(row["got"]) != 1 || !markOn(t, row, "blank") || markOn(t, row, "glaze") || markOn(t, row, "wheel") || markOn(t, row, "ask") {
		t.Fatalf("blank %+v seal %+v word=%s", a.folioRow(id), row, shownBlank(a.live[id].State))
	}
	if sealOn(t, a, id, "loom") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "bed") || sealOn(t, a, id, "yard") {
		t.Fatal("kneading lit another seal")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("kiln seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["blanks"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["blank"]) != "坯" || snap["needles"] == nil {
		t.Fatalf("town snap blanks=%v lamps=%v self=%v", snap["blanks"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["blanks"] != nil || snap["glazes"] != nil || snap["needles"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew kiln marks")
	}
	standAt(a, id, blankX, blankY)
	expectFailure(t, func() { a.kneadBlank(id) })
	if len(a.blankSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second knead changed the bag or the kiln")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook || str(a.player(id)["mount_preview"]) != mount {
		t.Fatal("blank wrote the hearth, the daybook, or the mount")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["needleN"]) != 0 || num(a.folioRow(id)["woodN"]) != 0 || num(a.folioRow(id)["soilN"]) != 0 {
		t.Fatal("blank wrote the lane, the tea, the loom, the stove, or the bed")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("blank moved the player")
	}
	saved := a.folioRow(id)
	saved["blankDay"] = guildDay(now()) - 1
	a.writeFolio(id, saved)
	a.writeYardBoard("kiln_blanks", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.kneadBlank(id)
	spots = a.blankSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old blanks %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("blank changed gold, speed, or attack")
	}
}

func TestWheelDoesNotChangeTheStove(t *testing.T) {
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
	if gameErr(t, func() { a.brushWheel(id) }) != "再走近轮台" {
		t.Fatal("the stove counted as the kiln")
	}
	standAt(a, id, frameX, frameY)
	if gameErr(t, func() { a.brushWheel(id) }) != "再走近轮台" {
		t.Fatal("the loom counted as the kiln")
	}
	standAt(a, id, stepX, stepY)
	if gameErr(t, func() { a.brushWheel(id) }) != "再走近轮台" {
		t.Fatal("the steps counted as the kiln")
	}
	if num(a.folioRow(id)["wheelN"]) != 0 || num(a.folioRow(id)["sootN"]) != 0 || num(a.folioRow(id)["frameN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 {
		t.Fatal("a rejected brush wrote the stove, the loom, the steps, or the kiln")
	}
	standAt(a, id, wheelX, wheelY)
	okRequest(t, a, "/api/wheel", token, M{})
	if num(a.folioRow(id)["wheelN"]) != 1 || shownWheel(a.live[id].State) != "轮" || !sealOn(t, a, id, "kiln") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "loom") || sealOn(t, a, id, "yard") {
		t.Fatalf("wheel %+v word=%s", a.folioRow(id), shownWheel(a.live[id].State))
	}
	expectFailure(t, func() { a.brushWheel(id) })
	if num(a.folioRow(id)["wheelN"]) != 1 || num(a.folioRow(id)["sootAt"]) != 0 || num(a.folioRow(id)["frameAt"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("the kiln rewrote the stove, the loom, the steps, or the rod")
	}
	snap := a.snapshot(a.live[id], now())
	if str(obj(snap["self"])["wheel"]) != "轮" || snap["lamps"] != nil || str(a.weather["id"]) != weather || js(veilCatalog) != veils {
		t.Fatal("the kiln rewrote the sky or the lamps")
	}
	row := a.folioRow(id)
	row["wheelAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["wheelAt"] = now() - 1
	a.brushWheel(id)
	if num(a.folioRow(id)["wheelN"]) != 2 || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("brushing again changed gold or exp")
	}
	if num(a.folioRow(id)["blankN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["sootN"]) != 0 || num(a.folioRow(id)["qinN"]) != 0 {
		t.Fatal("the kiln wrote the blank, the tea, the stove, or the qin")
	}
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatalf("the kiln halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
}

func TestGlazeIsNotCloth(t *testing.T) {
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
	if gameErr(t, func() { a.setGlaze(id, "qing") }) != "再走近釉案" {
		t.Fatal("the drying line counted as the kiln")
	}
	standAt(a, id, motifX, motifY)
	if gameErr(t, func() { a.setGlaze(id, "qing") }) != "再走近釉案" {
		t.Fatal("the motif counted as the kiln")
	}
	standAt(a, id, bowlX, bowlY)
	if gameErr(t, func() { a.setGlaze(id, "qing") }) != "再走近釉案" {
		t.Fatal("the porridge counted as the kiln")
	}
	standAt(a, id, glazeX, glazeY)
	expectFailure(t, func() { a.setGlaze(id, "plain") })
	if num(a.folioRow(id)["glazeN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["motifN"]) != 0 || num(a.folioRow(id)["bowlN"]) != 0 {
		t.Fatal("a rejected glaze wrote the cloth, the motif, the porridge, or the kiln")
	}
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/glaze", token, M{"id": "ash"})
	spots := a.glazeSpots()
	if len(spots) != 1 || str(spots[0]["glaze"]) != "ash" || str(spots[0]["glazeName"]) != "灰釉" || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("glazes %+v", spots)
	}
	if num(a.folioRow(id)["glazeN"]) != 1 || str(a.folioRow(id)["glazeId"]) != "ash" || shownGlaze(a.live[id].State) != "釉" || !sealOn(t, a, id, "kiln") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "loom") || sealOn(t, a, id, "stove") {
		t.Fatalf("glaze %+v word=%s", a.folioRow(id), shownGlaze(a.live[id].State))
	}
	expectFailure(t, func() { a.setGlaze(id, "shi") })
	if len(a.glazeSpots()) != 1 || len(a.linenSpots()) != 0 || len(a.motifSpots()) != 0 || len(a.bowlSpots()) != 0 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["looks"]) != looks || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["gold"]) != gold || num(a.track(id, "life:cook")["exp"]) != cook {
		t.Fatal("a glaze entered the bag, the wardrobe, the line, the loom, the stove, the purse, or the cook skill")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["motifN"]) != 0 || num(a.folioRow(id)["blankN"]) != 0 {
		t.Fatal("the glaze wrote the tea, the cloth, the motif, or the blank")
	}
	full := []M{}
	for i := 0; i < glazeCap; i++ {
		full = append(full, M{"name": "满", "glaze": "qing", "x": 1, "y": float64(i)})
	}
	row := a.folioRow(id)
	row["glazeDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("kiln_glazes", M{"day": guildDay(now()), "rows": full})
	expectFailure(t, func() { a.setGlaze(id, "shi") })
	if num(a.folioRow(id)["glazeDay"]) == guildDay(now()) || len(a.glazeSpots()) != glazeCap {
		t.Fatal("a full kiln still took today's glaze")
	}
}

func TestKilnAskIsNotTheLoom(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, kilnX, kilnY)
	expectFailure(t, func() { a.askKiln(id, "share", "") })
	expectFailure(t, func() { a.askKiln(id, "hello", "") })
	if num(a.folioRow(id)["kilnN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["loomN"]) != 0 || num(a.folioRow(id)["kinN"]) != 0 || num(a.folioRow(id)["millN"]) != 0 {
		t.Fatal("a rejected question wrote tea, chess, the loom, the stove, the mill, or the kiln")
	}
	standAt(a, id, loomX, loomY)
	if gameErr(t, func() { a.askKiln(id, "still", "") }) != "再走近问位" {
		t.Fatal("the loom counted as the kiln")
	}
	standAt(a, id, kinX, kinY)
	if gameErr(t, func() { a.askKiln(id, "still", "") }) != "再走近问位" {
		t.Fatal("the stove counted as the kiln")
	}
	standAt(a, id, kilnX, kilnY)
	expectFailure(t, func() { a.askKiln(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askKiln(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["kilnN"]) != 0 || num(a.folioRow(id2)["kilnN"]) != 0 || num(a.folioRow(id)["loomN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/kiln", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["kilnN"]) != 1 || num(a.folioRow(id2)["kilnN"]) != 1 || str(a.folioRow(id)["kilnLine"]) != "quiet" || shownKiln(a.live[id].State) != "窑" || shownKiln(a.live[id2].State) != "窑" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	host := sealOf(t, a, id, "kiln")
	if !truth(host["open"]) || !markOn(t, host, "ask") || markOn(t, host, "blank") || !sealOn(t, a, id2, "kiln") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "loom") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "stove") || sealOn(t, a, id, "yard") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["loomN"]) != 0 || num(a.folioRow(id2)["loomN"]) != 0 || num(a.folioRow(id)["kinN"]) != 0 {
		t.Fatal("the question wrote tea, chess, the loom, or the stove")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("the question moved someone, paid them, or changed their pace")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.plateOf(a.live[id2])) != "" {
		t.Fatal("kiln ask landed on a name")
	}
}
