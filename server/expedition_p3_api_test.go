// V0.7.0 P3-03：远征列表和详情返回专长、侦察契约、分支名和服务器资格。使用独立临时存档。

package main

import (
	"path/filepath"
	"testing"
)

func specialtyNames(v any) []string {
	out := []string{}
	for _, item := range arr(v) {
		if s := str(item); s != "" {
			out = append(out, s)
		}
	}
	return out
}

func hasSpecialty(v any, want string) bool {
	for _, item := range specialtyNames(v) {
		if item == want {
			return true
		}
	}
	return false
}

func unavailableReason(rows any, petID string) string {
	for _, row := range objects(rows) {
		if str(row["petId"]) == petID {
			return str(row["reason"])
		}
	}
	return ""
}

func containsID(v any, want string) bool {
	for _, item := range arr(v) {
		if str(item) == want {
			return true
		}
	}
	return false
}

func TestExpeditionListAndDetailExposeScoutSpecialties(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.givePet(id, "forest_cat", false)
	cat := str(a.one("SELECT id FROM player_pets WHERE player_id=? AND template_id='forest_cat'", id)["id"])
	fox := giveExplorePet(t, a, id)

	list := okRequest(t, a, "/api/expeditions", token, nil)
	offers := objects(list["available"])
	if len(offers) != 1 || str(offers[0]["templateId"]) != "exp_lost_voyage" {
		t.Fatalf("available: %v", list["available"])
	}
	if !hasSpecialty(offers[0]["requiredSpecialties"], "explore") || !hasSpecialty(obj(offers[0]["scout"])["requiredSpecialties"], "explore") {
		t.Fatalf("available scout specialties: %v", offers[0])
	}
	if !truth(offers[0]["needExplore"]) || !truth(obj(offers[0]["scout"])["needExplore"]) {
		t.Fatalf("available scout needExplore: %v", offers[0])
	}
	if !containsID(offers[0]["usablePetIds"], fox) || containsID(offers[0]["usablePetIds"], cat) {
		t.Fatalf("available usable pets: %v", offers[0]["usablePetIds"])
	}
	if unavailableReason(offers[0]["unavailablePets"], cat) != "specialty" {
		t.Fatalf("available cat reason: %v", offers[0]["unavailablePets"])
	}

	exp := acceptLostVoyage(t, a, token)
	if !hasSpecialty(exp["requiredSpecialties"], "explore") || str(obj(exp["scout"])["clueItemId"]) != "map_fragment" {
		t.Fatalf("accept scout contract: %v", exp)
	}
	detail := okRequest(t, a, "/api/expeditions/"+str(exp["id"]), token, nil)
	if !hasSpecialty(detail["requiredSpecialties"], "explore") || !hasSpecialty(obj(detail["scout"])["requiredSpecialties"], "explore") {
		t.Fatalf("detail scout specialties: %v", detail)
	}
	if str(detail["choiceName"]) != "" {
		t.Fatalf("preparing choiceName: %v", detail["choiceName"])
	}
	if !containsID(detail["usablePetIds"], fox) || unavailableReason(detail["unavailablePets"], cat) != "specialty" {
		t.Fatalf("detail eligibility: usable=%v unavailable=%v", detail["usablePetIds"], detail["unavailablePets"])
	}
	if str(detail["scoutBlock"]) != "none" {
		t.Fatalf("detail scoutBlock: %v", detail["scoutBlock"])
	}

	listed := okRequest(t, a, "/api/expeditions", token, nil)
	active := objects(listed["active"])
	if len(active) != 1 || !hasSpecialty(active[0]["requiredSpecialties"], "explore") {
		t.Fatalf("active scout specialties: %v", listed["active"])
	}
}

func TestExpeditionChoiceNameSurvivesLeaveClueAndReload(t *testing.T) {
	root, _ := filepath.Abs("..")
	file := filepath.Join(t.TempDir(), "expedition-choice-name.sqlite")
	a := newApp(root, file)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	chosen := playLostVoyageToAdventuring(t, a, token, fox, "wreck")
	if str(chosen["choiceId"]) != "wreck" || str(chosen["choiceName"]) != "调查船骸" {
		t.Fatalf("choose choiceName: %v", chosen)
	}
	if chosen["choices"] != nil {
		t.Fatalf("adventuring still listed choices: %v", chosen["choices"])
	}

	gather := M{}
	for _, goal := range objects(chosen["objectives"]) {
		if str(goal["key"]) == "gather_herb" {
			gather = goal
		}
	}
	if str(gather["mapId"]) != "wild_greenleaf" || str(gather["nodeKind"]) != "herb" {
		t.Fatalf("chosen gather identity: %v", gather)
	}

	a.transaction(func() {
		a.emit(id, M{"type": "enter", "mapId": "wild_greenleaf"})
		a.emit(id, M{"type": "gather", "nodeKind": "herb", "nodeId": "gl_herb_1", "mapId": "wild_greenleaf"})
	})
	explored := okRequest(t, a, "/api/expeditions/"+str(chosen["id"]), token, nil)
	if str(explored["status"]) != expExplored || str(explored["choiceName"]) != "调查船骸" {
		t.Fatalf("explored choiceName: %v", explored)
	}
	listed := okRequest(t, a, "/api/expeditions", token, nil)
	active := objects(listed["active"])
	if len(active) != 1 || str(active[0]["choiceName"]) != "调查船骸" {
		t.Fatalf("list after leave clue: %v", listed["active"])
	}
	a.db.Close()

	reopened := newApp(root, file)
	defer reopened.db.Close()
	detail := okRequest(t, reopened, "/api/expeditions/"+str(chosen["id"]), token, nil)
	if str(detail["choiceName"]) != "调查船骸" || str(detail["choiceId"]) != "wreck" {
		t.Fatalf("reload choiceName: %v", detail)
	}
	again := okRequest(t, reopened, "/api/expeditions", token, nil)
	restored := objects(again["active"])
	if len(restored) != 1 || str(restored[0]["choiceName"]) != "调查船骸" {
		t.Fatalf("reload list choiceName: %v", again["active"])
	}
}

func TestExpeditionScoutEligibilityBusyAndSlots(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	fox := giveExplorePet(t, a, id)
	exp := acceptLostVoyage(t, a, token)
	started := okRequest(t, a, "/api/expeditions/dispatch", token, M{"id": exp["id"], "petId": fox, "revision": exp["revision"]})
	if str(started["status"]) != expScouting {
		t.Fatalf("dispatch: %v", started)
	}

	a.givePet(id, "wolf_pup", false)
	wolf := str(a.one("SELECT id FROM player_pets WHERE player_id=? AND template_id='wolf_pup'", id)["id"])
	okRequest(t, a, "/api/expeditions/abandon", token, M{"id": started["id"], "revision": started["revision"]})
	okRequest(t, a, "/api/dispatches", token, M{"petId": fox, "nodeId": "node_green_herb", "durationId": "scout"})
	again := acceptLostVoyage(t, a, token)
	detail := okRequest(t, a, "/api/expeditions/"+str(again["id"]), token, nil)
	if containsID(detail["usablePetIds"], fox) || unavailableReason(detail["unavailablePets"], fox) != "busy" {
		t.Fatalf("busy fox eligibility: %v %v", detail["usablePetIds"], detail["unavailablePets"])
	}
	if !containsID(detail["usablePetIds"], wolf) || str(detail["scoutBlock"]) != "none" {
		t.Fatalf("idle wolf eligibility: %v block=%v", detail["usablePetIds"], detail["scoutBlock"])
	}
}
