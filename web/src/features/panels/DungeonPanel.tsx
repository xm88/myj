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

export function DungeonPanel() {

  const { profile, config, snap, party } = usePanel({ config: true, snap: 'map', party: true })
  const ruins = (config?.maps ?? []).find((item: any) => item.id === 'dungeon_ruins')
  const ruinsFoes = (() => {
    const seen = new Set<string>()
    const rows: any[] = []
    for (const spawn of ruins?.spawns ?? []) {
      const id = String(spawn.monsterId || '')
      if (!id || seen.has(id)) continue
      seen.add(id)
      const mob = config?.monsters?.find((item: any) => item.id === id)
      rows.push({ id, name: mob?.name ?? id, level: mob?.level, role: mob?.role })
    }
    return rows
  })()
  const ruinsHere = (snap?.mapId || profile?.mapId) === 'dungeon_ruins'
  const ruinsTown = (config?.maps ?? []).find((item: any) => item.id === (snap?.mapId || profile?.mapId))?.kind === 'town'
  const ruinsReady = Number(profile?.level ?? 1) >= Number(ruins?.unlockLevel ?? 25)
  function foeMark(role?: string) {
    if (role === 'boss') return '首领'
    if (role === 'elite') return '精英'
    return '普通'
  }
  async function enterRuins() {
    await act('/api/travel', { mapId: ruinsHere ? 'town_starfall' : 'dungeon_ruins' })
    closePanel()
  }
  if (!profile) return null

  return (
    <>
  <article className="gate-board">
    <h3>{ruins?.name || '古代遗迹'}</h3>
    <p className="lede">{ruins?.desc}</p>
    <ul className="gate-facts">
      <li>门槛 {ruins?.unlockLevel ?? 25} 级 · 建议 {ruins?.levelMin}–{ruins?.levelMax}</li>
      <li>{party ? '跟队长进同一条线路' : '现在一个人一条线路'}</li>
      <li>里面不能摆摊。离开回到星落镇</li>
    </ul>
    <h3>会遇见</h3>
    {(!ruinsFoes.length) ? (<p className="empty">门槛上还没写出会见谁。</p>) : null}
    {((ruinsFoes) ?? []).map((foe: any) => (
      <Fragment key={foe.id}>
<div className="item">
      <span>
{foe.name}
        <small> · {foeMark(foe.role)}{(foe.level) ? <> · {foe.level} 级</> : null}</small>
      </span>
    </div>
      </Fragment>
    ))}
    {(!ruinsTown && !ruinsHere) ? (<p className="lede">你在野外。先回星落镇，再用这里或航标进门。</p>) : (!ruinsReady && !ruinsHere) ? (<p className="lede">还差 {(ruins?.unlockLevel ?? 25) - (profile?.level ?? 1)} 级。门槛不会因为预览坐骑而放开。</p>) : null}
    <div className="row">
      <button className="btn lantern" disabled={Boolean(ruinsHere ? false : !(ruinsTown && ruinsReady))} onClick={() => { void enterRuins() }}>{ruinsHere ? '离开遗迹' : '进入遗迹'}</button>
      <button className="btn light" onClick={() => openPanel('travel')}>返回地图</button>
    </div>
  </article>
    </>
  )
}
