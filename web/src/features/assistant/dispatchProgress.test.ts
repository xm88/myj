import { describe, expect, it } from 'vitest'
import { elapsedRatio, jobStartedAt, petCanScout, progressWidth } from './dispatchProgress'

describe('派遣真实进度', () => {
  it('按开始和结束时间计算已经过的比例', () => {
    expect(elapsedRatio(1000, 5000, 3000)).toBe(0.5)
    expect(progressWidth(1000, 5000, 3000)).toBe('50%')
  })

  it('未开始时是 0，到点或服务器判定完成后是 100%', () => {
    expect(elapsedRatio(1000, 5000, 1000)).toBe(0)
    expect(elapsedRatio(1000, 5000, 5000)).toBe(1)
    expect(progressWidth(1000, 5000, 2000, true)).toBe('100%')
  })

  it('缺少开始时间时用时长配置回推，探索宠才能侦察', () => {
    expect(jobStartedAt({ endsAt: 70000, durationId: 'scout' }, [{ id: 'scout', ms: 60000 }])).toBe(10000)
    expect(petCanScout({ work: '采药', templateId: 'forest_cat' }, [{ id: 'forest_cat', work: '采药' }])).toBe(false)
    expect(petCanScout({ work: '探索', templateId: 'fire_fox' })).toBe(true)
    expect(petCanScout({ work: '雷暴探索', templateId: 'thunder_cat' }, [{ id: 'thunder_cat', work: '雷暴探索', dispatch: { explore: 0.16 } }])).toBe(true)
    expect(petCanScout({ busy: true, work: '探索', templateId: 'fire_fox' })).toBe(false)
  })
})
