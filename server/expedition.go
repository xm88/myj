// 远征状态机：接取、侦察、选择路径、交付与放弃。进度和奖励由服务器结算，客户端只提交操作。

package main

import "fmt"

const (
	expPreparing     = "preparing"
	expScouting      = "scouting"
	expClue          = "clue"
	expAdventuring   = "adventuring"
	expExplored      = "explored"
	expReady         = "ready"
	expClaimed       = "claimed"
	expAbandoned     = "abandoned"
	scoutStagePetExp = 16
)

var expeditionStatusName = map[string]string{
	expPreparing:   "准备中",
	expScouting:    "侦察中",
	expClue:        "线索已获得",
	expAdventuring: "冒险中",
	expExplored:    "探索完成",
	expReady:       "可交付",
	expClaimed:     "已领取",
	expAbandoned:   "已放弃",
}

// migrateExpeditions 给旧档补远征表。建表语句可重复执行，不改已有角色、物品和任务。
func (a *App) migrateExpeditions() {
	a.run(`CREATE TABLE IF NOT EXISTS expeditions (
	  id TEXT PRIMARY KEY,
	  player_id TEXT NOT NULL,
	  template_id TEXT NOT NULL,
	  template_version INTEGER NOT NULL,
	  status TEXT NOT NULL,
	  stage TEXT NOT NULL,
	  choice_id TEXT NOT NULL DEFAULT '',
	  revision INTEGER NOT NULL DEFAULT 1,
	  weather_id TEXT NOT NULL DEFAULT '',
	  period TEXT NOT NULL DEFAULT '',
	  created_at INTEGER NOT NULL,
	  updated_at INTEGER NOT NULL,
	  claimed_at INTEGER,
	  template_snapshot TEXT NOT NULL DEFAULT '',
	  reward_id TEXT NOT NULL DEFAULT '',
	  reward_version INTEGER NOT NULL DEFAULT 1,
	  reward_snapshot TEXT NOT NULL DEFAULT ''
	)`)
	a.run(`CREATE INDEX IF NOT EXISTS idx_expeditions_player ON expeditions(player_id, status)`)
	a.run(`CREATE UNIQUE INDEX IF NOT EXISTS idx_expeditions_active_template
	  ON expeditions(player_id, template_id)
	  WHERE status NOT IN ('claimed', 'abandoned')`)
	a.run(`CREATE TABLE IF NOT EXISTS expedition_objectives (
	  id TEXT PRIMARY KEY,
	  expedition_id TEXT NOT NULL,
	  stage TEXT NOT NULL,
	  objective_key TEXT NOT NULL,
	  type TEXT NOT NULL,
	  target TEXT NOT NULL DEFAULT '',
	  need INTEGER NOT NULL,
	  current INTEGER NOT NULL DEFAULT 0,
	  text TEXT NOT NULL DEFAULT '',
	  map_id TEXT NOT NULL DEFAULT '',
	  node_id TEXT NOT NULL DEFAULT '',
	  node_kind TEXT NOT NULL DEFAULT '',
	  monster_id TEXT NOT NULL DEFAULT '',
	  npc_id TEXT NOT NULL DEFAULT '',
	  item_id TEXT NOT NULL DEFAULT '',
	  pet_id TEXT NOT NULL DEFAULT '',
	  UNIQUE (expedition_id, objective_key)
	)`)
	a.run(`CREATE INDEX IF NOT EXISTS idx_expedition_objectives_exp ON expedition_objectives(expedition_id, stage)`)
	a.run(`CREATE TABLE IF NOT EXISTS expedition_dispatch_links (
	  expedition_id TEXT NOT NULL,
	  dispatch_id TEXT NOT NULL UNIQUE,
	  player_pet_id TEXT NOT NULL,
	  created_at INTEGER NOT NULL,
	  PRIMARY KEY (expedition_id, dispatch_id)
	)`)
	a.run(`CREATE TABLE IF NOT EXISTS expedition_events (
	  id TEXT PRIMARY KEY,
	  expedition_id TEXT NOT NULL,
	  player_id TEXT NOT NULL,
	  event_key TEXT NOT NULL,
	  payload TEXT NOT NULL,
	  created_at INTEGER NOT NULL,
	  UNIQUE (expedition_id, event_key)
	)`)
	a.run(`CREATE INDEX IF NOT EXISTS idx_expedition_events_player ON expedition_events(player_id, created_at)`)
	a.run(`CREATE TABLE IF NOT EXISTS expedition_claims (
	  id TEXT PRIMARY KEY,
	  expedition_id TEXT NOT NULL UNIQUE,
	  player_id TEXT NOT NULL,
	  reward_id TEXT NOT NULL,
	  rewards TEXT NOT NULL,
	  created_at INTEGER NOT NULL
	)`)
	a.run(`CREATE INDEX IF NOT EXISTS idx_expedition_claims_player ON expedition_claims(player_id, created_at)`)
	a.run(`CREATE TABLE IF NOT EXISTS expedition_scout_rewards (
	  player_id TEXT NOT NULL,
	  template_id TEXT NOT NULL,
	  expedition_id TEXT NOT NULL,
	  clue_item_id TEXT NOT NULL DEFAULT '',
	  clue_count INTEGER NOT NULL DEFAULT 0,
	  pet_exp INTEGER NOT NULL DEFAULT 0,
	  created_at INTEGER NOT NULL,
	  PRIMARY KEY (player_id, template_id)
	)`)
	a.run(`CREATE TABLE IF NOT EXISTS expedition_config_seen (
	  kind TEXT NOT NULL,
	  id TEXT NOT NULL,
	  version INTEGER NOT NULL,
	  hash TEXT NOT NULL,
	  PRIMARY KEY (kind, id)
	)`)
	a.ensureColumns("expeditions", []struct{ name, ddl string }{
		{"template_snapshot", "TEXT NOT NULL DEFAULT ''"},
		{"reward_id", "TEXT NOT NULL DEFAULT ''"},
		{"reward_version", "INTEGER NOT NULL DEFAULT 1"},
		{"reward_snapshot", "TEXT NOT NULL DEFAULT ''"},
	})
	a.ensureColumns("expedition_objectives", []struct{ name, ddl string }{
		{"map_id", "TEXT NOT NULL DEFAULT ''"},
		{"node_id", "TEXT NOT NULL DEFAULT ''"},
		{"node_kind", "TEXT NOT NULL DEFAULT ''"},
		{"monster_id", "TEXT NOT NULL DEFAULT ''"},
		{"npc_id", "TEXT NOT NULL DEFAULT ''"},
		{"item_id", "TEXT NOT NULL DEFAULT ''"},
		{"pet_id", "TEXT NOT NULL DEFAULT ''"},
	})
	a.backfillExpeditionBindings()
	a.backfillScoutStageRewards()
	a.rememberExpeditionConfig()
}

func expeditionActive(status string) bool {
	return status != expClaimed && status != expAbandoned && status != ""
}

// expeditionRow 按角色归属读取远征实例。
func (a *App) expeditionRow(playerID, expID string) M {
	return a.one("SELECT * FROM expeditions WHERE id=? AND player_id=?", expID, playerID)
}

func (a *App) requireExpedition(playerID, expID string) M {
	row := a.expeditionRow(playerID, expID)
	check(row != nil, "没有这次远征")
	return row
}

func (a *App) requireRevision(row M, rev float64) {
	check(rev >= 0, "缺少进度版本")
	check(num(row["revision"]) == rev, "进度已更新，请刷新")
}

func (a *App) bumpExpedition(row M, status, stage, choice string) {
	next := num(row["revision"]) + 1
	n := a.run("UPDATE expeditions SET status=?,stage=?,choice_id=?,revision=?,updated_at=? WHERE id=? AND player_id=? AND revision=?",
		status, stage, choice, next, now(), row["id"], row["player_id"], row["revision"])
	check(n == 1, "进度已更新，请刷新")
	row["status"], row["stage"], row["choice_id"], row["revision"] = status, stage, choice, next
}

func (a *App) recordExpeditionEvent(expID, playerID, key string, payload M) bool {
	if a.one("SELECT id FROM expedition_events WHERE expedition_id=? AND event_key=?", expID, key) != nil {
		return false
	}
	return a.run("INSERT OR IGNORE INTO expedition_events(id,expedition_id,player_id,event_key,payload,created_at) VALUES(?,?,?,?,?,?)",
		uid(), expID, playerID, key, js(payload), now()) == 1
}

func (a *App) linkedDispatch(expID string) M {
	link := a.one("SELECT * FROM expedition_dispatch_links WHERE expedition_id=? ORDER BY created_at DESC", expID)
	if link == nil {
		return nil
	}
	job := a.one("SELECT * FROM pet_dispatch WHERE id=?", link["dispatch_id"])
	if job == nil {
		return nil
	}
	job["player_pet_id"] = link["player_pet_id"]
	return job
}

func (a *App) isExpeditionDispatch(jobID string) bool {
	return a.one("SELECT dispatch_id FROM expedition_dispatch_links WHERE dispatch_id=?", jobID) != nil
}

func (a *App) expeditionJobs(playerID string) []M {
	return a.rows(`SELECT d.* FROM pet_dispatch d
	  LEFT JOIN expedition_dispatch_links l ON l.dispatch_id=d.id
	  WHERE d.player_id=? AND d.status='running' AND l.dispatch_id IS NULL`, playerID)
}

func expeditionObjectiveTarget(g M) string {
	for _, k := range []string{"nodeId", "monsterId", "npcId", "petId", "nodeKind", "itemId", "mapId"} {
		if str(g[k]) != "" {
			return str(g[k])
		}
	}
	return ""
}

func snapshotObject(raw any) M {
	s := str(raw)
	if s == "" {
		return nil
	}
	m := obj(parse(s))
	if str(m["id"]) == "" {
		return nil
	}
	return m
}

func (a *App) expeditionTemplate(row M) M {
	if snap := snapshotObject(row["template_snapshot"]); snap != nil {
		return snap
	}
	return a.def("expeditions", str(row["template_id"]))
}

func (a *App) expeditionReward(row M) M {
	if snap := snapshotObject(row["reward_snapshot"]); snap != nil {
		return snap
	}
	rewardID := str(row["reward_id"])
	if rewardID == "" {
		if tpl := a.expeditionTemplate(row); tpl != nil {
			rewardID = str(tpl["rewardId"])
		}
	}
	if rewardID == "" {
		return nil
	}
	return a.def("expeditionRewards", rewardID)
}

func (a *App) bindExpeditionSnapshots(row M) {
	if snapshotObject(row["template_snapshot"]) != nil && snapshotObject(row["reward_snapshot"]) != nil {
		return
	}
	tpl := a.def("expeditions", str(row["template_id"]))
	if tpl == nil {
		return
	}
	reward := a.def("expeditionRewards", str(tpl["rewardId"]))
	rewardID, rewardVersion, rewardSnap := "", 1, ""
	if reward != nil {
		rewardID = str(reward["id"])
		rewardVersion = int(number(reward["version"], 1))
		rewardSnap = js(clone(reward))
	}
	a.run(`UPDATE expeditions SET template_snapshot=?,reward_id=?,reward_version=?,reward_snapshot=? WHERE id=?`,
		js(clone(tpl)), rewardID, rewardVersion, rewardSnap, row["id"])
}

func petDefHasSpecialty(def M, spec string) bool {
	if spec == "" || def == nil {
		return false
	}
	if num(obj(def["dispatch"])[spec]) > 0 {
		return true
	}
	work := str(def["work"])
	switch spec {
	case "explore":
		return work == "探索" || work == "雷暴探索" || work == "夜间探索" || work == "高地探索" || work == "迷雾探索" || work == "遗迹探索"
	case "herb", "gather":
		return work == "采药"
	case "fish":
		return work == "钓鱼"
	case "ore", "mine":
		return work == "挖矿" || work == "熔岩矿"
	case "escort":
		return work == "护送"
	case "wood", "collect":
		return work == "收集" || work == "搬运"
	}
	return false
}

func (a *App) scoutStageRewardPaid(playerID, templateID string) bool {
	return a.one("SELECT player_id FROM expedition_scout_rewards WHERE player_id=? AND template_id=?", playerID, templateID) != nil
}

func (a *App) recordScoutStageReward(playerID, templateID, expID, clueID string, clueCount, petExp float64) {
	a.run(`INSERT OR IGNORE INTO expedition_scout_rewards(player_id,template_id,expedition_id,clue_item_id,clue_count,pet_exp,created_at)
	  VALUES(?,?,?,?,?,?,?)`, playerID, templateID, expID, clueID, int(clueCount), int(petExp), now())
}

// backfillScoutStageRewards 把旧档里已经领过的侦察阶段奖励记进账本，避免升级后放弃重接再刷一次。
func (a *App) backfillScoutStageRewards() {
	for _, row := range a.rows(`SELECT e.player_id, e.template_id, e.id AS expedition_id, ev.created_at
	  FROM expedition_events ev
	  JOIN expeditions e ON e.id=ev.expedition_id
	  WHERE ev.event_key='scout_collect'
	  ORDER BY ev.created_at`) {
		a.recordScoutStageReward(str(row["player_id"]), str(row["template_id"]), str(row["expedition_id"]), "", 0, scoutStagePetExp)
	}
}

func (a *App) backfillExpeditionBindings() {
	for _, row := range a.rows("SELECT * FROM expeditions") {
		a.bindExpeditionSnapshots(row)
	}
	for _, g := range a.rows("SELECT * FROM expedition_objectives") {
		if str(g["map_id"]) != "" || str(g["node_id"]) != "" || str(g["node_kind"]) != "" || str(g["monster_id"]) != "" || str(g["npc_id"]) != "" || str(g["item_id"]) != "" || str(g["pet_id"]) != "" {
			continue
		}
		target := str(g["target"])
		if target == "" {
			continue
		}
		switch str(g["type"]) {
		case "gather":
			a.run("UPDATE expedition_objectives SET node_kind=? WHERE id=?", target, g["id"])
		case "kill":
			a.run("UPDATE expedition_objectives SET monster_id=? WHERE id=?", target, g["id"])
		case "enter":
			a.run("UPDATE expedition_objectives SET map_id=? WHERE id=?", target, g["id"])
		case "talk":
			a.run("UPDATE expedition_objectives SET npc_id=? WHERE id=?", target, g["id"])
		case "collect":
			a.run("UPDATE expedition_objectives SET item_id=? WHERE id=?", target, g["id"])
		case "capture":
			a.run("UPDATE expedition_objectives SET pet_id=? WHERE id=?", target, g["id"])
		}
	}
}

func (a *App) insertExpeditionObjectives(expID, stage string, goals []M) {
	for _, g := range goals {
		a.run(`INSERT INTO expedition_objectives(id,expedition_id,stage,objective_key,type,target,need,current,text,map_id,node_id,node_kind,monster_id,npc_id,item_id,pet_id)
		  VALUES(?,?,?,?,?,?,?,0,?,?,?,?,?,?,?,?)`,
			uid(), expID, stage, str(g["key"]), str(g["type"]), expeditionObjectiveTarget(g), int(need(g)), str(g["text"]),
			str(g["mapId"]), str(g["nodeId"]), str(g["nodeKind"]), str(g["monsterId"]), str(g["npcId"]), str(g["itemId"]), str(g["petId"]))
	}
}

func (a *App) expeditionObjectives(expID string) []M {
	return a.rows("SELECT * FROM expedition_objectives WHERE expedition_id=? ORDER BY objective_key", expID)
}

func (a *App) expeditionStageDone(expID, stage string) bool {
	rows := a.rows("SELECT current,need FROM expedition_objectives WHERE expedition_id=? AND stage=?", expID, stage)
	if len(rows) == 0 {
		return false
	}
	for _, r := range rows {
		if num(r["current"]) < num(r["need"]) {
			return false
		}
	}
	return true
}

func (a *App) canAcceptExpedition(p, tpl M) bool {
	if tpl == nil || num(p["level"]) < num(tpl["minLevel"]) {
		return false
	}
	id := str(p["id"])
	if a.one("SELECT id FROM expeditions WHERE player_id=? AND template_id=? AND status NOT IN ('claimed','abandoned')", id, tpl["id"]) != nil {
		return false
	}
	if a.one("SELECT id FROM expeditions WHERE player_id=? AND template_id=? AND status='claimed'", id, tpl["id"]) != nil {
		return false
	}
	return true
}

func (a *App) expeditionChoice(tpl M, choiceID string) M {
	for _, c := range objects(tpl["choices"]) {
		if str(c["id"]) == choiceID {
			return c
		}
	}
	return nil
}

func petHasSpecialty(def M, spec string) bool {
	return petDefHasSpecialty(def, spec)
}

func scoutSpecialties(tpl M) []string {
	scout := obj(tpl["scout"])
	out := []string{}
	seen := map[string]bool{}
	for _, v := range arr(scout["requiredSpecialties"]) {
		s := str(v)
		if s == "" || seen[s] {
			continue
		}
		seen[s] = true
		out = append(out, s)
	}
	if truth(scout["needExplore"]) && !seen["explore"] {
		out = append(out, "explore")
	}
	return out
}

func (a *App) petCanScout(pet, tpl M) bool {
	def := a.def("pets", str(pet["template_id"]))
	if def == nil {
		return false
	}
	specs := scoutSpecialties(tpl)
	if len(specs) == 0 {
		return true
	}
	for _, spec := range specs {
		if petHasSpecialty(def, spec) {
			return true
		}
	}
	return false
}

func expeditionScoutView(tpl M) M {
	scout := obj(tpl["scout"])
	specs := scoutSpecialties(tpl)
	needExplore := truth(scout["needExplore"])
	for _, spec := range specs {
		if spec == "explore" {
			needExplore = true
			break
		}
	}
	return M{
		"durationMs":          scout["durationMs"],
		"needExplore":         needExplore,
		"requiredSpecialties": specs,
		"clueItemId":          scout["clueItemId"],
		"clueCount":           number(scout["clueCount"], 1),
	}
}

func attachExpeditionScoutContract(view, tpl M) {
	if tpl == nil {
		view["requiredSpecialties"] = []string{}
		view["needExplore"] = false
		view["scout"] = M{"requiredSpecialties": []string{}}
		return
	}
	scout := expeditionScoutView(tpl)
	view["scout"] = scout
	view["requiredSpecialties"] = scout["requiredSpecialties"]
	view["needExplore"] = scout["needExplore"]
}

func expeditionChoiceName(tpl M, choiceID string) string {
	if tpl == nil || choiceID == "" {
		return ""
	}
	for _, c := range objects(tpl["choices"]) {
		if str(c["id"]) == choiceID {
			return str(c["name"])
		}
	}
	return ""
}

func expeditionObjectiveView(g M) M {
	return M{
		"key": g["objective_key"], "stage": g["stage"], "type": g["type"], "target": g["target"],
		"text": g["text"], "current": g["current"], "need": g["need"],
		"mapId": g["map_id"], "nodeId": g["node_id"], "nodeKind": g["node_kind"],
		"monsterId": g["monster_id"], "npcId": g["npc_id"], "itemId": g["item_id"], "petId": g["pet_id"],
	}
}

// expeditionScoutEligibility 由服务器判定可派出的灵兽和不可用原因，避免电脑和手机各自维护资格规则。
func (a *App) expeditionScoutEligibility(playerID string, tpl M) (usable []string, unavailable []M, block string) {
	usable, unavailable = []string{}, []M{}
	pets := a.rows("SELECT * FROM player_pets WHERE player_id=? ORDER BY created_at", playerID)
	slotsFull := len(a.jobs(playerID)) >= 3
	qualified, idleQualified := 0, 0
	for _, pet := range pets {
		id := str(pet["id"])
		reason := ""
		if !a.petCanScout(pet, tpl) {
			reason = "specialty"
		} else {
			qualified++
			if a.busy(id) {
				reason = "busy"
			} else {
				idleQualified++
				if slotsFull {
					reason = "slots-full"
				}
			}
		}
		if reason == "" {
			usable = append(usable, id)
			continue
		}
		unavailable = append(unavailable, M{"petId": id, "reason": reason})
	}
	block = "none"
	if qualified == 0 {
		block = "no-qualified"
	} else if slotsFull {
		block = "slots-full"
	} else if idleQualified == 0 {
		block = "busy"
	}
	return usable, unavailable, block
}

func (a *App) attachScoutEligibility(view M, playerID string, tpl M) {
	usable, unavailable, block := a.expeditionScoutEligibility(playerID, tpl)
	view["usablePetIds"] = usable
	view["unavailablePets"] = unavailable
	view["scoutBlock"] = block
}

func (a *App) expeditionView(playerID string, row M) M {
	tpl := a.expeditionTemplate(row)
	status := str(row["status"])
	choiceID := str(row["choice_id"])
	view := M{
		"id":              row["id"],
		"templateId":      row["template_id"],
		"templateVersion": row["template_version"],
		"rewardId":        row["reward_id"],
		"rewardVersion":   row["reward_version"],
		"name":            "",
		"desc":            "",
		"status":          status,
		"statusName":      expeditionStatusName[status],
		"stage":           row["stage"],
		"choiceId":        choiceID,
		"choiceName":      "",
		"revision":        row["revision"],
		"weatherId":       row["weather_id"],
		"period":          row["period"],
		"createdAt":       row["created_at"],
		"updatedAt":       row["updated_at"],
		"claimedAt":       row["claimed_at"],
	}
	if tpl != nil {
		view["name"], view["desc"] = tpl["name"], tpl["desc"]
		view["giverId"], view["turninId"] = tpl["giver"], tpl["turnin"]
		view["minLevel"], view["mapId"] = tpl["minLevel"], tpl["mapId"]
		view["kind"] = tpl["kind"]
		view["choiceName"] = expeditionChoiceName(tpl, choiceID)
		attachExpeditionScoutContract(view, tpl)
		if status == expPreparing {
			a.attachScoutEligibility(view, playerID, tpl)
		}
		if status == expClue {
			choices := []M{}
			for _, c := range objects(tpl["choices"]) {
				choices = append(choices, M{"id": c["id"], "name": c["name"], "encounterId": c["encounterId"]})
			}
			view["choices"] = choices
		}
		if reward := a.expeditionReward(row); reward != nil {
			view["reward"] = reward
		}
	}
	objectives := []M{}
	for _, g := range a.expeditionObjectives(str(row["id"])) {
		objectives = append(objectives, expeditionObjectiveView(g))
	}
	view["objectives"] = objectives
	if job := a.linkedDispatch(str(row["id"])); job != nil {
		ready := str(job["status"]) == "running" && now() >= num(job["ends_at"])
		view["dispatch"] = M{
			"id": job["id"], "petId": job["player_pet_id"], "status": job["status"],
			"startedAt": job["started_at"], "endsAt": job["ends_at"], "ready": ready,
		}
		view["scoutReady"] = status == expScouting && ready
	}
	return view
}

// listExpeditions 返回可接、进行中和已结束的远征，状态以服务器存档为准。
func (a *App) listExpeditions(playerID string) M {
	p := a.player(playerID)
	available, active, history := []M{}, []M{}, []M{}
	for _, tpl := range objects(a.data["expeditions"]) {
		if a.canAcceptExpedition(p, tpl) {
			offer := M{
				"templateId": tpl["id"], "name": tpl["name"], "desc": tpl["desc"], "kind": tpl["kind"],
				"minLevel": tpl["minLevel"], "giverId": tpl["giver"], "mapId": tpl["mapId"],
			}
			attachExpeditionScoutContract(offer, tpl)
			a.attachScoutEligibility(offer, playerID, tpl)
			available = append(available, offer)
		}
	}
	for _, row := range a.rows("SELECT * FROM expeditions WHERE player_id=? ORDER BY created_at DESC", playerID) {
		view := a.expeditionView(playerID, row)
		if expeditionActive(str(row["status"])) {
			active = append(active, view)
		} else {
			history = append(history, view)
		}
	}
	return M{"available": available, "active": active, "history": history}
}

func (a *App) expeditionDetail(playerID, expID string) M {
	return a.expeditionView(playerID, a.requireExpedition(playerID, expID))
}

// acceptExpedition 创建远征实例并进入准备中。同一模板同时只能有一条未结束记录。
func (a *App) acceptExpedition(playerID, templateID string) M {
	tpl := a.def("expeditions", templateID)
	check(tpl != nil, "没有这条远征")
	p := a.player(playerID)
	check(a.canAcceptExpedition(p, tpl), "现在还不能接")
	id := uid()
	t := now()
	reward := a.def("expeditionRewards", str(tpl["rewardId"]))
	check(reward != nil, "远征奖励坏了")
	a.run(`INSERT INTO expeditions(id,player_id,template_id,template_version,status,stage,choice_id,revision,weather_id,period,created_at,updated_at,claimed_at,template_snapshot,reward_id,reward_version,reward_snapshot)
	  VALUES(?,?,?,?,?,?, '',1,?,?,?,?,NULL,?,?,?,?)`,
		id, playerID, templateID, int(number(tpl["version"], 1)), expPreparing, expPreparing, str(a.weather["id"]), a.period, t, t,
		js(clone(tpl)), str(reward["id"]), int(number(reward["version"], 1)), js(clone(reward)))
	a.recordExpeditionEvent(id, playerID, "accept", M{"templateId": templateID, "templateVersion": number(tpl["version"], 1), "rewardId": reward["id"], "rewardVersion": number(reward["version"], 1)})
	a.toast(playerID, "接下了远征「"+str(tpl["name"])+"」")
	a.notify(playerID)
	return a.expeditionView(playerID, a.requireExpedition(playerID, id))
}

// dispatchExpedition 在准备中派出探索灵兽；侦察结束后再次提交则领取线索。
func (a *App) dispatchExpedition(playerID, expID, petID string, rev float64, collect bool) M {
	row := a.requireExpedition(playerID, expID)
	a.requireRevision(row, rev)
	tpl := a.expeditionTemplate(row)
	check(tpl != nil, "远征模板坏了")
	if collect || str(row["status"]) == expScouting {
		return a.collectExpeditionClue(playerID, row, tpl)
	}
	check(str(row["status"]) == expPreparing, "现在不能派遣")
	owned := a.one("SELECT * FROM player_pets WHERE id=? AND player_id=?", petID, playerID)
	check(owned != nil, "没有这只灵伴")
	check(!a.busy(petID), "它已经出门了")
	check(len(a.jobs(playerID)) < 3, "同时最多派遣 3 只")
	if !a.petCanScout(owned, tpl) {
		if len(arr(obj(tpl["scout"])["requiredSpecialties"])) > 0 {
			fail("需要符合委托专长的灵兽")
		}
		fail("需要探索型灵兽")
	}
	scout := obj(tpl["scout"])
	a.run("UPDATE player_pets SET active=0,deployed=0 WHERE id=?", petID)
	a.refresh(playerID)
	t := now()
	jobID := uid()
	a.run("INSERT INTO pet_dispatch(id,player_id,player_pet_id,node_id,duration_id,started_at,ends_at,status,result,created_at) VALUES(?,?,?,?,?,?,?,'running',NULL,?)",
		jobID, playerID, petID, "expedition:"+str(tpl["id"]), "scout", t, t+num(scout["durationMs"]), t)
	a.run("INSERT INTO expedition_dispatch_links(expedition_id,dispatch_id,player_pet_id,created_at) VALUES(?,?,?,?)",
		expID, jobID, petID, t)
	a.recordExpeditionEvent(expID, playerID, "dispatch", M{"petId": petID, "dispatchId": jobID})
	a.bumpExpedition(row, expScouting, expScouting, str(row["choice_id"]))
	a.emit(playerID, M{"type": "dispatch_start"})
	a.toast(playerID, str(a.def("pets", str(owned["template_id"]))["name"])+"出发侦察了")
	a.notify(playerID)
	return a.expeditionView(playerID, a.requireExpedition(playerID, expID))
}

// collectExpeditionClue 确认侦察结束，按配置发放线索，并把派遣标成已领取。
func (a *App) collectExpeditionClue(playerID string, row, tpl M) M {
	check(str(row["status"]) == expScouting, "现在不能领取线索")
	job := a.linkedDispatch(str(row["id"]))
	check(job != nil && str(job["status"]) == "running", "没有这次侦察")
	check(now() >= num(job["ends_at"]), "还没回来")
	scout := obj(tpl["scout"])
	clueID, clueCount := str(scout["clueItemId"]), number(scout["clueCount"], 1)
	result := M{"clueItemId": clueID, "count": clueCount, "expeditionId": row["id"]}
	check(a.run("UPDATE pet_dispatch SET status='claimed',result=? WHERE id=? AND status='running'", js(result), job["id"]) == 1, "已经领过了")
	check(a.recordExpeditionEvent(str(row["id"]), playerID, "scout_collect", result), "线索已经领过了")
	paid := a.scoutStageRewardPaid(playerID, str(row["template_id"]))
	if !paid {
		if clueID != "" && clueCount > 0 {
			a.addItem(playerID, clueID, clueCount, nil, "bag")
		}
		if pet := a.one("SELECT * FROM player_pets WHERE id=?", job["player_pet_id"]); pet != nil {
			a.petExp(str(pet["id"]), scoutStagePetExp)
		}
		a.recordScoutStageReward(playerID, str(row["template_id"]), str(row["id"]), clueID, clueCount, scoutStagePetExp)
	}
	a.bumpExpedition(row, expClue, expClue, str(row["choice_id"]))
	a.emit(playerID, M{"type": "dispatch_claim"})
	if paid {
		a.toast(playerID, "侦察回来了。这条远征的阶段奖励已经领过")
	} else {
		a.toast(playerID, "侦察回来了，拿到了航线线索")
	}
	a.notify(playerID)
	return a.expeditionView(playerID, a.requireExpedition(playerID, str(row["id"])))
}

// chooseExpedition 在线索后选择路径，探索完成后确认返回旅团。
func (a *App) chooseExpedition(playerID, expID, choiceID string, rev float64) M {
	row := a.requireExpedition(playerID, expID)
	a.requireRevision(row, rev)
	tpl := a.expeditionTemplate(row)
	check(tpl != nil, "远征模板坏了")
	status := str(row["status"])
	switch status {
	case expClue:
		choice := a.expeditionChoice(tpl, choiceID)
		check(choice != nil, "没有这个选择")
		check(a.recordExpeditionEvent(expID, playerID, "choose:"+choiceID, M{"choiceId": choiceID}), "已经选过路径了")
		a.insertExpeditionObjectives(expID, expAdventuring, objects(choice["objectives"]))
		a.bumpExpedition(row, expAdventuring, expAdventuring, choiceID)
		a.toast(playerID, "开始「"+str(choice["name"])+"」")
	case expAdventuring:
		fail("先完成当前探索目标")
	case expExplored:
		check(choiceID == "" || choiceID == "return", "现在只能返回旅团")
		check(a.recordExpeditionEvent(expID, playerID, "return", M{"choiceId": "return"}), "已经返回过了")
		a.bumpExpedition(row, expReady, expReady, str(row["choice_id"]))
		a.toast(playerID, "可以回旅团交付了")
	default:
		fail("现在不能做这个选择")
	}
	a.notify(playerID)
	return a.expeditionView(playerID, a.requireExpedition(playerID, expID))
}

// claimExpedition 在可交付时发放一次奖励。领取记录和状态在同一事务里更新。
func (a *App) claimExpedition(playerID, expID string, rev float64) M {
	row := a.requireExpedition(playerID, expID)
	a.requireRevision(row, rev)
	check(str(row["status"]) == expReady, "还不能交付")
	check(a.one("SELECT id FROM expedition_claims WHERE expedition_id=?", expID) == nil, "已经领过了")
	tpl := a.expeditionTemplate(row)
	check(tpl != nil, "远征模板坏了")
	reward := a.expeditionReward(row)
	check(reward != nil, "远征奖励坏了")
	paid := M{"exp": reward["exp"], "gold": reward["gold"], "items": reward["items"], "flag": reward["flag"]}
	next := num(row["revision"]) + 1
	check(a.run("UPDATE expeditions SET status=?,stage=?,revision=?,updated_at=?,claimed_at=? WHERE id=? AND player_id=? AND status=? AND revision=?",
		expClaimed, expClaimed, next, now(), now(), expID, playerID, expReady, row["revision"]) == 1, "已经领过了")
	a.run("INSERT INTO expedition_claims(id,expedition_id,player_id,reward_id,rewards,created_at) VALUES(?,?,?,?,?,?)",
		uid(), expID, playerID, reward["id"], js(paid), now())
	check(a.recordExpeditionEvent(expID, playerID, "claim", paid), "已经领过了")
	a.addExp(playerID, num(reward["exp"]))
	a.addGold(playerID, num(reward["gold"]))
	for _, i := range objects(reward["items"]) {
		a.addItem(playerID, str(i["itemId"]), num(i["count"]), nil, "bag")
	}
	if flag := str(reward["flag"]); flag != "" {
		a.setFlag(playerID, flag)
	}
	a.toast(playerID, fmt.Sprintf("完成了远征「%s」", str(tpl["name"])))
	a.notify(playerID)
	return a.expeditionView(playerID, a.requireExpedition(playerID, expID))
}

// abandonExpedition 放弃未领取的远征，并取消仍在进行的侦察派遣。
func (a *App) abandonExpedition(playerID, expID string, rev float64) M {
	row := a.requireExpedition(playerID, expID)
	a.requireRevision(row, rev)
	status := str(row["status"])
	check(status != expClaimed, "已经交付的远征不能放弃")
	check(status != expAbandoned, "已经放弃了")
	if job := a.linkedDispatch(expID); job != nil && str(job["status"]) == "running" {
		a.run("UPDATE pet_dispatch SET status='cancelled' WHERE id=? AND status='running'", job["id"])
	}
	a.recordExpeditionEvent(expID, playerID, "abandon", M{"from": status})
	a.bumpExpedition(row, expAbandoned, expAbandoned, str(row["choice_id"]))
	a.toast(playerID, "已放弃这次远征")
	a.notify(playerID)
	return a.expeditionView(playerID, a.requireExpedition(playerID, expID))
}
