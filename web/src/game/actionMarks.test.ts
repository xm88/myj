import { describe, expect, it } from 'vitest'
import { copyActionFields, MarkWatch, marksFromActor, pickVisibleMarks, sortActionMarks } from './actionMarks'

describe('actionMarks', () => {
  it('maps snapshot fields by id and keeps two 问 apart', () => {
    const marks = marksFromActor({ flora: '问', parasol: '问', hoist: '撑', tea: '茶', emote: 'wave' })
    expect(marks.map((mark) => mark.id)).toEqual(['flora', 'hoist', 'parasol'])
    expect(marks.filter((mark) => mark.text === '问').length).toBe(2)
    expect(marks.find((mark) => mark.id === 'flora')?.text).toBe('问')
    expect(marks.find((mark) => mark.id === 'parasol')?.text).toBe('问')
  })

  it('skips empty snapshot fields and copies the same keys for remote players', () => {
    expect(marksFromActor({ hoist: '', canopy: '  ' }).length).toBe(0)
    const copied = copyActionFields({ hoist: '撑', wine: '酒', extra: 'nope' })
    expect(copied.hoist).toBe('撑')
    expect(copied.wine).toBe('酒')
    expect(copied.knot).toBe('')
    expect('extra' in copied).toBe(false)
  })

  it('uses stable default order on first load and recent changes after that', () => {
    const marks = marksFromActor({ qin: '琴', hoist: '撑', knot: '问' })
    expect(sortActionMarks(marks).map((mark) => mark.id)).toEqual(['qin', 'hoist', 'knot'])
    const recency = new Map([['knot', 2], ['hoist', 1]])
    expect(sortActionMarks(marks, recency).map((mark) => mark.id)).toEqual(['knot', 'hoist', 'qin'])
  })

  it('summarizes overflow with +N and keeps at most 8 slots', () => {
    const actor: Record<string, string> = {}
    for (const id of ['qin', 'board', 'eave', 'sweep', 'linen', 'well', 'slip', 'scent', 'bell']) actor[id] = id
    const picked = pickVisibleMarks(marksFromActor(actor))
    expect(picked.shown.length).toBe(7)
    expect(picked.extra).toBe(2)
    expect(picked.shown.length + 1).toBe(8)
  })

  it('records client-observed changes and ignores the first snapshot as a change', () => {
    const watch = new MarkWatch()
    const first = watch.observe({ hoist: '撑', canopy: '伞' })
    expect(first.size).toBe(0)
    const second = watch.observe({ hoist: '撑', canopy: '伞', whisk: '拂' })
    expect(second.get('whisk')).toBe(1)
    expect(second.has('hoist')).toBe(false)
    const third = watch.observe({ canopy: '伞', whisk: '拂' })
    expect(third.has('hoist')).toBe(false)
    expect(third.get('whisk')).toBe(1)
  })
})
