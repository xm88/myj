/* eslint-disable @typescript-eslint/no-explicit-any */
import { Fragment, useEffect, useMemo, useState } from 'react'
import { useStore } from 'zustand'
import { ActorFigure } from '../../components/ActorFigure'
import { IconMedal } from '../../components/IconMedal'
import { MountGlyph } from '../../components/MountGlyph'
import { itemIcon, portrait, weaponIcon, mapThumb } from '../../game/art'
import { lookForPet, lookForSelf, lookForMonster, paletteOf, sashOf } from '../../game/look'
import { verseLane, verseLanes } from '../../game/verse'
import { npcFocus, portalFocus } from '../../game/npc'
import { companionOrders } from '../../game/orders'
import { gameClient } from '../../core/GameClient'
import { api } from '../../core/api'
import { uiStore } from '../../stores/uiStore'
import { usePanel } from './usePanel'
import { pickStore } from './panelPick'
import { handoffStore } from './panelHandoff'
import { act, closePanel, go, loadSide, openPanel, openWhisper } from './panelApi'

function qualityClass(quality: string | null | undefined) {
  return quality ? `q-${quality}` : ''
}
function pick(id: string) {
  pickStore.setState({ pickedId: pickStore.getState().pickedId === id ? null : id })
}
function ownedCount(profile: any, templateId: string) {
  return (profile?.bag ?? []).filter((item: any) => item.templateId === templateId).reduce((sum: number, item: any) => sum + Number(item.count || 0), 0)
}
function heldCount(profile: any, templateId: string) {
  const piles = [...(profile?.bag ?? []), ...(profile?.bank ?? [])]
  return piles.filter((item: any) => item.templateId === templateId).reduce((sum: number, item: any) => sum + Number(item.count || 0), 0)
}
function itemName(config: any, id: string) {
  return config?.items?.find((row: any) => row.id === id)?.name ?? id
}
function canAfford(profile: any, price: number, count = 1) {
  return Number(profile?.gold ?? 0) >= price * count
}
function whole(value: unknown) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.round(n) : 0
}

export function MarketPanel() {

  const { profile, config, market } = usePanel({ config: true, market: true })
  const marketTab = useStore(pickStore, (s) => s.marketTab)
  const pickedId = useStore(pickStore, (s) => s.pickedId)
  const picked = (() => {
    const id = pickedId
    if (!id || !profile) return null
    return profile.bag?.find((item: any) => item.id === id) || null
  })()
  if (!profile) return null

  return (
    <>
  {(marketTab === 'browse') ? (<>
    <p className="lede market-board">
旅团跳市 · 旅税 {Math.round((config?.constants?.marketTax ?? 0.05) * 100)}% · {market.length} 单在售
    </p>
    {(!market.length) ? (<p className="empty">拍卖行还没有货。先从背包挑一件挂上去。</p>) : null}
    <div className="list">
      {((market) ?? []).map((order: any) => (
        <Fragment key={order.id}>
<div className="item lot">
        <div className="item-main">
          <IconMedal src={itemIcon(order.templateId)} />
          <div>
            <b className={[qualityClass(order.extra?.quality)].filter(Boolean).join(' ')}>
{order.name}
 ×{order.count}
            </b>{' '}
            <small>
{order.sellerName}
 · 支付 {order.price} · 约 {Math.round(order.price / Math.max(1, order.count))}/个 · 卖家到手 {order.price - Math.floor(order.price * (config?.constants?.marketTax ?? 0.05))}
            </small>
          </div>
        </div>
        {(order.sellerId === profile.id) ? (<button className="btn light" onClick={() => { void (act('/api/market/cancel', { id: order.id }).then(() => { void loadSide() })) }}>取回</button>) : (<button className="btn" onClick={() => { void (act('/api/market/buy', { id: order.id }).then(() => { void loadSide() })) }}>购买</button>)}
      </div>
        </Fragment>
      ))}
    </div>
  </>) : (<>
    {(!picked) ? (<p className="lede">点一件能交易的东西。标价是买家支付的整单，成交扣 5% 旅税。</p>) : null}
    <div className="bag-grid">
      {((profile.bag.filter((row: any) => !row.bound)) ?? []).map((item: any) => (
        <Fragment key={item.id}>
<button className={['slot', (pickedId === item.id ? 'on' : '')].filter(Boolean).join(' ')} onClick={() => { void (pick(item.id)) }}>
        <IconMedal src={itemIcon(item.templateId)} />
        <span className="slot-name">{item.name}</span>
        {(item.count > 1) ? (<b className="qty">{item.count}</b>) : null}
      </button>
        </Fragment>
      ))}
    </div>
    {(!profile.bag.filter((row: any) => !row.bound).length) ? (<p className="empty">背包里没有可以上架的东西。</p>) : null}
  </>)}
    </>
  )
}
