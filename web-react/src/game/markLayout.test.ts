import { describe, expect, it } from 'vitest'
import {
  actorFullyOffscreen,
  estimateActorBox,
  layoutActionMarks,
  MARK_NAME_GAP,
  markStackLift,
} from './markLayout'

function base(partial: Partial<Parameters<typeof layoutActionMarks>[0]> = {}) {
  const actorX = partial.actorX ?? 200
  const actorY = partial.actorY ?? 280
  const box = estimateActorBox({ actorX, actorY, mounted: false, titled: false })
  return layoutActionMarks({
    sceneW: 640,
    sceneH: 560,
    actorX,
    actorY,
    nameplateTop: box.nameplateTop,
    nameplateBottom: box.nameplateBottom,
    figureBottom: box.figureBottom,
    slotCount: 1,
    ...partial,
  })
}

describe('markLayout', () => {
  it('places a single mark 8px above the nameplate', () => {
    const actorX = 200
    const actorY = 280
    const box = estimateActorBox({ actorX, actorY })
    const layout = base({ actorX, actorY, slotCount: 1 })
    expect(layout.visible).toBe(true)
    expect(layout.placement).toBe('above')
    expect(layout.cols).toBe(1)
    expect(layout.rows).toBe(1)
    expect(Math.abs(box.nameplateTop - (layout.top + layout.height) - MARK_NAME_GAP) < 0.01).toBe(true)
  })

  it('wraps into at most two rows and four columns', () => {
    const four = base({ slotCount: 4, sceneW: 640 })
    expect(four.cols).toBe(4)
    expect(four.rows).toBe(1)
    const eight = base({ slotCount: 8, sceneW: 640 })
    expect(eight.cols).toBe(4)
    expect(eight.rows).toBe(2)
    const narrow = base({ slotCount: 4, sceneW: 70 })
    expect(narrow.cols < 4).toBe(true)
    expect(narrow.rows <= 2).toBe(true)
  })

  it('flips below when the top of the map has no room', () => {
    const layout = base({ actorX: 180, actorY: 90, sceneH: 360, slotCount: 4 })
    expect(layout.visible).toBe(true)
    expect(layout.placement).toBe('below')
    expect(layout.top >= 4).toBe(true)
    expect(layout.top + layout.height <= 360 - 4).toBe(true)
  })

  it('uses the side when neither above nor below fits', () => {
    const layout = layoutActionMarks({
      sceneW: 320,
      sceneH: 80,
      actorX: 160,
      actorY: 70,
      nameplateTop: 8,
      nameplateBottom: 30,
      figureBottom: 70,
      slotCount: 2,
    })
    expect(layout.visible).toBe(true)
    expect(layout.placement).toBe('side')
  })

  it('does not pin marks to the screen edge after the actor leaves', () => {
    expect(actorFullyOffscreen(-80, 40, 640, 360)).toBe(true)
    const layout = base({ actorX: -80, actorY: 40, sceneW: 640, sceneH: 360 })
    expect(layout.visible).toBe(false)
  })

  it('keeps marks inside the scene while the actor is still visible', () => {
    const layout = base({ actorX: 12, actorY: 300, sceneW: 360, sceneH: 560, slotCount: 4 })
    expect(layout.visible).toBe(true)
    expect(layout.left >= 4).toBe(true)
    expect(layout.left + layout.width <= 360 - 4).toBe(true)
  })

  it('covers the requested scene heights', () => {
    for (const sceneH of [360, 560, 768, 1080]) {
      const mid = base({ sceneH, actorY: Math.round(sceneH * 0.55), slotCount: 3 })
      expect(mid.visible).toBe(true)
      expect(mid.top >= 0).toBe(true)
      expect(mid.top + mid.height <= sceneH).toBe(true)
      const top = base({ sceneH, actorY: 86, slotCount: 4 })
      expect(top.visible).toBe(true)
      expect(top.top >= 0).toBe(true)
      expect(top.top + top.height <= sceneH).toBe(true)
    }
  })

  it('lifts tea and emote only when marks sit above the nameplate', () => {
    const above = base({ slotCount: 2 })
    expect(markStackLift(above) >= above.height + MARK_NAME_GAP).toBe(true)
    const below = base({ actorY: 90, sceneH: 360, slotCount: 4 })
    expect(below.placement).toBe('below')
    expect(markStackLift(below)).toBe(0)
  })
})
