/** 自己和旁边的旅人。 */

import type { CSSProperties } from 'react'
import { ActorActionMarks } from '../../components/ActorActionMarks'
import { ActorFigure } from '../../components/ActorFigure'
import { MountGlyph } from '../../components/MountGlyph'
import { mapThumb } from '../../game/art'
import { lookForPet } from '../../game/look'
import type { SceneBoardModel } from './useSceneBoard'


export function PlayerLayer({ scene }: { scene: SceneBoardModel }) {
  const { game, boardBox, view, clickFx, casting, timers, mapId, map, self, pet, hpPct, hpHurt, mpPct, expPct, periodId, weatherId, moteKind, chunks, hereChunk, townKind, townDawn, season, lakeLamps, townLamps, selfWorld, facing, walking, veilKey, frame, drawChunks, chunkBox, worldOf, onScreen, monsters, afar, people, stalls, packs, guide, guideKey, dyeRows, sashRows, selfSash, selfLook, selfEmote, selfTea, selfQin, selfBoard, selfEave, selfSweep, selfLinen, selfWell, selfSlip, selfScent, selfBell, selfOffer, selfGreet, selfSoil, selfTwig, selfLeaf, selfPlot, selfInk, selfSheet, selfDesk, selfSay, selfWood, selfBowl, selfSoot, selfKin, selfHay, selfMash, selfTrough, selfOat, selfGrind, selfSieve, selfQuern, selfMill, selfNeedle, selfMotif, selfFrame, selfLoom, selfBlank, selfGlaze, selfWheel, selfKiln, selfBrew, selfPair, selfAnvil, selfGilt, selfSeat, selfDrill, selfErrand, selfLift, selfFace, selfReel, selfKite, selfGaze, selfChart, selfWipe, selfStar, selfWarm, selfMug, selfSlab, selfWine, selfSpread, selfVane, selfSwish, selfFan, selfArrange, selfBloom, selfVase, selfFlora, selfHoist, selfCanopy, selfWhisk, selfParasol, selfSteam, selfCake, selfTray, selfPastry, selfPaint, selfCandy, selfPlank, selfSugar, selfBraid, selfCord, selfFray, selfKnot, townBirds, porchPin, stepPorch, townMarks, yardSweeps, yardLinens, yardPapers, yardPins, stepYard, nicheSticks, nichePlates, nichePins, stepNiche, bedMounds, bedTwigs, bedPins, stepBed, hallInks, hallSheets, hallPins, hallDesk, stepHall, stoveWoods, stoveBowls, stovePins, stoveSoot, stepStove, cribHays, cribMashes, cribPins, cribTrough, stepCrib, millGrinds, millSieves, millPins, millStone, stepMill, loomNeedles, loomMotifs, loomPins, loomFrame, stepLoom, kilnBlanks, kilnGlazes, kilnPins, kilnWheel, stepKiln, ridgeBrews, ridgeNests, ridgePins, ridgeAnvil, stepRidge, schoolSeats, schoolDrills, schoolPins, schoolMat, stepSchool, kiteLifts, kiteFaces, kitePins, kiteReel, stepKite, starGazes, starCharts, starPins, starDeck, stepStar, wineWarms, wineMugs, winePins, wineDeck, stepWine, fanSpreads, fanVanes, fanPins, fanDeck, stepFan, floraArranges, floraBlooms, floraPins, floraDeck, stepFlora, parasolHoists, parasolCanopies, parasolPins, parasolDeck, stepParasol, pastrySteams, pastryCakes, pastryPins, pastryDeck, stepPastry, sugarPaints, sugarCandies, sugarPins, sugarDeck, stepSugar, knotBraids, knotCords, knotPins, knotDeck, stepKnot, bedPin, nichePin, birdPin, selfTrail, emoteLabel, mountId, wornTitle, selfWatch, peerWatches, selfRecency, peerRecency, packMarks, layoutForActor, selfMarkPack, selfMarkLayout, selfMarkLift, peerMarkPacks, peerMarks, gait, tintOf, actorLook, actorFace, actorStep, figured, configOf, roleBadge, shortTitle, plateBadge, spots, laidMarks, laid, at, markOf, hereId, dest, mini, mm, servicePanels, pins, land, pinWorld, openSpot, follow, walkToLeader, gateHint, walk, floats, profile } = scene
  return (
    <>
    <div className={['pin you', [(walking ? 'step' : ''), (casting ? 'cast' : ''), (!!mountId ? 'mounted' : '')].filter(Boolean).join(' ')].filter(Boolean).join(' ')} style={{ ...pinWorld(selfWorld.x, selfWorld.y), ['--mark-stack' as string]: selfMarkLift + 'px' } as React.CSSProperties}>
      {selfEmote && emoteLabel(selfEmote) ? (<span className="emote-bubble">{emoteLabel(selfEmote)}</span>) : null}
      {selfTea ? (<span className="emote-bubble tea-mark">{selfTea}</span>) : null}
      {selfQin === '琴' ? (<span className="qin-notes" aria-hidden="true"><i /><i /><i /></span>) : null}
      {selfEave ? (<span className="eave-hem" aria-hidden="true"><i /></span>) : null}
      {wornTitle ? (<span className="plate-title">{wornTitle}</span>) : null}
      <span className="plate-line"><em className="badge">{profile?.level}</em><span>你</span>{selfTrail ? (<small className="trail-pip">{selfTrail}</small>) : null}</span>
      <span className={['ride', [(!!mountId ? 'on' : ''), (!!selfEmote ? ('emote-' + selfEmote) : ''), (selfGreet === '安' ? 'niche-bow' : ''), (selfPlot === '圃' ? 'bed-lean' : ''), (selfSay === '句' ? 'hall-nod' : ''), (selfKin === '火' ? 'stove-bow' : ''), (selfOat === '秣' ? 'crib-dip' : ''), (selfMill === '碾' ? 'mill-lean' : ''), (selfLoom === '绣' ? 'loom-tilt' : ''), (selfKiln === '窑' ? 'kiln-brace' : ''), (selfGilt === '金' ? 'ridge-lean' : ''), (selfSeat === '师' ? 'school-bow' : ''), (selfKite === '翔' ? 'kite-gaze' : ''), (selfStar === '星' ? 'star-look' : ''), (selfWine === '酒' ? 'wine-sip' : ''), (selfFan === '扇' ? 'fan-wave' : ''), (selfFlora === '问' ? 'flora-lean' : ''), (selfParasol === '问' ? 'parasol-tilt' : ''), (selfPastry === '问' ? 'pastry-lean' : ''), (selfSugar === '问' ? 'sugar-lean' : ''), (selfKnot === '问' ? 'knot-lean' : '')].filter(Boolean).join(' ')].filter(Boolean).join(' ')}>
        {mountId ? (<MountGlyph id={mountId} />) : null}
        <ActorFigure look={selfLook} facing={facing} step={walking} />
      </span>
    </div>
    </>
  )
}
