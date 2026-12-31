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
// band 只给板分栏，不是新的地方。做成一件就亮，细事按件另记。
var sealCatalog = []M{
	{"id": "dew", "name": "露印", "need": "在翠叶森林采过露芽", "band": "门口"},
	{"id": "visit", "name": "登门印", "need": "把露芽留给过一位好友", "band": "门口"},
	{"id": "shore", "name": "岸边印", "need": "在星落镇或月光湖抛过竿", "band": "门口"},
	{"id": "path", "name": "路印", "need": "路谊往前走过一步", "band": "门口"},
	{"id": "wave", "name": "招呼印", "need": "跟旁边的人打过招呼", "band": "门口"},
	{"id": "idle", "name": "闲印", "need": "收下过一次「今日有闲」", "band": "门口"},
	{"id": "tea", "name": "茶印", "need": "在星落镇坐过一次茶席", "band": "镇上"},
	{"id": "lane", "name": "巷印", "need": "在星落镇抚过琴、对过弈、喂过雀，或在檐下躲过雨", "band": "镇上"},
	{"id": "yard", "name": "院印", "need": "在星落镇扫过阶、晾过巾、打过井水，或贴过墙笺", "band": "镇上"},
	{"id": "niche", "name": "龛印", "need": "在星落镇上过香、摇过铃、供过果，或问过安", "band": "镇上"},
	{"id": "bed", "name": "圃印", "need": "在星落镇培过土、插过枝、拂过叶，或问过圃", "band": "镇上"},
	{"id": "hall", "name": "塾印", "need": "在星落镇研过墨、铺过纸、拂过案，或问过句", "band": "镇上"},
	{"id": "stove", "name": "灶印", "need": "在星落镇添过柴、温过粥、拂过灶，或问过灶", "band": "镇上"},
	{"id": "crib", "name": "槽印", "need": "在星落镇添过料、换过料、拂过槽，或问过槽", "band": "镇上"},
	{"id": "mill", "name": "磨印", "need": "在星落镇推过磨、换过箩、拂过磨，或问过磨", "band": "镇上"},
	{"id": "loom", "name": "绣印", "need": "在星落镇穿过针、换过样、拂过架，或问过绣", "band": "镇上"},
	{"id": "kiln", "name": "窑印", "need": "在星落镇揉过坯、换过釉、拂过轮，或问过窑", "band": "镇上"},
	{"id": "brew", "name": "药印", "need": "在星落镇炼过药", "band": "镇上"},
	{"id": "pair", "name": "宠印", "need": "在星落镇合过宠", "band": "镇上"},
	{"id": "anvil", "name": "造印", "need": "在星落镇打造过一下", "band": "镇上"},
	{"id": "gilt", "name": "金印", "need": "在星落镇炼过金", "band": "镇上"},
	{"id": "school", "name": "师印", "need": "在星落镇拜过师、练过师门技能，或交过师门任务", "band": "镇上"},
	{"id": "kite", "name": "鸢印", "need": "在星落镇起过鸢、换过鸢、收过线，或问过鸢", "band": "镇上"},
	{"id": "star", "name": "星印", "need": "在星落镇望过星、换过图、拂过台，或问过星", "band": "镇上"},
	{"id": "wine", "name": "酒印", "need": "在星落镇温过酒、换过杯、拂过桌，或问过酒", "band": "镇上"},
	{"id": "fan", "name": "扇印", "need": "在星落镇开过扇、换过面、拂过扇，或问过扇", "band": "镇上"},
	{"id": "flora", "name": "花印", "need": "在星落镇插过花、换过花、拂过瓶，或问过花", "band": "镇上"},
	{"id": "parasol", "name": "伞印", "need": "在星落镇撑过伞、换过伞、拂过伞，或问过伞", "band": "镇上"},
	{"id": "pastry", "name": "糕印", "need": "在星落镇蒸过糕、换过糕、拂过屉，或问过糕", "band": "镇上"},
	{"id": "sugar", "name": "糖印", "need": "在星落镇画过糖、换过糖、拂过板，或问过糖", "band": "镇上"},
	{"id": "knot", "name": "结印", "need": "在星落镇编过结、换过结、拂过结，或问过结", "band": "镇上"},
	{"id": "lamp", "name": "灯印", "need": "在月光湖放过一盏河灯", "band": "路上"},
	{"id": "pin", "name": "书印", "need": "在世界地图上夹过一面书签", "band": "路上"},
	{"id": "look", "name": "橱印", "need": "在衣橱记下过一套样子", "band": "衣橱"},
	{"id": "friend", "name": "友印", "need": "和一位旅人成为过好友", "band": "好友"},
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

func meritMark(id, name string, done bool) M {
	return M{"id": id, "name": name, "done": done}
}

// keepMerit 在 folio 里记一笔已经发生的事。已经有的不再写。不加金币。
func (a *App) keepMerit(id, key string) {
	if key != "pinKept" && key != "lookKept" && key != "friendKept" {
		return
	}
	row := a.folioRow(id)
	if truth(row[key]) {
		return
	}
	row[key] = true
	a.writeFolio(id, row)
}

func (a *App) acceptedAny(id string) bool {
	return a.one("SELECT id FROM friends WHERE status='accepted' AND (from_id=? OR to_id=?)", id, id) != nil
}

// noteMerit 打开功绩时，把已经夹着、留着或结着的事记下。之后揭下、拿掉或散了也还在。
func (a *App) noteMerit(id string) {
	row := a.folioRow(id)
	changed := false
	if !truth(row["pinKept"]) && len(folioPins(row)) >= 1 {
		row["pinKept"] = true
		changed = true
	}
	if !truth(row["lookKept"]) && len(a.looksOf(id)) >= 1 {
		row["lookKept"] = true
		changed = true
	}
	if !truth(row["friendKept"]) && a.acceptedAny(id) {
		row["friendKept"] = true
		changed = true
	}
	if changed {
		a.writeFolio(id, row)
	}
}

// sealMarks 一枚印下面的细事。做成一件，印就亮；没做的仍留在板上。
func (a *App) sealMarks(id string, row, folio M, sid string) []M {
	switch sid {
	case "dew":
		return []M{meritMark("pinch", "采露", num(row["pinched"]) >= 1)}
	case "visit":
		return []M{meritMark("gift", "登门", num(row["gifted"]) >= 1)}
	case "shore":
		return []M{meritMark("cast", "抛竿", num(a.player(id)["cast_at"]) > 0)}
	case "path":
		return []M{meritMark("bond", "路谊", truth(row["path"]) || a.trailBond(id) >= 1)}
	case "wave":
		return []M{meritMark("wave", "招呼", truth(row["wave"]))}
	case "idle":
		return []M{meritMark("idle", "今日有闲", truth(row["idle"]))}
	case "tea":
		return []M{meritMark("tea", "茶席", num(folio["teaN"]) >= 1)}
	case "lane":
		return []M{
			meritMark("qin", "抚琴", num(folio["qinN"]) >= 1),
			meritMark("board", "对弈", num(folio["boardN"]) >= 1),
			meritMark("bird", "喂雀", num(folio["birdN"]) >= 1),
			meritMark("eave", "檐下躲雨", num(folio["eaveN"]) >= 1),
		}
	case "yard":
		return []M{
			meritMark("sweep", "扫阶", num(folio["sweepN"]) >= 1),
			meritMark("cloth", "晾巾", num(folio["clothN"]) >= 1),
			meritMark("well", "汲水", num(folio["wellN"]) >= 1),
			meritMark("slip", "贴笺", num(folio["slipN"]) >= 1),
		}
	case "niche":
		return []M{
			meritMark("scent", "上香", num(folio["scentN"]) >= 1),
			meritMark("bell", "摇铃", num(folio["bellN"]) >= 1),
			meritMark("offer", "供果", num(folio["offerN"]) >= 1),
			meritMark("greet", "问安", num(folio["greetN"]) >= 1),
		}
	case "bed":
		return []M{
			meritMark("soil", "培土", num(folio["soilN"]) >= 1),
			meritMark("twig", "插枝", num(folio["twigN"]) >= 1),
			meritMark("leaf", "拂叶", num(folio["leafN"]) >= 1),
			meritMark("plot", "问圃", num(folio["plotN"]) >= 1),
		}
	case "hall":
		return []M{
			meritMark("ink", "研墨", num(folio["inkN"]) >= 1),
			meritMark("sheet", "铺纸", num(folio["sheetN"]) >= 1),
			meritMark("desk", "拂案", num(folio["deskN"]) >= 1),
			meritMark("say", "问句", num(folio["sayN"]) >= 1),
		}
	case "stove":
		return []M{
			meritMark("wood", "添柴", num(folio["woodN"]) >= 1),
			meritMark("bowl", "温粥", num(folio["bowlN"]) >= 1),
			meritMark("soot", "拂灶", num(folio["sootN"]) >= 1),
			meritMark("kin", "问灶", num(folio["kinN"]) >= 1),
		}
	case "crib":
		return []M{
			meritMark("hay", "添料", num(folio["hayN"]) >= 1),
			meritMark("mash", "换料", num(folio["mashN"]) >= 1),
			meritMark("trough", "拂槽", num(folio["troughN"]) >= 1),
			meritMark("oat", "问槽", num(folio["oatN"]) >= 1),
		}
	case "mill":
		return []M{
			meritMark("grind", "推磨", num(folio["grindN"]) >= 1),
			meritMark("sieve", "换箩", num(folio["sieveN"]) >= 1),
			meritMark("quern", "拂磨", num(folio["quernN"]) >= 1),
			meritMark("ask", "问磨", num(folio["millN"]) >= 1),
		}
	case "loom":
		return []M{
			meritMark("needle", "穿针", num(folio["needleN"]) >= 1),
			meritMark("motif", "换样", num(folio["motifN"]) >= 1),
			meritMark("frame", "拂架", num(folio["frameN"]) >= 1),
			meritMark("ask", "问绣", num(folio["loomN"]) >= 1),
		}
	case "kiln":
		return []M{
			meritMark("blank", "揉坯", num(folio["blankN"]) >= 1),
			meritMark("glaze", "换釉", num(folio["glazeN"]) >= 1),
			meritMark("wheel", "拂轮", num(folio["wheelN"]) >= 1),
			meritMark("ask", "问窑", num(folio["kilnN"]) >= 1),
		}
	case "brew":
		return []M{meritMark("brew", "炼药", num(folio["brewN"]) >= 1)}
	case "pair":
		return []M{meritMark("pair", "合宠", num(folio["pairN"]) >= 1)}
	case "anvil":
		return []M{meritMark("anvil", "打造", num(folio["anvilN"]) >= 1)}
	case "gilt":
		return []M{meritMark("gilt", "炼金", num(folio["giltN"]) >= 1)}
	case "school":
		return []M{
			meritMark("seat", "拜师", num(folio["seatN"]) >= 1),
			meritMark("drill", "师门技能", num(folio["drillN"]) >= 1),
			meritMark("errand", "师门任务", num(folio["errandN"]) >= 1),
		}
	case "kite":
		return []M{
			meritMark("lift", "起鸢", num(folio["liftN"]) >= 1),
			meritMark("face", "换鸢", num(folio["faceN"]) >= 1),
			meritMark("reel", "收线", num(folio["reelN"]) >= 1),
			meritMark("ask", "问鸢", num(folio["kiteN"]) >= 1),
		}
	case "star":
		return []M{
			meritMark("gaze", "望星", num(folio["gazeN"]) >= 1),
			meritMark("chart", "换图", num(folio["chartN"]) >= 1),
			meritMark("wipe", "拂台", num(folio["wipeN"]) >= 1),
			meritMark("ask", "问星", num(folio["starN"]) >= 1),
		}
	case "wine":
		return []M{
			meritMark("warm", "温酒", num(folio["warmN"]) >= 1),
			meritMark("mug", "换杯", num(folio["mugN"]) >= 1),
			meritMark("slab", "拂桌", num(folio["slabN"]) >= 1),
			meritMark("ask", "问酒", num(folio["wineN"]) >= 1),
		}
	case "fan":
		return []M{
			meritMark("spread", "开扇", num(folio["spreadN"]) >= 1),
			meritMark("vane", "换面", num(folio["vaneN"]) >= 1),
			meritMark("swish", "拂扇", num(folio["swishN"]) >= 1),
			meritMark("ask", "问扇", num(folio["fanN"]) >= 1),
		}
	case "flora":
		return []M{
			meritMark("arrange", "插花", num(folio["arrangeN"]) >= 1),
			meritMark("bloom", "换花", num(folio["bloomN"]) >= 1),
			meritMark("vase", "拂瓶", num(folio["vaseN"]) >= 1),
			meritMark("ask", "问花", num(folio["floraN"]) >= 1),
		}
	case "parasol":
		return []M{
			meritMark("hoist", "撑伞", num(folio["hoistN"]) >= 1),
			meritMark("canopy", "换伞", num(folio["canopyN"]) >= 1),
			meritMark("whisk", "拂伞", num(folio["whiskN"]) >= 1),
			meritMark("ask", "问伞", num(folio["parasolN"]) >= 1),
		}
	case "pastry":
		return []M{
			meritMark("steam", "蒸糕", num(folio["steamN"]) >= 1),
			meritMark("cake", "换糕", num(folio["cakeN"]) >= 1),
			meritMark("tray", "拂屉", num(folio["trayN"]) >= 1),
			meritMark("ask", "问糕", num(folio["pastryN"]) >= 1),
		}
	case "sugar":
		return []M{
			meritMark("paint", "画糖", num(folio["paintN"]) >= 1),
			meritMark("candy", "换糖", num(folio["candyN"]) >= 1),
			meritMark("plank", "拂板", num(folio["plankN"]) >= 1),
			meritMark("ask", "问糖", num(folio["sugarN"]) >= 1),
		}
	case "knot":
		return []M{
			meritMark("braid", "编结", num(folio["braidN"]) >= 1),
			meritMark("cord", "换结", num(folio["cordN"]) >= 1),
			meritMark("fray", "拂结", num(folio["frayN"]) >= 1),
			meritMark("ask", "问结", num(folio["knotN"]) >= 1),
		}
	case "lamp":
		return []M{meritMark("lamp", "放河灯", num(folio["lampN"]) >= 1)}
	case "pin":
		return []M{meritMark("pin", "地图书签", truth(folio["pinKept"]) || len(folioPins(folio)) >= 1)}
	case "look":
		return []M{meritMark("look", "衣橱", truth(folio["lookKept"]) || len(a.looksOf(id)) >= 1)}
	case "friend":
		return []M{meritMark("friend", "好友", truth(folio["friendKept"]) || a.acceptedAny(id))}
	default:
		return []M{}
	}
}

func (a *App) sealList(id string, row M) []M {
	a.noteMerit(id)
	folio := a.folioRow(id)
	out := make([]M, 0, len(sealCatalog))
	for _, seal := range sealCatalog {
		sid := str(seal["id"])
		marks := a.sealMarks(id, row, folio, sid)
		got := 0.0
		for _, mark := range marks {
			if truth(mark["done"]) {
				got++
			}
		}
		out = append(out, M{
			"id": sid, "name": seal["name"], "need": seal["need"], "band": seal["band"],
			"open": got > 0, "marks": marks, "got": got, "span": float64(len(marks)),
		})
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
