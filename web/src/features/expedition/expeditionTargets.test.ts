import { describe, expect, it } from 'vitest'
import { expeditionTargets, type ExpeditionMapConfig } from './expeditionTargets'
import type { ExpeditionView } from './expeditionTypes'

const config: ExpeditionMapConfig = {
  maps: [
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
        { monsterId: 'slime', x: 1500, y: 760 },
        { monsterId: 'boar', x: 820, y: 1040 },
      ],
    },
  ],
  monsters: [
    { id: 'slime', name: '史莱姆' },
    { id: 'boar', name: '野猪' },
  ],
}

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
    mapId: 'wild_greenleaf',
    ...extra,
  }
}

describe('远征目标定位', () => {
  it('采集目标按 nodeKind 使用地图配置里的真实采集点', () => {
    const targets = expeditionTargets(voyage({
      objectives: [
        { key: 'enter_greenleaf', stage: 'adventuring', type: 'enter', target: 'wild_greenleaf', text: '前往翠叶森林', current: 0, need: 1, mapId: 'wild_greenleaf' },
        { key: 'gather_herb', stage: 'adventuring', type: 'gather', target: 'herb', text: '采集药草', current: 0, need: 1, mapId: 'wild_greenleaf', nodeKind: 'herb' },
      ],
    }), config)
    expect(targets.mapIds).toEqual(['wild_greenleaf'])
    expect(targets.nodes.map((row) => row.id)).toEqual(['gl_herb_1', 'gl_herb_2'])
    expect(targets.nodes[0]).toMatchObject({ x: 1380, y: 400, name: '翠叶草' })
    expect(targets.monsters).toEqual([])
  })

  it('指定 nodeId 时只标出那一处采集点', () => {
    const targets = expeditionTargets(voyage({
      objectives: [
        { key: 'gather_wood', stage: 'adventuring', type: 'gather', target: 'gl_wood_1', text: '采集浮木', current: 0, need: 1, mapId: 'wild_greenleaf', nodeId: 'gl_wood_1' },
      ],
    }), config)
    expect(targets.nodes).toEqual([
      { mapId: 'wild_greenleaf', id: 'gl_wood_1', name: '浮木', kind: 'wood', x: 1640, y: 280 },
    ])
  })

  it('击杀目标没有 mapId 时，按怪物刷新配置定位，不编造坐标', () => {
    const targets = expeditionTargets(voyage({
      choiceId: 'beast',
      objectives: [
        { key: 'kill_slime', stage: 'adventuring', type: 'kill', target: 'slime', text: '击败史莱姆', current: 0, need: 2, monsterId: 'slime' },
      ],
    }), config)
    expect(targets.mapIds).toEqual(['wild_greenleaf'])
    expect(targets.monsters).toEqual([
      { mapId: 'wild_greenleaf', monsterId: 'slime', name: '史莱姆', x: 1580, y: 640 },
      { mapId: 'wild_greenleaf', monsterId: 'slime', name: '史莱姆', x: 1500, y: 760 },
    ])
  })

  it('配置缺少坐标时不补点', () => {
    const targets = expeditionTargets(voyage({
      objectives: [
        { key: 'gather_herb', stage: 'adventuring', type: 'gather', target: 'herb', text: '采集药草', current: 0, need: 1, mapId: 'wild_greenleaf', nodeKind: 'herb' },
      ],
    }), {
      maps: [{ id: 'wild_greenleaf', name: '翠叶森林', nodes: [{ id: 'gl_herb_1', name: '翠叶草', kind: 'herb' }] }],
    })
    expect(targets.mapIds).toEqual(['wild_greenleaf'])
    expect(targets.nodes).toEqual([])
  })
})
