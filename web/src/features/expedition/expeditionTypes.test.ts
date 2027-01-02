import { describe, expect, it } from 'vitest'
import { choiceName, type ExpeditionView } from './expeditionTypes'

function voyage(extra: Partial<ExpeditionView> = {}): ExpeditionView {
  return {
    id: 'exp-1',
    templateId: 'exp_lost_voyage',
    name: '云海失航',
    desc: '',
    status: 'adventuring',
    statusName: '冒险中',
    stage: 'adventuring',
    choiceId: 'wreck',
    revision: 4,
    ...extra,
  }
}

describe('远征分支名', () => {
  it('优先使用服务器给的分支名', () => {
    expect(choiceName(voyage({ choiceName: '沿岸搜索', choiceId: 'shore' }))).toBe('沿岸搜索')
    expect(choiceName(voyage({
      templateId: 'exp_moonlake_mystery',
      choiceId: 'shore',
      choices: [{ id: 'shore', name: '调查湖岸' }],
    }))).toBe('调查湖岸')
  })

  it('离开线索阶段后可用记下的服务器分支名，云海失航仍保留旧兜底', () => {
    expect(choiceName(voyage({ templateId: 'exp_moonlake_mystery', choiceId: 'shore' }), '调查湖岸')).toBe('调查湖岸')
    expect(choiceName(voyage())).toBe('调查船骸')
    expect(choiceName(voyage({ templateId: 'exp_moonlake_mystery', choiceId: 'shore' }))).toBe('shore')
  })
})
