import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../app/App'
import { gameClient, resetGameClient } from '../../core/GameClient'
import { resetStores } from '../../stores/reset'
import { sessionStore } from '../../stores/sessionStore'
import { profileStore } from '../../stores/profileStore'
import { worldStore } from '../../stores/worldStore'
import { FakeSocket } from '../../test/fakeSocket'
import { inventoryPanelRenderCount } from './InventoryPanel'

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })
}

const self = {
  id: 'p1',
  hp: 10,
  maxHp: 10,
  mp: 4,
  maxMp: 4,
  level: 3,
  exp: 0,
  expMax: 10,
  gold: 40,
  x: 4,
  y: 6,
}

function snapshot(x: number, y: number) {
  return {
    type: 'snapshot',
    mapId: 'town_starfall',
    self: { ...self, x, y },
    entities: [],
  }
}

describe('面板订阅', () => {
  beforeEach(() => {
    localStorage.clear()
    resetStores()
    resetGameClient()
    FakeSocket.reset()
    inventoryPanelRenderCount.current = 0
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
          constants: { bankCap: 80 },
        })
      }
      if (path === '/api/profile') {
        return json({
          id: 'p1',
          name: '青石',
          level: 3,
          gold: 40,
          hp: 10,
          maxHp: 10,
          mp: 4,
          maxMp: 4,
          exp: 0,
          expMax: 10,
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
      return json({})
    }))
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('打开道具面板后，角色坐标变化不会让背包面板重新渲染', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(await screen.findByRole('button', { name: '青石' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '道具' }))
    expect((await screen.findAllByText('面包')).length).toBeGreaterThan(0)
    await act(async () => {
      gameClient.onMessage(JSON.stringify(snapshot(4, 6)))
    })
    const afterOpen = inventoryPanelRenderCount.current
    expect(afterOpen).toBeGreaterThan(0)
    await act(async () => {
      gameClient.onMessage(JSON.stringify(snapshot(18, 22)))
    })
    expect(worldStore.getState().snap?.self?.x).toBe(18)
    expect(screen.getAllByText('面包').length).toBeGreaterThan(0)
    expect(inventoryPanelRenderCount.current).toBe(afterOpen)
    await act(async () => {
      const profile = profileStore.getState().profile
      profileStore.setState({
        profile: {
          ...(profile ?? {}),
          bag: [{ id: 'i2', name: '药水', kind: 'consumable', templateId: 'potion', count: 1 }],
        },
      })
    })
    expect(await screen.findByText('药水')).toBeTruthy()
    expect(inventoryPanelRenderCount.current).toBeGreaterThan(afterOpen)
  })
})
