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

export function PetPanel() {

  const { profile } = usePanel()
  const pickedId = useStore(pickStore, (s) => s.pickedId)
  const petLane = useStore(pickStore, (s) => s.petLane)
  const setPetLane = (petLane: any) => pickStore.setState({ petLane })
  const deployedBeast = profile?.pets?.find((pet: any) => pet.role === 'beast' && pet.deployed) ?? null
  const carriedPet = profile?.pets?.find((pet: any) => pet.active) ?? null
  const shownPets = (profile?.pets ?? []).filter((pet: any) => petLane === 'all' || pet.role === petLane)
  function petMark(pet: any) {
    if (pet.busy) return '派遣中'
    if (pet.deployed) return '出战'
    if (pet.active && pet.role === 'pet') return '携带'
    if (pet.active) return '光环'
    return 'Lv.' + pet.level
  }
  if (!profile) return null

  return (
    <>
  <div className="deploy-bar">
    <div className="deploy-slot">
      <small>出战召唤兽</small>
      {(deployedBeast) ? (<div className="deploy-who">
        <ActorFigure className="mini-fig" look={lookForPet(deployedBeast.templateId)} />
        <span>
          <b>{deployedBeast.name}</b>{' '}
          <small>Lv.{deployedBeast.level} · 元息 {deployedBeast.vigor}/{deployedBeast.vigorMax}</small>
        </span>
      </div>) : (<p className="empty">空着。选一只召唤兽，再按出战。</p>)}
    </div>
    <div className="deploy-slot">
      <small>携带光环</small>
      {(carriedPet) ? (<div className="deploy-who">
        <ActorFigure className="mini-fig" look={lookForPet(carriedPet.templateId)} />
        <span>
          <b>{carriedPet.name}</b>{' '}
          <small>
{carriedPet.roleName}
 · Lv.{carriedPet.level}
          </small>
        </span>
      </div>) : (<p className="empty">还没携带。宠物会给光环，召唤兽也可以顶上。</p>)}
    </div>
  </div>
  <div className="choice">
    <button className={[(petLane === 'all' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setPetLane('all') }}>全部</button>
    <button className={[(petLane === 'beast' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setPetLane('beast') }}>召唤兽</button>
    <button className={[(petLane === 'pet' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setPetLane('pet') }}>宠物</button>
  </div>
  {(!profile.pets.length) ? (<p className="empty">还没有灵兽。到翠叶森林把森林猫打到残血，再契约。猫会作为召唤兽出战。</p>) : (!shownPets.length) ? (<p className="empty">这一栏是空的。</p>) : (<div className="bag-grid">
    {((shownPets) ?? []).map((pet: any) => (
      <Fragment key={pet.id}>
<button className={['slot pet', (pickedId === pet.id ? 'on' : ''), (pet.busy ? 'busy' : ''), (pet.role === 'beast' ? 'beast' : ''), (pet.role === 'pet' ? 'companion' : '')].filter(Boolean).join(' ')} onClick={() => { void (pick(pet.id)) }}>
      <ActorFigure className="mini-fig" look={lookForPet(pet.templateId)} />
      <span className="slot-name">{pet.name}</span>
      <small>
{pet.roleName}
 · {petMark(pet)}
      </small>
    </button>
      </Fragment>
    ))}
  </div>)}
    </>
  )
}
