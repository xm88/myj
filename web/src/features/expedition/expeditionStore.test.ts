import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { gameClient } from '../../core/GameClient'
import { resetStores } from '../../stores/reset'
import { uiStore } from '../../stores/uiStore'
import { expeditionStore, loadExpeditions, resetExpeditionStore, runExpeditionAction } from './expeditionStore'

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

function voyageList(name: string, id = 'exp-1') {
  return {
    available: [],
    active: [{
      id,
      templateId: 'exp_lost_voyage',
      name,
      desc: '',
      status: 'preparing',
      statusName: '准备中',
      stage: 'preparing',
      choiceId: '',
      revision: 1,
    }],
    history: [],
  }
}

describe('远征共享状态', () => {
  beforeEach(() => {
    resetStores()
    resetExpeditionStore()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('刷新失败时保留上次成功列表', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(voyageList('云海失航'))))
    await loadExpeditions(true)
    expect(expeditionStore.getState().list.active[0]?.name).toBe('云海失航')

    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('network down')
    }))
    await loadExpeditions(true)
    expect(expeditionStore.getState().list.active[0]?.name).toBe('云海失航')
    expect(expeditionStore.getState().error).toBeTruthy()
    expect(expeditionStore.getState().stale).toBe(true)
  })

  it('会记下服务器返回的分支名', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({
      available: [],
      active: [{
        id: 'exp-2',
        templateId: 'exp_moonlake_mystery',
        name: '月光湖秘闻',
        status: 'clue',
        choiceId: '',
        choices: [{ id: 'shore', name: '调查湖岸' }],
        revision: 3,
      }],
      history: [],
    })))
    await loadExpeditions(true)
    expect(expeditionStore.getState().choiceNames['exp-2:shore']).toBe('调查湖岸')
  })

  it('同一会话里的动作会刷新列表并清掉忙碌状态', async () => {
    const refresh = vi.spyOn(gameClient, 'refresh').mockResolvedValue(undefined)
    let current = voyageList('云海失航')
    vi.stubGlobal('fetch', vi.fn(async (path: string, init?: RequestInit) => {
      if ((init?.method ?? 'GET') === 'POST') {
        current = voyageList('云海失航已接取')
        return json({ ok: true })
      }
      if (path === '/api/expeditions') return json(current)
      return json({})
    }))

    await loadExpeditions(true)
    const pending = runExpeditionAction('/api/expeditions/accept', { templateId: 'exp_lost_voyage' }, 'accept:exp_lost_voyage')
    expect(expeditionStore.getState().busyKey).toBe('accept:exp_lost_voyage')
    await expect(pending).resolves.toBe(true)
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(expeditionStore.getState().list.active[0]?.name).toBe('云海失航已接取')
    expect(expeditionStore.getState().busyKey).toBe('')
    expect(expeditionStore.getState().error).toBe('')
  })

  it('退出或换号后，旧动作成功结果不能改新会话', async () => {
    const refresh = vi.spyOn(gameClient, 'refresh').mockResolvedValue(undefined)
    const toast = vi.spyOn(gameClient, 'toast')
    const action = deferred<Response>()
    let listGets = 0
    vi.stubGlobal('fetch', vi.fn(async (path: string, init?: RequestInit) => {
      if ((init?.method ?? 'GET') === 'POST') return action.promise
      if (path === '/api/expeditions') {
        listGets += 1
        return json(voyageList('旧会话不该写回'))
      }
      return json({})
    }))

    const pending = runExpeditionAction('/api/expeditions/accept', { templateId: 'exp_lost_voyage' }, 'accept:old')
    expect(expeditionStore.getState().busyKey).toBe('accept:old')

    resetExpeditionStore()
    expeditionStore.setState({
      list: voyageList('新账号远征', 'exp-new'),
      loaded: true,
      error: '',
      stale: false,
      busyKey: 'accept:new',
      choiceNames: {},
    })
    const getsAfterReset = listGets

    action.resolve(json({ ok: true }))
    await expect(pending).resolves.toBe(false)

    expect(refresh).not.toHaveBeenCalled()
    expect(toast).not.toHaveBeenCalled()
    expect(listGets).toBe(getsAfterReset)
    expect(expeditionStore.getState().list.active[0]?.name).toBe('新账号远征')
    expect(expeditionStore.getState().error).toBe('')
    expect(expeditionStore.getState().busyKey).toBe('accept:new')
    expect(uiStore.getState().toasts).toEqual([])
  })

  it('退出或换号后，旧动作失败结果不能改新会话', async () => {
    const refresh = vi.spyOn(gameClient, 'refresh').mockResolvedValue(undefined)
    const toast = vi.spyOn(gameClient, 'toast')
    const action = deferred<Response>()
    let listGets = 0
    vi.stubGlobal('fetch', vi.fn(async (path: string, init?: RequestInit) => {
      if ((init?.method ?? 'GET') === 'POST') return action.promise
      if (path === '/api/expeditions') {
        listGets += 1
        return json(voyageList('旧失败不该写回'))
      }
      return json({})
    }))

    const pending = runExpeditionAction('/api/expeditions/accept', { templateId: 'exp_lost_voyage' }, 'accept:old')
    resetExpeditionStore()
    expeditionStore.setState({
      list: voyageList('新账号远征', 'exp-new'),
      loaded: true,
      error: '新会话自己的提示',
      stale: false,
      busyKey: 'dispatch:new',
      choiceNames: {},
    })
    const getsAfterReset = listGets

    action.resolve(json({ error: '现在不能接取' }, 400))
    await expect(pending).resolves.toBe(false)

    expect(refresh).not.toHaveBeenCalled()
    expect(toast).not.toHaveBeenCalled()
    expect(listGets).toBe(getsAfterReset)
    expect(expeditionStore.getState().list.active[0]?.name).toBe('新账号远征')
    expect(expeditionStore.getState().error).toBe('新会话自己的提示')
    expect(expeditionStore.getState().busyKey).toBe('dispatch:new')
    expect(uiStore.getState().toasts).toEqual([])
  })
})
