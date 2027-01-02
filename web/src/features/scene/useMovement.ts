/** 点地走路、点选互动和镇上小事。 */

import { useEffect, useState, type MouseEvent as ReactMouseEvent, type RefObject } from 'react'
import { chunkAt, screenToWorld } from '../../game/camera'
import { townBag, type SceneGame, type SceneTimers, type Spot } from './sceneShared'
import type { SceneCamera } from './useCamera'
import type { SceneEntities } from './useSceneEntities'

export function useMovement(
  game: SceneGame,
  camera: SceneCamera,
  entities: SceneEntities,
  boardBox: RefObject<HTMLDivElement | null>,
  timers: SceneTimers,
) {
  const { mapId, chunks, hereChunk, selfWorld, frame } = camera
  const { spots, porchPin } = entities
const [clickFx, setClickFx] = useState<{ x: number; y: number; id: number } | null>(null)
function stepPorch() {
  const pin = porchPin
  if (!pin) return
  if (pin.near) {
    void game.act('/api/eave')
    return
  }
  game.go(pin.x, pin.y)
}

function stepYard(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'sweep') {
    void game.act('/api/sweep')
    return
  }
  if (pin.kind === 'well') {
    void game.act('/api/well')
    return
  }
  if (pin.kind === 'linen') {
    void game.act('/api/linen', { id: 'plain' })
    return
  }
  void game.act('/api/slip', { id: 'open' })
}

function stepNiche(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'scent') {
    void game.act('/api/scent', { id: 'plain' })
    return
  }
  if (pin.kind === 'bell') {
    void game.act('/api/bell')
    return
  }
  if (pin.kind === 'offer') {
    void game.act('/api/offer', { id: 'plum' })
    return
  }
  void game.act('/api/greet', { id: 'still' })
}

function stepBed(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'soil') {
    void game.act('/api/soil')
    return
  }
  if (pin.kind === 'twig') {
    void game.act('/api/twig', { id: 'rush' })
    return
  }
  if (pin.kind === 'leaf') {
    void game.act('/api/leaf')
    return
  }
  void game.act('/api/bed', { id: 'still' })
}

function stepHall(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'ink') {
    void game.act('/api/ink')
    return
  }
  if (pin.kind === 'sheet') {
    void game.act('/api/sheet', { id: 'bare' })
    return
  }
  if (pin.kind === 'desk') {
    void game.act('/api/desk')
    return
  }
  void game.act('/api/say', { id: 'still' })
}

function stepStove(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'wood') {
    void game.act('/api/wood')
    return
  }
  if (pin.kind === 'bowl') {
    void game.act('/api/bowl', { id: 'clear' })
    return
  }
  if (pin.kind === 'soot') {
    void game.act('/api/soot')
    return
  }
  void game.act('/api/stove', { id: 'still' })
}

function stepCrib(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'hay') {
    void game.act('/api/hay')
    return
  }
  if (pin.kind === 'mash') {
    void game.act('/api/mash', { id: 'dry' })
    return
  }
  if (pin.kind === 'trough') {
    void game.act('/api/trough')
    return
  }
  void game.act('/api/oat', { id: 'still' })
}

function stepMill(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'grind') {
    void game.act('/api/grind')
    return
  }
  if (pin.kind === 'sieve') {
    void game.act('/api/sieve', { id: 'qiao' })
    return
  }
  if (pin.kind === 'quern') {
    void game.act('/api/quern')
    return
  }
  void game.act('/api/mill', { id: 'still' })
}

function stepLoom(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'needle') {
    void game.act('/api/needle')
    return
  }
  if (pin.kind === 'motif') {
    void game.act('/api/motif', { id: 'yun' })
    return
  }
  if (pin.kind === 'frame') {
    void game.act('/api/frame')
    return
  }
  void game.act('/api/loom', { id: 'still' })
}

function stepKiln(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'blank') {
    void game.act('/api/blank')
    return
  }
  if (pin.kind === 'glaze') {
    void game.act('/api/glaze', { id: 'qing' })
    return
  }
  if (pin.kind === 'wheel') {
    void game.act('/api/wheel')
    return
  }
  void game.act('/api/kiln', { id: 'still' })
}

function stepRidge(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'brew') {
    void game.act('/api/brew')
    return
  }
  if (pin.kind === 'pair') {
    void game.act('/api/pair', { id: 'beside' })
    return
  }
  if (pin.kind === 'anvil') {
    void game.act('/api/anvil')
    return
  }
  void game.act('/api/gilt', { id: 'still' })
}

function stepSchool(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'seat') {
    void game.act('/api/seat')
    return
  }
  if (pin.kind === 'drill') {
    void game.act('/api/drill', { id: 'breath' })
    return
  }
  const errand = townBag(game.profile, 'school')?.errand
  if (!errand?.today) {
    void game.act('/api/errand', { id: 'sweep', act: 'take' })
    return
  }
  void game.act('/api/errand', { id: errand.id || 'sweep', act: 'hand' })
}

function stepKite(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'lift') {
    void game.act('/api/lift')
    return
  }
  if (pin.kind === 'face') {
    void game.act('/api/face', { id: 'yan' })
    return
  }
  if (pin.kind === 'reel') {
    void game.act('/api/reel')
    return
  }
  void game.act('/api/kite', { id: 'still' })
}

function stepStar(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'gaze') {
    void game.act('/api/gaze')
    return
  }
  if (pin.kind === 'chart') {
    void game.act('/api/chart', { id: 'sparse' })
    return
  }
  if (pin.kind === 'wipe') {
    void game.act('/api/wipe')
    return
  }
  void game.act('/api/star', { id: 'still' })
}

function stepWine(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'warm') {
    void game.act('/api/warm')
    return
  }
  if (pin.kind === 'mug') {
    void game.act('/api/mug', { id: 'clay' })
    return
  }
  if (pin.kind === 'slab') {
    void game.act('/api/slab')
    return
  }
  void game.act('/api/wine', { id: 'still' })
}

function stepFan(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'spread') {
    void game.act('/api/spread')
    return
  }
  if (pin.kind === 'vane') {
    void game.act('/api/vane', { id: 'bamboo' })
    return
  }
  if (pin.kind === 'swish') {
    void game.act('/api/swish')
    return
  }
  void game.act('/api/fan', { id: 'still' })
}

function stepFlora(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'arrange') {
    void game.act('/api/arrange')
    return
  }
  if (pin.kind === 'bloom') {
    void game.act('/api/bloom', { id: 'orchid' })
    return
  }
  if (pin.kind === 'vase') {
    void game.act('/api/vase')
    return
  }
  void game.act('/api/flora', { id: 'still' })
}

function stepParasol(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'hoist') {
    void game.act('/api/hoist')
    return
  }
  if (pin.kind === 'canopy') {
    void game.act('/api/canopy', { id: 'oil' })
    return
  }
  if (pin.kind === 'whisk') {
    void game.act('/api/whisk')
    return
  }
  void game.act('/api/parasol', { id: 'still' })
}

function stepPastry(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'steam') {
    void game.act('/api/steam')
    return
  }
  if (pin.kind === 'cake') {
    void game.act('/api/cake', { id: 'sugar' })
    return
  }
  if (pin.kind === 'tray') {
    void game.act('/api/tray')
    return
  }
  void game.act('/api/pastry', { id: 'still' })
}

function stepSugar(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'paint') {
    void game.act('/api/paint')
    return
  }
  if (pin.kind === 'candy') {
    void game.act('/api/candy', { id: 'dragon' })
    return
  }
  if (pin.kind === 'plank') {
    void game.act('/api/plank')
    return
  }
  void game.act('/api/sugar', { id: 'still' })
}

function stepKnot(pin: { kind: string; near: boolean; x: number; y: number }) {
  if (!pin.near) {
    game.go(pin.x, pin.y)
    return
  }
  if (pin.kind === 'braid') {
    void game.act('/api/braid')
    return
  }
  if (pin.kind === 'cord') {
    void game.act('/api/cord', { id: 'panchang' })
    return
  }
  if (pin.kind === 'fray') {
    void game.act('/api/fray')
    return
  }
  void game.act('/api/knot', { id: 'still' })
}

const hereId = (() => {
  let best = ''
  let bestDistance = 90
  for (const spot of spots) {
    if (spot.kind === 'pack' || spot.kind === 'player' || spot.kind === 'stall' || spot.kind === 'monster') continue
    const distance = Math.hypot(spot.wx - selfWorld.x, spot.wy - selfWorld.y)
    if (distance < bestDistance) {
      bestDistance = distance
      best = spot.key
    }
  }
  return best
})()
const dest = (() => {
  const intent = game.intent
  if (!intent || intent.kind !== 'move') return null
  if (intent.worldX != null && intent.worldY != null && intent.mapId && intent.mapId !== mapId) return { x: intent.worldX, y: intent.worldY }
  const origin = hereChunk
  if (!origin) return null
  return { x: origin.originX + intent.x, y: origin.originY + intent.y }
})()

function openSpot(spot: Spot) {
  const here = spot.mapId === mapId
  if (spot.kind === 'portal' || spot.kind === 'node' || spot.kind === 'npc') {
    if (here) game.go(spot.x, spot.y, 'interact', spot.focus)
    else game.goAcross(spot.wx, spot.wy, spot.mapId, 'interact', spot.focus)
    return
  }
  if (spot.kind === 'pack' || spot.kind === 'monster') {
    if (spot.id) game.fight(spot.id)
    return
  }
  if (spot.kind === 'player') {
    game.callName = spot.name
    void game.act('/api/trade/invite', { name: spot.name })
    return
  }
  if (spot.kind === 'stall') {
    game.stallFocus = spot.stallId || ''
    game.panel = 'stall'
  }
}

/** 队员看见队长的方向。朝队长走用原来的点地，不改步速。 */
const follow = (game.snap?.follow ?? null)

function walkToLeader() {
  const hint = follow
  if (!hint || hint.lead || !hint.same || !hint.far) return
  game.go(Number(hint.x), Number(hint.y))
}

/** 靠近本图的门时提示下一片。再近一点就改成按键提示。 */
const gateHint = (() => {
  let best: Spot | null = null
  let bestDistance = 220
  for (const spot of spots) {
    if (spot.kind !== 'portal' || spot.mapId !== mapId) continue
    const distance = Math.hypot(spot.wx - selfWorld.x, spot.wy - selfWorld.y)
    if (distance < bestDistance) {
      bestDistance = distance
      best = spot
    }
  }
  if (!best) return null
  return { name: best.name, close: bestDistance < 96 }
})()

function walk(ev: ReactMouseEvent) {
  const target = ev.target as HTMLElement | null
  if (target?.closest('button')) return
  const el = boardBox.current
  if (!el || !chunks.length) return
  const box = el.getBoundingClientRect()
  const localX = ev.clientX - box.left
  const localY = ev.clientY - box.top
  const world = screenToWorld(frame, localX, localY)
  const chunk = chunkAt(chunks, world.x, world.y, mapId)
  if (!chunk) return
  setClickFx({ x: localX, y: localY, id: Date.now() })
  window.clearTimeout(timers.clickTimer)
  timers.clickTimer = window.setTimeout(() => {
    setClickFx(null)
  }, 460)
  if (chunk.id === mapId) game.go(world.x - chunk.originX, world.y - chunk.originY)
  else game.goAcross(world.x, world.y, chunk.id)
}

  useEffect(() => () => {
    window.clearTimeout(timers.clickTimer)
  }, [timers])
  return {
    clickFx, stepPorch, stepYard, stepNiche, stepBed, stepHall, stepStove, stepCrib,
    stepMill, stepLoom, stepKiln, stepRidge, stepSchool, stepKite, stepStar, stepWine,
    stepFan, stepFlora, stepParasol, stepPastry, stepSugar, stepKnot,
    hereId, dest, follow, walkToLeader, gateHint, walk, openSpot,
  }
}
