import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { copyActionFields, MarkWatch, marksFromActor, pickVisibleMarks, sortActionMarks } from './actionMarks.ts'

describe('actionMarks', () => {
  it('maps snapshot fields by id and keeps two 问 apart', () => {
    const marks = marksFromActor({ flora: '问', parasol: '问', hoist: '撑', tea: '茶', emote: 'wave' })
    assert.deepEqual(marks.map((mark) => mark.id), ['flora', 'hoist', 'parasol'])
    assert.equal(marks.filter((mark) => mark.text === '问').length, 2)
    assert.equal(marks.find((mark) => mark.id === 'flora')?.text, '问')
    assert.equal(marks.find((mark) => mark.id === 'parasol')?.text, '问')
  })

  it('skips empty snapshot fields and copies the same keys for remote players', () => {
    assert.equal(marksFromActor({ hoist: '', canopy: '  ' }).length, 0)
    const copied = copyActionFields({ hoist: '撑', wine: '酒', extra: 'nope' })
    assert.equal(copied.hoist, '撑')
    assert.equal(copied.wine, '酒')
    assert.equal(copied.knot, '')
    assert.equal('extra' in copied, false)
  })

  it('uses stable default order on first load and recent changes after that', () => {
    const marks = marksFromActor({ qin: '琴', hoist: '撑', knot: '问' })
    assert.deepEqual(sortActionMarks(marks).map((mark) => mark.id), ['qin', 'hoist', 'knot'])
    const recency = new Map([['knot', 2], ['hoist', 1]])
    assert.deepEqual(sortActionMarks(marks, recency).map((mark) => mark.id), ['knot', 'hoist', 'qin'])
  })

  it('summarizes overflow with +N and keeps at most 8 slots', () => {
    const actor: Record<string, string> = {}
    for (const id of ['qin', 'board', 'eave', 'sweep', 'linen', 'well', 'slip', 'scent', 'bell']) actor[id] = id
    const picked = pickVisibleMarks(marksFromActor(actor))
    assert.equal(picked.shown.length, 7)
    assert.equal(picked.extra, 2)
    assert.equal(picked.shown.length + 1, 8)
  })

  it('records client-observed changes and ignores the first snapshot as a change', () => {
    const watch = new MarkWatch()
    const first = watch.observe({ hoist: '撑', canopy: '伞' })
    assert.equal(first.size, 0)
    const second = watch.observe({ hoist: '撑', canopy: '伞', whisk: '拂' })
    assert.equal(second.get('whisk'), 1)
    assert.equal(second.has('hoist'), false)
    const third = watch.observe({ canopy: '伞', whisk: '拂' })
    assert.equal(third.has('hoist'), false)
    assert.equal(third.get('whisk'), 1)
  })
})
