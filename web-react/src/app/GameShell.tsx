/** 登录后的冒险壳：地图、名册、对话、战斗和助手切换。功能面板留给后续阶段。 */

import { useEffect, useState } from 'react'
import { AssistantView } from '../features/assistant/AssistantView'
import { BattleBoard } from '../features/battle/BattleBoard'
import { DialogView } from '../features/scene/DialogView'
import { Roster } from '../features/scene/Roster'
import { SceneBoard } from '../features/scene/SceneBoard'
import { Toasts } from '../components/Toasts'
import { gameClient } from '../core/GameClient'
import { describeQuest } from '../game/guide'
import { closestSpot, focusReach, nodeFocus, npcFocus, npcMark, portalFocus } from '../game/npc'
import { seasonVeil } from '../game/veil'
import { useProfile, useSession, useUi, useWorld } from '../stores/hooks'
import { uiStore } from '../stores/uiStore'

function goldText(value: number) {
  return Math.floor(Number(value) || 0).toLocaleString('zh-CN')
}

function whole(value: unknown) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.round(n) : 0
}

export function GameShell() {
  const mode = useSession((state) => state.mode)
  const connected = useSession((state) => state.connected)
  const displaced = useSession((state) => state.displaced)
  const profile = useProfile((state) => state.profile)
  const config = useProfile((state) => state.config)
  const news = useProfile((state) => state.news)
  const snap = useWorld((state) => state.snap)
  const intent = useWorld((state) => state.intent)
  const view = useWorld((state) => state.view)
  const dialog = useUi((state) => state.dialog)
  const [help, setHelp] = useState(false)

  const mapId = snap?.mapId || profile?.mapId || ''
  const map = config?.maps?.find((item) => item.id === mapId)
  const self = snap?.self
  const hpPct = self ? Math.max(0, (self.hp / self.maxHp) * 100) : 0
  const mpPct = self ? Math.max(0, (self.mp / self.maxMp) * 100) : 0
  const expPct = profile?.expMax ? Math.max(0, (Number(profile.exp) / Number(profile.expMax)) * 100) : 0
  const period = String(profile?.period || 'day')
  const sky = String(profile?.weather?.id || 'clear')
  const veilName = seasonVeil(profile?.veils ?? config?.veils, mapId, period)?.name || ''
  const questLine = describeQuest((profile?.quests ?? []) as Parameters<typeof describeQuest>[0])
  const notice = news?.length ? news.map((item) => item.text).join('　　') : '浮岛旅团：点地图上的地名走路，点右边的「对话」或「战斗」。红字是通往别的地图的路。'

  const npcs = (config?.npcs ?? []).filter((npc) => npc.mapId === mapId)
  const nodes = map?.nodes ?? []
  const portals = map?.portals ?? []
  const who = self ?? { x: profile?.x ?? 0, y: profile?.y ?? 0 }
  const near = closestSpot(
    [
      ...npcs.map((npc) => ({
        focus: npcFocus(npc.id),
        x: npc.x,
        y: npc.y,
        notice: focusReach(npcFocus(npc.id)) + 48,
        prompt: nearPrompt(npc, profile),
      })),
      ...nodes.map((node) => ({
        focus: nodeFocus(node.id),
        x: node.x,
        y: node.y,
        notice: focusReach(nodeFocus(node.id)) + 48,
        prompt: `采集${node.name}`,
      })),
      ...portals.map((portal) => ({
        focus: portalFocus(portal.x, portal.y),
        x: portal.x,
        y: portal.y,
        notice: focusReach(portalFocus(portal.x, portal.y)) + 48,
        prompt: `前往${portal.label}`,
      })),
    ],
    who.x,
    who.y,
  )

  const moving = intent?.kind === 'fight' ? '正在靠近目标'
    : intent?.kind === 'capture' ? '正在靠近，准备契约'
    : intent?.kind === 'snare' ? '正在靠近，准备野捕'
    : intent?.kind === 'move' && intent.act === 'interact' ? '正在走过去'
    : intent?.kind === 'move' ? '赶路中'
    : ''

  useEffect(() => {
    function onKey(ev: KeyboardEvent) {
      const tag = (ev.target as HTMLElement | null)?.tagName?.toLowerCase() ?? ''
      if (tag === 'input' || tag === 'textarea' || tag === 'select') {
        if (ev.key === 'Escape') (ev.target as HTMLElement).blur()
        return
      }
      if (ev.key === 'Escape') {
        uiStore.setState({ dialog: null, panel: '' })
        setHelp(false)
        return
      }
      if (uiStore.getState().dialog) return
      if (ev.key.toLowerCase() === 'e') {
        ev.preventDefault()
        if (!near) {
          gameClient.toast('附近没有可以互动的东西')
          return
        }
        gameClient.go(near.x, near.y, 'interact', near.focus)
        return
      }
      if (ev.key.toLowerCase() === 'g') {
        ev.preventDefault()
        gameClient.guard()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [near])

  function goHome() {
    const doors = map?.portals ?? []
    const door = doors.find((portal) => portal.to === 'town_starfall') ?? doors[0]
    if (door) gameClient.go(door.x, door.y, 'interact', portalFocus(door.x, door.y))
  }

  return (
    <>
      <AssistantView />
      <div className={['desk', 'atmo-' + period, sky === 'clear' ? '' : 'sky-' + sky, mode === 'assistant' ? 'tucked' : ''].filter(Boolean).join(' ')} inert={mode === 'assistant' ? true : undefined}>
        <header className="mast">
          <img className="mark" src="/art/fi-ui-emblem.jpg?v=q2" alt="" />
          <b className="brand">浮岛旅团</b>
          <button className="btn slim" type="button" onClick={() => setHelp(!help)}>帮助</button>
          <div className="ticker"><span>{notice}</span></div>
          <div className="mast-user">
            <span className="name-link">{profile?.name}</span>
            <span>Lv.{profile?.level}</span>
            <span>{goldText(Number(profile?.gold) || 0)} 金币</span>
            <button className="btn slim" type="button" onClick={() => void gameClient.setMode('assistant')}>助手</button>
            <button className="btn slim" type="button" onClick={() => gameClient.logout()}>离开</button>
          </div>
        </header>

        <div className="mapbar">
          <div className="place">
            <button className="map-name" type="button" title={self?.targetId ? '回到战斗画面' : map?.desc} onClick={() => { if (self?.targetId) gameClient.setView('battle') }}>
              {map?.name ?? '…'}
              {snap?.line ? <small>{snap.line} 线</small> : null}
            </button>
            {map && map.kind !== 'town' ? <button className="linkish home" type="button" onClick={goHome}>回城</button> : null}
            {self?.targetId && view === 'scene' ? <button className="linkish" type="button" onClick={() => gameClient.setView('battle')}>返回战斗</button> : null}
          </div>
          <div className="map-acts">
            {questLine ? <button className="quest-chip" type="button" title="点这里去交任务，或走到下一步" onClick={() => gameClient.pursue()}>{questLine}</button> : null}
            {near && !dialog ? <button className="near-act" type="button" title="按 E" onClick={() => gameClient.go(near.x, near.y, 'interact', near.focus)}>{near.prompt}</button> : null}
            {moving ? <span className="moving">{moving}</span> : null}
          </div>
          <div className="vitals" title={'生命 ' + whole(self?.hp) + '/' + whole(self?.maxHp) + '  法力 ' + whole(self?.mp) + '/' + whole(self?.maxMp) + '  经验 ' + whole(profile?.exp) + '/' + whole(profile?.expMax)}>
            <span className="meter hp"><em>血</em><i><b style={{ width: hpPct + '%' }} /></i><small>{whole(self?.hp)}/{whole(self?.maxHp)}</small></span>
            <span className="meter mp"><em>法</em><i><b style={{ width: mpPct + '%' }} /></i><small>{whole(self?.mp)}/{whole(self?.maxMp)}</small></span>
            <span className="meter xp"><em>经</em><i><b style={{ width: expPct + '%' }} /></i><small>{whole(profile?.exp)}/{whole(profile?.expMax)}</small></span>
          </div>
          <div className="map-meta">
            <span className="weather" title={profile?.weather?.desc || ''}>
              <i className={'sky-orb ' + (profile?.period || 'day')} />
              {profile?.weather?.name} · {profile?.periodName}
              {veilName ? <small> · {veilName}</small> : null}
            </span>
            <span className={connected ? 'conn' : 'conn warn'}><i />{displaced ? '已在其他窗口打开' : connected ? '在线' : '重连中'}</span>
          </div>
        </div>

        <div className="play">
          {view === 'battle' ? <BattleBoard /> : <SceneBoard />}
          <Roster />
          {dialog ? <DialogView /> : null}
          {help ? (
            <section className="note">
              <header><b>怎么玩</b><button type="button" onClick={() => setHelp(false)}>关闭</button></header>
              <p>画面铺满这一带。左上是你的头像、生命和法力，右上是小地图。点地面会走过去，点名字也一样。地图名和任务在上头，附近的人收在右边的名册里。</p>
              <p>和人说话时，左边是立绘框，台词在羊皮纸上。走近按 E，或点名字后面的按钮。问号是可以交差，叹号是有任务。</p>
            </section>
          ) : null}
          <Toasts />
        </div>
      </div>
    </>
  )
}

function nearPrompt(npc: { id: string; name: string }, profile: { quests?: unknown[]; available?: unknown[] } | null) {
  const state = npcMark(npc, profile as Parameters<typeof npcMark>[1])
  if (state === 'turnin') return `和${npc.name}交差`
  if (state === 'offer') return `向${npc.name}接任务`
  if (state === 'progress') return `问问${npc.name}`
  return `和${npc.name}说话`
}

