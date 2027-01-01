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
import { profileStore } from '../../stores/profileStore'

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

export function PartyPanel() {

  const { profile, config, party } = usePanel({ config: true, party: true })
  const [partyName, setPartyName] = useState('')
  if (!profile) return null

  return (
    <>
  <div className="order-picks">
    {((companionOrders) ?? []).map((order: any) => (
      <Fragment key={order.id}>
<button className={[((profile?.companionOrder || 'steady') === order.id ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={() => { void (act('/api/party/order', { order: order.id })) }}>
      <b>{order.name}</b>{' '}
      <small>{order.hint}</small>
    </button>
      </Fragment>
    ))}
  </div>
  <p className="lede">现在是「{profile?.companionOrderName || '稳打'}」。没组队时，你自己超时没选也会听这个。</p>
  {(party) ? (<div>
    <p className="lede">队长带着队伍。古代遗迹会跟队长进同一条线路。目标不改步子，也不改号令。</p>
    {(party.follow) ? (<p className="stall-board">{party.follow.text}</p>) : null}
    <div className="order-picks">
      {((config?.partyAims ?? []) ?? []).map((aim: any) => (
        <Fragment key={aim.id}>
<button className={[(party.aim === aim.id ? 'on' : '')].filter(Boolean).join(' ')} type="button" disabled={Boolean(party.leaderId !== profile.id)} onClick={() => { void (act('/api/party/aim', { aim: aim.id }).then((result) => { profileStore.setState({ party: result?.party ?? party }) })) }}>
        <b>{aim.name}</b>{' '}
        <small>{aim.hint}</small>
      </button>
        </Fragment>
      ))}
    </div>
    {((party.members) ?? []).map((member: any) => (
      <Fragment key={member.id}>
<div className="item">
      <span>
{member.name}
        {(member.id === party.leaderId) ? (<small> · 队长</small>) : null}
      </span>
    </div>
      </Fragment>
    ))}
    <div className="row" style={{ marginTop: 10 }}>
      <button className="btn light" onClick={() => { void (act('/api/party/leave', {}).then(() => { void loadSide() })) }}>离开队伍</button>
    </div>
  </div>) : (<p className="empty">你还没有队伍。在场景里点其他旅人的「组队」，或在这里填写名字。</p>)}
  <div className="row" style={{ marginTop: 10 }}>
    <input placeholder="对方名字" onKeyDown={(ev) => { if (ev.key === 'Enter') { act('/api/party/invite', { name: partyName }).then(() => { void loadSide() }) } }} value={partyName} onChange={(ev) => setPartyName(ev.target.value)} />
    <button className="btn" onClick={() => { void (act('/api/party/invite', { name: partyName }).then(() => { void loadSide() })) }}>邀请</button>
    <button className="btn light" onClick={() => { void (act('/api/party/join', {}).then(() => { void loadSide() })) }}>接受邀请</button>
  </div>
    </>
  )
}
