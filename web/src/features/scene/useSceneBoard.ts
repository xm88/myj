/** 地图场景：组合镜头、实体、移动、动画和动作标记。 */

import { useEffect } from 'react'
import { useActionMarks } from './useActionMarks'
import { useActorAnimation } from './useActorAnimation'
import { useCamera } from './useCamera'
import { useMovement } from './useMovement'
import { useSceneEntities } from './useSceneEntities'
import { useSceneGame } from './useSceneGame'

export function useSceneBoard() {
  const { game, boardBox, timers } = useSceneGame()
  const camera = useCamera(game, boardBox, timers)
  const entities = useSceneEntities(game, camera)
  const animation = useActorAnimation(game, camera, entities, timers)
  const marks = useActionMarks(game, camera, entities, animation)
  const movement = useMovement(game, camera, entities, boardBox, timers)

  useEffect(() => () => {
    timers.observer?.disconnect()
    window.clearTimeout(timers.clickTimer)
    window.clearTimeout(timers.veilTimer)
    window.clearTimeout(timers.castFxTimer)
  }, [timers])

  const view = camera.view
  const setView = camera.setView
  const clickFx = movement.clickFx
  const casting = animation.casting
  const mapId = camera.mapId
  const map = camera.map
  const self = camera.self
  const pet = entities.pet
  const hpPct = entities.hpPct
  const hpHurt = entities.hpHurt
  const mpPct = entities.mpPct
  const expPct = entities.expPct
  const periodId = entities.periodId
  const weatherId = entities.weatherId
  const moteKind = entities.moteKind
  const chunks = camera.chunks
  const hereChunk = camera.hereChunk
  const townKind = entities.townKind
  const townDawn = entities.townDawn
  const season = entities.season
  const lakeLamps = entities.lakeLamps
  const townLamps = entities.townLamps
  const selfWorld = camera.selfWorld
  const facing = animation.facing
  const walking = animation.walking
  const veilKey = animation.veilKey
  const frame = camera.frame
  const drawChunks = camera.drawChunks
  const chunkBox = camera.chunkBox
  const worldOf = camera.worldOf
  const onScreen = camera.onScreen
  const monsters = entities.monsters
  const afar = entities.afar
  const people = entities.people
  const stalls = entities.stalls
  const packs = entities.packs
  const guide = entities.guide
  const guideKey = entities.guideKey
  const dyeRows = animation.dyeRows
  const sashRows = animation.sashRows
  const selfSash = animation.selfSash
  const selfLook = animation.selfLook
  const selfEmote = animation.selfEmote
  const selfTea = animation.selfTea
  const selfQin = animation.selfQin
  const selfBoard = animation.selfBoard
  const selfEave = animation.selfEave
  const selfSweep = animation.selfSweep
  const selfLinen = animation.selfLinen
  const selfWell = animation.selfWell
  const selfSlip = animation.selfSlip
  const selfScent = animation.selfScent
  const selfBell = animation.selfBell
  const selfOffer = animation.selfOffer
  const selfGreet = animation.selfGreet
  const selfSoil = animation.selfSoil
  const selfTwig = animation.selfTwig
  const selfLeaf = animation.selfLeaf
  const selfPlot = animation.selfPlot
  const selfInk = animation.selfInk
  const selfSheet = animation.selfSheet
  const selfDesk = animation.selfDesk
  const selfSay = animation.selfSay
  const selfWood = animation.selfWood
  const selfBowl = animation.selfBowl
  const selfSoot = animation.selfSoot
  const selfKin = animation.selfKin
  const selfHay = animation.selfHay
  const selfMash = animation.selfMash
  const selfTrough = animation.selfTrough
  const selfOat = animation.selfOat
  const selfGrind = animation.selfGrind
  const selfSieve = animation.selfSieve
  const selfQuern = animation.selfQuern
  const selfMill = animation.selfMill
  const selfNeedle = animation.selfNeedle
  const selfMotif = animation.selfMotif
  const selfFrame = animation.selfFrame
  const selfLoom = animation.selfLoom
  const selfBlank = animation.selfBlank
  const selfGlaze = animation.selfGlaze
  const selfWheel = animation.selfWheel
  const selfKiln = animation.selfKiln
  const selfBrew = animation.selfBrew
  const selfPair = animation.selfPair
  const selfAnvil = animation.selfAnvil
  const selfGilt = animation.selfGilt
  const selfSeat = animation.selfSeat
  const selfDrill = animation.selfDrill
  const selfErrand = animation.selfErrand
  const selfLift = animation.selfLift
  const selfFace = animation.selfFace
  const selfReel = animation.selfReel
  const selfKite = animation.selfKite
  const selfGaze = animation.selfGaze
  const selfChart = animation.selfChart
  const selfWipe = animation.selfWipe
  const selfStar = animation.selfStar
  const selfWarm = animation.selfWarm
  const selfMug = animation.selfMug
  const selfSlab = animation.selfSlab
  const selfWine = animation.selfWine
  const selfSpread = animation.selfSpread
  const selfVane = animation.selfVane
  const selfSwish = animation.selfSwish
  const selfFan = animation.selfFan
  const selfArrange = animation.selfArrange
  const selfBloom = animation.selfBloom
  const selfVase = animation.selfVase
  const selfFlora = animation.selfFlora
  const selfHoist = animation.selfHoist
  const selfCanopy = animation.selfCanopy
  const selfWhisk = animation.selfWhisk
  const selfParasol = animation.selfParasol
  const selfSteam = animation.selfSteam
  const selfCake = animation.selfCake
  const selfTray = animation.selfTray
  const selfPastry = animation.selfPastry
  const selfPaint = animation.selfPaint
  const selfCandy = animation.selfCandy
  const selfPlank = animation.selfPlank
  const selfSugar = animation.selfSugar
  const selfBraid = animation.selfBraid
  const selfCord = animation.selfCord
  const selfFray = animation.selfFray
  const selfKnot = animation.selfKnot
  const townBirds = entities.townBirds
  const porchPin = entities.porchPin
  const stepPorch = movement.stepPorch
  const townMarks = entities.townMarks
  const yardSweeps = entities.yardSweeps
  const yardLinens = entities.yardLinens
  const yardPapers = entities.yardPapers
  const yardPins = entities.yardPins
  const stepYard = movement.stepYard
  const nicheSticks = entities.nicheSticks
  const nichePlates = entities.nichePlates
  const nichePins = entities.nichePins
  const stepNiche = movement.stepNiche
  const bedMounds = entities.bedMounds
  const bedTwigs = entities.bedTwigs
  const bedPins = entities.bedPins
  const stepBed = movement.stepBed
  const hallInks = entities.hallInks
  const hallSheets = entities.hallSheets
  const hallPins = entities.hallPins
  const hallDesk = entities.hallDesk
  const stepHall = movement.stepHall
  const stoveWoods = entities.stoveWoods
  const stoveBowls = entities.stoveBowls
  const stovePins = entities.stovePins
  const stoveSoot = entities.stoveSoot
  const stepStove = movement.stepStove
  const cribHays = entities.cribHays
  const cribMashes = entities.cribMashes
  const cribPins = entities.cribPins
  const cribTrough = entities.cribTrough
  const stepCrib = movement.stepCrib
  const millGrinds = entities.millGrinds
  const millSieves = entities.millSieves
  const millPins = entities.millPins
  const millStone = entities.millStone
  const stepMill = movement.stepMill
  const loomNeedles = entities.loomNeedles
  const loomMotifs = entities.loomMotifs
  const loomPins = entities.loomPins
  const loomFrame = entities.loomFrame
  const stepLoom = movement.stepLoom
  const kilnBlanks = entities.kilnBlanks
  const kilnGlazes = entities.kilnGlazes
  const kilnPins = entities.kilnPins
  const kilnWheel = entities.kilnWheel
  const stepKiln = movement.stepKiln
  const ridgeBrews = entities.ridgeBrews
  const ridgeNests = entities.ridgeNests
  const ridgePins = entities.ridgePins
  const ridgeAnvil = entities.ridgeAnvil
  const stepRidge = movement.stepRidge
  const schoolSeats = entities.schoolSeats
  const schoolDrills = entities.schoolDrills
  const schoolPins = entities.schoolPins
  const schoolMat = entities.schoolMat
  const stepSchool = movement.stepSchool
  const kiteLifts = entities.kiteLifts
  const kiteFaces = entities.kiteFaces
  const kitePins = entities.kitePins
  const kiteReel = entities.kiteReel
  const stepKite = movement.stepKite
  const starGazes = entities.starGazes
  const starCharts = entities.starCharts
  const starPins = entities.starPins
  const starDeck = entities.starDeck
  const stepStar = movement.stepStar
  const wineWarms = entities.wineWarms
  const wineMugs = entities.wineMugs
  const winePins = entities.winePins
  const wineDeck = entities.wineDeck
  const stepWine = movement.stepWine
  const fanSpreads = entities.fanSpreads
  const fanVanes = entities.fanVanes
  const fanPins = entities.fanPins
  const fanDeck = entities.fanDeck
  const stepFan = movement.stepFan
  const floraArranges = entities.floraArranges
  const floraBlooms = entities.floraBlooms
  const floraPins = entities.floraPins
  const floraDeck = entities.floraDeck
  const stepFlora = movement.stepFlora
  const parasolHoists = entities.parasolHoists
  const parasolCanopies = entities.parasolCanopies
  const parasolPins = entities.parasolPins
  const parasolDeck = entities.parasolDeck
  const stepParasol = movement.stepParasol
  const pastrySteams = entities.pastrySteams
  const pastryCakes = entities.pastryCakes
  const pastryPins = entities.pastryPins
  const pastryDeck = entities.pastryDeck
  const stepPastry = movement.stepPastry
  const sugarPaints = entities.sugarPaints
  const sugarCandies = entities.sugarCandies
  const sugarPins = entities.sugarPins
  const sugarDeck = entities.sugarDeck
  const stepSugar = movement.stepSugar
  const knotBraids = entities.knotBraids
  const knotCords = entities.knotCords
  const knotPins = entities.knotPins
  const knotDeck = entities.knotDeck
  const stepKnot = movement.stepKnot
  const bedPin = entities.bedPin
  const nichePin = entities.nichePin
  const birdPin = entities.birdPin
  const selfTrail = animation.selfTrail
  const emoteLabel = animation.emoteLabel
  const mountId = animation.mountId
  const wornTitle = animation.wornTitle
  const selfWatch = marks.selfWatch
  const peerWatches = marks.peerWatches
  const selfRecency = marks.selfRecency
  const peerRecency = marks.peerRecency
  const packMarks = marks.packMarks
  const layoutForActor = marks.layoutForActor
  const selfMarkPack = marks.selfMarkPack
  const selfMarkLayout = marks.selfMarkLayout
  const selfMarkLift = marks.selfMarkLift
  const peerMarkPacks = marks.peerMarkPacks
  const peerMarks = marks.peerMarks
  const gait = animation.gait
  const tintOf = animation.tintOf
  const actorLook = animation.actorLook
  const actorFace = animation.actorFace
  const actorStep = animation.actorStep
  const figured = entities.figured
  const configOf = entities.configOf
  const roleBadge = entities.roleBadge
  const shortTitle = entities.shortTitle
  const plateBadge = entities.plateBadge
  const spots = entities.spots
  const laidMarks = entities.laidMarks
  const laid = entities.laid
  const at = entities.at
  const markOf = entities.markOf
  const hereId = movement.hereId
  const dest = movement.dest
  const mini = camera.mini
  const mm = camera.mm
  const servicePanels = entities.servicePanels
  const pins = entities.pins
  const land = camera.land
  const pinWorld = camera.pinWorld
  const openSpot = movement.openSpot
  const follow = movement.follow
  const walkToLeader = movement.walkToLeader
  const gateHint = movement.gateHint
  const walk = movement.walk
  const floats = entities.floats

  return {
    game,
    boardBox,
    view: view,
    setView,
    clickFx: clickFx,
    casting: casting,
    timers,
    mapId: mapId,
    map: map,
    self: self,
    pet: pet,
    hpPct: hpPct,
    hpHurt: hpHurt,
    mpPct: mpPct,
    expPct: expPct,
    periodId: periodId,
    weatherId: weatherId,
    moteKind: moteKind,
    chunks: chunks,
    hereChunk: hereChunk,
    townKind: townKind,
    townDawn: townDawn,
    season: season,
    lakeLamps: lakeLamps,
    townLamps: townLamps,
    selfWorld: selfWorld,
    facing: facing,
    walking: walking,
    veilKey: veilKey,
    frame: frame,
    drawChunks: drawChunks,
    chunkBox,
    worldOf,
    onScreen,
    monsters: monsters,
    afar: afar,
    people: people,
    stalls: stalls,
    packs: packs,
    guide: guide,
    guideKey: guideKey,
    dyeRows: dyeRows,
    sashRows: sashRows,
    selfSash: selfSash,
    selfLook: selfLook,
    selfEmote: selfEmote,
    selfTea: selfTea,
    selfQin: selfQin,
    selfBoard: selfBoard,
    selfEave: selfEave,
    selfSweep: selfSweep,
    selfLinen: selfLinen,
    selfWell: selfWell,
    selfSlip: selfSlip,
    selfScent: selfScent,
    selfBell: selfBell,
    selfOffer: selfOffer,
    selfGreet: selfGreet,
    selfSoil: selfSoil,
    selfTwig: selfTwig,
    selfLeaf: selfLeaf,
    selfPlot: selfPlot,
    selfInk: selfInk,
    selfSheet: selfSheet,
    selfDesk: selfDesk,
    selfSay: selfSay,
    selfWood: selfWood,
    selfBowl: selfBowl,
    selfSoot: selfSoot,
    selfKin: selfKin,
    selfHay: selfHay,
    selfMash: selfMash,
    selfTrough: selfTrough,
    selfOat: selfOat,
    selfGrind: selfGrind,
    selfSieve: selfSieve,
    selfQuern: selfQuern,
    selfMill: selfMill,
    selfNeedle: selfNeedle,
    selfMotif: selfMotif,
    selfFrame: selfFrame,
    selfLoom: selfLoom,
    selfBlank: selfBlank,
    selfGlaze: selfGlaze,
    selfWheel: selfWheel,
    selfKiln: selfKiln,
    selfBrew: selfBrew,
    selfPair: selfPair,
    selfAnvil: selfAnvil,
    selfGilt: selfGilt,
    selfSeat: selfSeat,
    selfDrill: selfDrill,
    selfErrand: selfErrand,
    selfLift: selfLift,
    selfFace: selfFace,
    selfReel: selfReel,
    selfKite: selfKite,
    selfGaze: selfGaze,
    selfChart: selfChart,
    selfWipe: selfWipe,
    selfStar: selfStar,
    selfWarm: selfWarm,
    selfMug: selfMug,
    selfSlab: selfSlab,
    selfWine: selfWine,
    selfSpread: selfSpread,
    selfVane: selfVane,
    selfSwish: selfSwish,
    selfFan: selfFan,
    selfArrange: selfArrange,
    selfBloom: selfBloom,
    selfVase: selfVase,
    selfFlora: selfFlora,
    selfHoist: selfHoist,
    selfCanopy: selfCanopy,
    selfWhisk: selfWhisk,
    selfParasol: selfParasol,
    selfSteam: selfSteam,
    selfCake: selfCake,
    selfTray: selfTray,
    selfPastry: selfPastry,
    selfPaint: selfPaint,
    selfCandy: selfCandy,
    selfPlank: selfPlank,
    selfSugar: selfSugar,
    selfBraid: selfBraid,
    selfCord: selfCord,
    selfFray: selfFray,
    selfKnot: selfKnot,
    townBirds: townBirds,
    porchPin: porchPin,
    stepPorch,
    townMarks,
    yardSweeps: yardSweeps,
    yardLinens: yardLinens,
    yardPapers: yardPapers,
    yardPins: yardPins,
    stepYard,
    nicheSticks: nicheSticks,
    nichePlates: nichePlates,
    nichePins: nichePins,
    stepNiche,
    bedMounds: bedMounds,
    bedTwigs: bedTwigs,
    bedPins: bedPins,
    stepBed,
    hallInks: hallInks,
    hallSheets: hallSheets,
    hallPins: hallPins,
    hallDesk: hallDesk,
    stepHall,
    stoveWoods: stoveWoods,
    stoveBowls: stoveBowls,
    stovePins: stovePins,
    stoveSoot: stoveSoot,
    stepStove,
    cribHays: cribHays,
    cribMashes: cribMashes,
    cribPins: cribPins,
    cribTrough: cribTrough,
    stepCrib,
    millGrinds: millGrinds,
    millSieves: millSieves,
    millPins: millPins,
    millStone: millStone,
    stepMill,
    loomNeedles: loomNeedles,
    loomMotifs: loomMotifs,
    loomPins: loomPins,
    loomFrame: loomFrame,
    stepLoom,
    kilnBlanks: kilnBlanks,
    kilnGlazes: kilnGlazes,
    kilnPins: kilnPins,
    kilnWheel: kilnWheel,
    stepKiln,
    ridgeBrews: ridgeBrews,
    ridgeNests: ridgeNests,
    ridgePins: ridgePins,
    ridgeAnvil: ridgeAnvil,
    stepRidge,
    schoolSeats: schoolSeats,
    schoolDrills: schoolDrills,
    schoolPins: schoolPins,
    schoolMat: schoolMat,
    stepSchool,
    kiteLifts: kiteLifts,
    kiteFaces: kiteFaces,
    kitePins: kitePins,
    kiteReel: kiteReel,
    stepKite,
    starGazes: starGazes,
    starCharts: starCharts,
    starPins: starPins,
    starDeck: starDeck,
    stepStar,
    wineWarms: wineWarms,
    wineMugs: wineMugs,
    winePins: winePins,
    wineDeck: wineDeck,
    stepWine,
    fanSpreads: fanSpreads,
    fanVanes: fanVanes,
    fanPins: fanPins,
    fanDeck: fanDeck,
    stepFan,
    floraArranges: floraArranges,
    floraBlooms: floraBlooms,
    floraPins: floraPins,
    floraDeck: floraDeck,
    stepFlora,
    parasolHoists: parasolHoists,
    parasolCanopies: parasolCanopies,
    parasolPins: parasolPins,
    parasolDeck: parasolDeck,
    stepParasol,
    pastrySteams: pastrySteams,
    pastryCakes: pastryCakes,
    pastryPins: pastryPins,
    pastryDeck: pastryDeck,
    stepPastry,
    sugarPaints: sugarPaints,
    sugarCandies: sugarCandies,
    sugarPins: sugarPins,
    sugarDeck: sugarDeck,
    stepSugar,
    knotBraids: knotBraids,
    knotCords: knotCords,
    knotPins: knotPins,
    knotDeck: knotDeck,
    stepKnot,
    bedPin,
    nichePin,
    birdPin,
    selfTrail: selfTrail,
    emoteLabel,
    mountId: mountId,
    wornTitle: wornTitle,
    selfWatch,
    peerWatches,
    selfRecency: selfRecency,
    peerRecency: peerRecency,
    packMarks,
    layoutForActor,
    selfMarkPack: selfMarkPack,
    selfMarkLayout: selfMarkLayout,
    selfMarkLift: selfMarkLift,
    peerMarkPacks: peerMarkPacks,
    peerMarks,
    gait: gait,
    tintOf,
    actorLook,
    actorFace,
    actorStep,
    figured,
    configOf,
    roleBadge,
    shortTitle,
    plateBadge,
    spots: spots,
    laidMarks: laidMarks,
    laid: laid,
    at,
    markOf,
    hereId: hereId,
    dest: dest,
    mini: mini,
    mm,
    servicePanels,
    pins: pins,
    land,
    pinWorld,
    openSpot,
    follow: follow,
    walkToLeader,
    gateHint: gateHint,
    walk,
    floats: floats,
    profile: game.profile,
  }
}

export type SceneBoardModel = ReturnType<typeof useSceneBoard>

