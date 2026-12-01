// V0.2.8：地图书签、茶席、放河灯和时令细雨。税、步速、伤害、掉落和门没有改。

package main

import "testing"

func TestLifePackLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || a.constant("bankCap") != 80 {
		t.Fatalf("tax=%v bag=%v bank=%v", a.constant("marketTax"), a.constant("bagCap"), a.constant("bankCap"))
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.3.3" || str(cfg["version"]) != "0.3.3" || len(objects(cfg["veils"])) != len(veilCatalog) {
		t.Fatalf("version health=%v config=%v veils=%v", health["version"], cfg["version"], cfg["veils"])
	}
	seals := objects(a.profile(id)["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	want := []string{"dew", "visit", "shore", "path", "wave", "idle", "tea"}
	got := map[string]bool{}
	for _, row := range seals {
		got[str(row["id"])] = true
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
		t.Fatal("tea seal leaked into titles")
	}
	for _, row := range a.titleList(id) {
		if str(row["id"]) == "tea" {
			t.Fatal("tea is a title")
		}
	}
	speed := num(a.live[id].Stats["speed"])
	okRequest(t, a, "/api/profile", token, nil)
	if num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("opening the profile changed speed")
	}
	for _, veil := range veilCatalog {
		if veil["speed"] != nil || veil["atk"] != nil || veil["encounter"] != nil {
			t.Fatal("veil carries a combat field")
		}
	}
}

func TestBookmarkRecallDoesNotTravel(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	l := a.live[id]
	speed := num(l.Stats["speed"])
	atk := num(l.Stats["atk"])
	gold := num(a.player(id)["gold"])
	exp := num(a.player(id)["exp"])
	x, y := num(l.State["x"]), num(l.State["y"])
	expectFailure(t, func() { a.pinPlace(id, "wild_greenleaf", "林口") })
	expectFailure(t, func() { a.pinPlace(id, "no_such_map", "空") })
	expectFailure(t, func() { a.pinPlace(id, "town_starfall", "") })
	expectFailure(t, func() { a.pinPlace(id, "town_starfall", "一二三四五六七") })
	if num(l.State["x"]) != x || str(l.State["mapId"]) != "town_starfall" {
		t.Fatal("rejected bookmark moved the player")
	}
	body := okRequest(t, a, "/api/bookmark", token, M{"mapId": "town_starfall", "name": "镇 口"})
	pins := objects(obj(body["folio"])["pins"])
	if len(pins) != 1 || str(pins[0]["name"]) != "镇口" || str(pins[0]["mapId"]) != "town_starfall" {
		t.Fatalf("pin %+v", pins)
	}
	expectFailure(t, func() { a.pinPlace(id, "town_starfall", "另一") })
	if num(l.State["x"]) != x || num(l.State["y"]) != y || str(l.State["mapId"]) != "town_starfall" {
		t.Fatal("pinning moved the player")
	}
	if str(a.player(id)["marks"]) != "[]" || str(a.player(id)["hearth"]) != "{}" {
		t.Fatalf("bookmark wrote marks=%s hearth=%s", a.player(id)["marks"], a.player(id)["hearth"])
	}
	a.touchAlbum(id, func(j M) {
		maps := journalBag(j, "maps")
		for _, mid := range []string{"wild_greenleaf", "wild_moonlake", "wild_redrock", "wild_thunder"} {
			maps[mid] = true
		}
	})
	a.pinPlace(id, "wild_greenleaf", "林口")
	a.pinPlace(id, "wild_moonlake", "湖")
	a.pinPlace(id, "wild_redrock", "矿")
	expectFailure(t, func() { a.pinPlace(id, "wild_thunder", "谷") })
	if len(folioPins(a.folioRow(id))) != pinCap {
		t.Fatalf("cap %v", a.folioRow(id)["pins"])
	}
	expectFailure(t, func() { a.unpinPlace(id, "missing") })
	expectFailure(t, func() { a.openPlace(id, "missing") })
	if num(l.State["x"]) != x || str(l.State["mapId"]) != "town_starfall" {
		t.Fatal("a missing bookmark moved the player")
	}
	a.enter(l, "wild_greenleaf", true)
	fx, fy := num(l.State["x"]), num(l.State["y"])
	town := folioPins(a.folioRow(id))[0]
	okRequest(t, a, "/api/bookmark/open", token, M{"id": town["id"]})
	if str(l.State["mapId"]) != "wild_greenleaf" || num(l.State["x"]) != fx || num(l.State["y"]) != fy {
		t.Fatal("opening a bookmark traveled")
	}
	if str(a.folioRow(id)["recall"]) != str(town["id"]) {
		t.Fatal("recall was not kept")
	}
	msg := gameErr(t, func() { a.travel(id, "town_starfall") })
	if msg != "野外要走传送门，或者先回星落镇" || str(l.State["mapId"]) != "wild_greenleaf" {
		t.Fatalf("wild travel %q map=%s", msg, l.State["mapId"])
	}
	okRequest(t, a, "/api/bookmark/forget", token, M{"id": town["id"]})
	if str(a.folioRow(id)["recall"]) != "" {
		t.Fatal("forgetting the open slip left the recall")
	}
	if num(l.Stats["speed"]) != speed || num(l.Stats["atk"]) != atk || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("bookmarks changed pace, gold, or exp")
	}
}

func TestTeaSeatIsOnlyTalk(t *testing.T) {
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
	expectFailure(t, func() { a.sitTea(id, "poem", "") })
	expectFailure(t, func() { a.sitTea(id, "across", "") })
	expectFailure(t, func() { a.sitTea(id, "own", name) })
	a.live[id].State["mapId"] = "wild_greenleaf"
	expectFailure(t, func() { a.sitTea(id, "own", "") })
	a.live[id].State["mapId"] = teaMap
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.sitTea(id, "own", "") })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.sitTea(id, "own", "") })
	a.live[id].State["safe"] = false
	a.live[id].State["stallId"] = "stall"
	expectFailure(t, func() { a.sitTea(id, "own", "") })
	a.live[id].State["stallId"] = ""
	if num(a.folioRow(id)["teaN"]) != 0 || a.countItem(id, "bread") != bread {
		t.Fatal("rejected tea counted a seat or moved bread")
	}
	okRequest(t, a, "/api/tea", token, M{"id": "wind"})
	if num(a.folioRow(id)["teaN"]) != 1 || !sealOn(t, a, id, "tea") || sealOn(t, a, id, "dew") {
		t.Fatalf("seat seals %+v", a.profile(id)["seals"])
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("tea seal landed on the name")
	}
	expectFailure(t, func() { a.sitTea(id, "own", "") })
	if num(a.folioRow(id)["teaN"]) != 1 {
		t.Fatal("warm tea sat again")
	}
	row := a.folioRow(id)
	row["teaAt"] = 0
	a.writeFolio(id, row)
	a.live[id].State["teaAt"] = 0
	expectFailure(t, func() { a.sitTea(id, "own", name2) })
	a.requestFriend(id, name2)
	pending := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	expectFailure(t, func() { a.sitTea(id, "across", name2) })
	okRequest(t, a, "/api/friends/accept", token2, M{"id": pending["id"]})
	a.live[id2].State["mapId"] = "wild_moonlake"
	expectFailure(t, func() { a.sitTea(id, "across", name2) })
	a.live[id2].State["mapId"] = teaMap
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	x2, y2 := num(a.live[id2].State["x"]), num(a.live[id2].State["y"])
	okRequest(t, a, "/api/tea", token, M{"id": "road", "name": name2})
	if num(a.folioRow(id)["teaN"]) != 2 || num(a.folioRow(id2)["teaN"]) != 1 || !sealOn(t, a, id2, "tea") {
		t.Fatalf("together host=%v guest=%v", a.folioRow(id)["teaN"], a.folioRow(id2)["teaN"])
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || num(a.live[id2].State["x"]) != x2 || num(a.live[id2].State["y"]) != y2 {
		t.Fatal("tea moved someone")
	}
	if a.countItem(id, "bread") != bread || a.countItem(id2, "bread") != bread2 || len(a.listMail(id2)) != mail {
		t.Fatal("tea moved items or mail")
	}
	if num(a.player(id)["gold"]) != gold || num(a.player(id2)["gold"]) != gold2 {
		t.Fatal("tea paid gold")
	}
	if shownTea(a.live[id].State) != "茶" || shownTea(a.live[id2].State) != "茶" {
		t.Fatal("tea word missing")
	}
	a.live[id].State["x"] = 500
	a.live[id].State["y"] = 400
	a.live[id].State["inputX"] = 1
	a.live[id].State["inputY"] = 0
	before := num(a.live[id].State["x"])
	move(a.def("maps", teaMap), a.live[id], 1)
	if num(a.live[id].State["x"]) <= before+1 || num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatalf("tea halted walk x=%v speed=%v", a.live[id].State["x"], a.live[id].Stats["speed"])
	}
}

func TestLampDoesNotFish(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	gold := num(a.player(id)["gold"])
	exp := num(a.player(id)["exp"])
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	expectFailure(t, func() { a.floatLamp(id) })
	a.live[id].State["mapId"] = lampMap
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.floatLamp(id) })
	a.live[id].State["boutId"] = ""
	a.live[id].State["safe"] = true
	expectFailure(t, func() { a.floatLamp(id) })
	a.live[id].State["safe"] = false
	full := []M{}
	for i := 0; i < lampCap; i++ {
		full = append(full, M{"name": "灯", "x": float64(i * 10), "y": 20})
	}
	a.writeLamps(M{"day": guildDay(now()), "rows": full})
	expectFailure(t, func() { a.floatLamp(id) })
	if num(a.folioRow(id)["lampDay"]) == guildDay(now()) || len(a.lampSpots()) != lampCap {
		t.Fatal("a full lake still took today's lamp")
	}
	a.writeLamps(M{"day": guildDay(now()) - 1, "rows": full})
	fish := a.countItem(id, "fish_silver")
	castAt := num(a.player(id)["cast_at"])
	gather := a.track(id, "life:gather")
	okRequest(t, a, "/api/lamp", token, M{})
	if a.countItem(id, "fish_silver") != fish || num(a.player(id)["cast_at"]) != castAt {
		t.Fatal("lamp changed the rod or the creel")
	}
	if num(a.track(id, "life:gather")["level"]) != num(gather["level"]) || num(a.track(id, "life:gather")["exp"]) != num(gather["exp"]) {
		t.Fatal("lamp raised gather")
	}
	spots := a.lampSpots()
	if len(spots) != 1 || str(spots[0]["name"]) != str(a.player(id)["name"]) || num(spots[0]["x"]) != x || num(spots[0]["y"]) != y {
		t.Fatalf("lamp %+v want %v,%v", spots, x, y)
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || str(a.live[id].State["mapId"]) != lampMap {
		t.Fatal("lamp moved the player")
	}
	expectFailure(t, func() { a.floatLamp(id) })
	if a.countItem(id, "fish_silver") != fish {
		t.Fatal("second lamp fished")
	}
	a.castLine(id)
	if a.countItem(id, "fish_silver") != fish+1 || num(a.player(id)["cast_at"]) <= castAt {
		t.Fatal("cast no longer fishes after a lamp")
	}
	if len(a.lampSpots()) != 1 {
		t.Fatal("cast added a lamp")
	}
	row := a.folioRow(id)
	row["lampDay"] = guildDay(now()) - 1
	a.writeFolio(id, row)
	a.writeLamps(M{"day": guildDay(now()) - 1, "rows": []M{{"name": "旧", "x": 1, "y": 1}}})
	a.floatLamp(id)
	spots = a.lampSpots()
	if len(spots) != 1 || str(spots[0]["name"]) == "旧" {
		t.Fatalf("next day kept old lamps %+v", spots)
	}
	if num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("lamp changed pace, gold, or exp")
	}
	if str(a.player(id)["hearth"]) != "{}" {
		t.Fatal("lamp wrote the hearth row")
	}
}

func TestVeilDoesNotTouchTheFight(t *testing.T) {
	a := testApp(t)
	_, id := newGuest(t, a)
	a.attach(id, nil)
	weather := str(a.weather["id"])
	period := a.period
	speed := num(a.live[id].Stats["speed"])
	if str(a.veilNow("wild_greenleaf", "day")["id"]) != "leaf_drizzle" || str(a.veilNow("wild_greenleaf", "morning")["name"]) != "林间细雨" {
		t.Fatal("forest veil missing")
	}
	if str(a.veilNow("town_starfall", "day")["id"]) != "town_drizzle" {
		t.Fatal("town day veil missing")
	}
	if a.veilNow("town_starfall", "night") != nil || a.veilNow("wild_moonlake", "day") != nil || a.veilNow("wild_greenleaf", "dusk") != nil {
		t.Fatal("veil spread to the wrong hour or map")
	}
	a.period = "day"
	snap := a.snapshot(a.live[id], now())
	if str(obj(snap["veil"])["id"]) != "town_drizzle" {
		t.Fatalf("snapshot veil %+v", snap["veil"])
	}
	a.period = "night"
	snap = a.snapshot(a.live[id], now())
	if snap["veil"] != nil {
		t.Fatal("night snapshot still rained")
	}
	a.live[id].State["mapId"] = "wild_greenleaf"
	a.period = "morning"
	snap = a.snapshot(a.live[id], now())
	if str(obj(snap["veil"])["id"]) != "leaf_drizzle" || snap["lamps"] != nil {
		t.Fatalf("forest snap veil=%v lamps=%v", snap["veil"], snap["lamps"])
	}
	a.period = period
	if str(a.weather["id"]) != weather || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("veil rewrote the sky or the pace")
	}
	spawns := js(a.def("maps", "wild_greenleaf")["spawns"])
	_ = a.veilNow("wild_greenleaf", "day")
	if js(a.def("maps", "wild_greenleaf")["spawns"]) != spawns {
		t.Fatal("veil edited encounter spawns")
	}
}

func gameErr(t *testing.T, fn func()) string {
	t.Helper()
	var msg string
	func() {
		defer func() {
			e := recover()
			ge, ok := e.(GameError)
			if !ok {
				t.Fatalf("got %v", e)
			}
			msg = ge.Message
		}()
		fn()
	}()
	return msg
}
