// V0.5.2：只改网页上的地图动作标记。税、步速、伤害、掉落、门和原来的镇上地点没有改。
// 伞印仍是伞铺那一枚。结印仍是彩结摊那一枚。

package main

import "testing"

func TestActionMarkPassLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.6.0" || str(cfg["version"]) != "0.6.0" {
		t.Fatalf("version health=%v config=%v", health["version"], cfg["version"])
	}
	if hoistX != 128 || hoistY != 24 || canopyX != 164 || whiskX != 200 || parasolX != 236 {
		t.Fatal("the parasol shop was renamed or moved")
	}
	if braidX != 22 || braidY != 620 || str(knotCords[0]["name"]) != "盘长" {
		t.Fatal("the knot stall was renamed or moved")
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	seals := objects(body["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	parasol := seals[27]
	if str(parasol["id"]) != "parasol" || str(parasol["name"]) != "伞印" {
		t.Fatalf("parasol seal %+v", parasol)
	}
	speed := num(a.live[id].Stats["speed"])
	gold := num(a.player(id)["gold"])
	if speed <= 0 {
		t.Fatal("missing speed")
	}
	standAt(a, id, hoistX, hoistY)
	okRequest(t, a, "/api/hoist", token, M{})
	if shownHoist(a.live[id].State) != "撑" || !sealOn(t, a, id, "parasol") {
		t.Fatal("hoisting a parasol no longer shows 撑 or lights 伞印")
	}
	if num(a.live[id].Stats["speed"]) != speed || num(a.player(id)["gold"]) != gold {
		t.Fatal("the action mark pass changed speed or gold")
	}
	if a.def("items", "action_mark") != nil || a.def("items", "mark_pass") != nil {
		t.Fatal("the action mark pass added an item")
	}
}
