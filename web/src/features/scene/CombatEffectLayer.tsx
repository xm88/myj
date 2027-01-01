/** 地图上已有的落点和战斗飘字。不包含战斗界面。 */

import type { CSSProperties } from 'react'
import { ActorActionMarks } from '../../components/ActorActionMarks'
import { ActorFigure } from '../../components/ActorFigure'
import { MountGlyph } from '../../components/MountGlyph'
import { mapThumb } from '../../game/art'
import { lookForPet } from '../../game/look'
import type { SceneBoardModel } from './useSceneBoard'


export function CombatEffectLayer({ scene }: { scene: SceneBoardModel }) {
  const { game, boardBox, view, clickFx, casting, timers, mapId, map, self, pet, hpPct, hpHurt, mpPct, expPct, periodId, weatherId, moteKind, chunks, hereChunk, townKind, townDawn, season, lakeLamps, townLamps, selfWorld, facing, walking, veilKey, frame, drawChunks, chunkBox, worldOf, onScreen, monsters, afar, people, stalls, packs, guide, guideKey, dyeRows, sashRows, selfSash, selfLook, selfEmote, selfTea, selfQin, selfBoard, selfEave, selfSweep, selfLinen, selfWell, selfSlip, selfScent, selfBell, selfOffer, selfGreet, selfSoil, selfTwig, selfLeaf, selfPlot, selfInk, selfSheet, selfDesk, selfSay, selfWood, selfBowl, selfSoot, selfKin, selfHay, selfMash, selfTrough, selfOat, selfGrind, selfSieve, selfQuern, selfMill, selfNeedle, selfMotif, selfFrame, selfLoom, selfBlank, selfGlaze, selfWheel, selfKiln, selfBrew, selfPair, selfAnvil, selfGilt, selfSeat, selfDrill, selfErrand, selfLift, selfFace, selfReel, selfKite, selfGaze, selfChart, selfWipe, selfStar, selfWarm, selfMug, selfSlab, selfWine, selfSpread, selfVane, selfSwish, selfFan, selfArrange, selfBloom, selfVase, selfFlora, selfHoist, selfCanopy, selfWhisk, selfParasol, selfSteam, selfCake, selfTray, selfPastry, selfPaint, selfCandy, selfPlank, selfSugar, selfBraid, selfCord, selfFray, selfKnot, townBirds, porchPin, stepPorch, townMarks, yardSweeps, yardLinens, yardPapers, yardPins, stepYard, nicheSticks, nichePlates, nichePins, stepNiche, bedMounds, bedTwigs, bedPins, stepBed, hallInks, hallSheets, hallPins, hallDesk, stepHall, stoveWoods, stoveBowls, stovePins, stoveSoot, stepStove, cribHays, cribMashes, cribPins, cribTrough, stepCrib, millGrinds, millSieves, millPins, millStone, stepMill, loomNeedles, loomMotifs, loomPins, loomFrame, stepLoom, kilnBlanks, kilnGlazes, kilnPins, kilnWheel, stepKiln, ridgeBrews, ridgeNests, ridgePins, ridgeAnvil, stepRidge, schoolSeats, schoolDrills, schoolPins, schoolMat, stepSchool, kiteLifts, kiteFaces, kitePins, kiteReel, stepKite, starGazes, starCharts, starPins, starDeck, stepStar, wineWarms, wineMugs, winePins, wineDeck, stepWine, fanSpreads, fanVanes, fanPins, fanDeck, stepFan, floraArranges, floraBlooms, floraPins, floraDeck, stepFlora, parasolHoists, parasolCanopies, parasolPins, parasolDeck, stepParasol, pastrySteams, pastryCakes, pastryPins, pastryDeck, stepPastry, sugarPaints, sugarCandies, sugarPins, sugarDeck, stepSugar, knotBraids, knotCords, knotPins, knotDeck, stepKnot, bedPin, nichePin, birdPin, selfTrail, emoteLabel, mountId, wornTitle, selfWatch, peerWatches, selfRecency, peerRecency, packMarks, layoutForActor, selfMarkPack, selfMarkLayout, selfMarkLift, peerMarkPacks, peerMarks, gait, tintOf, actorLook, actorFace, actorStep, figured, configOf, roleBadge, shortTitle, plateBadge, spots, laidMarks, laid, at, markOf, hereId, dest, mini, mm, servicePanels, pins, land, pinWorld, openSpot, follow, walkToLeader, gateHint, walk, floats, profile } = scene
  return (
    <>
    {dest ? (<div className="pin dest" style={pinWorld(dest.x, dest.y)}>去</div>) : null}
    {floats.map((hit) => (<span className={['float', [(hit.crit ? 'crit' : ''), (hit.kind === 'heal' ? 'heal' : ''), (hit.kind === 'miss' || hit.kind === 'text' ? 'miss' : ''), (hit.guarded ? 'guarded' : '')].filter(Boolean).join(' ')].filter(Boolean).join(' ')} style={pinWorld(hit.wx, hit.wy)} key={hit.id}>{hit.text}</span>))}
    </>
  )
}
