/** 镇上日常入口。只负责按面板 ID 选出对应活动，不合并各活动的条件和指令。 */

import type { ReactNode } from 'react'
import { CastPanel } from './CastPanel'
import { PinchPanel } from './PinchPanel'
import { TeaPanel } from './TeaPanel'
import { LampPanel } from './LampPanel'
import { LanePanel } from './LanePanel'
import { YardPanel } from './YardPanel'
import { NichePanel } from './NichePanel'
import { BedPanel } from './BedPanel'
import { HallPanel } from './HallPanel'
import { StovePanel } from './StovePanel'
import { CribPanel } from './CribPanel'
import { MillPanel } from './MillPanel'
import { LoomPanel } from './LoomPanel'
import { KilnPanel } from './KilnPanel'
import { RidgePanel } from './RidgePanel'
import { SchoolPanel } from './SchoolPanel'
import { KitePanel } from './KitePanel'
import { StarPanel } from './StarPanel'
import { WinePanel } from './WinePanel'
import { FanPanel } from './FanPanel'
import { FloraPanel } from './FloraPanel'
import { ParasolPanel } from './ParasolPanel'
import { PastryPanel } from './PastryPanel'
import { SugarPanel } from './SugarPanel'
import { KnotPanel } from './KnotPanel'

const TOWN: Record<string, () => ReactNode> = {
  cast: () => <CastPanel />,
  pinch: () => <PinchPanel />,
  tea: () => <TeaPanel />,
  lamp: () => <LampPanel />,
  lane: () => <LanePanel />,
  yard: () => <YardPanel />,
  niche: () => <NichePanel />,
  bed: () => <BedPanel />,
  hall: () => <HallPanel />,
  stove: () => <StovePanel />,
  crib: () => <CribPanel />,
  mill: () => <MillPanel />,
  loom: () => <LoomPanel />,
  kiln: () => <KilnPanel />,
  ridge: () => <RidgePanel />,
  school: () => <SchoolPanel />,
  kite: () => <KitePanel />,
  star: () => <StarPanel />,
  wine: () => <WinePanel />,
  fan: () => <FanPanel />,
  flora: () => <FloraPanel />,
  parasol: () => <ParasolPanel />,
  pastry: () => <PastryPanel />,
  sugar: () => <SugarPanel />,
  knot: () => <KnotPanel />,
}

export function TownActivityPanel({ panel }: { panel: string }) {
  const view = TOWN[panel]
  return view ? <>{view()}</> : null
}
