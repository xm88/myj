/** 地图名字牌。NPC、怪物、旅人、门和采集点共用这一块。 */

import type { CSSProperties } from 'react'
import { ActorFigure } from '../../components/ActorFigure'
import { MountGlyph } from '../../components/MountGlyph'
import type { SceneBoardModel } from './useSceneBoard'

export function SpotPlate({ scene, spot }: { scene: SceneBoardModel; spot: SceneBoardModel['spots'][number] }) {
  const { mapId, hereId, guideKey, markOf, figured, at, peerMarks, openSpot, emoteLabel, actorLook, actorFace, actorStep } = scene
  return (
    <button
      className={['tag plate', [
        spot.kind === 'portal' ? 'exit' : '',
        spot.kind === 'pack' || spot.kind === 'monster' ? 'foe' : '',
        spot.kind === 'player' ? 'mate' : '',
        figured(spot.kind) ? 'figure' : '',
        spot.role === 'elite' || spot.role === 'boss' || spot.role === 'world' ? 'rank-' + (spot.role || '') : '',
        hereId === spot.key ? 'here' : '',
        guideKey === spot.key ? 'goal' : '',
        spot.npc && markOf(spot.npc) === 'turnin' ? 'turnin' : '',
        spot.npc && (markOf(spot.npc) === 'offer' || markOf(spot.npc) === 'talk') ? 'offer' : '',
        spot.mapId !== mapId ? 'seam' : '',
      ].filter(Boolean).join(' ')].filter(Boolean).join(' ')}
      style={(spot.kind === 'player' ? { ...at(spot.key), ['--mark-stack' as string]: peerMarks(spot.key).lift + 'px' } : at(spot.key)) as CSSProperties}
      onClick={() => { openSpot(spot) }}
    >
      {spot.title ? (<span className="plate-title">{spot.title}</span>) : null}
      <span className="plate-line">
        {spot.npc && markOf(spot.npc) === 'turnin' ? (<i className="qmark">?</i>) : null}
        {spot.npc && (markOf(spot.npc) === 'offer' || markOf(spot.npc) === 'talk') ? (<i className="qmark">!</i>) : null}
        {spot.badge ? (<em className="badge">{spot.badge}</em>) : null}
        <span className="plate-name">{spot.name}{spot.count && spot.count > 1 ? (<> ×{spot.count}</>) : null}</span>
        {spot.trail ? (<small className="trail-pip">{spot.trail}</small>) : null}
        {spot.kind === 'player' ? (<small>交易</small>) : spot.kind === 'stall' ? (<small>摊</small>) : spot.kind === 'portal' ? (<small>{spot.mapId === mapId ? '进入' : '邻门'}</small>) : spot.mapId !== mapId ? (<small>界外</small>) : null}
      </span>
      {spot.kind === 'stall' && spot.sign ? (<small className="stall-sign">{spot.sign}</small>) : null}
      {spot.emote && emoteLabel(spot.emote) ? (<span className="emote-bubble">{emoteLabel(spot.emote)}</span>) : null}
      {spot.tea ? (<span className="emote-bubble tea-mark">{spot.tea}</span>) : null}
      {figured(spot.kind) ? (<span className={['ride', [
        !!spot.mount ? 'on' : '',
        !!spot.emote ? 'emote-' + spot.emote : '',
        spot.greet === '安' ? 'niche-bow' : '',
        spot.plot === '圃' ? 'bed-lean' : '',
        spot.say === '句' ? 'hall-nod' : '',
        spot.kin === '火' ? 'stove-bow' : '',
        spot.oat === '秣' ? 'crib-dip' : '',
        spot.mill === '碾' ? 'mill-lean' : '',
        spot.loom === '绣' ? 'loom-tilt' : '',
        spot.kiln === '窑' ? 'kiln-brace' : '',
        spot.gilt === '金' ? 'ridge-lean' : '',
        spot.seat === '师' ? 'school-bow' : '',
        spot.kite === '翔' ? 'kite-gaze' : '',
        spot.star === '星' ? 'star-look' : '',
        spot.wine === '酒' ? 'wine-sip' : '',
        spot.fan === '扇' ? 'fan-wave' : '',
        spot.flora === '问' ? 'flora-lean' : '',
        spot.parasol === '问' ? 'parasol-tilt' : '',
        spot.pastry === '问' ? 'pastry-lean' : '',
        spot.sugar === '问' ? 'sugar-lean' : '',
        spot.knot === '问' ? 'knot-lean' : '',
      ].filter(Boolean).join(' ')].filter(Boolean).join(' ')}>
        {spot.mount ? (<MountGlyph id={spot.mount} />) : null}
        <ActorFigure look={actorLook(spot)} facing={actorFace(spot)} step={actorStep(spot)} pip={spot.role === 'elite' || spot.role === 'boss' || spot.role === 'world'} />
      </span>) : null}
    </button>
  )
}
