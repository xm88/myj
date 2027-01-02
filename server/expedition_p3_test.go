// V0.7.0 P3-01：精确目标匹配、稳定事件去重、接取时绑定模板和奖励版本。使用独立临时存档。

package main

import (
	"path/filepath"
	"testing"
)

func playLostVoyageToAdventuring(t *testing.T, a *App, token, petID, choice string) M {
	t.Helper()
	exp := acceptLostVoyage(t, a, token)
	started := okRequest(t, a, "/api/expeditions/dispatch", token, M{"id": exp["id"], "petId": petID, "revision": exp["revision"]})
	job := str(obj(started["dispatch"])["id"])
	okRequest(t, a, "/api/dispatches/finish", token, M{"id": job})
	clue := okRequest(t, a, "/api/expeditions/dispatch", token, M{"id": exp["id"], "revision": started["revision"], "collect": true})
	chosen := okRequest(t, a, "/api/expeditions/choose", token, M{"id": exp["id"], "choiceId": choice, "revision": clue["revision"]})
	if str(chosen["status"]) != expAdventuring {
		t.Fatalf("choose state: %v", chosen)
	}
	return chosen
}

func objectiveCurrent(t *testing.T, a *App, expID, key string) float64 {
	t.Helper()
	row := a.one("SELECT current FROM expedition_objectives WHERE expedition_id=? AND objective_key=?", expID, key)
	if row == nil {
		t.Fatalf("missing objective %s", key)
	}
	return num(row["current"])
}

func TestExpeditionGatherWrongMapDoesNotAdvance(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := playLostVoyageToAdventuring(t, a, token, fox, "wreck")
	a.run("UPDATE expedition_objectives SET map_id=? WHERE expedition_id=? AND objective_key=?", "wild_greenleaf", exp["id"], "gather_herb")

	a.transaction(func() {
		a.emit(id, M{"type": "enter", "mapId": "wild_greenleaf"})
		a.emit(id, M{"type": "gather", "nodeKind": "herb", "nodeId": "ml_dew_1", "mapId": "wild_moonlake", "eventId": "gather-moonlake-1"})
	})
	if objectiveCurrent(t, a, str(exp["id"]), "gather_herb") != 0 {
		t.Fatal("same herb kind on moonlake advanced greenleaf objective")
	}
	detail := okRequest(t, a, "/api/expeditions/"+str(exp["id"]), token, nil)
	if str(detail["status"]) != expAdventuring {
		t.Fatalf("wrong map completed expedition: %v", detail)
	}

	a.transaction(func() {
		a.emit(id, M{"type": "gather", "nodeKind": "herb", "nodeId": "gl_herb_1", "mapId": "wild_greenleaf", "eventId": "gather-greenleaf-1"})
	})
	if objectiveCurrent(t, a, str(exp["id"]), "gather_herb") != 1 {
		t.Fatal("greenleaf herb did not advance mapped objective")
	}
}

func TestExpeditionGatherWrongNodeDoesNotAdvance(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := playLostVoyageToAdventuring(t, a, token, fox, "wreck")
	a.run("UPDATE expedition_objectives SET map_id=?, node_id=? WHERE expedition_id=? AND objective_key=?",
		"wild_greenleaf", "gl_herb_1", exp["id"], "gather_herb")

	a.transaction(func() {
		a.emit(id, M{"type": "enter", "mapId": "wild_greenleaf"})
		a.emit(id, M{"type": "gather", "nodeKind": "herb", "nodeId": "gl_herb_2", "mapId": "wild_greenleaf", "eventId": "gather-other-node"})
	})
	if objectiveCurrent(t, a, str(exp["id"]), "gather_herb") != 0 {
		t.Fatal("other herb node advanced node-specific objective")
	}
	a.transaction(func() {
		a.emit(id, M{"type": "gather", "nodeKind": "herb", "nodeId": "gl_herb_1", "mapId": "wild_greenleaf", "eventId": "gather-target-node"})
	})
	if objectiveCurrent(t, a, str(exp["id"]), "gather_herb") != 1 {
		t.Fatal("target herb node did not advance")
	}
}

func bindLostVoyageGatherMaps(tpl M, mapID string) {
	for _, choice := range objects(tpl["choices"]) {
		for _, goal := range objects(choice["objectives"]) {
			if str(goal["type"]) != "gather" {
				continue
			}
			if mapID == "" {
				delete(goal, "mapId")
			} else {
				goal["mapId"] = mapID
			}
		}
	}
}

func TestLostVoyageNewAcceptBindsGreenleafGather(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := playLostVoyageToAdventuring(t, a, token, fox, "wreck")
	if num(exp["templateVersion"]) != 3 {
		t.Fatalf("new lost voyage version: %v", exp["templateVersion"])
	}
	row := a.one("SELECT map_id,node_kind,target FROM expedition_objectives WHERE expedition_id=? AND objective_key=?", exp["id"], "gather_herb")
	if str(row["map_id"]) != "wild_greenleaf" || str(row["node_kind"]) != "herb" {
		t.Fatalf("new lost voyage gather identity: %v", row)
	}
	a.transaction(func() {
		a.emit(id, M{"type": "enter", "mapId": "wild_greenleaf"})
		a.emit(id, M{"type": "gather", "nodeKind": "herb", "nodeId": "ml_dew_1", "mapId": "wild_moonlake"})
	})
	if objectiveCurrent(t, a, str(exp["id"]), "gather_herb") != 0 {
		t.Fatal("new lost voyage gather accepted moonlake herb")
	}
	a.transaction(func() {
		a.emit(id, M{"type": "gather", "nodeKind": "herb", "nodeId": "gl_herb_1", "mapId": "wild_greenleaf"})
	})
	if objectiveCurrent(t, a, str(exp["id"]), "gather_herb") != 1 {
		t.Fatal("new lost voyage gather missed greenleaf herb")
	}
}

func TestLostVoyageOldSnapshotKeepsNodeKindGather(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	tpl := a.def("expeditions", "exp_lost_voyage")
	tpl["version"] = 1.
	bindLostVoyageGatherMaps(tpl, "")
	exp := playLostVoyageToAdventuring(t, a, token, fox, "wreck")
	tpl["version"] = 3.
	bindLostVoyageGatherMaps(tpl, "wild_greenleaf")
	if num(exp["templateVersion"]) != 1 {
		t.Fatalf("old snapshot version: %v", exp["templateVersion"])
	}
	row := a.one("SELECT map_id,node_kind,target FROM expedition_objectives WHERE expedition_id=? AND objective_key=?", exp["id"], "gather_herb")
	if str(row["map_id"]) != "" || str(row["node_kind"]) != "herb" || str(row["target"]) != "herb" {
		t.Fatalf("old lost voyage gather identity: %v", row)
	}
	a.transaction(func() {
		a.emit(id, M{"type": "enter", "mapId": "wild_greenleaf"})
		a.emit(id, M{"type": "gather", "nodeKind": "herb", "nodeId": "ml_dew_1", "mapId": "wild_moonlake"})
	})
	if objectiveCurrent(t, a, str(exp["id"]), "gather_herb") != 1 {
		t.Fatal("legacy nodeKind gather should still match without map constraint")
	}
}

func TestExpeditionKillWrongMapDoesNotAdvance(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := playLostVoyageToAdventuring(t, a, token, fox, "beast")
	a.run("UPDATE expedition_objectives SET map_id=? WHERE expedition_id=? AND objective_key=?", "wild_greenleaf", exp["id"], "kill_slime")

	a.transaction(func() {
		a.emit(id, M{"type": "enter", "mapId": "wild_greenleaf"})
		a.emit(id, M{"type": "kill", "monsterId": "slime", "mapId": "wild_moonlake", "eventId": "kill-moonlake"})
	})
	if objectiveCurrent(t, a, str(exp["id"]), "kill_slime") != 0 {
		t.Fatal("kill on wrong map advanced objective")
	}
	a.transaction(func() {
		a.emit(id, M{"type": "kill", "monsterId": "slime", "mapId": "wild_greenleaf", "eventId": "kill-greenleaf"})
	})
	if objectiveCurrent(t, a, str(exp["id"]), "kill_slime") != 1 {
		t.Fatal("kill on required map did not advance")
	}
}

func TestExpeditionReplayEventDoesNotCountTwice(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := playLostVoyageToAdventuring(t, a, token, fox, "beast")
	a.run("UPDATE expedition_objectives SET need=2 WHERE expedition_id=? AND objective_key=?", exp["id"], "kill_slime")

	kill := M{"type": "kill", "monsterId": "slime", "mapId": "wild_greenleaf", "eventId": "kill-slime-replay"}
	a.transaction(func() {
		a.emit(id, M{"type": "enter", "mapId": "wild_greenleaf", "eventId": "enter-greenleaf-1"})
		a.emit(id, kill)
		a.emit(id, kill)
	})
	if objectiveCurrent(t, a, str(exp["id"]), "kill_slime") != 1 {
		t.Fatalf("replayed kill counted twice: %g", objectiveCurrent(t, a, str(exp["id"]), "kill_slime"))
	}
	if n := num(a.one("SELECT COUNT(*) AS n FROM expedition_events WHERE expedition_id=? AND event_key=?", exp["id"], "progress:kill-slime-replay")["n"]); n != 1 {
		t.Fatalf("progress event rows %g", n)
	}

	a.transaction(func() {
		a.emit(id, M{"type": "kill", "monsterId": "slime", "mapId": "wild_greenleaf", "eventId": "kill-slime-second"})
	})
	if objectiveCurrent(t, a, str(exp["id"]), "kill_slime") != 2 {
		t.Fatal("second distinct kill did not advance")
	}
}

func TestAcceptedExpeditionKeepsTemplateAndRewardVersion(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := acceptLostVoyage(t, a, token)
	if num(exp["templateVersion"]) != 3 || num(exp["rewardVersion"]) != 1 || str(exp["rewardId"]) != "reward_lost_voyage" {
		t.Fatalf("accept versions: %v", exp)
	}

	tpl := a.def("expeditions", "exp_lost_voyage")
	reward := a.def("expeditionRewards", "reward_lost_voyage")
	tpl["name"] = "改过的云海失航"
	tpl["version"] = 9.
	obj(tpl["scout"])["durationMs"] = 1.
	reward["gold"] = 999.
	reward["version"] = 4.
	reward["exp"] = 1.

	detail := okRequest(t, a, "/api/expeditions/"+str(exp["id"]), token, nil)
	if str(detail["name"]) != "云海失航" || num(detail["templateVersion"]) != 3 || num(obj(detail["reward"])["gold"]) != 25 {
		t.Fatalf("accepted expedition followed live config: %v", detail)
	}

	started := okRequest(t, a, "/api/expeditions/dispatch", token, M{"id": exp["id"], "petId": fox, "revision": detail["revision"]})
	job := a.one("SELECT ends_at,started_at FROM pet_dispatch WHERE id=?", obj(started["dispatch"])["id"])
	if num(job["ends_at"])-num(job["started_at"]) != 60000 {
		t.Fatalf("scout duration followed edited template: %v", job)
	}

	ready := playLostVoyageFromScouting(t, a, token, id, started, "wreck")
	gold := num(a.player(id)["gold"])
	claimed := okRequest(t, a, "/api/expeditions/claim", token, M{"id": ready["id"], "revision": ready["revision"]})
	if str(claimed["status"]) != expClaimed {
		t.Fatalf("claim state: %v", claimed)
	}
	if num(a.player(id)["gold"]) != gold+25 {
		t.Fatal("claim used edited reward gold")
	}
	paid := obj(parse(str(a.one("SELECT rewards FROM expedition_claims WHERE expedition_id=?", exp["id"])["rewards"])))
	if num(paid["gold"]) != 25 {
		t.Fatalf("claim snapshot rewards: %v", paid)
	}
}

func playLostVoyageFromScouting(t *testing.T, a *App, token, playerID string, started M, choice string) M {
	t.Helper()
	job := str(obj(started["dispatch"])["id"])
	okRequest(t, a, "/api/dispatches/finish", token, M{"id": job})
	clue := okRequest(t, a, "/api/expeditions/dispatch", token, M{"id": started["id"], "revision": started["revision"], "collect": true})
	chosen := okRequest(t, a, "/api/expeditions/choose", token, M{"id": started["id"], "choiceId": choice, "revision": clue["revision"]})
	a.transaction(func() {
		a.emit(playerID, M{"type": "enter", "mapId": "wild_greenleaf"})
		a.emit(playerID, M{"type": "gather", "nodeKind": "herb", "nodeId": "gl_herb_1", "mapId": "wild_greenleaf"})
	})
	explored := okRequest(t, a, "/api/expeditions/"+str(started["id"]), token, nil)
	if str(explored["status"]) != expExplored {
		t.Fatalf("explored state: %v chosen=%v", explored, chosen)
	}
	return okRequest(t, a, "/api/expeditions/choose", token, M{"id": started["id"], "choiceId": "return", "revision": explored["revision"]})
}

func TestExpeditionVersionBindingSurvivesRestart(t *testing.T) {
	root, _ := filepath.Abs("..")
	file := filepath.Join(t.TempDir(), "expedition-version.sqlite")
	a := newApp(root, file)
	token, id := newGuest(t, a)
	exp := acceptLostVoyage(t, a, token)
	row := a.one("SELECT template_snapshot,reward_snapshot,template_version,reward_version FROM expeditions WHERE id=?", exp["id"])
	if str(row["template_snapshot"]) == "" || str(row["reward_snapshot"]) == "" || num(row["template_version"]) != 3 || num(row["reward_version"]) != 1 {
		t.Fatalf("accept snapshot missing: %v", row)
	}
	a.db.Close()

	reopened := newApp(root, file)
	defer reopened.db.Close()
	reopened.def("expeditions", "exp_lost_voyage")["name"] = "重启后改名"
	reopened.def("expeditionRewards", "reward_lost_voyage")["gold"] = 3.
	detail := okRequest(t, reopened, "/api/expeditions/"+str(exp["id"]), token, nil)
	if str(detail["name"]) != "云海失航" || num(obj(detail["reward"])["gold"]) != 25 {
		t.Fatalf("restart lost bound template: %v", detail)
	}
	if id == "" {
		t.Fatal("missing player")
	}
}

func TestLegacyExpeditionSaveBackfillsBinding(t *testing.T) {
	root, _ := filepath.Abs("..")
	file := filepath.Join(t.TempDir(), "expedition-legacy.sqlite")
	a := newApp(root, file)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := playLostVoyageToAdventuring(t, a, token, fox, "wreck")
	a.run("UPDATE expeditions SET template_snapshot='', reward_id='', reward_snapshot='' WHERE id=?", exp["id"])
	a.run("UPDATE expedition_objectives SET map_id='', node_id='', node_kind='', monster_id='', npc_id='', item_id='', pet_id='' WHERE expedition_id=?", exp["id"])
	a.db.Close()

	reopened := newApp(root, file)
	defer reopened.db.Close()
	row := reopened.one("SELECT template_snapshot,reward_snapshot,reward_id FROM expeditions WHERE id=?", exp["id"])
	if str(row["template_snapshot"]) == "" || str(row["reward_snapshot"]) == "" || str(row["reward_id"]) != "reward_lost_voyage" {
		t.Fatalf("legacy snapshot not backfilled: %v", row)
	}
	gather := reopened.one("SELECT node_kind,target FROM expedition_objectives WHERE expedition_id=? AND objective_key=?", exp["id"], "gather_herb")
	if str(gather["node_kind"]) != "herb" {
		t.Fatalf("legacy gather identity: %v", gather)
	}
	reopened.transaction(func() {
		reopened.emit(id, M{"type": "enter", "mapId": "wild_greenleaf"})
		reopened.emit(id, M{"type": "gather", "nodeKind": "herb"})
	})
	explored := okRequest(t, reopened, "/api/expeditions/"+str(exp["id"]), token, nil)
	if str(explored["status"]) != expExplored {
		t.Fatalf("legacy save could not finish: %v", explored)
	}
}

func TestScoutRequiredSpecialtiesStayCompatible(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.givePet(id, "forest_cat", false)
	cat := str(a.one("SELECT id FROM player_pets WHERE player_id=? AND template_id='forest_cat'", id)["id"])
	fox := giveExplorePet(t, a, id)
	tpl := a.def("expeditions", "exp_lost_voyage")
	obj(tpl["scout"])["requiredSpecialties"] = []any{"herb"}
	delete(obj(tpl["scout"]), "needExplore")

	exp := acceptLostVoyage(t, a, token)
	if _, code := request(t, a, "/api/expeditions/dispatch", token, M{"id": exp["id"], "petId": fox, "revision": exp["revision"]}); code != 400 {
		t.Fatal("explore pet accepted herb specialty scout")
	}
	started := okRequest(t, a, "/api/expeditions/dispatch", token, M{"id": exp["id"], "petId": cat, "revision": exp["revision"]})
	if str(started["status"]) != expScouting {
		t.Fatalf("herb specialty scout: %v", started)
	}
}

func TestOrdinaryQuestGatherIgnoresExpeditionMapRules(t *testing.T) {
	a := testApp(t)
	_, id := newGuest(t, a)
	a.acceptQuest(id, "q_side_herb", true)
	a.transaction(func() {
		a.emit(id, M{"type": "gather", "nodeKind": "herb", "nodeId": "ml_dew_1", "mapId": "wild_moonlake"})
	})
	progress := arr(parse(str(a.questState(id, "q_side_herb")["progress"])))
	if len(progress) == 0 || num(progress[0]) != 1 {
		t.Fatalf("ordinary gather quest progress: %v", progress)
	}
	a.acceptQuest(id, "q_main_02", true)
	a.transaction(func() {
		a.emit(id, M{"type": "enter", "mapId": "wild_greenleaf"})
	})
	enter := arr(parse(str(a.questState(id, "q_main_02")["progress"])))
	if len(enter) == 0 || num(enter[0]) != 1 {
		t.Fatalf("ordinary enter quest progress: %v", enter)
	}
}
