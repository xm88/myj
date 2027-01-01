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

export function SocialPanel() {

  const { profile, friends, mail } = usePanel({ friends: true, mail: true })
  const socialTab = useStore(pickStore, (s) => s.socialTab)
  const setSocialTab = (socialTab: any) => pickStore.setState({ socialTab })
  const [friendName, setFriendName] = useState('')
  const [visitName, setVisitName] = useState(handoffStore.getState().visitName)
  const [visitPick, setVisitPick] = useState('gate')
  const [noteName, setNoteName] = useState('')
  const [noteBody, setNoteBody] = useState('')
  const visitLines = (profile?.visit?.lines ?? []) as { id: string; text: string }[]
  const sprigCount = Number(profile?.sprig || 0)
  const setTeaName = (teaName: string) => handoffStore.setState({ teaName })
  const setTeaMode = (teaMode: 'alone' | 'with') => handoffStore.setState({ teaMode })
  const setBoardName = (boardName: string) => handoffStore.setState({ boardName })
  const setBoardMode = (boardMode: 'alone' | 'with') => handoffStore.setState({ boardMode })
  const setLaneTab = (laneTab: any) => handoffStore.setState({ laneTab })
  const setYardTab = (yardTab: any) => handoffStore.setState({ yardTab })
  async function sendNote() {
    const name = noteName.trim()
    const body = noteBody.trim()
    if (!name || !body) return
    await act('/api/mail/send', { name, body })
    setNoteBody('')
    await loadSide()
  }
  if (!profile) return null

  return (
    <>
  {(socialTab === 'friend') ? (<>
    <p className="lede">加上好友就能私聊、寄短信，也可以互相同行。同行只是称谓，不加属性。</p>
    <div className="row">
      <input placeholder="对方名字" onKeyDown={(ev) => { if (ev.key === 'Enter') { act('/api/friends/request', { name: friendName }).then(() => { void loadSide() }) } }} value={friendName} onChange={(ev) => setFriendName(ev.target.value)} />
      <button className="btn" onClick={() => { void (act('/api/friends/request', { name: friendName }).then(() => { void loadSide() })) }}>申请</button>
    </div>
    {(!friends.length) ? (<p className="empty">还没有好友。</p>) : null}
    {((friends) ?? []).map((friend: any) => (
      <Fragment key={friend.id}>
<div className="item">
      <span>

              {friend.name}
              · {friend.status === 'accepted' ? (friend.online ? '在线' : '离线') : (friend.incoming ? '想加你' : '等答应')}
              
        {(friend.bonded) ? (<small>同行</small>) : (friend.pledged) ? (<small>已邀同行</small>) : null}
      </span>
      <span className="row">
        {(friend.incoming) ? (<button className="btn" onClick={() => { void (act('/api/friends/accept', { id: friend.id }).then(() => { void loadSide() })) }}>同意</button>) : null}
        {(friend.incoming) ? (<button className="btn light" onClick={() => { void (act('/api/friends/remove', { id: friend.id }).then(() => { void loadSide() })) }}>回绝</button>) : null}
        {(friend.status === 'accepted') ? (<button className="btn" onClick={() => { void (openWhisper(friend.name)) }}>私聊</button>) : null}
        {(friend.status === 'accepted') ? (<button className="btn light" onClick={(ev) => { setVisitName(friend.name); setSocialTab('visit') }}>留露</button>) : null}
        {(friend.status === 'accepted') ? (<button className="btn light" onClick={(ev) => { setTeaName(friend.name); setTeaMode('with'); openPanel('tea') }}>同坐</button>) : null}
        {(friend.status === 'accepted') ? (<button className="btn light" onClick={(ev) => { setBoardName(friend.name); setBoardMode('with'); setLaneTab('board'); openPanel('lane') }}>对弈</button>) : null}
        {(friend.status === 'accepted') ? (<button className="btn light" onClick={(ev) => { setYardTab('slip'); openPanel('yard') }}>读笺</button>) : null}
        {(friend.status === 'accepted' && !friend.bonded && !friend.pledged) ? (<button className="btn light" onClick={() => { void (act('/api/friends/pledge', { name: friend.name }).then(() => { void loadSide() })) }}>邀同行</button>) : null}
        {(friend.pledgeIn && !friend.bonded) ? (<button className="btn" onClick={() => { void (act('/api/friends/pledge', { name: friend.name }).then(() => { void loadSide() })) }}>答应</button>) : null}
        {(friend.bonded) ? (<button className="btn light" onClick={() => { void (act('/api/friends/break').then(() => { void loadSide() })) }}>散了</button>) : null}
        {(friend.outgoing) ? (<button className="btn light" onClick={() => { void (act('/api/friends/remove', { id: friend.id }).then(() => { void loadSide() })) }}>撤回</button>) : null}
        {(friend.status === 'accepted') ? (<button className="btn light" onClick={() => { void (act('/api/friends/remove', { id: friend.id }).then(() => { void loadSide() })) }}>删除</button>) : null}
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (socialTab === 'visit') ? (<>
    <p className="lede">一天留一枝露芽给好友。话从下面三句里选，不能自己写。露芽从背包扣掉，进对方驿站。不加金币。</p>
    <p className="lede">背包里有 {sprigCount} 枝。{profile?.visit?.today ? '今天这一枝已经留过了。' : '今天还可以留一枝。'}</p>
    <div className="row">
      <input placeholder="好友名字" value={visitName} onChange={(ev) => setVisitName(ev.target.value)} />
    </div>
    {((visitLines) ?? []).map((line: any) => (
      <Fragment key={line.id}>
<div className={['item', (visitPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>{line.text}</span>
      <button className="btn light" onClick={(ev) => { setVisitPick(line.id) }}>选这句</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn lantern" disabled={Boolean(profile?.visit?.today || sprigCount < 1 || !visitName.trim())} onClick={() => { void (act('/api/visit', { name: visitName, id: visitPick })) }}>留下</button>
    </div>
  </>) : (<>
    <p className="lede">驿站代转短信。自己写的信没有附件。登门留下的露芽，在这里领。</p>
    <div className="row">
      <input placeholder="好友名字" value={noteName} onChange={(ev) => setNoteName(ev.target.value)} />
      <input maxLength={60} placeholder="写一句，不带东西" onKeyDown={(ev) => { if (ev.key === 'Enter') { void sendNote() } }} value={noteBody} onChange={(ev) => setNoteBody(ev.target.value)} />
      <button className="btn" onClick={() => { void sendNote() }}>寄出</button>
    </div>
    {(!mail.length) ? (<p className="empty">驿站还没有信。</p>) : null}
    {((mail) ?? []).map((letter: any) => (
      <Fragment key={letter.id}>
<div className={['mail', (!letter.read ? 'fresh' : '')].filter(Boolean).join(' ')}>
      <div>
        <b>
{letter.from || '驿站'}
 · {letter.title}
        </b>
        <div>{letter.body}</div>
      </div>
      <span className="row">
        {(!letter.claimed) ? (<button className="btn" onClick={() => { void (act('/api/mail/claim', { id: letter.id }).then(() => { void loadSide() })) }}>领取</button>) : (!letter.read) ? (<button className="btn light" onClick={() => { void (act('/api/mail/read', { id: letter.id }).then(() => { void loadSide() })) }}>读过</button>) : null}
      </span>
    </div>
      </Fragment>
    ))}
  </>)}
    </>
  )
}
