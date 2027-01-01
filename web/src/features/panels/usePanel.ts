/** 面板只订阅自己需要的档案、列表和窗口字段。地图坐标变化不应带动无关面板。 */

import { useProfile, useUi, useWorld } from '../../stores/hooks'
import { act, closePanel, go, loadSide, openPanel } from './panelApi'

const SKIP = Symbol('panel-skip')

export type PanelNeed = {
  config?: boolean
  market?: boolean
  mail?: boolean
  friends?: boolean
  guilds?: boolean
  party?: boolean
  news?: boolean
  /** true 订阅整份快照；'map' 只订阅 mapId */
  snap?: boolean | 'map'
  panel?: boolean
  log?: boolean
  pinnedQuest?: boolean
  trade?: boolean
  callName?: boolean
}

export function usePanel(need: PanelNeed = {}) {
  const profile = useProfile((state) => state.profile) as Record<string, any> | null
  const config = useProfile((state) => (need.config ? state.config : SKIP)) as Record<string, any> | null
  const market = useProfile((state) => (need.market ? state.market : SKIP)) as any[]
  const mail = useProfile((state) => (need.mail ? state.mail : SKIP)) as any[]
  const friends = useProfile((state) => (need.friends ? state.friends : SKIP)) as any[]
  const guilds = useProfile((state) => (need.guilds ? state.guilds : SKIP)) as any[]
  const party = useProfile((state) => (need.party ? state.party : SKIP)) as any
  const news = useProfile((state) => (need.news ? state.news : SKIP)) as any[]
  const snapFull = useWorld((state) => (need.snap === true ? state.snap : SKIP)) as Record<string, any> | null
  const snapMapId = useWorld((state) => (need.snap === 'map' ? (state.snap?.mapId ?? null) : SKIP)) as string | null
  const panel = useUi((state) => (need.panel ? state.panel : SKIP)) as string
  const log = useUi((state) => (need.log ? state.log : SKIP)) as string[]
  const pinnedQuest = useUi((state) => (need.pinnedQuest ? state.pinnedQuest : SKIP)) as string
  const trade = useUi((state) => (need.trade ? state.trade : SKIP)) as any
  const callName = useUi((state) => (need.callName ? state.callName : SKIP)) as string
  const snap = need.snap === true
    ? snapFull
    : need.snap === 'map'
      ? (snapMapId ? { mapId: snapMapId } : null)
      : null
  return {
    profile,
    config: need.config ? config : null,
    market: need.market ? market : [],
    mail: need.mail ? mail : [],
    friends: need.friends ? friends : [],
    guilds: need.guilds ? guilds : [],
    party: need.party ? party : null,
    news: need.news ? news : [],
    snap,
    panel: need.panel ? panel : '',
    log: need.log ? log : [],
    pinnedQuest: need.pinnedQuest ? pinnedQuest : '',
    trade: need.trade ? trade : null,
    callName: need.callName ? callName : '',
    act,
    go,
    loadSide,
    openPanel,
    closePanel,
  }
}
