// V0.3.7：功绩板记下细事，并补灯印、书印、橱印、友印。
// 税、步速、伤害、掉落、门和原来的印没有改。印不进称谓。

package main

import "testing"

func TestMeritBoardKeepsTheOldSeals(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 {
		t.Fatalf("tax=%v bag=%v", a.constant("marketTax"), a.constant("bagCap"))
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.5.0" || str(cfg["version"]) != "0.5.0" {
		t.Fatalf("version health=%v config=%v", health["version"], cfg["version"])
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	seals := objects(body["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	want := []string{"dew", "visit", "shore", "path", "wave", "idle", "tea", "lane", "yard", "niche", "bed", "hall", "stove", "crib", "mill", "loom", "kiln", "brew", "pair", "anvil", "gilt", "school", "kite", "star", "wine", "fan", "flora", "parasol", "pastry", "sugar", "knot", "lamp", "pin", "look", "friend"}
	names := map[string]string{
		"dew": "露印", "visit": "登门印", "shore": "岸边印", "path": "路印", "wave": "招呼印", "idle": "闲印",
		"tea": "茶印", "lane": "巷印", "yard": "院印", "niche": "龛印", "bed": "圃印", "hall": "塾印",
		"stove": "灶印", "crib": "槽印", "mill": "磨印", "loom": "绣印", "kiln": "窑印", "brew": "药印", "pair": "宠印", "anvil": "造印", "gilt": "金印", "school": "师印", "kite": "鸢印", "star": "星印", "wine": "酒印", "fan": "扇印", "flora": "花印", "parasol": "伞印", "pastry": "糕印", "sugar": "糖印", "knot": "结印", "lamp": "灯印", "pin": "书印", "look": "橱印", "friend": "友印",
	}
	needs := map[string]string{
		"dew":    "在翠叶森林采过露芽",
		"visit":  "把露芽留给过一位好友",
		"shore":  "在星落镇或月光湖抛过竿",
		"path":   "路谊往前走过一步",
		"wave":   "跟旁边的人打过招呼",
		"idle":   "收下过一次「今日有闲」",
		"tea":    "在星落镇坐过一次茶席",
		"lane":   "在星落镇抚过琴、对过弈、喂过雀，或在檐下躲过雨",
		"yard":   "在星落镇扫过阶、晾过巾、打过井水，或贴过墙笺",
		"niche":  "在星落镇上过香、摇过铃、供过果，或问过安",
		"bed":    "在星落镇培过土、插过枝、拂过叶，或问过圃",
		"hall":   "在星落镇研过墨、铺过纸、拂过案，或问过句",
		"stove":  "在星落镇添过柴、温过粥、拂过灶，或问过灶",
		"crib":   "在星落镇添过料、换过料、拂过槽，或问过槽",
		"mill":   "在星落镇推过磨、换过箩、拂过磨，或问过磨",
		"loom":   "在星落镇穿过针、换过样、拂过架，或问过绣",
		"kiln":   "在星落镇揉过坯、换过釉、拂过轮，或问过窑",
		"brew":   "在星落镇炼过药",
		"pair":   "在星落镇合过宠",
		"anvil":  "在星落镇打造过一下",
		"gilt":   "在星落镇炼过金",
		"school": "在星落镇拜过师、练过师门技能，或交过师门任务",
		"kite":   "在星落镇起过鸢、换过鸢、收过线，或问过鸢",
		"star":   "在星落镇望过星、换过图、拂过台，或问过星",
		"wine":   "在星落镇温过酒、换过杯、拂过桌，或问过酒",
		"fan":    "在星落镇开过扇、换过面、拂过扇，或问过扇",
		"flora":  "在星落镇插过花、换过花、拂过瓶，或问过花",
		"parasol": "在星落镇撑过伞、换过伞、拂过伞，或问过伞",
		"pastry":  "在星落镇蒸过糕、换过糕、拂过屉，或问过糕",
		"sugar":   "在星落镇画过糖、换过糖、拂过板，或问过糖",
		"knot":    "在星落镇编过结、换过结、拂过结，或问过结",
		"lamp":   "在月光湖放过一盏河灯",
		"pin":    "在世界地图上夹过一面书签",
		"look":   "在衣橱记下过一套样子",
		"friend": "和一位旅人成为过好友",
	}
	bands := map[string]string{
		"dew": "门口", "visit": "门口", "shore": "门口", "path": "门口", "wave": "门口", "idle": "门口",
		"tea": "镇上", "lane": "镇上", "yard": "镇上", "niche": "镇上", "bed": "镇上", "hall": "镇上",
		"stove": "镇上", "crib": "镇上", "mill": "镇上", "loom": "镇上", "kiln": "镇上", "brew": "镇上", "pair": "镇上", "anvil": "镇上", "gilt": "镇上", "school": "镇上", "kite": "镇上", "star": "镇上", "wine": "镇上", "fan": "镇上", "flora": "镇上", "parasol": "镇上", "pastry": "镇上", "sugar": "镇上", "knot": "镇上", "lamp": "路上", "pin": "路上", "look": "衣橱", "friend": "好友",
	}
	if len(seals) != len(want) {
		t.Fatalf("seal order %d", len(seals))
	}
	for i, row := range seals {
		sid := str(row["id"])
		if sid != want[i] || str(row["name"]) != names[sid] || str(row["need"]) != needs[sid] || str(row["band"]) != bands[sid] {
			t.Fatalf("seal %d %+v", i, row)
		}
		if truth(row["open"]) || num(row["got"]) != 0 || num(row["span"]) < 1 || len(objects(row["marks"])) != int(num(row["span"])) {
			t.Fatalf("fresh seal %+v", row)
		}
	}
	lane := seals[7]
	if str(lane["id"]) != "lane" || num(lane["span"]) != 4 {
		t.Fatalf("lane %+v", lane)
	}
	for _, pair := range [][2]string{{"qin", "抚琴"}, {"board", "对弈"}, {"bird", "喂雀"}, {"eave", "檐下躲雨"}} {
		if markName(t, lane, pair[0]) != pair[1] || markOn(t, lane, pair[0]) {
			t.Fatalf("lane mark %s %+v", pair[0], lane["marks"])
		}
	}
	mill := seals[14]
	for _, pair := range [][2]string{{"grind", "推磨"}, {"sieve", "换箩"}, {"quern", "拂磨"}, {"ask", "问磨"}} {
		if markName(t, mill, pair[0]) != pair[1] || markOn(t, mill, pair[0]) {
			t.Fatalf("mill mark %s %+v", pair[0], mill["marks"])
		}
	}
	if str(a.player(id)["folio"]) != "{}" {
		t.Fatalf("fresh folio %s", a.player(id)["folio"])
	}
	if len(a.titleList(id)) != len(titleCatalog) {
		t.Fatal("merit seals leaked into titles")
	}
	titles := map[string]bool{}
	for _, row := range a.titleList(id) {
		titles[str(row["id"])] = true
		if str(row["id"]) == "lamp" || str(row["id"]) == "pin" || str(row["id"]) == "look" || str(row["id"]) == "friend" || str(row["name"]) == "灯印" || str(row["name"]) == "书印" || str(row["name"]) == "橱印" || str(row["name"]) == "友印" {
			t.Fatalf("a merit seal is a title %+v", row)
		}
	}
	for _, tid := range []string{"newcomer", "grove_walker", "lake_crosser", "gate_watcher", "hall_hand", "sworn_kin", "day_idle", "town_face", "path_known"} {
		if !titles[tid] {
			t.Fatalf("missing title %s", tid)
		}
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("a merit seal landed on the name")
	}
}

func TestMeritMarksRememberEachPart(t *testing.T) {
	a := testApp(t)
	_, id := newGuest(t, a)
	_, id2 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	speed := num(a.live[id2].Stats["speed"])
	atk := num(a.live[id2].Stats["atk"])
	gold := num(a.player(id2)["gold"])
	a.hearQin(id)
	if num(a.folioRow(id)["qinN"]) != 0 || sealOn(t, a, id, "lane") || sealOn(t, a, id, "mill") {
		t.Fatal("listening counted as playing")
	}
	a.playQin(id2, "fall")
	row := sealOf(t, a, id2, "lane")
	if !truth(row["open"]) || num(row["got"]) != 1 || num(row["span"]) != 4 || !markOn(t, row, "qin") || markOn(t, row, "board") || markOn(t, row, "bird") || markOn(t, row, "eave") {
		t.Fatalf("qin progress %+v", row)
	}
	if sealOn(t, a, id2, "mill") || sealOn(t, a, id2, "yard") || sealOn(t, a, id2, "tea") || sealOn(t, a, id2, "lamp") {
		t.Fatal("playing the qin lit another seal")
	}
	if num(a.live[id2].Stats["speed"]) != speed || num(a.live[id2].Stats["atk"]) != atk || num(a.player(id2)["gold"]) != gold || a.constant("marketTax") != 0.05 {
		t.Fatal("merit marks changed pace, attack, gold, or tax")
	}
	if str(a.plateOf(a.live[id2])) != "" {
		t.Fatal("lane progress landed on the name")
	}
}

func TestMeritLampPinLookAndFriend(t *testing.T) {
	a := testApp(t)
	_, id := newGuest(t, a)
	_, id2 := newGuest(t, a)
	_, id3 := newGuest(t, a)
	_, id4 := newGuest(t, a)
	a.attach(id, nil)
	a.attach(id2, nil)
	a.attach(id3, nil)
	speed := num(a.live[id].Stats["speed"])
	gold := num(a.player(id)["gold"])
	exp := num(a.player(id)["exp"])
	castAt := num(a.player(id)["cast_at"])
	a.live[id].State["mapId"] = lampMap
	a.floatLamp(id)
	if !sealOn(t, a, id, "lamp") || sealOn(t, a, id, "shore") || sealOn(t, a, id, "tea") || sealOn(t, a, id, "pin") {
		t.Fatal("the lamp lit the wrong seal")
	}
	if num(a.player(id)["cast_at"]) != castAt || num(a.player(id)["gold"]) != gold || num(a.player(id)["exp"]) != exp || num(a.live[id].Stats["speed"]) != speed {
		t.Fatal("the lamp seal changed the rod, gold, exp, or pace")
	}
	if str(a.plateOf(a.live[id])) != "" || str(a.player(id)["title_id"]) != "" {
		t.Fatal("lamp seal landed on the name")
	}

	a.writeFolio(id2, M{"lampN": 1})
	if !sealOn(t, a, id2, "lamp") || sealOn(t, a, id2, "shore") || sealOn(t, a, id2, "friend") {
		t.Fatal("an old lamp count did not stay on the lamp seal")
	}

	a.writeFolio(id2, M{"pins": []M{{"id": "oldpin", "mapId": "town_starfall", "name": "镇口"}}})
	if !sealOn(t, a, id2, "pin") || !truth(a.folioRow(id2)["pinKept"]) || sealOn(t, a, id2, "lamp") {
		t.Fatalf("old pins %+v", a.folioRow(id2))
	}
	a.unpinPlace(id2, "oldpin")
	if len(folioPins(a.folioRow(id2))) != 0 || !sealOn(t, a, id2, "pin") {
		t.Fatal("taking the bookmark off put the seal out")
	}
	dye := str(a.player(id3)["dye_id"])
	sash := str(a.player(id3)["sash_id"])
	mount := str(a.player(id3)["mount_preview"])
	a.run("UPDATE players SET looks=? WHERE id=?", js([]M{{"id": "oldlook", "name": "旧衫", "dye": "", "mount": "", "sash": ""}}), id3)
	if !sealOn(t, a, id3, "look") || !truth(a.folioRow(id3)["lookKept"]) {
		t.Fatal("an old wardrobe set did not light")
	}
	a.dropLook(id3, "oldlook")
	if len(a.looksOf(id3)) != 0 || !sealOn(t, a, id3, "look") || str(a.player(id3)["dye_id"]) != dye || str(a.player(id3)["sash_id"]) != sash || str(a.player(id3)["mount_preview"]) != mount {
		t.Fatal("dropping the set put the seal out or rewrote the wardrobe")
	}

	a.pinPlace(id3, "town_starfall", "镇口")
	kept := folioPins(a.folioRow(id3))
	if len(kept) != 1 || !truth(a.folioRow(id3)["pinKept"]) {
		t.Fatal("pinning did not keep the seal")
	}
	a.unpinPlace(id3, str(kept[0]["id"]))
	if !sealOn(t, a, id3, "pin") || len(folioPins(a.folioRow(id3))) != 0 {
		t.Fatal("a new bookmark seal went out")
	}
	a.saveLook(id3, "茶")
	if !truth(a.folioRow(id3)["lookKept"]) || str(a.player(id3)["dye_id"]) != dye {
		t.Fatal("saving a look rewrote the dye")
	}

	name := str(a.player(id)["name"])
	a.requestFriend(id4, name)
	if sealOn(t, a, id4, "friend") || sealOn(t, a, id, "friend") {
		t.Fatal("a pending request lit the friend seal")
	}
	a.run("INSERT INTO friends(id,from_id,to_id,status,created_at) VALUES(?,?,?,'accepted',?)", "oldfriend", id, id2, now())
	if !sealOn(t, a, id, "friend") || !sealOn(t, a, id2, "friend") || !truth(a.folioRow(id)["friendKept"]) || !truth(a.folioRow(id2)["friendKept"]) {
		t.Fatal("an old friendship did not light")
	}
	a.removeFriend(id, "oldfriend")
	if !sealOn(t, a, id, "friend") || !sealOn(t, a, id2, "friend") || str(a.player(id)["title_id"]) != "" {
		t.Fatal("dropping the friendship put the seal out or hung it on the name")
	}
	if num(a.live[id].Stats["speed"]) != speed || a.constant("marketTax") != 0.05 {
		t.Fatal("new seals changed pace or tax")
	}
}

func sealOf(t *testing.T, a *App, id, sid string) M {
	t.Helper()
	for _, row := range objects(a.profile(id)["seals"]) {
		if str(row["id"]) == sid {
			return row
		}
	}
	t.Fatalf("missing seal %s", sid)
	return nil
}

func markOn(t *testing.T, row M, id string) bool {
	t.Helper()
	for _, mark := range objects(row["marks"]) {
		if str(mark["id"]) == id {
			return truth(mark["done"])
		}
	}
	t.Fatalf("missing mark %s", id)
	return false
}

func markName(t *testing.T, row M, id string) string {
	t.Helper()
	for _, mark := range objects(row["marks"]) {
		if str(mark["id"]) == id {
			return str(mark["name"])
		}
	}
	t.Fatalf("missing mark %s", id)
	return ""
}
