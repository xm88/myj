/** 场景 Hook 共用的类型和档案读取。 */

import type { GameConfig, Intent, Profile, Snapshot, FloatText } from '../../core/protocol'
import type { Face } from '../../game/look'

export type TownSpot = { x?: number; y?: number; near?: number }
export type TownAct = { today?: boolean; done?: boolean; note?: string; id?: string; spot?: TownSpot }
export type TownBag = Record<string, TownAct | undefined>

export function townBag(profile: Profile | null, key: string): TownBag | undefined {
  const bag = profile?.[key]
  if (!bag || typeof bag !== 'object') return undefined
  return bag as TownBag
}

export function textOf(value: unknown) {
  return String(value || '')
}

export interface SceneTimers {
  observer: ResizeObserver | null
  clickTimer: number
  castFxTimer: number
  veilTimer: number
}

export interface SceneGame {
  snap: Snapshot | null
  intent: Intent | null
  floats: FloatText[]
  profile: Profile | null
  config: GameConfig | null
  castSeq: number
  go: (x: number, y: number, act?: 'interact', focus?: string) => void
  goAcross: (worldX: number, worldY: number, mapId: string, act?: 'interact', focus?: string) => void
  fight: (id: string) => void
  act: (path: string, body?: unknown) => Promise<unknown>
  callName: string
  stallFocus: string
  panel: string
}

export interface Spot {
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

export type SceneFace = Face
