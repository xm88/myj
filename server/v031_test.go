// V0.3.1：上香、摇铃、供果、问安。税、步速、伤害、掉落、门、天气、巷里和院落没有改。

package main

import (
	"math"
	"testing"
)

func TestNicheLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.3.6" || str(cfg["version"]) != "0.3.6" || len(objects(cfg["veils"])) != len(veilCatalog) {
		t.Fatalf("version health=%v config=%v veils=%v", health["version"], cfg["version"], cfg["veils"])
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	niche := obj(body["niche"])
	if len(objects(obj(niche["scent"])["scents"])) != len(nicheScents) || len(objects(obj(niche["offer"])["offers"])) != len(nicheOffers) {
		t.Fatalf("niche catalogs %+v", niche)
	}
	if len(objects(obj(niche["greet"])["alone"])) != len(greetAlone) || len(objects(obj(niche["greet"])["with"])) != len(greetTogether) {
		t.Fatalf("greet lines %+v", niche["greet"])
	}
	if num(obj(niche["scent"])["cap"]) != scentCap || num(obj(niche["offer"])["cap"]) != offerCap {
		t.Fatalf("caps %+v", niche)
	}
	if a.def("items", "niche_scent") != nil || a.def("items", "niche_bell") != nil || a.def("items", "niche_offer") != nil {
		t.Fatal("niche added an item")
	}
	seals := objects(body["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	want := []string{"dew", "visit", "shore", "path", "wave", "idle", "tea", "lane", "yard", "niche"}
	got := map[string]bool{}
	for _, row := range seals {
		got[str(row["id"])] = true
		if str(row["id"]) == "niche" && truth(row["open"]) {
			t.Fatal("fresh niche seal was open")
		}
	}
	for _, sid := range want {
		if !got[sid] {
			t.Fatalf("missing seal %s in %v", sid, seals)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("niche seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "niche" || str(row["id"]) == "scent" || str(row["id"]) == "greet" {
			t.Fatal("a niche seal is a title")
		}
	}
	town := a.def("maps", laneTown)
	spots := [][2]float64{{scentX, scentY}, {bellX, bellY}, {offerX, offerY}, {greetX, greetY}}
	for _, spot := range spots {
		if blocked(town, spot[0], spot[1], 14) {
			t.Fatalf("niche spot sits inside a house: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-squareX, spot[1]-squareY) <= squareNear {
			t.Fatalf("niche spot sits in the square: %v,%v", spot[0], spot[1])
		}
		if math.Hypot(spot[0]-porchX, spot[1]-porchY) <= porchNear {
			t.Fatalf("niche spot sits under the eave: %v,%v", spot[0], spot[1])
		}
		for _, old := range [][2]float64{{stepX, stepY}, {lineX, lineY}, {wellX, wellY}, {wallX, wallY}} {
			if math.Hypot(spot[0]-old[0], spot[1]-old[1]) <= stepNear {
				t.Fatalf("niche spot sits on a yard mark: %v,%v", spot[0], spot[1])
			}
		}
		for _, portal := range objects(town["portals"]) {
			if math.Hypot(spot[0]-num(portal["x"]), spot[1]-num(portal["y"])) <= 90 {
				t.Fatalf("niche spot sits on a gate: %v,%v -> %v", spot[0], spot[1], portal)
			}
		}
	}
	for i := 0; i < len(spots); i++ {
		for j := i + 1; j < len(spots); j++ {
			if math.Hypot(spots[i][0]-spots[j][0], spots[i][1]-spots[j][1]) <= scentNear*2 {
				t.Fatalf("niche spots overlap: %v %v", spots[i], spots[j])
			}
		}
	}
	yard := obj(body["yard"])
	if len(objects(obj(yard["linen"])["cloths"])) != len(yardCloths) || len(objects(obj(yard["slip"])["lines"])) != len(yardSlips) {
		t.Fatal("niche rewrote the yard catalogs")
	}
	lane := obj(body["lane"])
	if len(objects(obj(lane["qin"])["tunes"])) != len(qinTunes) {
		t.Fatal("niche rewrote the qin catalog")
	}
	speed := num(a.live[id].Stats["speed"])
	if num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("opening the profile changed speed")
	}
}

func TestScentIsOnlyTheAltar(t *testing.T) {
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
	a.live[id].State["mapId"] = "wild_greenleaf"
	expectFailure(t, func() { a.lightScent(id, "plain") })
	standAt(a, id, scentX, scentY)
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.lightScent(id, "plain") })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.lightScent(id, "plain") })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.lightScent(id, "plain") })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.lightScent(id, "plain") })
	a.live[id].State["tradeId"] = ""
	expectFailure(t, func() { a.lightScent(id, "tide") })
	standAt(a, id, squareX, squareY)
	if gameErr(t, func() { a.lightScent(id, "plain") }) != "再走近香案" {
		t.Fatal("the square counted as the altar")
	}
	if num(a.folioRow(id)["scentN"]) != 0 || num(a.folioRow(id)["scentDay"]) == guildDay(now()) {
		t.Fatal("a rejected scent still took today")
	}
	full := []M{}
	for i := 0; i < scentCap; i++ {
		full = append(full, M{"name": "灰", "scent": "plain", "x": float64(i), "y": 1})
	}
	a.writeYardBoard("niche_scents", M{"day": guildDay(now()), "rows": full})
	standAt(a, id, scentX, scentY)
	expectFailure(t, func() { a.lightScent(id, "plain") })
	if num(a.folioRow(id)["scentDay"]) == guildDay(now()) || len(a.scentSpots()) != scentCap {
		t.Fatal("a full altar still took today's scent")
	}
	a.writeYardBoard("niche_scents", M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/scent", token, M{"id": "cypress"})
	spots := a.scentSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || str(spots[0]["scent"]) != "cypress" || str(spots[0]["scentName"]) != "柏香" || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("scents %+v want %v,%v", spots, x, y)
	}
	if num(a.folioRow(id)["scentN"]) != 1 || str(a.folioRow(id)["scentId"]) != "cypress" || shownScent(a.live[id].State) != "香" || !sealOn(t, a, id, "niche") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "lane") || sealOn(t, a, id, "tea") {
		t.Fatalf("scent %+v word=%s", a.folioRow(id), shownScent(a.live[id].State))
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("niche seal landed on the name")
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["scents"])) != 1 || snap["lamps"] != nil || str(obj(snap["self"])["scent"]) != "香" {
		t.Fatalf("town snap scents=%v lamps=%v self=%v", snap["scents"], snap["lamps"], snap["self"])
	}
	a.live[id].State["mapId"] = "wild_moonlake"
	snap = a.snapshot(a.live[id], now())
	if snap["scents"] != nil || snap["offers"] != nil || snap["sweeps"] != nil {
		t.Fatal("the lake snapshot grew niche marks")
	}
	standAt(a, id, scentX, scentY)
	expectFailure(t, func() { a.lightScent(id, "plain") })
	if len(a.scentSpots()) != 1 || a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("a second scent changed the bag or the altar")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook {
		t.Fatal("scent wrote the hearth or the daybook")
	}
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["sweepN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 || num(a.folioRow(id)["wellN"]) != 0 || num(a.folioRow(id)["slipN"]) != 0 {
		t.Fatal("scent wrote the lane, the tea, or the yard")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("scent moved the player")
	}
	row := a.folioRow(id)
	row["scentDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("niche_scents", M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "scent": "plain", "x": 1, "y": 1}}})
	a.lightScent(id, "rush")
	spots = a.scentSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" || str(spots[0]["scent"]) != "rush" {
		t.Fatalf("next day kept old sticks %+v", spots)
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("scent changed gold, speed, or attack")
	}
}

func TestBellDoesNotChangeTheStep(t *testing.T) {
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
	standAt(a, id, wellX, wellY)
	if gameErr(t, func() { a.ringBell(id) }) != "再走近铃柱" {
		t.Fatal("the well counted as the bell")
	}
	if num(a.folioRow(id)["bellN"]) != 0 || num(a.folioRow(id)["wellN"]) != 0 {
		t.Fatal("a rejected bell wrote the well or the bell")
	}
	standAt(a, id, bellX, bellY)
	okRequest(t, a, "/api/bell", token, M{})
	if num(a.folioRow(id)["bellN"]) != 1 || shownBell(a.live[id].State) != "铃" || !sealOn(t, a, id, "niche") || sealOn(t, a, id, "yard") || sealOn(t, a, id, "wave") {
		t.Fatalf("bell %+v word=%s", a.folioRow(id), shownBell(a.live[id].State))
	}
	expectFailure(t, func() { a.ringBell(id) })
	if num(a.folioRow(id)["bellN"]) != 1 || num(a.folioRow(id)["wellAt"]) != 0 || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("the bell rewrote the well or the rod")
	}
	snap := a.snapshot(a.live[id], now())
	if str(obj(snap["self"])["bell"]) != "铃" || snap["lamps"] != nil || str(a.weather["id"]) != weather || js(veilCatalog) != veils {
		t.Fatal("the bell rewrote the sky or the lamps")
	}
	row := a.folioRow(id)
	row["bellAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["bellAt"] = now() - 1
	a.ringBell(id)
	if num(a.folioRow(id)["bellN"]) != 2 || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("ringing again changed gold or exp")
	}
	if num(a.folioRow(id)["scentN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["qinN"]) != 0 {
		t.Fatal("the bell wrote the altar, the tea, or the qin")
	}
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatalf("the bell halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
}

func TestOfferIsNotTheWarehouse(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	dye := str(a.player(id)["dye_id"])
	sash := str(a.player(id)["sash_id"])
	looks := str(a.player(id)["looks"])
	gold := num(a.player(id)["gold"])
	bread := a.countItem(id, "bread")
	standAt(a, id, lineX, lineY)
	if gameErr(t, func() { a.placeOffer(id, "plum") }) != "再走近供案" {
		t.Fatal("the linen line counted as the altar")
	}
	standAt(a, id, offerX, offerY)
	expectFailure(t, func() { a.placeOffer(id, "plain") })
	if num(a.folioRow(id)["offerN"]) != 0 || num(a.folioRow(id)["clothN"]) != 0 {
		t.Fatal("a rejected offer wrote the linen or the altar")
	}
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/offer", token, M{"id": "cup"})
	spots := a.offerSpots()
	if len(spots) != 1 || str(spots[0]["offer"]) != "cup" || str(spots[0]["offerName"]) != "清盏" || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("offers %+v", spots)
	}
	if num(a.folioRow(id)["offerN"]) != 1 || str(a.folioRow(id)["offerId"]) != "cup" || shownOffer(a.live[id].State) != "供" || !sealOn(t, a, id, "niche") || sealOn(t, a, id, "yard") {
		t.Fatalf("offer %+v word=%s", a.folioRow(id), shownOffer(a.live[id].State))
	}
	expectFailure(t, func() { a.placeOffer(id, "ear") })
	if len(a.offerSpots()) != 1 || a.countItem(id, "bread") != bread || str(a.player(id)["dye_id"]) != dye || str(a.player(id)["sash_id"]) != sash || str(a.player(id)["looks"]) != looks || num(a.player(id)["gold"]) != gold {
		t.Fatal("an offer entered the bag, the wardrobe, or the purse")
	}
	if num(a.folioRow(id)["scentN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["lampDay"]) != 0 || num(a.folioRow(id)["wellN"]) != 0 {
		t.Fatal("the offer wrote the scent, the tea, the lamp, or the well")
	}
	full := []M{}
	for i := 0; i < offerCap; i++ {
		full = append(full, M{"name": "满", "offer": "plum", "x": 1, "y": float64(i)})
	}
	row := a.folioRow(id)
	row["offerDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeYardBoard("niche_offers", M{"day": guildDay(now()), "rows": full})
	expectFailure(t, func() { a.placeOffer(id, "ear") })
	if num(a.folioRow(id)["offerDay"]) == guildDay(now()) || len(a.offerSpots()) != offerCap {
		t.Fatal("a full altar still took today's offer")
	}
}

func TestGreetIsNotTea(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	standAt(a, id, greetX, greetY)
	expectFailure(t, func() { a.askGreet(id, "share", "") })
	expectFailure(t, func() { a.askGreet(id, "hello", "") })
	if num(a.folioRow(id)["greetN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 {
		t.Fatal("a rejected greet wrote tea, chess, or the greeting")
	}
	standAt(a, id, scentX, scentY)
	if gameErr(t, func() { a.askGreet(id, "still", "") }) != "再走近石龛" {
		t.Fatal("the altar counted as the greeting place")
	}
	standAt(a, id, greetX, greetY)
	expectFailure(t, func() { a.askGreet(id, "share", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	if gameErr(t, func() { a.askGreet(id, "share", name2) }) != "对方不在星落镇" {
		t.Fatal("a friend on the lake was greeted")
	}
	if num(a.folioRow(id)["greetN"]) != 0 || num(a.folioRow(id2)["greetN"]) != 0 {
		t.Fatal("a rejected greeting still counted")
	}
	standAt(a, id2, squareX, squareY)
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/greet", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["greetN"]) != 1 || num(a.folioRow(id2)["greetN"]) != 1 || str(a.folioRow(id)["greetLine"]) != "quiet" || shownGreet(a.live[id].State) != "安" || shownGreet(a.live[id2].State) != "安" {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	if !sealOn(t, a, id, "niche") || !sealOn(t, a, id2, "niche") || sealOn(t, a, id, "tea") || sealOn(t, a, id2, "lane") || sealOn(t, a, id, "yard") {
		t.Fatal("greeting opened the wrong seal")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 || num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["scentN"]) != 0 {
		t.Fatal("greeting wrote tea, chess, or the altar")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.player(id)["gold"]) != gold {
		t.Fatal("greeting moved the player or paid them")
	}
	expectFailure(t, func() { a.askGreet(id, "still", "") })
	row := a.folioRow(id)
	row["greetAt"] = now() - 1
	a.writeFolio(id, row)
	a.live[id].State["greetAt"] = now() - 1
	a.askGreet(id, "still", "")
	if num(a.folioRow(id)["greetN"]) != 2 || str(a.folioRow(id)["greetLine"]) != "still" || num(a.folioRow(id2)["greetN"]) != 1 || num(a.live[id].Stats["speed"]) != speed {
		t.Fatalf("alone greet host=%v guest=%v", a.folioRow(id), a.folioRow(id2))
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id2)["title_id"]) != "" {
		t.Fatal("greeting landed on a name")
	}
}
