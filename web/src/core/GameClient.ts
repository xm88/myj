/** 协调 REST、唯一 WebSocket 所有者和四个状态域。组件不直接碰连接。 */

import { gateEdge, pastGate } from '../game/camera'
import { nearestPacks } from '../game/crowd'
import { guideQuest, questGuide } from '../game/guide'
import { arriveDistance, focusReach } from '../game/npc'
import { resetExpeditionStore } from '../features/expedition/expeditionStore'
import { profileStore } from '../stores/profileStore'
import { sessionStore } from '../stores/sessionStore'
import { uiStore } from '../stores/uiStore'
import { worldStore } from '../stores/worldStore'
import { api, ApiError } from './api'
import type { GameMode, Profile, Snapshot, SnapshotEvent } from './protocol'
import { createWorldSocket, worldSocketUrl, type SocketFactory } from './socket'

export interface GameClientOptions {
  createSocket?: SocketFactory
  now?: () => number
  schedule?: (fn: () => void, ms: number) => number
  cancel?: (id: number) => void
}

function snapshotProfileChanged(profile: Profile, msg: Snapshot) {
  const self = msg.self
  if (!self) return false
  return profile.hp !== self.hp
    || profile.maxHp !== self.maxHp
    || profile.mp !== self.mp
    || profile.maxMp !== self.maxMp
    || profile.level !== self.level
    || profile.exp !== self.exp
    || profile.expMax !== self.expMax
    || profile.gold !== self.gold
    || profile.mapId !== msg.mapId
}

export class GameClient {
  private ws: WebSocket | null = null
  private socketSeq = 0
  private createSocket: SocketFactory
  private now: () => number
  private schedule: (fn: () => void, ms: number) => number
  private cancel: (id: number) => void

  constructor(options: GameClientOptions = {}) {
    this.createSocket = options.createSocket ?? createWorldSocket
    this.now = options.now ?? (() => performance.now())
    this.schedule = options.schedule ?? ((fn, ms) => window.setTimeout(fn, ms))
    this.cancel = options.cancel ?? ((id) => window.clearTimeout(id))
  }

  toast(text: string) {
    const ui = uiStore.getState()
    const id = ui.toastSeq
    uiStore.setState({ toastSeq: id + 1, toasts: [...ui.toasts, { id, text }] })
    this.schedule(() => {
      uiStore.setState({ toasts: uiStore.getState().toasts.filter((item) => item.id !== id) })
    }, 3200)
  }

  async boot() {
    sessionStore.setState({ booting: true })
    try {
      const config = await api<ProfileConfig>('/api/config')
      profileStore.setState({ config })
      if (!sessionStore.getState().token) return
      await this.refresh()
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) this.logout()
      else if (!(err instanceof ApiError && err.status === 404)) this.toast(err instanceof Error ? err.message : '加载失败')
    } finally {
      sessionStore.setState({ booting: false })
    }
  }

  saveToken(token: string) {
    sessionStore.setState({ token })
    localStorage.setItem('float_token', token)
  }

  logout() {
    this.socketSeq += 1
    sessionStore.setState({
      token: '',
      needCharacter: false,
      displaced: false,
      retryDelay: 800,
      connected: false,
    })
    profileStore.setState({
      profileEpoch: profileStore.getState().profileEpoch + 1,
      profile: null,
    })
    localStorage.removeItem('float_token')
    resetExpeditionStore()
    this.ws?.close()
    this.ws = null
  }

  async refresh() {
    const epoch = profileStore.getState().profileEpoch + 1
    profileStore.setState({ profileEpoch: epoch })
    try {
      const profile = await api<Profile>('/api/profile')
      if (epoch !== profileStore.getState().profileEpoch) return
      profileStore.setState({ profile })
      sessionStore.setState({ needCharacter: false })
      if (!this.ws || this.ws.readyState === WebSocket.CLOSED) this.connect()
    } catch (err) {
      if (epoch !== profileStore.getState().profileEpoch) return
      if (err instanceof ApiError && err.status === 404) {
        sessionStore.setState({ needCharacter: true })
        profileStore.setState({ profile: null })
        return
      }
      throw err
    }
  }

  connect() {
    const session = sessionStore.getState()
    if (!session.token || session.displaced) return
    const state = this.ws?.readyState
    if (state === WebSocket.CONNECTING || state === WebSocket.OPEN || state === WebSocket.CLOSING) return
    const owner = ++this.socketSeq
    const socket = this.createSocket(worldSocketUrl(session.token))
    this.ws = socket
    let replaced = false
    const giveUp = this.schedule(() => {
      if (socket.readyState === WebSocket.CONNECTING) socket.close()
    }, 4000)
    socket.onopen = () => {
      this.cancel(giveUp)
      if (!this.isOwner(owner, socket)) return
      sessionStore.setState({ connected: true, displaced: false, retryDelay: 800 })
      socket.send(JSON.stringify({ type: 'mode', mode: sessionStore.getState().mode }))
    }
    socket.onerror = () => {
      // 关闭事件会接着到来，这里不重复提示。
    }
    socket.onclose = (ev) => {
      this.cancel(giveUp)
      if (!this.isOwner(owner, socket)) return
      this.ws = null
      sessionStore.setState({ connected: false })
      if (replaced || ev.code === 4001) {
        sessionStore.setState({ displaced: true })
        this.toast('这个角色已经在另一个窗口里打开')
        return
      }
      if (ev.code === 4003) {
        this.toast('登录已过期')
        this.logout()
        return
      }
      const current = sessionStore.getState()
      if (current.token && !current.displaced) {
        const wait = current.retryDelay
        sessionStore.setState({ retryDelay: Math.min(8000, current.retryDelay * 2) })
        this.schedule(() => {
          const next = sessionStore.getState()
          if (next.token && !next.displaced) this.connect()
        }, wait)
      }
    }
    socket.onmessage = (ev) => {
      if (!this.isOwner(owner, socket)) return
      let msg: { type?: string } | null = null
      try {
        msg = JSON.parse(String(ev.data))
      } catch {
        return
      }
      if (msg?.type === 'replaced') {
        replaced = true
        sessionStore.setState({ displaced: true })
        socket.close()
        return
      }
      this.onMessage(String(ev.data))
    }
  }

  onMessage(raw: string) {
    let msg: Snapshot & { type?: string; text?: string; name?: string; t?: number; channel?: string; trade?: unknown; weather?: Profile['weather']; period?: string; periodName?: string; weatherUntil?: number; weatherNext?: string }
    try {
      msg = JSON.parse(raw)
    } catch {
      return
    }
    if (!msg || typeof msg !== 'object') return
    if (msg.type === 'snapshot') {
      this.applySnapshot(msg)
    } else if (msg.type === 'dirty') {
      void this.refresh()
    } else if (msg.type === 'toast') {
      this.toast(String(msg.text ?? ''))
      this.remember(String(msg.text ?? ''))
      this.noteBattle(String(msg.text ?? ''))
      if (String(msg.text).includes('击倒')) {
        if (worldStore.getState().intent?.kind !== 'move') worldStore.setState({ intent: null })
        worldStore.setState({ view: 'scene' })
      }
    } else if (msg.type === 'dialog') {
      uiStore.setState({ dialog: msg })
      worldStore.setState({ view: 'scene' })
    } else if (msg.type === 'chat') {
      const chat = [...uiStore.getState().chat, { name: String(msg.name ?? ''), text: String(msg.text ?? ''), t: Number(msg.t ?? 0), channel: msg.channel ?? 'world' }]
      uiStore.setState({ chat: chat.slice(-80) })
    } else if (msg.type === 'news') {
      profileStore.setState({ news: [{ t: Date.now(), text: String(msg.text ?? '') }, ...profileStore.getState().news] })
      this.toast(String(msg.text ?? ''))
    } else if (msg.type === 'trade') {
      const trade = msg.trade ?? null
      uiStore.setState({ trade })
      if (trade) uiStore.setState({ panel: 'trade' })
      else if (uiStore.getState().panel === 'trade') uiStore.setState({ panel: '' })
    } else if (msg.type === 'world') {
      const profile = profileStore.getState().profile
      if (!profile) return
      profileStore.setState({
        profile: {
          ...profile,
          weather: msg.weather,
          period: msg.period,
          periodName: msg.periodName,
          ...(msg.weatherUntil != null ? { weatherUntil: msg.weatherUntil } : {}),
          ...(msg.weatherNext != null ? { weatherNext: msg.weatherNext } : {}),
        },
      })
    }
  }

  send(message: object) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(message))
  }

  async setMode(mode: GameMode) {
    sessionStore.setState({ mode })
    uiStore.setState({ panel: '' })
    this.send({ type: 'mode', mode })
  }

  async act(path: string, body?: unknown) {
    const token = sessionStore.getState().token
    const epoch = profileStore.getState().profileEpoch
    try {
      const result = await api<Record<string, unknown>>(path, body ?? {})
      // 退出或更新的档案请求已经落地时，丢掉这次过期结果，避免把旧角色写回来。
      if (!token || sessionStore.getState().token !== token) return result
      if (epoch !== profileStore.getState().profileEpoch) {
        await this.refresh()
        return result
      }
      if (result?.profile) {
        profileStore.setState({
          profileEpoch: profileStore.getState().profileEpoch + 1,
          profile: result.profile as Profile,
        })
      } else if (result?.bag || result?.quests) {
        profileStore.setState({
          profileEpoch: profileStore.getState().profileEpoch + 1,
          profile: result as Profile,
        })
      } else await this.refresh()
      if (sessionStore.getState().token === token && result && Object.prototype.hasOwnProperty.call(result, 'trade')) {
        uiStore.setState({ trade: result.trade })
        if (result.trade) uiStore.setState({ panel: 'trade' })
        else if (uiStore.getState().panel === 'trade') uiStore.setState({ panel: '' })
      }
      return result
    } catch (err) {
      if (token && sessionStore.getState().token === token) this.toast(err instanceof Error ? err.message : '没做成')
      throw err
    }
  }

  setAuto(on: boolean) {
    uiStore.setState({ autoFight: on })
    localStorage.setItem('float_auto', on ? '1' : '0')
    this.toast(on ? '连招开了。轮到你时会自动攻击' : '连招关了')
  }

  setFx(on: boolean) {
    uiStore.setState({ showFx: on })
    localStorage.setItem('float_fx', on ? '1' : '0')
  }

  setAmbience(on: boolean) {
    uiStore.setState({ ambience: on })
    localStorage.setItem('float_ambience', on ? '1' : '0')
  }

  pinQuest(id: string) {
    const pinnedQuest = uiStore.getState().pinnedQuest === id ? '' : id
    uiStore.setState({ pinnedQuest })
    localStorage.setItem('float_pin', pinnedQuest)
  }

  noteCast() {
    if (!uiStore.getState().showFx) return
    uiStore.setState({ castSeq: uiStore.getState().castSeq + 1 })
  }

  guard() {
    if (worldStore.getState().snap?.bout?.yours) this.send({ type: 'bout', action: 'defend' })
    else this.send({ type: 'guard' })
  }

  bout(action: string, extra: Record<string, unknown> = {}) {
    if (action === 'skill') this.noteCast()
    this.send({ type: 'bout', action, ...extra })
  }

  setView(view: 'scene' | 'battle') {
    worldStore.setState({ view })
  }

  pursue(questId?: string) {
    const profile = profileStore.getState().profile
    const snap = worldStore.getState().snap
    const quests = (profile?.quests ?? []) as Parameters<typeof questGuide>[0]
    const mapId = snap?.mapId || profile?.mapId || ''
    const who = snap?.self ?? { x: profile?.x ?? 0, y: profile?.y ?? 0 }
    const monsters = (snap?.entities ?? []).filter((entity) => entity.kind === 'monster' && entity.alive)
    const packs = nearestPacks(
      monsters.map((entity) => ({
        id: entity.id,
        name: entity.name ?? '',
        templateId: entity.templateId ?? entity.id,
        x: entity.x,
        y: entity.y,
        role: entity.role,
        capturable: entity.capturable,
        hp: entity.hp,
        maxHp: entity.maxHp,
      })),
      who,
    )
    const quest = questId ? quests.find((item) => item.id === questId) : null
    const config = profileStore.getState().config as Parameters<typeof questGuide>[1]
    const guide = quest ? guideQuest(quest, config, mapId, packs) : questGuide(quests, config, mapId, packs)
    if (!guide) {
      uiStore.setState({ panel: 'quest' })
      return
    }
    if (guide.fightId) {
      if (guide.capture) this.capture(guide.fightId)
      else this.fight(guide.fightId)
      return
    }
    if (typeof guide.x === 'number' && typeof guide.y === 'number') this.go(guide.x, guide.y, guide.act, guide.focus)
    else uiStore.setState({ panel: 'quest' })
  }

  goAcross(worldX: number, worldY: number, mapId: string, act?: 'interact', focus?: string) {
    const snap = worldStore.getState().snap
    const profile = profileStore.getState().profile
    const here = snap?.mapId || profile?.mapId || ''
    if (!mapId || mapId === here) {
      const chunk = (snap?.chunks ?? []).find((item) => item.id === here)
      const x = chunk ? worldX - chunk.originX : worldX
      const y = chunk ? worldY - chunk.originY : worldY
      this.go(x, y, act, focus)
      return
    }
    const gate = this.gateExit(mapId)
    if (!gate) return
    uiStore.setState({ dialog: null })
    worldStore.setState({
      view: 'scene',
      intent: { kind: 'move', x: gate.x, y: gate.y, act, focus, worldX, worldY, mapId },
    })
    this.send({ type: 'target', id: null })
    this.send({ type: 'input', x: 0, y: 0, destX: gate.x, destY: gate.y })
  }

  go(x: number, y: number, act?: 'interact', focus?: string) {
    uiStore.setState({ dialog: null })
    worldStore.setState({ view: 'scene' })
    this.send({ type: 'target', id: null })
    const self = worldStore.getState().snap?.self
    if (self && act === 'interact' && focus && Math.hypot(self.x - x, self.y - y) <= focusReach(focus)) {
      worldStore.setState({ intent: null })
      this.send({ type: 'interact', focus })
      return
    }
    worldStore.setState({ intent: { kind: 'move', x, y, act, focus } })
    this.send({ type: 'input', x: 0, y: 0, destX: x, destY: y })
  }

  fight(id: string) {
    uiStore.setState({ dialog: null })
    worldStore.setState({
      view: 'battle',
      intent: { kind: 'fight', id },
      engaging: '',
      battleLog: ['进入战斗。靠近后按速度排回合，轮到你再选攻击、技能、物品、防御或逃跑。'],
    })
    this.send({ type: 'target', id })
  }

  capture(id: string) {
    uiStore.setState({ dialog: null })
    worldStore.setState({ view: 'battle', intent: { kind: 'capture', id } })
    this.noteBattle('靠近后尝试契约')
    this.send({ type: 'target', id })
  }

  snare(id: string) {
    uiStore.setState({ dialog: null })
    worldStore.setState({ view: 'battle' })
    const snap = worldStore.getState().snap
    const self = snap?.self
    const mob = (snap?.entities ?? []).find((entity) => entity.id === id)
    this.send({ type: 'target', id })
    if (self && mob && Math.hypot(self.x - mob.x, self.y - mob.y) <= 90) {
      worldStore.setState({ intent: null })
      this.send({ type: 'snare' })
      this.noteBattle('抛出捕兽索')
      return
    }
    worldStore.setState({ intent: { kind: 'snare', id } })
    this.noteBattle('靠近后尝试野捕')
  }

  flee() {
    const snap = worldStore.getState().snap
    const profile = profileStore.getState().profile
    if (snap?.bout?.phase === 'choose') {
      this.send({ type: 'bout', action: 'flee' })
      this.noteBattle('你尝试脱身')
      return
    }
    const map = profileStore.getState().config?.maps?.find((item) => item.id === (snap?.mapId ?? profile?.mapId))
    worldStore.setState({ view: 'scene' })
    this.send({ type: 'target', id: null })
    const door = map?.portals?.find((portal) => portal.to === 'town_starfall') ?? map?.portals?.[0]
    const point = door ?? map?.spawn
    if (point) {
      worldStore.setState({
        intent: { kind: 'move', x: point.x, y: point.y, act: door ? 'interact' : undefined, focus: door ? `portal:${door.x},${door.y}` : undefined },
      })
      this.send({ type: 'input', x: 0, y: 0, destX: point.x, destY: point.y })
    } else {
      worldStore.setState({ intent: null })
    }
    this.noteBattle('你选择了逃跑')
    this.remember('你选择了逃跑')
  }

  gateExit(mapId: string) {
    const snap = worldStore.getState().snap
    const profile = profileStore.getState().profile
    const here = snap?.mapId || profile?.mapId
    const map = profileStore.getState().config?.maps?.find((item) => item.id === here)
    const portal = map?.portals?.find((item) => item.to === mapId)
    if (!map || !portal) return null
    return pastGate(gateEdge(portal.x, portal.y, map.width || 1, map.height || 1), portal.x, portal.y)
  }

  currentSocket() {
    return this.ws
  }

  private isOwner(owner: number, socket: WebSocket) {
    return this.socketSeq === owner && this.ws === socket
  }

  private applySnapshot(msg: Snapshot) {
    const profile = profileStore.getState().profile
    if (profile && msg.self && snapshotProfileChanged(profile, msg)) {
      profileStore.setState({
        profile: {
          ...profile,
          hp: msg.self.hp,
          maxHp: msg.self.maxHp,
          mp: msg.self.mp,
          maxMp: msg.self.maxMp,
          level: msg.self.level,
          exp: msg.self.exp,
          expMax: msg.self.expMax,
          gold: msg.self.gold,
          mapId: msg.mapId,
        },
      })
    }
    for (const event of msg.events ?? []) {
      this.pushFloat(event)
      if (event.kind === 'dmg' && event.amount) {
        const mine = event.entityId === profileStore.getState().profile?.id
        const guard = event.guarded ? '守势 ' : ''
        const hit = `${guard}${event.crit ? '暴击 ' : ''}${event.amount}`
        this.noteBattle(event.beast ? `召唤兽受到 ${hit}` : `${mine ? '受到' : '造成'} ${hit}`)
      } else if (event.kind === 'heal' && event.amount) {
        this.noteBattle(`回复 ${event.amount}`)
      } else if (event.text) {
        this.remember(event.text)
        this.noteBattle(event.text)
      }
    }
    const world = worldStore.getState()
    const ui = uiStore.getState()
    let view = world.view
    if (msg.bout?.phase === 'fled' || msg.bout?.phase === 'defeat') view = 'scene'
    worldStore.setState({ snap: msg, view })
    const log = uiStore.getState().log
    if (log.length > 24) uiStore.setState({ log: log.slice(0, 24) })
    if ((msg.bout?.yours || msg.bout?.yoursBeast) && ui.autoFight && view === 'battle') {
      const key = `${msg.bout.id ?? ''}:${msg.bout.round}:${msg.bout.await}:${msg.bout.yoursBeast ? 'beast' : 'you'}`
      if (worldStore.getState().lastBoutKey !== key) {
        worldStore.setState({ lastBoutKey: key })
        this.send({ type: 'bout', action: 'attack' })
      }
    }
    this.stepIntent()
  }

  private pushFloat(event: SnapshotEvent) {
    const kind = String(event.kind || '')
    let text = ''
    if (kind === 'dmg' && event.amount) text = `${event.crit ? '暴' : ''}${event.amount}`
    else if (kind === 'heal' && event.amount) text = `+${event.amount}`
    else if (kind === 'miss') text = '闪'
    else if (event.text) text = String(event.text)
    else return
    const at = this.now()
    const world = worldStore.getState()
    const id = world.floatSeq
    const floats = [...world.floats, {
      id,
      text,
      kind,
      crit: Boolean(event.crit),
      guarded: Boolean(event.guarded),
      x: Number(event.x) || 0,
      y: Number(event.y) || 0,
      entityId: event.entityId ? String(event.entityId) : '',
      at,
    }].filter((item) => at - item.at < 1100).slice(-12)
    worldStore.setState({ floatSeq: id + 1, floats })
  }

  private noteBattle(text: string) {
    if (!text) return
    const battleLog = worldStore.getState().battleLog
    if (text === '闪避' && battleLog[0] === '闪避') return
    worldStore.setState({ battleLog: [text, ...battleLog].slice(0, 24) })
  }

  private remember(text: string) {
    if (!text) return
    const log = uiStore.getState().log
    if (log[0] === text) return
    uiStore.setState({ log: [text, ...log].slice(0, 24) })
  }

  private stepIntent() {
    const snap = worldStore.getState().snap
    const self = snap?.self
    const intent = worldStore.getState().intent
    if (!self || !intent || !snap) return
    if (snap.bout) {
      worldStore.setState({ intent: null })
      return
    }
    if (intent.kind === 'move') {
      if (intent.mapId && intent.mapId !== snap.mapId) {
        const stamp = this.now()
        if (stamp - worldStore.getState().lastChase > 400) {
          worldStore.setState({ lastChase: stamp })
          this.send({ type: 'input', x: 0, y: 0, destX: intent.x, destY: intent.y })
        }
        return
      }
      if (intent.worldX != null && intent.worldY != null && intent.mapId && intent.mapId === snap.mapId) {
        const chunk = (snap.chunks ?? []).find((item) => item.id === intent.mapId)
        if (chunk) {
          const x = intent.worldX - chunk.originX
          const y = intent.worldY - chunk.originY
          worldStore.setState({ intent: { kind: 'move', x, y, act: intent.act, focus: intent.focus } })
          this.send({ type: 'input', x: 0, y: 0, destX: x, destY: y })
          return
        }
      }
      const distance = Math.hypot(self.x - intent.x, self.y - intent.y)
      const reach = intent.act === 'interact' ? arriveDistance(intent.focus) : 28
      if (distance > reach) {
        const stamp = this.now()
        if (stamp - worldStore.getState().lastChase > 400) {
          worldStore.setState({ lastChase: stamp })
          this.send({ type: 'input', x: 0, y: 0, destX: intent.x, destY: intent.y })
        }
        return
      }
      const act = intent.act
      const focus = intent.focus
      worldStore.setState({ intent: null })
      if (act === 'interact') this.send(focus ? { type: 'interact', focus } : { type: 'interact' })
      return
    }
    const mob = (snap.entities ?? []).find((entity) => entity.id === intent.id)
    if (!mob?.alive) {
      worldStore.setState({ intent: null })
      this.noteBattle(mob?.name ? `${mob.name} 被击败了` : '目标已经不在了')
      return
    }
    const sameMap = !mob.mapId || mob.seam || mob.mapId === snap.mapId
    if (!sameMap) {
      const wd = Math.hypot((self.worldX ?? self.x) - (mob.worldX ?? mob.x), (self.worldY ?? self.y) - (mob.worldY ?? mob.y))
      if (wd <= 80) {
        if (intent.kind === 'capture' || intent.kind === 'snare') {
          worldStore.setState({ intent: null })
          this.send({ type: intent.kind })
          return
        }
        if (worldStore.getState().engaging !== intent.id) {
          worldStore.setState({ engaging: intent.id })
          this.send({ type: 'engage' })
        }
        return
      }
      const gate = mob.mapId ? this.gateExit(mob.mapId) : null
      if (gate) {
        const stamp = this.now()
        if (stamp - worldStore.getState().lastChase > 180) {
          worldStore.setState({ lastChase: stamp })
          this.send({ type: 'input', x: 0, y: 0, destX: gate.x, destY: gate.y })
        }
      }
      return
    }
    const distance = Math.hypot(self.x - mob.x, self.y - mob.y)
    if (distance > 64) {
      const stamp = this.now()
      if (stamp - worldStore.getState().lastChase > 180) {
        worldStore.setState({ lastChase: stamp })
        this.send({ type: 'input', x: 0, y: 0, destX: mob.x, destY: mob.y })
      }
      return
    }
    if (intent.kind === 'capture' || intent.kind === 'snare') {
      worldStore.setState({ intent: null })
      this.send({ type: intent.kind })
      return
    }
    if (worldStore.getState().engaging !== intent.id) {
      worldStore.setState({ engaging: intent.id })
      this.send({ type: 'engage' })
    }
  }
}

type ProfileConfig = NonNullable<ReturnType<typeof profileStore.getState>['config']>

export const gameClient = new GameClient()

export function resetGameClient(client: GameClient = gameClient) {
  client.logout()
}
