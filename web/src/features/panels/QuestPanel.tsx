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

export function QuestPanel() {

  const { profile, config, snap, pinnedQuest } = usePanel({ config: true, snap: 'map', pinnedQuest: true })
  const questFilter = useStore(pickStore, (s) => s.questFilter)
  const setQuestFilter = (questFilter: any) => pickStore.setState({ questFilter })
  function questLanes(list: any[] | undefined) {
    const rows = list ?? []
    return [
      { id: 'main' as const, label: '主线', rows: rows.filter((quest: any) => quest.kind === 'main') },
      { id: 'side' as const, label: '支线', rows: rows.filter((quest: any) => quest.kind !== 'main') },
    ].filter((lane: any) => lane.rows.length)
  }
  function shownLanes(list: any[] | undefined) {
    return questLanes(list).filter((lane: any) => questFilter === 'all' || questFilter === 'open' || lane.id === questFilter)
  }
  function goNpc(id: string) {
    const npc = (config?.npcs ?? []).find((item: any) => item.id === id)
    if (!npc) return
    const mapId = snap?.mapId || profile?.mapId || ''
    closePanel()
    if (npc.mapId === mapId) {
      go(npc.x, npc.y, 'interact', npcFocus(npc.id))
      return
    }
    const here = (config?.maps ?? []).find((item: any) => item.id === mapId)
    const door = here?.portals?.find((portal: any) => portal.to === npc.mapId) ?? here?.portals?.find((portal: any) => portal.to === 'town_starfall')
    if (door) go(door.x, door.y, 'interact', portalFocus(door.x, door.y))
    else openPanel('travel')
  }
  const pinQuest = (id: string) => gameClient.pinQuest(id)
  const pursue = (id?: string) => gameClient.pursue(id)
  if (!profile) return null

  return (
    <>
  <div className="seg thin quest-seg">
    <button className={[(questFilter === 'all' ? 'on' : '')].filter(Boolean).join(' ')} onClick={(ev) => { setQuestFilter('all') }}>全部</button>
    <button className={[(questFilter === 'main' ? 'on' : '')].filter(Boolean).join(' ')} onClick={(ev) => { setQuestFilter('main') }}>主线</button>
    <button className={[(questFilter === 'side' ? 'on' : '')].filter(Boolean).join(' ')} onClick={(ev) => { setQuestFilter('side') }}>支线</button>
    <button className={[(questFilter === 'open' ? 'on' : '')].filter(Boolean).join(' ')} onClick={(ev) => { setQuestFilter('open') }}>可接</button>
  </div>
  {(questFilter !== 'open') ? (<>
    <h3>进行中</h3>
    {(!profile.quests.length) ? (<p className="empty">还没有接任务。去场景里点一个人的「对话」。</p>) : (!shownLanes(profile.quests).length) ? (<p className="empty">这一类没有进行中的任务。</p>) : null}
    {((shownLanes(profile.quests)) ?? []).map((lane: any) => (
      <Fragment key={'on-' + lane.id}>
<section className={['quest-lane', lane.id].filter(Boolean).join(' ')}>
      <h3><em>{lane.label}</em></h3>
      {((lane.rows) ?? []).map((quest: any) => (
        <Fragment key={quest.id}>
<article className={['item quest-card', lane.id, (pinnedQuest === quest.id ? 'pinned' : '')].filter(Boolean).join(' ')}>
        <div>
          <b>{quest.name}</b>{' '}
          <small>
{lane.label}
 · 交给 {quest.turnin || '委托人'}
          </small>
          {(quest.desc) ? (<small className="qdesc">{quest.desc}</small>) : null}
          {(quest.reward) ? (<small className="qreward">报酬 {quest.reward}</small>) : null}
          {((quest.objectives) ?? []).map((goal: any, index: number) => (
            <Fragment key={index}>
<div className="qline">
            <span>{goal.text}</span>
            <span>
{goal.current}
/{goal.need}
            </span>
            <span className="qbar">
              <i style={{ width: Math.min(100, (goal.current / Math.max(1, goal.need)) * 100) + '%' }}></i>
            </span>
          </div>
            </Fragment>
          ))}
        </div>
        <div className="row">
          <button className="btn light" onClick={() => { void (pinQuest(quest.id)) }}>{pinnedQuest === quest.id ? '已钉' : '钉上'}</button>
          <button className="btn" onClick={() => { void (pursue(quest.id), closePanel()) }}>前往</button>
        </div>
      </article>
        </Fragment>
      ))}
    </section>
      </Fragment>
    ))}
  </>) : null}
  {(questFilter === 'all' || questFilter === 'open') ? (<>
    <h3>可以去接</h3>
    {(!profile.available?.length) ? (<p className="empty">暂时没有新的委托。先把身上的做完，或者再升一级。</p>) : null}
    {((questLanes(profile.available)) ?? []).map((lane: any) => (
      <Fragment key={'open-' + lane.id}>
<section className={['quest-lane', lane.id].filter(Boolean).join(' ')}>
      <h3><em>{lane.label}</em></h3>
      {((lane.rows) ?? []).map((quest: any) => (
        <Fragment key={quest.id}>
<div className={['item quest-card', lane.id].filter(Boolean).join(' ')}>
        <div>
          <b>{quest.name}</b>{' '}
          <small>
{lane.label}
 · 去找 {quest.giver} 对话
          </small>
          {(quest.desc) ? (<small className="qdesc">{quest.desc}</small>) : null}
          {(quest.reward) ? (<small className="qreward">报酬 {quest.reward}</small>) : null}
        </div>
        <button className="btn light" onClick={() => { void (goNpc(quest.giverId)) }}>找人</button>
      </div>
        </Fragment>
      ))}
    </section>
      </Fragment>
    ))}
  </>) : null}
    </>
  )
}
