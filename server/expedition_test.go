// V0.7.0 P1：远征配置、增量建表、状态机校验与领取幂等。使用独立临时存档。

package main

import (
	"path/filepath"
	"testing"
)

func expeditionTables(a *App) []string {
	want := []string{"expeditions", "expedition_objectives", "expedition_dispatch_links", "expedition_events", "expedition_claims", "expedition_scout_rewards", "expedition_config_seen"}
	have := map[string]bool{}
	for _, r := range a.rows("SELECT name FROM sqlite_master WHERE type='table'") {
		have[str(r["name"])] = true
	}
	missing := []string{}
	for _, name := range want {
		if !have[name] {
			missing = append(missing, name)
		}
	}
	return missing
}

func giveExplorePet(t *testing.T, a *App, playerID string) string {
	t.Helper()
	a.givePet(playerID, "fire_fox", false)
	return str(a.one("SELECT id FROM player_pets WHERE player_id=? AND template_id='fire_fox'", playerID)["id"])
}

func acceptLostVoyage(t *testing.T, a *App, token string) M {
	t.Helper()
	return okRequest(t, a, "/api/expeditions/accept", token, M{"templateId": "exp_lost_voyage"})
}

func TestExpeditionMigrationKeepsOldTables(t *testing.T) {
	a := testApp(t)
	if missing := expeditionTables(a); len(missing) > 0 {
		t.Fatalf("missing expedition tables: %v", missing)
	}
	for _, name := range []string{"users", "players", "player_items", "player_pets", "pet_dispatch", "player_quests"} {
		if a.one("SELECT name FROM sqlite_master WHERE type='table' AND name=?", name) == nil {
			t.Fatalf("old table dropped: %s", name)
		}
	}
	if a.def("expeditions", "exp_lost_voyage") == nil {
		t.Fatal("lost voyage template missing")
	}
}

func TestLowLevelCanAcceptLostVoyage(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	if num(a.player(id)["level"]) != 1 {
		t.Fatal("guest should start at level 1")
	}
	list := okRequest(t, a, "/api/expeditions", token, nil)
	if len(arr(list["available"])) != 1 {
		t.Fatalf("available expeditions: %v", list["available"])
	}
	exp := acceptLostVoyage(t, a, token)
	if str(exp["status"]) != expPreparing || num(exp["revision"]) != 1 {
		t.Fatalf("accept state: %v", exp)
	}
	if _, code := request(t, a, "/api/expeditions/accept", token, M{"templateId": "exp_lost_voyage"}); code != 400 {
		t.Fatal("duplicate accept")
	}
}

func TestExpeditionRejectsNonExplorePetAndStaleRevision(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.givePet(id, "forest_cat", false)
	cat := str(a.one("SELECT id FROM player_pets WHERE player_id=? AND template_id='forest_cat'", id)["id"])
	exp := acceptLostVoyage(t, a, token)
	if _, code := request(t, a, "/api/expeditions/dispatch", token, M{"id": exp["id"], "petId": cat, "revision": exp["revision"]}); code != 400 {
		t.Fatal("non-explore pet accepted")
	}
	fox := giveExplorePet(t, a, id)
	if _, code := request(t, a, "/api/expeditions/dispatch", token, M{"id": exp["id"], "petId": fox, "revision": 99}); code != 400 {
		t.Fatal("stale revision accepted")
	}
	started := okRequest(t, a, "/api/expeditions/dispatch", token, M{"id": exp["id"], "petId": fox, "revision": exp["revision"]})
	if str(started["status"]) != expScouting {
		t.Fatalf("dispatch state: %v", started)
	}
	if len(arr(a.profile(id)["dispatches"])) != 0 {
		t.Fatal("expedition scout leaked into ordinary dispatch list")
	}
	if !a.busy(fox) {
		t.Fatal("scout pet should be busy")
	}
}

func TestExpeditionClaimIsIdempotent(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := playLostVoyageToReady(t, a, token, id, fox, "beast")
	gold := num(a.player(id)["gold"])
	wood := bagCount(a, id, "wood")
	claimed := okRequest(t, a, "/api/expeditions/claim", token, M{"id": exp["id"], "revision": exp["revision"]})
	if str(claimed["status"]) != expClaimed {
		t.Fatalf("claim state: %v", claimed)
	}
	if num(a.player(id)["gold"]) != gold+25 || bagCount(a, id, "wood") != wood+4 {
		t.Fatal("claim rewards missing")
	}
	if !truth(obj(parse(str(a.player(id)["flags"])))["trail_lost_voyage"]) {
		t.Fatal("trail flag missing")
	}
	if _, code := request(t, a, "/api/expeditions/claim", token, M{"id": exp["id"], "revision": claimed["revision"]}); code != 400 {
		t.Fatal("second claim succeeded")
	}
	if num(a.player(id)["gold"]) != gold+25 || bagCount(a, id, "wood") != wood+4 {
		t.Fatal("claim paid twice")
	}
	if n := num(a.one("SELECT COUNT(*) AS n FROM expedition_claims WHERE expedition_id=?", exp["id"])["n"]); n != 1 {
		t.Fatalf("claim rows %g", n)
	}
}

func TestConcurrentExpeditionClaimPaysOnce(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := playLostVoyageToReady(t, a, token, id, fox, "wreck")
	gold := num(a.player(id)["gold"])
	codes := racePOST(a, []struct {
		path, token string
		body        any
	}{
		{"/api/expeditions/claim", token, M{"id": exp["id"], "revision": exp["revision"]}},
		{"/api/expeditions/claim", token, M{"id": exp["id"], "revision": exp["revision"]}},
	})
	ok, bad := countOK(codes)
	if ok != 1 || bad != 1 {
		t.Fatalf("expedition claim statuses %v", codes)
	}
	if num(a.player(id)["gold"]) != gold+25 {
		t.Fatal("concurrent claim paid more than once")
	}
}

func TestExpeditionOwnershipAndOrdinaryDispatchClaim(t *testing.T) {
	a := testApp(t)
	tokenA, idA := newGuest(t, a)
	tokenB, _ := newGuest(t, a)
	fox := giveExplorePet(t, a, idA)
	exp := acceptLostVoyage(t, a, tokenA)
	started := okRequest(t, a, "/api/expeditions/dispatch", tokenA, M{"id": exp["id"], "petId": fox, "revision": exp["revision"]})
	job := str(obj(started["dispatch"])["id"])
	if _, code := request(t, a, "/api/expeditions/"+str(exp["id"]), tokenB, nil); code != 400 {
		t.Fatal("other player read expedition")
	}
	if _, code := request(t, a, "/api/expeditions/claim", tokenB, M{"id": exp["id"], "revision": started["revision"]}); code != 400 {
		t.Fatal("other player claimed expedition")
	}
	okRequest(t, a, "/api/dispatches/finish", tokenA, M{"id": job})
	if _, code := request(t, a, "/api/dispatches/claim", tokenA, M{"id": job}); code != 400 {
		t.Fatal("ordinary dispatch claim settled expedition scout")
	}
}

func TestAbandonExpeditionFreesScoutPet(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := acceptLostVoyage(t, a, token)
	started := okRequest(t, a, "/api/expeditions/dispatch", token, M{"id": exp["id"], "petId": fox, "revision": exp["revision"]})
	abandoned := okRequest(t, a, "/api/expeditions/abandon", token, M{"id": started["id"], "revision": started["revision"]})
	if str(abandoned["status"]) != expAbandoned {
		t.Fatalf("abandon state: %v", abandoned)
	}
	if a.busy(fox) {
		t.Fatal("abandoned scout still busy")
	}
	again := acceptLostVoyage(t, a, token)
	if str(again["status"]) != expPreparing {
		t.Fatal("could not reaccept after abandon")
	}
}

func TestRestartPreservesExpeditionProgress(t *testing.T) {
	root, _ := filepath.Abs("..")
	file := filepath.Join(t.TempDir(), "expedition.sqlite")
	a := newApp(root, file)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := acceptLostVoyage(t, a, token)
	started := okRequest(t, a, "/api/expeditions/dispatch", token, M{"id": exp["id"], "petId": fox, "revision": exp["revision"]})
	job := str(obj(started["dispatch"])["id"])
	a.db.Close()

	reopened := newApp(root, file)
	detail := okRequest(t, reopened, "/api/expeditions/"+str(exp["id"]), token, nil)
	if str(detail["status"]) != expScouting || str(obj(detail["dispatch"])["id"]) != job {
		t.Fatalf("restart lost scouting state: %v", detail)
	}
	reopened.finishDispatch(id, job)
	clue := okRequest(t, reopened, "/api/expeditions/dispatch", token, M{"id": exp["id"], "revision": detail["revision"], "collect": true})
	if str(clue["status"]) != expClue {
		t.Fatalf("clue state: %v", clue)
	}
	reopened.db.Close()

	again := newApp(root, file)
	defer again.db.Close()
	restored := okRequest(t, again, "/api/expeditions/"+str(exp["id"]), token, nil)
	if str(restored["status"]) != expClue || num(restored["revision"]) != num(clue["revision"]) {
		t.Fatalf("restart lost clue: %v", restored)
	}
	if bagCount(again, id, "map_fragment") < 1 {
		t.Fatal("restart lost clue item")
	}
}

func playLostVoyageToReady(t *testing.T, a *App, token, playerID, petID, choice string) M {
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
	a.transaction(func() {
		a.emit(playerID, M{"type": "enter", "mapId": "wild_greenleaf"})
		switch choice {
		case "wreck":
			a.emit(playerID, M{"type": "gather", "nodeKind": "herb", "nodeId": "gl_herb_1", "mapId": "wild_greenleaf"})
		case "rescue":
			a.emit(playerID, M{"type": "gather", "nodeKind": "wood", "nodeId": "gl_wood_1", "mapId": "wild_greenleaf"})
		default:
			a.emit(playerID, M{"type": "kill", "monsterId": "slime", "mapId": "wild_greenleaf"})
			a.emit(playerID, M{"type": "kill", "monsterId": "slime", "mapId": "wild_greenleaf"})
		}
	})
	explored := okRequest(t, a, "/api/expeditions/"+str(exp["id"]), token, nil)
	if str(explored["status"]) != expExplored {
		t.Fatalf("explored state: %v", explored)
	}
	ready := okRequest(t, a, "/api/expeditions/choose", token, M{"id": exp["id"], "choiceId": "return", "revision": explored["revision"]})
	if str(ready["status"]) != expReady {
		t.Fatalf("ready state: %v", ready)
	}
	return ready
}

func TestProfileDispatchExposesStartedAt(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.givePet(id, "forest_cat", false)
	pet := str(a.one("SELECT id FROM player_pets WHERE player_id=? AND template_id='forest_cat'", id)["id"])
	okRequest(t, a, "/api/dispatches", token, M{"petId": pet, "nodeId": "node_green_herb", "durationId": "scout"})
	profile := okRequest(t, a, "/api/profile", token, nil)
	jobs := objects(profile["dispatches"])
	if len(jobs) != 1 {
		t.Fatalf("ordinary dispatch missing: %v", profile["dispatches"])
	}
	if num(jobs[0]["startedAt"]) <= 0 || num(jobs[0]["endsAt"]) <= num(jobs[0]["startedAt"]) {
		t.Fatalf("dispatch times: %v", jobs[0])
	}
}
