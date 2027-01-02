import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../app/App'
import { resetGameClient } from '../../core/GameClient'
import { profileStore } from '../../stores/profileStore'
import { resetStores } from '../../stores/reset'
import { sessionStore } from '../../stores/sessionStore'
import { uiStore } from '../../stores/uiStore'
import { FakeSocket } from '../../test/fakeSocket'

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })
}

describe('功能面板', () => {
  beforeEach(() => {
    localStorage.clear()
    resetStores()
    resetGameClient()
    FakeSocket.reset()
    vi.stubGlobal('WebSocket', FakeSocket)
    localStorage.setItem('float_token', 'panel-token')
    sessionStore.setState({ token: 'panel-token', booting: true })
    vi.stubGlobal('fetch', vi.fn(async (path: string) => {
      if (path === '/api/config') {
        return json({
          maps: [{ id: 'town_starfall', name: '星落镇', kind: 'town', nodes: [], portals: [] }],
          npcs: [],
          items: [],
          skills: [],
          recipes: [],
        })
      }
      if (path === '/api/profile') {
        return json({
          id: 'p1',
          name: '青石',
          level: 3,
          gold: 40,
          mapId: 'town_starfall',
          bag: [{ id: 'i1', name: '面包', kind: 'consumable', templateId: 'bread', count: 2, location: 'bag' }],
          bank: [],
          pets: [],
          quests: [],
          equipment: {},
          weather: { name: '晴' },
          periodName: '白天',
        })
      }
      if (path === '/api/news') return json({ news: [] })
      if (String(path).startsWith('/api/chat')) return json({ messages: [] })
      if (path === '/api/expeditions') {
        return json({
          available: [{ templateId: 'exp_lost_voyage', name: '云海失航', desc: '低等级旅人也可以接。', minLevel: 1, mapId: 'wild_greenleaf' }],
          active: [],
          history: [],
        })
      }
      return json({})
    }))
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('可以从功能栏打开道具面板，并保留原来的中文标题', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(await screen.findByRole('button', { name: '青石' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '道具' }))
    expect(await screen.findByRole('heading', { name: '道具' })).toBeTruthy()
    expect(screen.getByText('双击就能穿上或喝掉。仓库分三间，格子还是原来的')).toBeTruthy()
    expect(screen.getByRole('button', { name: '背包 1' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '关闭' }))
    expect(uiStore.getState().panel).toBe('')
  })

  it('打开伞铺时仍走原来的撑伞文案', async () => {
    render(<App />)
    expect(await screen.findByRole('button', { name: '青石' })).toBeTruthy()
    profileStore.setState({
      profile: {
        ...(profileStore.getState().profile ?? {}),
        parasol: { hoist: { today: false, count: 0, cap: 6, rows: [] } },
      },
    })
    uiStore.setState({ panel: 'parasol' })
    expect(await screen.findByRole('heading', { name: '伞铺' })).toBeTruthy()
    expect(await screen.findByText(/一天一次，人要站在星落镇北屋北边西头的伞架上/)).toBeTruthy()
    expect(screen.getAllByRole('button', { name: '撑伞' }).length).toBeGreaterThan(0)
  })

  it('可以从功能栏打开远征面板，并看到云海失航', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(await screen.findByRole('button', { name: '青石' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '远征' }))
    expect(await screen.findByRole('heading', { name: '远征' })).toBeTruthy()
    expect(await screen.findByText('云海失航')).toBeTruthy()
    expect(screen.getByRole('button', { name: '接下' })).toBeTruthy()
  })
})
