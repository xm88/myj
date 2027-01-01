/** 时段、天气、镇灯和时令细雨。 */

import type { CSSProperties } from 'react'
import { ActorActionMarks } from '../../components/ActorActionMarks'
import { ActorFigure } from '../../components/ActorFigure'
import { MountGlyph } from '../../components/MountGlyph'
import { mapThumb } from '../../game/art'
import { lookForPet } from '../../game/look'
import type { SceneBoardModel } from './useSceneBoard'


export function WeatherLayer({ scene }: { scene: SceneBoardModel }) {
  const { game, boardBox, view, clickFx, casting, timers, mapId, map, self, pet, hpPct, hpHurt, mpPct, expPct, periodId, weatherId, moteKind, chunks, hereChunk, townKind, townDawn, season, lakeLamps, townLamps, selfWorld, facing, walking, veilKey, frame, drawChunks, chunkBox, worldOf, onScreen, monsters, afar, people, stalls, packs, guide, guideKey, dyeRows, sashRows, selfSash, selfLook, selfEmote, selfTea, selfQin, selfBoard, selfEave, selfSweep, selfLinen, selfWell, selfSlip, selfScent, selfBell, selfOffer, selfGreet, selfSoil, selfTwig, selfLeaf, selfPlot, selfInk, selfSheet, selfDesk, selfSay, selfWood, selfBowl, selfSoot, selfKin, selfHay, selfMash, selfTrough, selfOat, selfGrind, selfSieve, selfQuern, selfMill, selfNeedle, selfMotif, selfFrame, selfLoom, selfBlank, selfGlaze, selfWheel, selfKiln, selfBrew, selfPair, selfAnvil, selfGilt, selfSeat, selfDrill, selfErrand, selfLift, selfFace, selfReel, selfKite, selfGaze, selfChart, selfWipe, selfStar, selfWarm, selfMug, selfSlab, selfWine, selfSpread, selfVane, selfSwish, selfFan, selfArrange, selfBloom, selfVase, selfFlora, selfHoist, selfCanopy, selfWhisk, selfParasol, selfSteam, selfCake, selfTray, selfPastry, selfPaint, selfCandy, selfPlank, selfSugar, selfBraid, selfCord, selfFray, selfKnot, townBirds, porchPin, stepPorch, townMarks, yardSweeps, yardLinens, yardPapers, yardPins, stepYard, nicheSticks, nichePlates, nichePins, stepNiche, bedMounds, bedTwigs, bedPins, stepBed, hallInks, hallSheets, hallPins, hallDesk, stepHall, stoveWoods, stoveBowls, stovePins, stoveSoot, stepStove, cribHays, cribMashes, cribPins, cribTrough, stepCrib, millGrinds, millSieves, millPins, millStone, stepMill, loomNeedles, loomMotifs, loomPins, loomFrame, stepLoom, kilnBlanks, kilnGlazes, kilnPins, kilnWheel, stepKiln, ridgeBrews, ridgeNests, ridgePins, ridgeAnvil, stepRidge, schoolSeats, schoolDrills, schoolPins, schoolMat, stepSchool, kiteLifts, kiteFaces, kitePins, kiteReel, stepKite, starGazes, starCharts, starPins, starDeck, stepStar, wineWarms, wineMugs, winePins, wineDeck, stepWine, fanSpreads, fanVanes, fanPins, fanDeck, stepFan, floraArranges, floraBlooms, floraPins, floraDeck, stepFlora, parasolHoists, parasolCanopies, parasolPins, parasolDeck, stepParasol, pastrySteams, pastryCakes, pastryPins, pastryDeck, stepPastry, sugarPaints, sugarCandies, sugarPins, sugarDeck, stepSugar, knotBraids, knotCords, knotPins, knotDeck, stepKnot, bedPin, nichePin, birdPin, selfTrail, emoteLabel, mountId, wornTitle, selfWatch, peerWatches, selfRecency, peerRecency, packMarks, layoutForActor, selfMarkPack, selfMarkLayout, selfMarkLift, peerMarkPacks, peerMarks, gait, tintOf, actorLook, actorFace, actorStep, figured, configOf, roleBadge, shortTitle, plateBadge, spots, laidMarks, laid, at, markOf, hereId, dest, mini, mm, servicePanels, pins, land, pinWorld, openSpot, follow, walkToLeader, gateHint, walk, floats, profile } = scene
  return (
    <>
    <div className={['atmo', [('atmo-' + periodId), (weatherId === 'clear' ? '' : 'sky-' + weatherId)].filter(Boolean).join(' ')].filter(Boolean).join(' ')} />
    {townDawn ? (<div className="town-glow glow-morning" aria-hidden="true" />) : null}
    {townLamps.length ? (<div className={['town-glow', 'glow-' + periodId].filter(Boolean).join(' ')} aria-hidden="true">
      {townLamps.map((lamp, index) => (<i style={{ left: lamp.left, top: lamp.top }} key={index} />))}
    </div>) : null}
    {moteKind ? (<div className={['motes', moteKind].filter(Boolean).join(' ')} aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => i + 1).map((n) => (<i style={{ left: ((n * 7.1) % 100) + '%', animationDelay: (n * 0.17) + 's' }} key={n} />))}
    </div>) : null}
    {season ? (<div className={['season-veil', 'veil-' + season.id].filter(Boolean).join(' ')} aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => i + 1).map((n) => (<i style={{ left: ((n * 5.7) % 100) + '%', animationDelay: (n * 0.11) + 's', animationDuration: (1.5 + (n % 5) * 0.16) + 's' }} key={n} />))}
    </div>) : null}
    {lakeLamps.map((lamp) => (<div className="lake-lamp" style={pinWorld(lamp.wx, lamp.wy)} title={lamp.name} key={lamp.key}>
      <i />
    </div>))}
    </>
  )
}
