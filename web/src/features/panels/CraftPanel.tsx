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

export function CraftPanel() {

  const { profile, config } = usePanel({ config: true })
  const craftTab = useStore(pickStore, (s) => s.craftTab)
  const pickedId = useStore(pickStore, (s) => s.pickedId)
  const craftFlash = useStore(pickStore, (s) => s.craftFlash)
  const recipes = (config?.recipes ?? []).filter((recipe: any) => craftTab === 'all' || recipe.life === craftTab)
  function craftReady(recipe: any) {
    const track = profile?.tracks?.[recipe.life]
    if (Number(track?.level ?? 1) < recipe.skill) return '等级不够'
    if (!canAfford(profile, recipe.gold)) return '金币不够'
    for (const input of recipe.inputs) {
      if (ownedCount(profile, input.itemId) < input.count) return '材料不够'
    }
    return ''
  }
  function blendReady(blend: any) {
    if (!canAfford(profile, blend.gold)) return '金币不够'
    for (const input of blend.inputs) {
      if (heldCount(profile, input.itemId) < input.count) return '材料不够'
    }
    return ''
  }
  function itemName(id: string) { return (config?.items ?? []).find((row: any) => row.id === id)?.name ?? id }

  return (
    <>
  {(craftTab === 'blend') ? (<div className="list blend-bench">
    <p className="lede">两味。材料先扣背包，不够再扣仓库。不涨熟练，原来的配方还在。</p>
    {((config?.blends ?? []) ?? []).map((blend: any) => (
      <Fragment key={blend.id}>
<article className="item">
      <span className="item-main">
        <IconMedal src={itemIcon(blend.output.itemId)} />
        <span>
          <b>{blend.name}</b>{' '}
          <small>{blend.gold} 金币 · {blendReady(blend) || '可以合'}</small>
          <small>{blend.blurb}</small>
          <span className="ings">
            {((blend.inputs) ?? []).map((input: any) => (
              <Fragment key={input.itemId}>
<span className={[(heldCount(profile, input.itemId) < input.count ? 'short' : '')].filter(Boolean).join(' ')}>
              <IconMedal tiny src={itemIcon(input.itemId)} />

                    {itemName(input.itemId)} {heldCount(profile, input.itemId)}/{input.count}
                  
            </span>
              </Fragment>
            ))}
          </span>
        </span>
      </span>
      <button className="btn lantern" disabled={Boolean(!!blendReady(blend))} onClick={() => { void (act('/api/blend', { id: blend.id })) }}>{blendReady(blend) || '合'}</button>
    </article>
      </Fragment>
    ))}
  </div>) : (<div className="list">
    {((recipes) ?? []).map((recipe: any) => (
      <Fragment key={recipe.id}>
<button className={['item', (pickedId === recipe.id ? 'on' : ''), (craftFlash === recipe.id ? 'flash' : ''), (craftReady(recipe) ? 'short' : '')].filter(Boolean).join(' ')} onClick={() => { void (pick(recipe.id)) }}>
      <span className="item-main">
        <IconMedal src={itemIcon(recipe.output.itemId)} />
        <span>
          <b>{recipe.name}</b>{' '}
          <small>{recipe.life === 'cook' ? '料理' : '制造'} {recipe.skill} 级 · {recipe.gold} 金币 · {craftReady(recipe) || '可以做'}</small>
          <span className="ings">
            {((recipe.inputs) ?? []).map((input: any) => (
              <Fragment key={input.itemId}>
<span className={[(ownedCount(profile, input.itemId) < input.count ? 'short' : '')].filter(Boolean).join(' ')}>
              <IconMedal tiny src={itemIcon(input.itemId)} />

                    {itemName(input.itemId)} {ownedCount(profile, input.itemId)}/{input.count}
                  
            </span>
              </Fragment>
            ))}
          </span>
        </span>
      </span>
    </button>
      </Fragment>
    ))}
  </div>)}
    </>
  )
}
