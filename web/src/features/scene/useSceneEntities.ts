/** 场景实体、镇上痕迹、名字牌排布和小地图标记。 */

import { copyActionFields } from '../../game/actionMarks'
import { nearestPacks, type CrowdMob } from '../../game/crowd'
import { questGuide, type QuestRow } from '../../game/guide'
import { nodeFocus, npcFocus, npcMark, portalFocus } from '../../game/npc'
import { seasonVeil } from '../../game/veil'
import { useDropFlash } from '../../game/motion'
import { worldToScreen } from '../../game/camera'
import { townBag, textOf, type SceneGame, type Spot, type TownAct, type TownSpot } from './sceneShared'
import type { SceneCamera } from './useCamera'

export function useSceneEntities(game: SceneGame, camera: SceneCamera) {
  const { mapId, map, self, chunks, hereChunk, worldOf, onScreen, frame, pinWorld } = camera
const pet = (() => {
  const pets = game.profile?.pets ?? []
  const beast = pets.find((item: { deployed?: boolean }) => item.deployed)
  if (beast) return { ...beast, tag: '出战' }
  const carried = pets.find((item: { active?: boolean }) => item.active)
  if (carried) return { ...carried, tag: carried.role === 'pet' ? '携带' : '光环' }
  return null
})()
const hpPct = ((self.maxHp ? Math.max(0, (self.hp / self.maxHp) * 100) : 0))
const hpHurt = useDropFlash(() => Number(self?.hp)).value
const mpPct = ((self.maxMp ? Math.max(0, (self.mp / self.maxMp) * 100) : 0))
const expPct = ((game.profile?.expMax ? Math.max(0, (Number(game.profile.exp) / Number(game.profile.expMax)) * 100) : 0))
const periodId = (String(game.profile?.period || 'day'))
const weatherId = (String(game.profile?.weather?.id || 'clear'))
/** 雨、雪、风在场景上落一点轻粒子。晴天不铺。 */
const moteKind = (() => {
  const sky = weatherId
  if (sky === 'rain' || sky === 'storm') return 'rain'
  if (sky === 'snow') return 'snow'
  if (sky === 'wind') return 'wind'
  return ''
})()
/** 镇灯只在星落镇的清晨、黄昏和夜里铺一层。不改坐标和属性。 */
const townKind = (hereChunk?.kind || '')
const townDawn = (townKind === 'town' && periodId === 'morning')
const season = (seasonVeil(game.profile?.veils ?? game.config?.veils, mapId, periodId))
const lakeLamps = (() => {
  if (mapId !== 'wild_moonlake') return [] as { key: string; name: string; wx: number; wy: number }[]
  const rows = (game.snap?.lamps ?? []) as { name?: string; x: number; y: number }[]
  return rows.map((row, index) => {
    const world = worldOf(mapId, Number(row.x) || 0, Number(row.y) || 0)
    return { key: `${index}:${row.name || ''}`, name: String(row.name || ''), wx: world.x, wy: world.y }
  })
})()
const townLamps = (() => {
  if (townKind !== 'town') return [] as { left: string; top: string }[]
  const period = periodId
  if (period !== 'dusk' && period !== 'night' && period !== 'late') return []
  return [
    { left: '18%', top: '70%' },
    { left: '42%', top: '56%' },
    { left: '66%', top: '74%' },
    { left: '82%', top: '48%' },
  ]
})()
const monsters = ((game.snap?.entities ?? []).filter((entity: { kind: string; alive: boolean; seam?: boolean; afar?: boolean; mapId?: string }) => entity.kind === 'monster' && entity.alive && !entity.seam && !entity.afar && (!entity.mapId || entity.mapId === mapId)))
const afar = ((game.snap?.entities ?? []).filter((entity: { afar?: boolean; seam?: boolean }) => entity.afar && !entity.seam))
const people = ((game.snap?.entities ?? []).filter((entity: { kind: string; seam?: boolean; afar?: boolean; mapId?: string }) => entity.kind === 'player' && !entity.seam && !entity.afar && (!entity.mapId || entity.mapId === mapId)))
const stalls = ((game.snap?.entities ?? []).filter((entity: { kind: string; seam?: boolean; afar?: boolean; mapId?: string }) => entity.kind === 'stall' && !entity.seam && !entity.afar && (!entity.mapId || entity.mapId === mapId)))
const packs = (nearestPacks(monsters.map((mob) => ({
  id: mob.id,
  name: mob.name || '',
  templateId: mob.templateId || '',
  x: mob.x,
  y: mob.y,
  role: mob.role,
  capturable: mob.capturable,
  hp: mob.hp,
  maxHp: mob.maxHp,
})) as CrowdMob[], self))
const guide = (questGuide((game.profile?.quests ?? []) as QuestRow[], game.config as Parameters<typeof questGuide>[1], mapId, packs))
const guideKey = (guide?.key ?? '')
const townBirds = (() => {
  if (mapId !== 'town_starfall') return [] as { key: string; name: string; wx: number; wy: number }[]
  const rows = (game.snap?.birds ?? []) as { name?: string; x: number; y: number }[]
  return rows.map((row, index) => {
    const world = worldOf(mapId, Number(row.x) || 0, Number(row.y) || 0)
    return { key: `${index}:${row.name || ''}`, name: String(row.name || ''), wx: world.x, wy: world.y }
  })
})()
const porchPin = (() => {
  if (mapId !== 'town_starfall') return null
  const lane = townBag(game.profile, 'lane')
  const eave = lane?.eave as TownAct & { porch?: TownSpot } | undefined
  const porch = eave?.porch
  if (!porch) return null
  const x = Number(porch.x) || 0
  const y = Number(porch.y) || 0
  const world = worldOf(mapId, x, y)
  const dx = Number(self.x) - x
  const dy = Number(self.y) - y
  return { x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(porch.near || 80) }
})()
function townMarks(key: string) {
  if (mapId !== 'town_starfall') return [] as { key: string; name: string; wx: number; wy: number; color: string; text: string; clothName: string; scentName: string; offerName: string; twigName: string; sheetName: string; bowlName: string; mashName: string; sieveName: string; motifName: string; glazeName: string; pairName: string; drillName: string; faceName: string; chartName: string; mugName: string; bloomName: string; canopyName: string; cakeName: string; candyName: string; cordName: string; vaneName: string }[]
  const rows = (game.snap?.[key] ?? []) as { name?: string; x: number; y: number; color?: string; text?: string; clothName?: string; scentName?: string; offerName?: string; twigName?: string; sheetName?: string; bowlName?: string; mashName?: string; sieveName?: string; motifName?: string; glazeName?: string; pairName?: string; drillName?: string; faceName?: string; chartName?: string; mugName?: string; bloomName?: string; canopyName?: string; cakeName?: string; candyName?: string; cordName?: string }[]
  return rows.map((row, index) => {
    const world = worldOf(mapId, Number(row.x) || 0, Number(row.y) || 0)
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
      vaneName: '',
    }
  })
}
const yardSweeps = (townMarks('sweeps'))
const yardLinens = (townMarks('linens'))
const yardPapers = (townMarks('slips'))
const yardPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const yard = townBag(game.profile, 'yard')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 72) }]
  })
})()
const nicheSticks = (townMarks('scents'))
const nichePlates = (townMarks('offers'))
const nichePins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const niche = townBag(game.profile, 'niche')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 52) }]
  })
})()
const bedMounds = (townMarks('soils'))
const bedTwigs = (townMarks('twigs'))
const bedPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const bed = townBag(game.profile, 'bed')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 56) }]
  })
})()
const hallInks = (townMarks('inks'))
const hallSheets = (townMarks('sheets'))
const hallPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const hall = townBag(game.profile, 'hall')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 56) }]
  })
})()
const hallDesk = (hallPins.find((pin) => pin.kind === 'desk') || null)
const stoveWoods = (townMarks('woods'))
const stoveBowls = (townMarks('bowls'))
const stovePins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const stove = townBag(game.profile, 'stove')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 56) }]
  })
})()
const stoveSoot = (stovePins.find((pin) => pin.kind === 'soot') || null)
const cribHays = (townMarks('hays'))
const cribMashes = (townMarks('mashes'))
const cribPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const crib = townBag(game.profile, 'crib')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 56) }]
  })
})()
const cribTrough = (cribPins.find((pin) => pin.kind === 'trough') || null)
const millGrinds = (townMarks('grinds'))
const millSieves = (townMarks('sieves'))
const millPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const mill = townBag(game.profile, 'mill')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 52) }]
  })
})()
const millStone = (millPins.find((pin) => pin.kind === 'grind') || null)
const loomNeedles = (townMarks('needles'))
const loomMotifs = (townMarks('motifs'))
const loomPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const loom = townBag(game.profile, 'loom')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 52) }]
  })
})()
const loomFrame = (loomPins.find((pin) => pin.kind === 'frame') || null)
const kilnBlanks = (townMarks('blanks'))
const kilnGlazes = (townMarks('glazes'))
const kilnPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const kiln = townBag(game.profile, 'kiln')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 52) }]
  })
})()
const kilnWheel = (kilnPins.find((pin) => pin.kind === 'wheel') || null)
const ridgeBrews = (townMarks('brews'))
const ridgeNests = (townMarks('nests'))
const ridgePins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const ridge = townBag(game.profile, 'ridge')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})()
const ridgeAnvil = (ridgePins.find((pin) => pin.kind === 'anvil') || null)
const schoolSeats = (townMarks('seats'))
const schoolDrills = (townMarks('drills'))
const schoolPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const school = townBag(game.profile, 'school')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})()
const schoolMat = (schoolPins.find((pin) => pin.kind === 'seat') || null)
const kiteLifts = (townMarks('lifts'))
const kiteFaces = (townMarks('faces'))
const kitePins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const kite = townBag(game.profile, 'kite')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})()
const kiteReel = (kitePins.find((pin) => pin.kind === 'reel') || null)
const starGazes = (townMarks('gazes'))
const starCharts = (townMarks('charts'))
const starPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const star = townBag(game.profile, 'star')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})()
const starDeck = (starPins.find((pin) => pin.kind === 'wipe') || null)
const wineWarms = (townMarks('warms'))
const wineMugs = (townMarks('mugs'))
const winePins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const wine = townBag(game.profile, 'wine')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})()
const wineDeck = (winePins.find((pin) => pin.kind === 'slab') || null)
const fanSpreads = (townMarks('spreads'))
const fanVanes = (townMarks('vanes'))
const fanPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const fan = townBag(game.profile, 'fan')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})()
const fanDeck = (fanPins.find((pin) => pin.kind === 'swish') || null)
const floraArranges = (townMarks('arranges'))
const floraBlooms = (townMarks('blooms'))
const floraPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const flora = townBag(game.profile, 'flora')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})()
const floraDeck = (floraPins.find((pin) => pin.kind === 'vase') || null)
const parasolHoists = (townMarks('hoists'))
const parasolCanopies = (townMarks('canopies'))
const parasolPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const parasol = townBag(game.profile, 'parasol')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})()
const parasolDeck = (parasolPins.find((pin) => pin.kind === 'whisk') || null)
const pastrySteams = (townMarks('steams'))
const pastryCakes = (townMarks('cakes'))
const pastryPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const pastry = townBag(game.profile, 'pastry')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})()
const pastryDeck = (pastryPins.find((pin) => pin.kind === 'tray') || null)
const sugarPaints = (townMarks('paints'))
const sugarCandies = (townMarks('candies'))
const sugarPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const sugar = townBag(game.profile, 'sugar')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})()
const sugarDeck = (sugarPins.find((pin) => pin.kind === 'plank') || null)
const knotBraids = (townMarks('braids'))
const knotCords = (townMarks('cords'))
const knotPins = (() => {
  if (mapId !== 'town_starfall') return [] as { kind: string; label: string; title: string; x: number; y: number; wx: number; wy: number; near: boolean }[]
  const knot = townBag(game.profile, 'knot')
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
    const world = worldOf(mapId, x, y)
    const dx = Number(self.x) - x
    const dy = Number(self.y) - y
    return [{ kind: spec.kind, label: spec.label, title: spec.title, x, y, wx: world.x, wy: world.y, near: Math.hypot(dx, dy) <= Number(spot.near || 32) }]
  })
})()
const knotDeck = (knotPins.find((pin) => pin.kind === 'fray') || null)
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
function figured(kind: string) {
  return kind === 'npc' || kind === 'pack' || kind === 'monster' || kind === 'player'
}

const configOf = (id: string) => game.config?.maps?.find((item: { id: string }) => item.id === id)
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

const spots = (() => {
  const list: Spot[] = []
  const add = (spot: Spot) => {
    if (onScreen(spot.wx, spot.wy)) list.push(spot)
  }
  for (const chunk of chunks) {
    const cfg = configOf(chunk.id)
    if (!cfg) continue
    for (const portal of cfg.portals ?? []) {
      const world = worldOf(chunk.id, portal.x, portal.y)
      add({ key: chunk.id === mapId ? `p:${portal.label}` : `p:${chunk.id}:${portal.label}`, kind: 'portal', name: portal.label || '', badge: '门', wx: world.x, wy: world.y, x: portal.x, y: portal.y, mapId: chunk.id, focus: portalFocus(portal.x, portal.y) })
    }
    for (const node of cfg.nodes ?? []) {
      const world = worldOf(chunk.id, node.x, node.y)
      add({ key: node.id, kind: 'node', name: node.name, badge: '采', wx: world.x, wy: world.y, x: node.x, y: node.y, mapId: chunk.id, focus: nodeFocus(node.id) })
    }
  }
  for (const npc of game.config?.npcs ?? []) {
    if (!chunks.some((chunk) => chunk.id === npc.mapId)) continue
    const world = worldOf(npc.mapId, npc.x, npc.y)
    add({ key: npc.id, kind: 'npc', name: npc.name, badge: shortTitle(npc.title), wx: world.x, wy: world.y, x: npc.x, y: npc.y, mapId: npc.mapId, focus: npcFocus(npc.id), npc })
  }
  for (const pack of packs) {
    const world = worldOf(mapId, pack.x, pack.y)
    add({ key: pack.templateId, kind: 'pack', name: pack.name, badge: roleBadge(pack.role, pack.templateId), wx: world.x, wy: world.y, x: pack.x, y: pack.y, mapId: mapId, id: pack.id, count: pack.count, templateId: pack.templateId, role: pack.role })
  }
  for (const person of people) {
    const world = person.worldX != null ? { x: Number(person.worldX), y: Number(person.worldY) } : worldOf(mapId, person.x, person.y)
    add({ key: 'who:' + person.id, kind: 'player', name: textOf(person.name), badge: person.level ? String(person.level) : '旅', wx: world.x, wy: world.y, x: person.x, y: person.y, mapId: mapId, id: person.id, weapon: person.templateId, mount: textOf(person.mount), dye: textOf(person.dye), sash: textOf(person.sash), emote: textOf(person.emote), tea: textOf(person.tea), qin: textOf(person.qin), board: textOf(person.board), eave: textOf(person.eave), sweep: textOf(person.sweep), linen: textOf(person.linen), well: textOf(person.well), slip: textOf(person.slip), scent: textOf(person.scent), bell: textOf(person.bell), offer: textOf(person.offer), greet: textOf(person.greet), soil: textOf(person.soil), twig: textOf(person.twig), leaf: textOf(person.leaf), plot: textOf(person.plot), ink: textOf(person.ink), sheet: textOf(person.sheet), desk: textOf(person.desk), say: textOf(person.say), wood: textOf(person.wood), bowl: textOf(person.bowl), soot: textOf(person.soot), kin: textOf(person.kin), hay: textOf(person.hay), mash: textOf(person.mash), trough: textOf(person.trough), oat: textOf(person.oat), grind: textOf(person.grind), sieve: textOf(person.sieve), quern: textOf(person.quern), mill: textOf(person.mill), needle: textOf(person.needle), motif: textOf(person.motif), frame: textOf(person.frame), loom: textOf(person.loom), blank: textOf(person.blank), glaze: textOf(person.glaze), wheel: textOf(person.wheel), kiln: textOf(person.kiln), brew: textOf(person.brew), pair: textOf(person.pair), anvil: textOf(person.anvil), gilt: textOf(person.gilt), seat: textOf(person.seat), drill: textOf(person.drill), errand: textOf(person.errand), lift: textOf(person.lift), face: textOf(person.face), reel: textOf(person.reel), kite: textOf(person.kite), gaze: textOf(person.gaze), chart: textOf(person.chart), wipe: textOf(person.wipe), star: textOf(person.star), ...copyActionFields(person as Record<string, unknown>), trail: textOf(person.trail), title: textOf(person.title) })
  }
  for (const stall of stalls) {
    const world = stall.worldX != null ? { x: Number(stall.worldX), y: Number(stall.worldY) } : worldOf(mapId, stall.x, stall.y)
    add({ key: stall.id, kind: 'stall', name: stall.name || '', badge: '摊', wx: world.x, wy: world.y, x: stall.x, y: stall.y, mapId: mapId, stallId: stall.stallId, sign: stall.sign || '' })
  }
  for (const mark of afar) {
    const world = mark.worldX != null ? { x: Number(mark.worldX), y: Number(mark.worldY) } : worldOf(mark.mapId || mapId, mark.x, mark.y)
    add({ key: 'afar:' + mark.id, kind: mark.kind, name: textOf(mark.name), badge: plateBadge(mark.kind, mark), wx: world.x, wy: world.y, x: mark.x, y: mark.y, mapId: mark.mapId || mapId, id: mark.id, stallId: mark.stallId, sign: textOf(mark.sign), templateId: mark.templateId, role: mark.role, weapon: mark.kind === 'player' ? mark.templateId : undefined, mount: textOf(mark.mount), dye: textOf(mark.dye), sash: textOf(mark.sash), emote: textOf(mark.emote), tea: textOf(mark.tea), qin: textOf(mark.qin), board: textOf(mark.board), eave: textOf(mark.eave), sweep: textOf(mark.sweep), linen: textOf(mark.linen), well: textOf(mark.well), slip: textOf(mark.slip), scent: textOf(mark.scent), bell: textOf(mark.bell), offer: textOf(mark.offer), greet: textOf(mark.greet), soil: textOf(mark.soil), twig: textOf(mark.twig), leaf: textOf(mark.leaf), plot: textOf(mark.plot), ink: textOf(mark.ink), sheet: textOf(mark.sheet), desk: textOf(mark.desk), say: textOf(mark.say), wood: textOf(mark.wood), bowl: textOf(mark.bowl), soot: textOf(mark.soot), kin: textOf(mark.kin), hay: textOf(mark.hay), mash: textOf(mark.mash), trough: textOf(mark.trough), oat: textOf(mark.oat), grind: textOf(mark.grind), sieve: textOf(mark.sieve), quern: textOf(mark.quern), mill: textOf(mark.mill), needle: textOf(mark.needle), motif: textOf(mark.motif), frame: textOf(mark.frame), loom: textOf(mark.loom), blank: textOf(mark.blank), glaze: textOf(mark.glaze), wheel: textOf(mark.wheel), kiln: textOf(mark.kiln), brew: textOf(mark.brew), pair: textOf(mark.pair), anvil: textOf(mark.anvil), gilt: textOf(mark.gilt), seat: textOf(mark.seat), drill: textOf(mark.drill), errand: textOf(mark.errand), lift: textOf(mark.lift), face: textOf(mark.face), reel: textOf(mark.reel), kite: textOf(mark.kite), gaze: textOf(mark.gaze), chart: textOf(mark.chart), wipe: textOf(mark.wipe), star: textOf(mark.star), ...copyActionFields(mark as Record<string, unknown>), trail: textOf(mark.trail), title: textOf(mark.title) })
  }
  return list
})()

const laidMarks = (() => {
  const marks = spots.map((spot) => ({ ...spot, ...worldToScreen(frame, spot.wx, spot.wy) }))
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
    mark.x = Math.min(frame.viewW - 8, Math.max(8, mark.x))
    mark.y = Math.min(frame.viewH - 8, Math.max(8, mark.y))
  }
  return marks
})()
const laid = (() => {
  const at: Record<string, { left: string; top: string }> = {}
  for (const mark of laidMarks) {
    at[mark.key] = {
      left: `${mark.x}px`,
      top: `${mark.y}px`,
    }
  }
  return at
})()

function at(key: string) {
  return laid[key] ?? { left: '50%', top: '50%' }
}
function markOf(npc: { id: string; name: string }) {
  return npcMark(npc, game.profile as Parameters<typeof npcMark>[1])
}
const servicePanels = ['shop', 'bank', 'travel', 'guild', 'craft']
/** 小地图标记不跟名字牌的屏幕裁剪走。门、镇上的事务、摊、任务和自己插的旗都画在镜头窗口里。 */
const pins = (() => {
  const list: { key: string; kind: string; wx: number; wy: number; name: string }[] = []
  for (const chunk of chunks) {
    const cfg = configOf(chunk.id)
    if (!cfg) continue
    for (const portal of cfg.portals ?? []) {
      const world = worldOf(chunk.id, portal.x, portal.y)
      list.push({ key: `gate:${chunk.id}:${portal.label}`, kind: 'portal', wx: world.x, wy: world.y, name: portal.label || '' })
    }
  }
  for (const npc of game.config?.npcs ?? []) {
    if (!chunks.some((chunk) => chunk.id === npc.mapId)) continue
    const panels = npc.panels ?? []
    if (!panels.some((panel: string) => servicePanels.includes(panel))) continue
    const world = worldOf(npc.mapId, npc.x, npc.y)
    list.push({ key: `svc:${npc.id}`, kind: 'service', wx: world.x, wy: world.y, name: npc.name })
  }
  for (const stall of game.snap?.entities ?? []) {
    if (stall.kind !== 'stall') continue
    const map = stall.mapId || mapId
    const world = stall.worldX != null ? { x: Number(stall.worldX), y: Number(stall.worldY) } : worldOf(map, Number(stall.x), Number(stall.y))
    list.push({ key: `stall:${stall.id}`, kind: 'stall', wx: world.x, wy: world.y, name: stall.name || '摊' })
  }
  if (guide?.x != null && guide.y != null) {
    const world = worldOf(mapId, guide.x, guide.y)
    list.push({ key: 'goal', kind: 'goal', wx: world.x, wy: world.y, name: '任务' })
  }
  for (const mark of game.profile?.marks ?? []) {
    if (!chunks.some((chunk) => chunk.id === mark.mapId)) continue
    const world = worldOf(mark.mapId, Number(mark.x), Number(mark.y))
    list.push({ key: `flag:${mark.id}`, kind: 'flag', wx: world.x, wy: world.y, name: mark.name })
  }
  return list
})()
const floats = (() => {
  const origin = hereChunk
  return game.floats.map((hit) => {
    const world = origin ? worldOf(mapId, hit.x, hit.y) : { x: hit.x, y: hit.y }
    return { ...hit, wx: world.x, wy: world.y }
  })
})()

  return {
    pet, hpPct, hpHurt, mpPct, expPct, periodId, weatherId, moteKind,
    townKind, townDawn, season, lakeLamps, townLamps,
    monsters, afar, people, stalls, packs, guide, guideKey,
    townBirds, porchPin, townMarks,
    yardSweeps, yardLinens, yardPapers, yardPins,
    nicheSticks, nichePlates, nichePins,
    bedMounds, bedTwigs, bedPins,
    hallInks, hallSheets, hallPins, hallDesk,
    stoveWoods, stoveBowls, stovePins, stoveSoot,
    cribHays, cribMashes, cribPins, cribTrough,
    millGrinds, millSieves, millPins, millStone,
    loomNeedles, loomMotifs, loomPins, loomFrame,
    kilnBlanks, kilnGlazes, kilnPins, kilnWheel,
    ridgeBrews, ridgeNests, ridgePins, ridgeAnvil,
    schoolSeats, schoolDrills, schoolPins, schoolMat,
    kiteLifts, kiteFaces, kitePins, kiteReel,
    starGazes, starCharts, starPins, starDeck,
    wineWarms, wineMugs, winePins, wineDeck,
    fanSpreads, fanVanes, fanPins, fanDeck,
    floraArranges, floraBlooms, floraPins, floraDeck,
    parasolHoists, parasolCanopies, parasolPins, parasolDeck,
    pastrySteams, pastryCakes, pastryPins, pastryDeck,
    sugarPaints, sugarCandies, sugarPins, sugarDeck,
    knotBraids, knotCords, knotPins, knotDeck,
    bedPin, nichePin, birdPin,
    figured, configOf, roleBadge, shortTitle, plateBadge,
    spots, laidMarks, laid, at, markOf, servicePanels, pins, floats,
  }
}

export type SceneEntities = ReturnType<typeof useSceneEntities>
