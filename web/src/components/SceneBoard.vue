<script setup lang="ts">
/** 自由镜头：当前地块和相邻地块按世界原点铺开，镜头跟着人走。副本仍只有自己这一张。 */

import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import ActorFigure from './ActorFigure.vue'
import MountGlyph from './MountGlyph.vue'
import { nearestPacks } from '../game/crowd'
import { questGuide } from '../game/guide'
import { mapThumb } from '../game/art'
import { lookForMonster, lookForNpc, lookForPet, lookForSelf, lookForTraveler, paletteOf, sashOf, type Face } from '../game/look'
import { useDropFlash, useGait } from '../game/motion'
import { chunkAt, frameOf, screenToWorld, worldToScreen, type Chunk } from '../game/camera'
import { nodeFocus, npcFocus, npcMark, portalFocus } from '../game/npc'
import { seasonVeil } from '../game/veil'
import { useGame } from '../stores/game'

const game = useGame()
const board = ref<HTMLElement | null>(null)
const view = ref({ w: 960, h: 540 })
/** 点地后的一圈反馈，只记屏幕位置，镜头仍跟着人。 */
const clickFx = ref<{ x: number; y: number; id: number } | null>(null)
/** 技能出手时，自己脚下闪一圈。光效关掉时不会触发。 */
const casting = ref(false)
let observer: ResizeObserver | null = null
let clickTimer = 0
let castFxTimer = 0

onMounted(() => {
  const el = board.value
  if (!el || typeof ResizeObserver === 'undefined') return
  const apply = () => {
    view.value = { w: el.clientWidth || 960, h: el.clientHeight || 540 }
  }
  apply()
  observer = new ResizeObserver(apply)
  observer.observe(el)
})
onUnmounted(() => {
  observer?.disconnect()
  window.clearTimeout(clickTimer)
  window.clearTimeout(veilTimer)
  window.clearTimeout(castFxTimer)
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
  window.clearTimeout(castFxTimer)
  castFxTimer = window.setTimeout(() => {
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
const facing = ref<Face>('down')
const walking = computed(() => {
  const kind = game.intent?.kind
  return kind === 'move' || kind === 'fight' || kind === 'capture'
})
const veilKey = ref(0)
let veilTimer = 0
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
  window.clearTimeout(veilTimer)
  veilTimer = window.setTimeout(() => {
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
    add({ key: 'who:' + person.id, kind: 'player', name: person.name, badge: person.level ? String(person.level) : '旅', wx: world.x, wy: world.y, x: person.x, y: person.y, mapId: mapId.value, id: person.id, weapon: person.templateId, mount: person.mount || '', dye: person.dye || '', sash: person.sash || '', emote: person.emote || '', tea: person.tea || '', qin: person.qin || '', board: person.board || '', eave: person.eave || '', sweep: person.sweep || '', linen: person.linen || '', well: person.well || '', slip: person.slip || '', scent: person.scent || '', bell: person.bell || '', offer: person.offer || '', greet: person.greet || '', soil: person.soil || '', twig: person.twig || '', leaf: person.leaf || '', plot: person.plot || '', ink: person.ink || '', sheet: person.sheet || '', desk: person.desk || '', say: person.say || '', wood: person.wood || '', bowl: person.bowl || '', soot: person.soot || '', kin: person.kin || '', hay: person.hay || '', mash: person.mash || '', trough: person.trough || '', oat: person.oat || '', grind: person.grind || '', sieve: person.sieve || '', quern: person.quern || '', mill: person.mill || '', needle: person.needle || '', motif: person.motif || '', frame: person.frame || '', loom: person.loom || '', blank: person.blank || '', glaze: person.glaze || '', wheel: person.wheel || '', kiln: person.kiln || '', brew: person.brew || '', pair: person.pair || '', anvil: person.anvil || '', gilt: person.gilt || '', seat: person.seat || '', drill: person.drill || '', errand: person.errand || '', lift: person.lift || '', face: person.face || '', reel: person.reel || '', kite: person.kite || '', gaze: person.gaze || '', chart: person.chart || '', wipe: person.wipe || '', star: person.star || '', trail: person.trail || '', title: person.title || '' })
  }
  for (const stall of stalls.value) {
    const world = stall.worldX != null ? { x: Number(stall.worldX), y: Number(stall.worldY) } : worldOf(mapId.value, stall.x, stall.y)
    add({ key: stall.id, kind: 'stall', name: stall.name, badge: '摊', wx: world.x, wy: world.y, x: stall.x, y: stall.y, mapId: mapId.value, stallId: stall.stallId, sign: stall.sign || '' })
  }
  for (const mark of afar.value) {
    const world = mark.worldX != null ? { x: Number(mark.worldX), y: Number(mark.worldY) } : worldOf(mark.mapId, mark.x, mark.y)
    add({ key: 'afar:' + mark.id, kind: mark.kind, name: mark.name, badge: plateBadge(mark.kind, mark), wx: world.x, wy: world.y, x: mark.x, y: mark.y, mapId: mark.mapId, id: mark.id, stallId: mark.stallId, sign: mark.sign || '', templateId: mark.templateId, role: mark.role, weapon: mark.kind === 'player' ? mark.templateId : undefined, mount: mark.mount || '', dye: mark.dye || '', sash: mark.sash || '', emote: mark.emote || '', tea: mark.tea || '', qin: mark.qin || '', board: mark.board || '', eave: mark.eave || '', sweep: mark.sweep || '', linen: mark.linen || '', well: mark.well || '', slip: mark.slip || '', scent: mark.scent || '', bell: mark.bell || '', offer: mark.offer || '', greet: mark.greet || '', soil: mark.soil || '', twig: mark.twig || '', leaf: mark.leaf || '', plot: mark.plot || '', ink: mark.ink || '', sheet: mark.sheet || '', desk: mark.desk || '', say: mark.say || '', wood: mark.wood || '', bowl: mark.bowl || '', soot: mark.soot || '', kin: mark.kin || '', hay: mark.hay || '', mash: mark.mash || '', trough: mark.trough || '', oat: mark.oat || '', grind: mark.grind || '', sieve: mark.sieve || '', quern: mark.quern || '', mill: mark.mill || '', needle: mark.needle || '', motif: mark.motif || '', frame: mark.frame || '', loom: mark.loom || '', blank: mark.blank || '', glaze: mark.glaze || '', wheel: mark.wheel || '', kiln: mark.kiln || '', brew: mark.brew || '', pair: mark.pair || '', anvil: mark.anvil || '', gilt: mark.gilt || '', seat: mark.seat || '', drill: mark.drill || '', errand: mark.errand || '', lift: mark.lift || '', face: mark.face || '', reel: mark.reel || '', kite: mark.kite || '', gaze: mark.gaze || '', chart: mark.chart || '', wipe: mark.wipe || '', star: mark.star || '', trail: mark.trail || '', title: mark.title || '' })
  }
  return list
})

const laid = computed(() => {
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
  const at: Record<string, { left: string; top: string }> = {}
  for (const mark of marks) {
    at[mark.key] = {
      left: `${Math.min(frame.value.viewW - 8, Math.max(8, mark.x))}px`,
      top: `${Math.min(frame.value.viewH - 8, Math.max(8, mark.y))}px`,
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

function walk(ev: MouseEvent) {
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
  window.clearTimeout(clickTimer)
  clickTimer = window.setTimeout(() => {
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
</script>

<template>
  <div class="scene" v-if="map" ref="board" @click="walk">
    <img
      v-for="chunk in drawChunks"
      :key="chunk.id"
      class="chunk-bg"
      :class="{ here: chunk.id === mapId }"
      :src="mapThumb(chunk.id)"
      alt=""
      :style="chunkBox(chunk)"
    />
    <div class="atmo" :class="['atmo-' + periodId, weatherId === 'clear' ? '' : 'sky-' + weatherId]" />
    <div v-if="townDawn" class="town-glow glow-morning" aria-hidden="true" />
    <div v-if="townLamps.length" class="town-glow" :class="'glow-' + periodId" aria-hidden="true">
      <i v-for="(lamp, index) in townLamps" :key="index" :style="{ left: lamp.left, top: lamp.top }" />
    </div>
    <div v-if="moteKind" class="motes" :class="moteKind" aria-hidden="true">
      <i v-for="n in 14" :key="n" :style="{ left: ((n * 7.1) % 100) + '%', animationDelay: (n * 0.17) + 's' }" />
    </div>
    <div v-if="season" class="season-veil" :class="'veil-' + season.id" aria-hidden="true">
      <i v-for="n in 18" :key="n" :style="{ left: ((n * 5.7) % 100) + '%', animationDelay: (n * 0.11) + 's', animationDuration: (1.5 + (n % 5) * 0.16) + 's' }" />
    </div>
    <div v-for="lamp in lakeLamps" :key="lamp.key" class="lake-lamp" :style="pinWorld(lamp.wx, lamp.wy)" :title="lamp.name">
      <i />
    </div>
    <div v-for="(bird, index) in townBirds" :key="bird.key" class="sparrow" :style="birdPin(bird, index)" :title="bird.name || '麻雀'">
      <svg viewBox="0 0 32 18" aria-hidden="true">
        <path d="M2 11 C8 4 16 4 18 9 C22 5 28 8 26 12 C18 16 8 15 2 11Z" fill="#8a6244" stroke="#2a1c10" stroke-width="1.4" />
        <path d="M18 9 L28 5" fill="none" stroke="#c4a078" stroke-width="1.6" stroke-linecap="round" />
        <circle cx="9" cy="9" r="1.1" fill="#2a1c10" />
      </svg>
    </div>
    <button v-if="porchPin" type="button" class="porch-mark" :style="pinWorld(porchPin.wx, porchPin.wy)" title="北屋檐下" @click.stop="stepPorch">檐</button>
    <div v-for="stroke in yardSweeps" :key="stroke.key" class="yard-sweep" :style="pinWorld(stroke.wx, stroke.wy)" :title="(stroke.name || '旅人') + '扫过'">
      <b /><b /><b /><i /><i />
    </div>
    <div v-for="cloth in yardLinens" :key="cloth.key" class="yard-linen" :style="pinWorld(cloth.wx, cloth.wy)" :title="(cloth.name || '旅人') + '的' + (cloth.clothName || '巾')">
      <b :style="{ background: cloth.color || '#f4ead4' }" />
    </div>
    <div v-for="paper in yardPapers" :key="paper.key" class="yard-paper" :style="pinWorld(paper.wx, paper.wy)" :title="(paper.name || '旅人') + '：' + paper.text" />
    <button v-for="pin in yardPins" :key="pin.kind" type="button" class="yard-mark" :class="'yard-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepYard(pin)">
      <i v-if="pin.kind === 'well'" class="yard-ripple" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="nichePins.length" class="niche-arch" :style="pinWorld(nichePins[0].wx, nichePins[0].wy)" title="镇北石龛">
      <svg viewBox="0 0 48 36" aria-hidden="true">
        <path d="M4 34 H44 V18 C44 8 36 3 24 3 C12 3 4 8 4 18 Z" fill="#cbb892" stroke="#6b4423" stroke-width="2" />
        <path d="M16 34 V16 H32 V34" fill="#efe2c4" stroke="#6b4423" stroke-width="1.5" />
      </svg>
    </div>
    <div v-for="(stick, index) in nicheSticks" :key="stick.key" class="niche-stick" :style="nichePin(stick, index)" :title="(stick.name || '旅人') + '的' + (stick.scentName || '香')">
      <b :style="{ background: stick.color || '#e7d3a4' }" />
      <i class="niche-smoke" /><i class="niche-smoke" />
    </div>
    <div v-for="(plate, index) in nichePlates" :key="plate.key" class="niche-plate" :style="nichePin(plate, index)" :title="(plate.name || '旅人') + '的' + (plate.offerName || '果')">
      <b :style="{ background: plate.color || '#7f9a62' }" />
    </div>
    <div v-if="bedPins.length" class="bed-furrow" :style="pinWorld(bedPins[0].wx, bedPins[0].wy)" title="西圃">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M4 28 C16 18 28 32 40 22 C50 14 58 20 62 16" fill="none" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
        <path d="M6 32 C18 24 30 34 44 26 C54 20 60 26 62 24" fill="none" stroke="#8a6244" stroke-width="2" stroke-linecap="round" />
      </svg>
    </div>
    <div v-for="(mound, index) in bedMounds" :key="mound.key" class="bed-mound" :style="bedPin(mound, index)" :title="(mound.name || '旅人') + '培过'">
      <b /><i class="bed-dust" /><i class="bed-dust" />
    </div>
    <div v-for="(twig, index) in bedTwigs" :key="twig.key" class="bed-twig" :style="bedPin(twig, index)" :title="(twig.name || '旅人') + '的' + (twig.twigName || '枝')">
      <b :style="{ background: twig.color || '#7f9a62' }" />
    </div>
    <button v-for="pin in bedPins" :key="pin.kind" type="button" class="yard-mark bed-mark" :class="'bed-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepBed(pin)">
      <i v-if="pin.kind === 'leaf'" class="bed-flutter" aria-hidden="true" /><i v-if="pin.kind === 'leaf'" class="bed-flutter" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="hallDesk" class="hall-slab" :style="pinWorld(hallDesk.wx, hallDesk.wy)" title="东塾">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M6 24 H58 V30 H6 Z" fill="#8a6244" stroke="#3a2412" stroke-width="2" />
        <path d="M10 24 V14 H54 V24" fill="#cbb892" stroke="#6b4423" stroke-width="1.5" />
        <path d="M18 18 H34 V22 H18 Z" fill="#2a241c" stroke="#6b4423" stroke-width="1" />
        <path d="M40 16 H50 V22 H40 Z" fill="#f4ead4" stroke="#6b4423" stroke-width="1" />
      </svg>
    </div>
    <div v-for="(pool, index) in hallInks" :key="pool.key" class="hall-pool" :style="bedPin(pool, index)" :title="(pool.name || '旅人') + '研过'">
      <b /><i class="hall-ripple" />
    </div>
    <div v-for="(paper, index) in hallSheets" :key="paper.key" class="hall-sheet" :style="bedPin(paper, index)" :title="(paper.name || '旅人') + '的' + (paper.sheetName || '纸')">
      <b :style="{ background: paper.color || '#f4ead4' }" />
    </div>
    <button v-for="pin in hallPins" :key="pin.kind" type="button" class="yard-mark hall-mark" :class="'hall-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepHall(pin)">
      <i v-if="pin.kind === 'desk'" class="hall-dust" aria-hidden="true" /><i v-if="pin.kind === 'desk'" class="hall-dust" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="stoveSoot" class="stove-slab" :style="pinWorld(stoveSoot.wx, stoveSoot.wy)" title="南灶">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M8 22 H56 V32 H8 Z" fill="#6b4423" stroke="#3a2412" stroke-width="2" />
        <path d="M18 22 V12 H46 V22" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
        <ellipse cx="32" cy="12" rx="10" ry="4" fill="#2a241c" stroke="#6b4423" stroke-width="1.2" />
        <path d="M32 8 V3" stroke="#c4513a" stroke-width="2" stroke-linecap="round" />
      </svg>
    </div>
    <div v-for="(stick, index) in stoveWoods" :key="stick.key" class="stove-stick" :style="bedPin(stick, index)" :title="(stick.name || '旅人') + '添过'">
      <b /><i class="stove-spark" />
    </div>
    <div v-for="(bowl, index) in stoveBowls" :key="bowl.key" class="stove-bowl" :style="bedPin(bowl, index)" :title="(bowl.name || '旅人') + '的' + (bowl.bowlName || '粥')">
      <b :style="{ background: bowl.color || '#f4ead4' }" /><i class="stove-steam" />
    </div>
    <button v-for="pin in stovePins" :key="pin.kind" type="button" class="yard-mark stove-mark" :class="'stove-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepStove(pin)">
      <i v-if="pin.kind === 'soot'" class="stove-ash" aria-hidden="true" /><i v-if="pin.kind === 'soot'" class="stove-ash" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="cribTrough" class="crib-slab" :style="pinWorld(cribTrough.wx, cribTrough.wy)" title="槽棚">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M6 16 H58 L52 30 H12 Z" fill="#cbb892" stroke="#6b4423" stroke-width="2" />
        <path d="M10 16 V10 H16 V16" fill="#8a6244" stroke="#3a2412" stroke-width="1.4" />
        <path d="M48 16 V10 H54 V16" fill="#8a6244" stroke="#3a2412" stroke-width="1.4" />
        <path d="M14 22 H50" stroke="#6b4423" stroke-width="1.2" stroke-linecap="round" />
      </svg>
    </div>
    <div v-for="(pile, index) in cribHays" :key="pile.key" class="crib-pile" :style="bedPin(pile, index)" :title="(pile.name || '旅人') + '添过'">
      <b /><i class="crib-chaff" /><i class="crib-chaff" />
    </div>
    <div v-for="(bundle, index) in cribMashes" :key="bundle.key" class="crib-bundle" :style="bedPin(bundle, index)" :title="(bundle.name || '旅人') + '的' + (bundle.mashName || '料')">
      <b :style="{ background: bundle.color || '#c6a15a' }" />
    </div>
    <button v-for="pin in cribPins" :key="pin.kind" type="button" class="yard-mark crib-mark" :class="'crib-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepCrib(pin)">
      <i v-if="pin.kind === 'trough'" class="crib-ash" aria-hidden="true" /><i v-if="pin.kind === 'trough'" class="crib-ash" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="millStone" class="mill-slab" :style="pinWorld(millStone.wx, millStone.wy)" title="磨坊">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <ellipse cx="32" cy="24" rx="22" ry="8" fill="#8a7a68" stroke="#3a2412" stroke-width="2" />
        <ellipse cx="32" cy="20" rx="18" ry="6" fill="#cbb892" stroke="#6b4423" stroke-width="1.5" />
        <path d="M32 14 V6" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
        <path d="M32 8 H46" stroke="#8a6244" stroke-width="2.4" stroke-linecap="round" />
      </svg>
    </div>
    <div v-for="(pile, index) in millGrinds" :key="pile.key" class="mill-flour" :style="bedPin(pile, index)" :title="(pile.name || '旅人') + '推过'">
      <b /><i class="mill-mote" /><i class="mill-mote" />
    </div>
    <div v-for="(basket, index) in millSieves" :key="basket.key" class="mill-sieve" :style="bedPin(basket, index)" :title="(basket.name || '旅人') + '的' + (basket.sieveName || '箩')">
      <b :style="{ background: basket.color || '#e6d7a8' }" />
    </div>
    <button v-for="pin in millPins" :key="pin.kind" type="button" class="yard-mark mill-mark" :class="'mill-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepMill(pin)">
      <i v-if="pin.kind === 'quern'" class="mill-dust" aria-hidden="true" /><i v-if="pin.kind === 'quern'" class="mill-dust" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="loomFrame" class="loom-slab" :style="pinWorld(loomFrame.wx, loomFrame.wy)" title="绣棚">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <rect x="14" y="6" width="36" height="24" rx="3" fill="#f4ead4" stroke="#8a6244" stroke-width="3" />
        <path d="M20 14 H44 M20 20 H44 M20 26 H36" stroke="#9c2b1a" stroke-width="1.2" />
        <path d="M18 6 V4 H46 V6" stroke="#6b4423" stroke-width="1.4" />
      </svg>
    </div>
    <div v-for="(pin, index) in loomNeedles" :key="pin.key" class="loom-needle" :style="bedPin(pin, index)" :title="(pin.name || '旅人') + '穿过'">
      <b /><i class="loom-gleam" /><i class="loom-gleam" />
    </div>
    <div v-for="(swatch, index) in loomMotifs" :key="swatch.key" class="loom-swatch" :style="bedPin(swatch, index)" :title="(swatch.name || '旅人') + '的' + (swatch.motifName || '纹')">
      <b :style="{ background: swatch.color || '#d9e3ea' }" />
    </div>
    <button v-for="pin in loomPins" :key="pin.kind" type="button" class="yard-mark loom-mark" :class="'loom-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepLoom(pin)">
      <i v-if="pin.kind === 'frame'" class="loom-lint" aria-hidden="true" /><i v-if="pin.kind === 'frame'" class="loom-lint" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="kilnWheel" class="kiln-slab" :style="pinWorld(kilnWheel.wx, kilnWheel.wy)" title="窑棚">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M6 32 H58" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
        <path d="M14 32 V22 C14 10 50 10 50 22 V32" fill="#8a6244" stroke="#3a2412" stroke-width="2" />
        <path d="M26 32 V20 H38 V32" fill="#2a241c" />
        <path d="M32 12 V4" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
        <circle cx="32" cy="4" r="2.2" fill="#c46a3a" />
      </svg>
    </div>
    <div v-for="(lump, index) in kilnBlanks" :key="lump.key" class="kiln-lump" :style="bedPin(lump, index)" :title="(lump.name || '旅人') + '揉过'">
      <b /><i class="kiln-swell" /><i class="kiln-swell" />
    </div>
    <div v-for="(coat, index) in kilnGlazes" :key="coat.key" class="kiln-glaze" :style="bedPin(coat, index)" :title="(coat.name || '旅人') + '的' + (coat.glazeName || '釉')">
      <b :style="{ background: coat.color || '#8fafa0' }" />
    </div>
    <button v-for="pin in kilnPins" :key="pin.kind" type="button" class="yard-mark kiln-mark" :class="'kiln-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepKiln(pin)">
      <i v-if="pin.kind === 'wheel'" class="kiln-chip" aria-hidden="true" /><i v-if="pin.kind === 'wheel'" class="kiln-chip" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="ridgeAnvil" class="ridge-slab" :style="pinWorld(ridgeAnvil.wx, ridgeAnvil.wy)" title="北坪">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M8 28 H56" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
        <path d="M16 28 V16 H48 V28" fill="#8a7a68" stroke="#3a2412" stroke-width="2" />
        <path d="M22 16 V10 H42 V16" fill="#c4a882" stroke="#6b4423" stroke-width="1.4" />
        <path d="M32 10 V4" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
      </svg>
    </div>
    <div v-for="(dose, index) in ridgeBrews" :key="dose.key" class="ridge-bowl" :style="bedPin(dose, index)" :title="(dose.name || '旅人') + '炼过'">
      <b /><i class="ridge-steam" /><i class="ridge-steam" />
    </div>
    <div v-for="(nest, index) in ridgeNests" :key="nest.key" class="ridge-nest" :style="bedPin(nest, index)" :title="(nest.name || '旅人') + '的' + (nest.pairName || '窝')">
      <b :style="{ background: nest.color || '#e7c9a8' }" />
    </div>
    <button v-for="pin in ridgePins" :key="pin.kind" type="button" class="yard-mark ridge-mark" :class="'ridge-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepRidge(pin)">
      <i v-if="pin.kind === 'anvil'" class="ridge-spark" aria-hidden="true" /><i v-if="pin.kind === 'anvil'" class="ridge-spark" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="schoolMat" class="school-mat" :style="pinWorld(schoolMat.wx, schoolMat.wy)" title="师席">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M8 28 H56" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
        <path d="M14 26 H50 V16 H14 Z" fill="#efe2c4" stroke="#6b4423" stroke-width="1.6" />
        <path d="M22 16 V10 H42 V16" fill="none" stroke="#c4513a" stroke-width="1.4" />
        <circle cx="32" cy="8" r="2" fill="#e2b15a" />
      </svg>
    </div>
    <div v-for="(mat, index) in schoolSeats" :key="mat.key" class="school-bow" :style="bedPin(mat, index)" :title="(mat.name || '旅人') + '拜过'">
      <b />
    </div>
    <div v-for="(mark, index) in schoolDrills" :key="mark.key" class="school-star" :style="bedPin(mark, index)" :title="(mark.name || '旅人') + '的' + (mark.drillName || '技')">
      <b :style="{ background: mark.color || '#d7e4f2' }" /><i class="school-glint" /><i class="school-glint" />
    </div>
    <button v-for="pin in schoolPins" :key="pin.kind" type="button" class="yard-mark school-mark" :class="'school-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepSchool(pin)">
      <i v-if="pin.kind === 'drill'" class="school-glint" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="kiteReel" class="kite-spool" :style="pinWorld(kiteReel.wx, kiteReel.wy)" title="鸢场">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M8 40 H56" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
        <circle cx="20" cy="40" r="7" fill="none" stroke="#8a6244" stroke-width="2" />
        <circle cx="20" cy="40" r="2" fill="#6b4423" />
        <path d="M27 40 C36 28 40 16 46 8" stroke="#c4513a" stroke-width="1.2" fill="none" />
        <path d="M46 8 L54 16 L46 24 L38 16 Z" fill="#e7d7c4" stroke="#6b4423" stroke-width="1.4" />
        <path d="M46 24 V32" stroke="#c4513a" stroke-width="1" />
      </svg>
    </div>
    <div v-for="(kite, index) in kiteLifts" :key="kite.key" class="kite-float" :style="bedPin(kite, index)" :title="(kite.name || '旅人') + '起过'">
      <b /><i class="kite-drift" /><i class="kite-drift" />
    </div>
    <div v-for="(kite, index) in kiteFaces" :key="kite.key" class="kite-swatch" :style="bedPin(kite, index)" :title="(kite.name || '旅人') + '的' + (kite.faceName || '鸢')">
      <b :style="{ background: kite.color || '#e7d7c4' }" />
    </div>
    <button v-for="pin in kitePins" :key="pin.kind" type="button" class="yard-mark kite-mark" :class="'kite-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepKite(pin)">
      <i v-if="pin.kind === 'reel'" class="kite-string" aria-hidden="true" /><i v-if="pin.kind === 'reel'" class="kite-string" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="starDeck" class="star-deck" :style="pinWorld(starDeck.wx, starDeck.wy)" title="星台">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M8 40 H56" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
        <path d="M16 40 V24 H48 V40" fill="#efe2c4" stroke="#6b4423" stroke-width="1.6" />
        <circle cx="24" cy="14" r="1.6" fill="#e2b15a" />
        <circle cx="36" cy="10" r="1.4" fill="#d7e4f2" />
        <circle cx="46" cy="16" r="1.2" fill="#e2b15a" />
      </svg>
    </div>
    <div v-for="(gaze, index) in starGazes" :key="gaze.key" class="star-gaze" :style="bedPin(gaze, index)" :title="(gaze.name || '旅人') + '望过'">
      <b /><i class="star-twinkle" /><i class="star-twinkle" />
    </div>
    <div v-for="(chart, index) in starCharts" :key="chart.key" class="star-chart" :style="bedPin(chart, index)" :title="(chart.name || '旅人') + '的' + (chart.chartName || '图')">
      <b :style="{ background: chart.color || '#d7e4f2' }" />
    </div>
    <button v-for="pin in starPins" :key="pin.kind" type="button" class="yard-mark star-mark" :class="'star-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepStar(pin)">
      <i v-if="pin.kind === 'wipe'" class="star-dust" aria-hidden="true" /><i v-if="pin.kind === 'wipe'" class="star-dust" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="wineDeck" class="wine-deck" :style="pinWorld(wineDeck.wx, wineDeck.wy)" title="酒肆">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M8 40 H56" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
        <path d="M18 40 V26 H46 V40" fill="#c4a484" stroke="#6b4423" stroke-width="1.6" />
        <path d="M24 26 C24 16 40 16 40 26" fill="none" stroke="#c4513a" stroke-width="1.4" />
        <circle cx="32" cy="12" r="1.8" fill="#e2b15a" />
      </svg>
    </div>
    <div v-for="(warm, index) in wineWarms" :key="warm.key" class="wine-warm" :style="bedPin(warm, index)" :title="(warm.name || '旅人') + '温过'">
      <b /><i class="wine-steam" /><i class="wine-steam" />
    </div>
    <div v-for="(mug, index) in wineMugs" :key="mug.key" class="wine-mug" :style="bedPin(mug, index)" :title="(mug.name || '旅人') + '的' + (mug.mugName || '杯')">
      <b :style="{ background: mug.color || '#c4a484' }" />
    </div>
    <button v-for="pin in winePins" :key="pin.kind" type="button" class="yard-mark wine-mark" :class="'wine-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepWine(pin)">
      <i v-if="pin.kind === 'slab'" class="wine-dust" aria-hidden="true" /><i v-if="pin.kind === 'slab'" class="wine-dust" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="fanDeck" class="fan-deck" :style="pinWorld(fanDeck.wx, fanDeck.wy)" title="扇庄">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M32 42 V22" stroke="#6b4423" stroke-width="2.4" stroke-linecap="round" />
        <path d="M32 22 C18 12 12 24 18 32 C24 22 28 18 32 22 C36 18 40 22 46 32 C52 24 46 12 32 22" fill="#d7e2c4" stroke="#6b4423" stroke-width="1.5" />
        <circle cx="32" cy="22" r="1.8" fill="#c4513a" />
      </svg>
    </div>
    <div v-for="(spread, index) in fanSpreads" :key="spread.key" class="fan-spread" :style="bedPin(spread, index)" :title="(spread.name || '旅人') + '开过'">
      <b /><i class="fan-sway" /><i class="fan-sway" />
    </div>
    <div v-for="(vane, index) in fanVanes" :key="vane.key" class="fan-vane" :style="bedPin(vane, index)" :title="(vane.name || '旅人') + '的' + (vane.vaneName || '扇')">
      <b :style="{ background: vane.color || '#d7e2c4' }" />
    </div>
    <button v-for="pin in fanPins" :key="pin.kind" type="button" class="yard-mark fan-mark" :class="'fan-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepFan(pin)">
      <i v-if="pin.kind === 'swish'" class="fan-dust" aria-hidden="true" /><i v-if="pin.kind === 'swish'" class="fan-dust" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="floraDeck" class="flora-deck" :style="pinWorld(floraDeck.wx, floraDeck.wy)" title="花铺">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M20 40 H44 V30 H20 Z" fill="#c4a484" stroke="#6b4423" stroke-width="1.5" />
        <path d="M32 30 V18" stroke="#6b4423" stroke-width="1.6" />
        <circle cx="32" cy="14" r="6" fill="#e7a0c4" stroke="#6b4423" stroke-width="1.3" />
        <circle cx="24" cy="18" r="4" fill="#d7e2c4" stroke="#6b4423" stroke-width="1.2" />
        <circle cx="40" cy="18" r="4" fill="#e2c48a" stroke="#6b4423" stroke-width="1.2" />
      </svg>
    </div>
    <div v-for="(arrange, index) in floraArranges" :key="arrange.key" class="flora-arrange" :style="bedPin(arrange, index)" :title="(arrange.name || '旅人') + '插过'">
      <b /><i class="flora-sway" /><i class="flora-sway" />
    </div>
    <div v-for="(bloom, index) in floraBlooms" :key="bloom.key" class="flora-bloom" :style="bedPin(bloom, index)" :title="(bloom.name || '旅人') + '的' + (bloom.bloomName || '花')">
      <b :style="{ background: bloom.color || '#e7a0c4' }" />
    </div>
    <button v-for="pin in floraPins" :key="pin.kind" type="button" class="yard-mark flora-mark" :class="'flora-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepFlora(pin)">
      <i v-if="pin.kind === 'vase'" class="flora-dust" aria-hidden="true" /><i v-if="pin.kind === 'vase'" class="flora-dust" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="parasolDeck" class="parasol-deck" :style="pinWorld(parasolDeck.wx, parasolDeck.wy)" title="伞铺">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M32 42 V22" stroke="#6b4423" stroke-width="1.6" />
        <path d="M16 24 Q32 8 48 24" fill="#8fb8c9" stroke="#6b4423" stroke-width="1.4" />
        <path d="M32 22 V16" stroke="#6b4423" stroke-width="1.4" />
      </svg>
    </div>
    <div v-for="(hoist, index) in parasolHoists" :key="hoist.key" class="parasol-hoist" :style="bedPin(hoist, index)" :title="(hoist.name || '旅人') + '撑过'">
      <b /><i class="parasol-sway" /><i class="parasol-sway" />
    </div>
    <div v-for="(canopy, index) in parasolCanopies" :key="canopy.key" class="parasol-canopy" :style="bedPin(canopy, index)" :title="(canopy.name || '旅人') + '的' + (canopy.canopyName || '伞')">
      <b :style="{ background: canopy.color || '#8fb8c9' }" />
    </div>
    <button v-for="pin in parasolPins" :key="pin.kind" type="button" class="yard-mark parasol-mark" :class="'parasol-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepParasol(pin)">
      <i v-if="pin.kind === 'whisk'" class="parasol-dust" aria-hidden="true" /><i v-if="pin.kind === 'whisk'" class="parasol-dust" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="pastryDeck" class="pastry-deck" :style="pinWorld(pastryDeck.wx, pastryDeck.wy)" title="糕饼铺">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <ellipse cx="32" cy="34" rx="16" ry="6" fill="#c4a484" stroke="#6b4423" stroke-width="1.4" />
        <path d="M18 32 Q32 14 46 32" fill="#e2c48a" stroke="#6b4423" stroke-width="1.4" />
      </svg>
    </div>
    <div v-for="(steam, index) in pastrySteams" :key="steam.key" class="pastry-steam" :style="bedPin(steam, index)" :title="(steam.name || '旅人') + '蒸过'">
      <b /><i class="pastry-steam-puff" /><i class="pastry-steam-puff" />
    </div>
    <div v-for="(cake, index) in pastryCakes" :key="cake.key" class="pastry-cake" :style="bedPin(cake, index)" :title="(cake.name || '旅人') + '的' + (cake.cakeName || '糕')">
      <b :style="{ background: cake.color || '#e2c48a' }" />
    </div>
    <button v-for="pin in pastryPins" :key="pin.kind" type="button" class="yard-mark pastry-mark" :class="'pastry-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepPastry(pin)">
      <i v-if="pin.kind === 'tray'" class="pastry-dust" aria-hidden="true" /><i v-if="pin.kind === 'tray'" class="pastry-dust" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="sugarDeck" class="sugar-deck" :style="pinWorld(sugarDeck.wx, sugarDeck.wy)" title="糖画摊">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <ellipse cx="32" cy="34" rx="16" ry="6" fill="#c4a484" stroke="#6b4423" stroke-width="1.4" />
        <path d="M18 32 Q32 14 46 32" fill="none" stroke="#e2b15a" stroke-width="2" />
      </svg>
    </div>
    <div v-for="(paint, index) in sugarPaints" :key="paint.key" class="sugar-paint" :style="bedPin(paint, index)" :title="(paint.name || '旅人') + '画过'">
      <b /><i class="sugar-thread" /><i class="sugar-thread" />
    </div>
    <div v-for="(candy, index) in sugarCandies" :key="candy.key" class="sugar-candy" :style="bedPin(candy, index)" :title="(candy.name || '旅人') + '的' + (candy.candyName || '糖')">
      <b :style="{ background: candy.color || '#e2b15a' }" />
    </div>
    <button v-for="pin in sugarPins" :key="pin.kind" type="button" class="yard-mark sugar-mark" :class="'sugar-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepSugar(pin)">
      <i v-if="pin.kind === 'plank'" class="sugar-dust" aria-hidden="true" /><i v-if="pin.kind === 'plank'" class="sugar-dust" aria-hidden="true" />{{ pin.label }}
    </button>
    <div v-if="knotDeck" class="knot-deck" :style="pinWorld(knotDeck.wx, knotDeck.wy)" title="彩结摊">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M18 14 Q32 28 18 40" fill="none" stroke="#d4786a" stroke-width="2" />
        <path d="M46 14 Q32 28 46 40" fill="none" stroke="#e2b15a" stroke-width="2" />
        <circle cx="32" cy="28" r="5" fill="#7eb0c9" stroke="#6b4423" stroke-width="1.3" />
      </svg>
    </div>
    <div v-for="(braid, index) in knotBraids" :key="braid.key" class="knot-braid" :style="bedPin(braid, index)" :title="(braid.name || '旅人') + '编过'">
      <b /><i class="knot-loop" /><i class="knot-loop" />
    </div>
    <div v-for="(cord, index) in knotCords" :key="cord.key" class="knot-cord" :style="bedPin(cord, index)" :title="(cord.name || '旅人') + '的' + (cord.cordName || '结')">
      <b :style="{ background: cord.color || '#d4786a' }" />
    </div>
    <button v-for="pin in knotPins" :key="pin.kind" type="button" class="yard-mark knot-mark" :class="'knot-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepKnot(pin)">
      <i v-if="pin.kind === 'fray'" class="knot-dust" aria-hidden="true" /><i v-if="pin.kind === 'fray'" class="knot-dust" aria-hidden="true" />{{ pin.label }}
    </button>
    <button v-for="pin in nichePins" :key="pin.kind" type="button" class="yard-mark niche-mark" :class="'niche-' + pin.kind" :style="pinWorld(pin.wx, pin.wy)" :title="pin.title" @click.stop="stepNiche(pin)">
      <svg v-if="pin.kind === 'bell'" class="niche-bell" viewBox="0 0 24 28" aria-hidden="true">
        <path d="M12 2 V6" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
        <path d="M6 8 H18 L16 20 H8 Z" fill="#e6c56a" stroke="#6b4423" stroke-width="1.4" />
        <circle cx="12" cy="23" r="2" fill="#c4513a" />
      </svg>
      {{ pin.label }}
    </button>
    <div class="hud-plate">
      <ActorFigure class="hud-fig" :look="selfLook" />
      <div>
        <b>{{ game.profile?.name }} <small>Lv.{{ game.profile?.level }}</small></b>
        <small v-if="wornTitle" class="hud-title">{{ wornTitle }}</small>
        <small class="hud-gold">{{ game.profile?.gold }} 金</small>
        <div class="hud-meters">
          <span title="生命"><em>血</em><span class="bar" :class="{ hurt: hpHurt }"><i class="hp" :style="{ width: hpPct + '%' }" /></span></span>
          <span title="法力"><em>法</em><span class="bar"><i class="mp" :style="{ width: mpPct + '%' }" /></span></span>
          <span title="经验"><em>经</em><span class="bar"><i class="xp" :style="{ width: expPct + '%' }" /></span></span>
        </div>
      </div>
      <div v-if="pet" class="hud-pet" :title="pet.name">
        <ActorFigure class="hud-fig" :look="lookForPet(pet.templateId)" />
        <small>{{ pet.tag }} {{ pet.name }}</small>
      </div>
    </div>
    <div class="minimap" :title="map.name">
      <i v-for="chunk in chunks" :key="'land' + chunk.id" class="land" :class="{ here: chunk.id === mapId }" :style="land(chunk)" />
      <i class="dot you" :style="mm(selfWorld.x, selfWorld.y)" />
      <i v-if="dest" class="dot dest" :style="mm(dest.x, dest.y)" />
      <i v-for="pin in pins" :key="pin.key" class="dot" :class="pin.kind === 'portal' ? 'exit' : pin.kind" :title="pin.name" :style="mm(pin.wx, pin.wy)" />
      <ul class="mm-key">
        <li><i class="dot you" />你</li>
        <li><i class="dot exit" />门</li>
        <li><i class="dot stall" />摊</li>
        <li><i class="dot goal" />任</li>
        <li><i class="dot service" />务</li>
        <li><i class="dot flag" />旗</li>
      </ul>
      <b>{{ map.name }}</b>
    </div>
    <div class="coords">{{ Math.round(self.x) }} , {{ Math.round(self.y) }}<small>世界 {{ Math.round(selfWorld.x) }} , {{ Math.round(selfWorld.y) }}</small></div>
    <div v-if="follow" class="gate-banner follow-banner" @click.stop>
      <em>队</em>
      <span>{{ follow.text }}</span>
      <button v-if="!follow.lead && follow.same && follow.far" type="button" @click.stop="walkToLeader">朝队长走</button>
    </div>
    <div v-if="gateHint" class="gate-banner" :class="{ close: gateHint.close }">
      <em>门</em>
      <span>{{ gateHint.close ? '按 E 进入' : '再走近' }}「{{ gateHint.name }}」</span>
    </div>
    <span v-if="clickFx" :key="clickFx.id" class="click-fx" :style="{ left: clickFx.x + 'px', top: clickFx.y + 'px' }" />
    <div v-if="veilKey" :key="veilKey" class="map-veil" />
    <div class="pin you" :class="{ step: walking, cast: casting, mounted: !!mountId }" :style="pinWorld(selfWorld.x, selfWorld.y)">
      <span v-if="selfEmote && emoteLabel(selfEmote)" class="emote-bubble">{{ emoteLabel(selfEmote) }}</span>
      <span v-if="selfTea" class="emote-bubble tea-mark">{{ selfTea }}</span>
      <span v-if="selfQin || selfBoard || selfEave" class="lane-marks">
        <span v-if="selfQin" class="emote-bubble">{{ selfQin }}</span>
        <span v-if="selfBoard" class="emote-bubble">{{ selfBoard }}</span>
        <span v-if="selfEave" class="emote-bubble">{{ selfEave }}</span>
      </span>
      <span v-if="selfSweep || selfLinen || selfWell || selfSlip" class="yard-marks">
        <span v-if="selfSweep" class="emote-bubble">{{ selfSweep }}</span>
        <span v-if="selfLinen" class="emote-bubble">{{ selfLinen }}</span>
        <span v-if="selfWell" class="emote-bubble">{{ selfWell }}</span>
        <span v-if="selfSlip" class="emote-bubble">{{ selfSlip }}</span>
      </span>
      <span v-if="selfScent || selfBell || selfOffer || selfGreet" class="niche-marks">
        <span v-if="selfScent" class="emote-bubble">{{ selfScent }}</span>
        <span v-if="selfBell" class="emote-bubble">{{ selfBell }}</span>
        <span v-if="selfOffer" class="emote-bubble">{{ selfOffer }}</span>
        <span v-if="selfGreet" class="emote-bubble">{{ selfGreet }}</span>
      </span>
      <span v-if="selfSoil || selfTwig || selfLeaf || selfPlot" class="bed-marks">
        <span v-if="selfSoil" class="emote-bubble">{{ selfSoil }}</span>
        <span v-if="selfTwig" class="emote-bubble">{{ selfTwig }}</span>
        <span v-if="selfLeaf" class="emote-bubble">{{ selfLeaf }}</span>
        <span v-if="selfPlot" class="emote-bubble">{{ selfPlot }}</span>
      </span>
      <span v-if="selfInk || selfSheet || selfDesk || selfSay" class="hall-marks">
        <span v-if="selfInk" class="emote-bubble">{{ selfInk }}</span>
        <span v-if="selfSheet" class="emote-bubble">{{ selfSheet }}</span>
        <span v-if="selfDesk" class="emote-bubble">{{ selfDesk }}</span>
        <span v-if="selfSay" class="emote-bubble">{{ selfSay }}</span>
      </span>
      <span v-if="selfWood || selfBowl || selfSoot || selfKin" class="stove-marks">
        <span v-if="selfWood" class="emote-bubble">{{ selfWood }}</span>
        <span v-if="selfBowl" class="emote-bubble">{{ selfBowl }}</span>
        <span v-if="selfSoot" class="emote-bubble">{{ selfSoot }}</span>
        <span v-if="selfKin" class="emote-bubble">{{ selfKin }}</span>
      </span>
      <span v-if="selfHay || selfMash || selfTrough || selfOat" class="crib-marks">
        <span v-if="selfHay" class="emote-bubble">{{ selfHay }}</span>
        <span v-if="selfMash" class="emote-bubble">{{ selfMash }}</span>
        <span v-if="selfTrough" class="emote-bubble">{{ selfTrough }}</span>
        <span v-if="selfOat" class="emote-bubble">{{ selfOat }}</span>
      </span>
      <span v-if="selfGrind || selfSieve || selfQuern || selfMill" class="mill-marks">
        <span v-if="selfGrind" class="emote-bubble">{{ selfGrind }}</span>
        <span v-if="selfSieve" class="emote-bubble">{{ selfSieve }}</span>
        <span v-if="selfQuern" class="emote-bubble">{{ selfQuern }}</span>
        <span v-if="selfMill" class="emote-bubble">{{ selfMill }}</span>
      </span>
      <span v-if="selfNeedle || selfMotif || selfFrame || selfLoom" class="loom-marks">
        <span v-if="selfNeedle" class="emote-bubble">{{ selfNeedle }}</span>
        <span v-if="selfMotif" class="emote-bubble">{{ selfMotif }}</span>
        <span v-if="selfFrame" class="emote-bubble">{{ selfFrame }}</span>
        <span v-if="selfLoom" class="emote-bubble">{{ selfLoom }}</span>
      </span>
      <span v-if="selfBlank || selfGlaze || selfWheel || selfKiln" class="kiln-marks">
        <span v-if="selfBlank" class="emote-bubble">{{ selfBlank }}</span>
        <span v-if="selfGlaze" class="emote-bubble">{{ selfGlaze }}</span>
        <span v-if="selfWheel" class="emote-bubble">{{ selfWheel }}</span>
        <span v-if="selfKiln" class="emote-bubble">{{ selfKiln }}</span>
      </span>
      <span v-if="selfBrew || selfPair || selfAnvil || selfGilt" class="ridge-marks">
        <span v-if="selfBrew" class="emote-bubble">{{ selfBrew }}</span>
        <span v-if="selfPair" class="emote-bubble">{{ selfPair }}</span>
        <span v-if="selfAnvil" class="emote-bubble">{{ selfAnvil }}</span>
        <span v-if="selfGilt" class="emote-bubble">{{ selfGilt }}</span>
      </span>
      <span v-if="selfSeat || selfDrill || selfErrand" class="school-marks">
        <span v-if="selfSeat" class="emote-bubble">{{ selfSeat }}</span>
        <span v-if="selfDrill" class="emote-bubble">{{ selfDrill }}</span>
        <span v-if="selfErrand" class="emote-bubble">{{ selfErrand }}</span>
      </span>
      <span v-if="selfLift || selfFace || selfReel || selfKite" class="kite-marks">
        <span v-if="selfLift" class="emote-bubble">{{ selfLift }}</span>
        <span v-if="selfFace" class="emote-bubble">{{ selfFace }}</span>
        <span v-if="selfReel" class="emote-bubble">{{ selfReel }}</span>
        <span v-if="selfKite" class="emote-bubble">{{ selfKite }}</span>
      </span>
      <span v-if="selfGaze || selfChart || selfWipe || selfStar" class="star-marks">
        <span v-if="selfGaze" class="emote-bubble">{{ selfGaze }}</span>
        <span v-if="selfChart" class="emote-bubble">{{ selfChart }}</span>
        <span v-if="selfWipe" class="emote-bubble">{{ selfWipe }}</span>
        <span v-if="selfStar" class="emote-bubble">{{ selfStar }}</span>
      </span>
      <span v-if="selfWarm || selfMug || selfSlab || selfWine" class="wine-marks">
        <span v-if="selfWarm" class="emote-bubble">{{ selfWarm }}</span>
        <span v-if="selfMug" class="emote-bubble">{{ selfMug }}</span>
        <span v-if="selfSlab" class="emote-bubble">{{ selfSlab }}</span>
        <span v-if="selfWine" class="emote-bubble">{{ selfWine }}</span>
      </span>
      <span v-if="selfSpread || selfVane || selfSwish || selfFan" class="fan-marks">
        <span v-if="selfSpread" class="emote-bubble">{{ selfSpread }}</span>
        <span v-if="selfVane" class="emote-bubble">{{ selfVane }}</span>
        <span v-if="selfSwish" class="emote-bubble">{{ selfSwish }}</span>
        <span v-if="selfFan" class="emote-bubble">{{ selfFan }}</span>
      </span>
      <span v-if="selfArrange || selfBloom || selfVase || selfFlora" class="flora-marks">
        <span v-if="selfArrange" class="emote-bubble">{{ selfArrange }}</span>
        <span v-if="selfBloom" class="emote-bubble">{{ selfBloom }}</span>
        <span v-if="selfVase" class="emote-bubble">{{ selfVase }}</span>
        <span v-if="selfFlora" class="emote-bubble">{{ selfFlora }}</span>
      </span>
      <span v-if="selfHoist || selfCanopy || selfWhisk || selfParasol" class="parasol-marks">
        <span v-if="selfHoist" class="emote-bubble">{{ selfHoist }}</span>
        <span v-if="selfCanopy" class="emote-bubble">{{ selfCanopy }}</span>
        <span v-if="selfWhisk" class="emote-bubble">{{ selfWhisk }}</span>
        <span v-if="selfParasol" class="emote-bubble">{{ selfParasol }}</span>
      </span>
      <span v-if="selfSteam || selfCake || selfTray || selfPastry" class="pastry-marks">
        <span v-if="selfSteam" class="emote-bubble">{{ selfSteam }}</span>
        <span v-if="selfCake" class="emote-bubble">{{ selfCake }}</span>
        <span v-if="selfTray" class="emote-bubble">{{ selfTray }}</span>
        <span v-if="selfPastry" class="emote-bubble">{{ selfPastry }}</span>
      </span>
      <span v-if="selfPaint || selfCandy || selfPlank || selfSugar" class="sugar-marks">
        <span v-if="selfPaint" class="emote-bubble">{{ selfPaint }}</span>
        <span v-if="selfCandy" class="emote-bubble">{{ selfCandy }}</span>
        <span v-if="selfPlank" class="emote-bubble">{{ selfPlank }}</span>
        <span v-if="selfSugar" class="emote-bubble">{{ selfSugar }}</span>
      </span>
      <span v-if="selfBraid || selfCord || selfFray || selfKnot" class="knot-marks">
        <span v-if="selfBraid" class="emote-bubble">{{ selfBraid }}</span>
        <span v-if="selfCord" class="emote-bubble">{{ selfCord }}</span>
        <span v-if="selfFray" class="emote-bubble">{{ selfFray }}</span>
        <span v-if="selfKnot" class="emote-bubble">{{ selfKnot }}</span>
      </span>
      <span v-if="selfQin === '琴'" class="qin-notes" aria-hidden="true"><i /><i /><i /></span>
      <span v-if="selfEave" class="eave-hem" aria-hidden="true"><i /></span>
      <span v-if="wornTitle" class="plate-title">{{ wornTitle }}</span>
      <span class="plate-line"><em class="badge">{{ game.profile?.level }}</em><span>你</span><small v-if="selfTrail" class="trail-pip">{{ selfTrail }}</small></span>
      <span class="ride" :class="{ on: !!mountId, ['emote-' + selfEmote]: !!selfEmote, 'niche-bow': selfGreet === '安', 'bed-lean': selfPlot === '圃', 'hall-nod': selfSay === '句', 'stove-bow': selfKin === '火', 'crib-dip': selfOat === '秣', 'mill-lean': selfMill === '碾', 'loom-tilt': selfLoom === '绣', 'kiln-brace': selfKiln === '窑', 'ridge-lean': selfGilt === '金', 'school-bow': selfSeat === '师', 'kite-gaze': selfKite === '翔', 'star-look': selfStar === '星', 'wine-sip': selfWine === '酒', 'fan-wave': selfFan === '扇', 'flora-lean': selfFlora === '问', 'parasol-tilt': selfParasol === '问', 'pastry-lean': selfPastry === '问', 'sugar-lean': selfSugar === '问', 'knot-lean': selfKnot === '问' }">
        <MountGlyph v-if="mountId" :id="mountId" />
        <ActorFigure :look="selfLook" :facing="facing" :step="walking" />
      </span>
    </div>
    <div v-if="dest" class="pin dest" :style="pinWorld(dest.x, dest.y)">去</div>
    <span
      v-for="hit in floats"
      :key="hit.id"
      class="float"
      :class="{ crit: hit.crit, heal: hit.kind === 'heal', miss: hit.kind === 'miss' || hit.kind === 'text', guarded: hit.guarded }"
      :style="pinWorld(hit.wx, hit.wy)"
    >{{ hit.text }}</span>
    <button
      v-for="spot in spots"
      :key="spot.key"
      class="tag plate"
      :class="{
        exit: spot.kind === 'portal',
        foe: spot.kind === 'pack' || spot.kind === 'monster',
        mate: spot.kind === 'player',
        figure: figured(spot.kind),
        ['rank-' + (spot.role || '')]: spot.role === 'elite' || spot.role === 'boss' || spot.role === 'world',
        here: hereId === spot.key,
        goal: guideKey === spot.key,
        turnin: spot.npc && markOf(spot.npc) === 'turnin',
        offer: spot.npc && (markOf(spot.npc) === 'offer' || markOf(spot.npc) === 'talk'),
        seam: spot.mapId !== mapId,
      }"
      :style="at(spot.key)"
      @click="openSpot(spot)"
    >
      <span v-if="spot.title" class="plate-title">{{ spot.title }}</span>
      <span class="plate-line">
        <i v-if="spot.npc && markOf(spot.npc) === 'turnin'" class="qmark">?</i>
        <i v-else-if="spot.npc && (markOf(spot.npc) === 'offer' || markOf(spot.npc) === 'talk')" class="qmark">!</i>
        <em v-if="spot.badge" class="badge">{{ spot.badge }}</em>
        <span class="plate-name">{{ spot.name }}<template v-if="spot.count && spot.count > 1"> ×{{ spot.count }}</template></span>
        <small v-if="spot.trail" class="trail-pip">{{ spot.trail }}</small>
        <small v-if="spot.kind === 'player'">交易</small><small v-else-if="spot.kind === 'stall'">摊</small><small v-else-if="spot.kind === 'portal'">{{ spot.mapId === mapId ? '进入' : '邻门' }}</small><small v-else-if="spot.mapId !== mapId">界外</small>
      </span>
      <small v-if="spot.kind === 'stall' && spot.sign" class="stall-sign">{{ spot.sign }}</small>
      <span v-if="spot.emote && emoteLabel(spot.emote)" class="emote-bubble">{{ emoteLabel(spot.emote) }}</span>
      <span v-if="spot.tea" class="emote-bubble tea-mark">{{ spot.tea }}</span>
      <span v-if="spot.qin || spot.board || spot.eave" class="lane-marks">
        <span v-if="spot.qin" class="emote-bubble">{{ spot.qin }}</span>
        <span v-if="spot.board" class="emote-bubble">{{ spot.board }}</span>
        <span v-if="spot.eave" class="emote-bubble">{{ spot.eave }}</span>
      </span>
      <span v-if="spot.sweep || spot.linen || spot.well || spot.slip" class="yard-marks">
        <span v-if="spot.sweep" class="emote-bubble">{{ spot.sweep }}</span>
        <span v-if="spot.linen" class="emote-bubble">{{ spot.linen }}</span>
        <span v-if="spot.well" class="emote-bubble">{{ spot.well }}</span>
        <span v-if="spot.slip" class="emote-bubble">{{ spot.slip }}</span>
      </span>
      <span v-if="spot.scent || spot.bell || spot.offer || spot.greet" class="niche-marks">
        <span v-if="spot.scent" class="emote-bubble">{{ spot.scent }}</span>
        <span v-if="spot.bell" class="emote-bubble">{{ spot.bell }}</span>
        <span v-if="spot.offer" class="emote-bubble">{{ spot.offer }}</span>
        <span v-if="spot.greet" class="emote-bubble">{{ spot.greet }}</span>
      </span>
      <span v-if="spot.soil || spot.twig || spot.leaf || spot.plot" class="bed-marks">
        <span v-if="spot.soil" class="emote-bubble">{{ spot.soil }}</span>
        <span v-if="spot.twig" class="emote-bubble">{{ spot.twig }}</span>
        <span v-if="spot.leaf" class="emote-bubble">{{ spot.leaf }}</span>
        <span v-if="spot.plot" class="emote-bubble">{{ spot.plot }}</span>
      </span>
      <span v-if="spot.ink || spot.sheet || spot.desk || spot.say" class="hall-marks">
        <span v-if="spot.ink" class="emote-bubble">{{ spot.ink }}</span>
        <span v-if="spot.sheet" class="emote-bubble">{{ spot.sheet }}</span>
        <span v-if="spot.desk" class="emote-bubble">{{ spot.desk }}</span>
        <span v-if="spot.say" class="emote-bubble">{{ spot.say }}</span>
      </span>
      <span v-if="spot.hay || spot.mash || spot.trough || spot.oat" class="crib-marks">
        <span v-if="spot.hay" class="emote-bubble">{{ spot.hay }}</span>
        <span v-if="spot.mash" class="emote-bubble">{{ spot.mash }}</span>
        <span v-if="spot.trough" class="emote-bubble">{{ spot.trough }}</span>
        <span v-if="spot.oat" class="emote-bubble">{{ spot.oat }}</span>
      </span>
      <span v-if="spot.grind || spot.sieve || spot.quern || spot.mill" class="mill-marks">
        <span v-if="spot.grind" class="emote-bubble">{{ spot.grind }}</span>
        <span v-if="spot.sieve" class="emote-bubble">{{ spot.sieve }}</span>
        <span v-if="spot.quern" class="emote-bubble">{{ spot.quern }}</span>
        <span v-if="spot.mill" class="emote-bubble">{{ spot.mill }}</span>
      </span>
      <span v-if="spot.needle || spot.motif || spot.frame || spot.loom" class="loom-marks">
        <span v-if="spot.needle" class="emote-bubble">{{ spot.needle }}</span>
        <span v-if="spot.motif" class="emote-bubble">{{ spot.motif }}</span>
        <span v-if="spot.frame" class="emote-bubble">{{ spot.frame }}</span>
        <span v-if="spot.loom" class="emote-bubble">{{ spot.loom }}</span>
      </span>
      <span v-if="spot.blank || spot.glaze || spot.wheel || spot.kiln" class="kiln-marks">
        <span v-if="spot.blank" class="emote-bubble">{{ spot.blank }}</span>
        <span v-if="spot.glaze" class="emote-bubble">{{ spot.glaze }}</span>
        <span v-if="spot.wheel" class="emote-bubble">{{ spot.wheel }}</span>
        <span v-if="spot.kiln" class="emote-bubble">{{ spot.kiln }}</span>
      </span>
      <span v-if="spot.brew || spot.pair || spot.anvil || spot.gilt" class="ridge-marks">
        <span v-if="spot.brew" class="emote-bubble">{{ spot.brew }}</span>
        <span v-if="spot.pair" class="emote-bubble">{{ spot.pair }}</span>
        <span v-if="spot.anvil" class="emote-bubble">{{ spot.anvil }}</span>
        <span v-if="spot.gilt" class="emote-bubble">{{ spot.gilt }}</span>
      </span>
      <span v-if="spot.seat || spot.drill || spot.errand" class="school-marks">
        <span v-if="spot.seat" class="emote-bubble">{{ spot.seat }}</span>
        <span v-if="spot.drill" class="emote-bubble">{{ spot.drill }}</span>
        <span v-if="spot.errand" class="emote-bubble">{{ spot.errand }}</span>
      </span>
      <span v-if="spot.lift || spot.face || spot.reel || spot.kite" class="kite-marks">
        <span v-if="spot.lift" class="emote-bubble">{{ spot.lift }}</span>
        <span v-if="spot.face" class="emote-bubble">{{ spot.face }}</span>
        <span v-if="spot.reel" class="emote-bubble">{{ spot.reel }}</span>
        <span v-if="spot.kite" class="emote-bubble">{{ spot.kite }}</span>
      </span>
      <span v-if="spot.gaze || spot.chart || spot.wipe || spot.star" class="star-marks">
        <span v-if="spot.gaze" class="emote-bubble">{{ spot.gaze }}</span>
        <span v-if="spot.chart" class="emote-bubble">{{ spot.chart }}</span>
        <span v-if="spot.wipe" class="emote-bubble">{{ spot.wipe }}</span>
        <span v-if="spot.star" class="emote-bubble">{{ spot.star }}</span>
      </span>
      <span v-if="spot.warm || spot.mug || spot.slab || spot.wine" class="wine-marks">
        <span v-if="spot.warm" class="emote-bubble">{{ spot.warm }}</span>
        <span v-if="spot.mug" class="emote-bubble">{{ spot.mug }}</span>
        <span v-if="spot.slab" class="emote-bubble">{{ spot.slab }}</span>
        <span v-if="spot.wine" class="emote-bubble">{{ spot.wine }}</span>
      </span>
      <span v-if="spot.spread || spot.vane || spot.swish || spot.fan" class="fan-marks">
        <span v-if="spot.spread" class="emote-bubble">{{ spot.spread }}</span>
        <span v-if="spot.vane" class="emote-bubble">{{ spot.vane }}</span>
        <span v-if="spot.swish" class="emote-bubble">{{ spot.swish }}</span>
        <span v-if="spot.fan" class="emote-bubble">{{ spot.fan }}</span>
      </span>
      <span v-if="spot.arrange || spot.bloom || spot.vase || spot.flora" class="flora-marks">
        <span v-if="spot.arrange" class="emote-bubble">{{ spot.arrange }}</span>
        <span v-if="spot.bloom" class="emote-bubble">{{ spot.bloom }}</span>
        <span v-if="spot.vase" class="emote-bubble">{{ spot.vase }}</span>
        <span v-if="spot.flora" class="emote-bubble">{{ spot.flora }}</span>
      </span>
      <span v-if="spot.hoist || spot.canopy || spot.whisk || spot.parasol" class="parasol-marks">
        <span v-if="spot.hoist" class="emote-bubble">{{ spot.hoist }}</span>
        <span v-if="spot.canopy" class="emote-bubble">{{ spot.canopy }}</span>
        <span v-if="spot.whisk" class="emote-bubble">{{ spot.whisk }}</span>
        <span v-if="spot.parasol" class="emote-bubble">{{ spot.parasol }}</span>
      </span>
      <span v-if="spot.steam || spot.cake || spot.tray || spot.pastry" class="pastry-marks">
        <span v-if="spot.steam" class="emote-bubble">{{ spot.steam }}</span>
        <span v-if="spot.cake" class="emote-bubble">{{ spot.cake }}</span>
        <span v-if="spot.tray" class="emote-bubble">{{ spot.tray }}</span>
        <span v-if="spot.pastry" class="emote-bubble">{{ spot.pastry }}</span>
      </span>
      <span v-if="spot.paint || spot.candy || spot.plank || spot.sugar" class="sugar-marks">
        <span v-if="spot.paint" class="emote-bubble">{{ spot.paint }}</span>
        <span v-if="spot.candy" class="emote-bubble">{{ spot.candy }}</span>
        <span v-if="spot.plank" class="emote-bubble">{{ spot.plank }}</span>
        <span v-if="spot.sugar" class="emote-bubble">{{ spot.sugar }}</span>
      </span>
      <span v-if="spot.braid || spot.cord || spot.fray || spot.knot" class="knot-marks">
        <span v-if="spot.braid" class="emote-bubble">{{ spot.braid }}</span>
        <span v-if="spot.cord" class="emote-bubble">{{ spot.cord }}</span>
        <span v-if="spot.fray" class="emote-bubble">{{ spot.fray }}</span>
        <span v-if="spot.knot" class="emote-bubble">{{ spot.knot }}</span>
      </span>
      <span v-if="spot.wood || spot.bowl || spot.soot || spot.kin" class="stove-marks">
        <span v-if="spot.wood" class="emote-bubble">{{ spot.wood }}</span>
        <span v-if="spot.bowl" class="emote-bubble">{{ spot.bowl }}</span>
        <span v-if="spot.soot" class="emote-bubble">{{ spot.soot }}</span>
        <span v-if="spot.kin" class="emote-bubble">{{ spot.kin }}</span>
      </span>
      <span v-if="figured(spot.kind)" class="ride" :class="{ on: !!spot.mount, ['emote-' + spot.emote]: !!spot.emote, 'niche-bow': spot.greet === '安', 'bed-lean': spot.plot === '圃', 'hall-nod': spot.say === '句', 'stove-bow': spot.kin === '火', 'crib-dip': spot.oat === '秣', 'mill-lean': spot.mill === '碾', 'loom-tilt': spot.loom === '绣', 'kiln-brace': spot.kiln === '窑', 'ridge-lean': spot.gilt === '金', 'school-bow': spot.seat === '师', 'kite-gaze': spot.kite === '翔', 'star-look': spot.star === '星', 'wine-sip': spot.wine === '酒', 'fan-wave': spot.fan === '扇', 'flora-lean': spot.flora === '问', 'parasol-tilt': spot.parasol === '问', 'pastry-lean': spot.pastry === '问', 'sugar-lean': spot.sugar === '问', 'knot-lean': spot.knot === '问' }">
        <MountGlyph v-if="spot.mount" :id="spot.mount" />
        <ActorFigure :look="actorLook(spot)" :facing="actorFace(spot)" :step="actorStep(spot)" :pip="spot.role === 'elite' || spot.role === 'boss' || spot.role === 'world'" />
      </span>
    </button>
  </div>
  <div v-else class="scene empty-scene">地图还在加载</div>
</template>
