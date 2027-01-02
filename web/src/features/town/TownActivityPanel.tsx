/** 镇上日常入口。只负责按面板 ID 选出对应活动，不合并各活动的条件和指令。 */

import { LazyPanel } from '../panels/PanelLoadGate'

const TOWN: Record<string, { load: () => Promise<Record<string, unknown>>; name: string }> = {
  cast: { load: () => import('./CastPanel'), name: 'CastPanel' },
  pinch: { load: () => import('./PinchPanel'), name: 'PinchPanel' },
  tea: { load: () => import('./TeaPanel'), name: 'TeaPanel' },
  lamp: { load: () => import('./LampPanel'), name: 'LampPanel' },
  lane: { load: () => import('./LanePanel'), name: 'LanePanel' },
  yard: { load: () => import('./YardPanel'), name: 'YardPanel' },
  niche: { load: () => import('./NichePanel'), name: 'NichePanel' },
  bed: { load: () => import('./BedPanel'), name: 'BedPanel' },
  hall: { load: () => import('./HallPanel'), name: 'HallPanel' },
  stove: { load: () => import('./StovePanel'), name: 'StovePanel' },
  crib: { load: () => import('./CribPanel'), name: 'CribPanel' },
  mill: { load: () => import('./MillPanel'), name: 'MillPanel' },
  loom: { load: () => import('./LoomPanel'), name: 'LoomPanel' },
  kiln: { load: () => import('./KilnPanel'), name: 'KilnPanel' },
  ridge: { load: () => import('./RidgePanel'), name: 'RidgePanel' },
  school: { load: () => import('./SchoolPanel'), name: 'SchoolPanel' },
  kite: { load: () => import('./KitePanel'), name: 'KitePanel' },
  star: { load: () => import('./StarPanel'), name: 'StarPanel' },
  wine: { load: () => import('./WinePanel'), name: 'WinePanel' },
  fan: { load: () => import('./FanPanel'), name: 'FanPanel' },
  flora: { load: () => import('./FloraPanel'), name: 'FloraPanel' },
  parasol: { load: () => import('./ParasolPanel'), name: 'ParasolPanel' },
  pastry: { load: () => import('./PastryPanel'), name: 'PastryPanel' },
  sugar: { load: () => import('./SugarPanel'), name: 'SugarPanel' },
  knot: { load: () => import('./KnotPanel'), name: 'KnotPanel' },
}

export function preloadTownPanels() {
  for (const item of Object.values(TOWN)) void item.load().catch(() => { /* 打开对应窗口时会再试。 */ })
}

export function TownActivityPanel({ panel }: { panel: string }) {
  const item = TOWN[panel]
  if (!item) return null
  return <LazyPanel load={item.load} name={item.name} />
}
