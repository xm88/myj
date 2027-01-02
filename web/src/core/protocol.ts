/** 客户端与游戏服之间的消息形状。字段名与现有 Vue 客户端保持一致。 */

export type GameMode = 'play' | 'assistant'

export type Intent =
  | { kind: 'move'; x: number; y: number; act?: 'interact'; focus?: string; worldX?: number; worldY?: number; mapId?: string }
  | { kind: 'fight'; id: string }
  | { kind: 'capture'; id: string }
  | { kind: 'snare'; id: string }

export interface Toast {
  id: number
  text: string
}

export interface ChatLine {
  name: string
  text: string
  t: number
  channel: string
}

export interface NewsItem {
  t: number
  text: string
}

export interface FloatText {
  id: number
  text: string
  kind: string
  crit: boolean
  guarded: boolean
  x: number
  y: number
  entityId: string
  at: number
}

export interface Profile {
  id?: string
  name?: string
  level?: number
  exp?: number
  expMax?: number
  gold?: number
  hp?: number
  maxHp?: number
  mp?: number
  maxMp?: number
  mapId?: string
  x?: number
  y?: number
  bag?: BagItem[]
  quests?: unknown[]
  available?: unknown[]
  pets?: PetRow[]
  loadout?: string[]
  companionOrder?: string
  companionOrderName?: string
  weaponType?: string
  sash?: string
  marks?: { id: string; mapId: string; x: number; y: number; name: string }[]
  veils?: { id?: string; mapId?: string; name?: string; periods?: string[] }[]
  dyes?: { id?: string; coat?: string; trim?: string; hair?: string }[]
  sashes?: { id?: string; color?: string }[]
  emotes?: { id: string; name: string }[]
  dispatches?: DispatchJob[]
  weather?: { id?: string; name?: string; desc?: string }
  period?: string
  periodName?: string
  weatherUntil?: number
  weatherNext?: string
  titleName?: string
  unreadMail?: number
  guild?: { name?: string } | null
  trail?: { peerName?: string; bond?: number }
  seals?: { open?: boolean; got?: number; span?: number }[]
  tea?: { ready?: boolean }
  lamp?: { today?: boolean }
  lane?: { bird?: { today?: boolean } }
  yard?: { sweep?: { today?: boolean } }
  niche?: { scent?: { today?: boolean } }
  bed?: { soil?: { today?: boolean } }
  hall?: { ink?: { today?: boolean } }
  stove?: { wood?: { today?: boolean } }
  crib?: { hay?: { today?: boolean } }
  mill?: { grind?: { today?: boolean } }
  loom?: { needle?: { today?: boolean } }
  kiln?: { blank?: { today?: boolean } }
  ridge?: { brew?: { today?: boolean } }
  school?: { seat?: { done?: boolean; note?: string } }
  looks?: unknown[]
  dye?: unknown
  mount?: unknown
  weaponName?: string
  castUntil?: number
  pinchUntil?: number
  devTools?: boolean
  [key: string]: unknown
}

export interface DispatchJob {
  id: string
  petName?: string
  nodeName?: string
  durationId?: string
  ready?: boolean
  startedAt?: number
  endsAt: number
}

export interface ExpeditionDispatch {
  id: string
  petId?: string
  status?: string
  startedAt: number
  endsAt: number
  ready?: boolean
}

export interface ExpeditionView {
  id: string
  templateId?: string
  name?: string
  desc?: string
  status?: string
  statusName?: string
  revision: number
  dispatch?: ExpeditionDispatch
  scoutReady?: boolean
}

export interface ExpeditionList {
  available?: { templateId?: string; name?: string }[]
  active?: ExpeditionView[]
  history?: ExpeditionView[]
}

export interface Snapshot {
  type?: string
  mapId?: string
  self?: {
    id?: string
    hp: number
    maxHp: number
    mp: number
    maxMp: number
    level: number
    exp: number
    expMax: number
    gold: number
    x: number
    y: number
    worldX?: number
    worldY?: number
    originX?: number
    originY?: number
    targetId?: string | null
    interval?: number
    swing?: number
    beats?: number
    guard?: number
    sash?: string
    dye?: string
    emote?: string
    tea?: string
    mount?: string
    title?: string
    trail?: string
    [key: string]: unknown
  }
  events?: SnapshotEvent[]
  entities?: SnapshotEntity[]
  chunks?: { id: string; name?: string; kind?: string; width?: number; height?: number; originX: number; originY: number }[]
  camera?: number
  line?: string
  follow?: { text?: string; lead?: boolean; same?: boolean; far?: boolean; x?: number; y?: number } | null
  lamps?: { name?: string; x: number; y: number }[]
  birds?: { name?: string; x: number; y: number }[]
  bout?: BoutState
  [key: string]: unknown
}

export interface BagItem {
  id?: string
  kind?: string
  templateId?: string
  name?: string
  count?: number
}

export interface PetRow {
  id?: string
  name?: string
  templateId?: string
  role?: string
  work?: string
  busy?: boolean
  active?: boolean
  deployed?: boolean
  panel?: { hp?: number }
  length?: number
}

export interface BoutEffect {
  id: string
  name?: string
  rounds?: number
}

export interface BoutSkill {
  id: string
  name?: string
}

export interface BoutActor {
  id: string
  name?: string
  kind?: string
  alive?: boolean
  companion?: boolean
  owner?: string
  hp?: number
  maxHp?: number
  mark?: string
  templateId?: string
  role?: string
  tint?: string
  effects?: BoutEffect[]
  skills?: BoutSkill[]
}

export interface BoutState {
  id?: string
  phase?: string
  yours?: boolean
  yoursBeast?: boolean
  round?: number
  await?: string
  awaitName?: string
  order?: BoutActor[]
  log?: string[]
}

export interface SnapshotEvent {
  kind?: string
  amount?: number
  text?: string
  crit?: boolean
  guarded?: boolean
  beast?: boolean
  x?: number
  y?: number
  entityId?: string
}

export interface SnapshotEntity {
  id: string
  kind: string
  alive: boolean
  x: number
  y: number
  name?: string
  templateId?: string
  mapId?: string
  seam?: boolean
  worldX?: number
  worldY?: number
  capturable?: boolean
  hp?: number
  maxHp?: number
  role?: string
  tint?: string
  mark?: string
  afar?: boolean
  level?: number
  mount?: string
  dye?: string
  sash?: string
  emote?: string
  tea?: string
  title?: string
  trail?: string
  stallId?: string
  sign?: string
  [key: string]: unknown
}

export interface GameConfig {
  maps?: {
    id: string
    name?: string
    kind?: string
    desc?: string
    width?: number
    height?: number
    spawn?: { x: number; y: number }
    portals?: { x: number; y: number; to: string; label?: string }[]
    nodes?: { id: string; name: string; x: number; y: number }[]
  }[]
  npcs?: { id: string; name: string; title?: string; mapId: string; x: number; y: number; panels?: string[] }[]
  monsters?: { id: string; level?: number; tint?: string; role?: string }[]
  skills?: { id: string; name?: string; mp?: number; cooldown?: number; desc?: string }[]
  pets?: { id: string; name?: string; work?: string; dispatch?: { explore?: number } }[]
  durations?: { id: string; name?: string; ms?: number }[]
  dyes?: { id?: string; coat?: string; trim?: string; hair?: string }[]
  sashes?: { id?: string; color?: string }[]
  emotes?: { id: string; name: string }[]
  veils?: { id?: string; mapId?: string; name?: string; periods?: string[] }[]
  [key: string]: unknown
}
