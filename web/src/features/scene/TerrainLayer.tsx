/** 地块底图、传送与镇上痕迹。 */
// @ts-nocheck

import type { CSSProperties } from 'react'
import { ActorActionMarks } from '../../components/ActorActionMarks'
import { ActorFigure } from '../../components/ActorFigure'
import { MountGlyph } from '../../components/MountGlyph'
import { mapThumb } from '../../game/art'
import { lookForPet } from '../../game/look'
import type { SceneBoardModel } from './useSceneBoard'


export function TerrainLayer({ scene }: { scene: SceneBoardModel }) {
  const { game, boardBox, view, clickFx, casting, timers, mapId, map, self, pet, hpPct, hpHurt, mpPct, expPct, periodId, weatherId, moteKind, chunks, hereChunk, townKind, townDawn, season, lakeLamps, townLamps, selfWorld, facing, walking, veilKey, frame, drawChunks, chunkBox, worldOf, onScreen, monsters, afar, people, stalls, packs, guide, guideKey, dyeRows, sashRows, selfSash, selfLook, selfEmote, selfTea, selfQin, selfBoard, selfEave, selfSweep, selfLinen, selfWell, selfSlip, selfScent, selfBell, selfOffer, selfGreet, selfSoil, selfTwig, selfLeaf, selfPlot, selfInk, selfSheet, selfDesk, selfSay, selfWood, selfBowl, selfSoot, selfKin, selfHay, selfMash, selfTrough, selfOat, selfGrind, selfSieve, selfQuern, selfMill, selfNeedle, selfMotif, selfFrame, selfLoom, selfBlank, selfGlaze, selfWheel, selfKiln, selfBrew, selfPair, selfAnvil, selfGilt, selfSeat, selfDrill, selfErrand, selfLift, selfFace, selfReel, selfKite, selfGaze, selfChart, selfWipe, selfStar, selfWarm, selfMug, selfSlab, selfWine, selfSpread, selfVane, selfSwish, selfFan, selfArrange, selfBloom, selfVase, selfFlora, selfHoist, selfCanopy, selfWhisk, selfParasol, selfSteam, selfCake, selfTray, selfPastry, selfPaint, selfCandy, selfPlank, selfSugar, selfBraid, selfCord, selfFray, selfKnot, townBirds, porchPin, stepPorch, townMarks, yardSweeps, yardLinens, yardPapers, yardPins, stepYard, nicheSticks, nichePlates, nichePins, stepNiche, bedMounds, bedTwigs, bedPins, stepBed, hallInks, hallSheets, hallPins, hallDesk, stepHall, stoveWoods, stoveBowls, stovePins, stoveSoot, stepStove, cribHays, cribMashes, cribPins, cribTrough, stepCrib, millGrinds, millSieves, millPins, millStone, stepMill, loomNeedles, loomMotifs, loomPins, loomFrame, stepLoom, kilnBlanks, kilnGlazes, kilnPins, kilnWheel, stepKiln, ridgeBrews, ridgeNests, ridgePins, ridgeAnvil, stepRidge, schoolSeats, schoolDrills, schoolPins, schoolMat, stepSchool, kiteLifts, kiteFaces, kitePins, kiteReel, stepKite, starGazes, starCharts, starPins, starDeck, stepStar, wineWarms, wineMugs, winePins, wineDeck, stepWine, fanSpreads, fanVanes, fanPins, fanDeck, stepFan, floraArranges, floraBlooms, floraPins, floraDeck, stepFlora, parasolHoists, parasolCanopies, parasolPins, parasolDeck, stepParasol, pastrySteams, pastryCakes, pastryPins, pastryDeck, stepPastry, sugarPaints, sugarCandies, sugarPins, sugarDeck, stepSugar, knotBraids, knotCords, knotPins, knotDeck, stepKnot, bedPin, nichePin, birdPin, selfTrail, emoteLabel, mountId, wornTitle, selfWatch, peerWatches, selfRecency, peerRecency, packMarks, layoutForActor, selfMarkPack, selfMarkLayout, selfMarkLift, peerMarkPacks, peerMarks, gait, tintOf, actorLook, actorFace, actorStep, figured, configOf, roleBadge, shortTitle, plateBadge, spots, laidMarks, laid, at, markOf, hereId, dest, mini, mm, servicePanels, pins, land, pinWorld, openSpot, follow, walkToLeader, gateHint, walk, floats, profile } = scene
  return (
    <>
    {drawChunks.map((chunk) => (<img className={['chunk-bg', [(chunk.id === mapId ? 'here' : '')].filter(Boolean).join(' ')].filter(Boolean).join(' ')} src={mapThumb(chunk.id)} alt="" style={chunkBox(chunk)} key={chunk.id} />))}
    {townBirds.map((bird, index) => (<div className="sparrow" style={birdPin(bird, index)} title={bird.name || '麻雀'} key={bird.key}>
      <svg viewBox="0 0 32 18" aria-hidden="true">
        <path d="M2 11 C8 4 16 4 18 9 C22 5 28 8 26 12 C18 16 8 15 2 11Z" fill="#8a6244" stroke="#2a1c10" strokeWidth="1.4" />
        <path d="M18 9 L28 5" fill="none" stroke="#c4a078" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="9" cy="9" r="1.1" fill="#2a1c10" />
      </svg>
    </div>))}
    {porchPin ? (<button className="porch-mark" type="button" style={pinWorld(porchPin.wx, porchPin.wy)} title="北屋檐下" onClick={(event) => { event.stopPropagation(); stepPorch() }}>檐</button>) : null}
    {yardSweeps.map((stroke) => (<div className="yard-sweep" style={pinWorld(stroke.wx, stroke.wy)} title={(stroke.name || '旅人') + '扫过'} key={stroke.key}>
      <b /><b /><b /><i /><i />
    </div>))}
    {yardLinens.map((cloth) => (<div className="yard-linen" style={pinWorld(cloth.wx, cloth.wy)} title={(cloth.name || '旅人') + '的' + (cloth.clothName || '巾')} key={cloth.key}>
      <b style={{ background: cloth.color || '#f4ead4' }} />
    </div>))}
    {yardPapers.map((paper) => (<div className="yard-paper" style={pinWorld(paper.wx, paper.wy)} title={(paper.name || '旅人') + '：' + paper.text} key={paper.key} />))}
    {yardPins.map((pin) => (<button className={['yard-mark', 'yard-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepYard(pin) }} key={pin.kind}>
      {pin.kind === 'well' ? (<i className="yard-ripple" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {nichePins.length ? (<div className="niche-arch" style={pinWorld(nichePins[0].wx, nichePins[0].wy)} title="镇北石龛">
      <svg viewBox="0 0 48 36" aria-hidden="true">
        <path d="M4 34 H44 V18 C44 8 36 3 24 3 C12 3 4 8 4 18 Z" fill="#cbb892" stroke="#6b4423" strokeWidth="2" />
        <path d="M16 34 V16 H32 V34" fill="#efe2c4" stroke="#6b4423" strokeWidth="1.5" />
      </svg>
    </div>) : null}
    {nicheSticks.map((stick, index) => (<div className="niche-stick" style={nichePin(stick, index)} title={(stick.name || '旅人') + '的' + (stick.scentName || '香')} key={stick.key}>
      <b style={{ background: stick.color || '#e7d3a4' }} />
      <i className="niche-smoke" /><i className="niche-smoke" />
    </div>))}
    {nichePlates.map((plate, index) => (<div className="niche-plate" style={nichePin(plate, index)} title={(plate.name || '旅人') + '的' + (plate.offerName || '果')} key={plate.key}>
      <b style={{ background: plate.color || '#7f9a62' }} />
    </div>))}
    {bedPins.length ? (<div className="bed-furrow" style={pinWorld(bedPins[0].wx, bedPins[0].wy)} title="西圃">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M4 28 C16 18 28 32 40 22 C50 14 58 20 62 16" fill="none" stroke="#6b4423" strokeWidth="3" strokeLinecap="round" />
        <path d="M6 32 C18 24 30 34 44 26 C54 20 60 26 62 24" fill="none" stroke="#8a6244" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>) : null}
    {bedMounds.map((mound, index) => (<div className="bed-mound" style={bedPin(mound, index)} title={(mound.name || '旅人') + '培过'} key={mound.key}>
      <b /><i className="bed-dust" /><i className="bed-dust" />
    </div>))}
    {bedTwigs.map((twig, index) => (<div className="bed-twig" style={bedPin(twig, index)} title={(twig.name || '旅人') + '的' + (twig.twigName || '枝')} key={twig.key}>
      <b style={{ background: twig.color || '#7f9a62' }} />
    </div>))}
    {bedPins.map((pin) => (<button className={['yard-mark bed-mark', 'bed-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepBed(pin) }} key={pin.kind}>
      {pin.kind === 'leaf' ? (<i className="bed-flutter" aria-hidden="true" />) : null}{pin.kind === 'leaf' ? (<i className="bed-flutter" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {hallDesk ? (<div className="hall-slab" style={pinWorld(hallDesk.wx, hallDesk.wy)} title="东塾">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M6 24 H58 V30 H6 Z" fill="#8a6244" stroke="#3a2412" strokeWidth="2" />
        <path d="M10 24 V14 H54 V24" fill="#cbb892" stroke="#6b4423" strokeWidth="1.5" />
        <path d="M18 18 H34 V22 H18 Z" fill="#2a241c" stroke="#6b4423" strokeWidth="1" />
        <path d="M40 16 H50 V22 H40 Z" fill="#f4ead4" stroke="#6b4423" strokeWidth="1" />
      </svg>
    </div>) : null}
    {hallInks.map((pool, index) => (<div className="hall-pool" style={bedPin(pool, index)} title={(pool.name || '旅人') + '研过'} key={pool.key}>
      <b /><i className="hall-ripple" />
    </div>))}
    {hallSheets.map((paper, index) => (<div className="hall-sheet" style={bedPin(paper, index)} title={(paper.name || '旅人') + '的' + (paper.sheetName || '纸')} key={paper.key}>
      <b style={{ background: paper.color || '#f4ead4' }} />
    </div>))}
    {hallPins.map((pin) => (<button className={['yard-mark hall-mark', 'hall-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepHall(pin) }} key={pin.kind}>
      {pin.kind === 'desk' ? (<i className="hall-dust" aria-hidden="true" />) : null}{pin.kind === 'desk' ? (<i className="hall-dust" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {stoveSoot ? (<div className="stove-slab" style={pinWorld(stoveSoot.wx, stoveSoot.wy)} title="南灶">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M8 22 H56 V32 H8 Z" fill="#6b4423" stroke="#3a2412" strokeWidth="2" />
        <path d="M18 22 V12 H46 V22" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5" />
        <ellipse cx="32" cy="12" rx="10" ry="4" fill="#2a241c" stroke="#6b4423" strokeWidth="1.2" />
        <path d="M32 8 V3" stroke="#c4513a" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>) : null}
    {stoveWoods.map((stick, index) => (<div className="stove-stick" style={bedPin(stick, index)} title={(stick.name || '旅人') + '添过'} key={stick.key}>
      <b /><i className="stove-spark" />
    </div>))}
    {stoveBowls.map((bowl, index) => (<div className="stove-bowl" style={bedPin(bowl, index)} title={(bowl.name || '旅人') + '的' + (bowl.bowlName || '粥')} key={bowl.key}>
      <b style={{ background: bowl.color || '#f4ead4' }} /><i className="stove-steam" />
    </div>))}
    {stovePins.map((pin) => (<button className={['yard-mark stove-mark', 'stove-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepStove(pin) }} key={pin.kind}>
      {pin.kind === 'soot' ? (<i className="stove-ash" aria-hidden="true" />) : null}{pin.kind === 'soot' ? (<i className="stove-ash" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {cribTrough ? (<div className="crib-slab" style={pinWorld(cribTrough.wx, cribTrough.wy)} title="槽棚">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M6 16 H58 L52 30 H12 Z" fill="#cbb892" stroke="#6b4423" strokeWidth="2" />
        <path d="M10 16 V10 H16 V16" fill="#8a6244" stroke="#3a2412" strokeWidth="1.4" />
        <path d="M48 16 V10 H54 V16" fill="#8a6244" stroke="#3a2412" strokeWidth="1.4" />
        <path d="M14 22 H50" stroke="#6b4423" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    </div>) : null}
    {cribHays.map((pile, index) => (<div className="crib-pile" style={bedPin(pile, index)} title={(pile.name || '旅人') + '添过'} key={pile.key}>
      <b /><i className="crib-chaff" /><i className="crib-chaff" />
    </div>))}
    {cribMashes.map((bundle, index) => (<div className="crib-bundle" style={bedPin(bundle, index)} title={(bundle.name || '旅人') + '的' + (bundle.mashName || '料')} key={bundle.key}>
      <b style={{ background: bundle.color || '#c6a15a' }} />
    </div>))}
    {cribPins.map((pin) => (<button className={['yard-mark crib-mark', 'crib-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepCrib(pin) }} key={pin.kind}>
      {pin.kind === 'trough' ? (<i className="crib-ash" aria-hidden="true" />) : null}{pin.kind === 'trough' ? (<i className="crib-ash" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {millStone ? (<div className="mill-slab" style={pinWorld(millStone.wx, millStone.wy)} title="磨坊">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <ellipse cx="32" cy="24" rx="22" ry="8" fill="#8a7a68" stroke="#3a2412" strokeWidth="2" />
        <ellipse cx="32" cy="20" rx="18" ry="6" fill="#cbb892" stroke="#6b4423" strokeWidth="1.5" />
        <path d="M32 14 V6" stroke="#6b4423" strokeWidth="2" strokeLinecap="round" />
        <path d="M32 8 H46" stroke="#8a6244" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </div>) : null}
    {millGrinds.map((pile, index) => (<div className="mill-flour" style={bedPin(pile, index)} title={(pile.name || '旅人') + '推过'} key={pile.key}>
      <b /><i className="mill-mote" /><i className="mill-mote" />
    </div>))}
    {millSieves.map((basket, index) => (<div className="mill-sieve" style={bedPin(basket, index)} title={(basket.name || '旅人') + '的' + (basket.sieveName || '箩')} key={basket.key}>
      <b style={{ background: basket.color || '#e6d7a8' }} />
    </div>))}
    {millPins.map((pin) => (<button className={['yard-mark mill-mark', 'mill-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepMill(pin) }} key={pin.kind}>
      {pin.kind === 'quern' ? (<i className="mill-dust" aria-hidden="true" />) : null}{pin.kind === 'quern' ? (<i className="mill-dust" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {loomFrame ? (<div className="loom-slab" style={pinWorld(loomFrame.wx, loomFrame.wy)} title="绣棚">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <rect x="14" y="6" width="36" height="24" rx="3" fill="#f4ead4" stroke="#8a6244" strokeWidth="3" />
        <path d="M20 14 H44 M20 20 H44 M20 26 H36" stroke="#9c2b1a" strokeWidth="1.2" />
        <path d="M18 6 V4 H46 V6" stroke="#6b4423" strokeWidth="1.4" />
      </svg>
    </div>) : null}
    {loomNeedles.map((pin, index) => (<div className="loom-needle" style={bedPin(pin, index)} title={(pin.name || '旅人') + '穿过'} key={pin.key}>
      <b /><i className="loom-gleam" /><i className="loom-gleam" />
    </div>))}
    {loomMotifs.map((swatch, index) => (<div className="loom-swatch" style={bedPin(swatch, index)} title={(swatch.name || '旅人') + '的' + (swatch.motifName || '纹')} key={swatch.key}>
      <b style={{ background: swatch.color || '#d9e3ea' }} />
    </div>))}
    {loomPins.map((pin) => (<button className={['yard-mark loom-mark', 'loom-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepLoom(pin) }} key={pin.kind}>
      {pin.kind === 'frame' ? (<i className="loom-lint" aria-hidden="true" />) : null}{pin.kind === 'frame' ? (<i className="loom-lint" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {kilnWheel ? (<div className="kiln-slab" style={pinWorld(kilnWheel.wx, kilnWheel.wy)} title="窑棚">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M6 32 H58" stroke="#6b4423" strokeWidth="2" strokeLinecap="round" />
        <path d="M14 32 V22 C14 10 50 10 50 22 V32" fill="#8a6244" stroke="#3a2412" strokeWidth="2" />
        <path d="M26 32 V20 H38 V32" fill="#2a241c" />
        <path d="M32 12 V4" stroke="#6b4423" strokeWidth="2" strokeLinecap="round" />
        <circle cx="32" cy="4" r="2.2" fill="#c46a3a" />
      </svg>
    </div>) : null}
    {kilnBlanks.map((lump, index) => (<div className="kiln-lump" style={bedPin(lump, index)} title={(lump.name || '旅人') + '揉过'} key={lump.key}>
      <b /><i className="kiln-swell" /><i className="kiln-swell" />
    </div>))}
    {kilnGlazes.map((coat, index) => (<div className="kiln-glaze" style={bedPin(coat, index)} title={(coat.name || '旅人') + '的' + (coat.glazeName || '釉')} key={coat.key}>
      <b style={{ background: coat.color || '#8fafa0' }} />
    </div>))}
    {kilnPins.map((pin) => (<button className={['yard-mark kiln-mark', 'kiln-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepKiln(pin) }} key={pin.kind}>
      {pin.kind === 'wheel' ? (<i className="kiln-chip" aria-hidden="true" />) : null}{pin.kind === 'wheel' ? (<i className="kiln-chip" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {ridgeAnvil ? (<div className="ridge-slab" style={pinWorld(ridgeAnvil.wx, ridgeAnvil.wy)} title="北坪">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M8 28 H56" stroke="#6b4423" strokeWidth="3" strokeLinecap="round" />
        <path d="M16 28 V16 H48 V28" fill="#8a7a68" stroke="#3a2412" strokeWidth="2" />
        <path d="M22 16 V10 H42 V16" fill="#c4a882" stroke="#6b4423" strokeWidth="1.4" />
        <path d="M32 10 V4" stroke="#6b4423" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>) : null}
    {ridgeBrews.map((dose, index) => (<div className="ridge-bowl" style={bedPin(dose, index)} title={(dose.name || '旅人') + '炼过'} key={dose.key}>
      <b /><i className="ridge-steam" /><i className="ridge-steam" />
    </div>))}
    {ridgeNests.map((nest, index) => (<div className="ridge-nest" style={bedPin(nest, index)} title={(nest.name || '旅人') + '的' + (nest.pairName || '窝')} key={nest.key}>
      <b style={{ background: nest.color || '#e7c9a8' }} />
    </div>))}
    {ridgePins.map((pin) => (<button className={['yard-mark ridge-mark', 'ridge-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepRidge(pin) }} key={pin.kind}>
      {pin.kind === 'anvil' ? (<i className="ridge-spark" aria-hidden="true" />) : null}{pin.kind === 'anvil' ? (<i className="ridge-spark" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {schoolMat ? (<div className="school-mat" style={pinWorld(schoolMat.wx, schoolMat.wy)} title="师席">
      <svg viewBox="0 0 64 36" aria-hidden="true">
        <path d="M8 28 H56" stroke="#6b4423" strokeWidth="2" strokeLinecap="round" />
        <path d="M14 26 H50 V16 H14 Z" fill="#efe2c4" stroke="#6b4423" strokeWidth="1.6" />
        <path d="M22 16 V10 H42 V16" fill="none" stroke="#c4513a" strokeWidth="1.4" />
        <circle cx="32" cy="8" r="2" fill="#e2b15a" />
      </svg>
    </div>) : null}
    {schoolSeats.map((mat, index) => (<div className="school-bow" style={bedPin(mat, index)} title={(mat.name || '旅人') + '拜过'} key={mat.key}>
      <b />
    </div>))}
    {schoolDrills.map((mark, index) => (<div className="school-star" style={bedPin(mark, index)} title={(mark.name || '旅人') + '的' + (mark.drillName || '技')} key={mark.key}>
      <b style={{ background: mark.color || '#d7e4f2' }} /><i className="school-glint" /><i className="school-glint" />
    </div>))}
    {schoolPins.map((pin) => (<button className={['yard-mark school-mark', 'school-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepSchool(pin) }} key={pin.kind}>
      {pin.kind === 'drill' ? (<i className="school-glint" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {kiteReel ? (<div className="kite-spool" style={pinWorld(kiteReel.wx, kiteReel.wy)} title="鸢场">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M8 40 H56" stroke="#6b4423" strokeWidth="3" strokeLinecap="round" />
        <circle cx="20" cy="40" r="7" fill="none" stroke="#8a6244" strokeWidth="2" />
        <circle cx="20" cy="40" r="2" fill="#6b4423" />
        <path d="M27 40 C36 28 40 16 46 8" stroke="#c4513a" strokeWidth="1.2" fill="none" />
        <path d="M46 8 L54 16 L46 24 L38 16 Z" fill="#e7d7c4" stroke="#6b4423" strokeWidth="1.4" />
        <path d="M46 24 V32" stroke="#c4513a" strokeWidth="1" />
      </svg>
    </div>) : null}
    {kiteLifts.map((kite, index) => (<div className="kite-float" style={bedPin(kite, index)} title={(kite.name || '旅人') + '起过'} key={kite.key}>
      <b /><i className="kite-drift" /><i className="kite-drift" />
    </div>))}
    {kiteFaces.map((kite, index) => (<div className="kite-swatch" style={bedPin(kite, index)} title={(kite.name || '旅人') + '的' + (kite.faceName || '鸢')} key={kite.key}>
      <b style={{ background: kite.color || '#e7d7c4' }} />
    </div>))}
    {kitePins.map((pin) => (<button className={['yard-mark kite-mark', 'kite-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepKite(pin) }} key={pin.kind}>
      {pin.kind === 'reel' ? (<i className="kite-string" aria-hidden="true" />) : null}{pin.kind === 'reel' ? (<i className="kite-string" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {starDeck ? (<div className="star-deck" style={pinWorld(starDeck.wx, starDeck.wy)} title="星台">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M8 40 H56" stroke="#6b4423" strokeWidth="3" strokeLinecap="round" />
        <path d="M16 40 V24 H48 V40" fill="#efe2c4" stroke="#6b4423" strokeWidth="1.6" />
        <circle cx="24" cy="14" r="1.6" fill="#e2b15a" />
        <circle cx="36" cy="10" r="1.4" fill="#d7e4f2" />
        <circle cx="46" cy="16" r="1.2" fill="#e2b15a" />
      </svg>
    </div>) : null}
    {starGazes.map((gaze, index) => (<div className="star-gaze" style={bedPin(gaze, index)} title={(gaze.name || '旅人') + '望过'} key={gaze.key}>
      <b /><i className="star-twinkle" /><i className="star-twinkle" />
    </div>))}
    {starCharts.map((chart, index) => (<div className="star-chart" style={bedPin(chart, index)} title={(chart.name || '旅人') + '的' + (chart.chartName || '图')} key={chart.key}>
      <b style={{ background: chart.color || '#d7e4f2' }} />
    </div>))}
    {starPins.map((pin) => (<button className={['yard-mark star-mark', 'star-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepStar(pin) }} key={pin.kind}>
      {pin.kind === 'wipe' ? (<i className="star-dust" aria-hidden="true" />) : null}{pin.kind === 'wipe' ? (<i className="star-dust" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {wineDeck ? (<div className="wine-deck" style={pinWorld(wineDeck.wx, wineDeck.wy)} title="酒肆">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M8 40 H56" stroke="#6b4423" strokeWidth="3" strokeLinecap="round" />
        <path d="M18 40 V26 H46 V40" fill="#c4a484" stroke="#6b4423" strokeWidth="1.6" />
        <path d="M24 26 C24 16 40 16 40 26" fill="none" stroke="#c4513a" strokeWidth="1.4" />
        <circle cx="32" cy="12" r="1.8" fill="#e2b15a" />
      </svg>
    </div>) : null}
    {wineWarms.map((warm, index) => (<div className="wine-warm" style={bedPin(warm, index)} title={(warm.name || '旅人') + '温过'} key={warm.key}>
      <b /><i className="wine-steam" /><i className="wine-steam" />
    </div>))}
    {wineMugs.map((mug, index) => (<div className="wine-mug" style={bedPin(mug, index)} title={(mug.name || '旅人') + '的' + (mug.mugName || '杯')} key={mug.key}>
      <b style={{ background: mug.color || '#c4a484' }} />
    </div>))}
    {winePins.map((pin) => (<button className={['yard-mark wine-mark', 'wine-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepWine(pin) }} key={pin.kind}>
      {pin.kind === 'slab' ? (<i className="wine-dust" aria-hidden="true" />) : null}{pin.kind === 'slab' ? (<i className="wine-dust" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {fanDeck ? (<div className="fan-deck" style={pinWorld(fanDeck.wx, fanDeck.wy)} title="扇庄">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M32 42 V22" stroke="#6b4423" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M32 22 C18 12 12 24 18 32 C24 22 28 18 32 22 C36 18 40 22 46 32 C52 24 46 12 32 22" fill="#d7e2c4" stroke="#6b4423" strokeWidth="1.5" />
        <circle cx="32" cy="22" r="1.8" fill="#c4513a" />
      </svg>
    </div>) : null}
    {fanSpreads.map((spread, index) => (<div className="fan-spread" style={bedPin(spread, index)} title={(spread.name || '旅人') + '开过'} key={spread.key}>
      <b /><i className="fan-sway" /><i className="fan-sway" />
    </div>))}
    {fanVanes.map((vane, index) => (<div className="fan-vane" style={bedPin(vane, index)} title={(vane.name || '旅人') + '的' + (vane.vaneName || '扇')} key={vane.key}>
      <b style={{ background: vane.color || '#d7e2c4' }} />
    </div>))}
    {fanPins.map((pin) => (<button className={['yard-mark fan-mark', 'fan-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepFan(pin) }} key={pin.kind}>
      {pin.kind === 'swish' ? (<i className="fan-dust" aria-hidden="true" />) : null}{pin.kind === 'swish' ? (<i className="fan-dust" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {floraDeck ? (<div className="flora-deck" style={pinWorld(floraDeck.wx, floraDeck.wy)} title="花铺">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M20 40 H44 V30 H20 Z" fill="#c4a484" stroke="#6b4423" strokeWidth="1.5" />
        <path d="M32 30 V18" stroke="#6b4423" strokeWidth="1.6" />
        <circle cx="32" cy="14" r="6" fill="#e7a0c4" stroke="#6b4423" strokeWidth="1.3" />
        <circle cx="24" cy="18" r="4" fill="#d7e2c4" stroke="#6b4423" strokeWidth="1.2" />
        <circle cx="40" cy="18" r="4" fill="#e2c48a" stroke="#6b4423" strokeWidth="1.2" />
      </svg>
    </div>) : null}
    {floraArranges.map((arrange, index) => (<div className="flora-arrange" style={bedPin(arrange, index)} title={(arrange.name || '旅人') + '插过'} key={arrange.key}>
      <b /><i className="flora-sway" /><i className="flora-sway" />
    </div>))}
    {floraBlooms.map((bloom, index) => (<div className="flora-bloom" style={bedPin(bloom, index)} title={(bloom.name || '旅人') + '的' + (bloom.bloomName || '花')} key={bloom.key}>
      <b style={{ background: bloom.color || '#e7a0c4' }} />
    </div>))}
    {floraPins.map((pin) => (<button className={['yard-mark flora-mark', 'flora-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepFlora(pin) }} key={pin.kind}>
      {pin.kind === 'vase' ? (<i className="flora-dust" aria-hidden="true" />) : null}{pin.kind === 'vase' ? (<i className="flora-dust" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {parasolDeck ? (<div className="parasol-deck" style={pinWorld(parasolDeck.wx, parasolDeck.wy)} title="伞铺">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M32 42 V22" stroke="#6b4423" strokeWidth="1.6" />
        <path d="M16 24 Q32 8 48 24" fill="#8fb8c9" stroke="#6b4423" strokeWidth="1.4" />
        <path d="M32 22 V16" stroke="#6b4423" strokeWidth="1.4" />
      </svg>
    </div>) : null}
    {parasolHoists.map((hoist, index) => (<div className="parasol-hoist" style={bedPin(hoist, index)} title={(hoist.name || '旅人') + '撑过'} key={hoist.key}>
      <b /><i className="parasol-sway" /><i className="parasol-sway" />
    </div>))}
    {parasolCanopies.map((canopy, index) => (<div className="parasol-canopy" style={bedPin(canopy, index)} title={(canopy.name || '旅人') + '的' + (canopy.canopyName || '伞')} key={canopy.key}>
      <b style={{ background: canopy.color || '#8fb8c9' }} />
    </div>))}
    {parasolPins.map((pin) => (<button className={['yard-mark parasol-mark', 'parasol-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepParasol(pin) }} key={pin.kind}>
      {pin.kind === 'whisk' ? (<i className="parasol-dust" aria-hidden="true" />) : null}{pin.kind === 'whisk' ? (<i className="parasol-dust" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {pastryDeck ? (<div className="pastry-deck" style={pinWorld(pastryDeck.wx, pastryDeck.wy)} title="糕饼铺">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <ellipse cx="32" cy="34" rx="16" ry="6" fill="#c4a484" stroke="#6b4423" strokeWidth="1.4" />
        <path d="M18 32 Q32 14 46 32" fill="#e2c48a" stroke="#6b4423" strokeWidth="1.4" />
      </svg>
    </div>) : null}
    {pastrySteams.map((steam, index) => (<div className="pastry-steam" style={bedPin(steam, index)} title={(steam.name || '旅人') + '蒸过'} key={steam.key}>
      <b /><i className="pastry-steam-puff" /><i className="pastry-steam-puff" />
    </div>))}
    {pastryCakes.map((cake, index) => (<div className="pastry-cake" style={bedPin(cake, index)} title={(cake.name || '旅人') + '的' + (cake.cakeName || '糕')} key={cake.key}>
      <b style={{ background: cake.color || '#e2c48a' }} />
    </div>))}
    {pastryPins.map((pin) => (<button className={['yard-mark pastry-mark', 'pastry-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepPastry(pin) }} key={pin.kind}>
      {pin.kind === 'tray' ? (<i className="pastry-dust" aria-hidden="true" />) : null}{pin.kind === 'tray' ? (<i className="pastry-dust" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {sugarDeck ? (<div className="sugar-deck" style={pinWorld(sugarDeck.wx, sugarDeck.wy)} title="糖画摊">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <ellipse cx="32" cy="34" rx="16" ry="6" fill="#c4a484" stroke="#6b4423" strokeWidth="1.4" />
        <path d="M18 32 Q32 14 46 32" fill="none" stroke="#e2b15a" strokeWidth="2" />
      </svg>
    </div>) : null}
    {sugarPaints.map((paint, index) => (<div className="sugar-paint" style={bedPin(paint, index)} title={(paint.name || '旅人') + '画过'} key={paint.key}>
      <b /><i className="sugar-thread" /><i className="sugar-thread" />
    </div>))}
    {sugarCandies.map((candy, index) => (<div className="sugar-candy" style={bedPin(candy, index)} title={(candy.name || '旅人') + '的' + (candy.candyName || '糖')} key={candy.key}>
      <b style={{ background: candy.color || '#e2b15a' }} />
    </div>))}
    {sugarPins.map((pin) => (<button className={['yard-mark sugar-mark', 'sugar-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepSugar(pin) }} key={pin.kind}>
      {pin.kind === 'plank' ? (<i className="sugar-dust" aria-hidden="true" />) : null}{pin.kind === 'plank' ? (<i className="sugar-dust" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {knotDeck ? (<div className="knot-deck" style={pinWorld(knotDeck.wx, knotDeck.wy)} title="彩结摊">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M18 14 Q32 28 18 40" fill="none" stroke="#d4786a" strokeWidth="2" />
        <path d="M46 14 Q32 28 46 40" fill="none" stroke="#e2b15a" strokeWidth="2" />
        <circle cx="32" cy="28" r="5" fill="#7eb0c9" stroke="#6b4423" strokeWidth="1.3" />
      </svg>
    </div>) : null}
    {knotBraids.map((braid, index) => (<div className="knot-braid" style={bedPin(braid, index)} title={(braid.name || '旅人') + '编过'} key={braid.key}>
      <b /><i className="knot-loop" /><i className="knot-loop" />
    </div>))}
    {knotCords.map((cord, index) => (<div className="knot-cord" style={bedPin(cord, index)} title={(cord.name || '旅人') + '的' + (cord.cordName || '结')} key={cord.key}>
      <b style={{ background: cord.color || '#d4786a' }} />
    </div>))}
    {knotPins.map((pin) => (<button className={['yard-mark knot-mark', 'knot-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepKnot(pin) }} key={pin.kind}>
      {pin.kind === 'fray' ? (<i className="knot-dust" aria-hidden="true" />) : null}{pin.kind === 'fray' ? (<i className="knot-dust" aria-hidden="true" />) : null}{pin.label}
    </button>))}
    {nichePins.map((pin) => (<button className={['yard-mark niche-mark', 'niche-' + pin.kind].filter(Boolean).join(' ')} type="button" style={pinWorld(pin.wx, pin.wy)} title={pin.title} onClick={(event) => { event.stopPropagation(); stepNiche(pin) }} key={pin.kind}>
      {pin.kind === 'bell' ? (<svg className="niche-bell" viewBox="0 0 24 28" aria-hidden="true">
        <path d="M12 2 V6" stroke="#6b4423" strokeWidth="2" strokeLinecap="round" />
        <path d="M6 8 H18 L16 20 H8 Z" fill="#e6c56a" stroke="#6b4423" strokeWidth="1.4" />
        <circle cx="12" cy="23" r="2" fill="#c4513a" />
      </svg>) : null}
      {pin.label}
    </button>))}
    </>
  )
}
