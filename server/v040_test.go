// V0.4.1：炼药、合宠、打造、炼金。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚和窑棚没有改。
// 合剂仍是凝胶丸和露茶包。合灵仍只收召唤兽。制造、淬炼和打造任务仍走原来的窗口。晾巾仍是院落里那一条。
// 药印、宠印、造印、金印只挂在原来的功绩板上。

package main

import (
	"math"
	"testing"
)

func TestRidgeLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.5.1" || str(cfg["version"]) != "0.5.1" || len(objects(cfg["veils"])) != len(veilCatalog) || len(objects(cfg["blends"])) != 2 {
		t.Fatalf("version health=%v config=%v veils=%v blends=%v", health["version"], cfg["version"], cfg["veils"], len(objects(cfg["blends"])))
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	ridge := obj(body["ridge"])
	if len(objects(obj(ridge["pair"])["pairs"])) != len(ridgePairs) {
		t.Fatalf("pair catalog %+v", ridge["pair"])
	}
	if len(objects(obj(ridge["ask"])["alone"])) != len(giltAlone) || len(objects(obj(ridge["ask"])["with"])) != len(giltTogether) {
		t.Fatalf("gilt lines %+v", ridge["ask"])
	}
	if num(obj(ridge["brew"])["cap"]) != brewCap || num(obj(ridge["pair"])["cap"]) != pairCap {
		t.Fatalf("caps %+v", ridge)
	}
	if a.def("items", "ridge_brew") != nil || a.def("items", "ridge_pair") != nil || a.def("items", "ridge_anvil") != nil || a.def("items", "ridge_gilt") != nil {
		t.Fatal("the ridge added an item")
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
		if str(row["id"]) == "brew" && (truth(row["open"]) || str(row["name"]) != "药印" || str(row["band"]) != "镇上") {
			t.Fatalf("fresh brew seal %+v", row)
		}
		if str(row["id"]) == "pair" && str(row["name"]) != "宠印" {
			t.Fatalf("pair seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "anvil" && str(row["name"]) != "造印" {
			t.Fatalf("anvil seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "gilt" && str(row["name"]) != "金印" {
			t.Fatalf("gilt seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "kiln" && str(row["name"]) != "窑印" {
			t.Fatalf("kiln seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "loom" && str(row["name"]) != "绣印" {
			t.Fatalf("loom seal was renamed %v", row["name"])
		}
	}
	for _, sid := range want {
		if !got[sid] {
			t.Fatalf("missing seal %s", sid)
		}
	}
	for _, pair := range [][2]string{{"brew", "炼药"}, {"pair", "合宠"}, {"anvil", "打造"}, {"gilt", "炼金"}} {
		seal := sealOf(t, a, id, pair[0])
		if markName(t, seal, pair[0]) != pair[1] || markOn(t, seal, pair[0]) || truth(seal["open"]) {
			t.Fatalf("ridge mark %s %+v", pair[0], seal)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("ridge seals leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "brew" || str(row["id"]) == "pair" || str(row["id"]) == "anvil" || str(row["id"]) == "gilt" || str(row["name"]) == "药印" || str(row["name"]) == "宠印" || str(row["name"]) == "造印" || str(row["name"]) == "金印" {
			t.Fatal("a ridge seal is a title")
		}
	}
	if lineX != 1040 || lineY != 280 || len(yardCloths) != 3 || str(yardCloths[0]["name"]) != "素巾" {
		t.Fatal("the drying line was renamed or moved")
	}
	if blankX != 24 || blankY != 776 || len(kilnGlazes) != 3 || str(kilnGlazes[0]["name"]) != "青釉" {
		t.Fatal("the kiln was renamed or moved")
	}
	if grindX != 848 || grindY != 260 || len(millSieves) != 3 || str(millSieves[0]["name"]) != "荞箩" {
		t.Fatal("the mill was renamed or moved")
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{brewX, brewY}, {pairX, pairY}, {anvilX, anvilY}, {giltX, giltY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("ridge spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("ridge spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("ridge spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("ridge spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("ridge spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("ridge spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("ridge spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("ridge spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hayNear*2 {
				t.Fatalf("ridge spot sits on a crib mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{grindX, grindY}, {sieveX, sieveY}, {quernX, quernY}, {millX, millY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= grindNear*2 {
				t.Fatalf("ridge spot sits on a mill mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{needleX, needleY}, {motifX, motifY}, {frameX, frameY}, {loomX, loomY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= needleNear*2 {
				t.Fatalf("ridge spot sits on a loom mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{blankX, blankY}, {glazeX, glazeY}, {wheelX, wheelY}, {kilnX, kilnY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= blankNear*2 {
				t.Fatalf("ridge spot sits on a kiln mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 220 {
				t.Fatalf("ridge spot sits in a gate hint: %v,%v -> %v", spot[0], spot[1], portal)
			}
			if math.Abs(spot[0]-num(portal["x"])) <= 140 && math.Abs(spot[1]-num(portal["y"])) <= 140 && spot[1] >= num(portal["y"])-8 {
				t.Fatalf("ridge spot would cross a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= brewNear*2 {
				t.Fatalf("ridge spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	kiln := obj(body["kiln"])
	if len(objects(obj(kiln["glaze"])["glazes"])) != len(kilnGlazes) || len(objects(obj(kiln["ask"])["alone"])) != len(kilnAlone) {
		t.Fatal("the ridge rewrote the kiln catalogs")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"blankN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if num(obj(obj(body["ridge"])["brew"])["sat"]) != 0 || truth(obj(obj(body["ridge"])["brew"])["today"]) {
		t.Fatal("an old folio looked like the ridge had been brewed")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["blankN"]) != 1 {
		t.Fatal("reading the ridge dropped the old folio")
	}
	if !sealOn(t, a, id, "kiln") || !sealOn(t, a, id, "yard") || sealOn(t, a, id, "brew") || sealOn(t, a, id, "pair") || sealOn(t, a, id, "anvil") || sealOn(t, a, id, "gilt") {
		t.Fatal("an old blank count no longer lights the kiln seal")
	}
	if str(a.player(id)["folio"]) == "{}" {
		t.Fatal("fresh check used the wrong row")
	}
}

func TestBrewIsNotABlend(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	bread := a.countItem(id, "bread")
	dew := a.countItem(id, "dew_sprig")
	cook := num(a.track(id, "life:cook")["exp"])
	craft := num(a.track(id, "life:craft")["exp"])
	hearth := str(a.player(id)["hearth"])
	daybook := str(a.player(id)["daybook"])
	a.live[id].State["mapId"] = "wild_greenleaf"
	expectFailure(t, func() { a.brewDose(id) })
	standAt(a, id, brewX, brewY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.brewDose(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.brewDose(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.brewDose(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.brewDose(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, squareX, squareY)
	if gameErr(t, func() { a.brewDose(id) }) != "再走近药臼" {
		t.Fatal("the square counted as the ridge")
	}
	standAt(a, id, blankX, blankY)
	if gameErr(t, func() { a.brewDose(id) }) != "再走近药臼" {
		t.Fatal("the kiln counted as the ridge")
	}
	standAt(a, id, grindX, grindY)
	if gameErr(t, func() { a.brewDose(id) }) != "再走近药臼" {
		t.Fatal("the mill counted as the ridge")
	}
	if num(a.folioRow(id)["brewN"]) != 0 || num(a.folioRow(id)["brewDay"]) == guildDay(now()) || num(a.folioRow(id)["blankN"]) != 0 || num(a.folioRow(id)["grindN"]) != 0 {
		t.Fatal("a rejected brew still took today")
	}
	full := []M{}
	for i := 0; i < brewCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("ridge_brews", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, brewX, brewY)
	expectFailure(t, func() { a.brewDose(id) })
	if num(a.folioRow(id)["brewDay"]) == guildDay(now()) || len(a.brewSpots()) != brewCap {
		t.Fatal("a full ridge still took today's brew")
	}
	a.writeYardBoard("ridge_brews", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/brew", token, M{})
	spots := a.brewSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("brews %+v want %v,%v", spots, x, y)
	}
	row := sealOf(t, a, id, "brew")
	if num(a.folioRow(id)["brewN"]) != 1 || shownBrew(a.live[id].State) != "药" || !truth(row["open"]) || num(row["got"]) != 1 || !markOn(t, row, "brew") {
		t.Fatalf("brew %+v seal %+v word=%s", a.folioRow(id), row, shownBrew(a.live[id].State))
	}
	if sealOn(t, a, id, "kiln") || sealOn(t, a, id, "pair") || sealOn(t, a, id, "anvil") || sealOn(t, a, id, "gilt") || sealOn(t, a, id, "stove") {
		t.Fatal("brewing lit another seal")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("brew seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["brews"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["brew"]) != "药" || snap["blanks"] == nil {
		t.Fatalf("town snap brews=%v lamps=%v self=%v", snap["brews"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["brews"] != nil || snap["nests"] != nil || snap["blanks"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew ridge marks")
	}
	standAt(a, id, brewX, brewY)
	expectFailure(t, func() { a.brewDose(id) })
	if len(a.brewSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second brew changed the bag or the ridge")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook {
		t.Fatal("brew wrote the hearth or the daybook")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["blankN"]) != 0 || num(a.track(id, "life:cook")["exp"]) != cook || num(a.track(id, "life:craft")["exp"]) != craft {
		t.Fatal("brew wrote the lane, the tea, the kiln, or a life skill")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("brew moved the player")
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("brew changed gold, speed, or attack")
	}
}

func petSnap(a *App, id, tpl string) string {
	row := a.one("SELECT level,exp,active,growth,roots,skills,loyalty,vigor,deployed FROM player_pets WHERE player_id=? AND template_id=?", id, tpl)
	if row == nil {
		return ""
	}
	return js(row)
}

func TestPairDoesNotFuse(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	standAt(a, id, pairX, pairY)
	expectFailure(t, func() { a.pairNest(id, "fuse") })
	if num(a.folioRow(id)["pairN"]) != 0 {
		t.Fatal("a rejected pair still counted")
	}
	okRequest(t, a, "/api/pair", token, M{"id": "beside"})
	if num(a.folioRow(id)["pairN"]) != 1 || str(a.folioRow(id)["pairId"]) != "beside" || str(a.folioRow(id)["pairPet"]) != "" || shownPair(a.live[id].State) != "宠" || !sealOn(t, a, id, "pair") || sealOn(t, a, id, "brew") {
		t.Fatalf("empty pair %+v word=%s", a.folioRow(id), shownPair(a.live[id].State))
	}
	nests := a.nestSpots()
	if len(nests) != 1 || str(nests[0]["pairName"]) != "并坐" || str(nests[0]["pet"]) != "" {
		t.Fatalf("nests %+v", nests)
	}
	expectFailure(t, func() { a.pairNest(id, "meal") })
	a.adoptPet(id, "mine_rat", "")
	a.adoptPet(id, "forest_cat", "")
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	def := num(a.live[id].Stats["def"])
	rat := petSnap(a, id, "mine_rat")
	cat := petSnap(a, id, "forest_cat")
	ratID := str(a.one("SELECT id FROM player_pets WHERE player_id=? AND template_id='mine_rat'", id)["id"])
	if rat == "" || cat == "" || ratID == "" {
		t.Fatal("the companions were not written")
	}
	row := a.folioRow(id)
	row["pairDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.pairNest(id, "paw")
	if str(a.folioRow(id)["pairPet"]) != ratID || str(a.folioRow(id)["pairId"]) != "paw" || petSnap(a, id, "mine_rat") != rat || petSnap(a, id, "forest_cat") != cat {
		t.Fatalf("pair rewrote a companion folio=%v", a.folioRow(id))
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk || num(a.live[id].Stats["def"]) != def {
		t.Fatal("pairing changed gold, speed, attack, or defense")
	}
	if sealOn(t, a, id, "kiln") || num(a.folioRow(id)["brewN"]) != 0 {
		t.Fatal("pairing wrote the kiln or the brew")
	}
}

func TestAnvilDoesNotCraft(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	exp := num(a.player(id)["exp"])
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	craft := num(a.track(id, "life:craft")["exp"])
	cook := num(a.track(id, "life:cook")["exp"])
	quests := js(a.rows("SELECT quest_id,status,progress FROM player_quests WHERE player_id=? ORDER BY quest_id", id))
	items := js(a.rows("SELECT template_id,count,location,extra FROM player_items WHERE player_id=? ORDER BY template_id", id))
	standAt(a, id, wheelX, wheelY)
	if gameErr(t, func() { a.tapAnvil(id) }) != "再走近砧台" {
		t.Fatal("the kiln wheel counted as the anvil")
	}
	standAt(a, id, sootX, sootY)
	if gameErr(t, func() { a.tapAnvil(id) }) != "再走近砧台" {
		t.Fatal("the stove counted as the anvil")
	}
	if num(a.folioRow(id)["anvilN"]) != 0 || num(a.folioRow(id)["wheelN"]) != 0 || num(a.folioRow(id)["sootN"]) != 0 {
		t.Fatal("a rejected tap wrote the kiln, the stove, or the anvil")
	}
	standAt(a, id, anvilX, anvilY)
	okRequest(t, a, "/api/anvil", token, M{})
	if num(a.folioRow(id)["anvilN"]) != 1 || shownAnvil(a.live[id].State) != "砧" || !sealOn(t, a, id, "anvil") || sealOn(t, a, id, "kiln") || sealOn(t, a, id, "brew") || sealOn(t, a, id, "gilt") {
		t.Fatalf("anvil %+v word=%s", a.folioRow(id), shownAnvil(a.live[id].State))
	}
	expectFailure(t, func() { a.tapAnvil(id) })
	if num(a.folioRow(id)["anvilN"]) != 1 || num(a.track(id, "life:craft")["exp"]) != craft || num(a.track(id, "life:cook")["exp"]) != cook {
		t.Fatal("the anvil raised a life skill")
	}
	if js(a.rows("SELECT quest_id,status,progress FROM player_quests WHERE player_id=? ORDER BY quest_id", id)) != quests {
		t.Fatal("the anvil completed a craft order")
	}
	if js(a.rows("SELECT template_id,count,location,extra FROM player_items WHERE player_id=? ORDER BY template_id", id)) != items {
		t.Fatal("the anvil changed the bag")
	}
	row := a.folioRow(id)
	row["anvilAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["anvilAt"] = now() - 1
	a.tapAnvil(id)
	if num(a.folioRow(id)["anvilN"]) != 2 || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("tapping again changed gold or exp")
	}
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatalf("the anvil halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
}

func TestGiltAskIsNotTheKiln(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, giltX, giltY)
	expectFailure(t, func() { a.askGilt(id, "share", "") })
	expectFailure(t, func() { a.askGilt(id, "hello", "") })
	if num(a.folioRow(id)["giltN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["kilnN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 {
		t.Fatal("a rejected question wrote tea, the kiln, chess, or the gilt")
	}
	standAt(a, id, kilnX, kilnY)
	if gameErr(t, func() { a.askGilt(id, "still", "") }) != "再走近问位" {
		t.Fatal("the kiln counted as the ridge")
	}
	standAt(a, id, giltX, giltY)
	expectFailure(t, func() { a.askGilt(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askGilt(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["giltN"]) != 0 || num(a.folioRow(id2)["giltN"]) != 0 || num(a.folioRow(id)["kilnN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/gilt", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["giltN"]) != 1 || num(a.folioRow(id2)["giltN"]) != 1 || str(a.folioRow(id)["giltLine"]) != "quiet" || shownGilt(a.live[id].State) != "金" || shownGilt(a.live[id2].State) != "金" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	host := sealOf(t, a, id, "gilt")
	if !truth(host["open"]) || !markOn(t, host, "gilt") || !sealOn(t, a, id2, "gilt") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "kiln") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "brew") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["kilnN"]) != 0 || num(a.folioRow(id)["anvilN"]) != 0 {
		t.Fatal("the question wrote tea, the kiln, or the anvil")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("the question moved someone, paid them, or changed their pace")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.plateOf(a.live[id2])) != "" {
		t.Fatal("gilt ask landed on a name")
	}
}
