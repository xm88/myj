// 远征配置校验：启动和 -validate-config 时检查引用、目标、专长、地图门槛和版本指纹。

package main

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
)

var expeditionObjectiveTypes = map[string]bool{
	"kill": true, "kill_any": true, "collect": true, "capture": true,
	"enter": true, "gather": true, "talk": true,
}

func expeditionConfigHash(v any) string {
	sum := sha256.Sum256([]byte(js(v)))
	return hex.EncodeToString(sum[:])
}

func expeditionObjectivePayload(g M) M {
	return M{
		"key": g["key"], "type": g["type"], "count": need(g),
		"mapId": g["mapId"], "nodeId": g["nodeId"], "nodeKind": g["nodeKind"],
		"monsterId": g["monsterId"], "npcId": g["npcId"], "itemId": g["itemId"], "petId": g["petId"],
	}
}

func expeditionConditionPayload(exp M) M {
	choices := []M{}
	for _, c := range objects(exp["choices"]) {
		objs := []M{}
		for _, g := range objects(c["objectives"]) {
			objs = append(objs, expeditionObjectivePayload(g))
		}
		choices = append(choices, M{"id": c["id"], "encounterId": c["encounterId"], "objectives": objs})
	}
	scout := obj(exp["scout"])
	return M{
		"minLevel": exp["minLevel"],
		"mapId":    exp["mapId"],
		"rewardId": exp["rewardId"],
		"scout": M{
			"durationMs":          scout["durationMs"],
			"needExplore":         truth(scout["needExplore"]),
			"requiredSpecialties": scoutSpecialties(exp),
			"clueItemId":          scout["clueItemId"],
			"clueCount":           number(scout["clueCount"], 1),
		},
		"choices": choices,
	}
}

func expeditionRewardPayload(reward M) M {
	items := []M{}
	for _, i := range objects(reward["items"]) {
		items = append(items, M{"itemId": i["itemId"], "count": i["count"]})
	}
	return M{"exp": reward["exp"], "gold": reward["gold"], "flag": reward["flag"], "items": items}
}

func expeditionFingerprint(data M, kind, id string) M {
	return obj(obj(obj(data["expeditionFingerprints"])[kind])[id])
}

func mapsByID(data M) map[string]M {
	out := map[string]M{}
	for _, m := range objects(data["maps"]) {
		out[str(m["id"])] = m
	}
	return out
}

func mapUnlockLevel(m M) float64 {
	if m == nil {
		return 0
	}
	if m["unlockLevel"] != nil {
		return num(m["unlockLevel"])
	}
	return num(m["levelMin"])
}

func mapHasMonster(m M, monsterID string) bool {
	if m == nil || monsterID == "" {
		return false
	}
	for _, s := range objects(m["spawns"]) {
		if str(s["monsterId"]) == monsterID {
			return true
		}
	}
	for _, s := range objects(m["rares"]) {
		if str(s["monsterId"]) == monsterID {
			return true
		}
	}
	return false
}

func mapHasNodeKind(m M, kind string) bool {
	if m == nil || kind == "" {
		return false
	}
	for _, n := range objects(m["nodes"]) {
		if str(n["kind"]) == kind {
			return true
		}
	}
	return false
}

func mapNode(m M, nodeID string) M {
	if m == nil || nodeID == "" {
		return nil
	}
	for _, n := range objects(m["nodes"]) {
		if str(n["id"]) == nodeID {
			return n
		}
	}
	return nil
}

func anyPetHasSpecialties(data M, specs []string) bool {
	if len(specs) == 0 {
		return len(objects(data["pets"])) > 0
	}
	for _, pet := range objects(data["pets"]) {
		for _, spec := range specs {
			if petDefHasSpecialty(pet, spec) {
				return true
			}
		}
	}
	return false
}

func requireEnterableMap(maps map[string]M, mapID string, minLevel float64, owner string) {
	if mapID == "" {
		return
	}
	m := maps[mapID]
	if m == nil {
		panic(fmt.Errorf("%s references unknown map %s", owner, mapID))
	}
	if minLevel < mapUnlockLevel(m) {
		panic(fmt.Errorf("%s requires level %g but map %s unlocks at %g", owner, minLevel, mapID, mapUnlockLevel(m)))
	}
}

func requireFingerprint(data M, kind, id string, version float64, hash string) {
	fp := expeditionFingerprint(data, kind, id)
	if str(fp["hash"]) == "" || num(fp["version"]) < 1 {
		panic(fmt.Errorf("%s %s needs a version fingerprint", kind, id))
	}
	if num(fp["version"]) != version {
		panic(fmt.Errorf("%s %s version %g does not match fingerprint version %g", kind, id, version, num(fp["version"])))
	}
	if str(fp["hash"]) != hash {
		panic(fmt.Errorf("%s %s changed without a version bump", kind, id))
	}
}

func validateExpeditionObjective(exp M, choiceID string, g M, maps map[string]M) {
	typ := str(g["type"])
	if !expeditionObjectiveTypes[typ] {
		panic(fmt.Errorf("expedition %s choice %s has unknown objective type %s", str(exp["id"]), choiceID, typ))
	}
	if need(g) <= 0 {
		panic(fmt.Errorf("expedition %s choice %s objective %s needs a positive count", str(exp["id"]), choiceID, str(g["key"])))
	}
	mapID := str(g["mapId"])
	switch typ {
	case "gather":
		if str(g["nodeId"]) == "" && str(g["nodeKind"]) == "" {
			panic(fmt.Errorf("expedition %s gather objective %s needs nodeId or nodeKind", str(exp["id"]), str(g["key"])))
		}
		if mapID == "" {
			panic(fmt.Errorf("expedition %s gather objective %s needs mapId", str(exp["id"]), str(g["key"])))
		}
		m := maps[mapID]
		if nodeID := str(g["nodeId"]); nodeID != "" {
			node := mapNode(m, nodeID)
			if node == nil {
				panic(fmt.Errorf("expedition %s gather node %s is not on map %s", str(exp["id"]), nodeID, mapID))
			}
			if kind := str(g["nodeKind"]); kind != "" && str(node["kind"]) != kind {
				panic(fmt.Errorf("expedition %s gather node %s is not kind %s", str(exp["id"]), nodeID, kind))
			}
		} else if !mapHasNodeKind(m, str(g["nodeKind"])) {
			panic(fmt.Errorf("expedition %s gather kind %s is not on map %s", str(exp["id"]), str(g["nodeKind"]), mapID))
		}
	case "kill":
		if str(g["monsterId"]) == "" {
			panic(fmt.Errorf("expedition %s kill objective %s needs monsterId", str(exp["id"]), str(g["key"])))
		}
		if mapID == "" {
			panic(fmt.Errorf("expedition %s kill objective %s needs mapId", str(exp["id"]), str(g["key"])))
		}
		if !mapHasMonster(maps[mapID], str(g["monsterId"])) {
			panic(fmt.Errorf("expedition %s monster %s is not on map %s", str(exp["id"]), str(g["monsterId"]), mapID))
		}
	case "kill_any":
		if mapID == "" {
			panic(fmt.Errorf("expedition %s kill_any objective %s needs mapId", str(exp["id"]), str(g["key"])))
		}
	case "enter":
		if mapID == "" {
			panic(fmt.Errorf("expedition %s enter objective %s needs mapId", str(exp["id"]), str(g["key"])))
		}
	case "talk":
		if str(g["npcId"]) == "" {
			panic(fmt.Errorf("expedition %s talk objective %s needs npcId", str(exp["id"]), str(g["key"])))
		}
	case "collect":
		if str(g["itemId"]) == "" {
			panic(fmt.Errorf("expedition %s collect objective %s needs itemId", str(exp["id"]), str(g["key"])))
		}
	case "capture":
		if str(g["petId"]) == "" {
			panic(fmt.Errorf("expedition %s capture objective %s needs petId", str(exp["id"]), str(g["key"])))
		}
	}
}

// validateExpeditionConfig 检查远征模板能否实际完成，并要求改条件或奖励时同步版本指纹。
func validateExpeditionConfig(data M) {
	maps := mapsByID(data)
	encounters := map[string]M{}
	for _, e := range objects(data["encounters"]) {
		encounters[str(e["id"])] = e
	}
	rewards := map[string]M{}
	for _, r := range objects(data["expeditionRewards"]) {
		if num(r["version"]) < 1 {
			panic(fmt.Errorf("expedition reward %s needs version", str(r["id"])))
		}
		if num(r["exp"]) < 0 || num(r["gold"]) < 0 {
			panic(fmt.Errorf("expedition reward %s has negative payout", str(r["id"])))
		}
		for _, i := range objects(r["items"]) {
			if str(i["itemId"]) == "" || num(i["count"]) <= 0 {
				panic(fmt.Errorf("expedition reward %s has an invalid item", str(r["id"])))
			}
		}
		rewards[str(r["id"])] = r
		requireFingerprint(data, "rewards", str(r["id"]), num(r["version"]), expeditionConfigHash(expeditionRewardPayload(r)))
	}
	for _, exp := range objects(data["expeditions"]) {
		id := str(exp["id"])
		minLevel := num(exp["minLevel"])
		if minLevel < 1 {
			panic(fmt.Errorf("expedition %s needs minLevel", id))
		}
		requireEnterableMap(maps, str(exp["mapId"]), minLevel, "expedition "+id)
		reward := rewards[str(exp["rewardId"])]
		if reward == nil {
			panic(fmt.Errorf("expedition %s needs a reward", id))
		}
		scout := obj(exp["scout"])
		if str(scout["clueItemId"]) != "" && number(scout["clueCount"], 1) <= 0 {
			panic(fmt.Errorf("expedition %s needs a positive clue count", id))
		}
		specs := scoutSpecialties(exp)
		if !anyPetHasSpecialties(data, specs) {
			panic(fmt.Errorf("expedition %s has no pet for scout specialties", id))
		}
		for _, c := range objects(exp["choices"]) {
			enc := encounters[str(c["encounterId"])]
			if enc == nil {
				panic(fmt.Errorf("expedition %s choice %s needs an encounter", id, str(c["id"])))
			}
			requireEnterableMap(maps, str(enc["mapId"]), minLevel, "expedition "+id+" encounter "+str(enc["id"]))
			objs := objects(c["objectives"])
			if len(objs) == 0 {
				panic(fmt.Errorf("expedition %s choice %s needs objectives", id, str(c["id"])))
			}
			seen := map[string]bool{}
			for _, g := range objs {
				key := str(g["key"])
				if seen[key] {
					panic(fmt.Errorf("expedition %s choice %s has duplicate objective %s", id, str(c["id"]), key))
				}
				seen[key] = true
				validateExpeditionObjective(exp, str(c["id"]), g, maps)
				requireEnterableMap(maps, str(g["mapId"]), minLevel, "expedition "+id+" objective "+key)
			}
		}
		requireFingerprint(data, "expeditions", id, num(exp["version"]), expeditionConfigHash(expeditionConditionPayload(exp)))
	}
}

// rememberExpeditionConfig 在已有存档上拒绝同一版本改条件或奖励，模板升级不重置侦察奖励资格。
func (a *App) rememberExpeditionConfig() {
	remember := func(kind, id string, version float64, hash string) {
		row := a.one("SELECT version,hash FROM expedition_config_seen WHERE kind=? AND id=?", kind, id)
		if row == nil {
			a.run("INSERT INTO expedition_config_seen(kind,id,version,hash) VALUES(?,?,?,?)", kind, id, int(version), hash)
			return
		}
		oldVersion, oldHash := num(row["version"]), str(row["hash"])
		if version < oldVersion {
			panic(fmt.Errorf("%s %s version rolled back from %g to %g", kind, id, oldVersion, version))
		}
		if version == oldVersion && hash != oldHash {
			panic(fmt.Errorf("%s %s changed without a version bump", kind, id))
		}
		if version > oldVersion {
			a.run("UPDATE expedition_config_seen SET version=?,hash=? WHERE kind=? AND id=?", int(version), hash, kind, id)
		}
	}
	for _, exp := range objects(a.data["expeditions"]) {
		remember("expeditions", str(exp["id"]), num(exp["version"]), expeditionConfigHash(expeditionConditionPayload(exp)))
	}
	for _, reward := range objects(a.data["expeditionRewards"]) {
		remember("rewards", str(reward["id"]), num(reward["version"]), expeditionConfigHash(expeditionRewardPayload(reward)))
	}
}
