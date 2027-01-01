import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  actorFullyOffscreen,
  estimateActorBox,
  layoutActionMarks,
  MARK_NAME_GAP,
  markStackLift,
} from './markLayout.ts'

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
    assert.equal(layout.visible, true)
    assert.equal(layout.placement, 'above')
    assert.equal(layout.cols, 1)
    assert.equal(layout.rows, 1)
    assert.ok(Math.abs(box.nameplateTop - (layout.top + layout.height) - MARK_NAME_GAP) < 0.01)
  })

  it('wraps into at most two rows and four columns', () => {
    const four = base({ slotCount: 4, sceneW: 640 })
    assert.equal(four.cols, 4)
    assert.equal(four.rows, 1)
    const eight = base({ slotCount: 8, sceneW: 640 })
    assert.equal(eight.cols, 4)
    assert.equal(eight.rows, 2)
    const narrow = base({ slotCount: 4, sceneW: 70 })
    assert.ok(narrow.cols < 4)
    assert.ok(narrow.rows <= 2)
  })

  it('flips below when the top of the map has no room', () => {
    const layout = base({ actorX: 180, actorY: 90, sceneH: 360, slotCount: 4 })
    assert.equal(layout.visible, true)
    assert.equal(layout.placement, 'below')
    assert.ok(layout.top >= 4)
    assert.ok(layout.top + layout.height <= 360 - 4)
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
    assert.equal(layout.visible, true)
    assert.equal(layout.placement, 'side')
  })

  it('does not pin marks to the screen edge after the actor leaves', () => {
    assert.equal(actorFullyOffscreen(-80, 40, 640, 360), true)
    const layout = base({ actorX: -80, actorY: 40, sceneW: 640, sceneH: 360 })
    assert.equal(layout.visible, false)
  })

  it('keeps marks inside the scene while the actor is still visible', () => {
    const layout = base({ actorX: 12, actorY: 300, sceneW: 360, sceneH: 560, slotCount: 4 })
    assert.equal(layout.visible, true)
    assert.ok(layout.left >= 4)
    assert.ok(layout.left + layout.width <= 360 - 4)
  })

  it('covers the requested scene heights', () => {
    for (const sceneH of [360, 560, 768, 1080]) {
      const mid = base({ sceneH, actorY: Math.round(sceneH * 0.55), slotCount: 3 })
      assert.equal(mid.visible, true)
      assert.ok(mid.top >= 0)
      assert.ok(mid.top + mid.height <= sceneH)
      const top = base({ sceneH, actorY: 86, slotCount: 4 })
      assert.equal(top.visible, true)
      assert.ok(top.top >= 0)
      assert.ok(top.top + top.height <= sceneH)
    }
  })

  it('lifts tea and emote only when marks sit above the nameplate', () => {
    const above = base({ slotCount: 2 })
    assert.ok(markStackLift(above) >= above.height + MARK_NAME_GAP)
    const below = base({ actorY: 90, sceneH: 360, slotCount: 4 })
    assert.equal(below.placement, 'below')
    assert.equal(markStackLift(below), 0)
  })
})
