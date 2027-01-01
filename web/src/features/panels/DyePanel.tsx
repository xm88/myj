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

export function DyePanel() {

  const { profile, config } = usePanel({ config: true })
  const [dyePick, setDyePick] = useState('')
  const dyeRows = (config?.dyes ?? profile?.dyes ?? []) as any[]
  const wornDyeId = String(profile?.dye || 'tea')
  const shownDye = dyeRows.find((row: any) => row.id === (dyePick || wornDyeId)) ?? dyeRows.find((row: any) => row.id === 'tea')
  const sashRows = (config?.sashes ?? profile?.sashes ?? []) as any[]
  const previewLook = lookForSelf(profile?.weaponType, shownDye, sashOf(profile?.sash, sashRows))
  async function applyDye(id: string) {
    await act('/api/dye', { id: id === 'tea' ? '' : id })
    setDyePick('')
  }
  if (!profile) return null

  return (
    <>
  <div className="mount-stage">
    <div className="ride stage"><ActorFigure look={previewLook} /></div>
    {(shownDye) ? (<div>
      <h3>{shownDye.name}</h3>
      <p className="lede">{shownDye.blurb}</p>
      <p className="lede">旁边的人也能看见。攻击、防御、生命和步子不读这个。</p>
      <div className="row">
        <button className="btn lantern" disabled={Boolean(wornDyeId === shownDye.id)} onClick={() => { void (applyDye(shownDye.id)) }}>染上</button>
        <button className="btn light" disabled={Boolean(!profile.dye)} onClick={() => { void (applyDye('tea')) }}>染回暖茶</button>
      </div>
    </div>) : null}
  </div>
  <div className="mount-grid">
    {((dyeRows) ?? []).map((row: any) => (
      <Fragment key={row.id}>
<button className={['mount-card dye-card', (shownDye?.id === row.id ? 'on' : ''), (wornDyeId === row.id ? 'worn' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setDyePick(row.id) }}>
      <i className="dye-swatch" style={{ background: row.coat }}></i>
      <b>{row.name}</b>{' '}
      <small>{wornDyeId === row.id ? '现在这身' : '可预览'}</small>
    </button>
      </Fragment>
    ))}
  </div>
    </>
  )
}
