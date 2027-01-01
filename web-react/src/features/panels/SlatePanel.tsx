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

export function SlatePanel() {

  const { profile } = usePanel()
  if (!profile) return null

  return (
    <>
  <h3>今日小事</h3>
  <p className="lede">和公会点卯分开。做完只解锁称谓「今日有闲」，不加金币、经验，也不改战斗。</p>
  {((profile.day?.goals ?? []) ?? []).map((goal: any) => (
    <Fragment key={goal.id}>
<div className="item">
    <span>
{goal.done ? '已记' : '未记'}
 · {goal.name}
      <small>{goal.hint}</small>
    </span>
  </div>
    </Fragment>
  ))}
  <div className="row">
    <button className="btn lantern" disabled={Boolean(!profile.day?.done || profile.day?.kept)} onClick={() => { void (act('/api/day/claim')) }}>

            {profile.day?.kept ? '今日已收下' : '收下称谓'}
          
    </button>
  </div>
  <h3>师席</h3>
  <p className="lede">
{profile?.school?.seat?.note || '还没在师席拜过。'}
 这不是称谓，不挂到名字上，也不进引路。
  </p>
  <h3>称谓</h3>
  {(profile.bondName) ? (<p className="lede">同行的人：{profile.bondName}</p>) : null}
  <p className="lede">挂在地图名字上面。旁边的人也能看见。不加攻击、防御、生命或速度。</p>
  {((profile.titles ?? []) ?? []).map((row: any) => (
    <Fragment key={row.id}>
<div className={['item', (row.on ? 'on' : '')].filter(Boolean).join(' ')}>
    <span>
{row.name}
      <small>{row.need}</small>
    </span>
    {(row.on) ? (<button className="btn light" onClick={() => { void (act('/api/title', { id: '' })) }}>卸下</button>) : (<button className="btn" disabled={Boolean(!row.open)} onClick={() => { void (act('/api/title', { id: row.id })) }}>{row.open ? '挂上' : '未解锁'}</button>)}
  </div>
    </Fragment>
  ))}
    </>
  )
}
