import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { profileStore } from '../../stores/profileStore'
import { resetStores } from '../../stores/reset'
import { uiStore } from '../../stores/uiStore'
import { PanelRegistry } from './PanelRegistry'

const inventoryLoad = vi.hoisted(() => ({ allow: false, loads: 0 }))

vi.mock('./InventoryPanel', async () => {
  inventoryLoad.loads += 1
  if (!inventoryLoad.allow) throw new Error('Failed to fetch dynamically imported module')
  return {
    InventoryPanel: () => <p>道具面板已恢复</p>,
    inventoryPanelRenderCount: { current: 0 },
  }
})

describe('道具面板分包失败', () => {
  beforeEach(() => {
    resetStores()
    inventoryLoad.allow = false
    inventoryLoad.loads = 0
    profileStore.setState({
      profile: {
        id: 'p1',
        name: '青石',
        bag: [],
        bank: [],
        pets: [],
        equipment: {},
      },
      config: { items: [], constants: { bankCap: 80 } },
    })
    uiStore.setState({ panel: 'bag' })
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    resetStores()
  })

  it('加载失败时保留窗口标题，并在重试成功后显示面板', async () => {
    const user = userEvent.setup()
    render(<PanelRegistry />)
    expect(await screen.findByRole('heading', { name: '这个窗口暂时没打开' }, { timeout: 3000 })).toBeTruthy()
    expect(screen.getByText('道具')).toBeTruthy()
    expect(screen.getByRole('button', { name: '关闭' })).toBeTruthy()
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(screen.queryByText('道具面板已恢复')).toBeNull()
    inventoryLoad.allow = true
    await user.click(screen.getByRole('button', { name: '重新打开' }))
    expect(await screen.findByRole('heading', { name: '道具' })).toBeTruthy()
    expect(await screen.findByText('道具面板已恢复')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
