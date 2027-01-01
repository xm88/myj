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

export function GuildPanel() {

  const { profile, guilds } = usePanel({ guilds: true })
  const guildTab = useStore(pickStore, (s) => s.guildTab)
  const setGuildTab = (guildTab: 'hall' | 'roster' | 'list') => pickStore.setState({ guildTab })
  const [guildName, setGuildName] = useState('')
  const [noticeDraft, setNoticeDraft] = useState('')
  const [donate, setDonate] = useState(50)
  const guildPace = (() => {
    const guild = profile?.guild
    if (!guild) return { into: 0, width: '0%', full: false }
    const full = Number(guild.level) >= 10
    const into = full ? 500 : Number(guild.exp) % 500
    return { into, width: `${Math.min(100, (into / 500) * 100)}%`, full }
  })()
  async function saveNotice() {
    await act('/api/guilds/notice', { text: noticeDraft })
  }
  if (!profile) return null

  return (
    <>
  {(guildTab === 'hall') ? (<>
    {(profile.guild) ? (<div className="hall-board">
      <h3>
{profile.guild.name} · {profile.guild.level} 级
      </h3>
      <p className="notice">{profile.guild.notice}</p>
      <div className="hall-meter">
        <span>{guildPace.full ? '已经满级' : '距下一级'}</span>
        <i><b style={{ width: guildPace.width }}></b></i>
        <small>{guildPace.full ? '10 / 10' : guildPace.into + ' / 500'}</small>
      </div>
      <p className="lede">捐献仍是 50 金币起，500 经验一级。点卯一天一次，只加 20 公会经验。</p>
      {(profile.guild.role === 'leader') ? (<div className="row">
        <input maxLength={40} placeholder="改一句公告" value={noticeDraft} onChange={(ev) => setNoticeDraft(ev.target.value)} />
        <button className="btn" onClick={saveNotice}>张贴</button>
      </div>) : null}
      <div className="row">
        <input style={{ width: 100 }} type="number" min="50" value={donate} onChange={(ev) => setDonate(Number(ev.target.value))} />
        <button className="btn" onClick={() => { void (act('/api/guilds/donate', { gold: donate })) }}>捐献</button>
        <button className="btn lantern" disabled={Boolean(profile.guild.rolled)} onClick={() => { void (act('/api/guilds/roll')) }}>{profile.guild.rolled ? '今日已点卯' : '点卯'}</button>
        <button className="btn light" onClick={() => { void (act('/api/guilds/leave')) }}>离开</button>
      </div>
    </div>) : (<div className="hall-board">
      <h3>还没有堂口</h3>
      <p className="lede">创建要 200 金币。有成员时会长不能直接走。没有公会岛，也不加战斗。</p>
      <div className="row">
        <input maxLength={8} placeholder="公会名" value={guildName} onChange={(ev) => setGuildName(ev.target.value)} />
        <button className="btn lantern" onClick={() => { void (act('/api/guilds', { name: guildName }).then(() => { setGuildTab('hall') })) }}>创建</button>
      </div>
    </div>)}
  </>) : (guildTab === 'roster') ? (<>
    {(!profile.guild) ? (<p className="empty">先创建或加入，名册才会出现。</p>) : null}
    {((profile.guild?.members ?? []) ?? []).map((member: any) => (
      <Fragment key={member.id}>
<div className="item">
      <span>
{member.name}
 · {member.level} 级
        <small> · {member.role === 'leader' ? '会长' : '成员'} · 捐献 {member.contrib || 0}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (<>
    {(profile.guild) ? (<p className="lede">你已经在「{profile.guild.name}」。要换，先离开。</p>) : null}
    {(!guilds.length) ? (<p className="empty">还没有别人的公会。</p>) : null}
    {((guilds) ?? []).map((guild: any) => (
      <Fragment key={guild.id}>
<div className="item">
      <span>
{guild.name}
 · {guild.level} 级 · {guild.members} 人 · 会长 {guild.leaderName}
      </span>
      {(!profile.guild) ? (<button className="btn" onClick={() => { void (act('/api/guilds/join', { guildId: guild.id }).then(() => { void loadSide() })) }}>加入</button>) : null}
    </div>
      </Fragment>
    ))}
  </>)}
    </>
  )
}
