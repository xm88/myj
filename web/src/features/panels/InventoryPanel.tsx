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
import { profileStore } from '../../stores/profileStore'
import { usePanel } from './usePanel'
import { pickStore } from './panelPick'
import { handoffStore } from './panelHandoff'
import { act, closePanel, go, loadSide, openPanel, openWhisper } from './panelApi'

function qualityClass(quality: string | null | undefined) {
  return quality ? `q-${quality}` : ''
}
function ownedCount(profile: any, templateId: string) {
  return (profile?.bag ?? []).filter((item: any) => item.templateId === templateId).reduce((sum: number, item: any) => sum + Number(item.count || 0), 0)
}
function heldCount(profile: any, templateId: string) {
  const piles = [...(profile?.bag ?? []), ...(profile?.bank ?? [])]
  return piles.filter((item: any) => item.templateId === templateId).reduce((sum: number, item: any) => sum + Number(item.count || 0), 0)
}
function itemShelf(item: { bin?: string }) {
  return item.bin === 'stock' || item.bin === 'keeps' ? item.bin : 'sundry'
}
function pick(id: string) {
  pickStore.setState({ pickedId: pickStore.getState().pickedId === id ? null : id })
}
function whole(value: unknown) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.round(n) : 0
}

const slotOrder = ['weapon', 'head', 'chest', 'gloves', 'boots', 'ring'] as const
const slotNames: Record<string, string> = { weapon: '武器', head: '头', chest: '衣', gloves: '手', boots: '鞋', ring: '戒' }
const shelfRows = [
  { id: 'sundry' as const, name: '杂物仓' },
  { id: 'stock' as const, name: '材料仓' },
  { id: 'keeps' as const, name: '珍藏仓' },
]
const heldBack = new Set(['capture_orb', 'beast_grain', 'vigor_fruit', 'beast_seal'])

export function EquipmentPanel() {
  const { profile } = usePanel()
  const pickedId = useStore(pickStore, (s) => s.pickedId)
  if (!profile) return null
  return (
    <div className="gear">
      {slotOrder.map((slot: any) => (
        <button
          key={slot}
          className={['slot', profile.equipment?.[slot] && pickedId === profile.equipment[slot].id ? 'on' : '', !profile.equipment?.[slot] ? 'vacant' : ''].filter(Boolean).join(' ')}
          type="button"
          onClick={() => { if (profile.equipment?.[slot]) pick(profile.equipment[slot].id) }}
        >
          {profile.equipment?.[slot] ? <IconMedal src={itemIcon(profile.equipment[slot].templateId)} /> : null}
          <span className="slot-name">{profile.equipment?.[slot]?.name ?? slotNames[slot]}</span>
          <small>{profile.equipment?.[slot] ? slotNames[slot] : '空'}</small>
        </button>
      ))}
    </div>
  )
}

/** 测试用：记录背包面板实际渲染次数。 */
export const inventoryPanelRenderCount = { current: 0 }

export function InventoryPanel() {
  inventoryPanelRenderCount.current += 1
  const { profile, config } = usePanel({ config: true })
  const bagTab = useStore(pickStore, (s) => s.bagTab)
  const bagFilter = useStore(pickStore, (s) => s.bagFilter)
  const bagSort = useStore(pickStore, (s) => s.bagSort)
  const bankShelf = useStore(pickStore, (s) => s.bankShelf)
  const pickedId = useStore(pickStore, (s) => s.pickedId)
  const bankCap = Number(config?.constants?.bankCap ?? 80)
  const shownBag = useMemo(() => {
    const bag = [...(profile?.bag ?? [])]
    const filtered = bagFilter === 'all'
      ? bag
      : bagFilter === 'quest'
        ? bag.filter((item: any) => item.bound || item.kind === 'quest')
        : bag.filter((item: any) => item.kind === bagFilter && !(bagFilter === 'material' && item.bound))
    if (bagSort === 'kind') filtered.sort((a: any, b: any) => String(a.kind).localeCompare(String(b.kind)) || String(a.name).localeCompare(String(b.name), 'zh'))
    if (bagSort === 'stack') filtered.sort((a: any, b: any) => Number(b.count || 0) - Number(a.count || 0))
    return filtered
  }, [profile?.bag, bagFilter, bagSort])
  const shelfItems = (profile?.bank ?? []).filter((item: any) => itemShelf(item) === bankShelf)
  const shelfLabel = shelfRows.find((row: any) => row.id === bankShelf)?.name ?? '杂物仓'
  async function quickItem(item: any) {
    pickStore.setState({ pickedId: item.id })
    if (item.kind === 'equipment' && item.location === 'bag') {
      await act('/api/equip', { itemId: item.id })
      return
    }
    if (item.kind === 'consumable' && item.location === 'bag' && item.templateId && !heldBack.has(item.templateId)) {
      await act('/api/use', { itemId: item.id })
    }
  }
  function onBagClick(item: any, ev: React.MouseEvent) {
    if (ev.detail >= 2) {
      void quickItem(item)
      return
    }
    pick(item.id)
  }
  if (!profile) return null
  return (
    <>
      {bagTab === 'gear' ? <EquipmentPanel /> : bagTab === 'bag' ? (
        <div className="bag-grid">
          {!shownBag.length ? <p className="empty">这一类是空的。换个筛选，或去森林打史莱姆。</p> : null}
          {shownBag.map((item: any) => (
            <button key={item.id} className={['slot', pickedId === item.id ? 'on' : ''].filter(Boolean).join(' ')} type="button" onClick={(ev) => onBagClick(item, ev)}>
              <IconMedal src={itemIcon(item.templateId)} />
              <span className={['slot-name', qualityClass(item.quality)].filter(Boolean).join(' ')}>{item.name}</span>
              {item.temper ? <small className="temper-mark">淬{item.temper}</small> : null}
              {item.count > 1 ? <b className="qty">{item.count}</b> : null}
            </button>
          ))}
        </div>
      ) : (
        <div className="bag-grid">
          <p className="empty shelf-note">三间加起来仍是 {bankCap} 格。存进来的进「{shelfLabel}」，不另收费。</p>
          {!shelfItems.length ? <p className="empty">这间是空的。在背包里点一件东西，再存进{shelfLabel}。</p> : null}
          {shelfItems.map((item: any) => (
            <button key={item.id} className={['slot', pickedId === item.id ? 'on' : ''].filter(Boolean).join(' ')} type="button" onClick={() => pick(item.id)}>
              <IconMedal src={itemIcon(item.templateId)} />
              <span className="slot-name">{item.name}</span>
              {item.count > 1 ? <b className="qty">{item.count}</b> : null}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
