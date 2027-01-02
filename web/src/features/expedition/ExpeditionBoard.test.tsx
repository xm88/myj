import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetGameClient } from '../../core/GameClient'
import { profileStore } from '../../stores/profileStore'
import { resetStores } from '../../stores/reset'
import { sessionStore } from '../../stores/sessionStore'
import { ExpeditionBoard } from './ExpeditionBoard'
import type { ExpeditionList, ExpeditionView } from './expeditionTypes'

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })
}

const offer = {
  templateId: 'exp_lost_voyage',
  name: '云海失航',
  desc: '莎雅收到一艘失踪航船的残讯。先派探索型灵兽侦察，再沿现有航路找回线索。低等级旅人也可以接。',
  kind: 'scout',
  minLevel: 1,
  giverId: 'npc_dispatch',
  mapId: 'wild_greenleaf',
}

function voyage(extra: Partial<ExpeditionView> = {}): ExpeditionView {
  return {
    id: 'exp-1',
    templateId: 'exp_lost_voyage',
    name: '云海失航',
    desc: offer.desc,
    status: 'preparing',
    statusName: '准备中',
    stage: 'preparing',
    choiceId: '',
    revision: 1,
    minLevel: 1,
    mapId: 'wild_greenleaf',
    objectives: [],
    reward: {
      exp: 40,
      gold: 25,
      items: [
        { itemId: 'wood', count: 4 },
        { itemId: 'wind_feather', count: 2 },
      ],
    },
    ...extra,
  }
}

function listOf(partial: Partial<ExpeditionList>): ExpeditionList {
  return {
    available: partial.available ?? [],
    active: partial.active ?? [],
    history: partial.history ?? [],
  }
}

describe('电脑远征界面', () => {
  let current: ExpeditionList
  let posts: { path: string; body: Record<string, unknown> }[]
  let gets: number

  beforeEach(() => {
    localStorage.clear()
    resetStores()
    resetGameClient()
    current = listOf({ available: [offer] })
    posts = []
    gets = 0
    profileStore.setState({
      profile: {
        id: 'p1',
        name: '青石',
        level: 1,
        gold: 8,
        mapId: 'town_starfall',
        bag: [],
        pets: [],
      },
      config: {
        maps: [
          { id: 'town_starfall', name: '星落镇', width: 1200, height: 800, nodes: [], spawns: [] },
          {
            id: 'wild_greenleaf',
            name: '翠叶森林',
            width: 2000,
            height: 1300,
            nodes: [
              { id: 'gl_herb_1', name: '翠叶草', kind: 'herb', x: 1380, y: 400 },
              { id: 'gl_herb_2', name: '翠叶草', kind: 'herb', x: 920, y: 820 },
              { id: 'gl_wood_1', name: '浮木', kind: 'wood', x: 1640, y: 280 },
            ],
            spawns: [
              { monsterId: 'slime', x: 1580, y: 640 },
              { monsterId: 'boar', x: 820, y: 1040 },
            ],
          },
        ],
        monsters: [
          { id: 'slime', name: '史莱姆' },
          { id: 'boar', name: '野猪' },
        ],
        items: [
          { id: 'wood', name: '浮木' },
          { id: 'wind_feather', name: '风羽' },
        ],
      },
    })
    sessionStore.setState({ token: 'exp-token', connected: true })
    localStorage.setItem('float_token', 'exp-token')
    vi.stubGlobal('fetch', vi.fn(async (path: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET'
      if (path === '/api/profile') {
        return json(profileStore.getState().profile)
      }
      if (path === '/api/expeditions' && method === 'GET') {
        gets += 1
        return json(current)
      }
      if (method === 'POST') {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        posts.push({ path, body })
        if (path === '/api/expeditions/accept') {
          current = listOf({
            active: [voyage({ id: current.history.length ? 'exp-2' : 'exp-1' })],
            history: current.history,
          })
          return json(current.active[0])
        }
        if (path === '/api/expeditions/choose' && body.choiceId === 'wreck') {
          if (current.active[0]?.status !== 'clue') {
            return json({ error: '现在不能做这个选择' }, 400)
          }
          if (body.revision !== current.active[0]?.revision) {
            return json({ error: '进度已更新，请刷新' }, 400)
          }
          current = listOf({
            active: [voyage({
              status: 'adventuring',
              statusName: '冒险中',
              stage: 'adventuring',
              choiceId: 'wreck',
              revision: Number(body.revision) + 1,
              objectives: [
                { key: 'enter_greenleaf', stage: 'adventuring', type: 'enter', target: 'wild_greenleaf', text: '前往翠叶森林寻找船骸痕迹', current: 0, need: 1 },
                { key: 'gather_herb', stage: 'adventuring', type: 'gather', target: 'herb', text: '在林间采集一处药草，核对航线残页', current: 0, need: 1 },
              ],
            })],
          })
          return json(current.active[0])
        }
        if (path === '/api/expeditions/choose' && body.choiceId === 'return') {
          if (current.active[0]?.status !== 'explored') {
            return json({ error: '现在不能做这个选择' }, 400)
          }
          current = listOf({
            active: [voyage({
              status: 'ready',
              statusName: '可交付',
              stage: 'ready',
              choiceId: 'wreck',
              revision: Number(body.revision) + 1,
            })],
          })
          return json(current.active[0])
        }
        if (path === '/api/expeditions/claim') {
          if (current.active[0]?.status !== 'ready') {
            return json({ error: '还不能交付' }, 400)
          }
          if (body.revision !== current.active[0]?.revision) {
            return json({ error: '进度已更新，请刷新' }, 400)
          }
          const claimed = voyage({
            status: 'claimed',
            statusName: '已领取',
            stage: 'claimed',
            choiceId: 'wreck',
            revision: Number(body.revision) + 1,
          })
          current = listOf({ history: [claimed] })
          return json(claimed)
        }
        return json({ error: '现在不能做这个选择' }, 400)
      }
      return json({})
    }))
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('一级旅人可以看见并接下云海失航', async () => {
    const user = userEvent.setup()
    render(<ExpeditionBoard />)
    expect(await screen.findByText('云海失航')).toBeTruthy()
    expect(screen.getByText('1级可接')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '接下' }))
    await waitFor(() => expect(posts[0]).toEqual({ path: '/api/expeditions/accept', body: { templateId: 'exp_lost_voyage' } }))
    expect(await screen.findByText(/请在手机助手里派出符合要求的灵兽侦察/)).toBeTruthy()
    expect(screen.getByRole('heading', { name: '进行中' })).toBeTruthy()
    expect(screen.queryByText('2000×1300')).toBeNull()
    expect(screen.queryByRole('button', { name: '调查船骸' })).toBeNull()
  })

  it('线索未领取时只显示侦察状态，不编造结果', async () => {
    current = listOf({
      active: [voyage({
        status: 'scouting',
        statusName: '侦察中',
        stage: 'scouting',
        revision: 2,
        dispatch: { id: 'job-1', petId: 'pet-1', status: 'running', startedAt: 1, endsAt: Date.now() + 30000, ready: false },
        scoutReady: false,
      })],
    })
    render(<ExpeditionBoard />)
    expect(await screen.findByText(/侦察正在进行/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: '调查船骸' })).toBeNull()
    expect(screen.queryByRole('button', { name: '解救旅人' })).toBeNull()
    expect(screen.queryByRole('button', { name: '挑战异兽' })).toBeNull()
    expect(screen.queryByText(/神秘地图碎片/)).toBeNull()
  })

  it('侦察结束后提示去手机领取线索', async () => {
    current = listOf({
      active: [voyage({
        status: 'scouting',
        statusName: '侦察中',
        stage: 'scouting',
        revision: 2,
        dispatch: { id: 'job-1', petId: 'pet-1', status: 'running', startedAt: 1, endsAt: Date.now() - 1000, ready: true },
        scoutReady: true,
      })],
    })
    render(<ExpeditionBoard />)
    expect(await screen.findByText(/请在手机上领取线索/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: '调查船骸' })).toBeNull()
  })

  it('线索到手后可以选择三条航路，并展示服务器目标', async () => {
    const user = userEvent.setup()
    current = listOf({
      active: [voyage({
        status: 'clue',
        statusName: '线索已获得',
        stage: 'clue',
        revision: 3,
        choices: [
          { id: 'wreck', name: '调查船骸', encounterId: 'enc_lost_wreck' },
          { id: 'rescue', name: '解救旅人', encounterId: 'enc_lost_rescue' },
          { id: 'beast', name: '挑战异兽', encounterId: 'enc_lost_beast' },
        ],
      })],
    })
    render(<ExpeditionBoard />)
    expect(await screen.findByRole('button', { name: '调查船骸' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '解救旅人' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '挑战异兽' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '调查船骸' }))
    await waitFor(() => expect(posts[0]).toEqual({
      path: '/api/expeditions/choose',
      body: { id: 'exp-1', revision: 3, choiceId: 'wreck' },
    }))
    expect(await screen.findByText('前往翠叶森林寻找船骸痕迹')).toBeTruthy()
    expect(screen.getByText('在林间采集一处药草，核对航线残页')).toBeTruthy()
    expect(screen.getAllByText('0/1').length).toBeGreaterThan(0)
  })

  it('探索完成后可以返回并领取奖励', async () => {
    const user = userEvent.setup()
    current = listOf({
      active: [voyage({
        status: 'explored',
        statusName: '探索完成',
        stage: 'explored',
        choiceId: 'wreck',
        revision: 5,
        objectives: [
          { key: 'enter_greenleaf', stage: 'adventuring', type: 'enter', target: 'wild_greenleaf', text: '前往翠叶森林寻找船骸痕迹', current: 1, need: 1 },
        ],
      })],
    })
    render(<ExpeditionBoard />)
    expect(await screen.findByRole('button', { name: '返回旅团' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '返回旅团' }))
    expect(await screen.findByRole('button', { name: '领取奖励' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '领取奖励' }))
    expect(await screen.findByText('这次远征的奖励已经领过了。')).toBeTruthy()
    expect(posts.map((row) => row.path)).toEqual(['/api/expeditions/choose', '/api/expeditions/claim'])
  })

  it('版本过期、状态不对和领取失败时显示服务器原因，并重新拉取', async () => {
    const user = userEvent.setup()
    current = listOf({
      active: [voyage({
        status: 'clue',
        statusName: '线索已获得',
        stage: 'clue',
        revision: 3,
        choices: [
          { id: 'wreck', name: '调查船骸' },
          { id: 'rescue', name: '解救旅人' },
          { id: 'beast', name: '挑战异兽' },
        ],
      })],
    })
    render(<ExpeditionBoard />)
    expect(await screen.findByRole('button', { name: '调查船骸' })).toBeTruthy()
    const beforeStale = gets
    current = listOf({
      active: [voyage({
        status: 'clue',
        statusName: '线索已获得',
        stage: 'clue',
        revision: 4,
        choices: [
          { id: 'wreck', name: '调查船骸' },
          { id: 'rescue', name: '解救旅人' },
          { id: 'beast', name: '挑战异兽' },
        ],
      })],
    })
    await user.click(screen.getByRole('button', { name: '调查船骸' }))
    expect((await screen.findByRole('alert')).textContent).toContain('进度已更新，请刷新')
    await waitFor(() => expect(gets).toBeGreaterThan(beforeStale))
    expect(await screen.findByText(/进度 4/)).toBeTruthy()

    current = listOf({
      active: [voyage({
        status: 'adventuring',
        statusName: '冒险中',
        stage: 'adventuring',
        choiceId: 'wreck',
        revision: 5,
      })],
    })
    await user.click(screen.getByRole('button', { name: '调查船骸' }))
    expect((await screen.findByRole('alert')).textContent).toContain('现在不能做这个选择')

    current = listOf({
      active: [voyage({
        status: 'ready',
        statusName: '可交付',
        stage: 'ready',
        choiceId: 'wreck',
        revision: 6,
      })],
    })
    await act(async () => {
      profileStore.setState({ profileEpoch: profileStore.getState().profileEpoch + 1 })
    })
    expect(await screen.findByRole('button', { name: '领取奖励' })).toBeTruthy()
    current = listOf({
      active: [voyage({
        status: 'adventuring',
        statusName: '冒险中',
        stage: 'adventuring',
        choiceId: 'wreck',
        revision: 6,
      })],
    })
    await user.click(screen.getByRole('button', { name: '领取奖励' }))
    expect((await screen.findByRole('alert')).textContent).toContain('还不能交付')
  })

  it('选路后即使服务器暂时不回分支列表，也显示刚才拿到的分支名', async () => {
    current = listOf({
      active: [voyage({
        status: 'clue',
        statusName: '线索已获得',
        stage: 'clue',
        revision: 3,
        choices: [
          { id: 'shore', name: '调查湖岸' },
          { id: 'depth', name: '追查湖心' },
        ],
      })],
    })
    const view = render(<ExpeditionBoard />)
    expect(await screen.findByRole('button', { name: '调查湖岸' })).toBeTruthy()
    current = listOf({
      active: [voyage({
        status: 'adventuring',
        statusName: '冒险中',
        stage: 'adventuring',
        choiceId: 'shore',
        revision: 4,
        objectives: [
          { key: 'moon_dew', stage: 'adventuring', type: 'gather', target: 'ml_dew_1', text: '采集月光露', current: 0, need: 1 },
        ],
      })],
    })
    view.unmount()
    render(<ExpeditionBoard />)
    expect(await screen.findByText('当前航路：调查湖岸')).toBeTruthy()
    expect(screen.queryByText('当前航路：shore')).toBeNull()
  })

  it('列表刷新失败时保留上次远征并允许重试', async () => {
    render(<ExpeditionBoard />)
    expect(await screen.findByText('云海失航')).toBeTruthy()
    vi.stubGlobal('fetch', vi.fn(async (path: string) => {
      if (path === '/api/profile') return json(profileStore.getState().profile)
      if (path === '/api/expeditions') throw new Error('network down')
      return json({})
    }))
    await act(async () => {
      profileStore.setState({ profileEpoch: profileStore.getState().profileEpoch + 1 })
    })
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByText('云海失航')).toBeTruthy()
    expect(screen.getByRole('button', { name: '重试' })).toBeTruthy()
  })

  it('重连后会再向服务器核对远征', async () => {
    sessionStore.setState({ connected: false })
    render(<ExpeditionBoard />)
    expect(await screen.findByText('云海失航')).toBeTruthy()
    const before = gets
    await act(async () => {
      sessionStore.setState({ connected: true })
    })
    await waitFor(() => expect(gets).toBeGreaterThan(before))
  })

  it('只有一条进行中远征时仍保留进行中入口，选中历史后可以切回去', async () => {
    const user = userEvent.setup()
    current = listOf({
      active: [voyage({
        status: 'preparing',
        statusName: '准备中',
        stage: 'preparing',
      })],
      history: [voyage({
        id: 'exp-old',
        status: 'claimed',
        statusName: '已领取',
        stage: 'claimed',
        choiceId: 'wreck',
        revision: 8,
      })],
    })
    render(<ExpeditionBoard />)
    expect(await screen.findByRole('heading', { name: '进行中' })).toBeTruthy()
    const activeHeading = screen.getByRole('heading', { name: '进行中' })
    const world = screen.getByLabelText('远征世界地图')
    expect(activeHeading.compareDocumentPosition(world) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    const activeSwitch = screen.getByRole('button', { name: /云海失航\s*准备中/ })
    await user.click(screen.getByRole('button', { name: /云海失航\s*已领取/ }))
    expect(await screen.findByText('这次远征的奖励已经领过了。')).toBeTruthy()
    expect(screen.getByRole('heading', { name: '进行中' })).toBeTruthy()
    await user.click(activeSwitch)
    expect(await screen.findByText(/请在手机助手里派出符合要求的灵兽侦察/)).toBeTruthy()
    expect(screen.queryByText('这次远征的奖励已经领过了。')).toBeNull()
  })

  it('可以按可接、进行中、可交付和已结束筛选，且进行中入口仍在', async () => {
    const user = userEvent.setup()
    current = listOf({
      available: [offer],
      active: [voyage({
        status: 'ready',
        statusName: '可交付',
        stage: 'ready',
        choiceId: 'wreck',
        revision: 6,
      })],
      history: [voyage({
        id: 'exp-old',
        status: 'abandoned',
        statusName: '已放弃',
        stage: 'abandoned',
        revision: 3,
      })],
    })
    render(<ExpeditionBoard />)
    expect(await screen.findByRole('tab', { name: '可接' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '接下' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '进行中' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '已结束' })).toBeTruthy()

    await user.click(screen.getByRole('tab', { name: '可接' }))
    expect(screen.getByRole('button', { name: '接下' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '进行中' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: '已结束' })).toBeNull()

    await user.click(screen.getByRole('tab', { name: '进行中' }))
    expect(screen.queryByRole('button', { name: '接下' })).toBeNull()
    expect(screen.getByRole('heading', { name: '进行中' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '领取奖励' })).toBeTruthy()

    await user.click(screen.getByRole('tab', { name: '已结束' }))
    expect(screen.queryByRole('button', { name: '接下' })).toBeNull()
    expect(screen.getByRole('heading', { name: '进行中' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /云海失航\s*已放弃/ }))
    expect(await screen.findByText('这次远征已经放弃。')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /云海失航\s*可交付/ }))
    expect(await screen.findByRole('button', { name: '领取奖励' })).toBeTruthy()

    await user.click(screen.getByRole('tab', { name: '可交付' }))
    expect(screen.getByRole('heading', { name: '进行中' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '领取奖励' })).toBeTruthy()
  })

  it('选路后在世界地图和目标地图上标出配置里的采集点', async () => {
    current = listOf({
      active: [voyage({
        status: 'adventuring',
        statusName: '冒险中',
        stage: 'adventuring',
        choiceId: 'wreck',
        revision: 4,
        objectives: [
          { key: 'enter_greenleaf', stage: 'adventuring', type: 'enter', target: 'wild_greenleaf', text: '前往翠叶森林寻找船骸痕迹', current: 0, need: 1, mapId: 'wild_greenleaf' },
          { key: 'gather_herb', stage: 'adventuring', type: 'gather', target: 'herb', text: '在林间采集一处药草，核对航线残页', current: 0, need: 1, mapId: 'wild_greenleaf', nodeKind: 'herb' },
        ],
      })],
    })
    render(<ExpeditionBoard />)
    expect(await screen.findByLabelText('远征世界地图')).toBeTruthy()
    expect(screen.getByText('目标地图：翠叶森林')).toBeTruthy()
    expect(screen.getByText('采集点 翠叶草（gl_herb_1）· 翠叶森林 1380,400')).toBeTruthy()
    expect(screen.getByText('采集点 翠叶草（gl_herb_2）· 翠叶森林 920,820')).toBeTruthy()
    expect(document.querySelector('[data-map-id="wild_greenleaf"]')?.className).toContain('expedition-target')
    expect(document.querySelector('[data-node-id="gl_herb_1"]')).toBeTruthy()
    expect(screen.queryByText(/史莱姆/)).toBeNull()
  })

  it('放弃后再接取时选中新的进行中远征，不停留在旧记录', async () => {
    const user = userEvent.setup()
    current = listOf({
      available: [offer],
      history: [voyage({
        id: 'exp-old',
        status: 'abandoned',
        statusName: '已放弃',
        stage: 'abandoned',
        revision: 2,
      })],
    })
    render(<ExpeditionBoard />)
    expect(await screen.findByRole('button', { name: '接下' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /云海失航\s*已放弃/ }))
    expect(await screen.findByText('这次远征已经放弃。')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '接下' }))
    expect(await screen.findByText(/请在手机助手里派出符合要求的灵兽侦察/)).toBeTruthy()
    expect(screen.queryByText('这次远征已经放弃。')).toBeNull()
    expect(screen.getByRole('heading', { name: '进行中' })).toBeTruthy()
  })

  it('挑战分支按怪物刷新配置标出史莱姆位置', async () => {
    current = listOf({
      active: [voyage({
        status: 'adventuring',
        statusName: '冒险中',
        stage: 'adventuring',
        choiceId: 'beast',
        revision: 4,
        objectives: [
          { key: 'enter_greenleaf', stage: 'adventuring', type: 'enter', target: 'wild_greenleaf', text: '前往翠叶森林追查异兽足迹', current: 1, need: 1, mapId: 'wild_greenleaf' },
          { key: 'kill_slime', stage: 'adventuring', type: 'kill', target: 'slime', text: '击败两只拦路的史莱姆', current: 0, need: 2, monsterId: 'slime' },
        ],
      })],
    })
    render(<ExpeditionBoard />)
    expect(await screen.findByText('怪物 史莱姆（slime）· 翠叶森林 1580,640')).toBeTruthy()
    expect(document.querySelector('[data-monster-id="slime"]')).toBeTruthy()
    expect(screen.queryByText(/翠叶草/)).toBeNull()
  })
})
