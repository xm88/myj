// V0.2.7：采露、登门、功绩和镇灯。税、步速、伤害、掉落和门没有改。

package main

import "testing"

func TestHearthLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || a.constant("bankCap") != 80 {
		t.Fatalf("tax=%v bag=%v bank=%v", a.constant("marketTax"), a.constant("bagCap"), a.constant("bankCap"))
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.2.8" || str(cfg["version"]) != "0.2.8" {
		t.Fatalf("version health=%v config=%v", health["version"], cfg["version"])
	}
	item := a.def("items", pinchItem)
	if str(item["name"]) != "露芽" || !truth(item["bound"]) || num(item["sell"]) != 0 || str(item["kind"]) != "material" {
		t.Fatalf("sprig %+v", item)
	}
	for _, recipe := range objects(a.data["recipes"]) {
		if str(obj(recipe["output"])["itemId"]) == pinchItem {
			t.Fatal("sprig is a recipe output")
		}
		for _, input := range objects(recipe["inputs"]) {
			if str(input["itemId"]) == pinchItem {
				t.Fatal("sprig is a recipe input")
			}
		}
	}
	for _, blend := range blendCatalog {
		if str(obj(blend["output"])["itemId"]) == pinchItem {
			t.Fatal("sprig is a blend")
		}
	}
	if len(objects(a.profile(id)["seals"])) != len(sealCatalog) || len(objects(obj(a.profile(id)["visit"])["lines"])) != len(visitLines) {
		t.Fatalf("catalog seals=%v lines=%v", a.profile(id)["seals"], a.profile(id)["visit"])
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("seals leaked into titles")
	}
	speed := num(a.live[id].Stats["speed"])
	okRequest(t, a, "/api/profile", token, nil)
	if num(a.live[id].Stats["speed"]) != speed || num(a.snapshot(a.live[id], now())["self"].(M)["speed"]) != speed {
		t.Fatal("opening the profile changed speed")
	}
}

func TestPinchDewIsASprig(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	gold := num(a.player(id)["gold"])
	exp := num(a.player(id)["exp"])
	x, y := num(a.live[id].State["x"]), num(a.live[id].State["y"])
	expectFailure(t, func() { a.pinchDew(id) })
	a.live[id].State["mapId"] = "town_starfall"
	expectFailure(t, func() { a.pinchDew(id) })
	a.live[id].State["mapId"] = pinchMap
	okRequest(t, a, "/api/pinch", token, M{})
	if a.countItem(id, pinchItem) != 1 || !sealOn(t, a, id, "dew") || sealOn(t, a, id, "shore") {
		t.Fatalf("after pinch count=%v seals=%v", a.countItem(id, pinchItem), a.profile(id)["seals"])
	}
	expectFailure(t, func() { a.pinchDew(id) })
	if a.countItem(id, pinchItem) != 1 {
		t.Fatal("cooldown still granted a sprig")
	}
	track := a.track(id, "life:gather")
	if num(track["level"]) != 1 || num(track["exp"]) != 0 || truth(a.bookRow(id)["hand"]) {
		t.Fatalf("gather %+v hand %v", track, a.bookRow(id)["hand"])
	}
	sprig := a.one("SELECT id FROM player_items WHERE player_id=? AND template_id=? AND location='bag'", id, pinchItem)
	expectFailure(t, func() { a.sellShop(id, str(sprig["id"]), 1) })
	expectFailure(t, func() { a.listOrder(id, str(sprig["id"]), 1, 10) })
	expectFailure(t, func() { a.storage(id, str(sprig["id"]), "deposit", 1, "stock") })
	expectFailure(t, func() { a.useItem(id, str(sprig["id"])) })
	if a.countItem(id, pinchItem) != 1 || num(a.player(id)["gold"]) != gold {
		t.Fatal("sprig left the bag or paid gold")
	}
	a.live[id].State["safe"] = true
	a.live[id].State["pinchUntil"] = 0
	expectFailure(t, func() { a.pinchDew(id) })
	a.live[id].State["safe"] = false
	a.live[id].State["boutId"] = "bout"
	expectFailure(t, func() { a.pinchDew(id) })
	a.live[id].State["boutId"] = ""
	readyPinch(a, id)
	okRequest(t, a, "/api/pinch", token, M{})
	if a.countItem(id, pinchItem) != 2 {
		t.Fatal("second pinch did not stack")
	}
	if num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp {
		t.Fatal("pinching changed pace, gold, or exp")
	}
	if num(a.live[id].State["x"]) != x || num(a.live[id].State["y"]) != y || str(a.live[id].State["mapId"]) != pinchMap {
		t.Fatal("pinching moved the player")
	}
}

func TestPinchMailsWhenBagIsFull(t *testing.T) {
	a := testApp(t)
	_, id := newGuest(t, a)
	a.attach(id, nil)
	a.live[id].State["mapId"] = pinchMap
	for a.slots(id, "bag") < a.constant("bagCap") {
		a.run("INSERT INTO player_items(id,player_id,template_id,count,location,created_at) VALUES(?,?,?,1,'bag',?)", uid(), id, "pad_"+uid(), now())
	}
	a.pinchDew(id)
	if a.countItem(id, pinchItem) != 0 {
		t.Fatal("full bag kept the sprig")
	}
	found := false
	for _, letter := range a.listMail(id) {
		if str(letter["title"]) != "背包满了" || truth(letter["claimed"]) {
			continue
		}
		for _, item := range objects(obj(letter["attachments"])["items"]) {
			if str(item["templateId"]) == pinchItem && num(item["count"]) == 1 {
				found = true
			}
		}
	}
	if !found {
		t.Fatal("full bag did not mail the sprig")
	}
	track := a.track(id, "life:gather")
	if num(track["level"]) != 1 || num(track["exp"]) != 0 {
		t.Fatal("mailed sprig raised gather")
	}
}

func TestVisitGiftMovesOneSprig(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	token2, id2 := newGuest(t, a)
	_, id3 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	name := str(a.player(id)["name"])
	name2 := str(a.player(id2)["name"])
	name3 := str(a.player(id3)["name"])
	gold := num(a.player(id)["gold"])
	gold2 := num(a.player(id2)["gold"])
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	a.live[id].State["mapId"] = pinchMap
	a.pinchDew(id)
	expectFailure(t, func() { a.giveVisit(id, name2, "gate") })
	expectFailure(t, func() { a.giveVisit(id, name, "gate") })
	expectFailure(t, func() { a.giveVisit(id, name2, "poem") })
	if a.countItem(id, pinchItem) != 1 {
		t.Fatal("rejected visit consumed a sprig")
	}
	a.requestFriend(id, name2)
	row := a.one("SELECT id FROM friends WHERE from_id=? AND to_id=? AND status='pending'", id, id2)
	okRequest(t, a, "/api/friends/accept", token2, M{"id": row["id"]})
	expectFailure(t, func() { a.giveVisit(id, name3, "grove") })
	okRequest(t, a, "/api/visit", token, M{"name": name2, "id": "grove"})
	if a.countItem(id, pinchItem) != 0 || a.countItem(id2, pinchItem) != 0 || !sealOn(t, a, id, "visit") {
		t.Fatalf("gift counts sender=%v receiver=%v", a.countItem(id, pinchItem), a.countItem(id2, pinchItem))
	}
	var letter M
	for _, row := range a.listMail(id2) {
		if str(row["title"]) == "登门留礼" {
			letter = row
		}
	}
	items := objects(obj(letter["attachments"])["items"])
	if letter == nil || truth(letter["claimed"]) || str(letter["sender"]) != name || str(letter["body"]) != "林边的露还新鲜，分你一枝。" || len(items) != 1 || str(items[0]["templateId"]) != pinchItem || num(items[0]["count"]) != 1 {
		t.Fatalf("letter %+v", letter)
	}
	okRequest(t, a, "/api/mail/claim", token2, M{"id": letter["id"]})
	if a.countItem(id2, pinchItem) != 1 {
		t.Fatal("claim did not deliver the sprig")
	}
	readyPinch(a, id)
	a.pinchDew(id)
	expectFailure(t, func() { a.giveVisit(id, name2, "porch") })
	if a.countItem(id, pinchItem) != 1 || num(a.player(id)["gold"]) != gold || num(a.player(id2)["gold"]) != gold2 {
		t.Fatal("second visit of the day moved a sprig or gold")
	}
	rowH := a.hearthRow(id)
	rowH["giftDay"] = guildDay(now()) - 1
	a.writeHearth(id, rowH)
	them := a.hearthRow(id2)
	them["gotDay"] = guildDay(now())
	them["got"] = visitInCap
	a.writeHearth(id2, them)
	expectFailure(t, func() { a.giveVisit(id, name2, "porch") })
	if a.countItem(id, pinchItem) != 1 {
		t.Fatal("full porch consumed a sprig")
	}
	them["got"] = visitInCap - 1
	a.writeHearth(id2, them)
	okRequest(t, a, "/api/visit", token, M{"name": name2, "id": "porch"})
	if a.countItem(id, pinchItem) != 0 || num(a.hearthRow(id2)["got"]) != visitInCap {
		t.Fatalf("next day sender=%v got=%v", a.countItem(id, pinchItem), a.hearthRow(id2)["got"])
	}
	if num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk {
		t.Fatal("visit changed the pace")
	}
	note := a.one("SELECT attachments FROM mail WHERE player_id=? AND title='驿站短信'", id2)
	if note != nil {
		t.Fatal("visit wrote a plain note")
	}
}

func TestSealsStayOffThePlate(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	speed := num(a.live[id].Stats["speed"])
	atk := num(a.live[id].Stats["atk"])
	for _, sid := range []string{"dew", "visit", "shore", "path", "wave", "idle"} {
		if sealOn(t, a, id, sid) {
			t.Fatalf("fresh seal %s was open", sid)
		}
	}
	a.live[id].State["mapId"] = "town_starfall"
	okRequest(t, a, "/api/cast", token, M{})
	if !sealOn(t, a, id, "shore") || str(a.plateOf(a.live[id])) != "" {
		t.Fatal("shore seal did not stay off the name")
	}
	a.live[id].State["emoteAt"] = 0
	okRequest(t, a, "/api/emote", token, M{"id": "wave"})
	if !sealOn(t, a, id, "wave") {
		t.Fatal("wave seal stayed dark")
	}
	a.writeBook(id, M{"speak": true, "stride": true, "hand": true})
	okRequest(t, a, "/api/day/claim", token, M{})
	if !sealOn(t, a, id, "idle") || str(a.player(id)["title_id"]) != "" {
		t.Fatal("idle seal equipped a title")
	}
	_, id, _, id2 := bondTrail(t, a)
	speed = num(a.live[id].Stats["speed"])
	atk = num(a.live[id].Stats["atk"])
	a.sayTrail(id, "heard")
	if sealOn(t, a, id, "path") {
		t.Fatal("one line lit the path seal")
	}
	a.sayTrail(id2, "kit")
	if !sealOn(t, a, id, "path") || !sealOn(t, a, id2, "path") {
		t.Fatal("bond did not light the path seal")
	}
	a.leaveTrail(id)
	if !sealOn(t, a, id, "path") || str(a.plateOf(a.live[id])) != "" {
		t.Fatalf("path seal after leave plate=%s", a.plateOf(a.live[id]))
	}
	if num(a.live[id].Stats["speed"]) != speed || num(a.live[id].Stats["atk"]) != atk || a.constant("marketTax") != 0.05 {
		t.Fatal("seals changed pace or tax")
	}
}

func sealOn(t *testing.T, a *App, id, sid string) bool {
	t.Helper()
	for _, row := range objects(a.profile(id)["seals"]) {
		if str(row["id"]) == sid {
			return truth(row["open"])
		}
	}
	t.Fatalf("missing seal %s", sid)
	return false
}

func readyPinch(a *App, id string) {
	row := a.hearthRow(id)
	row["pinchAt"] = 0
	a.writeHearth(id, row)
	if l := a.live[id]; l != nil {
		l.State["pinchUntil"] = 0
	}
}
