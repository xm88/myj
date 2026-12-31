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
  bag?: unknown[]
  quests?: unknown[]
  available?: unknown[]
  pets?: { length?: number; deployed?: boolean; active?: boolean; name?: string; templateId?: string; role?: string }[]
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
  ready?: boolean
  endsAt: number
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
  bout?: {
    phase?: string
    yours?: boolean
    yoursBeast?: boolean
    round?: number
    await?: unknown
  }
  [key: string]: unknown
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
  monsters?: { id: string; level?: number; tint?: string }[]
  dyes?: { id?: string; coat?: string; trim?: string; hair?: string }[]
  sashes?: { id?: string; color?: string }[]
  emotes?: { id: string; name: string }[]
  veils?: { id?: string; mapId?: string; name?: string; periods?: string[] }[]
  [key: string]: unknown
}
