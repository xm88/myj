import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { profileStore } from '../stores/profileStore'
import { resetStores } from '../stores/reset'
import { sessionStore } from '../stores/sessionStore'
import { uiStore } from '../stores/uiStore'
import { worldStore } from '../stores/worldStore'
import { GameClient } from './GameClient'
import { FakeSocket } from '../test/fakeSocket'

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })
}

describe('GameClient 会话', () => {
  let client: GameClient
  let timers: { id: number; fn: () => void; ms: number }[]
  let nextTimer: number

  beforeEach(() => {
    localStorage.clear()
    resetStores()
    FakeSocket.reset()
    timers = []
    nextTimer = 1
    vi.stubGlobal('WebSocket', FakeSocket)
    client = new GameClient({
      createSocket: (url) => new FakeSocket(url) as unknown as WebSocket,
      schedule: (fn, ms) => {
        const id = nextTimer++
        timers.push({ id, fn, ms })
        return id
      },
      cancel: (id) => {
        timers = timers.filter((item) => item.id !== id)
      },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  function flush(ms: number) {
    const due = timers.filter((item) => item.ms === ms)
    timers = timers.filter((item) => item.ms !== ms)
    for (const item of due) item.fn()
  }

  it('保存 float_token，退出时清掉', () => {
    client.saveToken('tok-1')
    expect(localStorage.getItem('float_token')).toBe('tok-1')
    expect(sessionStore.getState().token).toBe('tok-1')
    client.logout()
    expect(localStorage.getItem('float_token')).toBeNull()
    expect(sessionStore.getState().token).toBe('')
  })

  it('断线后从 800ms 倍增到 8s 重连', () => {
    client.saveToken('tok')
    client.connect()
    FakeSocket.last()?.open()
    FakeSocket.last()?.close(1006)
    expect(sessionStore.getState().retryDelay).toBe(1600)
    expect(timers.some((item) => item.ms === 800)).toBe(true)
    flush(800)
    FakeSocket.last()?.close(1006)
    expect(sessionStore.getState().retryDelay).toBe(3200)
    expect(timers.some((item) => item.ms === 1600)).toBe(true)
    sessionStore.setState({ retryDelay: 8000 })
    flush(1600)
    FakeSocket.last()?.close(1006)
    expect(sessionStore.getState().retryDelay).toBe(8000)
    expect(timers.some((item) => item.ms === 8000)).toBe(true)
  })

  it('收到 replaced 或 4001 后停止抢连接', () => {
    client.saveToken('tok')
    client.connect()
    const socket = FakeSocket.last()!
    socket.open()
    socket.message({ type: 'replaced' })
    expect(sessionStore.getState().displaced).toBe(true)
    expect(uiStore.getState().toasts.some((item) => item.text === '这个角色已经在另一个窗口里打开')).toBe(true)
    const count = FakeSocket.instances.length
    flush(800)
    expect(FakeSocket.instances.length).toBe(count)

    resetStores()
    FakeSocket.reset()
    client.saveToken('tok')
    client.connect()
    FakeSocket.last()?.open()
    FakeSocket.last()?.close(4001)
    expect(sessionStore.getState().displaced).toBe(true)
    expect(timers.filter((item) => item.ms === 800)).toHaveLength(0)
  })

  it('4003 提示登录已过期并退出', () => {
    client.saveToken('tok')
    client.connect()
    FakeSocket.last()?.open()
    FakeSocket.last()?.close(4003)
    expect(sessionStore.getState().token).toBe('')
    expect(localStorage.getItem('float_token')).toBeNull()
    expect(uiStore.getState().toasts.some((item) => item.text === '登录已过期')).toBe(true)
  })

  it('意外断线后会重新建立连接', () => {
    client.saveToken('tok')
    client.connect()
    FakeSocket.last()?.open()
    FakeSocket.last()?.close(1006)
    expect(FakeSocket.instances).toHaveLength(1)
    flush(800)
    expect(FakeSocket.instances).toHaveLength(2)
    FakeSocket.last()?.open()
    expect(sessionStore.getState().connected).toBe(true)
  })

  it('重连后旧连接的消息不能改新会话', () => {
    client.saveToken('tok')
    profileStore.setState({ profile: { id: 'p1', name: '旅人', gold: 4, bag: [{ id: 'keep' }] } })
    client.connect()
    const first = FakeSocket.last()!
    first.open()
    first.close(1006)
    flush(800)
    const second = FakeSocket.last()!
    second.open()
    first.message({
      type: 'snapshot',
      mapId: 'town_starfall',
      self: { hp: 1, maxHp: 1, mp: 1, maxMp: 1, level: 1, exp: 0, expMax: 1, gold: 999, x: 0, y: 0 },
    })
    expect(worldStore.getState().snap).toBeNull()
    expect(profileStore.getState().profile?.gold).toBe(4)
    second.message({
      type: 'snapshot',
      mapId: 'town_starfall',
      self: { hp: 10, maxHp: 10, mp: 4, maxMp: 4, level: 2, exp: 3, expMax: 9, gold: 8, x: 1, y: 2 },
    })
    expect(profileStore.getState().profile?.gold).toBe(8)
  })

  it('退出后过期的档案请求不能把角色写回来', async () => {
    let resolveProfile: (value: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn((path: string) => {
      if (path === '/api/profile') {
        return new Promise<Response>((resolve) => {
          resolveProfile = resolve
        })
      }
      return Promise.resolve(json({}))
    }))
    client.saveToken('tok')
    const pending = client.refresh()
    client.logout()
    resolveProfile(json({ id: 'old', name: '旧档', gold: 3, bag: [] }))
    await pending
    expect(sessionStore.getState().token).toBe('')
    expect(profileStore.getState().profile).toBeNull()
  })

  it('过期的操作结果不能覆盖更新的档案', async () => {
    let resolveAct: (value: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn((path: string) => {
      if (path === '/api/mail/claim') {
        return new Promise<Response>((resolve) => {
          resolveAct = resolve
        })
      }
      if (path === '/api/profile') {
        return Promise.resolve(json({ id: 'p', name: '旅人', gold: 9, bag: [{ id: 'fresh' }] }))
      }
      return Promise.resolve(json({}))
    }))
    client.saveToken('tok')
    profileStore.setState({ profile: { id: 'p', name: '旅人', gold: 4, bag: [{ id: 'old' }] } })
    const pending = client.act('/api/mail/claim', { id: 'mail-1' })
    await client.refresh()
    expect(profileStore.getState().profile?.gold).toBe(9)
    resolveAct(json({ profile: { id: 'p', name: '旅人', gold: 1, bag: [{ id: 'stale' }] } }))
    await pending
    expect(profileStore.getState().profile?.gold).toBe(9)
    expect(profileStore.getState().profile?.bag).toEqual([{ id: 'fresh' }])
  })

  it('退出后过期的领取结果不能恢复档案', async () => {
    let resolveAct: (value: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn((path: string) => {
      if (path === '/api/dispatches/claim') {
        return new Promise<Response>((resolve) => {
          resolveAct = resolve
        })
      }
      return Promise.resolve(json({}))
    }))
    client.saveToken('tok')
    profileStore.setState({ profile: { id: 'p', name: '旅人', gold: 4, bag: [] } })
    const pending = client.act('/api/dispatches/claim', { id: 'job-1' })
    client.logout()
    resolveAct(json({ profile: { id: 'p', name: '旅人', gold: 4, bag: [{ id: 'loot' }] } }))
    await pending
    expect(profileStore.getState().profile).toBeNull()
    expect(uiStore.getState().trade).toBeNull()
  })

  it('旧连接的消息不能覆盖新会话', () => {
    client.saveToken('old')
    client.connect()
    const first = FakeSocket.last()!
    first.open()
    client.logout()
    client.saveToken('new')
    profileStore.setState({ profile: { id: 'p2', name: '新旅人', gold: 1, bag: [{ id: 'keep' }] } })
    client.connect()
    const second = FakeSocket.last()!
    second.open()
    first.message({
      type: 'snapshot',
      mapId: 'town_starfall',
      self: { hp: 1, maxHp: 1, mp: 1, maxMp: 1, level: 1, exp: 0, expMax: 1, gold: 999, x: 0, y: 0 },
    })
    expect(worldStore.getState().snap).toBeNull()
    expect(profileStore.getState().profile?.gold).toBe(1)
    second.message({
      type: 'snapshot',
      mapId: 'town_starfall',
      self: { hp: 10, maxHp: 10, mp: 4, maxMp: 4, level: 2, exp: 3, expMax: 9, gold: 7, x: 1, y: 2 },
    })
    expect(profileStore.getState().profile?.gold).toBe(7)
    expect(profileStore.getState().profile?.bag).toEqual([{ id: 'keep' }])
  })

  it('profileEpoch 丢掉过期的档案请求', async () => {
    let resolveFirst: (value: Response) => void = () => undefined
    let resolveSecond: (value: Response) => void = () => undefined
    const fetchMock = vi.fn((path: string) => {
      if (path === '/api/profile') {
        return new Promise<Response>((resolve) => {
          if (!resolveFirstCalled) {
            resolveFirstCalled = true
            resolveFirst = resolve
          } else resolveSecond = resolve
        })
      }
      return Promise.resolve(json({}))
    })
    let resolveFirstCalled = false
    vi.stubGlobal('fetch', fetchMock)
    client.saveToken('tok')
    const first = client.refresh()
    const second = client.refresh()
    resolveSecond(json({ id: 'new', name: '新档', gold: 2, bag: [] }))
    await second
    resolveFirst(json({ id: 'old', name: '旧档', gold: 1, bag: [] }))
    await first
    expect(profileStore.getState().profile?.name).toBe('新档')
  })

  it('dirty 会重新拉档案，快照不覆盖背包', async () => {
    const fetchMock = vi.fn(async (path: string) => {
      if (path === '/api/profile') return json({ id: 'p', name: '旅人', gold: 4, bag: [{ id: 'potion' }] })
      return json({})
    })
    vi.stubGlobal('fetch', fetchMock)
    client.saveToken('tok')
    profileStore.setState({ profile: { id: 'p', name: '旅人', gold: 3, bag: [{ id: 'old' }] } })
    client.onMessage(JSON.stringify({
      type: 'snapshot',
      mapId: 'town_starfall',
      self: { hp: 8, maxHp: 8, mp: 2, maxMp: 2, level: 1, exp: 0, expMax: 10, gold: 5, x: 0, y: 0 },
      bag: [{ id: 'from-snap' }],
    }))
    expect(profileStore.getState().profile?.gold).toBe(5)
    expect(profileStore.getState().profile?.bag).toEqual([{ id: 'old' }])
    const kept = profileStore.getState().profile
    const log = uiStore.getState().log
    client.onMessage(JSON.stringify({
      type: 'snapshot',
      mapId: 'town_starfall',
      self: { hp: 8, maxHp: 8, mp: 2, maxMp: 2, level: 1, exp: 0, expMax: 10, gold: 5, x: 9, y: 11 },
    }))
    expect(profileStore.getState().profile).toBe(kept)
    expect(uiStore.getState().log).toBe(log)
    client.onMessage(JSON.stringify({ type: 'dirty' }))
    await vi.waitFor(() => {
      expect(profileStore.getState().profile?.bag).toEqual([{ id: 'potion' }])
    })
  })

  it('切换冒险和助手时通知服务器', () => {
    client.saveToken('tok')
    client.connect()
    const socket = FakeSocket.last()!
    socket.open()
    expect(socket.sent).toContain(JSON.stringify({ type: 'mode', mode: 'play' }))
    void client.setMode('assistant')
    expect(sessionStore.getState().mode).toBe('assistant')
    expect(socket.sent).toContain(JSON.stringify({ type: 'mode', mode: 'assistant' }))
    void client.setMode('play')
    expect(sessionStore.getState().mode).toBe('play')
  })

  it('开战写入战斗记录，逃跑和战败回到地图', () => {
    client.saveToken('tok')
    client.connect()
    FakeSocket.last()?.open()
    profileStore.setState({ profile: { id: 'p1', name: '旅人', mapId: 'forest_cuiye', bag: [] } })
    worldStore.setState({
      snap: {
        mapId: 'forest_cuiye',
        self: { id: 'p1', hp: 10, maxHp: 10, mp: 4, maxMp: 4, level: 1, exp: 0, expMax: 10, gold: 0, x: 10, y: 10 },
        entities: [{ id: 'm1', kind: 'monster', alive: true, x: 12, y: 12, name: '森林猫', hp: 8, maxHp: 8 }],
      },
    })
    client.fight('m1')
    expect(worldStore.getState().view).toBe('battle')
    expect(worldStore.getState().battleLog[0]).toBe('进入战斗。靠近后按速度排回合，轮到你再选攻击、技能、物品、防御或逃跑。')
    expect(FakeSocket.last()?.sent).toContain(JSON.stringify({ type: 'target', id: 'm1' }))
    client.onMessage(JSON.stringify({
      type: 'snapshot',
      mapId: 'forest_cuiye',
      self: { id: 'p1', hp: 10, maxHp: 10, mp: 4, maxMp: 4, level: 1, exp: 0, expMax: 10, gold: 0, x: 10, y: 10, targetId: 'm1' },
      bout: { phase: 'choose', yours: true, round: 1, await: 'p1' },
    }))
    expect(worldStore.getState().view).toBe('battle')
    client.onMessage(JSON.stringify({
      type: 'snapshot',
      mapId: 'forest_cuiye',
      self: { id: 'p1', hp: 10, maxHp: 10, mp: 4, maxMp: 4, level: 1, exp: 0, expMax: 10, gold: 0, x: 10, y: 10 },
      bout: { phase: 'fled', round: 1 },
    }))
    expect(worldStore.getState().view).toBe('scene')
  })

  it('伤害事件写下战斗记录和飘字，结算消息保持原文', () => {
    profileStore.setState({ profile: { id: 'p1', name: '旅人', bag: [] } })
    worldStore.setState({ view: 'battle' })
    client.onMessage(JSON.stringify({
      type: 'snapshot',
      mapId: 'forest_cuiye',
      self: { id: 'p1', hp: 8, maxHp: 10, mp: 4, maxMp: 4, level: 1, exp: 0, expMax: 10, gold: 0, x: 10, y: 10 },
      events: [
        { kind: 'dmg', amount: 6, entityId: 'm1', x: 12, y: 12 },
        { kind: 'dmg', amount: 3, crit: true, entityId: 'p1', x: 10, y: 10 },
        { kind: 'heal', amount: 4, entityId: 'p1' },
        { kind: 'miss', text: '闪避', entityId: 'm1' },
        { kind: 'text', text: '森林猫倒下了', entityId: 'm1' },
      ],
    }))
    expect(worldStore.getState().battleLog).toEqual([
      '森林猫倒下了',
      '闪避',
      '回复 4',
      '受到 暴击 3',
      '造成 6',
    ])
    expect(worldStore.getState().floats.map((item) => item.text)).toEqual(['6', '暴3', '+4', '闪', '森林猫倒下了'])
  })

  it('连招在同一回合只自动攻击一次，召唤兽回合另记', () => {
    client.saveToken('tok')
    client.connect()
    const socket = FakeSocket.last()!
    socket.open()
    uiStore.setState({ autoFight: true })
    worldStore.setState({ view: 'battle' })
    const yours = {
      type: 'snapshot',
      mapId: 'forest_cuiye',
      self: { id: 'p1', hp: 10, maxHp: 10, mp: 4, maxMp: 4, level: 1, exp: 0, expMax: 10, gold: 0, x: 10, y: 10 },
      bout: { phase: 'choose', yours: true, round: 2, await: 'p1' },
    }
    client.onMessage(JSON.stringify(yours))
    client.onMessage(JSON.stringify(yours))
    expect(socket.sent.filter((item) => item === JSON.stringify({ type: 'bout', action: 'attack' }))).toHaveLength(1)
    client.onMessage(JSON.stringify({
      ...yours,
      bout: { phase: 'choose', yoursBeast: true, round: 2, await: 'beast-1' },
    }))
    expect(socket.sent.filter((item) => item === JSON.stringify({ type: 'bout', action: 'attack' }))).toHaveLength(2)
    worldStore.setState({ view: 'scene' })
    client.onMessage(JSON.stringify({
      ...yours,
      bout: { phase: 'choose', yours: true, round: 3, await: 'p1' },
    }))
    expect(socket.sent.filter((item) => item === JSON.stringify({ type: 'bout', action: 'attack' }))).toHaveLength(2)
  })

  it('连续两场相同首回合各自自动攻击一次', () => {
    client.saveToken('tok')
    client.connect()
    const socket = FakeSocket.last()!
    socket.open()
    uiStore.setState({ autoFight: true })
    worldStore.setState({ view: 'battle' })
    const first = {
      type: 'snapshot',
      mapId: 'forest_cuiye',
      self: { id: 'p1', hp: 10, maxHp: 10, mp: 4, maxMp: 4, level: 1, exp: 0, expMax: 10, gold: 0, x: 10, y: 10 },
      bout: { id: 'bout-a', phase: 'choose', yours: true, round: 1, await: 'p1' },
    }
    client.onMessage(JSON.stringify(first))
    client.onMessage(JSON.stringify(first))
    expect(socket.sent.filter((item) => item === JSON.stringify({ type: 'bout', action: 'attack' }))).toHaveLength(1)
    client.onMessage(JSON.stringify({
      ...first,
      bout: { id: 'bout-a', phase: 'fled', round: 1 },
    }))
    expect(worldStore.getState().view).toBe('scene')
    worldStore.setState({ view: 'battle' })
    const second = {
      ...first,
      bout: { id: 'bout-b', phase: 'choose', yours: true, round: 1, await: 'p1' },
    }
    client.onMessage(JSON.stringify(second))
    client.onMessage(JSON.stringify(second))
    expect(socket.sent.filter((item) => item === JSON.stringify({ type: 'bout', action: 'attack' }))).toHaveLength(2)
  })

  it('档案 404 进入创建角色，不连世界', async () => {
    vi.stubGlobal('fetch', vi.fn(async (path: string) => {
      if (path === '/api/profile') return json({ error: '还没有角色' }, 404)
      return json({})
    }))
    client.saveToken('tok')
    await client.refresh()
    expect(sessionStore.getState().needCharacter).toBe(true)
    expect(FakeSocket.instances).toHaveLength(0)
  })
})
