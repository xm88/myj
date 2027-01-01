import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { gameClient, resetGameClient } from '../../core/GameClient'
import { profileStore } from '../../stores/profileStore'
import { resetStores } from '../../stores/reset'
import { uiStore } from '../../stores/uiStore'
import { worldStore } from '../../stores/worldStore'
import { FakeSocket } from '../../test/fakeSocket'
import { BattleBoard } from './BattleBoard'

function seedBattle(extra: Record<string, unknown> = {}) {
  profileStore.setState({
    config: {
      maps: [{ id: 'forest_cuiye', name: '翠叶森林' }],
      monsters: [{ id: 'cat_forest', level: 2, tint: '#c9843a', role: 'normal' }],
      skills: [{ id: 'slash', name: '挥砍', mp: 2 }],
    },
    profile: {
      id: 'p1',
      name: '青石',
      level: 3,
      weaponName: '剑盾',
      weaponType: 'sword_shield',
      mapId: 'forest_cuiye',
      loadout: ['slash'],
      bag: [{ id: 'pot-1', kind: 'consumable', templateId: 'potion_hp', name: '小还丹', count: 2 }],
      pets: [
        { id: 'pet-1', name: '阿花', templateId: 'cat_forest', role: 'pet', active: true },
        { id: 'beast-1', name: '山猫', templateId: 'cat_forest', role: 'beast', deployed: true, panel: { hp: 18 } },
      ],
    },
  })
  worldStore.setState({
    view: 'battle',
    battleLog: ['造成 6'],
    floats: [{ id: 1, text: '6', kind: 'dmg', crit: false, guarded: false, x: 12, y: 12, entityId: 'm1', at: 0 }],
    snap: {
      mapId: 'forest_cuiye',
      self: { id: 'p1', hp: 20, maxHp: 24, mp: 8, maxMp: 10, level: 3, exp: 1, expMax: 10, gold: 4, x: 10, y: 10, targetId: 'm1' },
      entities: [{ id: 'm1', kind: 'monster', alive: true, x: 12, y: 12, name: '森林猫', templateId: 'cat_forest', hp: 10, maxHp: 16, capturable: true }],
      bout: {
        phase: 'choose',
        yours: true,
        round: 1,
        await: 'p1',
        awaitName: '青石',
        log: ['第 1 回合开始'],
        order: [
          { id: 'p1', name: '青石', kind: 'player', alive: true },
          { id: 'beast-1', name: '山猫', kind: 'beast', owner: 'p1', alive: true, hp: 18, maxHp: 18, templateId: 'cat_forest' },
          { id: 'm1', name: '森林猫', kind: 'monster', alive: true, hp: 10, maxHp: 16, templateId: 'cat_forest' },
        ],
      },
      ...extra,
    },
  })
}

describe('战斗界面', () => {
  beforeEach(() => {
    localStorage.clear()
    resetStores()
    resetGameClient()
    FakeSocket.reset()
    vi.stubGlobal('WebSocket', FakeSocket)
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('开战后面板显示回合、技能、出战召唤兽和飘字', async () => {
    const user = userEvent.setup()
    seedBattle()
    render(<BattleBoard />)
    expect(screen.getByText('旅人')).toBeTruthy()
    expect(screen.getByText('召唤兽')).toBeTruthy()
    expect(screen.getByText('对手')).toBeTruthy()
    expect(screen.getAllByText('青石').length).toBeGreaterThan(0)
    expect(screen.getAllByText('山猫').length).toBeGreaterThan(0)
    expect(screen.getByText('出战')).toBeTruthy()
    expect(screen.getAllByText('森林猫').length).toBeGreaterThan(0)
    expect(screen.getByText('第 1 回合 · 轮到你')).toBeTruthy()
    expect(screen.getByText('请出手')).toBeTruthy()
    expect(screen.getByText('6')).toBeTruthy()
    expect(screen.getByText('造成 6')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '技能' }))
    expect(screen.getByRole('button', { name: /挥砍/ })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '物品' }))
    expect(screen.getByRole('button', { name: '小还丹 ×2' })).toBeTruthy()
  })

  it('轮到你时提交攻击，连招按钮只改本机开关', async () => {
    const user = userEvent.setup()
    seedBattle()
    gameClient.saveToken('tok')
    gameClient.connect()
    FakeSocket.last()?.open()
    render(<BattleBoard />)
    await user.click(screen.getByRole('button', { name: '攻击' }))
    expect(FakeSocket.last()?.sent).toContain(JSON.stringify({ type: 'bout', action: 'attack' }))
    await user.click(screen.getByRole('button', { name: '连招' }))
    expect(uiStore.getState().autoFight).toBe(true)
    expect(screen.getByRole('button', { name: '连招中' })).toBeTruthy()
  })

  it('胜利时留下结算，返回地图切回场景', async () => {
    const user = userEvent.setup()
    seedBattle({
      bout: {
        phase: 'victory',
        round: 3,
        yours: false,
        log: ['森林猫倒下了'],
        order: [{ id: 'm1', name: '森林猫', kind: 'monster', alive: false }],
      },
    })
    render(<BattleBoard />)
    expect(screen.getByText('胜利')).toBeTruthy()
    expect(screen.getAllByText('第 3 回合 · 胜利').length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: '胜利，返回地图' }))
    expect(worldStore.getState().view).toBe('scene')
  })
})
