// 远征事件：复用任务系统的服务器事件，推进探索目标。同一来源事件靠稳定 eventId 去重。

package main

func expeditionGoalField(g M, camel, snake string) string {
	if str(g[camel]) != "" {
		return str(g[camel])
	}
	return str(g[snake])
}

func expeditionGoalSpec(g M) (typ, target, mapID, nodeID, nodeKind, monsterID, npcID, itemID, petID string) {
	typ, target = str(g["type"]), str(g["target"])
	mapID = expeditionGoalField(g, "mapId", "map_id")
	nodeID = expeditionGoalField(g, "nodeId", "node_id")
	nodeKind = expeditionGoalField(g, "nodeKind", "node_kind")
	monsterID = expeditionGoalField(g, "monsterId", "monster_id")
	npcID = expeditionGoalField(g, "npcId", "npc_id")
	itemID = expeditionGoalField(g, "itemId", "item_id")
	petID = expeditionGoalField(g, "petId", "pet_id")
	switch typ {
	case "gather":
		if nodeKind == "" {
			nodeKind = target
		}
	case "kill":
		if monsterID == "" {
			monsterID = target
		}
	case "enter":
		if mapID == "" {
			mapID = target
		}
	case "talk":
		if npcID == "" {
			npcID = target
		}
	case "collect":
		if itemID == "" {
			itemID = target
		}
	case "capture":
		if petID == "" {
			petID = target
		}
	}
	return
}

func expeditionFieldMatch(want, got string) bool {
	return want == "" || want == got
}

// applyExpeditionGoal 把击杀、进入、采集等服务器事件匹配到远征目标。
// 目标写了地图、节点、怪物或 NPC 时按具体身份匹配；旧「云海失航」只写 nodeKind 的采集目标仍按种类兼容。
func applyExpeditionGoal(g, ev M) float64 {
	typ, _, mapID, nodeID, nodeKind, monsterID, npcID, itemID, petID := expeditionGoalSpec(g)
	et := str(ev["type"])
	switch typ {
	case "kill":
		if et == "kill" && expeditionFieldMatch(monsterID, str(ev["monsterId"])) && expeditionFieldMatch(mapID, str(ev["mapId"])) {
			return 1
		}
	case "kill_any":
		if et == "kill" && expeditionFieldMatch(mapID, str(ev["mapId"])) {
			return 1
		}
	case "collect":
		if et == "collect" && itemID == str(ev["itemId"]) && expeditionFieldMatch(mapID, str(ev["mapId"])) {
			return num(ev["count"])
		}
	case "capture":
		if et == "capture" && petID == str(ev["petId"]) && expeditionFieldMatch(mapID, str(ev["mapId"])) {
			return 1
		}
	case "enter":
		if et == "enter" && mapID == str(ev["mapId"]) {
			return 1
		}
	case "gather":
		if et != "gather" {
			return 0
		}
		if nodeKind == "" && nodeID == "" {
			return 0
		}
		if !expeditionFieldMatch(nodeKind, str(ev["nodeKind"])) {
			return 0
		}
		if !expeditionFieldMatch(nodeID, str(ev["nodeId"])) {
			return 0
		}
		if !expeditionFieldMatch(mapID, str(ev["mapId"])) {
			return 0
		}
		return 1
	case "talk":
		if et == "talk" && npcID == str(ev["npcId"]) && expeditionFieldMatch(mapID, str(ev["mapId"])) {
			return 1
		}
	default:
		if typ == et {
			return 1
		}
	}
	return 0
}

func expeditionProgressKey(ev M) string {
	return "progress:" + str(ev["eventId"])
}

// applyExpeditionEvent 只推进冒险中的远征目标。先按来源事件唯一键记账，再增加进度。
func (a *App) applyExpeditionEvent(playerID string, ev M) {
	if str(ev["eventId"]) == "" {
		return
	}
	a.transaction(func() {
		changed := false
		key := expeditionProgressKey(ev)
		for _, row := range a.rows("SELECT * FROM expeditions WHERE player_id=? AND status=?", playerID, expAdventuring) {
			expID := str(row["id"])
			if a.one("SELECT id FROM expedition_events WHERE expedition_id=? AND event_key=?", expID, key) != nil {
				continue
			}
			matches := []struct {
				id   any
				next float64
			}{}
			for _, g := range a.rows("SELECT * FROM expedition_objectives WHERE expedition_id=? AND stage=?", expID, expAdventuring) {
				if num(g["current"]) >= num(g["need"]) {
					continue
				}
				step := applyExpeditionGoal(g, ev)
				if step <= 0 {
					continue
				}
				matches = append(matches, struct {
					id   any
					next float64
				}{g["id"], clamp(num(g["current"])+step, 0, num(g["need"]))})
			}
			if len(matches) == 0 {
				continue
			}
			if !a.recordExpeditionEvent(expID, playerID, key, ev) {
				continue
			}
			for _, m := range matches {
				a.run("UPDATE expedition_objectives SET current=? WHERE id=?", m.next, m.id)
			}
			changed = true
			if a.expeditionStageDone(expID, expAdventuring) {
				fresh := a.one("SELECT * FROM expeditions WHERE id=?", expID)
				if fresh != nil && str(fresh["status"]) == expAdventuring {
					a.bumpExpedition(fresh, expExplored, expExplored, str(fresh["choice_id"]))
					a.toast(playerID, "远征探索完成，可以返回旅团了")
				}
			}
		}
		if changed {
			a.notify(playerID)
		}
	})
}
