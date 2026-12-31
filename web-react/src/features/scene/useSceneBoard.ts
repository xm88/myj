/** 地图场景：镜头、地块、人物和互动。算法与 Vue SceneBoard 保持一致。 */
// @ts-nocheck — 从 Vue SceneBoard 原样迁过来，快照字段仍按运行时读取。

import { useRef, type MouseEvent as ReactMouseEvent } from 'react'
import { gameClient } from '../../core/GameClient'
import { copyActionFields, MarkWatch, marksFromActor, pickVisibleMarks } from '../../game/actionMarks'
import { estimateActorBox, layoutActionMarks, markStackLift, type MarkLayout } from '../../game/markLayout'
import { nearestPacks } from '../../game/crowd'
import { questGuide } from '../../game/guide'
import { lookForMonster, lookForNpc, lookForPet, lookForSelf, lookForTraveler, paletteOf, sashOf, type Face } from '../../game/look'
import { useDropFlash, useGait } from '../../game/motion'
import { chunkAt, frameOf, screenToWorld, worldToScreen, type Chunk } from '../../game/camera'
import { nodeFocus, npcFocus, npcMark, portalFocus } from '../../game/npc'
import { seasonVeil } from '../../game/veil'
import { useProfile, useUi, useWorld } from '../../stores/hooks'
import { uiStore } from '../../stores/uiStore'
import { computed, useMount, useVueRef, watch } from './vueReact'

export function useSceneBoard() {
  const snap = useWorld((state) => state.snap)
  const intent = useWorld((state) => state.intent)
  const floatHits = useWorld((state) => state.floats)
  const profile = useProfile((state) => state.profile)
  const config = useProfile((state) => state.config)
  const castSeq = useUi((state) => state.castSeq)
  const game = {
    snap,
    intent,
    floats: floatHits,
    profile,
    config,
    castSeq,
    go: (x: number, y: number, act?: 'interact', focus?: string) => gameClient.go(x, y, act, focus),
    goAcross: (worldX: number, worldY: number, mapId: string, act?: 'interact', focus?: string) => gameClient.goAcross(worldX, worldY, mapId, act, focus),
    fight: (id: string) => gameClient.fight(id),
    act: (path: string, body?: unknown) => gameClient.act(path, body),
    get callName() { return uiStore.getState().callName },
    set callName(value: string) { uiStore.setState({ callName: value }) },
    get stallFocus() { return uiStore.getState().stallFocus },
    set stallFocus(value: string) { uiStore.setState({ stallFocus: value }) },
    get panel() { return uiStore.getState().panel },
    set panel(value: string) { uiStore.setState({ panel: value }) },
  }
  const boardBox = useRef<HTMLDivElement | null>(null)
  const timerBox = useRef({ observer: null as ResizeObserver | null, clickTimer: 0, castFxTimer: 0, veilTimer: 0 })


/** 自由镜头：当前地块和相邻地块按世界原点铺开，镜头跟着人走。副本仍只有自己这一张。 */

















const board = { get value() { return boardBox.current }, set value(next: HTMLDivElement | null) { boardBox.current = next } }
const view = useVueRef({ w: 960, h: 540 })
/** 点地后的一圈反馈，只记屏幕位置，镜头仍跟着人。 */
const clickFx = useVueRef<{ x: number; y: number; id: number } | null>(null)
/** 技能出手时，自己脚下闪一圈。光效关掉时不会触发。 */
const casting = useVueRef(false)
const timers = timerBox.current

useMount(() => {
  const el = board.value
  if (!el || typeof ResizeObserver === 'undefined') return
  const apply = () => {
    view.value = { w: el.clientWidth || 960, h: el.clientHeight || 540 }
  }
  apply()
  timers.observer = new ResizeObserver(apply)
  timers.observer.observe(el)
})

const mapId = computed(() => game.snap?.mapId || game.profile?.mapId || 'town_starfall')
const map = computed(() => game.config?.maps?.find((item: { id: string }) => item.id === mapId.value))
const self = computed(() => game.snap?.self ?? { x: game.profile?.x ?? 0, y: game.profile?.y ?? 0, hp: 0, maxHp: 0, mp: 0, maxMp: 0, worldX: undefined as number | undefined, worldY: undefined as number | undefined, originX: 0, originY: 0 })
const pet = computed(() => {
  const pets = game.profile?.pets ?? []
  const beast = pets.find((item: { deployed?: boolean }) => item.deployed)
  if (beast) return { ...beast, tag: '出战' }
  const carried = pets.find((item: { active?: boolean }) => item.active)
  if (carried) return { ...carried, tag: carried.role === 'pet' ? '携带' : '光环' }
  return null
})
const hpPct = computed(() => (self.value.maxHp ? Math.max(0, (self.value.hp / self.value.maxHp) * 100) : 0))
const hpHurt = useDropFlash(() => Number(self.value?.hp))
const mpPct = computed(() => (self.value.maxMp ? Math.max(0, (self.value.mp / self.value.maxMp) * 100) : 0))
const expPct = computed(() => (game.profile?.expMax ? Math.max(0, (Number(game.profile.exp) / Number(game.profile.expMax)) * 100) : 0))
const periodId = computed(() => String(game.profile?.period || 'day'))
const weatherId = computed(() => String(game.profile?.weather?.id || 'clear'))
/** 雨、雪、风在场景上落一点轻粒子。晴天不铺。 */
const moteKind = computed(() => {
  const sky = weatherId.value
  if (sky === 'rain' || sky === 'storm') return 'rain'
  if (sky === 'snow') return 'snow'
  if (sky === 'wind') return 'wind'
  return ''
})
watch(() => game.castSeq, (n) => {
  if (!n) return
  casting.value = true
  window.clearTimeout(timers.castFxTimer)
  timers.castFxTimer = window.setTimeout(() => {
    casting.value = false
  }, 520)
})

const chunks = computed<Chunk[]>(() => {
  const raw = game.snap?.chunks
  if (Array.isArray(raw) && raw.length) {
    return raw.map((chunk: Chunk) => ({
      id: chunk.id,
      name: chunk.name,
      kind: chunk.kind,
      width: Number(chunk.width) || 1,
      height: Number(chunk.height) || 1,
      originX: Number(chunk.originX) || 0,
      originY: Number(chunk.originY) || 0,
    }))
  }
  if (!map.value) return []
  return [{
    id: map.value.id,
    name: map.value.name,
    kind: map.value.kind,
    width: map.value.width || 1,
    height: map.value.height || 1,
    originX: Number(self.value.originX) || 0,
    originY: Number(self.value.originY) || 0,
  }]
})
const hereChunk = computed(() => chunks.value.find((chunk) => chunk.id === mapId.value) ?? chunks.value[0])
/** 镇灯只在星落镇的清晨、黄昏和夜里铺一层。不改坐标和属性。 */
const townKind = computed(() => hereChunk.value?.kind || '')
const townDawn = computed(() => townKind.value === 'town' && periodId.value === 'morning')
const season = computed(() => seasonVeil(game.profile?.veils ?? game.config?.veils, mapId.value, periodId.value))
const lakeLamps = computed(() => {
  if (mapId.value !== 'wild_moonlake') return [] as { key: string; name: string; wx: number; wy: number }[]
  const rows = (game.snap?.lamps ?? []) as { name?: string; x: number; y: number }[]
  return rows.map((row, index) => {
    const world = worldOf(mapId.value, Number(row.x) || 0, Number(row.y) || 0)
    return { key: `${index}:${row.name || ''}`, name: String(row.name || ''), wx: world.x, wy: world.y }
  })
})
const townLamps = computed(() => {
  if (townKind.value !== 'town') return [] as { left: string; top: string }[]
  const period = periodId.value
  if (period !== 'dusk' && period !== 'night' && period !== 'late') return []
  return [
    { left: '18%', top: '70%' },
    { left: '42%', top: '56%' },
    { left: '66%', top: '74%' },
    { left: '82%', top: '48%' },
  ]
})
const selfWorld = computed(() => {
  if (self.value.worldX != null && self.value.worldY != null) return { x: Number(self.value.worldX), y: Number(self.value.worldY) }
  const origin = hereChunk.value
  return { x: (origin?.originX ?? 0) + Number(self.value.x), y: (origin?.originY ?? 0) + Number(self.value.y) }
})
/** 走路时造型跟着位移转，镜头计算不动。 */
const facing = useVueRef<Face>('down')
const walking = computed(() => {
  const kind = game.intent?.kind
  return kind === 'move' || kind === 'fight' || kind === 'capture'
})
const veilKey = useVueRef(0)
/* timers.veilTimer lives on timers */
watch(() => `${Math.round(selfWorld.value.x * 10)}:${Math.round(selfWorld.value.y * 10)}`, (next, prev) => {
  if (!prev) return
  const [x, y] = next.split(':').map(Number)
  const [px, py] = prev.split(':').map(Number)
  const dx = x - px
  const dy = y - py
  if (Math.abs(dx) + Math.abs(dy) < 3) return
  facing.value = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')
})
watch(mapId, (next, prev) => {
  if (!prev || next === prev) return
  veilKey.value = Date.now()
  window.clearTimeout(timers.veilTimer)
  timers.veilTimer = window.setTimeout(() => {
    veilKey.value = 0
  }, 700)
})
const frame = computed(() => frameOf(selfWorld.value.x, selfWorld.value.y, view.value.w, view.value.h, Number(game.snap?.camera) || 1100))
const drawChunks = computed(() => [...chunks.value].sort((a, b) => Number(a.id === mapId.value) - Number(b.id === mapId.value)))

function chunkBox(chunk: Chunk) {
  const point = worldToScreen(frame.value, chunk.originX, chunk.originY)
  return {
    left: `${point.x}px`,
    top: `${point.y}px`,
    width: `${chunk.width * frame.value.scale}px`,
    height: `${chunk.height * frame.value.scale}px`,
  }
}
function worldOf(id: string, x: number, y: number) {
  const chunk = chunks.value.find((item) => item.id === id)
  if (!chunk) return { x, y }
  return { x: chunk.originX + x, y: chunk.originY + y }
}
function onScreen(wx: number, wy: number) {
  const point = worldToScreen(frame.value, wx, wy)
  return point.x >= -80 && point.y >= -80 && point.x <= frame.value.viewW + 80 && point.y <= frame.value.viewH + 80
}

const monsters = computed(() => (game.snap?.entities ?? []).filter((entity: { kind: string; alive: boolean; seam?: boolean; afar?: boolean; mapId?: string }) => entity.kind === 'monster' && entity.alive && !entity.seam && !entity.afar && (!entity.mapId || entity.mapId === mapId.value)))
const afar = computed(() => (game.snap?.entities ?? []).filter((entity: { afar?: boolean; seam?: boolean }) => entity.afar && !entity.seam))
const people = computed(() => (game.snap?.entities ?? []).filter((entity: { kind: string; seam?: boolean; afar?: boolean; mapId?: string }) => entity.kind === 'player' && !entity.seam && !entity.afar && (!entity.mapId || entity.mapId === mapId.value)))
const stalls = computed(() => (game.snap?.entities ?? []).filter((entity: { kind: string; seam?: boolean; afar?: boolean; mapId?: string }) => entity.kind === 'stall' && !entity.seam && !entity.afar && (!entity.mapId || entity.mapId === mapId.value)))
const packs = computed(() => nearestPacks(monsters.value, self.value))
const guide = computed(() => questGuide(game.profile?.quests ?? [], game.config, mapId.value, packs.value))
const guideKey = computed(() => guide.value?.key ?? '')
const dyeRows = computed(() => (game.config?.dyes ?? game.profile?.dyes ?? []) as { id?: string; coat?: string; trim?: string; hair?: string }[])
const sashRows = computed(() => (game.config?.sashes ?? game.profile?.sashes ?? []) as { id?: string; color?: string }[])
const selfSash = computed(() => sashOf(String(game.snap?.self?.sash || game.profile?.sash || ''), sashRows.value))
const selfLook = computed(() => lookForSelf(game.profile?.weaponType, paletteOf(String(game.snap?.self?.dye || game.profile?.dye || ''), dyeRows.value), selfSash.value))
const selfEmote = computed(() => String(game.snap?.self?.emote || ''))
const selfTea = computed(() => String(game.snap?.self?.tea || ''))
const selfQin = computed(() => String(game.snap?.self?.qin || ''))
const selfBoard = computed(() => String(game.snap?.self?.board || ''))
const selfEave = computed(() => String(game.snap?.self?.eave || ''))
const selfSweep = computed(() => String(game.snap?.self?.sweep || ''))
const selfLinen = computed(() => String(game.snap?.self?.linen || ''))
const selfWell = computed(() => String(game.snap?.self?.well || ''))
const selfSlip = computed(() => String(game.snap?.self?.slip || ''))
const selfScent = computed(() => String(game.snap?.self?.scent || ''))
const selfBell = computed(() => String(game.snap?.self?.bell || ''))
const selfOffer = computed(() => String(game.snap?.self?.offer || ''))
const selfGreet = computed(() => String(game.snap?.self?.greet || ''))
const selfSoil = computed(() => String(game.snap?.self?.soil || ''))
const selfTwig = computed(() => String(game.snap?.self?.twig || ''))
const selfLeaf = computed(() => String(game.snap?.self?.leaf || ''))
const selfPlot = computed(() => String(game.snap?.self?.plot || ''))
const selfInk = computed(() => String(game.snap?.self?.ink || ''))
const selfSheet = computed(() => String(game.snap?.self?.sheet || ''))
const selfDesk = computed(() => String(game.snap?.self?.desk || ''))
const selfSay = computed(() => String(game.snap?.self?.say || ''))
const selfWood = computed(() => String(game.snap?.self?.wood || ''))
const selfBowl = computed(() => String(game.snap?.self?.bowl || ''))
const selfSoot = computed(() => String(game.snap?.self?.soot || ''))
const selfKin = computed(() => String(game.snap?.self?.kin || ''))
const selfHay = computed(() => String(game.snap?.self?.hay || ''))
const selfMash = computed(() => String(game.snap?.self?.mash || ''))
const selfTrough = computed(() => String(game.snap?.self?.trough || ''))
const selfOat = computed(() => String(game.snap?.self?.oat || ''))
const selfGrind = computed(() => String(game.snap?.self?.grind || ''))
const selfSieve = computed(() => String(game.snap?.self?.sieve || ''))
const selfQuern = computed(() => String(game.snap?.self?.quern || ''))
const selfMill = computed(() => String(game.snap?.self?.mill || ''))
const selfNeedle = computed(() => String(game.snap?.self?.needle || ''))
const selfMotif = computed(() => String(game.snap?.self?.motif || ''))
const selfFrame = computed(() => String(game.snap?.self?.frame || ''))
const selfLoom = computed(() => String(game.snap?.self?.loom || ''))
const selfBlank = computed(() => String(game.snap?.self?.blank || ''))
const selfGlaze = computed(() => String(game.snap?.self?.glaze || ''))
const selfWheel = computed(() => String(game.snap?.self?.wheel || ''))
const selfKiln = computed(() => String(game.snap?.self?.kiln || ''))
const selfBrew = computed(() => String(game.snap?.self?.brew || ''))
const selfPair = computed(() => String(game.snap?.self?.pair || ''))
const selfAnvil = computed(() => String(game.snap?.self?.anvil || ''))
const selfGilt = computed(() => String(game.snap?.self?.gilt || ''))
const selfSeat = computed(() => String(game.snap?.self?.seat || ''))
const selfDrill = computed(() => String(game.snap?.self?.drill || ''))
const selfErrand = computed(() => String(game.snap?.self?.errand || ''))
const selfLift = computed(() => String(game.snap?.self?.lift || ''))
const selfFace = computed(() => String(game.snap?.self?.face || ''))
const selfReel = computed(() => String(game.snap?.self?.reel || ''))
const selfKite = computed(() => String(game.snap?.self?.kite || ''))
const selfGaze = computed(() => String(game.snap?.self?.gaze || ''))
const selfChart = computed(() => String(game.snap?.self?.chart || ''))
const selfWipe = computed(() => String(game.snap?.self?.wipe || ''))
const selfStar = computed(() => String(game.snap?.self?.star || ''))
const selfWarm = computed(() => String(game.snap?.self?.warm || ''))
const selfMug = computed(() => String(game.snap?.self?.mug || ''))
const selfSlab = computed(() => String(game.snap?.self?.slab || ''))
const selfWine = computed(() => String(game.snap?.self?.wine || ''))
const selfSpread = computed(() => String(game.snap?.self?.spread || ''))
const selfVane = computed(() => String(game.snap?.self?.vane || ''))
const selfSwish = computed(() => String(game.snap?.self?.swish || ''))
const selfFan = computed(() => String(game.snap?.self?.fan || ''))
const selfArrange = computed(() => String(game.snap?.self?.arrange || ''))
const selfBloom = computed(() => String(game.snap?.self?.bloom || ''))
const selfVase = computed(() => String(game.snap?.self?.vase || ''))
const selfFlora = computed(() => String(game.snap?.self?.flora || ''))
const selfHoist = computed(() => String(game.snap?.self?.hoist || ''))
const selfCanopy = computed(() => String(game.snap?.self?.canopy || ''))
const selfWhisk = computed(() => String(game.snap?.self?.whisk || ''))
const selfParasol = computed(() => String(game.snap?.self?.parasol || ''))
const selfSteam = computed(() => String(game.snap?.self?.steam || ''))
const selfCake = computed(() => String(game.snap?.self?.cake || ''))
const selfTray = computed(() => String(game.snap?.self?.tray || ''))
const selfPastry = computed(() => String(game.snap?.self?.pastry || ''))
const selfPaint = computed(() => String(game.snap?.self?.paint || ''))
const selfCandy = computed(() => String(game.snap?.self?.candy || ''))
const selfPlank = computed(() => String(game.snap?.self?.plank || ''))
const selfSugar = computed(() => String(game.snap?.self?.sugar || ''))
const selfBraid = computed(() => String(game.snap?.self?.braid || ''))
const selfCord = computed(() => String(game.snap?.self?.cord || ''))
const selfFray = computed(() => String(game.snap?.self?.fray || ''))
const selfKnot = computed(() => String(game.snap?.self?.knot || ''))
const townBirds = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { key: string; name: string; wx: number; wy: number }[]
  const rows = (game.snap?.birds ?? []) as { name?: string; x: number; y: number }[]
  return rows.map((row, index) => {
    const world = worldOf(mapId.value, Number(row.x) || 0, Number(row.y) || 0)
    return { key: `${index}:${row.name || ''}`, name: String(row.name || ''), wx: world.x, wy: world.y }
  })
})
const porchPin = computed(() => {
  if (mapId.value !== 'town_starfall') return null
  const porch = game.profile?.lane?.eave?.porch as { x?: number; y?: number; near?: number } | undefined
  if (!porch) return null
  const x = Number(porch.x) || 0
  const y = Number(porch.y) || 0
  const world = worldOf(mapId.value, x, y)
  const dx = Number(self.value.x) - x
  const dy = Number(self.value.y) - y
  return { x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(porch.near || 80) }
})
function stepPorch() {
  const pin = porchPin.value
  if (!pin) return
  if (pin.near) {
    void game.act('/api/eave')
    return
  }
  game.go(pin.x, pin.y)
}
function townMarks(key: string) {
  if (mapId.value !== 'town_starfall') return [] as { key: string; name: string; wx: number; wy: number; color: string; text: string; clothName: string; scentName: string; offerName: string; twigName: string; sheetName: string; bowlName: string; mashName: string; sieveName: string; motifName: string; glazeName: string; pairName: string; drillName: string; faceName: string; chartName: string; mugName: string; bloomName: string; canopyName: string; cakeName: string; candyName: string; cordName: string }[]
  const rows = (game.snap?.[key] ?? []) as { name?: string; x: number; y: number; color?: string; text?: string; clothName?: string; scentName?: string; offerName?: string; twigName?: string; sheetName?: string; bowlName?: string; mashName?: string; sieveName?: string; motifName?: string; glazeName?: string; pairName?: string; faceName?: string; chartName?: string; mugName?: string; bloomName?: string; canopyName?: string; cakeName?: string; candyName?: string; cordName?: string }[]
  return rows.map((row, index) => {
    const world = worldOf(mapId.value, Number(row.x) || 0, Number(row.y) || 0)
    return {
      key: `${key}:${index}:${row.name || ''}`,
      name: String(row.name || ''),
      wx: world.x,
      wy: world.y,
      color: String(row.color || ''),
      text: String(row.text || ''),
      clothName: String(row.clothName || ''),
      scentName: String(row.scentName || ''),
      offerName: String(row.offerName || ''),
      twigName: String(row.twigName || ''),
      sheetName: String(row.sheetName || ''),
      bowlName: String(row.bowlName || ''),
      mashName: String(row.mashName || ''),
      sieveName: String(row.sieveName || ''),
      motifName: String(row.motifName || ''),
      glazeName: String(row.glazeName || ''),
      pairName: String(row.pairName || ''),
      drillName: String(row.drillName || ''),
      faceName: String(row.faceName || ''),
      chartName: String(row.chartName || ''),
      mugName: String(row.mugName || ''),
      bloomName: String(row.bloomName || ''),
      canopyName: String(row.canopyName || ''),
      cakeName: String(row.cakeName || ''),
      candyName: String(row.candyName || ''),
      cordName: String(row.cordName || ''),
    }
  })
}
const yardSweeps = computed(() => townMarks('sweeps'))
const yardLinens = computed(() => townMarks('linens'))
const yardPapers = computed(() => townMarks('slips'))
const yardPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const yard = game.profile?.yard
  if (!yard) return []
  const specs = [
    { kind: 'sweep', label: '阶', title: '西南石阶', spot: yard.sweep?.spot },
    { kind: 'linen', label: '巾', title: '东北晾绳', spot: yard.linen?.spot },
    { kind: 'well', label: '井', title: '西街井台', spot: yard.well?.spot },
    { kind: 'slip', label: '笺', title: '东南墙笺', spot: yard.slip?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 72) }]
  })
})
function stepYard(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'sweep') {
    void game.act('/api/sweep')
    return
  }
  if (pin.kind === 'well') {
    void game.act('/api/well')
    return
  }
  if (pin.kind === 'linen') {
    void game.act('/api/linen', { id: 'plain' })
    return
  }
  void game.act('/api/slip', { id: 'open' })
}
const nicheSticks = computed(() => townMarks('scents'))
const nichePlates = computed(() => townMarks('offers'))
const nichePins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const niche = game.profile?.niche
  if (!niche) return []
  const specs = [
    { kind: 'scent', label: '香', title: '镇北香案', spot: niche.scent?.spot },
    { kind: 'bell', label: '铃', title: '镇北铃柱', spot: niche.bell?.spot },
    { kind: 'offer', label: '供', title: '镇北供案', spot: niche.offer?.spot },
    { kind: 'greet', label: '安', title: '镇北安位', spot: niche.greet?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 52) }]
  })
})
function stepNiche(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'scent') {
    void game.act('/api/scent', { id: 'plain' })
    return
  }
  if (pin.kind === 'bell') {
    void game.act('/api/bell')
    return
  }
  if (pin.kind === 'offer') {
    void game.act('/api/offer', { id: 'plum' })
    return
  }
  void game.act('/api/greet', { id: 'still' })
}
const bedMounds = computed(() => townMarks('soils'))
const bedTwigs = computed(() => townMarks('twigs'))
const bedPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const bed = game.profile?.bed
  if (!bed) return []
  const specs = [
    { kind: 'soil', label: '土', title: '西圃土畦', spot: bed.soil?.spot },
    { kind: 'twig', label: '枝', title: '西圃枝畦', spot: bed.twig?.spot },
    { kind: 'leaf', label: '叶', title: '西圃叶畦', spot: bed.leaf?.spot },
    { kind: 'plot', label: '圃', title: '西圃圃边', spot: bed.plot?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 56) }]
  })
})
function stepBed(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'soil') {
    void game.act('/api/soil')
    return
  }
  if (pin.kind === 'twig') {
    void game.act('/api/twig', { id: 'rush' })
    return
  }
  if (pin.kind === 'leaf') {
    void game.act('/api/leaf')
    return
  }
  void game.act('/api/bed', { id: 'still' })
}
const hallInks = computed(() => townMarks('inks'))
const hallSheets = computed(() => townMarks('sheets'))
const hallPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const hall = game.profile?.hall
  if (!hall) return []
  const specs = [
    { kind: 'ink', label: '墨', title: '东塾墨案', spot: hall.ink?.spot },
    { kind: 'sheet', label: '纸', title: '东塾纸案', spot: hall.sheet?.spot },
    { kind: 'desk', label: '案', title: '东塾书案', spot: hall.desk?.spot },
    { kind: 'say', label: '句', title: '东塾句位', spot: hall.say?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 56) }]
  })
})
const hallDesk = computed(() => hallPins.value.find((pin) => pin.kind === 'desk') || null)
function stepHall(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'ink') {
    void game.act('/api/ink')
    return
  }
  if (pin.kind === 'sheet') {
    void game.act('/api/sheet', { id: 'bare' })
    return
  }
  if (pin.kind === 'desk') {
    void game.act('/api/desk')
    return
  }
  void game.act('/api/say', { id: 'still' })
}
const stoveWoods = computed(() => townMarks('woods'))
const stoveBowls = computed(() => townMarks('bowls'))
const stovePins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const stove = game.profile?.stove
  if (!stove) return []
  const specs = [
    { kind: 'wood', label: '柴', title: '南灶柴架', spot: stove.wood?.spot },
    { kind: 'bowl', label: '粥', title: '南灶粥案', spot: stove.bowl?.spot },
    { kind: 'soot', label: '灶', title: '南灶灶台', spot: stove.soot?.spot },
    { kind: 'kin', label: '火', title: '南灶问位', spot: stove.kin?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 56) }]
  })
})
const stoveSoot = computed(() => stovePins.value.find((pin) => pin.kind === 'soot') || null)
function stepStove(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'wood') {
    void game.act('/api/wood')
    return
  }
  if (pin.kind === 'bowl') {
    void game.act('/api/bowl', { id: 'clear' })
    return
  }
  if (pin.kind === 'soot') {
    void game.act('/api/soot')
    return
  }
  void game.act('/api/stove', { id: 'still' })
}
const cribHays = computed(() => townMarks('hays'))
const cribMashes = computed(() => townMarks('mashes'))
const cribPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const crib = game.profile?.crib
  if (!crib) return []
  const specs = [
    { kind: 'hay', label: '料', title: '槽棚料架', spot: crib.hay?.spot },
    { kind: 'mash', label: '草', title: '槽棚料案', spot: crib.mash?.spot },
    { kind: 'trough', label: '槽', title: '槽棚槽台', spot: crib.trough?.spot },
    { kind: 'oat', label: '秣', title: '槽棚问位', spot: crib.oat?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 56) }]
  })
})
const cribTrough = computed(() => cribPins.value.find((pin) => pin.kind === 'trough') || null)
function stepCrib(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'hay') {
    void game.act('/api/hay')
    return
  }
  if (pin.kind === 'mash') {
    void game.act('/api/mash', { id: 'dry' })
    return
  }
  if (pin.kind === 'trough') {
    void game.act('/api/trough')
    return
  }
  void game.act('/api/oat', { id: 'still' })
}
const millGrinds = computed(() => townMarks('grinds'))
const millSieves = computed(() => townMarks('sieves'))
const millPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const mill = game.profile?.mill
  if (!mill) return []
  const specs = [
    { kind: 'grind', label: '磨', title: '磨坊磨盘', spot: mill.grind?.spot },
    { kind: 'sieve', label: '箩', title: '磨坊箩案', spot: mill.sieve?.spot },
    { kind: 'quern', label: '粉', title: '磨坊磨台', spot: mill.quern?.spot },
    { kind: 'ask', label: '碾', title: '磨坊问位', spot: mill.ask?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 52) }]
  })
})
const millStone = computed(() => millPins.value.find((pin) => pin.kind === 'grind') || null)
function stepMill(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'grind') {
    void game.act('/api/grind')
    return
  }
  if (pin.kind === 'sieve') {
    void game.act('/api/sieve', { id: 'qiao' })
    return
  }
  if (pin.kind === 'quern') {
    void game.act('/api/quern')
    return
  }
  void game.act('/api/mill', { id: 'still' })
}
const loomNeedles = computed(() => townMarks('needles'))
const loomMotifs = computed(() => townMarks('motifs'))
const loomPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const loom = game.profile?.loom
  if (!loom) return []
  const specs = [
    { kind: 'needle', label: '针', title: '绣棚针架', spot: loom.needle?.spot },
    { kind: 'motif', label: '纹', title: '绣棚纹案', spot: loom.motif?.spot },
    { kind: 'frame', label: '架', title: '绣棚绣架', spot: loom.frame?.spot },
    { kind: 'ask', label: '绣', title: '绣棚问位', spot: loom.ask?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 52) }]
  })
})
const loomFrame = computed(() => loomPins.value.find((pin) => pin.kind === 'frame') || null)
function stepLoom(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'needle') {
    void game.act('/api/needle')
    return
  }
  if (pin.kind === 'motif') {
    void game.act('/api/motif', { id: 'yun' })
    return
  }
  if (pin.kind === 'frame') {
    void game.act('/api/frame')
    return
  }
  void game.act('/api/loom', { id: 'still' })
}
const kilnBlanks = computed(() => townMarks('blanks'))
const kilnGlazes = computed(() => townMarks('glazes'))
const kilnPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const kiln = game.profile?.kiln
  if (!kiln) return []
  const specs = [
    { kind: 'blank', label: '坯', title: '窑棚坯架', spot: kiln.blank?.spot },
    { kind: 'glaze', label: '釉', title: '窑棚釉案', spot: kiln.glaze?.spot },
    { kind: 'wheel', label: '轮', title: '窑棚轮台', spot: kiln.wheel?.spot },
    { kind: 'ask', label: '窑', title: '窑棚问位', spot: kiln.ask?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 52) }]
  })
})
const kilnWheel = computed(() => kilnPins.value.find((pin) => pin.kind === 'wheel') || null)
function stepKiln(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'blank') {
    void game.act('/api/blank')
    return
  }
  if (pin.kind === 'glaze') {
    void game.act('/api/glaze', { id: 'qing' })
    return
  }
  if (pin.kind === 'wheel') {
    void game.act('/api/wheel')
    return
  }
  void game.act('/api/kiln', { id: 'still' })
}
const ridgeBrews = computed(() => townMarks('brews'))
const ridgeNests = computed(() => townMarks('nests'))
const ridgePins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const ridge = game.profile?.ridge
  if (!ridge) return []
  const specs = [
    { kind: 'brew', label: '药', title: '北坪药臼', spot: ridge.brew?.spot },
    { kind: 'pair', label: '宠', title: '北坪宠窝', spot: ridge.pair?.spot },
    { kind: 'anvil', label: '砧', title: '北坪砧台', spot: ridge.anvil?.spot },
    { kind: 'ask', label: '金', title: '北坪问位', spot: ridge.ask?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})
const ridgeAnvil = computed(() => ridgePins.value.find((pin) => pin.kind === 'anvil') || null)
function stepRidge(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'brew') {
    void game.act('/api/brew')
    return
  }
  if (pin.kind === 'pair') {
    void game.act('/api/pair', { id: 'beside' })
    return
  }
  if (pin.kind === 'anvil') {
    void game.act('/api/anvil')
    return
  }
  void game.act('/api/gilt', { id: 'still' })
}
const schoolSeats = computed(() => townMarks('seats'))
const schoolDrills = computed(() => townMarks('drills'))
const schoolPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const school = game.profile?.school
  if (!school) return []
  const specs = [
    { kind: 'seat', label: '师', title: '师席拜师', spot: school.seat?.spot },
    { kind: 'drill', label: '技', title: '师门技能', spot: school.drill?.spot },
    { kind: 'errand', label: '事', title: '师门任务', spot: school.errand?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})
const schoolMat = computed(() => schoolPins.value.find((pin) => pin.kind === 'seat') || null)
function stepSchool(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'seat') {
    void game.act('/api/seat')
    return
  }
  if (pin.kind === 'drill') {
    void game.act('/api/drill', { id: 'breath' })
    return
  }
  const errand = game.profile?.school?.errand
  if (!errand?.today) {
    void game.act('/api/errand', { id: 'sweep', act: 'take' })
    return
  }
  void game.act('/api/errand', { id: errand.id || 'sweep', act: 'hand' })
}
const kiteLifts = computed(() => townMarks('lifts'))
const kiteFaces = computed(() => townMarks('faces'))
const kitePins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const kite = game.profile?.kite
  if (!kite) return []
  const specs = [
    { kind: 'lift', label: '鸢', title: '鸢场鸢架', spot: kite.lift?.spot },
    { kind: 'face', label: '面', title: '鸢场鸢案', spot: kite.face?.spot },
    { kind: 'reel', label: '轴', title: '鸢场线轴', spot: kite.reel?.spot },
    { kind: 'ask', label: '翔', title: '鸢场问位', spot: kite.ask?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})
const kiteReel = computed(() => kitePins.value.find((pin) => pin.kind === 'reel') || null)
function stepKite(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'lift') {
    void game.act('/api/lift')
    return
  }
  if (pin.kind === 'face') {
    void game.act('/api/face', { id: 'yan' })
    return
  }
  if (pin.kind === 'reel') {
    void game.act('/api/reel')
    return
  }
  void game.act('/api/kite', { id: 'still' })
}
const starGazes = computed(() => townMarks('gazes'))
const starCharts = computed(() => townMarks('charts'))
const starPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const star = game.profile?.star
  if (!star) return []
  const specs = [
    { kind: 'gaze', label: '望', title: '星台望台', spot: star.gaze?.spot },
    { kind: 'chart', label: '图', title: '星台图架', spot: star.chart?.spot },
    { kind: 'wipe', label: '台', title: '星台石台', spot: star.wipe?.spot },
    { kind: 'ask', label: '星', title: '星台问位', spot: star.ask?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})
const starDeck = computed(() => starPins.value.find((pin) => pin.kind === 'wipe') || null)
function stepStar(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'gaze') {
    void game.act('/api/gaze')
    return
  }
  if (pin.kind === 'chart') {
    void game.act('/api/chart', { id: 'sparse' })
    return
  }
  if (pin.kind === 'wipe') {
    void game.act('/api/wipe')
    return
  }
  void game.act('/api/star', { id: 'still' })
}
const wineWarms = computed(() => townMarks('warms'))
const wineMugs = computed(() => townMarks('mugs'))
const winePins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const wine = game.profile?.wine
  if (!wine) return []
  const specs = [
    { kind: 'warm', label: '温', title: '酒肆酒炉', spot: wine.warm?.spot },
    { kind: 'mug', label: '杯', title: '酒肆杯架', spot: wine.mug?.spot },
    { kind: 'slab', label: '桌', title: '酒肆酒桌', spot: wine.slab?.spot },
    { kind: 'ask', label: '酒', title: '酒肆问位', spot: wine.ask?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})
const wineDeck = computed(() => winePins.value.find((pin) => pin.kind === 'slab') || null)
function stepWine(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'warm') {
    void game.act('/api/warm')
    return
  }
  if (pin.kind === 'mug') {
    void game.act('/api/mug', { id: 'clay' })
    return
  }
  if (pin.kind === 'slab') {
    void game.act('/api/slab')
    return
  }
  void game.act('/api/wine', { id: 'still' })
}
const fanSpreads = computed(() => townMarks('spreads'))
const fanVanes = computed(() => townMarks('vanes'))
const fanPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const fan = game.profile?.fan
  if (!fan) return []
  const specs = [
    { kind: 'spread', label: '开', title: '扇庄扇架', spot: fan.spread?.spot },
    { kind: 'vane', label: '面', title: '扇庄面案', spot: fan.vane?.spot },
    { kind: 'swish', label: '拂', title: '扇庄扇台', spot: fan.swish?.spot },
    { kind: 'ask', label: '扇', title: '扇庄问位', spot: fan.ask?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})
const fanDeck = computed(() => fanPins.value.find((pin) => pin.kind === 'swish') || null)
function stepFan(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'spread') {
    void game.act('/api/spread')
    return
  }
  if (pin.kind === 'vane') {
    void game.act('/api/vane', { id: 'bamboo' })
    return
  }
  if (pin.kind === 'swish') {
    void game.act('/api/swish')
    return
  }
  void game.act('/api/fan', { id: 'still' })
}
const floraArranges = computed(() => townMarks('arranges'))
const floraBlooms = computed(() => townMarks('blooms'))
const floraPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const flora = game.profile?.flora
  if (!flora) return []
  const specs = [
    { kind: 'arrange', label: '插', title: '花铺花架', spot: flora.arrange?.spot },
    { kind: 'bloom', label: '花', title: '花铺花案', spot: flora.bloom?.spot },
    { kind: 'vase', label: '瓶', title: '花铺瓶台', spot: flora.vase?.spot },
    { kind: 'ask', label: '问', title: '花铺问位', spot: flora.ask?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})
const floraDeck = computed(() => floraPins.value.find((pin) => pin.kind === 'vase') || null)
function stepFlora(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'arrange') {
    void game.act('/api/arrange')
    return
  }
  if (pin.kind === 'bloom') {
    void game.act('/api/bloom', { id: 'orchid' })
    return
  }
  if (pin.kind === 'vase') {
    void game.act('/api/vase')
    return
  }
  void game.act('/api/flora', { id: 'still' })
}
const parasolHoists = computed(() => townMarks('hoists'))
const parasolCanopies = computed(() => townMarks('canopies'))
const parasolPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const parasol = game.profile?.parasol
  if (!parasol) return []
  const specs = [
    { kind: 'hoist', label: '撑', title: '伞铺伞架', spot: parasol.hoist?.spot },
    { kind: 'canopy', label: '伞', title: '伞铺伞案', spot: parasol.canopy?.spot },
    { kind: 'whisk', label: '拂', title: '伞铺伞台', spot: parasol.whisk?.spot },
    { kind: 'ask', label: '问', title: '伞铺问位', spot: parasol.ask?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})
const parasolDeck = computed(() => parasolPins.value.find((pin) => pin.kind === 'whisk') || null)
function stepParasol(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'hoist') {
    void game.act('/api/hoist')
    return
  }
  if (pin.kind === 'canopy') {
    void game.act('/api/canopy', { id: 'oil' })
    return
  }
  if (pin.kind === 'whisk') {
    void game.act('/api/whisk')
    return
  }
  void game.act('/api/parasol', { id: 'still' })
}
const pastrySteams = computed(() => townMarks('steams'))
const pastryCakes = computed(() => townMarks('cakes'))
const pastryPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const pastry = game.profile?.pastry
  if (!pastry) return []
  const specs = [
    { kind: 'steam', label: '蒸', title: '糕饼铺糕笼', spot: pastry.steam?.spot },
    { kind: 'cake', label: '糕', title: '糕饼铺糕案', spot: pastry.cake?.spot },
    { kind: 'tray', label: '屉', title: '糕饼铺屉台', spot: pastry.tray?.spot },
    { kind: 'ask', label: '问', title: '糕饼铺问位', spot: pastry.ask?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})
const pastryDeck = computed(() => pastryPins.value.find((pin) => pin.kind === 'tray') || null)
function stepPastry(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'steam') {
    void game.act('/api/steam')
    return
  }
  if (pin.kind === 'cake') {
    void game.act('/api/cake', { id: 'sugar' })
    return
  }
  if (pin.kind === 'tray') {
    void game.act('/api/tray')
    return
  }
  void game.act('/api/pastry', { id: 'still' })
}
const sugarPaints = computed(() => townMarks('paints'))
const sugarCandies = computed(() => townMarks('candies'))
const sugarPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const sugar = game.profile?.sugar
  if (!sugar) return []
  const specs = [
    { kind: 'paint', label: '画', title: '糖画摊糖锅', spot: sugar.paint?.spot },
    { kind: 'candy', label: '糖', title: '糖画摊糖案', spot: sugar.candy?.spot },
    { kind: 'plank', label: '板', title: '糖画摊糖板', spot: sugar.plank?.spot },
    { kind: 'ask', label: '问', title: '糖画摊问位', spot: sugar.ask?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})
const sugarDeck = computed(() => sugarPins.value.find((pin) => pin.kind === 'plank') || null)
function stepSugar(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'paint') {
    void game.act('/api/paint')
    return
  }
  if (pin.kind === 'candy') {
    void game.act('/api/candy', { id: 'dragon' })
    return
  }
  if (pin.kind === 'plank') {
    void game.act('/api/plank')
    return
  }
  void game.act('/api/sugar', { id: 'still' })
}
const knotBraids = computed(() => townMarks('braids'))
const knotCords = computed(() => townMarks('cords'))
const knotPins = computed(() => {
  if (mapId.value !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const knot = game.profile?.knot
  if (!knot) return []
  const specs = [
    { kind: 'braid', label: '编', title: '彩结摊结架', spot: knot.braid?.spot },
    { kind: 'cord', label: '结', title: '彩结摊结案', spot: knot.cord?.spot },
    { kind: 'fray', label: '拂', title: '彩结摊结台', spot: knot.fray?.spot },
    { kind: 'ask', label: '问', title: '彩结摊问位', spot: knot.ask?.spot },
  ]
  return specs.flatMap((spec) => {
    const spot = spec.spot as { x?: number; y?: number; near?: number } | undefined
    if (!spot) return []
    const x = Number(spot.x) || 0
    const y = Number(spot.y) || 0
    const world = worldOf(mapId.value, x, y)
    const dx = Number(self.value.x) - x
    const dy = Number(self.value.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})
const knotDeck = computed(() => knotPins.value.find((pin) => pin.kind === 'fray') || null)
function stepKnot(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'braid') {
    void game.act('/api/braid')
    return
  }
  if (pin.kind === 'cord') {
    void game.act('/api/cord', { id: 'panchang' })
    return
  }
  if (pin.kind === 'fray') {
    void game.act('/api/fray')
    return
  }
  void game.act('/api/knot', { id: 'still' })
}
function bedPin(mark: { wx: number; wy: number }, index: number) {
  return {
    ...pinWorld(mark.wx, mark.wy),
    marginLeft: `${6 + (index % 3) * 12}px`,
    marginTop: `${-18 - (index % 2) * 8}px`,
  }
}
function nichePin(mark: { wx: number; wy: number }, index: number) {
  return {
    ...pinWorld(mark.wx, mark.wy),
    marginLeft: `${4 + (index % 3) * 10}px`,
    marginTop: `${-30 - (index % 2) * 6}px`,
  }
}
function birdPin(bird: { wx: number; wy: number }, index: number) {
  return {
    ...pinWorld(bird.wx, bird.wy),
    marginLeft: `${18 + (index % 4) * 16}px`,
    marginTop: `${-20 - (index % 2) * 10}px`,
  }
}
const selfTrail = computed(() => String(game.snap?.self?.trail || ''))
const emoteLabel = (id: string) => {
  const row = (game.config?.emotes ?? game.profile?.emotes ?? []).find((item: { id: string; name: string }) => item.id === id)
  return row?.name || ''
}
const mountId = computed(() => String(game.snap?.self?.mount || game.profile?.mount || ''))
const wornTitle = computed(() => String(game.snap?.self?.title || game.profile?.titleName || ''))

const selfWatch = new MarkWatch()
const peerWatches = new Map<string, MarkWatch>()
const selfRecency = useVueRef(new Map<string, number>())
const peerRecency = useVueRef<Record<string, Map<string, number>>>({})
watch(() => game.snap?.self, (actor) => {
  selfRecency.value = new Map(selfWatch.observe((actor ?? {}) as Record<string, unknown>))
}, { immediate: true })
watch(people, (list) => {
  const next: Record<string, Map<string, number>> = {}
  const seen = new Set<string>()
  for (const person of list) {
    const id = String(person.id)
    seen.add(id)
    let watch = peerWatches.get(id)
    if (!watch) {
      watch = new MarkWatch()
      peerWatches.set(id, watch)
    }
    next[id] = new Map(watch.observe(person as Record<string, unknown>))
  }
  for (const id of [...peerWatches.keys()]) {
    if (!seen.has(id)) peerWatches.delete(id)
  }
  peerRecency.value = next
}, { immediate: true })
watch(afar, (list) => {
  const next = { ...peerRecency.value }
  for (const mark of list) {
    if (mark.kind !== 'player') continue
    const id = 'afar:' + String(mark.id)
    let watch = peerWatches.get(id)
    if (!watch) {
      watch = new MarkWatch()
      peerWatches.set(id, watch)
    }
    next[id] = new Map(watch.observe(mark as Record<string, unknown>))
  }
  peerRecency.value = next
}, { immediate: true })

function packMarks(actor: Record<string, unknown> | null | undefined, recency?: Map<string, number> | null) {
  return pickVisibleMarks(marksFromActor(actor), recency)
}
function layoutForActor(actorX: number, actorY: number, slotCount: number, mounted: boolean, titled: boolean): MarkLayout {
  const box = estimateActorBox({ actorX, actorY, mounted, titled })
  return layoutActionMarks({
    sceneW: view.value.w,
    sceneH: view.value.h,
    actorX,
    actorY,
    nameplateTop: box.nameplateTop,
    nameplateBottom: box.nameplateBottom,
    figureBottom: box.figureBottom,
    slotCount,
  })
}

const selfMarkPack = computed(() => packMarks((game.snap?.self ?? {}) as Record<string, unknown>, selfRecency.value))
const selfMarkLayout = computed(() => {
  const point = worldToScreen(frame.value, selfWorld.value.x, selfWorld.value.y)
  const slots = selfMarkPack.value.shown.length + (selfMarkPack.value.extra ? 1 : 0)
  return layoutForActor(point.x, point.y, slots, !!mountId.value, !!wornTitle.value)
})
const selfMarkLift = computed(() => markStackLift(selfMarkLayout.value))
const peerMarkPacks = computed(() => {
  const out: Record<string, { shown: ReturnType<typeof packMarks>['shown']; extra: number; layout: MarkLayout; lift: number }> = {}
  for (const spot of laidMarks.value) {
    if (spot.kind !== 'player') continue
    const recency = peerRecency.value[String(spot.id)] || peerRecency.value[spot.key]
    const pack = packMarks(spot as unknown as Record<string, unknown>, recency)
    const slots = pack.shown.length + (pack.extra ? 1 : 0)
    const layout = layoutForActor(spot.x, spot.y, slots, !!spot.mount, !!spot.title)
    out[spot.key] = { shown: pack.shown, extra: pack.extra, layout, lift: markStackLift(layout) }
  }
  return out
})
function peerMarks(key: string) {
  return peerMarkPacks.value[key] ?? { shown: [], extra: 0, layout: layoutForActor(0, 0, 0, false, false), lift: 0 }
}

/** 怪物和旁边的旅人走路时换朝向。自己仍看点击后的位移。 */
const gait = useGait(() => {
  const list: { id: string; x: number; y: number }[] = []
  for (const pack of packs.value) list.push({ id: pack.templateId, x: pack.x, y: pack.y })
  for (const person of people.value) list.push({ id: String(person.id), x: Number(person.x), y: Number(person.y) })
  return list
})
function tintOf(id?: string) {
  if (!id) return undefined
  return game.config?.monsters?.find((item: { id: string; tint?: string }) => item.id === id)?.tint as string | undefined
}
function actorLook(spot: Spot) {
  if (spot.kind === 'npc' && spot.npc) return lookForNpc(spot.npc.id, spot.npc.title, spot.npc.panels)
  if (spot.kind === 'player') return lookForTraveler(spot.id || spot.name, spot.weapon, paletteOf(spot.dye, dyeRows.value), sashOf(spot.sash, sashRows.value))
  return lookForMonster(spot.templateId || '', spot.role, tintOf(spot.templateId))
}
function actorFace(spot: Spot): Face {
  const key = spot.kind === 'player' ? spot.id || '' : spot.templateId || spot.key
  return gait.value[key]?.face || (spot.kind === 'npc' ? 'down' : 'right')
}
function actorStep(spot: Spot) {
  const key = spot.kind === 'player' ? spot.id || '' : spot.templateId || spot.key
  return Boolean(gait.value[key]?.step)
}
function figured(kind: string) {
  return kind === 'npc' || kind === 'pack' || kind === 'monster' || kind === 'player'
}

const configOf = (id: string) => game.config?.maps?.find((item: { id: string }) => item.id === id)

interface Spot {
  key: string
  kind: string
  name: string
  wx: number
  wy: number
  x: number
  y: number
  mapId: string
  badge: string
  id?: string
  focus?: string
  stallId?: string
  sign?: string
  count?: number
  npc?: { id: string; name: string; title?: string; panels?: string[] }
  templateId?: string
  role?: string
  weapon?: string
  mount?: string
  title?: string
  dye?: string
  sash?: string
  emote?: string
  tea?: string
  qin?: string
  board?: string
  eave?: string
  sweep?: string
  linen?: string
  well?: string
  slip?: string
  scent?: string
  bell?: string
  offer?: string
  greet?: string
  soil?: string
  twig?: string
  leaf?: string
  plot?: string
  ink?: string
  sheet?: string
  desk?: string
  say?: string
  wood?: string
  bowl?: string
  soot?: string
  kin?: string
  hay?: string
  mash?: string
  trough?: string
  oat?: string
  grind?: string
  sieve?: string
  quern?: string
  mill?: string
  needle?: string
  motif?: string
  frame?: string
  loom?: string
  blank?: string
  glaze?: string
  wheel?: string
  kiln?: string
  brew?: string
  pair?: string
  anvil?: string
  gilt?: string
  seat?: string
  drill?: string
  errand?: string
  lift?: string
  face?: string
  reel?: string
  kite?: string
  gaze?: string
  chart?: string
  wipe?: string
  star?: string
  warm?: string
  mug?: string
  slab?: string
  wine?: string
  spread?: string
  vane?: string
  swish?: string
  fan?: string
  arrange?: string
  bloom?: string
  vase?: string
  flora?: string
  hoist?: string
  canopy?: string
  whisk?: string
  parasol?: string
  steam?: string
  cake?: string
  tray?: string
  pastry?: string
  paint?: string
  candy?: string
  plank?: string
  sugar?: string
  braid?: string
  cord?: string
  fray?: string
  knot?: string
  trail?: string
}

/** 名字牌左侧的小标：等级、职责或类型，不另占一行。 */
function roleBadge(role: string | undefined, templateId: string) {
  const row = game.config?.monsters?.find((item: { id: string; level?: number }) => item.id === templateId)
  const level = row?.level ? String(row.level) : ''
  if (role === 'boss') return level ? `首${level}` : '首'
  if (role === 'elite') return level ? `精${level}` : '精'
  if (role === 'world') return level ? `稀${level}` : '稀'
  return level || '怪'
}
function shortTitle(title?: string) {
  const text = String(title || '').trim()
  if (!text) return '人'
  return [...text].slice(0, 2).join('')
}
function plateBadge(kind: string, extra: { role?: string; templateId?: string; level?: unknown; title?: string }) {
  if (kind === 'portal') return '门'
  if (kind === 'node') return '采'
  if (kind === 'stall') return '摊'
  if (kind === 'npc') return shortTitle(extra.title)
  if (kind === 'player') return extra.level ? String(extra.level) : '旅'
  if (kind === 'pack' || kind === 'monster') return roleBadge(extra.role, extra.templateId || '')
  return ''
}

const spots = computed<Spot[]>(() => {
  const list: Spot[] = []
  const add = (spot: Spot) => {
    if (onScreen(spot.wx, spot.wy)) list.push(spot)
  }
  for (const chunk of chunks.value) {
    const cfg = configOf(chunk.id)
    if (!cfg) continue
    for (const portal of cfg.portals ?? []) {
      const world = worldOf(chunk.id, portal.x, portal.y)
      add({ key: chunk.id === mapId.value ? `p:${portal.label}` : `p:${chunk.id}:${portal.label}`, kind: 'portal', name: portal.label, badge: '门', wx: world.x, wy: world.y, x: portal.x, y: portal.y, mapId: chunk.id, focus: portalFocus(portal.x, portal.y) })
    }
    for (const node of cfg.nodes ?? []) {
      const world = worldOf(chunk.id, node.x, node.y)
      add({ key: node.id, kind: 'node', name: node.name, badge: '采', wx: world.x, wy: world.y, x: node.x, y: node.y, mapId: chunk.id, focus: nodeFocus(node.id) })
    }
  }
  for (const npc of game.config?.npcs ?? []) {
    if (!chunks.value.some((chunk) => chunk.id === npc.mapId)) continue
    const world = worldOf(npc.mapId, npc.x, npc.y)
    add({ key: npc.id, kind: 'npc', name: npc.name, badge: shortTitle(npc.title), wx: world.x, wy: world.y, x: npc.x, y: npc.y, mapId: npc.mapId, focus: npcFocus(npc.id), npc })
  }
  for (const pack of packs.value) {
    const world = worldOf(mapId.value, pack.x, pack.y)
    add({ key: pack.templateId, kind: 'pack', name: pack.name, badge: roleBadge(pack.role, pack.templateId), wx: world.x, wy: world.y, x: pack.x, y: pack.y, mapId: mapId.value, id: pack.id, count: pack.count, templateId: pack.templateId, role: pack.role })
  }
  for (const person of people.value) {
    const world = person.worldX != null ? { x: Number(person.worldX), y: Number(person.worldY) } : worldOf(mapId.value, person.x, person.y)
    add({ key: 'who:' + person.id, kind: 'player', name: person.name, badge: person.level ? String(person.level) : '旅', wx: world.x, wy: world.y, x: person.x, y: person.y, mapId: mapId.value, id: person.id, weapon: person.templateId, mount: person.mount || '', dye: person.dye || '', sash: person.sash || '', emote: person.emote || '', tea: person.tea || '', qin: person.qin || '', board: person.board || '', eave: person.eave || '', sweep: person.sweep || '', linen: person.linen || '', well: person.well || '', slip: person.slip || '', scent: person.scent || '', bell: person.bell || '', offer: person.offer || '', greet: person.greet || '', soil: person.soil || '', twig: person.twig || '', leaf: person.leaf || '', plot: person.plot || '', ink: person.ink || '', sheet: person.sheet || '', desk: person.desk || '', say: person.say || '', wood: person.wood || '', bowl: person.bowl || '', soot: person.soot || '', kin: person.kin || '', hay: person.hay || '', mash: person.mash || '', trough: person.trough || '', oat: person.oat || '', grind: person.grind || '', sieve: person.sieve || '', quern: person.quern || '', mill: person.mill || '', needle: person.needle || '', motif: person.motif || '', frame: person.frame || '', loom: person.loom || '', blank: person.blank || '', glaze: person.glaze || '', wheel: person.wheel || '', kiln: person.kiln || '', brew: person.brew || '', pair: person.pair || '', anvil: person.anvil || '', gilt: person.gilt || '', seat: person.seat || '', drill: person.drill || '', errand: person.errand || '', lift: person.lift || '', face: person.face || '', reel: person.reel || '', kite: person.kite || '', gaze: person.gaze || '', chart: person.chart || '', wipe: person.wipe || '', star: person.star || '', ...copyActionFields(person as Record<string, unknown>), trail: person.trail || '', title: person.title || '' })
  }
  for (const stall of stalls.value) {
    const world = stall.worldX != null ? { x: Number(stall.worldX), y: Number(stall.worldY) } : worldOf(mapId.value, stall.x, stall.y)
    add({ key: stall.id, kind: 'stall', name: stall.name, badge: '摊', wx: world.x, wy: world.y, x: stall.x, y: stall.y, mapId: mapId.value, stallId: stall.stallId, sign: stall.sign || '' })
  }
  for (const mark of afar.value) {
    const world = mark.worldX != null ? { x: Number(mark.worldX), y: Number(mark.worldY) } : worldOf(mark.mapId, mark.x, mark.y)
    add({ key: 'afar:' + mark.id, kind: mark.kind, name: mark.name, badge: plateBadge(mark.kind, mark), wx: world.x, wy: world.y, x: mark.x, y: mark.y, mapId: mark.mapId, id: mark.id, stallId: mark.stallId, sign: mark.sign || '', templateId: mark.templateId, role: mark.role, weapon: mark.kind === 'player' ? mark.templateId : undefined, mount: mark.mount || '', dye: mark.dye || '', sash: mark.sash || '', emote: mark.emote || '', tea: mark.tea || '', qin: mark.qin || '', board: mark.board || '', eave: mark.eave || '', sweep: mark.sweep || '', linen: mark.linen || '', well: mark.well || '', slip: mark.slip || '', scent: mark.scent || '', bell: mark.bell || '', offer: mark.offer || '', greet: mark.greet || '', soil: mark.soil || '', twig: mark.twig || '', leaf: mark.leaf || '', plot: mark.plot || '', ink: mark.ink || '', sheet: mark.sheet || '', desk: mark.desk || '', say: mark.say || '', wood: mark.wood || '', bowl: mark.bowl || '', soot: mark.soot || '', kin: mark.kin || '', hay: mark.hay || '', mash: mark.mash || '', trough: mark.trough || '', oat: mark.oat || '', grind: mark.grind || '', sieve: mark.sieve || '', quern: mark.quern || '', mill: mark.mill || '', needle: mark.needle || '', motif: mark.motif || '', frame: mark.frame || '', loom: mark.loom || '', blank: mark.blank || '', glaze: mark.glaze || '', wheel: mark.wheel || '', kiln: mark.kiln || '', brew: mark.brew || '', pair: mark.pair || '', anvil: mark.anvil || '', gilt: mark.gilt || '', seat: mark.seat || '', drill: mark.drill || '', errand: mark.errand || '', lift: mark.lift || '', face: mark.face || '', reel: mark.reel || '', kite: mark.kite || '', gaze: mark.gaze || '', chart: mark.chart || '', wipe: mark.wipe || '', star: mark.star || '', ...copyActionFields(mark as Record<string, unknown>), trail: mark.trail || '', title: mark.title || '' })
  }
  return list
})

const laidMarks = computed(() => {
  const marks = spots.value.map((spot) => ({ ...spot, ...worldToScreen(frame.value, spot.wx, spot.wy) }))
  for (let pass = 0; pass < 8; pass++) {
    for (let i = 0; i < marks.length; i++) {
      for (let j = i + 1; j < marks.length; j++) {
        const a = marks[i]!
        const b = marks[j]!
        let dx = b.x - a.x
        let dy = b.y - a.y
        const dist = Math.hypot(dx, dy) || 0.01
        const gap = figured(a.kind) && figured(b.kind) ? 50 : 36
        if (dist >= gap) continue
        const push = (gap - dist) / 2
        dx /= dist
        dy /= dist
        a.x -= dx * push
        a.y -= dy * push
        b.x += dx * push
        b.y += dy * push
      }
    }
  }
  for (const mark of marks) {
    mark.x = Math.min(frame.value.viewW - 8, Math.max(8, mark.x))
    mark.y = Math.min(frame.value.viewH - 8, Math.max(8, mark.y))
  }
  return marks
})
const laid = computed(() => {
  const at: Record<string, { left: string; top: string }> = {}
  for (const mark of laidMarks.value) {
    at[mark.key] = {
      left: `${mark.x}px`,
      top: `${mark.y}px`,
    }
  }
  return at
})

function at(key: string) {
  return laid.value[key] ?? { left: '50%', top: '50%' }
}
function markOf(npc: { id: string; name: string }) {
  return npcMark(npc, game.profile)
}
const hereId = computed(() => {
  let best = ''
  let bestDistance = 90
  for (const spot of spots.value) {
    if (spot.kind === 'pack' || spot.kind === 'player' || spot.kind === 'stall' || spot.kind === 'monster') continue
    const distance = Math.hypot(spot.wx - selfWorld.value.x, spot.wy - selfWorld.value.y)
    if (distance < bestDistance) {
      bestDistance = distance
      best = spot.key
    }
  }
  return best
})
const dest = computed(() => {
  const intent = game.intent
  if (!intent || intent.kind !== 'move') return null
  if (intent.worldX != null && intent.worldY != null && intent.mapId && intent.mapId !== mapId.value) return { x: intent.worldX, y: intent.worldY }
  const origin = hereChunk.value
  if (!origin) return null
  return { x: origin.originX + intent.x, y: origin.originY + intent.y }
})

const mini = computed(() => {
  const aspect = 148 / 98
  const width = frame.value.span * 1.15
  const height = width / aspect
  return { minX: frame.value.camX - width / 2, minY: frame.value.camY - height / 2, width, height }
})
function mm(wx: number, wy: number) {
  const box = mini.value
  return { left: `${((wx - box.minX) / box.width) * 100}%`, top: `${((wy - box.minY) / box.height) * 100}%` }
}
const servicePanels = ['shop', 'bank', 'travel', 'guild', 'craft']
/** 小地图标记不跟名字牌的屏幕裁剪走。门、镇上的事务、摊、任务和自己插的旗都画在镜头窗口里。 */
const pins = computed(() => {
  const list: { key: string; kind: string; wx: number; wy: number; name: string }[] = []
  for (const chunk of chunks.value) {
    const cfg = configOf(chunk.id)
    if (!cfg) continue
    for (const portal of cfg.portals ?? []) {
      const world = worldOf(chunk.id, portal.x, portal.y)
      list.push({ key: `gate:${chunk.id}:${portal.label}`, kind: 'portal', wx: world.x, wy: world.y, name: portal.label })
    }
  }
  for (const npc of game.config?.npcs ?? []) {
    if (!chunks.value.some((chunk) => chunk.id === npc.mapId)) continue
    const panels = npc.panels ?? []
    if (!panels.some((panel: string) => servicePanels.includes(panel))) continue
    const world = worldOf(npc.mapId, npc.x, npc.y)
    list.push({ key: `svc:${npc.id}`, kind: 'service', wx: world.x, wy: world.y, name: npc.name })
  }
  for (const stall of game.snap?.entities ?? []) {
    if (stall.kind !== 'stall') continue
    const map = stall.mapId || mapId.value
    const world = stall.worldX != null ? { x: Number(stall.worldX), y: Number(stall.worldY) } : worldOf(map, Number(stall.x), Number(stall.y))
    list.push({ key: `stall:${stall.id}`, kind: 'stall', wx: world.x, wy: world.y, name: stall.name || '摊' })
  }
  if (guide.value?.x != null && guide.value.y != null) {
    const world = worldOf(mapId.value, guide.value.x, guide.value.y)
    list.push({ key: 'goal', kind: 'goal', wx: world.x, wy: world.y, name: '任务' })
  }
  for (const mark of game.profile?.marks ?? []) {
    if (!chunks.value.some((chunk) => chunk.id === mark.mapId)) continue
    const world = worldOf(mark.mapId, Number(mark.x), Number(mark.y))
    list.push({ key: `flag:${mark.id}`, kind: 'flag', wx: world.x, wy: world.y, name: mark.name })
  }
  return list
})
function land(chunk: Chunk) {
  const box = mini.value
  return {
    left: `${((chunk.originX - box.minX) / box.width) * 100}%`,
    top: `${((chunk.originY - box.minY) / box.height) * 100}%`,
    width: `${(chunk.width / box.width) * 100}%`,
    height: `${(chunk.height / box.height) * 100}%`,
  }
}
function pinWorld(wx: number, wy: number) {
  const point = worldToScreen(frame.value, wx, wy)
  return { left: `${point.x}px`, top: `${point.y}px` }
}

function openSpot(spot: Spot) {
  const here = spot.mapId === mapId.value
  if (spot.kind === 'portal' || spot.kind === 'node' || spot.kind === 'npc') {
    if (here) game.go(spot.x, spot.y, 'interact', spot.focus)
    else game.goAcross(spot.wx, spot.wy, spot.mapId, 'interact', spot.focus)
    return
  }
  if (spot.kind === 'pack' || spot.kind === 'monster') {
    if (spot.id) game.fight(spot.id)
    return
  }
  if (spot.kind === 'player') {
    game.callName = spot.name
    void game.act('/api/trade/invite', { name: spot.name })
    return
  }
  if (spot.kind === 'stall') {
    game.stallFocus = spot.stallId || ''
    game.panel = 'stall'
  }
}

/** 队员看见队长的方向。朝队长走用原来的点地，不改步速。 */
const follow = computed(() => game.snap?.follow ?? null)

function walkToLeader() {
  const hint = follow.value
  if (!hint || hint.lead || !hint.same || !hint.far) return
  game.go(Number(hint.x), Number(hint.y))
}

/** 靠近本图的门时提示下一片。再近一点就改成按键提示。 */
const gateHint = computed(() => {
  let best: Spot | null = null
  let bestDistance = 220
  for (const spot of spots.value) {
    if (spot.kind !== 'portal' || spot.mapId !== mapId.value) continue
    const distance = Math.hypot(spot.wx - selfWorld.value.x, spot.wy - selfWorld.value.y)
    if (distance < bestDistance) {
      bestDistance = distance
      best = spot
    }
  }
  if (!best) return null
  return { name: best.name, close: bestDistance < 96 }
})

function walk(ev: ReactMouseEvent) {
  const target = ev.target as HTMLElement | null
  if (target?.closest('button')) return
  const el = board.value
  if (!el || !chunks.value.length) return
  const box = el.getBoundingClientRect()
  const localX = ev.clientX - box.left
  const localY = ev.clientY - box.top
  const world = screenToWorld(frame.value, localX, localY)
  const chunk = chunkAt(chunks.value, world.x, world.y, mapId.value)
  if (!chunk) return
  clickFx.value = { x: localX, y: localY, id: Date.now() }
  window.clearTimeout(timers.clickTimer)
  timers.clickTimer = window.setTimeout(() => {
    clickFx.value = null
  }, 460)
  if (chunk.id === mapId.value) game.go(world.x - chunk.originX, world.y - chunk.originY)
  else game.goAcross(world.x, world.y, chunk.id)
}

const floats = computed(() => {
  const origin = hereChunk.value
  return game.floats.map((hit) => {
    const world = origin ? worldOf(mapId.value, hit.x, hit.y) : { x: hit.x, y: hit.y }
    return { ...hit, wx: world.x, wy: world.y }
  })
})

  useMount(() => () => {
    timers.observer?.disconnect()
    window.clearTimeout(timers.clickTimer)
    window.clearTimeout(timers.veilTimer)
    window.clearTimeout(timers.castFxTimer)
  })

  return {
    game,
    boardBox,
    view: view.value,
    viewBox: view,
    clickFx: clickFx.value,
    casting: casting.value,
    timers,
    mapId: mapId.value,
    map: map.value,
    self: self.value,
    pet: pet.value,
    hpPct: hpPct.value,
    hpHurt: hpHurt.value,
    mpPct: mpPct.value,
    expPct: expPct.value,
    periodId: periodId.value,
    weatherId: weatherId.value,
    moteKind: moteKind.value,
    chunks: chunks.value,
    hereChunk: hereChunk.value,
    townKind: townKind.value,
    townDawn: townDawn.value,
    season: season.value,
    lakeLamps: lakeLamps.value,
    townLamps: townLamps.value,
    selfWorld: selfWorld.value,
    facing: facing.value,
    walking: walking.value,
    veilKey: veilKey.value,
    frame: frame.value,
    drawChunks: drawChunks.value,
    chunkBox,
    worldOf,
    onScreen,
    monsters: monsters.value,
    afar: afar.value,
    people: people.value,
    stalls: stalls.value,
    packs: packs.value,
    guide: guide.value,
    guideKey: guideKey.value,
    dyeRows: dyeRows.value,
    sashRows: sashRows.value,
    selfSash: selfSash.value,
    selfLook: selfLook.value,
    selfEmote: selfEmote.value,
    selfTea: selfTea.value,
    selfQin: selfQin.value,
    selfBoard: selfBoard.value,
    selfEave: selfEave.value,
    selfSweep: selfSweep.value,
    selfLinen: selfLinen.value,
    selfWell: selfWell.value,
    selfSlip: selfSlip.value,
    selfScent: selfScent.value,
    selfBell: selfBell.value,
    selfOffer: selfOffer.value,
    selfGreet: selfGreet.value,
    selfSoil: selfSoil.value,
    selfTwig: selfTwig.value,
    selfLeaf: selfLeaf.value,
    selfPlot: selfPlot.value,
    selfInk: selfInk.value,
    selfSheet: selfSheet.value,
    selfDesk: selfDesk.value,
    selfSay: selfSay.value,
    selfWood: selfWood.value,
    selfBowl: selfBowl.value,
    selfSoot: selfSoot.value,
    selfKin: selfKin.value,
    selfHay: selfHay.value,
    selfMash: selfMash.value,
    selfTrough: selfTrough.value,
    selfOat: selfOat.value,
    selfGrind: selfGrind.value,
    selfSieve: selfSieve.value,
    selfQuern: selfQuern.value,
    selfMill: selfMill.value,
    selfNeedle: selfNeedle.value,
    selfMotif: selfMotif.value,
    selfFrame: selfFrame.value,
    selfLoom: selfLoom.value,
    selfBlank: selfBlank.value,
    selfGlaze: selfGlaze.value,
    selfWheel: selfWheel.value,
    selfKiln: selfKiln.value,
    selfBrew: selfBrew.value,
    selfPair: selfPair.value,
    selfAnvil: selfAnvil.value,
    selfGilt: selfGilt.value,
    selfSeat: selfSeat.value,
    selfDrill: selfDrill.value,
    selfErrand: selfErrand.value,
    selfLift: selfLift.value,
    selfFace: selfFace.value,
    selfReel: selfReel.value,
    selfKite: selfKite.value,
    selfGaze: selfGaze.value,
    selfChart: selfChart.value,
    selfWipe: selfWipe.value,
    selfStar: selfStar.value,
    selfWarm: selfWarm.value,
    selfMug: selfMug.value,
    selfSlab: selfSlab.value,
    selfWine: selfWine.value,
    selfSpread: selfSpread.value,
    selfVane: selfVane.value,
    selfSwish: selfSwish.value,
    selfFan: selfFan.value,
    selfArrange: selfArrange.value,
    selfBloom: selfBloom.value,
    selfVase: selfVase.value,
    selfFlora: selfFlora.value,
    selfHoist: selfHoist.value,
    selfCanopy: selfCanopy.value,
    selfWhisk: selfWhisk.value,
    selfParasol: selfParasol.value,
    selfSteam: selfSteam.value,
    selfCake: selfCake.value,
    selfTray: selfTray.value,
    selfPastry: selfPastry.value,
    selfPaint: selfPaint.value,
    selfCandy: selfCandy.value,
    selfPlank: selfPlank.value,
    selfSugar: selfSugar.value,
    selfBraid: selfBraid.value,
    selfCord: selfCord.value,
    selfFray: selfFray.value,
    selfKnot: selfKnot.value,
    townBirds: townBirds.value,
    porchPin: porchPin.value,
    stepPorch,
    townMarks,
    yardSweeps: yardSweeps.value,
    yardLinens: yardLinens.value,
    yardPapers: yardPapers.value,
    yardPins: yardPins.value,
    stepYard,
    nicheSticks: nicheSticks.value,
    nichePlates: nichePlates.value,
    nichePins: nichePins.value,
    stepNiche,
    bedMounds: bedMounds.value,
    bedTwigs: bedTwigs.value,
    bedPins: bedPins.value,
    stepBed,
    hallInks: hallInks.value,
    hallSheets: hallSheets.value,
    hallPins: hallPins.value,
    hallDesk: hallDesk.value,
    stepHall,
    stoveWoods: stoveWoods.value,
    stoveBowls: stoveBowls.value,
    stovePins: stovePins.value,
    stoveSoot: stoveSoot.value,
    stepStove,
    cribHays: cribHays.value,
    cribMashes: cribMashes.value,
    cribPins: cribPins.value,
    cribTrough: cribTrough.value,
    stepCrib,
    millGrinds: millGrinds.value,
    millSieves: millSieves.value,
    millPins: millPins.value,
    millStone: millStone.value,
    stepMill,
    loomNeedles: loomNeedles.value,
    loomMotifs: loomMotifs.value,
    loomPins: loomPins.value,
    loomFrame: loomFrame.value,
    stepLoom,
    kilnBlanks: kilnBlanks.value,
    kilnGlazes: kilnGlazes.value,
    kilnPins: kilnPins.value,
    kilnWheel: kilnWheel.value,
    stepKiln,
    ridgeBrews: ridgeBrews.value,
    ridgeNests: ridgeNests.value,
    ridgePins: ridgePins.value,
    ridgeAnvil: ridgeAnvil.value,
    stepRidge,
    schoolSeats: schoolSeats.value,
    schoolDrills: schoolDrills.value,
    schoolPins: schoolPins.value,
    schoolMat: schoolMat.value,
    stepSchool,
    kiteLifts: kiteLifts.value,
    kiteFaces: kiteFaces.value,
    kitePins: kitePins.value,
    kiteReel: kiteReel.value,
    stepKite,
    starGazes: starGazes.value,
    starCharts: starCharts.value,
    starPins: starPins.value,
    starDeck: starDeck.value,
    stepStar,
    wineWarms: wineWarms.value,
    wineMugs: wineMugs.value,
    winePins: winePins.value,
    wineDeck: wineDeck.value,
    stepWine,
    fanSpreads: fanSpreads.value,
    fanVanes: fanVanes.value,
    fanPins: fanPins.value,
    fanDeck: fanDeck.value,
    stepFan,
    floraArranges: floraArranges.value,
    floraBlooms: floraBlooms.value,
    floraPins: floraPins.value,
    floraDeck: floraDeck.value,
    stepFlora,
    parasolHoists: parasolHoists.value,
    parasolCanopies: parasolCanopies.value,
    parasolPins: parasolPins.value,
    parasolDeck: parasolDeck.value,
    stepParasol,
    pastrySteams: pastrySteams.value,
    pastryCakes: pastryCakes.value,
    pastryPins: pastryPins.value,
    pastryDeck: pastryDeck.value,
    stepPastry,
    sugarPaints: sugarPaints.value,
    sugarCandies: sugarCandies.value,
    sugarPins: sugarPins.value,
    sugarDeck: sugarDeck.value,
    stepSugar,
    knotBraids: knotBraids.value,
    knotCords: knotCords.value,
    knotPins: knotPins.value,
    knotDeck: knotDeck.value,
    stepKnot,
    bedPin,
    nichePin,
    birdPin,
    selfTrail: selfTrail.value,
    emoteLabel,
    mountId: mountId.value,
    wornTitle: wornTitle.value,
    selfWatch,
    peerWatches,
    selfRecency: selfRecency.value,
    peerRecency: peerRecency.value,
    packMarks,
    layoutForActor,
    selfMarkPack: selfMarkPack.value,
    selfMarkLayout: selfMarkLayout.value,
    selfMarkLift: selfMarkLift.value,
    peerMarkPacks: peerMarkPacks.value,
    peerMarks,
    gait: gait.value,
    tintOf,
    actorLook,
    actorFace,
    actorStep,
    figured,
    configOf,
    roleBadge,
    shortTitle,
    plateBadge,
    spots: spots.value,
    laidMarks: laidMarks.value,
    laid: laid.value,
    at,
    markOf,
    hereId: hereId.value,
    dest: dest.value,
    mini: mini.value,
    mm,
    servicePanels,
    pins: pins.value,
    land,
    pinWorld,
    openSpot,
    follow: follow.value,
    walkToLeader,
    gateHint: gateHint.value,
    walk,
    floats: floats.value,
    profile: game.profile,
  }
}

export type SceneBoardModel = ReturnType<typeof useSceneBoard>
