/** 自己的朝向、出手闪光、换图薄雾，以及别人和怪物的步态。 */

import { useEffect, useRef, useState } from 'react'
import { lookForMonster, lookForNpc, lookForSelf, lookForTraveler, paletteOf, sashOf, type Face } from '../../game/look'
import { useGait } from '../../game/motion'
import type { SceneGame, SceneTimers, Spot } from './sceneShared'
import type { SceneCamera } from './useCamera'
import type { SceneEntities } from './useSceneEntities'

export function useActorAnimation(game: SceneGame, camera: SceneCamera, entities: SceneEntities, timers: SceneTimers) {
  const { mapId, selfWorld } = camera
  const { packs, people } = entities
const [casting, setCasting] = useState(false)
useEffect(() => {
  const n = game.castSeq
  if (!n) return
  setCasting(true)
  window.clearTimeout(timers.castFxTimer)
  timers.castFxTimer = window.setTimeout(() => {
    setCasting(false)
  }, 520)
}, [game.castSeq])
const [facing, setFacing] = useState<Face>('down')
const walking = (() => {
  const kind = game.intent?.kind
  return kind === 'move' || kind === 'fight' || kind === 'capture'
})()
const [veilKey, setVeilKey] = useState(0)
/* timers.veilTimer lives on timers */
const facingStamp = `${Math.round(selfWorld.x * 10)}:${Math.round(selfWorld.y * 10)}`
const facingPrev = useRef<string | undefined>(undefined)
useEffect(() => {
  const next = facingStamp
  const prev = facingPrev.current
  facingPrev.current = next
  if (!prev) return
  const [x, y] = next.split(':').map(Number)
  const [px, py] = prev.split(':').map(Number)
  const dx = x - px
  const dy = y - py
  if (Math.abs(dx) + Math.abs(dy) < 3) return
  setFacing(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'))
}, [facingStamp])
const mapPrev = useRef<string | undefined>(undefined)
useEffect(() => {
  const next = mapId
  const prev = mapPrev.current
  mapPrev.current = next
  if (!prev || next === prev) return
  setVeilKey(Date.now())
  window.clearTimeout(timers.veilTimer)
  timers.veilTimer = window.setTimeout(() => {
    setVeilKey(0)
  }, 700)
}, [mapId])
const dyeRows = ((game.config?.dyes ?? game.profile?.dyes ?? []) as { id?: string; coat?: string; trim?: string; hair?: string }[])
const sashRows = ((game.config?.sashes ?? game.profile?.sashes ?? []) as { id?: string; color?: string }[])
const selfSash = (sashOf(String(game.snap?.self?.sash || game.profile?.sash || ''), sashRows))
const selfLook = (lookForSelf(game.profile?.weaponType, paletteOf(String(game.snap?.self?.dye || game.profile?.dye || ''), dyeRows), selfSash))
const selfEmote = (String(game.snap?.self?.emote || ''))
const selfTea = (String(game.snap?.self?.tea || ''))
const selfQin = (String(game.snap?.self?.qin || ''))
const selfBoard = (String(game.snap?.self?.board || ''))
const selfEave = (String(game.snap?.self?.eave || ''))
const selfSweep = (String(game.snap?.self?.sweep || ''))
const selfLinen = (String(game.snap?.self?.linen || ''))
const selfWell = (String(game.snap?.self?.well || ''))
const selfSlip = (String(game.snap?.self?.slip || ''))
const selfScent = (String(game.snap?.self?.scent || ''))
const selfBell = (String(game.snap?.self?.bell || ''))
const selfOffer = (String(game.snap?.self?.offer || ''))
const selfGreet = (String(game.snap?.self?.greet || ''))
const selfSoil = (String(game.snap?.self?.soil || ''))
const selfTwig = (String(game.snap?.self?.twig || ''))
const selfLeaf = (String(game.snap?.self?.leaf || ''))
const selfPlot = (String(game.snap?.self?.plot || ''))
const selfInk = (String(game.snap?.self?.ink || ''))
const selfSheet = (String(game.snap?.self?.sheet || ''))
const selfDesk = (String(game.snap?.self?.desk || ''))
const selfSay = (String(game.snap?.self?.say || ''))
const selfWood = (String(game.snap?.self?.wood || ''))
const selfBowl = (String(game.snap?.self?.bowl || ''))
const selfSoot = (String(game.snap?.self?.soot || ''))
const selfKin = (String(game.snap?.self?.kin || ''))
const selfHay = (String(game.snap?.self?.hay || ''))
const selfMash = (String(game.snap?.self?.mash || ''))
const selfTrough = (String(game.snap?.self?.trough || ''))
const selfOat = (String(game.snap?.self?.oat || ''))
const selfGrind = (String(game.snap?.self?.grind || ''))
const selfSieve = (String(game.snap?.self?.sieve || ''))
const selfQuern = (String(game.snap?.self?.quern || ''))
const selfMill = (String(game.snap?.self?.mill || ''))
const selfNeedle = (String(game.snap?.self?.needle || ''))
const selfMotif = (String(game.snap?.self?.motif || ''))
const selfFrame = (String(game.snap?.self?.frame || ''))
const selfLoom = (String(game.snap?.self?.loom || ''))
const selfBlank = (String(game.snap?.self?.blank || ''))
const selfGlaze = (String(game.snap?.self?.glaze || ''))
const selfWheel = (String(game.snap?.self?.wheel || ''))
const selfKiln = (String(game.snap?.self?.kiln || ''))
const selfBrew = (String(game.snap?.self?.brew || ''))
const selfPair = (String(game.snap?.self?.pair || ''))
const selfAnvil = (String(game.snap?.self?.anvil || ''))
const selfGilt = (String(game.snap?.self?.gilt || ''))
const selfSeat = (String(game.snap?.self?.seat || ''))
const selfDrill = (String(game.snap?.self?.drill || ''))
const selfErrand = (String(game.snap?.self?.errand || ''))
const selfLift = (String(game.snap?.self?.lift || ''))
const selfFace = (String(game.snap?.self?.face || ''))
const selfReel = (String(game.snap?.self?.reel || ''))
const selfKite = (String(game.snap?.self?.kite || ''))
const selfGaze = (String(game.snap?.self?.gaze || ''))
const selfChart = (String(game.snap?.self?.chart || ''))
const selfWipe = (String(game.snap?.self?.wipe || ''))
const selfStar = (String(game.snap?.self?.star || ''))
const selfWarm = (String(game.snap?.self?.warm || ''))
const selfMug = (String(game.snap?.self?.mug || ''))
const selfSlab = (String(game.snap?.self?.slab || ''))
const selfWine = (String(game.snap?.self?.wine || ''))
const selfSpread = (String(game.snap?.self?.spread || ''))
const selfVane = (String(game.snap?.self?.vane || ''))
const selfSwish = (String(game.snap?.self?.swish || ''))
const selfFan = (String(game.snap?.self?.fan || ''))
const selfArrange = (String(game.snap?.self?.arrange || ''))
const selfBloom = (String(game.snap?.self?.bloom || ''))
const selfVase = (String(game.snap?.self?.vase || ''))
const selfFlora = (String(game.snap?.self?.flora || ''))
const selfHoist = (String(game.snap?.self?.hoist || ''))
const selfCanopy = (String(game.snap?.self?.canopy || ''))
const selfWhisk = (String(game.snap?.self?.whisk || ''))
const selfParasol = (String(game.snap?.self?.parasol || ''))
const selfSteam = (String(game.snap?.self?.steam || ''))
const selfCake = (String(game.snap?.self?.cake || ''))
const selfTray = (String(game.snap?.self?.tray || ''))
const selfPastry = (String(game.snap?.self?.pastry || ''))
const selfPaint = (String(game.snap?.self?.paint || ''))
const selfCandy = (String(game.snap?.self?.candy || ''))
const selfPlank = (String(game.snap?.self?.plank || ''))
const selfSugar = (String(game.snap?.self?.sugar || ''))
const selfBraid = (String(game.snap?.self?.braid || ''))
const selfCord = (String(game.snap?.self?.cord || ''))
const selfFray = (String(game.snap?.self?.fray || ''))
const selfKnot = (String(game.snap?.self?.knot || ''))
const selfTrail = (String(game.snap?.self?.trail || ''))
const emoteLabel = (id: string) => {
  const row = (game.config?.emotes ?? game.profile?.emotes ?? []).find((item: { id: string; name: string }) => item.id === id)
  return row?.name || ''
}
const mountId = (String(game.snap?.self?.mount || game.profile?.mount || ''))
const wornTitle = (String(game.snap?.self?.title || game.profile?.titleName || ''))
/** 怪物和旁边的旅人走路时换朝向。自己仍看点击后的位移。 */
const gait = useGait(() => {
  const list: { id: string; x: number; y: number }[] = []
  for (const pack of packs) list.push({ id: pack.templateId, x: pack.x, y: pack.y })
  for (const person of people) list.push({ id: String(person.id), x: Number(person.x), y: Number(person.y) })
  return list
}).value
function tintOf(id?: string) {
  if (!id) return undefined
  return game.config?.monsters?.find((item: { id: string; tint?: string }) => item.id === id)?.tint as string | undefined
}
function actorLook(spot: Spot) {
  if (spot.kind === 'npc' && spot.npc) return lookForNpc(spot.npc.id, spot.npc.title, spot.npc.panels)
  if (spot.kind === 'player') return lookForTraveler(spot.id || spot.name, spot.weapon, paletteOf(spot.dye, dyeRows), sashOf(spot.sash, sashRows))
  return lookForMonster(spot.templateId || '', spot.role, tintOf(spot.templateId))
}
function actorFace(spot: Spot): Face {
  const key = spot.kind === 'player' ? spot.id || '' : spot.templateId || spot.key
  return gait[key]?.face || (spot.kind === 'npc' ? 'down' : 'right')
}
function actorStep(spot: Spot) {
  const key = spot.kind === 'player' ? spot.id || '' : spot.templateId || spot.key
  return Boolean(gait[key]?.step)
}

  return {
    casting, facing, walking, veilKey,
    dyeRows, sashRows, selfSash, selfLook,
    selfEmote, selfTea, selfQin, selfBoard, selfEave, selfSweep, selfLinen, selfWell, selfSlip,
    selfScent, selfBell, selfOffer, selfGreet, selfSoil, selfTwig, selfLeaf, selfPlot,
    selfInk, selfSheet, selfDesk, selfSay, selfWood, selfBowl, selfSoot, selfKin,
    selfHay, selfMash, selfTrough, selfOat, selfGrind, selfSieve, selfQuern, selfMill,
    selfNeedle, selfMotif, selfFrame, selfLoom, selfBlank, selfGlaze, selfWheel, selfKiln,
    selfBrew, selfPair, selfAnvil, selfGilt, selfSeat, selfDrill, selfErrand,
    selfLift, selfFace, selfReel, selfKite, selfGaze, selfChart, selfWipe, selfStar,
    selfWarm, selfMug, selfSlab, selfWine, selfSpread, selfVane, selfSwish, selfFan,
    selfArrange, selfBloom, selfVase, selfFlora, selfHoist, selfCanopy, selfWhisk, selfParasol,
    selfSteam, selfCake, selfTray, selfPastry, selfPaint, selfCandy, selfPlank, selfSugar,
    selfBraid, selfCord, selfFray, selfKnot,
    selfTrail, emoteLabel, mountId, wornTitle,
    gait, tintOf, actorLook, actorFace, actorStep,
  }
}

export type SceneAnimation = ReturnType<typeof useActorAnimation>
