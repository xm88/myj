import { describe, expect, it, vi } from 'vitest'
import { loadWithRetry } from './lazyPanel'

describe('面板分包重试', () => {
  it('短暂失败后会再加载，成功则返回模块', async () => {
    const loader = vi.fn()
      .mockRejectedValueOnce(new Error('chunk failed'))
      .mockResolvedValueOnce({ ok: true })
    await expect(loadWithRetry(loader, 2, 0)).resolves.toEqual({ ok: true })
    expect(loader).toHaveBeenCalledTimes(2)
  })

  it('连续失败达到次数后抛出最后一次错误', async () => {
    const loader = vi.fn().mockRejectedValue(new Error('chunk failed'))
    await expect(loadWithRetry(loader, 2, 0)).rejects.toThrow('chunk failed')
    expect(loader).toHaveBeenCalledTimes(3)
  })
})
