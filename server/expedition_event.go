// 远征事件：复用任务系统的服务器事件，推进探索目标。同一结算事件靠唯一键去重。

package main

// applyExpeditionGoal 把击杀、进入、采集等服务器事件匹配到远征目标。
func applyExpeditionGoal(g, ev M) float64 {
	gt, et := str(g["type"]), str(ev["type"])
	target := str(g["target"])
	switch gt {
	case "kill":
		if et == "kill" && (target == "" || target == str(ev["monsterId"])) {
			return 1
		}
	case "kill_any":
		if et == "kill" {
			return 1
		}
	case "collect":
		if et == "collect" && target == str(ev["itemId"]) {
			return num(ev["count"])
		}
	case "capture":
		if et == "capture" && target == str(ev["petId"]) {
			return 1
		}
	case "enter":
		if et == "enter" && target == str(ev["mapId"]) {
			return 1
		}
	case "gather":
		if et == "gather" && target == str(ev["nodeKind"]) {
			return 1
		}
	case "talk":
		if et == "talk" && target == str(ev["npcId"]) {
			return 1
		}
	default:
		if gt == et {
			return 1
		}
	}
	return 0
}

// applyExpeditionEvent 只推进冒险中的远征目标。全部完成后进入探索完成，等待返回交付。
func (a *App) applyExpeditionEvent(playerID string, ev M) {
	changed := false
	for _, row := range a.rows("SELECT * FROM expeditions WHERE player_id=? AND status=?", playerID, expAdventuring) {
		expID := str(row["id"])
		local := false
		for _, g := range a.rows("SELECT * FROM expedition_objectives WHERE expedition_id=? AND stage=?", expID, expAdventuring) {
			if num(g["current"]) >= num(g["need"]) {
				continue
			}
			step := applyExpeditionGoal(g, ev)
			if step <= 0 {
				continue
			}
			next := clamp(num(g["current"])+step, 0, num(g["need"]))
			a.run("UPDATE expedition_objectives SET current=? WHERE id=?", next, g["id"])
			local = true
		}
		if !local {
			continue
		}
		changed = true
		a.recordExpeditionEvent(expID, playerID, "progress:"+uid(), ev)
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
}
