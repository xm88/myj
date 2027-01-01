import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { resetGameClient } from '../core/GameClient'
import { resetStores } from '../stores/reset'
import { sessionStore } from '../stores/sessionStore'
import { FakeSocket } from '../test/fakeSocket'

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })
}

const weapons = {
  weapons: [
    { id: 'sword_shield', name: '剑盾', blurb: '扛得住，适合和灵伴慢慢磨。' },
    { id: 'greatsword', name: '巨剑', blurb: '出手重。' },
    { id: 'staff', name: '法杖', blurb: '用法术。' },
    { id: 'bow', name: '弓', blurb: '远远地射。' },
  ],
  races: [
    { id: 'human', name: '人族', blurb: '五项一起长，没有短板。', growth: '体力 +1，魔力 +1，力量 +1，敏捷 +1，耐力 +1' },
    { id: 'demon', name: '魔族', blurb: '偏体力。', growth: '体力 +2' },
    { id: 'immortal', name: '仙族', blurb: '偏魔力。', growth: '魔力 +2' },
  ],
}

describe('登录、角色创建和助手', () => {
  beforeEach(() => {
    localStorage.clear()
    resetStores()
    resetGameClient()
    FakeSocket.reset()
    vi.stubGlobal('WebSocket', FakeSocket)
    sessionStore.setState({ booting: true, token: '' })
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('启动后显示登录、注册和游客进入', async () => {
    vi.stubGlobal('fetch', vi.fn(async (path: string) => {
      if (path === '/api/config') return json({ maps: [] })
      if (path === '/api/weapons') return json(weapons)
      return json({})
    }))
    render(<App />)
    expect(await screen.findByRole('heading', { name: '进入游戏' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '登录' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '注册' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '游客进入' })).toBeTruthy()
  })

  it('注册后没有角色时进入创建角色', async () => {
    const user = userEvent.setup()
    let created = false
    vi.stubGlobal('fetch', vi.fn(async (path: string, init?: RequestInit) => {
      if (path === '/api/config') return json({ maps: [] })
      if (path === '/api/weapons') return json(weapons)
      if (path === '/api/auth/register') return json({ token: 'reg-token' })
      if (path === '/api/profile') {
        if (!created) return json({ error: '还没有角色' }, 404)
        return json({ id: 'c1', name: '青石', level: 1, gold: 0, mapId: 'town_starfall', bag: [] })
      }
      if (path === '/api/characters') {
        created = true
        const body = JSON.parse(String(init?.body ?? '{}')) as { name: string }
        return json({ id: 'c1', name: body.name, level: 1, gold: 0, mapId: 'town_starfall' })
      }
      return json({})
    }))
    render(<App />)
    await screen.findByRole('heading', { name: '进入游戏' })
    await user.type(screen.getByLabelText('邮箱'), 'p2@example.com')
    await user.type(screen.getByLabelText('密码'), 'password')
    await user.click(screen.getByRole('button', { name: '注册' }))
    expect(await screen.findByRole('heading', { name: '你是哪一位旅人' })).toBeTruthy()
    expect(screen.getByText('人族')).toBeTruthy()
    expect(screen.getByText('剑盾')).toBeTruthy()
    await user.type(screen.getByPlaceholderText('两个字到十二个字'), '青石')
    await user.click(screen.getByRole('button', { name: '进入星落镇' }))
    await waitFor(() => {
      expect(localStorage.getItem('float_token')).toBe('reg-token')
    })
  })

  it('旧令牌能恢复登录，并能在冒险和助手之间切换', async () => {
    const user = userEvent.setup()
    localStorage.setItem('float_token', 'saved-token')
    sessionStore.setState({ token: 'saved-token', booting: true })
    vi.stubGlobal('fetch', vi.fn(async (path: string) => {
      if (path === '/api/config') return json({ maps: [] })
      if (path === '/api/weapons') return json(weapons)
      if (path === '/api/profile') {
        return json({
          id: 'old',
          name: '旧档旅人',
          level: 4,
          gold: 12,
          mapId: 'town_starfall',
          bag: [],
          pets: [],
          dispatches: [],
          weather: { name: '晴', desc: '路上好走。' },
          periodName: '白天',
        })
      }
      if (path === '/api/news') return json({ news: [] })
      return json({})
    }))
    render(<App />)
    expect(await screen.findByText('旧档旅人')).toBeTruthy()
    expect(screen.getByText('地图还在加载')).toBeTruthy()
    FakeSocket.last()?.open()
    await user.click(screen.getByRole('button', { name: '助手' }))
    expect(await screen.findByRole('heading', { name: '旅团助手' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '回到冒险' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '回到冒险' }))
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: '旅团助手' })).toBeNull()
    })
    expect(screen.getByText('旧档旅人')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '离开' }))
    expect(await screen.findByRole('heading', { name: '进入游戏' })).toBeTruthy()
    expect(localStorage.getItem('float_token')).toBeNull()
  })
})
