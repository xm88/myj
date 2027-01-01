/** 面板只订阅自己需要的档案、列表和窗口字段。 */

import { useProfile, useUi, useWorld } from '../../stores/hooks'
import { act, closePanel, go, loadSide, openPanel } from './panelApi'

export function usePanel() {
  const profile = useProfile((state) => state.profile) as Record<string, any> | null
  const config = useProfile((state) => state.config) as Record<string, any> | null
  const market = useProfile((state) => state.market) as any[]
  const mail = useProfile((state) => state.mail) as any[]
  const friends = useProfile((state) => state.friends) as any[]
  const guilds = useProfile((state) => state.guilds) as any[]
  const party = useProfile((state) => state.party) as any
  const news = useProfile((state) => state.news)
  const snap = useWorld((state) => state.snap) as Record<string, any> | null
  const panel = useUi((state) => state.panel)
  const log = useUi((state) => state.log)
  const pinnedQuest = useUi((state) => state.pinnedQuest)
  const trade = useUi((state) => state.trade) as any
  const callName = useUi((state) => state.callName)
  return {
    profile,
    config,
    market,
    mail,
    friends,
    guilds,
    party,
    news,
    snap,
    panel,
    log,
    pinnedQuest,
    trade,
    callName,
    act,
    go,
    loadSide,
    openPanel,
    closePanel,
  }
}
