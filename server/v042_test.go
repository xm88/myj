// V0.5.0：起鸢、换鸢、收线、问鸢。税、步速、伤害、掉落、门、天气、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪和师席没有改。
// 北屋南檐仍是躲雨的地方。师印仍是师席那一枚。河灯和抛竿仍不在这里。
// 鸢印只挂在原来的功绩板上，不进称谓。

package main

import (
	"math"
	"testing"
)

func TestKiteLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.5.0" || str(cfg["version"]) != "0.5.0" || len(objects(cfg["veils"])) != len(veilCatalog) || len(objects(cfg["blends"])) != 2 || len(objects(cfg["emotes"])) != len(emoteCatalog) {
		t.Fatalf("version health=%v config=%v veils=%v blends=%v emotes=%v", health["version"], cfg["version"], cfg["veils"], len(objects(cfg["blends"])), cfg["emotes"])
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	kite := obj(body["kite"])
	if len(objects(obj(kite["face"])["faces"])) != len(kiteFaces) || str(kiteFaces[0]["name"]) != "燕鸢" || str(kiteFaces[1]["name"]) != "蝶鸢" || str(kiteFaces[2]["name"]) != "鹤鸢" {
		t.Fatalf("face catalog %+v", kite["face"])
	}
	if len(objects(obj(kite["ask"])["alone"])) != len(kiteAlone) || len(objects(obj(kite["ask"])["with"])) != len(kiteTogether) {
		t.Fatalf("kite lines %+v", kite["ask"])
	}
	if num(obj(kite["lift"])["cap"]) != liftCap || num(obj(kite["face"])["cap"]) != faceCap {
		t.Fatalf("caps %+v", kite)
	}
	if a.def("items", "kite_lift") != nil || a.def("items", "kite_face") != nil || a.def("items", "kite_reel") != nil {
		t.Fatal("the kite field added an item")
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
		if str(row["id"]) == "kite" && (truth(row["open"]) || str(row["name"]) != "鸢印" || str(row["band"]) != "镇上") {
			t.Fatalf("fresh kite seal %+v", row)
		}
		if str(row["id"]) == "school" && str(row["name"]) != "师印" {
			t.Fatalf("school seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "gilt" && str(row["name"]) != "金印" {
			t.Fatalf("gilt seal was renamed %v", row["name"])
		}
		if str(row["id"]) == "lamp" && str(row["name"]) != "灯印" {
			t.Fatalf("lamp seal was renamed %v", row["name"])
		}
	}
	kiteSeal := seals[22]
	for _, pair := range [][2]string{{"lift", "起鸢"}, {"face", "换鸢"}, {"reel", "收线"}, {"ask", "问鸢"}} {
		if markName(t, kiteSeal, pair[0]) != pair[1] || markOn(t, kiteSeal, pair[0]) || truth(kiteSeal["open"]) {
			t.Fatalf("kite mark %s %+v", pair[0], kiteSeal)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("the kite seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "kite" || str(row["id"]) == "lift" || str(row["name"]) == "鸢印" || str(row["name"]) == "起鸢" {
			t.Fatal("a kite seal is a title")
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
	if seatX != 868 || seatY != 24 || len(schoolDrills) != 3 || str(schoolDrills[0]["name"]) != "敛息" {
		t.Fatal("the school seat was renamed or moved")
	}
	if brewX != 552 || brewY != 307 || len(ridgePairs) != 3 || str(ridgePairs[0]["name"]) != "并坐" {
		t.Fatal("the ridge was renamed or moved")
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{liftX, liftY}, {faceX, faceY}, {reelX, reelY}, {kiteX, kiteY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("kite spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("kite spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("kite spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("kite spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= scentNear*2 {
				t.Fatalf("kite spot sits on a niche mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{soilX, soilY}, {twigX, twigY}, {leafX, leafY}, {plotX, plotY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= soilNear*2 {
				t.Fatalf("kite spot sits on a bed mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{inkX, inkY}, {sheetX, sheetY}, {deskX, deskY}, {sayX, sayY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= inkNear*2 {
				t.Fatalf("kite spot sits on a hall mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{woodX, woodY}, {bowlX, bowlY}, {sootX, sootY}, {kinX, kinY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= woodNear*2 {
				t.Fatalf("kite spot sits on a stove mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{hayX, hayY}, {mashX, mashY}, {troughX, troughY}, {oatX, oatY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= hayNear*2 {
				t.Fatalf("kite spot sits on a crib mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{grindX, grindY}, {sieveX, sieveY}, {quernX, quernY}, {millX, millY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= grindNear*2 {
				t.Fatalf("kite spot sits on a mill mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{needleX, needleY}, {motifX, motifY}, {frameX, frameY}, {loomX, loomY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= needleNear*2 {
				t.Fatalf("kite spot sits on a loom mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{blankX, blankY}, {glazeX, glazeY}, {wheelX, wheelY}, {kilnX, kilnY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= blankNear*2 {
				t.Fatalf("kite spot sits on a kiln mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{brewX, brewY}, {pairX, pairY}, {anvilX, anvilY}, {giltX, giltY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= brewNear*2 {
				t.Fatalf("kite spot sits on a ridge mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, old := range [][2]float64{{seatX, seatY}, {drillX, drillY}, {errandX, errandY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= seatNear*2 {
				t.Fatalf("kite spot sits on a school mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 220 {
				t.Fatalf("kite spot sits in a gate hint: %v,%v -> %v", spot[0], spot[1], portal)
			}
			if math.Abs(spot[0]-num(portal["x"])) <= 140 && math.Abs(spot[1]-num(portal["y"])) <= 140 && spot[1] >= num(portal["y"])-8 {
				t.Fatalf("kite spot would cross a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= liftNear*2 {
				t.Fatalf("kite spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	school := obj(body["school"])
	if len(objects(obj(school["drill"])["drills"])) != len(schoolDrills) || len(objects(obj(school["errand"])["errands"])) != len(schoolErrands) {
		t.Fatal("the kite field rewrote the school catalogs")
	}
	a.run("UPDATE players SET folio=? WHERE id=?", `{"teaN":2,"clothN":1,"seatN":1,"lampN":1}`, id)
	body = okRequest(t, a, "/api/profile", token, nil)
	if truth(obj(obj(body["kite"])["lift"])["today"]) || num(obj(obj(body["kite"])["lift"])["sat"]) != 0 || num(obj(obj(body["kite"])["face"])["sat"]) != 0 || num(obj(obj(body["kite"])["reel"])["sat"]) != 0 || num(obj(obj(body["kite"])["ask"])["sat"]) != 0 {
		t.Fatal("an old folio looked like the kite field had been used")
	}
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id)["clothN"]) != 1 || num(a.folioRow(id)["seatN"]) != 1 || num(a.folioRow(id)["lampN"]) != 1 {
		t.Fatal("reading the kite field dropped the old folio")
	}
	if !sealOn(t, a, id, "school") || !sealOn(t, a, id, "yard") || !sealOn(t, a, id, "lamp") || sealOn(t, a, id, "kite") {
		t.Fatal("an old seat count no longer lights the school seal")
	}
}

func TestLiftIsOnlyTheKiteField(t *testing.T) {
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
	expectFailure(t, func() { a.raiseLift(id) })
	standAt(a, id, liftX, liftY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.raiseLift(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.raiseLift(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.raiseLift(id) })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.raiseLift(id) })
	a.live[id].State["tradeId"] = ""
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.raiseLift(id) }) != "再走近鸢架" {
		t.Fatal("the eave counted as the kite field")
	}
	standAt(a, id, seatX, seatY)
	if gameErr(t, func() { a.raiseLift(id) }) != "再走近鸢架" {
		t.Fatal("the school seat counted as the kite field")
	}
	standAt(a, id, scentX, scentY)
	if gameErr(t, func() { a.raiseLift(id) }) != "再走近鸢架" {
		t.Fatal("the niche counted as the kite field")
	}
	if num(a.folioRow(id)["liftN"]) != 0 || num(a.folioRow(id)["liftDay"]) == guildDay(now()) || num(a.folioRow(id)["eaveN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["scentN"]) != 0 {
		t.Fatal("a rejected lift still took today")
	}
	full := []M{}
	for i := 0; i < liftCap; i++ {
		full = append(full, M{"name": "灰", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("kite_lifts", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, liftX, liftY)
	expectFailure(t, func() { a.raiseLift(id) })
	if num(a.folioRow(id)["liftDay"]) == guildDay(now()) || len(a.liftSpots()) != liftCap {
		t.Fatal("a full field still took today's lift")
	}
	a.writeYardBoard("kite_lifts", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/lift", token, M{})
	spots := a.liftSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("lifts %+v want %v,%v", spots, x, y)
	}
	row := sealOf(t, a, id, "kite")
	if num(a.folioRow(id)["liftN"]) != 1 || shownLift(a.live[id].State) != "鸢" || !truth(row["open"]) || num(row["got"]) != 1 || !markOn(t, row, "lift") || markOn(t, row, "face") || markOn(t, row, "reel") || markOn(t, row, "ask") {
		t.Fatalf("lift %+v seal %+v word=%s", a.folioRow(id), row, shownLift(a.live[id].State))
	}
	if sealOn(t, a, id, "school") || sealOn(t, a, id, "lane") || sealOn(t, a, id, "niche") || sealOn(t, a, id, "lamp") {
		t.Fatal("raising a kite lit another seal")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("kite seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["lifts"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["lift"]) != "鸢" || snap["seats"] == nil {
		t.Fatalf("town snap lifts=%v lamps=%v self=%v", snap["lifts"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["lifts"] != nil || snap["faces"] != nil || snap["seats"] != nil || snap["lamps"] == nil {
		t.Fatal("the lake snapshot grew kite marks")
	}
	standAt(a, id, liftX, liftY)
	expectFailure(t, func() { a.raiseLift(id) })
	if len(a.liftSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second lift changed the bag or the field")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("lift wrote the hearth, the daybook, the mount, or the rod")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["eaveN"]) != 0 {
		t.Fatal("lift wrote the lane, the tea, the school, the lamp, or the eave")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("lift moved the player")
	}
	saved := a.folioRow(id)
	saved["liftDay"] = guildDay(now()) - 1
	a.writeFolio(id, saved)
	a.writeYardBoard("kite_lifts", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.raiseLift(id)
	spots = a.liftSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old kites %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("lift changed gold, speed, or attack")
	}
}

func TestReelDoesNotCast(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	castAt := num(a.player(id)["cast_at"])
	standAt(a, id, porchX, porchY)
	if gameErr(t, func() { a.windReel(id) }) != "再走近线轴" {
		t.Fatal("the eave counted as the reel")
	}
	standAt(a, id, reelX, reelY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/reel", token, M{})
	if num(a.folioRow(id)["reelN"]) != 1 || shownReel(a.live[id].State) != "轴" || !sealOn(t, a, id, "kite") || sealOn(t, a, id, "shore") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "school") {
		t.Fatal("reeling lit the wrong seal")
	}
	if num(a.player(id)["cast_at"]) != castAt || num(a.folioRow(id)["lampN"]) != 0 || num(a.folioRow(id)["wheelN"]) != 0 || num(a.folioRow(id)["eaveN"]) != 0 {
		t.Fatal("reeling wrote the rod, the lamp, the wheel, or the eave")
	}
	expectFailure(t, func() { a.windReel(id) })
	if num(a.folioRow(id)["reelN"]) != 1 {
		t.Fatal("a second reel ignored the rest")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("reeling moved the player, paid them, or changed their pace")
	}
	row := a.folioRow(id)
	if num(row["reelAt"])-now() > reelWait || num(row["reelAt"])-now() < reelWait-2000 {
		t.Fatalf("reel wait %v", num(row["reelAt"])-now())
	}
}

func TestFaceIsNotALamp(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	gold := num(a.player(id)["gold"])
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	mount := str(a.player(id)["mount_preview"])
	standAt(a, id, faceX, faceY)
	expectFailure(t, func() { a.setFace(id, "plain") })
	expectFailure(t, func() { a.setFace(id, "tide") })
	if num(a.folioRow(id)["faceN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 {
		t.Fatal("a rejected face wrote the cloth or the lamp")
	}
	standAt(a, id, lineX, lineY)
	if gameErr(t, func() { a.setFace(id, "yan") }) != "再走近鸢案" {
		t.Fatal("the drying line counted as the kite face")
	}
	standAt(a, id, faceX, faceY)
	okRequest(t, a, "/api/face", token, M{"id": "die"})
	spots := a.faceSpots()
	if len(spots) != 1 || str(spots[0]["faceName"]) != "蝶鸢" || str(spots[0]["color"]) != "#d4b4c8" {
		t.Fatalf("faces %+v", spots)
	}
	if num(a.folioRow(id)["faceN"]) != 1 || str(a.folioRow(id)["faceId"]) != "die" || shownFace(a.live[id].State) != "面" || !sealOn(t, a, id, "kite") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "lamp") || sealOn(t, a, id, "school") {
		t.Fatal("changing the face lit the wrong seal")
	}
	expectFailure(t, func() { a.setFace(id, "he") })
	if str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["mount_preview"]) != mount || num(a.player(id)["gold"]) != gold {
		t.Fatal("the face rewrote the wardrobe or paid the player")
	}
	if num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["lampN"]) != 0 || len(a.listMail(id)) != 0 {
		t.Fatal("the face wrote a cloth, a lamp, or a letter")
	}
}

func TestKiteAskIsNotTheSchool(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, kiteX, kiteY)
	expectFailure(t, func() { a.askKite(id, "share", "") })
	expectFailure(t, func() { a.askKite(id, "hello", "") })
	if num(a.folioRow(id)["kiteN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id)["kilnN"]) != 0 {
		t.Fatal("a rejected question wrote tea, chess, the school, the kiln, or the kite")
	}
	standAt(a, id, seatX, seatY)
	if gameErr(t, func() { a.askKite(id, "still", "") }) != "再走近问位" {
		t.Fatal("the school counted as the kite field")
	}
	standAt(a, id, kilnX, kilnY)
	if gameErr(t, func() { a.askKite(id, "still", "") }) != "再走近问位" {
		t.Fatal("the kiln counted as the kite field")
	}
	standAt(a, id, kiteX, kiteY)
	expectFailure(t, func() { a.askKite(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askKite(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was asked")
	}
	if num(a.folioRow(id)["kiteN"]) != 0 || num(a.folioRow(id2)["kiteN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 {
		t.Fatal("a rejected question still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/kite", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["kiteN"]) != 1 || num(a.folioRow(id2)["kiteN"]) != 1 || str(a.folioRow(id)["kiteLine"]) != "quiet" || shownKite(a.live[id].State) != "翔" || shownKite(a.live[id2].State) != "翔" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	host := sealOf(t, a, id, "kite")
	if !truth(host["open"]) || !markOn(t, host, "ask") || markOn(t, host, "lift") || !sealOn(t, a, id2, "kite") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "school") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "kiln") || sealOn(t, a, id, "lamp") {
		t.Fatal("the question opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["seatN"]) != 0 || num(a.folioRow(id2)["seatN"]) != 0 || num(a.folioRow(id)["kilnN"]) != 0 {
		t.Fatal("the question wrote tea, chess, the school, or the kiln")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("the question moved someone, paid them, or changed their pace")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.plateOf(a.live[id2])) != "" {
		t.Fatal("kite ask landed on a name")
	}
}
