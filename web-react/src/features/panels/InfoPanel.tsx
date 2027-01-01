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

export function InfoPanel() {

  const { profile, config, snap, log, news } = usePanel()
  const infoTab = useStore(pickStore, (s) => s.infoTab)
  const skillSlot = useStore(pickStore, (s) => s.skillSlot)
  const setSkillSlot = (skillSlot: number) => pickStore.setState({ skillSlot })
  const who = profile
  const mapName = config?.maps?.find((item: any) => item.id === who?.mapId)?.name ?? ''
  const weaponSkills = (config?.skills ?? []).filter((skill: any) => skill.weapon === who?.weaponType)
  const barSkills = (who?.loadout ?? []).map((id: string) => (config?.skills ?? []).find((skill: any) => skill.id === id))
  const activePet = who?.pets?.find((pet: any) => pet.active) ?? null
  const spentPoints = (() => {
    const attrs = who?.attributes
    if (!attrs) return 0
    return (attrs.vit ?? 0) + (attrs.mag ?? 0) + (attrs.str ?? 0) + (attrs.agi ?? 0) + (attrs.end ?? 0)
  })()
  const combatRows = (() => {
    const stats = who?.stats
    if (!stats) return []
    return [
      ['伤害', stats.atk, '灵力', Math.round((stats.spell ?? 0) * 10) / 10],
      ['防御', stats.def, '速度', stats.speed],
      ['暴击', `${Math.round(stats.critRate * 1000) / 10}%`, '出手', `${Math.round(stats.attackInterval / 100) / 10} 秒`],
    ]
  })()
  function barWidth(current: number, max: number) {
    if (!max) return '0%'
    return `${Math.min(100, Math.max(0, (current / max) * 100))}%`
  }
  const lifeTracks = (() => {
    const tracks = who?.tracks
    if (!tracks) return []
    return [
      ['武器熟练', tracks.weapon],
      ['采集', tracks.gather],
      ['制造', tracks.craft],
      ['料理', tracks.cook],
    ]
  })()
  function trackWidth(track: any) {
    if (!track?.expMax) return '0%'
    return `${Math.min(100, (track.exp / track.expMax) * 100)}%`
  }
  const slotOrder = ['weapon', 'head', 'chest', 'gloves', 'boots', 'ring'] as const
  const slotNames: Record<string, string> = { weapon: '武器', head: '头', chest: '衣', gloves: '手', boots: '鞋', ring: '戒' }
  const elements: Record<string, string> = { physical: '物理', fire: '火', water: '水', thunder: '雷', wind: '风', earth: '土' }
  function skillNote(skill: any) {
    const bits = []
    if (skill.mp) bits.push(`法力 ${skill.mp}`)
    if (skill.cooldown) bits.push(`冷却 ${Math.round(skill.cooldown / 100) / 10} 秒`)
    if (skill.coefficient) bits.push(`威力 ${skill.coefficient}`)
    if (skill.element && skill.element !== 'physical') bits.push(elements[skill.element] ?? skill.element)
    if (skill.aoe) bits.push('范围')
    if (skill.healPct) bits.push(`治疗 ${Math.round(skill.healPct * 100)}%`)
    if (skill.forceCrit) bits.push('必定暴击')
    if (skill.tauntMs) bits.push('嘲讽')
    return bits.join(' · ')
  }
  function buffText(buff: any) {
    const name: Record<string, string> = { atkPct: '攻击', defPct: '防御', critRate: '暴击', speedPct: '移速' }
    const left = Math.max(0, Math.ceil((buff.until - Date.now()) / 1000))
    return `${name[buff.stat] ?? buff.stat} +${Math.round(buff.value * 1000) / 10}% · ${left} 秒`
  }
  function studied(id: string) {
    return (profile?.manual?.studied ?? []).includes(id)
  }
  async function studySkill(id: string) {
    await act('/api/manual', { id })
  }
  const bookLanes = (() => {
    const grouped: Record<string, any[]> = { root: [], guard: [], edge: [] }
    for (const skill of weaponSkills) grouped[verseLane(skill)]?.push(skill)
    return verseLanes.map((lane: any) => ({ ...lane, skills: grouped[lane.id] ?? [] })).filter((lane: any) => lane.skills.length)
  })()
  async function putSkill(skillId: string) {
    const ids = [...(who?.loadout ?? [])]
    if (ids.length !== 4) return
    const from = ids.indexOf(skillId)
    const to = skillSlot
    if (from === to) return
    if (from >= 0) ids[from] = ids[to]
    ids[to] = skillId
    await act('/api/skills', { ids })
    pickStore.setState({ skillSlot: (to + 1) % 4 })
  }
  function openGear() {
    pickStore.setState({ bagTab: 'gear' })
    openPanel('bag')
  }
  function addAttr(key: string) {
    return act('/api/attributes', { [key]: 1 })
  }
  function washAttrs() {
    return act('/api/attributes/reset', {})
  }
  if (!who) return null

  return (
    <>
  {(infoTab === 'sheet') ? (<>
    <div className="mh">
      <div className="mh-top">
        <div className="mh-portrait">
          <img src={weaponIcon[who.weaponType] || '/art/fi-ui-emblem.jpg?v=q2'} alt="" />
          <small>{who.weaponName}</small>
        </div>
        <div>
          <b className="mh-name">{who.name}</b>
          <div className="mh-meta">
            <span>{who.raceName || '人族'}</span>
            {(who.titleName) ? (<span>{who.titleName}</span>) : null}
            <span>等级 {who.level}</span>
            <span>{mapName || '路上'}</span>
            <span>
{who.gold}
 金币
            </span>
            {(who.guild) ? (<span>{who.guild.name}</span>) : null}
            {(((who.regards ?? []).filter((row: any) => row.n > 0)) ?? []).map((face: any) => (
              <Fragment key={face.id}>
<span>
{face.name}
 {face.tierName}
            </span>
              </Fragment>
            ))}
            {(activePet) ? (<span>灵伴 {activePet.name}</span>) : null}
          </div>
          <div className="mh-bar">
            <em>气血</em>
            <i><b className="hp" style={{ width: barWidth(who.hp, who.maxHp) }}></b></i>
            <small>
{whole(who.hp)}
/{whole(who.maxHp)}
            </small>
          </div>
          <div className="mh-bar">
            <em>魔法</em>
            <i><b className="mp" style={{ width: barWidth(who.mp, who.maxMp) }}></b></i>
            <small>
{whole(who.mp)}
/{whole(who.maxMp)}
            </small>
          </div>
          <div className="mh-bar">
            <em>经验</em>
            <i><b className="xp" style={{ width: barWidth(who.exp, who.expMax) }}></b></i>
            <small>
{whole(who.exp)}
/{whole(who.expMax)}
            </small>
          </div>
        </div>
      </div>
      <div className="mh-combat">
        {((combatRows) ?? []).map((pair: any, index: number) => (
          <Fragment key={index}>
<>
          <span>
            <em>{pair[0]}</em>
            <b>{pair[1]}</b>
          </span>
          <span>
            <em>{pair[2]}</em>
            <b>{pair[3]}</b>
          </span>
        </>
          </Fragment>
        ))}
      </div>
      <div className="mh-points">
        <div className="mh-pot">
          <em>潜力</em>
          <b>{who.unspent}</b>
          {(who.raceGrowth) ? (<small>每级 {who.raceGrowth}</small>) : null}
          {(spentPoints > 0) ? (<button className="btn light" type="button" onClick={() => { void washAttrs() }}>洗点</button>) : null}
        </div>
        {((who.attributeRows) ?? []).map((row: any) => (
          <Fragment key={row.key}>
<div className="mh-attr">
          <em>{row.name}</em>
          <button className="plus" type="button" disabled={Boolean(!who.unspent)} title={row.hint} onClick={() => { void (addAttr(row.key)) }}>+</button>
          <b>{row.value}</b>
          <small>{row.gain || row.hint}</small>
        </div>
          </Fragment>
        ))}
      </div>
    </div>
    {((lifeTracks) ?? []).map(([label, track]) => (
      <Fragment key={label}>
<div className="track">
      <b>
{label}
 {track.level} 级
        <small>{whole(track.exp)}/{whole(track.expMax)}</small>
      </b>
      <div className="qbar light"><i style={{ width: trackWidth(track) }}></i></div>
    </div>
      </Fragment>
    ))}
    <h3>身上</h3>
    {((slotOrder) ?? []).map((slot: any) => (
      <Fragment key={slot}>
<div className="item">
      <span>
        <small>{slotNames[slot]}</small>
 {who.equipment?.[slot]?.name ?? '空着'}
      </span>
    </div>
      </Fragment>
    ))}
    {(who.buffs?.length) ? (<div className="list">
      <h3>状态</h3>
      {((who.buffs) ?? []).map((buff: any) => (
        <Fragment key={buff.id}>
<div className="item">{buffText(buff)}</div>
        </Fragment>
      ))}
    </div>) : null}
    <div className="row" style={{ marginTop: 8 }}><button className="btn light" onClick={() => { openGear() }}>去换装</button></div>
  </>) : (infoTab === 'skill') ? (<>
    <p className="lede">
现在是{who.weaponName}。心法修为就是武器熟练，{who.tracks?.weapon?.level ?? 1} 级。先温习再记到下面的栏位。温习不改威力，换武器仍换成那把武器的默认四招。
    </p>
    {((bookLanes) ?? []).map((lane: any) => (
      <Fragment key={lane.id}>
<section className="verse-lane">
      <h3>
{lane.name}
        <small>{lane.hint}</small>
      </h3>
      {((lane.skills) ?? []).map((skill: any) => (
        <Fragment key={skill.id}>
<div className={['item verse', (studied(skill.id) ? 'studied' : ''), (profile.manual?.focus === skill.id ? 'open' : '')].filter(Boolean).join(' ')}>
        <div>
          <b>
{skill.name}
            {(who.loadout?.includes(skill.id)) ? (<>
 · 栏位 {who.loadout.indexOf(skill.id) + 1}
            </>) : null}
          </b>
          {(studied(skill.id)) ? (<small>{skill.desc}</small>) : (<small>还没温习。翻开才看得到口诀，栏上的招仍能用。</small>)}
          <small>{skillNote(skill)}</small>
        </div>
        <div className="row">
          <button className="btn light" type="button" onClick={() => { void (studySkill(skill.id)) }}>{studied(skill.id) ? '再看' : '温习'}</button>
          <button className="btn" type="button" onClick={() => { void (putSkill(skill.id)) }}>记到 {skillSlot + 1}</button>
        </div>
      </div>
        </Fragment>
      ))}
    </section>
      </Fragment>
    ))}
  </>) : (<>
    <h3>你的消息</h3>
    {(!log.length) ? (<p className="empty">还没有掉落、任务或系统消息。</p>) : null}
    {((log) ?? []).map((line: any, index: number) => (
      <Fragment key={index}>
<div className="item">{line}</div>
      </Fragment>
    ))}
    <h3>传闻</h3>
    {(!news.length) ? (<p className="empty">世界还很安静。</p>) : null}
    {((news) ?? []).map((item: any) => (
      <Fragment key={item.t}>
<div className="item">{item.text}</div>
      </Fragment>
    ))}
  </>)}
    </>
  )
}
