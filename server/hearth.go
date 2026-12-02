// 采露、登门和功绩。都是林边和门口的轻量事。
// 不开金币、经验、伤害、掉落、税、门和步速。采集熟练也不涨。

package main

import "strings"

// pinchWait 采一次露之后要歇这么久。不跟地图上的药点共用冷却。
const pinchWait = 75000.0

// pinchMap 只有翠叶森林能采。星落镇和月光湖仍是抛竿的地方。
const pinchMap = "wild_greenleaf"

// pinchItem 露芽。绑定，卖价是 0，不进配方。
const pinchItem = "dew_sprig"

// visitInCap 同一人一天最多收下这么多枝，免得门口被堆满。
const visitInCap = 3.0

// visitLines 登门只能选现成的一句。自己写的话仍走驿站短信，短信不带东西。
var visitLines = []M{
	{"id": "gate", "text": "路过你门口，留了一枝露芽。"},
	{"id": "grove", "text": "林边的露还新鲜，分你一枝。"},
	{"id": "porch", "text": "来看过你，东西放在驿站了。"},
}

// sealCatalog 功绩印。只在板上亮，不进称谓，也不进属性。
var sealCatalog = []M{
	{"id": "dew", "name": "露印", "need": "在翠叶森林采过露芽"},
	{"id": "visit", "name": "登门印", "need": "把露芽留给过一位好友"},
	{"id": "shore", "name": "岸边印", "need": "在星落镇或月光湖抛过竿"},
	{"id": "path", "name": "路印", "need": "路谊往前走过一步"},
	{"id": "wave", "name": "招呼印", "need": "跟旁边的人打过招呼"},
	{"id": "idle", "name": "闲印", "need": "收下过一次「今日有闲」"},
	{"id": "tea", "name": "茶印", "need": "在星落镇坐过一次茶席"},
	{"id": "lane", "name": "巷印", "need": "在星落镇抚过琴、对过弈、喂过雀，或在檐下躲过雨"},
	{"id": "yard", "name": "院印", "need": "在星落镇扫过阶、晾过巾、打过井水，或贴过墙笺"},
	{"id": "niche", "name": "龛印", "need": "在星落镇上过香、摇过铃、供过果，或问过安"},
	{"id": "bed", "name": "圃印", "need": "在星落镇培过土、插过枝、拂过叶，或问过圃"},
	{"id": "hall", "name": "塾印", "need": "在星落镇研过墨、铺过纸、拂过案，或问过句"},
	{"id": "stove", "name": "灶印", "need": "在星落镇添过柴、温过粥、拂过灶，或问过灶"},
	{"id": "crib", "name": "槽印", "need": "在星落镇添过料、换过料、拂过槽，或问过槽"},
	{"id": "mill", "name": "磨印", "need": "在星落镇推过磨、换过箩、拂过磨，或问过磨"},
}

func visitLine(id string) M {
	for _, row := range visitLines {
		if str(row["id"]) == id {
			return row
		}
	}
	return nil
}

func (a *App) hearthRow(id string) M {
	return obj(parse(str(a.player(id)["hearth"])))
}

func (a *App) writeHearth(id string, row M) {
	a.run("UPDATE players SET hearth=?,updated_at=? WHERE id=?", js(row), now(), id)
}

// markHearth 记下一次已经发生的事。已经有的不再写。不加金币。
func (a *App) markHearth(id, key string) bool {
	if key != "path" && key != "wave" && key != "idle" {
		return false
	}
	row := a.hearthRow(id)
	if truth(row[key]) {
		return false
	}
	row[key] = true
	a.writeHearth(id, row)
	return true
}

func pinchItemName(a *App) string {
	if name := str(a.def("items", pinchItem)["name"]); name != "" {
		return name
	}
	return "露芽"
}

// pinchDew 在翠叶森林采一枝露芽。背包满了就寄到邮箱。不涨采集熟练，也不算手头。
func (a *App) pinchDew(id string) {
	l := a.mustLive(id)
	check(!truth(l.State["safe"]), "切回冒险才能采露")
	check(str(l.State["boutId"]) == "", "战斗里不能采露")
	check(str(l.State["mapId"]) == pinchMap, "得在翠叶森林的林边")
	row := a.hearthRow(id)
	t := now()
	until := num(row["pinchAt"])
	if _, ok := l.State["pinchUntil"]; ok {
		until = num(l.State["pinchUntil"])
	}
	check(t >= until, "手上的露还没干")
	stacked := a.one("SELECT id FROM player_items WHERE player_id=? AND template_id=? AND location='bag' AND extra IS NULL", id, pinchItem) != nil
	mailed := !stacked && a.slots(id, "bag") >= a.constant("bagCap")
	a.addItem(id, pinchItem, 1, nil, "bag")
	next := t + pinchWait
	row["pinchAt"] = next
	row["pinched"] = num(row["pinched"]) + 1
	a.writeHearth(id, row)
	l.State["pinchUntil"] = next
	name := pinchItemName(a)
	if mailed {
		a.toast(id, "背包满了，"+name+"寄到邮箱了。采集熟练没涨")
	} else {
		a.toast(id, "采到"+name+" ×1。采集熟练没涨")
	}
	a.notify(id)
}

// giveVisit 把背包里的一枝露芽留给好友。一天送出一枝，对方一天最多收三枝。
func (a *App) giveVisit(id, name, lineID string) {
	line := visitLine(lineID)
	check(line != nil, "没有这句问候")
	p := a.one("SELECT id,name FROM players WHERE name=?", strings.TrimSpace(name))
	check(p != nil, "找不到这个旅人")
	other := str(p["id"])
	check(other != id, "不能给自己留")
	check(a.acceptedFriend(id, other), "先成为好友才能登门")
	day := guildDay(now())
	row := a.hearthRow(id)
	check(num(row["giftDay"]) != day, "今天已经留过一枝")
	them := a.hearthRow(other)
	got := num(them["got"])
	if num(them["gotDay"]) != day {
		got = 0
	}
	check(got < visitInCap, "对方今天的门口已经堆了三枝")
	a.consumeTemplate(id, pinchItem, 1)
	sender := str(a.player(id)["name"])
	body := str(line["text"])
	a.run("INSERT INTO mail(id,player_id,title,body,attachments,is_read,claimed,created_at,sender) VALUES(?,?,?,?,?,0,0,?,?)", uid(), other, "登门留礼", body, js(M{"items": []M{{"templateId": pinchItem, "count": 1}}}), now(), sender)
	row["giftDay"] = day
	row["gifted"] = num(row["gifted"]) + 1
	a.writeHearth(id, row)
	them["gotDay"] = day
	them["got"] = got + 1
	a.writeHearth(other, them)
	a.toast(other, sender+" 在门口留了一枝"+pinchItemName(a))
	a.toast(id, "留给了"+str(p["name"])+"。今天就这一枝")
	a.notify(other)
	a.notify(id)
}

func (a *App) sealOpen(id string, row M, sid string) bool {
	switch sid {
	case "dew":
		return num(row["pinched"]) >= 1
	case "visit":
		return num(row["gifted"]) >= 1
	case "shore":
		return num(a.player(id)["cast_at"]) > 0
	case "path":
		return truth(row["path"]) || a.trailBond(id) >= 1
	case "wave":
		return truth(row["wave"])
	case "idle":
		return truth(row["idle"])
	case "tea":
		return num(a.folioRow(id)["teaN"]) >= 1
	case "lane":
		folio := a.folioRow(id)
		return num(folio["qinN"]) >= 1 || num(folio["boardN"]) >= 1 || num(folio["birdN"]) >= 1 || num(folio["eaveN"]) >= 1
	case "yard":
		folio := a.folioRow(id)
		return num(folio["sweepN"]) >= 1 || num(folio["clothN"]) >= 1 || num(folio["wellN"]) >= 1 || num(folio["slipN"]) >= 1
	case "niche":
		folio := a.folioRow(id)
		return num(folio["scentN"]) >= 1 || num(folio["bellN"]) >= 1 || num(folio["offerN"]) >= 1 || num(folio["greetN"]) >= 1
	case "bed":
		folio := a.folioRow(id)
		return num(folio["soilN"]) >= 1 || num(folio["twigN"]) >= 1 || num(folio["leafN"]) >= 1 || num(folio["plotN"]) >= 1
	case "hall":
		folio := a.folioRow(id)
		return num(folio["inkN"]) >= 1 || num(folio["sheetN"]) >= 1 || num(folio["deskN"]) >= 1 || num(folio["sayN"]) >= 1
	case "stove":
		folio := a.folioRow(id)
		return num(folio["woodN"]) >= 1 || num(folio["bowlN"]) >= 1 || num(folio["sootN"]) >= 1 || num(folio["kinN"]) >= 1
	case "crib":
		folio := a.folioRow(id)
		return num(folio["hayN"]) >= 1 || num(folio["mashN"]) >= 1 || num(folio["troughN"]) >= 1 || num(folio["oatN"]) >= 1
	case "mill":
		folio := a.folioRow(id)
		return num(folio["grindN"]) >= 1 || num(folio["sieveN"]) >= 1 || num(folio["quernN"]) >= 1 || num(folio["millN"]) >= 1
	default:
		return false
	}
}

func (a *App) sealList(id string, row M) []M {
	out := make([]M, 0, len(sealCatalog))
	for _, seal := range sealCatalog {
		sid := str(seal["id"])
		out = append(out, M{"id": sid, "name": seal["name"], "need": seal["need"], "open": a.sealOpen(id, row, sid)})
	}
	return out
}

// fillHearth 把采露、登门和功绩放进档案。已经结着路谊的人，打开时记上一笔，散了也还在。
func (a *App) fillHearth(s M, id string) {
	row := a.hearthRow(id)
	if !truth(row["path"]) && a.trailBond(id) >= 1 {
		row["path"] = true
		a.writeHearth(id, row)
	}
	until := num(row["pinchAt"])
	if l := a.live[id]; l != nil {
		if _, ok := l.State["pinchUntil"]; ok {
			until = num(l.State["pinchUntil"])
		}
	}
	day := guildDay(now())
	s["pinchUntil"] = until
	s["pinchWait"] = pinchWait
	s["pinchReady"] = now() >= until
	s["sprig"] = a.countItem(id, pinchItem)
	s["visit"] = M{
		"today": num(row["giftDay"]) == day, "sent": num(row["gifted"]),
		"cap": visitInCap, "lines": visitLines, "itemName": pinchItemName(a),
	}
	s["seals"] = a.sealList(id, row)
}
