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

export function MountPanel() {

  const { profile, config } = usePanel({ config: true })
  const [mountPick, setMountPick] = useState('')
  const dyeRows = (config?.dyes ?? profile?.dyes ?? []) as any[]
  const sashRows = (config?.sashes ?? profile?.sashes ?? []) as any[]
  const mountRows = (config?.mounts ?? profile?.mounts ?? []) as any[]
  const shownMount = mountRows.find((row: any) => row.id === (mountPick || profile?.mount)) ?? mountRows[0]
  const selfLook = lookForSelf(profile?.weaponType, paletteOf(profile?.dye, dyeRows), sashOf(profile?.sash, sashRows))
  async function showMount(id: string) {
    await act('/api/mount', { id })
  }
  if (!profile) return null

  return (
    <>
  <div className="mount-stage">
    <div className={['ride stage', (shownMount ? 'on' : '')].filter(Boolean).join(' ')}>
      {(shownMount) ? (<MountGlyph id={shownMount.id} />) : null}
      <ActorFigure look={selfLook} />
    </div>
    {(shownMount) ? (<div>
      <h3>{shownMount.name}</h3>
      <p className="lede">{shownMount.blurb}</p>
      <p className="lede">{profile.level >= shownMount.level ? '你的等级够了，可以亮出。' : '要 ' + shownMount.level + ' 级才能亮出。'}</p>
      <div className="row">
        <button className="btn lantern" disabled={Boolean(profile.level < shownMount.level)} onClick={() => { void (showMount(shownMount.id)) }}>亮出</button>
        <button className="btn light" disabled={Boolean(!profile.mount)} onClick={() => { void (showMount('')) }}>收起</button>
      </div>
    </div>) : null}
  </div>
  <div className="mount-grid">
    {((mountRows) ?? []).map((row: any) => (
      <Fragment key={row.id}>
<button className={['mount-card', (shownMount?.id === row.id ? 'on' : ''), (profile.level < row.level ? 'locked' : ''), (profile.mount === row.id ? 'worn' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setMountPick(row.id) }}>
      <MountGlyph id={row.id} />
      <b>{row.name}</b>{' '}
      <small>{profile.mount === row.id ? '亮着' : profile.level < row.level ? row.level + ' 级' : '可预览'}</small>
    </button>
      </Fragment>
    ))}
  </div>
    </>
  )
}
