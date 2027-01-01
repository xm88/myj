/** 底栏聊天：当前、世界、队伍、公会、私聊，传闻和系统只看不发。 */

import { useEffect, useState } from 'react'
import { api } from '../../core/api'
import { gameClient } from '../../core/GameClient'
import { useProfile, useUi } from '../../stores/hooks'
import { uiStore } from '../../stores/uiStore'

const channelTabs = [
  ['map', '当前'],
  ['world', '世界'],
  ['party', '队伍'],
  ['guild', '公会'],
  ['friend', '私聊'],
  ['rumor', '传闻'],
  ['system', '系统'],
] as const

function lineIn(channel: string, view: string) {
  if (view === 'world') return channel === 'world'
  if (view === 'guild') return channel.startsWith('guild')
  if (view === 'party') return channel.startsWith('party')
  if (view === 'friend') return channel.startsWith('dm')
  return channel === 'map' || channel.startsWith('map')
}

function channelTag(channel: string) {
  if (channel === 'world') return '世界'
  if (channel?.startsWith('guild')) return '公会'
  if (channel === 'party' || channel?.startsWith('party')) return '队伍'
  if (channel?.startsWith('dm') || channel?.startsWith('friend')) return '私聊'
  return '区域'
}

async function loadChannel(channel: string) {
  try {
    const data = await api<{ messages: { player_name: string; text: string; created_at: number; channel?: string }[] }>(`/api/chat?channel=${encodeURIComponent(channel)}`)
    const tag = channel === 'world' ? 'world' : channel === 'guild' ? 'guild:' : channel === 'party' ? 'party:' : channel.startsWith('friend:') ? 'dm:' : 'map:'
    const chat = [...uiStore.getState().chat]
    for (const item of data.messages) {
      const exists = chat.some((line: any) => line.t === item.created_at && line.text === item.text && line.name === item.player_name)
      if (!exists) chat.push({ name: item.player_name, text: item.text, t: item.created_at, channel: item.channel || tag })
    }
    uiStore.setState({ chat: chat.slice(-80) })
  } catch {
    /* 没进世界时频道会失败，输入时再提示。 */
  }
}

export function ChatDock() {
  const chat = useUi((state) => state.chat)
  const log = useUi((state) => state.log)
  const callName = useUi((state) => state.callName)
  const whisperName = useUi((state) => state.whisperName)
  const whisperTick = useUi((state) => state.whisperTick)
  const chatChannel = useUi((state) => state.chatChannel)
  const news = useProfile((state) => state.news)
  const guild = useProfile((state) => state.profile?.guild)
  const [draft, setDraft] = useState('')
  const [channelView, setChannelView] = useState<(typeof channelTabs)[number][0]>('map')

  useEffect(() => {
    void loadChannel('map')
    void loadChannel('world')
  }, [])

  useEffect(() => {
    if (!whisperName) return
    setChannelView('friend')
    uiStore.setState({ chatChannel: `friend:${whisperName}` })
    void loadChannel(`friend:${whisperName}`)
  }, [whisperTick, whisperName])

  function pickChannel(id: (typeof channelTabs)[number][0]) {
    setChannelView(id)
    if (id === 'friend') {
      if (!whisperName) return
      uiStore.setState({ chatChannel: `friend:${whisperName}` })
      void loadChannel(`friend:${whisperName}`)
      return
    }
    if (id === 'map' || id === 'world' || id === 'party' || id === 'guild') {
      uiStore.setState({ chatChannel: id })
      void loadChannel(id)
    }
  }

  const talkRows = (() => {
    if (channelView === 'system') {
      return log.slice(0, 12).map((text: any, index: number) => ({ key: `s-${index}`, tag: '系统', name: '', text, kind: 'system' }))
    }
    if (channelView === 'rumor') {
      return [...(news ?? [])].slice(-12).reverse().map((item: any, index: number) => ({ key: `n-${item.t}-${index}`, tag: '传闻', name: '', text: item.text, kind: 'rumor' }))
    }
    return chat.filter((line: any) => lineIn(line.channel, channelView)).slice(-16).reverse().map((line: any, index: number) => ({
      key: `${line.t}-${index}`,
      tag: channelTag(line.channel),
      name: line.name,
      text: line.text,
      kind: channelView,
    }))
  })()
  const talkQuiet = channelView === 'system' || channelView === 'rumor' || (channelView === 'friend' && !whisperName)
  const talkHint = channelView === 'system' ? '系统记录只看不发'
    : channelView === 'rumor' ? '传闻只看不发'
    : channelView === 'friend' && !whisperName ? '先在好友里点私聊'
    : channelView === 'friend' ? `对 ${whisperName} 说`
    : channelView === 'guild' && !guild ? '先加入公会'
    : channelView === 'party' ? '队伍里说一句'
    : '说点什么'

  function sendChat() {
    if (talkQuiet) return
    const text = draft.trim()
    if (!text) return
    const channel = channelView === 'friend' ? `friend:${whisperName}` : chatChannel
    const body = channelView === 'friend' || !callName ? text : `对${callName}：${text}`
    gameClient.send({ type: 'chat', channel, text: body })
    setDraft('')
  }

  function call(name: string) {
    uiStore.setState({ callName: name })
    pickChannel('map')
  }

  return (
    <form className="talk" onSubmit={(ev) => { ev.preventDefault(); sendChat() }}>
      <div className="channels" role="tablist">
        {channelTabs.map(([id, label]) => (
          <button key={id} type="button" className={channelView === id ? 'on' : ''} onClick={() => pickChannel(id)}>{label}</button>
        ))}
      </div>
      <div className="logbox">
        {!talkRows.length ? <p className="hint">这一栏还没有话。</p> : null}
        {talkRows.map((line: any) => (
          <p key={line.key} className={'ch-' + line.kind}>
            {line.name ? <button type="button" className="who-name" onClick={() => call(line.name)}>[{line.tag}] {line.name}</button> : <>[{line.tag}] </>}
            {line.text}
          </p>
        ))}
      </div>
      <div className="logbox info">
        {!log.length ? <p className="hint">掉落、任务和系统消息在这里。</p> : null}
        {log.slice(0, 8).map((line: any, index: number) => <p key={index}>{line}</p>)}
      </div>
      <div className="composer">
        <button type="button" className="phrase" onClick={() => void gameClient.act('/api/emote', { id: 'wave' })}>招手</button>
        <button type="button" className="phrase" onClick={() => void gameClient.act('/api/emote', { id: 'bow' })}>作揖</button>
        <button type="button" className="phrase" onClick={() => void gameClient.act('/api/emote', { id: 'cheer' })}>喝彩</button>
        <button type="button" className="phrase" disabled={talkQuiet} onClick={() => setDraft('古代遗迹求组')}>求组</button>
        <button type="button" className="phrase" disabled={talkQuiet} onClick={() => setDraft('收材料，跳市见')}>收货</button>
        <button type="button" className="phrase" disabled={talkQuiet} onClick={() => setDraft('这张图怎么走？')}>问路</button>
        {callName ? <span className="call">对 {callName} <button type="button" onClick={() => uiStore.setState({ callName: '' })}>×</button></span> : null}
        <input value={draft} maxLength={80} disabled={talkQuiet} placeholder={talkHint} onChange={(ev) => setDraft(ev.target.value)} />
        <button className="btn" type="submit" disabled={talkQuiet}>发送</button>
      </div>
    </form>
  )
}
