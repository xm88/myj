import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetStores } from '../../stores/reset'
import { expeditionStore, loadExpeditions, resetExpeditionStore } from './expeditionStore'

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })
}

describe('远征共享状态', () => {
  beforeEach(() => {
    resetStores()
    resetExpeditionStore()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('刷新失败时保留上次成功列表', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({
      available: [],
      active: [{ id: 'exp-1', templateId: 'exp_lost_voyage', name: '云海失航', status: 'preparing', statusName: '准备中', revision: 1 }],
      history: [],
    })))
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
})
