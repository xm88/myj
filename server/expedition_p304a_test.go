// V0.7.0 P3-04A：侦察阶段奖励按玩家+远征模板记账，并校验远征配置。使用独立临时存档。

package main

import (
	"path/filepath"
	"testing"
)

func petExpOf(a *App, petID string) float64 {
	return num(a.one("SELECT exp FROM player_pets WHERE id=?", petID)["exp"])
}

func collectLostVoyageClue(t *testing.T, a *App, token, petID string, exp M) M {
	t.Helper()
	started := okRequest(t, a, "/api/expeditions/dispatch", token, M{"id": exp["id"], "petId": petID, "revision": exp["revision"]})
	okRequest(t, a, "/api/dispatches/finish", token, M{"id": obj(started["dispatch"])["id"]})
	clue := okRequest(t, a, "/api/expeditions/dispatch", token, M{"id": exp["id"], "revision": started["revision"], "collect": true})
	if str(clue["status"]) != expClue {
		t.Fatalf("clue state: %v", clue)
	}
	return clue
}

func cloneLoadedConfig(t *testing.T) M {
	t.Helper()
	root, _ := filepath.Abs("..")
	return obj(parse(js(loadConfig(root))))
}

func expectConfigPanic(t *testing.T, data M) {
	t.Helper()
	defer func() {
		if recover() == nil {
			t.Fatal("expected config validation failure")
		}
	}()
	validateConfig(data)
}

func TestAbandonReacceptDoesNotRepeatScoutRewards(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	beforeFrag := bagCount(a, id, "map_fragment")
	beforeExp := petExpOf(a, fox)

	exp := acceptLostVoyage(t, a, token)
	clue := collectLostVoyageClue(t, a, token, fox, exp)
	if bagCount(a, id, "map_fragment") != beforeFrag+1 || petExpOf(a, fox) != beforeExp+16 {
		t.Fatal("first scout rewards missing")
	}
	if !a.scoutStageRewardPaid(id, "exp_lost_voyage") {
		t.Fatal("scout ledger missing after first collect")
	}

	abandoned := okRequest(t, a, "/api/expeditions/abandon", token, M{"id": exp["id"], "revision": clue["revision"]})
	if str(abandoned["status"]) != expAbandoned {
		t.Fatalf("abandon: %v", abandoned)
	}
	if bagCount(a, id, "map_fragment") != beforeFrag+1 {
		t.Fatal("abandon confiscated clue item")
	}

	again := acceptLostVoyage(t, a, token)
	if str(again["status"]) != expPreparing {
		t.Fatal("could not reaccept after abandon")
	}
	clue2 := collectLostVoyageClue(t, a, token, fox, again)
	if str(clue2["status"]) != expClue {
		t.Fatal("repeat scout should still record clue progress")
	}
	if bagCount(a, id, "map_fragment") != beforeFrag+1 {
		t.Fatal("repeat scout granted clue item again")
	}
	if petExpOf(a, fox) != beforeExp+16 {
		t.Fatal("repeat scout granted pet experience again")
	}
	if n := num(a.one("SELECT COUNT(*) AS n FROM expedition_scout_rewards WHERE player_id=? AND template_id=?", id, "exp_lost_voyage")["n"]); n != 1 {
		t.Fatalf("scout ledger rows %g", n)
	}
}

func TestClaimedExpeditionStillBlocksReaccept(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	ready := playLostVoyageToReady(t, a, token, id, fox, "wreck")
	okRequest(t, a, "/api/expeditions/claim", token, M{"id": ready["id"], "revision": ready["revision"]})
	if _, code := request(t, a, "/api/expeditions/accept", token, M{"templateId": "exp_lost_voyage"}); code != 400 {
		t.Fatal("claimed expedition was accepted again")
	}
	list := okRequest(t, a, "/api/expeditions", token, nil)
	if len(arr(list["available"])) != 0 {
		t.Fatalf("claimed template still available: %v", list["available"])
	}
}

func TestTemplateVersionBumpDoesNotResetScoutLedger(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := acceptLostVoyage(t, a, token)
	clue := collectLostVoyageClue(t, a, token, fox, exp)
	okRequest(t, a, "/api/expeditions/abandon", token, M{"id": exp["id"], "revision": clue["revision"]})

	tpl := a.def("expeditions", "exp_lost_voyage")
	tpl["version"] = 9.
	again := acceptLostVoyage(t, a, token)
	if num(again["templateVersion"]) != 9 {
		t.Fatalf("reaccept version: %v", again["templateVersion"])
	}
	beforeFrag := bagCount(a, id, "map_fragment")
	beforeExp := petExpOf(a, fox)
	collectLostVoyageClue(t, a, token, fox, again)
	if bagCount(a, id, "map_fragment") != beforeFrag || petExpOf(a, fox) != beforeExp {
		t.Fatal("template version bump reset scout reward eligibility")
	}
}

func TestScoutLedgerBackfillSurvivesRestart(t *testing.T) {
	root, _ := filepath.Abs("..")
	file := filepath.Join(t.TempDir(), "expedition-scout-ledger.sqlite")
	a := newApp(root, file)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := acceptLostVoyage(t, a, token)
	clue := collectLostVoyageClue(t, a, token, fox, exp)
	okRequest(t, a, "/api/expeditions/abandon", token, M{"id": exp["id"], "revision": clue["revision"]})
	a.run("DELETE FROM expedition_scout_rewards")
	a.db.Close()

	reopened := newApp(root, file)
	defer reopened.db.Close()
	if !reopened.scoutStageRewardPaid(id, "exp_lost_voyage") {
		t.Fatal("restart did not backfill scout ledger")
	}
	again := acceptLostVoyage(t, reopened, token)
	beforeFrag := bagCount(reopened, id, "map_fragment")
	beforeExp := petExpOf(reopened, fox)
	collectLostVoyageClue(t, reopened, token, fox, again)
	if bagCount(reopened, id, "map_fragment") != beforeFrag || petExpOf(reopened, fox) != beforeExp {
		t.Fatal("backfilled ledger still paid scout rewards")
	}
}

func TestNewLostVoyageKillBindsGreenleaf(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := playLostVoyageToAdventuring(t, a, token, fox, "beast")
	row := a.one("SELECT map_id,monster_id FROM expedition_objectives WHERE expedition_id=? AND objective_key=?", exp["id"], "kill_slime")
	if str(row["map_id"]) != "wild_greenleaf" || str(row["monster_id"]) != "slime" {
		t.Fatalf("new lost voyage kill identity: %v", row)
	}
	a.transaction(func() {
		a.emit(id, M{"type": "kill", "monsterId": "slime", "mapId": "wild_moonlake", "eventId": "kill-wrong-map"})
	})
	if objectiveCurrent(t, a, str(exp["id"]), "kill_slime") != 0 {
		t.Fatal("new lost voyage kill accepted moonlake slime")
	}
}

func TestLegacyKillSnapshotWithoutMapStillAdvances(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := playLostVoyageToAdventuring(t, a, token, fox, "beast")
	a.run("UPDATE expedition_objectives SET map_id='' WHERE expedition_id=? AND objective_key=?", exp["id"], "kill_slime")
	a.transaction(func() {
		a.emit(id, M{"type": "kill", "monsterId": "slime", "mapId": "wild_greenleaf", "eventId": "legacy-kill-1"})
		a.emit(id, M{"type": "kill", "monsterId": "slime", "mapId": "wild_moonlake", "eventId": "legacy-kill-2"})
	})
	if objectiveCurrent(t, a, str(exp["id"]), "kill_slime") != 2 {
		t.Fatal("legacy kill snapshot without mapId should still match by monster")
	}
}

func TestUnknownExpeditionEventDoesNotAdvance(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := playLostVoyageToAdventuring(t, a, token, fox, "beast")
	a.run("UPDATE expedition_objectives SET type=?, current=0 WHERE expedition_id=? AND objective_key=?", "escort", exp["id"], "kill_slime")
	a.transaction(func() {
		a.emit(id, M{"type": "escort", "eventId": "escort-unknown-1"})
	})
	if objectiveCurrent(t, a, str(exp["id"]), "kill_slime") != 0 {
		t.Fatal("unknown event type advanced expedition")
	}
}

func TestLiveConfigPassesExpeditionValidation(t *testing.T) {
	data := cloneLoadedConfig(t)
	validateConfig(data)
	tpl := objects(data["expeditions"])[0]
	if str(tpl["id"]) != "exp_lost_voyage" || num(tpl["version"]) != 3 {
		t.Fatalf("live expedition: %v", tpl)
	}
}

func TestExpeditionConfigRejectsUnknownIDsAndTypes(t *testing.T) {
	data := cloneLoadedConfig(t)
	tpl := objects(data["expeditions"])[0]
	obj(objects(tpl["choices"])[2]["objectives"].([]any)[1].(map[string]any))["monsterId"] = "missing_beast"
	expectConfigPanic(t, data)

	data = cloneLoadedConfig(t)
	tpl = objects(data["expeditions"])[0]
	objects(tpl["choices"])[0]["encounterId"] = "enc_missing"
	expectConfigPanic(t, data)

	data = cloneLoadedConfig(t)
	tpl = objects(data["expeditions"])[0]
	obj(objects(tpl["choices"])[2]["objectives"].([]any)[1].(map[string]any))["type"] = "escort"
	expectConfigPanic(t, data)
}

func TestExpeditionConfigRejectsLockedMapAndEmptySpecialty(t *testing.T) {
	data := cloneLoadedConfig(t)
	tpl := objects(data["expeditions"])[0]
	tpl["minLevel"] = 1.
	tpl["mapId"] = "wild_moonlake"
	expectConfigPanic(t, data)

	data = cloneLoadedConfig(t)
	tpl = objects(data["expeditions"])[0]
	obj(tpl["scout"])["requiredSpecialties"] = []any{"no_such_specialty"}
	delete(obj(tpl["scout"]), "needExplore")
	expectConfigPanic(t, data)
}

func TestExpeditionConfigRequiresMappedGatherKillAndCount(t *testing.T) {
	data := cloneLoadedConfig(t)
	tpl := objects(data["expeditions"])[0]
	delete(obj(objects(tpl["choices"])[0]["objectives"].([]any)[1].(map[string]any)), "mapId")
	expectConfigPanic(t, data)

	data = cloneLoadedConfig(t)
	tpl = objects(data["expeditions"])[0]
	obj(objects(tpl["choices"])[2]["objectives"].([]any)[1].(map[string]any))["count"] = 0.
	expectConfigPanic(t, data)
}

func TestExpeditionConfigRequiresVersionBumpForConditionChanges(t *testing.T) {
	data := cloneLoadedConfig(t)
	reward := objects(data["expeditionRewards"])[0]
	reward["gold"] = 99.
	expectConfigPanic(t, data)

	data = cloneLoadedConfig(t)
	tpl := objects(data["expeditions"])[0]
	obj(objects(tpl["choices"])[2]["objectives"].([]any)[1].(map[string]any))["count"] = 3.
	expectConfigPanic(t, data)
}

func TestRestartRejectsUnbumpedExpeditionConditionChange(t *testing.T) {
	root, _ := filepath.Abs("..")
	file := filepath.Join(t.TempDir(), "expedition-config-seen.sqlite")
	a := newApp(root, file)
	a.db.Close()

	reopened := newApp(root, file)
	defer reopened.db.Close()
	reopened.def("expeditionRewards", "reward_lost_voyage")["gold"] = 77.
	defer func() {
		if recover() == nil {
			t.Fatal("restart accepted unbumped expedition change")
		}
	}()
	reopened.rememberExpeditionConfig()
}
