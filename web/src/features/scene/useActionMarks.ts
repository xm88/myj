/** 名牌上方动作标记的出现顺序和贴边排版。 */

import { useEffect, useState } from 'react'
import { MarkWatch, marksFromActor, pickVisibleMarks } from '../../game/actionMarks'
import { estimateActorBox, layoutActionMarks, markStackLift, type MarkLayout } from '../../game/markLayout'
import { worldToScreen } from '../../game/camera'
import type { SceneGame } from './sceneShared'
import type { SceneCamera } from './useCamera'
import type { SceneEntities } from './useSceneEntities'
import type { SceneAnimation } from './useActorAnimation'

export function useActionMarks(game: SceneGame, camera: SceneCamera, entities: SceneEntities, animation: SceneAnimation) {
  const { view, frame, selfWorld } = camera
  const { people, afar, laidMarks } = entities
  const { mountId, wornTitle } = animation
const selfWatch = new MarkWatch()
const peerWatches = new Map<string, MarkWatch>()
const [selfRecency, setSelfRecency] = useState(() => new Map<string, number>())
const [peerRecency, setPeerRecency] = useState<Record<string, Map<string, number>>>({})
const selfStamp = JSON.stringify(game.snap?.self ?? null)
useEffect(() => {
  const actor = game.snap?.self
  setSelfRecency(new Map(selfWatch.observe((actor ?? {}) as Record<string, unknown>)))
}, [selfStamp])
const peopleStamp = JSON.stringify(people)
useEffect(() => {
  const list = people
  const next: Record<string, Map<string, number>> = {}
  const seen = new Set<string>()
  for (const person of list) {
    const id = String(person.id)
    seen.add(id)
    let markWatch = peerWatches.get(id)
    if (!markWatch) {
      markWatch = new MarkWatch()
      peerWatches.set(id, markWatch)
    }
    next[id] = new Map(markWatch.observe(person as Record<string, unknown>))
  }
  for (const id of [...peerWatches.keys()]) {
    if (!seen.has(id)) peerWatches.delete(id)
  }
  setPeerRecency(next)
}, [peopleStamp])
const afarStamp = JSON.stringify(afar)
useEffect(() => {
  const list = afar
  setPeerRecency((prev) => {
    const next = { ...prev }
    for (const mark of list) {
      if (mark.kind !== 'player') continue
      const id = 'afar:' + String(mark.id)
      let markWatch = peerWatches.get(id)
      if (!markWatch) {
        markWatch = new MarkWatch()
        peerWatches.set(id, markWatch)
      }
      next[id] = new Map(markWatch.observe(mark as Record<string, unknown>))
    }
    return next
  })
}, [afarStamp])

function packMarks(actor: Record<string, unknown> | null | undefined, recency?: Map<string, number> | null) {
  return pickVisibleMarks(marksFromActor(actor), recency)
}
function layoutForActor(actorX: number, actorY: number, slotCount: number, mounted: boolean, titled: boolean): MarkLayout {
  const box = estimateActorBox({ actorX, actorY, mounted, titled })
  return layoutActionMarks({
    sceneW: view.w,
    sceneH: view.h,
    actorX,
    actorY,
    nameplateTop: box.nameplateTop,
    nameplateBottom: box.nameplateBottom,
    figureBottom: box.figureBottom,
    slotCount,
  })
}

const selfMarkPack = (packMarks((game.snap?.self ?? {}) as Record<string, unknown>, selfRecency))
const selfMarkLayout = (() => {
  const point = worldToScreen(frame, selfWorld.x, selfWorld.y)
  const slots = selfMarkPack.shown.length + (selfMarkPack.extra ? 1 : 0)
  return layoutForActor(point.x, point.y, slots, !!mountId, !!wornTitle)
})()
const selfMarkLift = (markStackLift(selfMarkLayout))
const peerMarkPacks = (() => {
  const out: Record<string, { shown: ReturnType<typeof packMarks>['shown']; extra: number; layout: MarkLayout; lift: number }> = {}
  for (const spot of laidMarks) {
    if (spot.kind !== 'player') continue
    const recency = peerRecency[String(spot.id)] || peerRecency[spot.key]
    const pack = packMarks(spot as unknown as Record<string, unknown>, recency)
    const slots = pack.shown.length + (pack.extra ? 1 : 0)
    const layout = layoutForActor(spot.x, spot.y, slots, !!spot.mount, !!spot.title)
    out[spot.key] = { shown: pack.shown, extra: pack.extra, layout, lift: markStackLift(layout) }
  }
  return out
})()
function peerMarks(key: string) {
  return peerMarkPacks[key] ?? { shown: [], extra: 0, layout: layoutForActor(0, 0, 0, false, false), lift: 0 }
}

  return {
    selfWatch, peerWatches, selfRecency, peerRecency,
    packMarks, layoutForActor, selfMarkPack, selfMarkLayout, selfMarkLift,
    peerMarkPacks, peerMarks,
  }
}
