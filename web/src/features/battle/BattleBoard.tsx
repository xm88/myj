/** 战斗界面：没开战时仍显示出手拍；开战后面板改成回合、出手顺序和动作。 */

import { useEffect, useRef, useState } from 'react'
import { ActorFigure } from '../../components/ActorFigure'
import { gameClient } from '../../core/GameClient'
import type { BagItem, BoutActor, BoutEffect, FloatText, PetRow, SnapshotEntity } from '../../core/protocol'
import { mapThumb } from '../../game/art'
import { lookForMonster, lookForPet, lookForSelf, lookForTraveler, paletteOf, sashOf, type Look } from '../../game/look'
import { useDropFlash } from '../../game/motion'
import { companionOrders } from '../../game/orders'
import { useProfile, useUi, useWorld } from '../../stores/hooks'

function whole(value: unknown) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.round(n) : 0
}

function fxKind(id: string) {
  if (id === 'guard') return 'buff'
  if (id === 'wound' || id === 'burn' || id === 'numb' || id === 'gust') return 'dot'
  return ''
}

function hits(floats: FloatText[], id: string | undefined) {
  if (!id) return []
  return floats.filter((item) => item.entityId === id)
}

export function BattleBoard() {
  const intent = useWorld((state) => state.intent)
  const self = useWorld((state) => state.snap?.self)
  const bout = useWorld((state) => state.snap?.bout ?? null)
  const entities = useWorld((state) => state.snap?.entities)
  const snapMapId = useWorld((state) => state.snap?.mapId)
  const floats = useWorld((state) => state.floats)
  const battleLog = useWorld((state) => state.battleLog)
  const profile = useProfile((state) => state.profile)
  const config = useProfile((state) => state.config)
  const autoFight = useUi((state) => state.autoFight)
  const castSeq = useUi((state) => state.castSeq)

  const [menu, setMenu] = useState<'skill' | 'item' | ''>('')
  const [foeHurt, setFoeHurt] = useState(false)
  const [engage, setEngage] = useState(false)
  const [banner, setBanner] = useState('')
  const [casting, setCasting] = useState(false)
  const [lastName, setLastName] = useState('')
  const [castRead, setCastRead] = useState<{ id: number; who: string; name: string } | null>(null)

  const foeTimer = useRef(0)
  const engageTimer = useRef(0)
  const bannerTimer = useRef(0)
  const castFxTimer = useRef(0)
  const castReadTimer = useRef(0)
  const prevBout = useRef(bout)
  const prevFoeKey = useRef('')

  const targetId = intent && intent.kind !== 'move' ? intent.id : self?.targetId
  const fromOrder = (bout?.order ?? []).find((actor) => actor.kind === 'monster' && actor.alive)
  const foe = (entities ?? []).find((entity) => entity.id === (targetId || fromOrder?.id)) ?? fromOrder ?? null
  const pet = profile?.pets?.find((item) => item.active) ?? null
  const deployed = profile?.pets?.find((item) => item.deployed) ?? null
  const hpPct = self ? Math.max(0, (self.hp / self.maxHp) * 100) : 0
  const selfHurt = useDropFlash(() => Number(self?.hp)).value
  const mpPct = self ? Math.max(0, (self.mp / self.maxMp) * 100) : 0
  const foeHp = foe && 'hp' in foe ? Number(foe.hp) : Number((foe as BoutActor | null)?.hp)
  const foeMaxHp = foe && 'maxHp' in foe ? Number(foe.maxHp) : Number((foe as BoutActor | null)?.maxHp)
  const foePct = foeMaxHp ? Math.max(0, (foeHp / foeMaxHp) * 100) : 0
  const foeAlive = foe && 'alive' in foe ? foe.alive !== false : true
  const foeCapturable = Boolean(foe && 'capturable' in foe ? foe.capturable : false)
  const canCapture = Boolean(foeAlive && foeCapturable && foeMaxHp && foeHp / foeMaxHp <= 0.3)
  const canSnare = Boolean(foeAlive && foeCapturable && foeMaxHp && foeHp / foeMaxHp <= 0.7)
  const foeTemplateId = String((foe as SnapshotEntity | BoutActor | null)?.templateId || (foe as SnapshotEntity | BoutActor | null)?.mark || '')
  const foeLevel = config?.monsters?.find((item) => item.id === foeTemplateId)?.level
  const chasing = intent?.kind === 'fight' || intent?.kind === 'capture'
  const won = bout?.phase === 'victory' || (!chasing && !bout && foeAlive === false)
  const interval = Number(self?.interval) || 0
  const swing = Number(self?.swing) || 0
  const readyPct = !interval ? (self?.targetId ? 100 : 0) : Math.min(100, Math.max(0, (1 - swing / interval) * 100))
  const yours = Boolean(bout?.yours)
  const yoursBeast = Boolean(bout?.yoursBeast)
  const order = bout?.order ?? []
  const guarding = Number(self?.guard) > 0 || Boolean(order.find((actor) => actor.id === profile?.id && actor.effects?.some((ef) => ef.id === 'guard')))
  const beats = Number(self?.beats) || 0
  const companions = order.some((actor) => actor.companion && actor.id !== profile?.id)
  const selfEffects = order.find((actor) => actor.id === profile?.id)?.effects ?? []
  const foeEffects = order.find((actor) => actor.id === foe?.id)?.effects ?? []
  const mapId = snapMapId || profile?.mapId || 'town_starfall'
  const drinks = (profile?.bag ?? []).filter((item) => item.kind === 'consumable' && item.templateId !== 'capture_orb' && item.templateId !== 'wild_snare' && item.templateId !== 'beast_grain' && item.templateId !== 'vigor_fruit' && item.templateId !== 'beast_seal' && !String(item.templateId || '').startsWith('slip_'))
  const skills = (profile?.loadout ?? []).map((id, index) => {
    const skill = (config?.skills ?? []).find((item) => item.id === id)
    return { slot: index + 1, name: skill?.name ?? '技能', mp: skill?.mp ?? 0 }
  })
  const dyeRows = (config?.dyes ?? profile?.dyes ?? []) as { id?: string; coat?: string; trim?: string; hair?: string }[]
  const sashRows = (config?.sashes ?? profile?.sashes ?? []) as { id?: string; color?: string }[]
  const selfLook = lookForSelf(profile?.weaponType, paletteOf(profile?.dye as string | undefined, dyeRows), sashOf(profile?.sash, sashRows))
  const foeLook = actorLook({
    id: foe?.id,
    kind: 'monster',
    templateId: foeTemplateId,
    role: (foe as SnapshotEntity | BoutActor | null)?.role,
    tint: (foe as SnapshotEntity | BoutActor | null)?.tint,
    mark: (foe as SnapshotEntity | BoutActor | null)?.mark,
  })
  const petLook = pet ? lookForPet(pet.templateId || '') : null
  const allyBeast = (bout?.order ?? []).find((actor) => actor.kind === 'beast' && (!actor.owner || actor.owner === profile?.id)) ?? null
  const shownBeast = allyBeast ?? (deployed ? deployedBeast(deployed) : null)
  const beastLook = shownBeast ? lookForPet(String(shownBeast.templateId || shownBeast.mark || '')) : null
  const beastPct = shownBeast?.maxHp ? Math.max(0, (Number(shownBeast.hp) / Number(shownBeast.maxHp)) * 100) : 0
  const beastSkills = (bout?.order ?? []).find((item) => item.kind === 'beast' && item.id === bout?.await)?.skills ?? []
  const foeName = foe && 'name' in foe ? String(foe.name || '') : ''
  const foeId = foe?.id

  function monsterRow(id?: string) {
    if (!id) return undefined
    return config?.monsters?.find((item) => item.id === id)
  }

  function actorLook(actor: { id?: string; kind?: string; mark?: string; templateId?: string; role?: string; tint?: string }): Look {
    if (actor.id && actor.id === profile?.id) return lookForSelf(profile?.weaponType, paletteOf(profile?.dye as string | undefined, dyeRows), sashOf(profile?.sash, sashRows))
    const templateId = actor.templateId || (actor.mark && actor.mark !== 'hero' ? actor.mark : '') || ''
    if (actor.kind === 'beast') return lookForPet(templateId)
    if (actor.kind === 'monster') {
      const row = monsterRow(templateId)
      return lookForMonster(templateId, actor.role || row?.role, actor.tint || row?.tint)
    }
    const person = (entities ?? []).find((entity) => entity.id === actor.id)
    return lookForTraveler(actor.id || actor.mark || '', person?.templateId || templateId || undefined, paletteOf(person?.dye, dyeRows), sashOf(person?.sash, sashRows))
  }

  function act(action: string, extra: Record<string, unknown> = {}) {
    if (!yours && !yoursBeast) return
    setMenu('')
    gameClient.bout(action, extra)
  }

  const turnText = !bout ? ''
    : bout.phase === 'victory' ? `第 ${bout.round} 回合 · 胜利`
    : bout.phase === 'defeat' ? `第 ${bout.round} 回合 · 战败`
    : bout.phase === 'fled' ? `第 ${bout.round} 回合 · 已脱身`
    : bout.yoursBeast ? `第 ${bout.round} 回合 · 轮到${bout.awaitName || '召唤兽'}`
    : bout.yours ? `第 ${bout.round} 回合 · 轮到你`
    : `第 ${bout.round} 回合 · ${bout.awaitName || '对方'} 行动`

  useEffect(() => {
    if (foeName) setLastName(foeName)
  }, [foeName])

  useEffect(() => {
    const next = foeId ? `${foeId}:${foeHp}` : ''
    const prev = prevFoeKey.current
    prevFoeKey.current = next
    if (!next || !prev) return
    const [id, hp] = next.split(':')
    const [prevId, prevHp] = prev.split(':')
    if (id !== prevId || !Number.isFinite(Number(hp)) || !Number.isFinite(Number(prevHp)) || Number(hp) >= Number(prevHp)) return
    setFoeHurt(true)
    window.clearTimeout(foeTimer.current)
    foeTimer.current = window.setTimeout(() => {
      setFoeHurt(false)
    }, 320)
  }, [foeId, foeHp])

  useEffect(() => {
    const next = bout
    const prev = prevBout.current
    prevBout.current = next
    if (!next?.yours && !next?.yoursBeast) setMenu('')
    if (next && !prev) {
      setEngage(true)
      window.clearTimeout(engageTimer.current)
      engageTimer.current = window.setTimeout(() => {
        setEngage(false)
      }, 680)
    }
  }, [bout])

  useEffect(() => {
    const phase = bout?.phase
    if (phase === 'victory' || phase === 'defeat') {
      setBanner(phase)
      window.clearTimeout(bannerTimer.current)
      bannerTimer.current = window.setTimeout(() => {
        setBanner('')
      }, 2600)
      return
    }
    if (phase === 'choose') setBanner('')
  }, [bout?.phase])

  useEffect(() => {
    if (!castSeq) return
    setCasting(true)
    window.clearTimeout(castFxTimer.current)
    castFxTimer.current = window.setTimeout(() => {
      setCasting(false)
    }, 520)
  }, [castSeq])

  useEffect(() => {
    const hit = floats.at(-1)
    if (!hit || (hit.kind !== 'cast' && hit.kind !== 'swing' && hit.kind !== 'text')) return
    let who = '出手'
    if (hit.entityId && hit.entityId === profile?.id) who = '你'
    else if (hit.entityId && hit.entityId === shownBeast?.id) who = shownBeast?.name || '召唤兽'
    else if (hit.entityId && hit.entityId === foeId) who = foeName || '对方'
    setCastRead({ id: hit.id, who, name: hit.text })
    window.clearTimeout(castReadTimer.current)
    castReadTimer.current = window.setTimeout(() => {
      setCastRead(null)
    }, 680)
  }, [floats.at(-1)?.id, profile?.id, shownBeast?.id, shownBeast?.name, foeId, foeName])

  useEffect(() => () => {
    window.clearTimeout(foeTimer.current)
    window.clearTimeout(engageTimer.current)
    window.clearTimeout(bannerTimer.current)
    window.clearTimeout(castFxTimer.current)
    window.clearTimeout(castReadTimer.current)
  }, [])

  return (
    <div className={['battle', [bout ? 'live' : '', yours ? 'yours' : '', engage ? 'engage' : ''].filter(Boolean).join(' ')].filter(Boolean).join(' ')}>
      <img className="scene-bg dim" src={mapThumb(mapId)} alt="" />
      {banner ? <div className={'outcome ' + banner}>{banner === 'victory' ? '胜利' : '战败'}</div> : null}
      <div className={['fighter lane-self', [bout && bout.await === profile?.id ? 'acting' : '', selfHurt ? 'hurt' : ''].filter(Boolean).join(' ')].filter(Boolean).join(' ')}>
        <small className="lane-tag">旅人</small>
        {casting ? <div className="cast-ring" aria-hidden="true"><i /><i /><b /></div> : null}
        <ActorFigure className="portrait" look={selfLook} />
        <b>{profile?.name}</b>{' '}
        <small>{profile?.weaponName} · Lv.{profile?.level}</small>
        <div className={selfHurt ? 'bar hurt' : 'bar'}><i className="hp" style={{ width: hpPct + '%' }} /></div>
        <small>{whole(self?.hp)} / {whole(self?.maxHp)}</small>
        {hits(floats, profile?.id).map((hit) => (
          <span key={hit.id} className={['float', [hit.crit ? 'crit' : '', hit.kind === 'heal' ? 'heal' : '', hit.kind === 'miss' ? 'miss' : '', hit.guarded ? 'guarded' : '', hit.kind === 'cast' ? 'cast' : '', hit.kind === 'swing' ? 'swing' : ''].filter(Boolean).join(' ')].filter(Boolean).join(' ')}>{hit.text}</span>
        ))}
        <div className="bar"><i className="mp" style={{ width: mpPct + '%' }} /></div>
        {selfEffects.length ? (
          <div className="effects">
            {selfEffects.map((ef: BoutEffect) => (
              <em key={ef.id} className={['fx', fxKind(ef.id)].filter(Boolean).join(' ')}><b>{ef.name}</b><small>{ef.rounds}</small></em>
            ))}
          </div>
        ) : null}
        {pet && pet.id !== shownBeast?.id ? (
          <div className="pet-row">
            {petLook ? <ActorFigure className="pet-fig" look={petLook} /> : null}
            <span>{pet.name}<small>{pet.role === 'pet' ? '携带' : '光环'}</small></span>
          </div>
        ) : <p className="hint">没有携带中的光环</p>}
      </div>
      <div className={['fighter beast-side lane-beast', [bout && shownBeast && bout.await === shownBeast.id ? 'acting' : '', shownBeast && shownBeast.alive === false ? 'down' : ''].filter(Boolean).join(' ')].filter(Boolean).join(' ')}>
        {shownBeast && beastLook ? (
          <>
            <small className="role-flag">召唤兽</small>
            <ActorFigure className="portrait" look={beastLook} />
            <b>{shownBeast.name}</b>{' '}
            <small>{shownBeast.alive === false ? '倒下了' : '出战'}</small>
            <div className="bar"><i className="hp" style={{ width: beastPct + '%' }} /></div>
            <small>{whole(shownBeast.hp)} / {whole(shownBeast.maxHp)}</small>
            {hits(floats, shownBeast.id).map((hit) => (
              <span key={hit.id} className={['float', [hit.crit ? 'crit' : '', hit.kind === 'heal' ? 'heal' : '', hit.kind === 'cast' ? 'cast' : '', hit.kind === 'swing' ? 'swing' : ''].filter(Boolean).join(' ')].filter(Boolean).join(' ')}>{hit.text}</span>
            ))}
          </>
        ) : <p className="hint">没有出战的召唤兽</p>}
      </div>
      <div className="battle-mid">
        {castRead ? (
          <div key={castRead.id} className="cast-read">
            <b>{castRead.who}</b>{' '}
            <span className="read"><i /></span>
            <small>{castRead.name}</small>
          </div>
        ) : null}
        {bout ? (
          <div className={['turnbar', [yours ? 'yours' : '', bout.phase !== 'choose' ? 'over' : ''].filter(Boolean).join(' ')].filter(Boolean).join(' ')}>
            <div className="order">
              {order.map((actor) => {
                const look = actorLook(actor)
                return (
                  <span
                    key={actor.id}
                    className={['order-chip', [actor.id === bout.await ? 'now' : '', actor.alive === false ? 'down' : '', actor.id === profile?.id ? 'self' : '', actor.kind === 'monster' ? 'foe' : '', actor.companion ? 'mate' : '', actor.kind === 'beast' ? 'ally' : ''].filter(Boolean).join(' ')].filter(Boolean).join(' ')}
                  >
                    <i className={'chip-face rank-' + look.rank}><ActorFigure look={look} /></i>
                    <b>{actor.name}</b>
                  </span>
                )
              })}
            </div>
            <p className="turn-line">
              <b>{turnText}</b>
              {yours || yoursBeast ? <span className="your-turn">请出手</span> : null}
              {autoFight ? <small>连招</small> : null}
              {companions ? <small>队友听「{profile?.companionOrderName || '稳打'}」</small> : null}
            </p>
            <div className="order-picks battle">
              {companionOrders.map((item) => (
                <button key={item.id} type="button" className={(profile?.companionOrder || 'steady') === item.id ? 'on' : ''} title={item.hint} onClick={() => void gameClient.act('/api/party/order', { order: item.id })}>{item.name}</button>
              ))}
            </div>
          </div>
        ) : (
          <div className="cadence">
            <div className="swing" title={guarding ? '守势中，这一拍少挨打' : '普通攻击的出手节奏'}>
              <i className={guarding ? 'guard' : ''} style={{ width: readyPct + '%' }} />
            </div>
            <small>{guarding ? '守势' : (beats ? '第 ' + beats + ' 拍' : '等待出手')}{autoFight ? ' · 连招' : ''}</small>
          </div>
        )}
        <div className="battle-log">
          {bout ? <p>{yours ? '轮到你了。选一个动作。' : yoursBeast ? '轮到召唤兽了。选攻击、兽技或防御。' : (bout.phase === 'choose' ? '等待这一手结束。' : turnText)}</p> : chasing ? <p>正在靠近{foeName ? ' ' + foeName : ''}。走进距离后会排成回合。</p> : won ? <p>{lastName ? lastName + ' 已被击败。' : '战斗结束。'}</p> : null}
          {(bout?.log ?? []).slice().reverse().map((line, index) => <p key={'b' + index}>{line}</p>)}
          {battleLog.map((line, index) => <p key={index} className={[line.includes('暴击') ? 'crit' : '', line.includes('守势') ? 'guarded' : ''].filter(Boolean).join(' ')}>{line}</p>)}
        </div>
        {bout && yours ? (
          <div className="bout-actions">
            <button className="cmd atk" type="button" onClick={() => act('attack')}>攻击</button>
            <button className={menu === 'skill' ? 'cmd on' : 'cmd'} type="button" onClick={() => setMenu(menu === 'skill' ? '' : 'skill')}>技能</button>
            <button className={menu === 'item' ? 'cmd on' : 'cmd'} type="button" onClick={() => setMenu(menu === 'item' ? '' : 'item')}>物品</button>
            <button className={guarding ? 'cmd hold' : 'cmd'} type="button" onClick={() => act('defend')}>防御</button>
            <button className="cmd danger" type="button" onClick={() => act('flee')}>逃跑</button>
          </div>
        ) : null}
        {bout && yoursBeast ? (
          <div className="bout-actions">
            <button className="cmd atk" type="button" onClick={() => act('attack')}>攻击</button>
            <button className={menu === 'skill' ? 'cmd on' : 'cmd'} type="button" onClick={() => setMenu(menu === 'skill' ? '' : 'skill')}>兽技</button>
            <button className="cmd" type="button" onClick={() => act('defend')}>防御</button>
          </div>
        ) : null}
        {menu === 'skill' && yours ? (
          <div className="cmd-pop">
            {skills.map((skill) => (
              <button key={skill.slot} className="cmd" type="button" onClick={() => act('skill', { slot: skill.slot })}>{skill.name}{skill.mp ? <small> {skill.mp}</small> : null}</button>
            ))}
          </div>
        ) : null}
        {menu === 'skill' && yoursBeast ? (
          <div className="cmd-pop">
            {beastSkills.map((skill) => (
              <button key={skill.id} className="cmd" type="button" onClick={() => act('skill', { skillId: skill.id })}>{skill.name}</button>
            ))}
            {!beastSkills.length ? <p className="hint">它还没有兽技。</p> : null}
          </div>
        ) : null}
        {menu === 'item' && yours ? (
          <div className="cmd-pop">
            {drinks.map((item: BagItem) => (
              <button key={item.id} className="cmd" type="button" onClick={() => act('item', { itemId: item.id })}>{item.name} ×{item.count}</button>
            ))}
            {!drinks.length ? <p className="hint">背包里没有能在战斗中用的药。</p> : null}
          </div>
        ) : null}
        <div className="row">
          {!bout ? <button className={guarding ? 'btn lantern' : 'btn'} type="button" onClick={() => gameClient.guard()}>守势</button> : null}
          <button className={autoFight ? 'btn lantern' : 'btn'} type="button" onClick={() => gameClient.setAuto(!autoFight)}>{autoFight ? '连招中' : '连招'}</button>
          {!bout ? <button className="btn danger" type="button" onClick={() => gameClient.flee()}>逃跑</button> : null}
          <button className={won ? 'btn lantern' : 'btn'} type="button" onClick={() => gameClient.setView('scene')}>{won ? '胜利，返回地图' : '返回地图'}</button>
          <button className="btn lantern" type="button" disabled={!canCapture || !foe} onClick={() => foe && gameClient.capture(String(foe.id))}>契约</button>
          <button className="btn" type="button" disabled={!canSnare || !foe} onClick={() => foe && gameClient.snare(String(foe.id))}>野捕</button>
        </div>
      </div>
      <div className={['fighter lane-foe', [bout && foe && bout.await === foe.id ? 'acting' : '', yours && foe ? 'marked' : '', foeHurt ? 'hurt' : ''].filter(Boolean).join(' ')].filter(Boolean).join(' ')}>
        <small className="lane-tag">对手</small>
        {foe ? (
          <>
            {yours ? <small className="target-flag">当前目标</small> : null}
            <ActorFigure className="portrait" pip look={foeLook} />
            <b>{foeName}</b>{' '}
            <small>{foeLevel ? foeLevel + '级 · ' : ''}{foeAlive === false ? '已被击败' : (foeCapturable ? (canCapture ? '可以契约' : '可以野捕') : '战斗中')}</small>
            <div className={foeHurt ? 'bar hurt' : 'bar'}><i className="hp foe" style={{ width: foePct + '%' }} /></div>
            <small>{whole(foeHp)} / {whole(foeMaxHp)}</small>
            {foeEffects.length ? (
              <div className="effects">
                {foeEffects.map((ef) => (
                  <em key={ef.id} className={['fx', fxKind(ef.id)].filter(Boolean).join(' ')}><b>{ef.name}</b><small>{ef.rounds}</small></em>
                ))}
              </div>
            ) : null}
            {hits(floats, foe.id).map((hit) => (
              <span key={hit.id} className={['float foe', [hit.crit ? 'crit' : '', hit.kind === 'heal' ? 'heal' : '', hit.kind === 'cast' ? 'cast' : '', hit.kind === 'swing' ? 'swing' : ''].filter(Boolean).join(' ')].filter(Boolean).join(' ')}>{hit.text}</span>
            ))}
          </>
        ) : <p className="hint">{lastName ? lastName + ' 已被击败' : '这场已经结束'}</p>}
      </div>
    </div>
  )
}

function deployedBeast(row: PetRow): BoutActor {
  return { id: row.id || '', name: row.name, hp: row.panel?.hp, maxHp: row.panel?.hp, alive: true, mark: row.templateId, templateId: row.templateId }
}
