// V0.7.0 P1：云海失航从接取到领取的完整服务端链路，以及重启后的领取结果。

package main

import (
	"path/filepath"
	"testing"
)

func TestLostVoyageServerFlow(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	list := okRequest(t, a, "/api/expeditions", token, nil)
	if str(objects(list["available"])[0]["templateId"]) != "exp_lost_voyage" {
		t.Fatalf("available: %v", list["available"])
	}
	ready := playLostVoyageToReady(t, a, token, id, fox, "rescue")
	beforeGold := num(a.player(id)["gold"])
	claimed := okRequest(t, a, "/api/expeditions/claim", token, M{"id": ready["id"], "revision": ready["revision"]})
	if str(claimed["status"]) != expClaimed {
		t.Fatalf("claimed: %v", claimed)
	}
	after := okRequest(t, a, "/api/expeditions", token, nil)
	if len(arr(after["available"])) != 0 || len(arr(after["active"])) != 0 || len(arr(after["history"])) != 1 {
		t.Fatalf("list after claim: %v", after)
	}
	if num(a.player(id)["gold"]) != beforeGold+25 {
		t.Fatal("flow reward missing")
	}
	if _, code := request(t, a, "/api/expeditions", "", nil); code != 401 {
		t.Fatal("expedition list requires auth")
	}
}

func TestLostVoyageClaimSurvivesRestart(t *testing.T) {
	root, _ := filepath.Abs("..")
	file := filepath.Join(t.TempDir(), "expedition-claim.sqlite")
	a := newApp(root, file)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	ready := playLostVoyageToReady(t, a, token, id, fox, "wreck")
	claimed := okRequest(t, a, "/api/expeditions/claim", token, M{"id": ready["id"], "revision": ready["revision"]})
	gold := num(a.player(id)["gold"])
	wood := bagCount(a, id, "wood")
	feather := bagCount(a, id, "wind_feather")
	a.db.Close()

	reopened := newApp(root, file)
	defer reopened.db.Close()
	detail := okRequest(t, reopened, "/api/expeditions/"+str(ready["id"]), token, nil)
	if str(detail["status"]) != expClaimed || num(detail["revision"]) != num(claimed["revision"]) {
		t.Fatalf("restart lost claim: %v", detail)
	}
	if _, code := request(t, reopened, "/api/expeditions/claim", token, M{"id": ready["id"], "revision": claimed["revision"]}); code != 400 {
		t.Fatal("restart allowed second claim")
	}
	if num(reopened.player(id)["gold"]) != gold || bagCount(reopened, id, "wood") != wood || bagCount(reopened, id, "wind_feather") != feather {
		t.Fatal("restart claim changed rewards")
	}
	if n := num(reopened.one("SELECT COUNT(*) AS n FROM expedition_claims WHERE player_id=?", id)["n"]); n != 1 {
		t.Fatalf("restart claim rows %g", n)
	}
}

func TestOrdinaryDispatchStillPaysOnceAfterExpeditionTables(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.givePet(id, "forest_cat", false)
	pet := str(a.one("SELECT id FROM player_pets WHERE player_id=?", id)["id"])
	okRequest(t, a, "/api/dispatches", token, M{"petId": pet, "nodeId": "node_green_herb", "durationId": "scout"})
	job := str(a.jobs(id)[0]["id"])
	okRequest(t, a, "/api/dispatches/finish", token, M{"id": job})
	okRequest(t, a, "/api/dispatches/claim", token, M{"id": job})
	if _, code := request(t, a, "/api/dispatches/claim", token, M{"id": job}); code != 400 {
		t.Fatal("ordinary dispatch replay")
	}
}
