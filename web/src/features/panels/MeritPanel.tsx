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

export function MeritPanel() {

  const { profile } = usePanel()
  const [meritPick, setMeritPick] = useState('')
  const meritSeals = (profile?.seals ?? []) as any[]
  const meritBands = (() => {
    const out: { name: string; seals: any[] }[] = []
    for (const seal of meritSeals) {
      const name = seal.band || '功绩'
      const last = out[out.length - 1]
      if (!last || last.name !== name) out.push({ name, seals: [seal] })
      else last.seals.push(seal)
    }
    return out
  })()
  const meritFocus = meritSeals.find((seal: any) => seal.id === meritPick) ?? meritSeals.find((seal: any) => seal.open) ?? meritSeals[0]
  const meritLit = meritSeals.filter((seal: any) => seal.open).length
  const meritGot = meritSeals.reduce((sum, seal) => sum + Number(seal.got || 0), 0)
  const meritSpan = meritSeals.reduce((sum, seal) => sum + Number(seal.span || 0), 0)
  function pickMeritBand(name: string) {
    const band = meritBands.find((row: any) => row.name === name)
    const seal = band?.seals.find((row: any) => row.open) ?? band?.seals[0]
    if (seal) setMeritPick(seal.id)
  }

  return (
    <>
  <div className="merit-sum">
    <b>已亮 {meritLit}/{meritSeals.length}</b>{' '}
    <span>细事 {meritGot}/{meritSpan}</span>
  </div>
  <div className="seg thin merit-tabs">
    {((meritBands) ?? []).map((band: any) => (
      <Fragment key={band.name}>
<button className={[(meritFocus && meritFocus.band === band.name ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={() => { void (pickMeritBand(band.name)) }}>
{band.name}
 {band.seals.filter((seal: any) => seal.open).length}/{band.seals.length}
    </button>
      </Fragment>
    ))}
  </div>
  {(meritFocus) ? (<div className="merit-board">
    <div className="seal-grid">
      {(((meritBands.find((band: any) => band.name === meritFocus.band)?.seals ?? [])) ?? []).map((seal: any) => (
        <Fragment key={seal.id}>
<button className={['merit-seal', (seal.open ? 'open' : ''), (meritFocus.id === seal.id ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setMeritPick(seal.id) }}>
        <svg className="merit-stamp" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="2.4"></circle>
          <circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeWidth="1"></circle>
          <text x="32" y="39" textAnchor="middle">{String(seal.name || '').slice(0, 1)}</text>
        </svg>
        <b>{seal.name}</b>{' '}
        <small>
{seal.open ? '已亮' : '未记'}
 {seal.got || 0}/{seal.span || 0}
        </small>
        <span className="merit-dots" aria-hidden="true">
          {((seal.marks || []) ?? []).map((mark: any) => (
            <Fragment key={mark.id}>
<i className={[(mark.done ? 'on' : '')].filter(Boolean).join(' ')}></i>
            </Fragment>
          ))}
        </span>
      </button>
        </Fragment>
      ))}
    </div>
    <article className="merit-slip">
      <svg className="merit-stamp big" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="2.4"></circle>
        <circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeWidth="1"></circle>
        <text x="32" y="39" textAnchor="middle">{String(meritFocus.name || '').slice(0, 1)}</text>
      </svg>
      <h3>{meritFocus.name}</h3>
      <p className="lede">
{meritFocus.open ? '已记下。不挂到名字上。' : '还没记下。'}
{meritFocus.need}
      </p>
      {((meritFocus.span || 0) > 1) ? (<p className="lede">做成一件就亮。细事 {meritFocus.got || 0}/{meritFocus.span}。</p>) : null}
      <div className="merit-bar" aria-hidden="true">
        <b style={{ width: ((meritFocus.span ? (meritFocus.got || 0) / meritFocus.span : 0) * 100) + '%' }}></b>
      </div>
      <ul className="merit-marks">
        {((meritFocus.marks || []) ?? []).map((mark: any) => (
          <Fragment key={mark.id}>
<li className={[(mark.done ? 'on' : '')].filter(Boolean).join(' ')}>
          <i></i>
          <span>{mark.name}</span>
          <small>{mark.done ? '已记' : '未记'}</small>
        </li>
          </Fragment>
        ))}
      </ul>
    </article>
  </div>) : (<p className="empty">功绩还没从档案里回来。</p>)}
    </>
  )
}
