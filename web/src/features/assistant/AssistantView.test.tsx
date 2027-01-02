import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetGameClient } from '../../core/GameClient'
import { profileStore } from '../../stores/profileStore'
import { resetStores } from '../../stores/reset'
import { sessionStore } from '../../stores/sessionStore'
import { FakeSocket } from '../../test/fakeSocket'
import { AssistantView } from './AssistantView'

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })
}

const fox = { id: 'pet-fox', name: '火狐', templateId: 'fire_fox', work: '探索', busy: false }
const cat = { id: 'pet-cat', name: '森林猫', templateId: 'forest_cat', work: '采药', busy: false }

function seedAssistant(profile: Record<string, unknown> = {}) {
  sessionStore.setState({ token: 'tok', mode: 'assistant', booting: false })
  profileStore.setState({
    config: {
      pets: [
        { id: 'fire_fox', name: '火狐', work: '探索', dispatch: { explore: 0.22 } },
        { id: 'forest_cat', name: '森林猫', work: '采药' },
      ],
      durations: [{ id: 'scout', ms: 60000 }],
    },
    profile: {
      id: 'p1',
      name: '青石',
      level: 2,
      gold: 8,
      pets: [fox, cat],
      dispatches: [],
      weather: { name: '晴', desc: '路上好走。' },
      periodName: '白天',
      ...profile,
    },
  })
}

describe('助手远征侦察', () => {
  beforeEach(() => {
    localStorage.clear()
    resetStores()
    resetGameClient()
    FakeSocket.reset()
    vi.stubGlobal('WebSocket', FakeSocket)
    vi.spyOn(Date, 'now').mockReturnValue(30_000)
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('普通派遣进度按开始和结束时间计算，不再固定 55%', async () => {
    seedAssistant({
      dispatches: [{ id: 'job-1', petName: '森林猫', nodeName: '翠叶药圃', durationId: 'scout', startedAt: 0, endsAt: 60_000, ready: false }],
    })
    vi.stubGlobal('fetch', vi.fn(async (path: string) => {
      if (path === '/api/news') return json({ news: [] })
      if (path === '/api/expeditions') return json({ available: [], active: [], history: [] })
      return json({})
    }))
    render(<AssistantView />)
    const bar = await screen.findByText('森林猫 · 翠叶药圃')
    const width = bar.parentElement?.querySelector('.progress i') as HTMLElement
    expect(width.style.width).toBe('50%')
    expect(width.style.width).not.toBe('55%')
  })

  it('准备中的云海失航可以选探索灵兽并派出侦察', async () => {
    const user = userEvent.setup()
    seedAssistant()
    let dispatched = false
    const fetchMock = vi.fn(async (path: string, init?: RequestInit) => {
      if (path === '/api/news') return json({ news: [] })
      if (path === '/api/expeditions') {
        return json({
          active: dispatched
            ? [{
                id: 'exp-1',
                templateId: 'exp_lost_voyage',
                name: '云海失航',
                status: 'scouting',
                statusName: '侦察中',
                revision: 2,
                dispatch: { id: 'scout-1', petId: 'pet-fox', status: 'running', startedAt: 30_000, endsAt: 90_000, ready: false },
              }]
            : [{ id: 'exp-1', templateId: 'exp_lost_voyage', name: '云海失航', status: 'preparing', statusName: '准备中', revision: 1 }],
        })
      }
      if (path === '/api/profile') {
        return json({
          id: 'p1',
          name: '青石',
          level: 2,
          gold: 8,
          pets: dispatched ? [{ ...fox, busy: true }, cat] : [fox, cat],
          dispatches: [],
        })
      }
      if (path === '/api/expeditions/dispatch') {
        const body = JSON.parse(String(init?.body ?? '{}')) as { id: string; petId: string; revision: number }
        expect(body).toEqual({ id: 'exp-1', petId: 'pet-fox', revision: 1 })
        dispatched = true
        return json({ id: 'exp-1', status: 'scouting', revision: 2 })
      }
      return json({})
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<AssistantView />)
    expect(await screen.findByText('云海失航')).toBeTruthy()
    expect(screen.queryByRole('button', { name: '森林猫' })).toBeNull()
    await user.click(screen.getByRole('button', { name: '火狐' }))
    await user.click(screen.getByRole('button', { name: '派出侦察' }))
    expect(await screen.findByText('火狐 · 侦察')).toBeTruthy()
    expect(screen.getByRole('button', { name: '收取线索' })).toHaveProperty('disabled', true)
  })

  it('侦察进度用服务器起止时间，到点后走远征收取线索', async () => {
    const user = userEvent.setup()
    seedAssistant({ pets: [{ ...fox, busy: true }, cat] })
    let collected = false
    const fetchMock = vi.fn(async (path: string, init?: RequestInit) => {
      if (path === '/api/news') return json({ news: [] })
      if (path === '/api/expeditions') {
        return json({
          active: collected
            ? [{ id: 'exp-1', templateId: 'exp_lost_voyage', name: '云海失航', status: 'clue', statusName: '线索已获得', revision: 3 }]
            : [{
                id: 'exp-1',
                templateId: 'exp_lost_voyage',
                name: '云海失航',
                status: 'scouting',
                statusName: '侦察中',
                revision: 2,
                scoutReady: true,
                dispatch: { id: 'scout-1', petId: 'pet-fox', status: 'running', startedAt: 0, endsAt: 60_000, ready: true },
              }],
        })
      }
      if (path === '/api/profile') {
        return json({ id: 'p1', name: '青石', pets: [fox, cat], dispatches: [] })
      }
      if (path === '/api/expeditions/dispatch') {
        const body = JSON.parse(String(init?.body ?? '{}')) as { collect?: boolean; revision: number }
        expect(body.collect).toBe(true)
        expect(body.revision).toBe(2)
        collected = true
        return json({ id: 'exp-1', status: 'clue', revision: 3 })
      }
      if (path === '/api/dispatches/claim') throw new Error('侦察线索不能走普通派遣领取')
      return json({})
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<AssistantView />)
    const title = await screen.findByText('火狐 · 侦察')
    const width = title.parentElement?.querySelector('.progress i') as HTMLElement
    expect(width.style.width).toBe('100%')
    await user.click(screen.getByRole('button', { name: '收取线索' }))
    expect(await screen.findByText('线索已经拿到。请到电脑上继续探索。')).toBeTruthy()
    expect(fetchMock.mock.calls.some((call) => call[0] === '/api/dispatches/claim')).toBe(false)
  })

  it('刷新或重连后重新读取服务器上的远征状态', async () => {
    seedAssistant()
    const fetchMock = vi.fn(async (path: string) => {
      if (path === '/api/news') return json({ news: [] })
      if (path === '/api/expeditions') {
        return json({
          active: [{
            id: 'exp-1',
            templateId: 'exp_lost_voyage',
            name: '云海失航',
            status: 'scouting',
            statusName: '侦察中',
            revision: 2,
            dispatch: { id: 'scout-1', petId: 'pet-fox', startedAt: 0, endsAt: 60_000, ready: false },
          }],
        })
      }
      return json({})
    })
    vi.stubGlobal('fetch', fetchMock)
    const view = render(<AssistantView />)
    expect(await screen.findByText('火狐 · 侦察')).toBeTruthy()
    const first = fetchMock.mock.calls.filter((call) => call[0] === '/api/expeditions').length
    sessionStore.setState({ connected: true })
    await waitFor(() => {
      expect(fetchMock.mock.calls.filter((call) => call[0] === '/api/expeditions').length).toBeGreaterThan(first)
    })
    view.unmount()
    render(<AssistantView />)
    expect(await screen.findByText('火狐 · 侦察')).toBeTruthy()
  })
})
