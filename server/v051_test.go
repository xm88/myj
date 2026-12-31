// V0.5.1：只改网页上的角色样子。税、步速、伤害、掉落、门和原来的镇上地点没有改。
// 艾兰、霍特、米娜这些名字仍按原来的写。结印仍是彩结摊那一枚。

package main

import "testing"

func TestFigurePassLeavesTheOldRules(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	if a.constant("marketTax") != 0.05 || a.constant("bagCap") != 60 || laneTown != "town_starfall" || teaMap != "town_starfall" {
		t.Fatalf("tax=%v bag=%v town=%s tea=%s", a.constant("marketTax"), a.constant("bagCap"), laneTown, teaMap)
	}
	health, _ := request(t, a, "/api/health", "", nil)
	cfg := a.publicConfig()
	if str(health["version"]) != "0.5.1" || str(cfg["version"]) != "0.5.1" {
		t.Fatalf("version health=%v config=%v", health["version"], cfg["version"])
	}
	want := [][4]string{
		{"npc_elder", "艾兰", "星落镇长", "town_starfall"},
		{"npc_smith", "霍特", "铁匠", "town_starfall"},
		{"npc_shop", "米娜", "杂货", "town_starfall"},
		{"npc_auction", "奎因", "拍卖师", "town_starfall"},
		{"npc_dispatch", "莎雅", "旅团官", "town_starfall"},
		{"npc_guild", "布鲁克", "公会接待", "town_starfall"},
		{"npc_bank", "陶德", "仓库", "town_starfall"},
		{"npc_travel", "航标", "浮岛航标", "town_starfall"},
		{"npc_ranger", "林守", "翠叶巡林", "wild_greenleaf"},
		{"npc_verge", "阿禾", "林缘", "wild_greenleaf"},
		{"npc_fisher", "老渔", "湖边渔夫", "wild_moonlake"},
		{"npc_miner", "矿头", "赤岩矿头", "wild_redrock"},
	}
	rows := objects(cfg["npcs"])
	if len(rows) != len(want) {
		t.Fatalf("npc count %d", len(rows))
	}
	for i, row := range rows {
		if str(row["id"]) != want[i][0] || str(row["name"]) != want[i][1] || str(row["title"]) != want[i][2] || str(row["mapId"]) != want[i][3] {
			t.Fatalf("npc %d %+v", i, row)
		}
	}
	if braidX != 22 || braidY != 620 || str(knotCords[0]["name"]) != "盘长" {
		t.Fatal("the knot stall was renamed or moved")
	}
	if paintX != 1092 || paintY != 20 || str(sugarCandies[0]["name"]) != "龙糖" {
		t.Fatal("the sugar stall was renamed or moved")
	}
	if steamX != 678 || steamY != 242 || str(pastryCakes[0]["name"]) != "糖糕" {
		t.Fatal("the pastry shop was renamed or moved")
	}
	body := okRequest(t, a, "/api/profile", token, nil)
	seals := objects(body["seals"])
	if len(seals) != len(sealCatalog) {
		t.Fatalf("seals %d", len(seals))
	}
	knot := seals[30]
	if str(knot["id"]) != "knot" || str(knot["name"]) != "结印" {
		t.Fatalf("knot seal %+v", knot)
	}
	speed := num(a.live[id].Stats["speed"])
	gold := num(a.player(id)["gold"])
	if speed <= 0 {
		t.Fatal("missing speed")
	}
	if num(a.live[id].Stats["speed"]) != speed || num(a.player(id)["gold"]) != gold {
		t.Fatal("the figure pass changed speed or gold")
	}
	if a.def("items", "npc_figure") != nil || a.def("items", "figure_pass") != nil {
		t.Fatal("the figure pass added an item")
	}
}
