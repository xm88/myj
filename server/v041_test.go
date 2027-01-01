// V0.4.1：拜师、师门技能、师门任务。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚和北坪没有改。
// 心法仍按原来的栏记。引路仍是路谊。称谓仍是原来那一挂。扫阶、喂雀和贴笺仍在原来的地方。
// 师印只挂在原来的功绩板上，不进称谓。

package main

import (
	"math"
	"testing"
)

func TestSchoolLeavesTheOldRules(t *testing.T) {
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
	school := obj(body["school"])
	if len(objects(obj(school["drill"])["drills"])) != len(schoolDrills) || len(objects(obj(school["errand"])["errands"])) != len(schoolErrands) {
		t.Fatalf("school catalog %+v", school)
	}
	if num(obj(school["seat"])["cap"]) != seatCap || num(obj(school["drill"])["cap"]) != drillCap {
		t.Fatalf("caps %+v", school)
	}
	if truth(obj(school["seat"])["done"]) || str(obj(school["seat"])["note"]) != "" {
		t.Fatal("a fresh seat looked bowed")
	}
	if a.def("items", "school_seat") != nil || a.def("items", "school_drill") != nil || a.def("items", "school_errand") != nil {
		t.Fatal("the school added an item")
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
		if str(row["id"]) == "school" && (truth(row["open"]) || str(row["name"]) != "师印" || str(row["band"]) != "镇上") {
			t.Fatalf("fresh school seal %+v", row)
		}
		if str(row["id"]) == "gilt" && str(row["name"]) != "金印" {
			t.Fatalf("gilt seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "path" && str(row["name"]) != "路印" {
			t.Fatalf("path seal was renamed %v", row["name"])
		}
	}
	for _, pair := range [][2]string{{"seat", "拜师"}, {"drill", "师门技能"}, {"errand", "师门任务"}} {
		seal := sealOf(t, a, id, "school")
		if markName(t, seal, pair[0]) != pair[1] || markOn(t, seal, pair[0]) || truth(seal["open"]) {
			t.Fatalf("school mark %s %+v", pair[0], seal)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("the school seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "school" || str(row["id"]) == "seat" || str(row["name"]) == "师印" || str(row["name"]) == "拜师" {
			t.Fatal("a school seal is a title")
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
	if brewX != 552 || brewY != 307 || len(ridgePairs) != 3 || str(ridgePairs[0]["name"]) != "并坐" {
		t.Fatal("the ridge was renamed or moved")
	}
	if len(titleCatalog) == 0 || str(titleCatalog[0]["name"]) == "" {
		t.Fatal("titles were cleared")
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{seatX, seatY}, {drillX, drillY}, {errandX, errandY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("school spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("school spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("school spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("school spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("school spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("school spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("school spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("school spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hayNear*2 {
				t.Fatalf("school spot sits on a crib mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{grindX, grindY}, {sieveX, sieveY}, {quernX, quernY}, {millX, millY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= grindNear*2 {
				t.Fatalf("school spot sits on a mill mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{needleX, needleY}, {motifX, motifY}, {frameX, frameY}, {loomX, loomY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= needleNear*2 {
				t.Fatalf("school spot sits on a loom mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{blankX, blankY}, {glazeX, glazeY}, {wheelX, wheelY}, {kilnX, kilnY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= blankNear*2 {
				t.Fatalf("school spot sits on a kiln mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{brewX, brewY}, {pairX, pairY}, {anvilX, anvilY}, {giltX, giltY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= brewNear*2 {
				t.Fatalf("school spot sits on a ridge mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 220 {
				t.Fatalf("school spot sits in a gate hint: %v,%v -> %v", spot[0], spot[1], portal)
			}
			if math.Abs(spot[0]-num(portal["x"])) <= 140 && math.Abs(spot[1]-num(portal["y"])) <= 140 && spot[1] >= num(portal["y"])-8 {
				t.Fatalf("school spot would cross a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= seatNear*2 {
				t.Fatalf("school spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	ridge := obj(body["ridge"])
	if len(objects(obj(ridge["pair"])["pairs"])) != len(ridgePairs) || len(objects(obj(ridge["ask"])["alone"])) != len(giltAlone) {
		t.Fatal("the school rewrote the ridge catalogs")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"giltN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if truth(obj(obj(body["school"])["seat"])["done"]) || num(obj(obj(body["school"])["drill"])["sat"]) != 0 || num(obj(obj(body["school"])["errand"])["sat"]) != 0 {
		t.Fatal("an old folio looked like the school had been used")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["giltN"]) != 1 {
		t.Fatal("reading the school dropped the old folio")
	}
	if !sealOn(t, a, id, "gilt") || !sealOn(t, a, id, "yard") || sealOn(t, a, id, "school") {
		t.Fatal("an old gilt count no longer lights the gilt seal")
	}
}

func TestSeatIsNotATitle(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	def := num(a.live[id].Stats["def"])
	hp := num(a.live[id].Stats["maxHp"])
	hearth := str(a.player(id)["hearth"])
	daybook := str(a.player(id)["daybook"])
	title := str(a.player(id)["title_id"])
	a.live[id].State["mapId"] = "wild_greenleaf"
	expectFailure(t, func() { a.bowSeat(id) })
	standAt(a, id, seatX, seatY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.bowSeat(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.bowSeat(id) })
	a.live[id].State["safe"] = false
	standAt(a, id, squareX, squareY)
	if gameErr(t, func() { a.bowSeat(id) }) != "再走近师席" {
		t.Fatal("the square counted as the seat")
	}
	standAt(a, id, greetX, greetY)
	if gameErr(t, func() { a.bowSeat(id) }) != "再走近师席" {
		t.Fatal("the niche counted as the seat")
	}
	standAt(a, id, grindX, grindY)
	if gameErr(t, func() { a.bowSeat(id) }) != "再走近师席" {
		t.Fatal("the mill counted as the seat")
	}
	standAt(a, id, giltX, giltY)
	if gameErr(t, func() { a.bowSeat(id) }) != "再走近师席" {
		t.Fatal("the ridge counted as the seat")
	}
	if num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["drillN"]) != 0 || num(a.folioRow(id)["giltN"]) != 0 {
		t.Fatal("a rejected bow still counted")
	}
	full := []M{}
	for i := 0; i < seatCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("school_seats", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, seatX, seatY)
	expectFailure(t, func() { a.bowSeat(id) })
	if num(a.folioRow(id)["seatN"]) != 0 || len(a.seatSpots()) != seatCap {
		t.Fatal("a full seat still took the bow")
	}
	a.writeYardBoard("school_seats", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/seat", token, M{})
	spots := a.seatSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("seats %+v want %v,%v", spots, x, y)
	}
	row := sealOf(t, a, id, "school")
	if num(a.folioRow(id)["seatN"]) != 1 || shownSeat(a.live[id].State) != "师" || !truth(row["open"]) || num(row["got"]) != 1 || !markOn(t, row, "seat") || markOn(t, row, "drill") || markOn(t, row, "errand") {
		t.Fatalf("seat %+v seal %+v word=%s", a.folioRow(id), row, shownSeat(a.live[id].State))
	}
	if str(obj(obj(a.profile(id)["school"])["seat"])["note"]) != "师席已拜" {
		t.Fatal("the name card did not keep the seat")
	}
	if sealOn(t, a, id, "gilt") || sealOn(t, a, id, "path") || sealOn(t, a, id, "niche") || sealOn(t, a, id, "idle") {
		t.Fatal("bowing lit another seal")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != title {
		t.Fatal("the seat landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["seats"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["seat"]) != "师" || snap["brews"] == nil {
		t.Fatalf("town snap seats=%v lamps=%v self=%v", snap["seats"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["seats"] != nil || snap["drills"] != nil || snap["brews"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew school marks")
	}
	standAt(a, id, seatX, seatY)
	expectFailure(t, func() { a.bowSeat(id) })
	if len(a.seatSpots()) != 1 || num(a.folioRow(id)["seatN"]) != 1 || len(a.listMail(id)) != 0 {
		t.Fatal("a second bow changed the seat")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook {
		t.Fatal("the seat wrote the hearth or the daybook")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["giltN"]) != 0 {
		t.Fatal("the seat wrote the lane, the tea, or the ridge")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("the seat moved the player")
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk || num(a.live[id].Stats["def"]) != def || num(a.live[id].Stats["maxHp"]) != hp {
		t.Fatal("the seat changed gold, speed, attack, defense, or health")
	}
	if a.trailBond(id) != 0 {
		t.Fatal("the seat opened a trail")
	}
}

func TestDrillDoesNotRetune(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	coef := num(a.def("skills", "ss_bash")["coefficient"])
	load := str(a.player(id)["skill_loadout"])
	manual := str(a.player(id)["manual"])
	weapon := str(a.player(id)["weapon_type"])
	wexp := num(a.track(id, "weapon:"+weapon)["exp"])
	craft := num(a.track(id, "life:craft")["exp"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	def := num(a.live[id].Stats["def"])
	hp := num(a.live[id].Stats["maxHp"])
	mp := num(a.live[id].Stats["maxMp"])
	standAt(a, id, drillX, drillY)
	if gameErr(t, func() { a.practiceDrill(id, "breath") }) != "先拜师" {
		t.Fatal("a drill was kept before the seat")
	}
	if num(a.folioRow(id)["drillN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 {
		t.Fatal("a rejected drill still counted")
	}
	expectFailure(t, func() { a.practiceDrill(id, "slash") })
	standAt(a, id, seatX, seatY)
	a.bowSeat(id)
	standAt(a, id, inkX, inkY)
	if gameErr(t, func() { a.practiceDrill(id, "breath") }) != "再走近记技的席" {
		t.Fatal("the study counted as the drill")
	}
	standAt(a, id, drillX, drillY)
	okRequest(t, a, "/api/drill", token, M{"id": "star"})
	if num(a.folioRow(id)["drillN"]) != 1 || str(a.folioRow(id)["drillId"]) != "star" || shownDrill(a.live[id].State) != "技" || !markOn(t, sealOf(t, a, id, "school"), "drill") {
		t.Fatalf("drill %+v word=%s", a.folioRow(id), shownDrill(a.live[id].State))
	}
	drills := a.drillSpots()
	if len(drills) != 1 || str(drills[0]["drillName"]) != "记星" {
		t.Fatalf("drills %+v", drills)
	}
	expectFailure(t, func() { a.practiceDrill(id, "hand") })
	if num(a.folioRow(id)["drillN"]) != 1 || str(a.player(id)["skill_loadout"]) != load || str(a.player(id)["manual"]) != manual {
		t.Fatal("the drill rewrote the skill bar or the manual")
	}
	if num(a.def("skills", "ss_bash")["coefficient"]) != coef || num(a.track(id, "weapon:"+weapon)["exp"]) != wexp || num(a.track(id, "life:craft")["exp"]) != craft {
		t.Fatal("the drill retuned a coefficient or a life skill")
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk || num(a.live[id].Stats["def"]) != def || num(a.live[id].Stats["maxHp"]) != hp || num(a.live[id].Stats["maxMp"]) != mp {
		t.Fatal("the drill changed gold or combat numbers")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("the drill landed on the name")
	}
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed {
		t.Fatalf("the drill halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
}

func TestErrandUsesTheTownLoops(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	exp := num(a.player(id)["exp"])
	speed := num(a.live[id].Stats["speed"])
	daybook := str(a.player(id)["daybook"])
	quests := js(a.rows("SELECT quest_id,status,progress FROM player_quests WHERE player_id=? ORDER BY quest_id", id))
	standAt(a, id, errandX, errandY)
	if gameErr(t, func() { a.runErrand(id, "sweep", "take") }) != "先拜师" {
		t.Fatal("an errand was taken before the seat")
	}
	expectFailure(t, func() { a.runErrand(id, "mine", "take") })
	expectFailure(t, func() { a.runErrand(id, "sweep", "keep") })
	if num(a.folioRow(id)["errandN"]) != 0 || num(a.folioRow(id)["errandDay"]) == guildDay(now()) || num(a.folioRow(id)["sweepN"]) != 0 {
		t.Fatal("a rejected errand wrote the sweep or the school")
	}
	standAt(a, id, seatX, seatY)
	a.bowSeat(id)
	standAt(a, id, stepX, stepY)
	a.sweepSteps(id)
	if num(a.folioRow(id)["sweepN"]) != 1 || num(a.folioRow(id)["errandN"]) != 0 || num(a.folioRow(id)["errandDay"]) == guildDay(now()) {
		t.Fatal("sweeping counted as the school errand")
	}
	standAt(a, id, squareX, squareY)
	if gameErr(t, func() { a.runErrand(id, "sweep", "take") }) != "再走近交差的席" {
		t.Fatal("the square counted as the errand seat")
	}
	standAt(a, id, errandX, errandY)
	if gameErr(t, func() { a.runErrand(id, "sweep", "hand") }) != "先领一件" {
		t.Fatal("an errand was handed in before it was taken")
	}
	okRequest(t, a, "/api/errand", token, M{"id": "bird", "act": "take"})
	if num(a.folioRow(id)["errandDay"]) != guildDay(now()) || str(a.folioRow(id)["errandId"]) != "bird" || num(a.folioRow(id)["errandN"]) != 0 || num(a.folioRow(id)["birdN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 1 {
		t.Fatalf("take %+v", a.folioRow(id))
	}
	expectFailure(t, func() { a.runErrand(id, "sweep", "take") })
	if gameErr(t, func() { a.runErrand(id, "sweep", "hand") }) != "领的不是这一件" {
		t.Fatal("a different errand was accepted at the hand-in")
	}
	if gameErr(t, func() { a.runErrand(id, "bird", "hand") }) != "先去喂雀" {
		t.Fatal("the sweep stood in for the birds")
	}
	if num(a.folioRow(id)["errandN"]) != 0 || num(a.folioRow(id)["birdDay"]) == guildDay(now()) {
		t.Fatal("a rejected hand-in wrote the birds")
	}
	standAt(a, id, squareX, squareY)
	a.feedBirds(id)
	if num(a.folioRow(id)["birdN"]) != 1 || num(a.folioRow(id)["errandN"]) != 0 {
		t.Fatal("feeding the birds closed the errand by itself")
	}
	standAt(a, id, errandX, errandY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/errand", token, M{"id": "bird", "act": "hand"})
	if num(a.folioRow(id)["errandN"]) != 1 || num(a.folioRow(id)["errandHand"]) != guildDay(now()) || shownErrand(a.live[id].State) != "事" || !markOn(t, sealOf(t, a, id, "school"), "errand") {
		t.Fatalf("hand %+v word=%s", a.folioRow(id), shownErrand(a.live[id].State))
	}
	if num(a.folioRow(id)["birdN"]) != 1 || num(a.folioRow(id)["sweepN"]) != 1 || num(a.folioRow(id)["slipN"]) != 0 {
		t.Fatal("handing the errand rewrote the town loops")
	}
	expectFailure(t, func() { a.runErrand(id, "bird", "hand") })
	if js(a.rows("SELECT quest_id,status,progress FROM player_quests WHERE player_id=? ORDER BY quest_id", id)) != quests {
		t.Fatal("the errand wrote a quest")
	}
	if str(a.player(id)["daybook"]) != daybook || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("the errand wrote the daybook, gold, or exp")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("the errand moved the player or changed their pace")
	}
	if str(a.plateOf(a.live[id])) != "" || sealOn(t, a, id, "lane") && !markOn(t, sealOf(t, a, id, "lane"), "bird") {
		t.Fatal("the errand hid the bird mark or landed on a name")
	}
	if !sealOn(t, a, id, "lane") || !markOn(t, sealOf(t, a, id, "lane"), "bird") || markOn(t, sealOf(t, a, id, "lane"), "qin") {
		t.Fatal("feeding the birds no longer lights the lane seal")
	}
}
