// V0.2.9：抚琴、对弈、喂雀、檐下躲雨。税、步速、伤害、掉落、门和茶席没有改。

package main

import (
	"math"
	"testing"
)

func TestLaneLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.4.2" || str(cfg["version"]) != "0.4.2" || len(objects(cfg["veils"])) != len(veilCatalog) {
		t.Fatalf("version health=%v config=%v veils=%v", health["version"], cfg["version"], cfg["veils"])
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	lane := obj(body["lane"])
	if len(objects(obj(lane["qin"])["tunes"])) != len(qinTunes) || len(objects(obj(lane["board"])["alone"])) != len(boardAlone) || len(objects(obj(lane["board"])["with"])) != len(boardTogether) {
		t.Fatalf("lane catalogs %+v", lane)
	}
	if str(obj(lane["board"])["foe"]) != "石棋" || num(obj(lane["bird"])["cap"]) != birdCap {
		t.Fatalf("board foe or bird cap %+v", lane)
	}
	seals := objects(body["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	want := []string{"dew", "visit", "shore", "path", "wave", "idle", "tea", "lane"}
	got := map[string]bool{}
	for _, row := range seals {
		got[str(row["id"])] = true
		if str(row["id"]) == "lane" && truth(row["open"]) {
			t.Fatal("fresh lane seal was open")
		}
		if str(row["id"]) == "tea" && truth(row["open"]) {
			t.Fatal("fresh tea seal was open")
		}
	}
	for _, sid := range want {
		if !got[sid] {
			t.Fatalf("missing seal %s in %v", sid, seals)
		}
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("lane seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "lane" || str(row["id"]) == "qin" || str(row["id"]) == "tea" {
			t.Fatal("a life seal is a title")
		}
	}
	if blocked(a.def("maps", laneTown), porchX, porchY, 14) || blocked(a.def("maps", laneTown), squareX, squareY, 14) {
		t.Fatal("porch or square sits inside a house")
	}
	spawn := obj(a.def("maps", laneTown)["spawn"])
	if math.Hypot(num(spawn["x"])-squareX, num(spawn["y"])-squareY) > squareNear {
		t.Fatal("spawn is outside the square")
	}
	speed := num(a.live[id].Stats["speed"])
	if num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("opening the profile changed speed")
	}
	for _, veil := range veilCatalog {
		if veil["speed"] != nil || veil["atk"] != nil || veil["encounter"] != nil {
			t.Fatal("veil carries a combat field")
		}
	}
}

func TestQinIsOnlyATune(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	bread := a.countItem(id, "bread")
	dew := a.countItem(id, "dew_sprig")
	hearth := str(a.player(id)["hearth"])
	daybook := str(a.player(id)["daybook"])
	a.pinPlace(id, "town_starfall", "镇口")
	expectFailure(t, func() { a.playQin(id, "own") })
	expectFailure(t, func() { a.playQin(id, "across") })
	expectFailure(t, func() { a.sitTea(id, "fall", "") })
	a.live[id].State["mapId"] = "wild_greenleaf"
	expectFailure(t, func() { a.playQin(id, "fall") })
	expectFailure(t, func() { a.hearQin(id) })
	a.live[id].State["mapId"] = laneTown
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.playQin(id, "fall") })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.hearQin(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.playQin(id, "tide") })
	a.live[id].State["stallId"] = ""
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.playQin(id, "eave") })
	a.live[id].State["tradeId"] = ""
	if num(a.folioRow(id)["qinN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || len(folioPins(a.folioRow(id))) != 1 {
		t.Fatal("rejected qin counted a tune, a tea, or dropped a pin")
	}
	a.period = "night"
	okRequest(t, a, "/api/qin", token, M{"listen": true})
	if num(a.folioRow(id)["qinN"]) != 0 || str(a.folioRow(id)["qinHeard"]) != "tide" || shownQin(a.live[id].State) != "听" || sealOn(t, a, id, "lane") {
		t.Fatalf("hear row=%v word=%s", a.folioRow(id), shownQin(a.live[id].State))
	}
	expectFailure(t, func() { a.playQin(id, "fall") })
	row := a.folioRow(id)
	row["qinAt"] = 0
	a.writeFolio(id, row)
	a.live[id].State["qinAt"] = 0
	a.live[id2].State["qinUntil"] = now() + qinShow
	a.live[id2].State["qinWord"] = "琴"
	a.live[id2].State["qinTune"] = "fall"
	okRequest(t, a, "/api/qin", token, M{"listen": true})
	if str(a.folioRow(id)["qinHeard"]) != "tide" {
		t.Fatal("a stranger's tune was heard")
	}
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	row = a.folioRow(id)
	row["qinAt"] = 0
	a.writeFolio(id, row)
	a.live[id].State["qinAt"] = 0
	a.hearQin(id)
	if str(a.folioRow(id)["qinHeard"]) != "fall" || num(a.folioRow(id)["qinN"]) != 0 {
		t.Fatalf("friend tune %+v", a.folioRow(id))
	}
	row = a.folioRow(id)
	row["qinAt"] = 0
	a.writeFolio(id, row)
	a.live[id].State["qinAt"] = 0
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/qin", token, M{"id": "fall"})
	if num(a.folioRow(id)["qinN"]) != 1 || str(a.folioRow(id)["qinTune"]) != "fall" || shownQin(a.live[id].State) != "琴" {
		t.Fatalf("play %+v word=%s", a.folioRow(id), shownQin(a.live[id].State))
	}
	if !sealOn(t, a, id, "lane") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "dew") {
		t.Fatalf("qin seals %+v", a.profile(id)["seals"])
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("lane seal landed on the name")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || str(a.live[id].State["mapId"]) != laneTown {
		t.Fatal("qin moved the player")
	}
	if len(folioPins(a.folioRow(id))) != 1 || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id)["lampDay"]) != 0 {
		t.Fatal("qin rewrote pins, tea, or lamps")
	}
	expectFailure(t, func() { a.playQin(id, "eave") })
	expectFailure(t, func() { a.hearQin(id) })
	a.sitTea(id, "wind", "")
	if num(a.folioRow(id)["teaN"]) != 1 || num(a.folioRow(id)["qinN"]) != 1 || !sealOn(t, a, id, "tea") {
		t.Fatal("tea no longer sits beside the qin")
	}
	if a.countItem(id, "bread") != bread || a.countItem(id, "dew_sprig") != dew || len(a.listMail(id)) != 0 {
		t.Fatal("qin moved bread, dew, or mail")
	}
	if str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook {
		t.Fatal("qin wrote the hearth or the daybook")
	}
	if num(a.player(id)["gold"]) != gold || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("qin changed gold or attack")
	}
	a.live[id].State["x"] = 500
	a.live[id].State["y"] = 400
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed {
		t.Fatalf("qin halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
}

func TestBoardHasNoStake(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name := str(a.player(id)["name"])
	name2 := str(a.player(id2)["name"])
	gold := num(a.player(id)["gold"])
	gold2 := num(a.player(id2)["gold"])
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	bread := a.countItem(id, "bread")
	bread2 := a.countItem(id2, "bread")
	mail := len(a.listMail(id2))
	expectFailure(t, func() { a.sitBoard(id, "own", "") })
	expectFailure(t, func() { a.sitBoard(id, "quiet", "") })
	expectFailure(t, func() { a.sitBoard(id, "first", name) })
	a.live[id].State["mapId"] = "wild_moonlake"
	expectFailure(t, func() { a.sitBoard(id, "first", "") })
	a.live[id].State["mapId"] = laneTown
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.sitBoard(id, "yield", "") })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.sitBoard(id, "watch", "") })
	a.live[id].State["safe"] = false
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.sitBoard(id, "first", "") })
	a.live[id].State["tradeId"] = ""
	if num(a.folioRow(id)["boardN"]) != 0 || num(a.folioRow(id)["teaN"]) != 0 || a.countItem(id, "bread") != bread {
		t.Fatal("rejected board counted a seat or moved bread")
	}
	okRequest(t, a, "/api/board", token, M{"id": "first"})
	if num(a.folioRow(id)["boardN"]) != 1 || str(a.folioRow(id)["boardLine"]) != "first" || shownBoard(a.live[id].State) != "棋" {
		t.Fatalf("alone %+v", a.folioRow(id))
	}
	if !sealOn(t, a, id, "lane") || sealOn(t, a, id, "tea") || num(a.folioRow(id)["qinN"]) != 0 {
		t.Fatal("board opened the wrong seal")
	}
	expectFailure(t, func() { a.sitBoard(id, "yield", "") })
	row := a.folioRow(id)
	row["boardAt"] = 0
	a.writeFolio(id, row)
	a.live[id].State["boardAt"] = 0
	expectFailure(t, func() { a.sitBoard(id, "quiet", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	expectFailure(t, func() { a.sitBoard(id, "quiet", name2) })
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_greenleaf"
	expectFailure(t, func() { a.sitBoard(id, "slow", name2) })
	a.live[id2].State["mapId"] = laneTown
	a.live[id2].State["boutId"] = "bout"
	expectFailure(t, func() { a.sitBoard(id, "corner", name2) })
	a.live[id2].State["boutId"] = ""
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	x2, y2 := num(a.live[id2].State["x"]), num(a.live[id2].State["y"])
	okRequest(t, a, "/api/board", token, M{"id": "quiet", "name": name2})
	if num(a.folioRow(id)["boardN"]) != 2 || num(a.folioRow(id2)["boardN"]) != 1 || !sealOn(t, a, id2, "lane") {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id)["boardN"], a.folioRow(id2)["boardN"])
	}
	if shownBoard(a.live[id2].State) != "棋" || num(a.folioRow(id)["teaN"]) != 0 || num(a.folioRow(id2)["teaN"]) != 0 {
		t.Fatal("board sat someone at tea or hid the word")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.live[id2].State["x"]) != x2 || num(a.live[id2].State["y"]) != y2 {
		t.Fatal("board moved someone")
	}
	if a.countItem(id, "bread") != bread || a.countItem(id2, "bread") != bread2 || len(a.listMail(id2)) != mail {
		t.Fatal("board moved items or mail")
	}
	if num(a.player(id)["gold"]) != gold || num(a.player(id2)["gold"]) != gold2 || num(a.live[id].Stats["atk"]) != atk || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("board paid gold or changed pace")
	}
	row = a.folioRow(id)
	row["boardAt"] = 0
	a.writeFolio(id, row)
	a.live[id].State["boardAt"] = 0
	them := a.folioRow(id2)
	them["boardAt"] = now() + boardWait
	a.writeFolio(id2, them)
	a.live[id2].State["boardAt"] = num(them["boardAt"])
	expectFailure(t, func() { a.sitBoard(id, "slow", name2) })
	if num(a.folioRow(id)["boardN"]) != 2 {
		t.Fatal("a busy friend still took the host's seat")
	}
}

func TestBirdsAreCosmetic(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	gold := num(a.player(id)["gold"])
	exp := num(a.player(id)["exp"])
	bread := a.countItem(id, "bread")
	dew := a.countItem(id, "dew_sprig")
	fish := a.countItem(id, "fish_silver")
	castAt := num(a.player(id)["cast_at"])
	gather := a.track(id, "life:gather")
	hearth := str(a.player(id)["hearth"])
	daybook := str(a.player(id)["daybook"])
	mail := len(a.listMail(id))
	if a.def("items", "dew_sprig") == nil || a.def("items", "sparrow_crumb") != nil {
		t.Fatal("dew missing or a crumb item was added")
	}
	a.live[id].State["mapId"] = "wild_greenleaf"
	expectFailure(t, func() { a.feedBirds(id) })
	a.live[id].State["mapId"] = laneTown
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.feedBirds(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.feedBirds(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.feedBirds(id) })
	a.live[id].State["stallId"] = ""
	spawn := obj(a.def("maps", laneTown)["spawn"])
	a.live[id].State["x"] = 40
	a.live[id].State["y"] = 40
	expectFailure(t, func() { a.feedBirds(id) })
	if num(a.folioRow(id)["birdDay"]) == guildDay(now()) {
		t.Fatal("a far scatter still took today")
	}
	full := []M{}
	for i := 0; i < birdCap; i++ {
		full = append(full, M{"name": "雀", "x": float64(i * 8), "y": 20})
	}
	a.writeBirds(M{"day": guildDay(now()), "rows": full})
	a.live[id].State["x"] = spawn["x"]
	a.live[id].State["y"] = spawn["y"]
	expectFailure(t, func() { a.feedBirds(id) })
	if num(a.folioRow(id)["birdDay"]) == guildDay(now()) || len(a.birdSpots()) != birdCap {
		t.Fatal("a full square still took today's scatter")
	}
	a.writeBirds(M{"day": guildDay(now()) - 1, "rows": full})
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/birds", token, M{})
	spots := a.birdSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("birds %+v want %v,%v", spots, x, y)
	}
	if num(a.folioRow(id)["birdN"]) != 1 || !sealOn(t, a, id, "lane") || sealOn(t, a, id, "dew") || sealOn(t, a, id, "tea") {
		t.Fatalf("bird seals %+v", a.profile(id)["seals"])
	}
	snap := a.snapshot(a.live[id], now())
	if len(objects(snap["birds"])) != 1 || snap["lamps"] != nil {
		t.Fatalf("town snap birds=%v lamps=%v", snap["birds"], snap["lamps"])
	}
	a.live[id].State["mapId"] = "wild_greenleaf"
	snap = a.snapshot(a.live[id], now())
	if snap["birds"] != nil {
		t.Fatal("forest snapshot grew sparrows")
	}
	a.live[id].State["mapId"] = laneTown
	expectFailure(t, func() { a.feedBirds(id) })
	if len(a.birdSpots()) != 1 || a.countItem(id, "dew_sprig") != dew || a.countItem(id, "bread") != bread || a.countItem(id, "fish_silver") != fish {
		t.Fatal("second scatter changed the creel or the square")
	}
	if len(a.lampSpots()) != 0 || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("birds wrote lamps or the rod")
	}
	if num(a.track(id, "life:gather")["level"]) != num(gather["level"]) || num(a.track(id, "life:gather")["exp"]) != num(gather["exp"]) {
		t.Fatal("birds raised gather")
	}
	if len(a.listMail(id)) != mail || str(a.player(id)["hearth"]) != hearth || str(a.player(id)["daybook"]) != daybook {
		t.Fatal("birds wrote mail, hearth, or the daybook")
	}
	if num(a.folioRow(id)["teaN"]) != 0 || num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y {
		t.Fatal("birds sat tea or moved the player")
	}
	row := a.folioRow(id)
	row["birdDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeBirds(M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.feedBirds(id)
	spots = a.birdSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old sparrows %+v", spots)
	}
	if num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("birds changed pace, gold, or exp")
	}
}

func TestEaveDoesNotChangeTheRain(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	weather := str(a.weather["id"])
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	gold := num(a.player(id)["gold"])
	exp := num(a.player(id)["exp"])
	veils := js(veilCatalog)
	spawns := js(a.def("maps", "wild_greenleaf")["spawns"])
	townSpawns := js(a.def("maps", laneTown)["spawns"])
	a.live[id].State["x"] = porchX
	a.live[id].State["y"] = porchY
	a.period = "day"
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.stepEave(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.stepEave(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["tradeId"] = "trade"
	expectFailure(t, func() { a.stepEave(id) })
	a.live[id].State["tradeId"] = ""
	a.live[id].State["mapId"] = "wild_greenleaf"
	a.period = "morning"
	if gameErr(t, func() { a.stepEave(id) }) != "檐下只在星落镇" {
		t.Fatal("forest drizzle was treated as the town eave")
	}
	a.live[id].State["mapId"] = laneTown
	a.period = "night"
	if gameErr(t, func() { a.stepEave(id) }) != "街上这会儿没下雨" {
		t.Fatal("night shelter was allowed")
	}
	a.period = "day"
	a.live[id].State["x"] = 600
	a.live[id].State["y"] = 500
	if gameErr(t, func() { a.stepEave(id) }) != "再走近檐下" {
		t.Fatal("the square counted as the eave")
	}
	if num(a.folioRow(id)["eaveN"]) != 0 {
		t.Fatal("rejected shelter counted")
	}
	a.live[id].State["x"] = porchX
	a.live[id].State["y"] = porchY
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	okRequest(t, a, "/api/eave", token, M{})
	if num(a.folioRow(id)["eaveN"]) != 1 || shownEave(a.live[id].State) != "檐" || !sealOn(t, a, id, "lane") || sealOn(t, a, id, "tea") {
		t.Fatalf("eave %+v seals %+v", a.folioRow(id), a.profile(id)["seals"])
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || str(a.live[id].State["mapId"]) != laneTown {
		t.Fatal("shelter moved the player")
	}
	if str(a.weather["id"]) != weather || js(veilCatalog) != veils {
		t.Fatal("shelter rewrote the sky or the veil list")
	}
	if str(a.veilNow("wild_greenleaf", "morning")["id"]) != "leaf_drizzle" || str(a.veilNow("town_starfall", "day")["id"]) != "town_drizzle" || a.veilNow("town_starfall", "night") != nil {
		t.Fatal("shelter retargeted the drizzle")
	}
	if js(a.def("maps", "wild_greenleaf")["spawns"]) != spawns || js(a.def("maps", laneTown)["spawns"]) != townSpawns {
		t.Fatal("shelter edited encounter spawns")
	}
	snap := a.snapshot(a.live[id], now())
	if str(obj(snap["veil"])["id"]) != "town_drizzle" || str(obj(snap["self"])["eave"]) != "檐" {
		t.Fatalf("snap veil=%v eave=%v", snap["veil"], obj(snap["self"])["eave"])
	}
	expectFailure(t, func() { a.stepEave(id) })
	if num(a.folioRow(id)["eaveN"]) != 1 || num(a.folioRow(id)["teaN"]) != 0 {
		t.Fatal("a second shelter or a tea was counted")
	}
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", laneTown), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatalf("eave halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
	if num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp || str(a.plateOf(a.live[id])) != "" {
		t.Fatal("eave changed gold, exp, or the name")
	}
}
