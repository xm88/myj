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

export function DispatchPanel() {

  const { profile, config } = usePanel({ config: true })
  const pickedId = useStore(pickStore, (s) => s.pickedId)
  const nodeId = useStore(pickStore, (s) => s.nodeId)
  const durationId = useStore(pickStore, (s) => s.durationId)
  const setNodeId = (nodeId: string) => pickStore.setState({ nodeId })
  const setDurationId = (durationId: string) => pickStore.setState({ durationId })
  if (!profile || !config) return null

  return (
    <>
  {(!profile.pets.length) ? (<p className="empty">先契约一只灵伴，才能把它们派出去。</p>) : (<>
    <p className="lede">点一只没出门的灵伴，再选地点和时长。短途侦察只要一分钟。</p>
    <div className="bag-grid">
      {((profile.pets) ?? []).map((pet: any) => (
        <Fragment key={pet.id}>
<button className={['slot', (pickedId === pet.id ? 'on' : ''), (pet.busy ? 'busy' : '')].filter(Boolean).join(' ')} disabled={Boolean(pet.busy)} onClick={() => { void (pick(pet.id)) }}>
        <IconMedal src={portrait(pet.templateId)} />
        <span className="slot-name">{pet.name}</span>
        <small>{pet.busy ? '外出中' : '可派遣'}</small>
      </button>
        </Fragment>
      ))}
    </div>
    <div className="choice">
      {((config.dispatchNodes) ?? []).map((node: any) => (
        <Fragment key={node.id}>
<button className={[(nodeId === node.id ? 'on' : '')].filter(Boolean).join(' ')} disabled={Boolean(profile.level < node.unlockLevel)} onClick={(ev) => { setNodeId(node.id) }}>

              {node.name}
              
        {(profile.level < node.unlockLevel) ? (<small>
{node.unlockLevel}
级
        </small>) : null}
      </button>
        </Fragment>
      ))}
    </div>
    <div className="choice">
      {((config.durations) ?? []).map((item: any) => (
        <Fragment key={item.id}>
<button className={[(durationId === item.id ? 'on' : '')].filter(Boolean).join(' ')} onClick={(ev) => { setDurationId(item.id) }}>{item.name}</button>
        </Fragment>
      ))}
    </div>
  </>)}
  <h3>进行中</h3>
  {(!profile.dispatches.length) ? (<p className="empty">现在没有灵伴在外面。</p>) : null}
  {((profile.dispatches) ?? []).map((job: any) => (
    <Fragment key={job.id}>
<div className="item">
    <div>
      <b>
{job.petName}
 · {job.nodeName}
      </b>{' '}
      <small>{job.ready ? '已经回来了' : '还在路上'}</small>
    </div>
    <div className="row">
      {(profile.devTools && !job.ready) ? (<button className="btn light" onClick={() => { void (act('/api/dispatches/finish', { id: job.id })) }}>立刻完成</button>) : null}
      <button className="btn lantern" disabled={Boolean(!job.ready)} onClick={() => { void (act('/api/dispatches/claim', { id: job.id })) }}>领取</button>
    </div>
  </div>
    </Fragment>
  ))}
    </>
  )
}
