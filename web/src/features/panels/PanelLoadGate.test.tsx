import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LazyPanel, PanelBodyShell } from './PanelLoadGate'

function DemoPanel() {
  return <p>面板已打开</p>
}

describe('面板分包失败和重试', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('分包短暂失败后自动重试，成功则显示面板', async () => {
    let loads = 0
    const load = async () => {
      loads += 1
      if (loads === 1) throw new Error('chunk failed')
      return { DemoPanel }
    }
    render(
      <PanelBodyShell panel="bag" title="道具" retries={2} delayMs={0}>
        <LazyPanel load={load} name="DemoPanel" />
      </PanelBodyShell>,
    )
    expect(screen.getByRole('status').textContent).toContain('窗口还在打开')
    expect(await screen.findByText('面板已打开')).toBeTruthy()
    expect(loads).toBe(2)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('自动重试仍失败时显示错误界面，点击重新打开后恢复面板', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    let allow = false
    let loads = 0
    const load = async () => {
      loads += 1
      if (!allow) throw new Error('chunk failed')
      return { DemoPanel }
    }
    const user = userEvent.setup()
    render(
      <PanelBodyShell panel="bag" title="道具" retries={2} delayMs={0}>
        <LazyPanel load={load} name="DemoPanel" />
      </PanelBodyShell>,
    )
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByRole('heading', { name: '这个窗口暂时没打开' })).toBeTruthy()
    expect(screen.getByText('道具')).toBeTruthy()
    expect(screen.getByRole('button', { name: '关闭' })).toBeTruthy()
    expect(screen.queryByText('面板已打开')).toBeNull()
    expect(loads).toBe(3)
    allow = true
    await user.click(screen.getByRole('button', { name: '重新打开' }))
    expect(await screen.findByText('面板已打开')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(errors).toHaveBeenCalled()
  })
})
