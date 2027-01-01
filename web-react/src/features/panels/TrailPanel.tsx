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

export function TrailPanel() {

  const { profile } = usePanel()
  const [trailName, setTrailName] = useState('')
  if (!profile) return null

  return (
    <>
  <p className="lede">和一位旅人结路谊。等级高的当引路人，另一位跟着学。一天各传一句，两句都到了路谊才往前，最高 {profile?.trail?.bondMax || 6}。不加金币、经验和属性。</p>
  {(profile?.trail?.peerName) ? (<p className="lede">

          你是{profile.trail.roleName}，对方是 {profile.trail.peerName}。
          路谊 {profile.trail.bond}/{profile.trail.bondMax}。
          {profile.trail.said ? '今天这句已经传了。' : '今天还可以传一句。'}
          {profile.trail.peerLine ? '对方今天说：' + profile.trail.peerLine : (profile.trail.peerSaid ? '对方也传过了。' : '还在等对方。')}
        
  </p>) : (<div className="row">
    <input placeholder="对方名字" value={trailName} onChange={(ev) => setTrailName(ev.target.value)} />
    <button className="btn" onClick={() => { void (act('/api/trail/ask', { name: trailName, role: 'lead' })) }}>我来引路</button>
    <button className="btn light" onClick={() => { void (act('/api/trail/ask', { name: trailName, role: 'walk' })) }}>请你引路</button>
  </div>)}
  {(profile?.trail?.incoming) ? (<div className="item">
    <span>
{profile.trail.incoming.name}
 请你当{profile.trail.incoming.roleName}
    </span>
    <span className="row">
      <button className="btn" onClick={() => { void (act('/api/trail/accept')) }}>答应</button>
      <button className="btn light" onClick={() => { void (act('/api/trail/decline')) }}>回绝</button>
    </span>
  </div>) : null}
  {(profile?.trail?.outgoing) ? (<div className="item">
    <span>已请 {profile.trail.outgoing.name}，你想当{profile.trail.outgoing.roleName}</span>
    <button className="btn light" onClick={() => { void (act('/api/trail/cancel')) }}>收回</button>
  </div>) : null}
  {((profile?.trail?.lines ?? []) ?? []).map((line: any) => (
    <Fragment key={line.id}>
<div className="item">
    <span>{line.text}</span>
    <button className="btn" disabled={Boolean(profile?.trail?.said)} onClick={() => { void (act('/api/trail/line', { id: line.id })) }}>传这句</button>
  </div>
    </Fragment>
  ))}
  {(profile?.trail?.peerName) ? (<div className="row">
    <button className="btn light" onClick={() => { void (act('/api/trail/leave')) }}>散了路谊</button>
  </div>) : null}
  <p className="lede">路谊到 {profile?.trail?.titleAt || 3} 可以在名帖挂「认得路的人」。</p>
    </>
  )
}
