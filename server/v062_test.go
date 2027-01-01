// V0.6.2：交易并发、断线重连、旧连接隔离和重复领取。使用独立临时存档，不改玩法数值。

package main

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/gorilla/websocket"
)

// postStatus 在并发协程里提交 POST，只返回状态码，避免从非测试协程调用 Fatal。
func postStatus(a *App, path, token string, body any) int {
	raw := []byte(js(body))
	r := httptest.NewRequest(http.MethodPost, path, bytes.NewReader(raw))
	if token != "" {
		r.Header.Set("Authorization", "Bearer "+token)
	}
	w := httptest.NewRecorder()
	a.handleHTTP(w, r)
	return w.Code
}

// racePOST 同时发出多条相同或成对的业务请求，收集状态码供主测试断言。
func racePOST(a *App, calls []struct {
	path, token string
	body        any
}) []int {
	out := make([]int, len(calls))
	var wg sync.WaitGroup
	for i, call := range calls {
		wg.Add(1)
		go func(i int, call struct {
			path, token string
			body        any
		}) {
			defer wg.Done()
			out[i] = postStatus(a, call.path, call.token, call.body)
		}(i, call)
	}
	wg.Wait()
	return out
}

func countOK(codes []int) (ok, bad int) {
	for _, code := range codes {
		if code == 200 {
			ok++
		} else if code == 400 {
			bad++
		}
	}
	return
}

func bagCount(a *App, id, tpl string) float64 {
	return num(a.one("SELECT COALESCE(SUM(count),0) AS n FROM player_items WHERE player_id=? AND template_id=? AND location='bag'", id, tpl)["n"])
}

func openTradePair(t *testing.T, a *App) (tokenA, idA, tokenB, idB string) {
	t.Helper()
	tokenA, idA = newGuest(t, a)
	tokenB, idB = newGuest(t, a)
	a.attach(idA, nil)
	a.attach(idB, nil)
	okRequest(t, a, "/api/trade/invite", tokenA, M{"name": a.player(idB)["name"]})
	return
}

func lockReadyTrade(t *testing.T, a *App, tokenA, idA, tokenB, idB string, gold float64) {
	t.Helper()
	bread := a.one("SELECT id FROM player_items WHERE player_id=? AND template_id='bread' AND location='bag'", idA)
	okRequest(t, a, "/api/trade/offer", tokenA, M{"itemId": bread["id"], "count": 1})
	okRequest(t, a, "/api/trade/offer", tokenB, M{"gold": gold})
	okRequest(t, a, "/api/trade/lock", tokenA, M{})
	okRequest(t, a, "/api/trade/lock", tokenB, M{})
}

func dialWorld(t *testing.T, srv *httptest.Server, token string) *websocket.Conn {
	t.Helper()
	conn, _, err := websocket.DefaultDialer.Dial(strings.Replace(srv.URL, "http", "ws", 1)+"/ws?token="+token, nil)
	if err != nil {
		t.Fatal(err)
	}
	_ = conn.SetReadDeadline(time.Now().Add(5 * time.Second))
	var world M
	if conn.ReadJSON(&world) != nil || str(world["type"]) != "world" {
		t.Fatalf("world: %v", world)
	}
	return conn
}

func waitLive(t *testing.T, a *App, id string, pred func(*Live) bool) M {
	t.Helper()
	deadline := time.Now().Add(3 * time.Second)
	for time.Now().Before(deadline) {
		var snap M
		a.withLock(func() {
			live := a.live[id]
			if live != nil && pred(live) {
				snap = M{"x": live.State["x"], "y": live.State["y"], "mapId": live.State["mapId"], "safe": live.State["safe"], "peer": live.Peer != nil}
			}
		})
		if snap != nil {
			return snap
		}
		time.Sleep(10 * time.Millisecond)
	}
	t.Fatal("live state timeout")
	return nil
}

func serveWorld(t *testing.T, a *App) *httptest.Server {
	t.Helper()
	mux := http.NewServeMux()
	mux.HandleFunc("/ws", a.handleSocket)
	mux.HandleFunc("/", a.handleHTTP)
	srv := httptest.NewServer(mux)
	t.Cleanup(srv.Close)
	return srv
}

// TestTradeConcurrentConfirmSettlesOnce 双方同时确认时，金币和物品只交换一次。
func TestTradeConcurrentConfirmSettlesOnce(t *testing.T) {
	a := testApp(t)
	tokenA, idA, tokenB, idB := openTradePair(t, a)
	lockReadyTrade(t, a, tokenA, idA, tokenB, idB, 15)
	goldA, goldB := num(a.player(idA)["gold"]), num(a.player(idB)["gold"])
	breadA, breadB := bagCount(a, idA, "bread"), bagCount(a, idB, "bread")
	codes := racePOST(a, []struct {
		path, token string
		body        any
	}{
		{"/api/trade/confirm", tokenA, M{}},
		{"/api/trade/confirm", tokenB, M{}},
	})
	ok, _ := countOK(codes)
	if ok != 2 {
		t.Fatalf("confirm statuses %v", codes)
	}
	if a.tradeBy[idA] != "" || a.tradeBy[idB] != "" {
		t.Fatal("trade still open after concurrent confirm")
	}
	if num(a.player(idA)["gold"]) != goldA+15 || num(a.player(idB)["gold"]) != goldB-15 {
		t.Fatalf("gold %v %v", a.player(idA)["gold"], a.player(idB)["gold"])
	}
	if bagCount(a, idA, "bread") != breadA-1 || bagCount(a, idB, "bread") != breadB+1 {
		t.Fatal("bread moved more than once")
	}
	again := racePOST(a, []struct {
		path, token string
		body        any
	}{
		{"/api/trade/confirm", tokenA, M{}},
		{"/api/trade/confirm", tokenB, M{}},
	})
	if num(a.player(idA)["gold"]) != goldA+15 || num(a.player(idB)["gold"]) != goldB-15 {
		t.Fatalf("replayed confirm changed gold: %v", again)
	}
	if bagCount(a, idA, "bread") != breadA-1 || bagCount(a, idB, "bread") != breadB+1 {
		t.Fatal("replayed confirm moved bread again")
	}
}

// TestTradeConcurrentConfirmAndCancel 确认与取消同时到达时，要么成交一次，要么完全不成交。
func TestTradeConcurrentConfirmAndCancel(t *testing.T) {
	a := testApp(t)
	tokenA, idA, tokenB, idB := openTradePair(t, a)
	lockReadyTrade(t, a, tokenA, idA, tokenB, idB, 12)
	okRequest(t, a, "/api/trade/confirm", tokenA, M{})
	goldA, goldB := num(a.player(idA)["gold"]), num(a.player(idB)["gold"])
	breadA, breadB := bagCount(a, idA, "bread"), bagCount(a, idB, "bread")
	codes := racePOST(a, []struct {
		path, token string
		body        any
	}{
		{"/api/trade/confirm", tokenB, M{}},
		{"/api/trade/cancel", tokenA, M{}},
	})
	if a.tradeBy[idA] != "" || a.tradeBy[idB] != "" {
		t.Fatalf("trade leftover after confirm/cancel race: %v", codes)
	}
	settled := num(a.player(idA)["gold"]) == goldA+12 && num(a.player(idB)["gold"]) == goldB-12 && bagCount(a, idA, "bread") == breadA-1 && bagCount(a, idB, "bread") == breadB+1
	cancelled := num(a.player(idA)["gold"]) == goldA && num(a.player(idB)["gold"]) == goldB && bagCount(a, idA, "bread") == breadA && bagCount(a, idB, "bread") == breadB
	if settled == cancelled {
		t.Fatalf("confirm/cancel race left mixed inventory gold=%v/%v bread=%v/%v codes=%v", a.player(idA)["gold"], a.player(idB)["gold"], bagCount(a, idA, "bread"), bagCount(a, idB, "bread"), codes)
	}
}

// TestTradeConcurrentInviteSameTarget 两人同时邀请同一目标时，只能打开一场交易。
func TestTradeConcurrentInviteSameTarget(t *testing.T) {
	a := testApp(t)
	tokenA, idA := newGuest(t, a)
	tokenB, idB := newGuest(t, a)
	_, idC := newGuest(t, a)
	a.attach(idA, nil)
	a.attach(idB, nil)
	a.attach(idC, nil)
	nameC := str(a.player(idC)["name"])
	codes := racePOST(a, []struct {
		path, token string
		body        any
	}{
		{"/api/trade/invite", tokenA, M{"name": nameC}},
		{"/api/trade/invite", tokenB, M{"name": nameC}},
	})
	ok, bad := countOK(codes)
	if ok != 1 || bad != 1 {
		t.Fatalf("invite statuses %v", codes)
	}
	open := 0
	if a.tradeBy[idA] != "" {
		open++
	}
	if a.tradeBy[idB] != "" {
		open++
	}
	if a.tradeBy[idC] == "" || open != 1 {
		t.Fatalf("expected one open trade, a=%s b=%s c=%s", a.tradeBy[idA], a.tradeBy[idB], a.tradeBy[idC])
	}
}

// TestDisconnectReconnectKeepsWorld 断线后六十秒内重连，角色仍留在原分线，坐标从存档恢复。
func TestDisconnectReconnectKeepsWorld(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	srv := serveWorld(t, a)
	conn := dialWorld(t, srv, token)
	a.withLock(func() {
		a.live[id].State["x"] = 640.
		a.live[id].State["y"] = 420.
		a.save(a.live[id])
	})
	_ = conn.Close()
	waitLive(t, a, id, func(l *Live) bool { return l.Peer == nil && truth(l.State["safe"]) })
	if num(a.player(id)["x"]) != 640 || num(a.player(id)["y"]) != 420 {
		t.Fatalf("disconnect did not persist position %v %v", a.player(id)["x"], a.player(id)["y"])
	}
	again := dialWorld(t, srv, token)
	defer again.Close()
	live := waitLive(t, a, id, func(l *Live) bool { return l.Peer != nil && !truth(l.State["safe"]) })
	if num(live["x"]) != 640 || num(live["y"]) != 420 {
		t.Fatalf("reconnect lost position %v %v", live["x"], live["y"])
	}
	if str(live["mapId"]) != "town_starfall" {
		t.Fatalf("reconnect map %v", live["mapId"])
	}
}

// TestDisconnectCancelsTrade 交易中一方掉线会取消交易，双方背包和金币保持原样。
func TestDisconnectCancelsTrade(t *testing.T) {
	a := testApp(t)
	tokenA, idA := newGuest(t, a)
	tokenB, idB := newGuest(t, a)
	srv := serveWorld(t, a)
	connA := dialWorld(t, srv, tokenA)
	connB := dialWorld(t, srv, tokenB)
	defer connB.Close()
	okRequest(t, a, "/api/trade/invite", tokenA, M{"name": a.player(idB)["name"]})
	bread := a.one("SELECT id FROM player_items WHERE player_id=? AND template_id='bread' AND location='bag'", idA)
	okRequest(t, a, "/api/trade/offer", tokenA, M{"itemId": bread["id"], "count": 1})
	okRequest(t, a, "/api/trade/offer", tokenB, M{"gold": 9})
	goldA, goldB := num(a.player(idA)["gold"]), num(a.player(idB)["gold"])
	breadA, breadB := bagCount(a, idA, "bread"), bagCount(a, idB, "bread")
	_ = connA.Close()
	waitLive(t, a, idA, func(l *Live) bool { return l.Peer == nil })
	open := false
	a.withLock(func() { open = a.tradeBy[idA] != "" || a.tradeBy[idB] != "" })
	if open {
		t.Fatal("disconnect left the trade open")
	}
	if num(a.player(idA)["gold"]) != goldA || num(a.player(idB)["gold"]) != goldB {
		t.Fatal("disconnect trade changed gold")
	}
	if bagCount(a, idA, "bread") != breadA || bagCount(a, idB, "bread") != breadB {
		t.Fatal("disconnect trade moved bread")
	}
}

// TestReconnectAfterGraceReloadsSave 超过断线保留时间后，重连从数据库恢复角色，不沿用已卸载的临时状态。
func TestReconnectAfterGraceReloadsSave(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	srv := serveWorld(t, a)
	conn := dialWorld(t, srv, token)
	a.withLock(func() {
		a.live[id].State["x"] = 512.
		a.save(a.live[id])
	})
	_ = conn.Close()
	waitLive(t, a, id, func(l *Live) bool { return l.Peer == nil })
	stillLive := false
	a.withLock(func() {
		a.live[id].State["disconnectAt"] = now() - 60001
		a.tick()
		stillLive = a.live[id] != nil
	})
	if stillLive {
		t.Fatal("expired disconnect still live")
	}
	again := dialWorld(t, srv, token)
	defer again.Close()
	live := waitLive(t, a, id, func(l *Live) bool { return l.Peer != nil })
	if num(live["x"]) != 512 {
		t.Fatalf("reload x=%v", live["x"])
	}
}

// TestReplacedSocketCannotMovePlayer 新连接接管后，旧连接的移动指令不能改角色状态。
func TestReplacedSocketCannotMovePlayer(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	srv := serveWorld(t, a)
	first := dialWorld(t, srv, token)
	defer first.Close()
	second := dialWorld(t, srv, token)
	defer second.Close()
	_ = first.SetReadDeadline(time.Now().Add(5 * time.Second))
	var replaced M
	if first.ReadJSON(&replaced) != nil || str(replaced["type"]) != "replaced" {
		t.Fatalf("replaced: %v", replaced)
	}
	beforeX, beforeY := 0., 0.
	a.withLock(func() {
		beforeX, beforeY = num(a.live[id].State["x"]), num(a.live[id].State["y"])
		a.live[id].State["inputX"] = 0
		a.live[id].State["destX"] = nil
	})
	_ = first.WriteJSON(M{"type": "input", "x": 1, "y": 0, "destX": 1000, "destY": 1000})
	time.Sleep(50 * time.Millisecond)
	var stale M
	var peerGone bool
	a.withLock(func() {
		l := a.live[id]
		peerGone = l == nil || l.Peer == nil
		if l != nil {
			stale = M{"inputX": l.State["inputX"], "destX": l.State["destX"], "x": l.State["x"], "y": l.State["y"]}
		}
	})
	if peerGone {
		t.Fatal("replacement lost the live session")
	}
	if num(stale["inputX"]) != 0 || stale["destX"] != nil {
		t.Fatalf("stale socket moved the player: %v", stale)
	}
	if num(stale["x"]) != beforeX || num(stale["y"]) != beforeY {
		t.Fatal("stale socket changed coordinates")
	}
	if err := second.WriteJSON(M{"type": "input", "x": 1, "y": 0}); err != nil {
		t.Fatal(err)
	}
	deadline := time.Now().Add(2 * time.Second)
	for time.Now().Before(deadline) {
		moved := false
		a.withLock(func() { moved = num(a.live[id].State["inputX"]) == 1 })
		if moved {
			return
		}
		time.Sleep(10 * time.Millisecond)
	}
	t.Fatal("current socket input ignored")
}

// TestOldSocketCloseDoesNotDetachReplacement 旧连接关闭时，不能把已经接管的新连接一起卸掉。
func TestOldSocketCloseDoesNotDetachReplacement(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	srv := serveWorld(t, a)
	first := dialWorld(t, srv, token)
	second := dialWorld(t, srv, token)
	defer second.Close()
	_ = first.Close()
	time.Sleep(80 * time.Millisecond)
	live := waitLive(t, a, id, func(l *Live) bool { return l.Peer != nil })
	if truth(live["safe"]) {
		t.Fatal("old socket close marked the replacement safe")
	}
	if err := second.WriteJSON(M{"type": "mode", "mode": "assistant"}); err != nil {
		t.Fatal(err)
	}
	waitLive(t, a, id, func(l *Live) bool { return truth(l.State["safe"]) })
}

// TestConcurrentMailClaimPaysOnce 同一封邮件被同时领取时，金币只加一次。
func TestConcurrentMailClaimPaysOnce(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.mail(id, "并发领取", "只发一次", M{"gold": 11, "items": []M{{"templateId": "herb_green", "count": 2}}})
	mail := str(a.one("SELECT id FROM mail WHERE player_id=? AND title='并发领取'", id)["id"])
	gold := num(a.player(id)["gold"])
	herb := bagCount(a, id, "herb_green")
	codes := racePOST(a, []struct {
		path, token string
		body        any
	}{
		{"/api/mail/claim", token, M{"id": mail}},
		{"/api/mail/claim", token, M{"id": mail}},
		{"/api/mail/claim", token, M{"id": mail}},
	})
	ok, bad := countOK(codes)
	if ok != 1 || bad != 2 {
		t.Fatalf("mail claim statuses %v", codes)
	}
	if num(a.player(id)["gold"]) != gold+11 || bagCount(a, id, "herb_green") != herb+2 {
		t.Fatal("mail claimed more than once")
	}
	if _, code := request(t, a, "/api/mail/claim", token, M{"id": mail}); code != 400 {
		t.Fatal("mail replay")
	}
}

// TestConcurrentDispatchClaimPaysOnce 同一派遣被同时领取时，材料和线索只发一次。
func TestConcurrentDispatchClaimPaysOnce(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.givePet(id, "forest_cat", false)
	pet := str(a.one("SELECT id FROM player_pets WHERE player_id=?", id)["id"])
	okRequest(t, a, "/api/dispatches", token, M{"petId": pet, "nodeId": "node_green_herb", "durationId": "scout"})
	job := str(a.jobs(id)[0]["id"])
	okRequest(t, a, "/api/dispatches/finish", token, M{"id": job})
	herb := bagCount(a, id, "herb_green")
	codes := racePOST(a, []struct {
		path, token string
		body        any
	}{
		{"/api/dispatches/claim", token, M{"id": job}},
		{"/api/dispatches/claim", token, M{"id": job}},
	})
	ok, bad := countOK(codes)
	if ok != 1 || bad != 1 {
		t.Fatalf("dispatch claim statuses %v", codes)
	}
	if str(a.one("SELECT status FROM pet_dispatch WHERE id=?", job)["status"]) != "claimed" {
		t.Fatal("dispatch not claimed")
	}
	gotHerb, gotFrag := bagCount(a, id, "herb_green"), bagCount(a, id, "map_fragment")
	if gotHerb <= herb {
		t.Fatal("dispatch reward missing")
	}
	if _, code := request(t, a, "/api/dispatches/claim", token, M{"id": job}); code != 400 {
		t.Fatal("dispatch replay")
	}
	if bagCount(a, id, "herb_green") != gotHerb || bagCount(a, id, "map_fragment") != gotFrag {
		t.Fatal("dispatch claimed more than once")
	}
}

// TestConcurrentQuestTurnInPaysOnce 同一任务被同时交付时，经验和金币只结算一次。
func TestConcurrentQuestTurnInPaysOnce(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	a.live[id].State["x"], a.live[id].State["y"] = 480., 340.
	a.dialog(id, "npc_elder")
	gold, exp := num(a.player(id)["gold"]), num(a.player(id)["exp"])
	codes := racePOST(a, []struct {
		path, token string
		body        any
	}{
		{"/api/dialog", token, M{"npcId": "npc_elder", "action": "turnin:q_main_01"}},
		{"/api/dialog", token, M{"npcId": "npc_elder", "action": "turnin:q_main_01"}},
	})
	ok, bad := countOK(codes)
	if ok != 1 || bad != 1 {
		t.Fatalf("turnin statuses %v", codes)
	}
	if num(a.player(id)["gold"]) != gold+30 || num(a.player(id)["exp"]) != exp+40 {
		t.Fatalf("quest reward gold=%v exp=%v", a.player(id)["gold"], a.player(id)["exp"])
	}
	if str(a.questState(id, "q_main_01")["status"]) != "turned_in" {
		t.Fatal("quest not turned in")
	}
}

// TestConcurrentDayClaimKeepsOnce 今日称谓被同时收下时，只记一次完成。
func TestConcurrentDayClaimKeepsOnce(t *testing.T) {
	a := testApp(t)
	token, id := newGuest(t, a)
	a.attach(id, nil)
	a.run("UPDATE players SET daybook=? WHERE id=?", js(M{"day": guildDay(now()), "speak": true, "stride": true, "hand": true, "kept": false}), id)
	gold := num(a.player(id)["gold"])
	codes := racePOST(a, []struct {
		path, token string
		body        any
	}{
		{"/api/day/claim", token, M{}},
		{"/api/day/claim", token, M{}},
	})
	ok, bad := countOK(codes)
	if ok != 1 || bad != 1 {
		t.Fatalf("day claim statuses %v", codes)
	}
	day := obj(a.profile(id)["day"])
	if !truth(day["kept"]) {
		t.Fatal("day claim missing")
	}
	if num(a.player(id)["gold"]) != gold {
		t.Fatal("day claim changed gold")
	}
}
