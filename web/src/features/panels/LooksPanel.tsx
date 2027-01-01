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

export function LooksPanel() {

  const { profile, config } = usePanel({ config: true })
  const [lookName, setLookName] = useState('')
  const [lookPick, setLookPick] = useState('')
  const [sashPick, setSashPick] = useState('')
  const dyeRows = (config?.dyes ?? profile?.dyes ?? []) as any[]
  const sashRows = (config?.sashes ?? profile?.sashes ?? []) as any[]
  const wornDyeId = String(profile?.dye || 'tea')
  const wornSashId = String(profile?.sash || 'plain')
  const shownSash = sashRows.find((row: any) => row.id === (sashPick || wornSashId)) ?? sashRows.find((row: any) => row.id === 'plain')
  const savedLooks = (profile?.looks ?? []) as any[]
  const shownSaved = savedLooks.find((row: any) => row.id === lookPick)
  const wardrobeLook = (() => {
    const row = shownSaved
    const dyeId = row ? (row.dye || 'tea') : wornDyeId
    const sashId = sashPick || (row ? row.sash : profile?.sash)
    return lookForSelf(profile?.weaponType, dyeRows.find((item: any) => item.id === dyeId), sashOf(sashId, sashRows))
  })()
  const wardrobeMount = shownSaved ? shownSaved.mount || '' : String(profile?.mount || '')
  if (!profile) return null

  return (
    <>
  <div className="mount-stage">
    <div className={['ride stage', (!!wardrobeMount ? 'on' : '')].filter(Boolean).join(' ')}>
      {(wardrobeMount) ? (<MountGlyph id={wardrobeMount} />) : null}
      <ActorFigure look={wardrobeLook} />
    </div>
    <div>
      <h3>{shownSaved?.name || '现在这身'}</h3>
      <p className="lede">{shownSaved?.label || '衣色、绦带和坐骑预览可以收成一套。最多三套。'}</p>
      <p className="lede">换上不加攻击、防御、生命，步子也不变。坐骑等级不够时，只换衣色和绦带。</p>
      <div className="row">
        <input maxLength={6} placeholder="给这身起个名" onKeyDown={(ev) => { if (ev.key === 'Enter') { act('/api/look/save', { name: lookName }).then(() => { setLookName('') }) } }} value={lookName} onChange={(ev) => setLookName(ev.target.value)} />
        <button className="btn lantern" onClick={() => { void (act('/api/look/save', { name: lookName }).then(() => { setLookName('') })) }}>记下</button>
        {(shownSaved) ? (<button className="btn" onClick={() => { void (act('/api/look/wear', { id: shownSaved.id })) }}>换上</button>) : null}
        {(shownSaved) ? (<button className="btn light" onClick={() => { void (act('/api/look/drop', { id: shownSaved.id }).then(() => { setLookPick('') })) }}>拿掉</button>) : null}
      </div>
    </div>
  </div>
  <h3>绦带</h3>
  {(shownSash) ? (<p className="lede">{shownSash.blurb}</p>) : null}
  <div className="mount-grid">
    {((sashRows) ?? []).map((row: any) => (
      <Fragment key={row.id}>
<button className={['mount-card dye-card', (shownSash?.id === row.id ? 'on' : ''), (wornSashId === row.id ? 'worn' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setSashPick(row.id) }}>
      <i className="dye-swatch" style={{ background: row.color || '#d08a3c' }}></i>
      <b>{row.name}</b>{' '}
      <small>{wornSashId === row.id ? '系着' : '可系'}</small>
    </button>
      </Fragment>
    ))}
  </div>
  <div className="row">
    <button className="btn lantern" disabled={Boolean(!shownSash || wornSashId === shownSash.id)} onClick={() => { void (act('/api/sash', { id: shownSash?.id || 'plain' }).then(() => { setSashPick(''); setLookPick('') })) }}>系上</button>
  </div>
  <h3>已记下</h3>
  {(!savedLooks.length) ? (<p className="empty">还没有记下的样子。先染色或系绦，再起个名。</p>) : null}
  {((savedLooks) ?? []).map((row: any) => (
    <Fragment key={row.id}>
<div className={['item', (shownSaved?.id === row.id ? 'on' : '')].filter(Boolean).join(' ')}>
    <span>
{row.name}
      <small>{row.label}</small>
    </span>
    <button className="btn light" onClick={(ev) => { setLookPick(row.id) }}>看</button>
  </div>
    </Fragment>
  ))}
    </>
  )
}
