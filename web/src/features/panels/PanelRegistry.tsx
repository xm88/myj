/** 功能弹窗总入口：按面板 ID 挂上对应玩法，地图快照不会带动这里重绘。 */

import { lazy, memo, Suspense, useEffect, type ComponentType } from 'react'
import { useStore } from 'zustand'
import { useProfile, useUi } from '../../stores/hooks'
import { profileStore } from '../../stores/profileStore'
import { PANEL_KICKERS, PANEL_TITLES, TOWN_PANELS } from './panelMeta'
import { closePanel, loadSide } from './panelApi'
import { pickStore, resetPick } from './panelPick'

function lazyNamed(loader: () => Promise<Record<string, unknown>>, name: string) {
  return lazy(() => loader().then((mod) => ({ default: mod[name] as ComponentType<any> })))
}

const AlbumPanel = lazyNamed(() => import('./AlbumPanel'), 'AlbumPanel')
const CraftPanel = lazyNamed(() => import('./CraftPanel'), 'CraftPanel')
const DispatchPanel = lazyNamed(() => import('./DispatchPanel'), 'DispatchPanel')
const DungeonPanel = lazyNamed(() => import('./DungeonPanel'), 'DungeonPanel')
const DyePanel = lazyNamed(() => import('./DyePanel'), 'DyePanel')
const GuildPanel = lazyNamed(() => import('./GuildPanel'), 'GuildPanel')
const InfoPanel = lazyNamed(() => import('./InfoPanel'), 'InfoPanel')
const InventoryPanel = lazyNamed(() => import('./InventoryPanel'), 'InventoryPanel')
const LooksPanel = lazyNamed(() => import('./LooksPanel'), 'LooksPanel')
const MarketPanel = lazyNamed(() => import('./MarketPanel'), 'MarketPanel')
const MeritPanel = lazyNamed(() => import('./MeritPanel'), 'MeritPanel')
const MountPanel = lazyNamed(() => import('./MountPanel'), 'MountPanel')
const PanelDetails = lazyNamed(() => import('./PanelDetails'), 'PanelDetails')
const PartyPanel = lazyNamed(() => import('./PartyPanel'), 'PartyPanel')
const PetPanel = lazyNamed(() => import('./PetPanel'), 'PetPanel')
const QuestPanel = lazyNamed(() => import('./QuestPanel'), 'QuestPanel')
const ShopPanel = lazyNamed(() => import('./ShopPanel'), 'ShopPanel')
const SlatePanel = lazyNamed(() => import('./SlatePanel'), 'SlatePanel')
const SocialPanel = lazyNamed(() => import('./SocialPanel'), 'SocialPanel')
const StallPanel = lazyNamed(() => import('./StallPanel'), 'StallPanel')
const TradePanel = lazyNamed(() => import('./TradePanel'), 'TradePanel')
const TrailPanel = lazyNamed(() => import('./TrailPanel'), 'TrailPanel')
const WorldMapPanel = lazyNamed(() => import('./WorldMapPanel'), 'WorldMapPanel')
const TownActivityPanel = lazyNamed(() => import('../town/TownActivityPanel'), 'TownActivityPanel')

const PANEL_LOADERS = [
  () => import('./AlbumPanel'),
  () => import('./CraftPanel'),
  () => import('./DispatchPanel'),
  () => import('./DungeonPanel'),
  () => import('./DyePanel'),
  () => import('./GuildPanel'),
  () => import('./InfoPanel'),
  () => import('./InventoryPanel'),
  () => import('./LooksPanel'),
  () => import('./MarketPanel'),
  () => import('./MeritPanel'),
  () => import('./MountPanel'),
  () => import('./PanelDetails'),
  () => import('./PartyPanel'),
  () => import('./PetPanel'),
  () => import('./QuestPanel'),
  () => import('./ShopPanel'),
  () => import('./SlatePanel'),
  () => import('./SocialPanel'),
  () => import('./StallPanel'),
  () => import('./TradePanel'),
  () => import('./TrailPanel'),
  () => import('./WorldMapPanel'),
  () => import('../town/TownActivityPanel'),
]

export function preloadPanels() {
  for (const load of PANEL_LOADERS) void load()
  void import('../town/TownActivityPanel').then((mod) => mod.preloadTownPanels())
}

const shelfRows = [
  { id: 'sundry' as const, name: '杂物仓' },
  { id: 'stock' as const, name: '材料仓' },
  { id: 'keeps' as const, name: '珍藏仓' },
]

function itemShelf(item: { bin?: string }) {
  return item.bin === 'stock' || item.bin === 'keeps' ? item.bin : 'sundry'
}

export const PanelRegistry = memo(function PanelRegistry() {
  const panel = useUi((state) => state.panel)
  const bag = useProfile((state) => state.profile?.bag) as unknown[] | undefined
  const bank = useProfile((state) => state.profile?.bank) as { bin?: string }[] | undefined
  const config = useProfile((state) => state.config) as Record<string, any> | null
  const bagTab = useStore(pickStore, (s) => s.bagTab)
  const bagFilter = useStore(pickStore, (s) => s.bagFilter)
  const bagSort = useStore(pickStore, (s) => s.bagSort)
  const bankShelf = useStore(pickStore, (s) => s.bankShelf)
  const craftTab = useStore(pickStore, (s) => s.craftTab)
  const marketTab = useStore(pickStore, (s) => s.marketTab)
  const socialTab = useStore(pickStore, (s) => s.socialTab)
  const guildTab = useStore(pickStore, (s) => s.guildTab)
  const infoTab = useStore(pickStore, (s) => s.infoTab)
  const bankCap = Number(config?.constants?.bankCap ?? 80)

  useEffect(() => {
    if (!panel) return
    resetPick(panel, profileStore.getState().profile)
    void loadSide()
  }, [panel])

  if (!panel) return null
  const title = PANEL_TITLES[panel] ?? '窗口'
  const kicker = PANEL_KICKERS[panel] ?? ''
  const wide = panel === 'travel' || panel === 'album' || panel === 'merit'

  return (
    <Suspense fallback={null}>
      <PanelWindow
        panel={panel}
        title={title}
        kicker={kicker}
        wide={wide}
        bag={bag}
        bank={bank}
        bankCap={bankCap}
        bagTab={bagTab}
        bagFilter={bagFilter}
        bagSort={bagSort}
        bankShelf={bankShelf}
        craftTab={craftTab}
        marketTab={marketTab}
        socialTab={socialTab}
        guildTab={guildTab}
        infoTab={infoTab}
      />
    </Suspense>
  )
})

function PanelWindow({
  panel,
  title,
  kicker,
  wide,
  bag,
  bank,
  bankCap,
  bagTab,
  bagFilter,
  bagSort,
  bankShelf,
  craftTab,
  marketTab,
  socialTab,
  guildTab,
  infoTab,
}: {
  panel: string
  title: string
  kicker: string
  wide: boolean
  bag: unknown[] | undefined
  bank: { bin?: string }[] | undefined
  bankCap: number
  bagTab: string
  bagFilter: string
  bagSort: string
  bankShelf: string
  craftTab: string
  marketTab: string
  socialTab: string
  guildTab: string
  infoTab: string
}) {

  function shelfCount(id: string) {
    return (bank ?? []).filter((item: { bin?: string }) => itemShelf(item) === id).length
  }

  return (
    <section className={['panel', 'win-' + panel, wide ? 'wide' : ''].filter(Boolean).join(' ')}>
      <div className="panel-head">
        <div className="panel-title">
          <h2>{title}</h2>
          {kicker ? <small>{kicker}</small> : null}
        </div>
        <button className="btn light" type="button" onClick={() => closePanel()}>关闭</button>
      </div>

      {panel === 'bag' ? (
        <div className="seg">
          <button className={bagTab === 'gear' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ bagTab: 'gear', pickedId: null })}>装备</button>
          <button className={bagTab === 'bag' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ bagTab: 'bag', pickedId: null })}>背包 {bag?.length ?? 0}</button>
          <button className={bagTab === 'bank' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ bagTab: 'bank', pickedId: null })}>仓库 {bank?.length ?? 0}/{bankCap}</button>
        </div>
      ) : null}
      {panel === 'bag' && bagTab === 'bank' ? (
        <div className="seg thin">
          {shelfRows.map((row: any) => (
            <button key={row.id} className={bankShelf === row.id ? 'on' : ''} type="button" onClick={() => pickStore.setState({ bankShelf: row.id, pickedId: null })}>{row.name} {shelfCount(row.id)}</button>
          ))}
        </div>
      ) : null}
      {panel === 'bag' && bagTab === 'bag' ? (
        <div className="seg thin">
          <button className={bagFilter === 'all' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ bagFilter: 'all' })}>全部</button>
          <button className={bagFilter === 'equipment' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ bagFilter: 'equipment' })}>装备</button>
          <button className={bagFilter === 'consumable' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ bagFilter: 'consumable' })}>药品</button>
          <button className={bagFilter === 'material' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ bagFilter: 'material' })}>材料</button>
          <button className={bagFilter === 'quest' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ bagFilter: 'quest' })}>任务</button>
        </div>
      ) : null}
      {panel === 'bag' && bagTab === 'bag' ? (
        <div className="seg thin">
          <button className={bagSort === 'shelf' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ bagSort: 'shelf' })}>原序</button>
          <button className={bagSort === 'kind' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ bagSort: 'kind' })}>种类</button>
          <button className={bagSort === 'stack' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ bagSort: 'stack' })}>数量</button>
        </div>
      ) : null}
      {panel === 'craft' ? (
        <div className="seg">
          <button className={craftTab === 'all' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ craftTab: 'all' })}>全部</button>
          <button className={craftTab === 'craft' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ craftTab: 'craft' })}>制造</button>
          <button className={craftTab === 'cook' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ craftTab: 'cook' })}>料理</button>
          <button className={craftTab === 'blend' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ craftTab: 'blend' })}>合剂</button>
        </div>
      ) : null}
      {panel === 'market' ? (
        <div className="seg">
          <button className={marketTab === 'browse' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ marketTab: 'browse', pickedId: null })}>在售</button>
          <button className={marketTab === 'sell' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ marketTab: 'sell', pickedId: null })}>我要卖</button>
        </div>
      ) : null}
      {panel === 'social' ? (
        <div className="seg">
          <button className={socialTab === 'friend' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ socialTab: 'friend' })}>好友</button>
          <button className={socialTab === 'visit' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ socialTab: 'visit' })}>登门</button>
          <button className={socialTab === 'mail' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ socialTab: 'mail' })}>驿站</button>
        </div>
      ) : null}
      {panel === 'guild' ? (
        <div className="seg">
          <button className={guildTab === 'hall' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ guildTab: 'hall' })}>堂口</button>
          <button className={guildTab === 'roster' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ guildTab: 'roster' })}>名册</button>
          <button className={guildTab === 'list' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ guildTab: 'list' })}>名录</button>
        </div>
      ) : null}
      {panel === 'info' ? (
        <div className="seg">
          <button className={infoTab === 'sheet' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ infoTab: 'sheet' })}>资料</button>
          <button className={infoTab === 'skill' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ infoTab: 'skill' })}>心法</button>
          <button className={infoTab === 'log' ? 'on' : ''} type="button" onClick={() => pickStore.setState({ infoTab: 'log' })}>消息</button>
        </div>
      ) : null}

      <div className="panel-body">
          {panel === 'album' ? <AlbumPanel /> : null}
          {panel === 'bag' ? <InventoryPanel /> : null}
          {panel === 'pets' ? <PetPanel /> : null}
          {panel === 'dispatch' ? <DispatchPanel /> : null}
          {panel === 'craft' ? <CraftPanel /> : null}
          {panel === 'market' ? <MarketPanel /> : null}
          {panel === 'guild' ? <GuildPanel /> : null}
          {panel === 'dye' ? <DyePanel /> : null}
          {panel === 'looks' ? <LooksPanel /> : null}
          {TOWN_PANELS.has(panel) ? <TownActivityPanel panel={panel} /> : null}
          {panel === 'merit' ? <MeritPanel /> : null}
          {panel === 'trail' ? <TrailPanel /> : null}
          {panel === 'mount' ? <MountPanel /> : null}
          {panel === 'dungeon' ? <DungeonPanel /> : null}
          {panel === 'travel' ? <WorldMapPanel /> : null}
          {panel === 'stall' ? <StallPanel /> : null}
          {panel === 'trade' ? <TradePanel /> : null}
          {panel === 'quest' ? <QuestPanel /> : null}
          {panel === 'shop' ? <ShopPanel /> : null}
          {panel === 'party' ? <PartyPanel /> : null}
          {panel === 'info' ? <InfoPanel /> : null}
          {panel === 'social' ? <SocialPanel /> : null}
          {panel === 'slate' ? <SlatePanel /> : null}
          <PanelDetails />
      </div>
    </section>
  )
}
