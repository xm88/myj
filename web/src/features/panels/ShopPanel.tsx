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

export function ShopPanel() {

  const { profile, config } = usePanel({ config: true })
  const shopLane = useStore(pickStore, (s) => s.shopLane)
  const shopFilter = useStore(pickStore, (s) => s.shopFilter)
  const setShopLane = (shopLane: any) => pickStore.setState({ shopLane })
  const setShopFilter = (shopFilter: any) => pickStore.setState({ shopFilter })
  const shopNpc = (config?.npcs ?? []).find((npc: any) => npc.shop?.length)
  const shopGoods = (shopNpc?.shop ?? []).map((good: any) => {
    const item = (config?.items ?? []).find((row: any) => row.id === good.itemId)
    return { ...good, name: item?.name ?? good.itemId, desc: item?.desc ?? '', sell: item?.sell ?? 0, kind: item?.kind ?? 'material' }
  })
  const shownGoods = shopGoods.filter((good: any) => {
    if (shopFilter === 'afford' && Number(profile?.gold ?? 0) < good.price) return false
    if (shopFilter === 'potion' && good.kind !== 'consumable') return false
    if (shopFilter === 'material' && good.kind !== 'material') return false
    return true
  })
  const sellables = (profile?.bag ?? []).filter((item: any) => !item.bound && Number(item.sell) > 0)
  if (!profile) return null

  return (
    <>
  <div className="seg thin">
    <button className={[(shopLane === 'buy' ? 'on' : '')].filter(Boolean).join(' ')} onClick={(ev) => { setShopLane('buy') }}>购买</button>
    <button className={[(shopLane === 'sell' ? 'on' : '')].filter(Boolean).join(' ')} onClick={(ev) => { setShopLane('sell') }}>出售</button>
  </div>
  {(shopLane === 'buy') ? (<>
    <p className="lede">杂货由米娜出售。火砂用来淬炼。灵契球打到三成血再契约，捕兽索七成血就能野捕。兽纹帖刻指定的一招。</p>
    <div className="seg thin">
      <button className={[(shopFilter === 'all' ? 'on' : '')].filter(Boolean).join(' ')} onClick={(ev) => { setShopFilter('all') }}>全部</button>
      <button className={[(shopFilter === 'afford' ? 'on' : '')].filter(Boolean).join(' ')} onClick={(ev) => { setShopFilter('afford') }}>买得起</button>
      <button className={[(shopFilter === 'potion' ? 'on' : '')].filter(Boolean).join(' ')} onClick={(ev) => { setShopFilter('potion') }}>药品</button>
      <button className={[(shopFilter === 'material' ? 'on' : '')].filter(Boolean).join(' ')} onClick={(ev) => { setShopFilter('material') }}>材料</button>
    </div>
    {(!shownGoods.length) ? (<p className="empty">这一栏没有货。换个筛选，或先去挣点金币。</p>) : null}
    <div className="list">
      {((shownGoods) ?? []).map((good: any) => (
        <Fragment key={good.itemId}>
<div className="item">
        <div className="item-main">
          <IconMedal src={itemIcon(good.itemId)} />
          <div>
            <b>{good.name}</b>{' '}
            <small>{good.desc}</small>
            <small>买 {good.price} · 卖店 {good.sell || '不收'} · 身上 {ownedCount(profile, good.itemId)}</small>
          </div>
        </div>
        <div className="row">
          <button className="btn" disabled={Boolean(!canAfford(profile, good.price))} onClick={() => { void (act('/api/shop/buy', { npcId: shopNpc.id, itemId: good.itemId, count: 1 })) }}>买 1</button>
          <button className="btn light" disabled={Boolean(!canAfford(profile, good.price, 5))} onClick={() => { void (act('/api/shop/buy', { npcId: shopNpc.id, itemId: good.itemId, count: 5 })) }}>买 5</button>
        </div>
      </div>
        </Fragment>
      ))}
    </div>
  </>) : (<>
    <p className="lede">卖的是背包里商人肯收的东西。装备一次卖一件。</p>
    {(!sellables.length) ? (<p className="empty">背包里没有能卖的。任务物品和绑定的不会出现在这里。</p>) : null}
    <div className="list">
      {((sellables) ?? []).map((item: any) => (
        <Fragment key={item.id}>
<div className="item">
        <div className="item-main">
          <IconMedal src={itemIcon(item.templateId)} />
          <div>
            <b>
{item.name}
              {(item.count > 1) ? (<>
 ×{item.count}
              </>) : null}
            </b>{' '}
            <small>收购 {item.sell} /个 · 全卖 {item.sell * item.count} 金币</small>
          </div>
        </div>
        <div className="row">
          <button className="btn light" onClick={() => { void (act('/api/shop/sell', { itemId: item.id, count: 1 })) }}>卖 1</button>
          {(item.count > 1) ? (<button className="btn" onClick={() => { void (act('/api/shop/sell', { itemId: item.id, count: item.count })) }}>卖光</button>) : null}
        </div>
      </div>
        </Fragment>
      ))}
    </div>
  </>)}
    </>
  )
}
