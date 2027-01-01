/** 镇上日常入口。只负责按面板 ID 选出对应活动，不合并各活动的条件和指令。 */

import { lazy, type ComponentType } from 'react'

function lazyTown(loader: () => Promise<Record<string, unknown>>, name: string) {
  return lazy(() => loader().then((mod) => ({ default: mod[name] as ComponentType })))
}

const TOWN: Record<string, ReturnType<typeof lazyTown>> = {
  cast: lazyTown(() => import('./CastPanel'), 'CastPanel'),
  pinch: lazyTown(() => import('./PinchPanel'), 'PinchPanel'),
  tea: lazyTown(() => import('./TeaPanel'), 'TeaPanel'),
  lamp: lazyTown(() => import('./LampPanel'), 'LampPanel'),
  lane: lazyTown(() => import('./LanePanel'), 'LanePanel'),
  yard: lazyTown(() => import('./YardPanel'), 'YardPanel'),
  niche: lazyTown(() => import('./NichePanel'), 'NichePanel'),
  bed: lazyTown(() => import('./BedPanel'), 'BedPanel'),
  hall: lazyTown(() => import('./HallPanel'), 'HallPanel'),
  stove: lazyTown(() => import('./StovePanel'), 'StovePanel'),
  crib: lazyTown(() => import('./CribPanel'), 'CribPanel'),
  mill: lazyTown(() => import('./MillPanel'), 'MillPanel'),
  loom: lazyTown(() => import('./LoomPanel'), 'LoomPanel'),
  kiln: lazyTown(() => import('./KilnPanel'), 'KilnPanel'),
  ridge: lazyTown(() => import('./RidgePanel'), 'RidgePanel'),
  school: lazyTown(() => import('./SchoolPanel'), 'SchoolPanel'),
  kite: lazyTown(() => import('./KitePanel'), 'KitePanel'),
  star: lazyTown(() => import('./StarPanel'), 'StarPanel'),
  wine: lazyTown(() => import('./WinePanel'), 'WinePanel'),
  fan: lazyTown(() => import('./FanPanel'), 'FanPanel'),
  flora: lazyTown(() => import('./FloraPanel'), 'FloraPanel'),
  parasol: lazyTown(() => import('./ParasolPanel'), 'ParasolPanel'),
  pastry: lazyTown(() => import('./PastryPanel'), 'PastryPanel'),
  sugar: lazyTown(() => import('./SugarPanel'), 'SugarPanel'),
  knot: lazyTown(() => import('./KnotPanel'), 'KnotPanel'),
}

export function preloadTownPanels() {
  void import('./CastPanel')
  void import('./PinchPanel')
  void import('./TeaPanel')
  void import('./LampPanel')
  void import('./LanePanel')
  void import('./YardPanel')
  void import('./NichePanel')
  void import('./BedPanel')
  void import('./HallPanel')
  void import('./StovePanel')
  void import('./CribPanel')
  void import('./MillPanel')
  void import('./LoomPanel')
  void import('./KilnPanel')
  void import('./RidgePanel')
  void import('./SchoolPanel')
  void import('./KitePanel')
  void import('./StarPanel')
  void import('./WinePanel')
  void import('./FanPanel')
  void import('./FloraPanel')
  void import('./ParasolPanel')
  void import('./PastryPanel')
  void import('./SugarPanel')
  void import('./KnotPanel')
}

export function TownActivityPanel({ panel }: { panel: string }) {
  const View = TOWN[panel]
  if (!View) return null
  return <View />
}
