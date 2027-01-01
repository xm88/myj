/** 场景上的头像条、小地图、坐标和门口提示。 */

import { ActorFigure } from '../../components/ActorFigure'
import { lookForPet } from '../../game/look'
import type { SceneBoardModel } from './useSceneBoard'

export function SceneHud({ scene }: { scene: SceneBoardModel }) {
  const { profile, selfLook, wornTitle, hpHurt, hpPct, mpPct, expPct, pet, map, chunks, mapId, land, selfWorld, mm, dest, pins, self, follow, walkToLeader, gateHint, clickFx, veilKey } = scene
  if (!map) return null
  return (
    <>
      <div className="hud-plate">
        <ActorFigure className="hud-fig" look={selfLook} />
        <div>
          <b>{profile?.name} <small>Lv.{profile?.level}</small></b>
          {wornTitle ? <small className="hud-title">{wornTitle}</small> : null}
          <small className="hud-gold">{profile?.gold} 金</small>
          <div className="hud-meters">
            <span title="生命"><em>血</em><span className={hpHurt ? 'bar hurt' : 'bar'}><i className="hp" style={{ width: hpPct + '%' }} /></span></span>
            <span title="法力"><em>法</em><span className="bar"><i className="mp" style={{ width: mpPct + '%' }} /></span></span>
            <span title="经验"><em>经</em><span className="bar"><i className="xp" style={{ width: expPct + '%' }} /></span></span>
          </div>
        </div>
        {pet ? (
          <div className="hud-pet" title={pet.name}>
            <ActorFigure className="hud-fig" look={lookForPet(String(pet.templateId || ''))} />
            <small>{pet.tag} {pet.name}</small>
          </div>
        ) : null}
      </div>
      <div className="minimap" title={map.name}>
        {chunks.map((chunk) => (
          <i key={'land' + chunk.id} className={chunk.id === mapId ? 'land here' : 'land'} style={land(chunk)} />
        ))}
        <i className="dot you" style={mm(selfWorld.x, selfWorld.y)} />
        {dest ? <i className="dot dest" style={mm(dest.x, dest.y)} /> : null}
        {pins.map((pin) => (
          <i key={pin.key} className={['dot', pin.kind === 'portal' ? 'exit' : pin.kind].join(' ')} title={pin.name} style={mm(pin.wx, pin.wy)} />
        ))}
        <ul className="mm-key">
          <li><i className="dot you" />你</li>
          <li><i className="dot exit" />门</li>
          <li><i className="dot stall" />摊</li>
          <li><i className="dot goal" />任</li>
          <li><i className="dot service" />务</li>
          <li><i className="dot flag" />旗</li>
        </ul>
        <b>{map.name}</b>
      </div>
      <div className="coords">{`${Math.round(self.x)} , ${Math.round(self.y)}`}<small>{`世界 ${Math.round(selfWorld.x)} , ${Math.round(selfWorld.y)}`}</small></div>
      {follow ? (
        <div className="gate-banner follow-banner" onClick={(event) => event.stopPropagation()}>
          <em>队</em>
          <span>{follow.text}</span>
          {!follow.lead && follow.same && follow.far ? <button type="button" onClick={(event) => { event.stopPropagation(); walkToLeader() }}>朝队长走</button> : null}
        </div>
      ) : null}
      {gateHint ? (
        <div className={gateHint.close ? 'gate-banner close' : 'gate-banner'}>
          <em>门</em>
          <span>{gateHint.close ? '按 E 进入' : '再走近'}「{gateHint.name}」</span>
        </div>
      ) : null}
      {clickFx ? <span key={clickFx.id} className="click-fx" style={{ left: clickFx.x + 'px', top: clickFx.y + 'px' }} /> : null}
      {veilKey ? <div key={veilKey} className="map-veil" /> : null}
    </>
  )
}
