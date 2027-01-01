/** 附近名册：人物、怪物、旅人。怪物按模板聚合，和地图同一套。 */

import { useEffect, useState } from 'react'
import { ActorFigure } from '../../components/ActorFigure'
import { gameClient } from '../../core/GameClient'
import { nearestPacks } from '../../game/crowd'
import { lookForMonster, lookForNpc, lookForTraveler, paletteOf, sashOf } from '../../game/look'
import { nodeFocus, npcAction, npcFocus, npcHint, npcMark } from '../../game/npc'
import { useProfile, useWorld } from '../../stores/hooks'
import { uiStore } from '../../stores/uiStore'

export function Roster() {
  const snapMap = useWorld((state) => state.snap?.mapId)
  const profileMap = useProfile((state) => state.profile?.mapId)
  const mapId = snapMap || profileMap || ''
  const entities = useWorld((state) => state.snap?.entities)
  const self = useWorld((state) => state.snap?.self)
  const profile = useProfile((state) => state.profile)
  const config = useProfile((state) => state.config)
  const kind = config?.maps?.find((item: any) => item.id === mapId)?.kind
  const [tab, setTab] = useState<'people' | 'mobs' | 'players'>(kind === 'town' ? 'people' : 'mobs')

  useEffect(() => {
    setTab(kind === 'town' ? 'people' : 'mobs')
  }, [kind, mapId])

  const npcs = (config?.npcs ?? []).filter((npc: any) => npc.mapId === mapId)
  const rank: Record<string, number> = { turnin: 0, talk: 1, offer: 2, progress: 3, '': 4 }
  const people = [...npcs].sort((a, b) => (rank[npcMark(a, profile as never)] ?? 4) - (rank[npcMark(b, profile as never)] ?? 4))
  const nodes = config?.maps?.find((item: any) => item.id === mapId)?.nodes ?? []
  const monsters = (entities ?? []).filter((entity: any) => entity.kind === 'monster' && entity.alive && !entity.seam && (!entity.mapId || entity.mapId === mapId))
  const who = self ?? { x: profile?.x ?? 0, y: profile?.y ?? 0 }
  const packs = nearestPacks(
    monsters.map((entity: any) => ({
      id: entity.id,
      name: entity.name ?? '',
      templateId: entity.templateId ?? entity.id,
      x: entity.x,
      y: entity.y,
      role: entity.role,
      capturable: entity.capturable,
      hp: entity.hp,
      maxHp: entity.maxHp,
    })),
    who,
  )
  const players = (entities ?? []).filter((entity: any) => entity.kind === 'player' && !entity.seam && (!entity.mapId || entity.mapId === mapId))
  const dyeRows = (config?.dyes ?? profile?.dyes ?? []) as { id?: string; coat?: string; trim?: string; hair?: string }[]
  const sashRows = (config?.sashes ?? profile?.sashes ?? []) as { id?: string; color?: string }[]

  function roleName(role?: string) {
    if (role === 'boss') return '首领'
    if (role === 'elite') return '精英'
    if (role === 'world') return '稀有'
    return ''
  }

  function regardLine(id: string) {
    const row = ((profile as { regards?: { id: string; n?: number; tierName?: string; cap?: number }[] } | null)?.regards ?? []).find((item: any) => item.id === id)
    if (!row?.n) return ''
    return `${row.tierName} ${row.n}/${row.cap}`
  }

  function call(name: string) {
    uiStore.setState({ callName: name, chatChannel: 'map' })
  }

  return (
    <>
      <div className="roster-tabs">
        <button className={tab === 'people' ? 'on' : ''} type="button" onClick={() => setTab('people')}>人物 {npcs.length + nodes.length}</button>
        <button className={tab === 'mobs' ? 'on' : ''} type="button" onClick={() => setTab('mobs')}>怪物 {monsters.length}</button>
        <button className={tab === 'players' ? 'on' : ''} type="button" onClick={() => setTab('players')}>旅人 {players.length}</button>
      </div>
      {tab === 'people' ? (
        <>
          {!npcs.length && !nodes.length ? <p className="hint">这里没有可以对话的人。</p> : null}
          {people.map((npc: any) => {
            const mark = npcMark(npc, profile as never)
            return (
              <div key={npc.id} className="who">
                <ActorFigure className="roster-fig" look={lookForNpc(npc.id, npc.title, npc.panels)} />
                <span>
                  <b>{mark === 'turnin' ? <i className="qmark">?</i> : mark === 'offer' || mark === 'talk' ? <i className="qmark">!</i> : null}{npc.name}</b>{' '}
                  <small>{npcHint(npc, profile as never)}{regardLine(npc.id) ? ` · ${regardLine(npc.id)}` : ''}</small>
                </span>
                <button type="button" onClick={() => gameClient.go(npc.x, npc.y, 'interact', npcFocus(npc.id))}>{npcAction(mark)}</button>
              </div>
            )
          })}
          {nodes.map((node: any) => (
            <div key={node.id} className="who">
              <span><b>{node.name}</b><small>采集</small></span>
              <button type="button" onClick={() => gameClient.go(node.x, node.y, 'interact', nodeFocus(node.id))}>采集</button>
            </div>
          ))}
        </>
      ) : null}
      {tab === 'mobs' ? (
        <>
          {!packs.length ? <p className="hint">这片地方现在没有怪物。</p> : null}
          {packs.map((pack: any) => {
            const tint = config?.monsters?.find((item: any) => item.id === pack.templateId)?.tint
            const level = config?.monsters?.find((item: any) => item.id === pack.templateId)?.level
            return (
              <div key={pack.templateId} className="who">
                <ActorFigure className="roster-fig" look={lookForMonster(pack.templateId, pack.role, tint)} />
                <span>
                  <b>{pack.name}{pack.count > 1 ? ` ×${pack.count}` : ''}</b>{' '}
                  <small>{[roleName(pack.role), (level ?? '?') + '级', pack.capturable ? '可契约' : ''].filter(Boolean).join(' · ')}</small>
                  {pack.maxHp ? <i className="hpbar"><b style={{ width: Math.max(0, ((pack.hp ?? 0) / pack.maxHp) * 100) + '%' }} /></i> : null}
                </span>
                <span className="acts">
                  <button className="fight" type="button" onClick={() => gameClient.fight(pack.id)}>战斗</button>
                  {pack.capturable ? <button type="button" onClick={() => gameClient.capture(pack.id)}>契约</button> : null}
                  {pack.capturable ? <button type="button" onClick={() => gameClient.snare(pack.id)}>野捕</button> : null}
                </span>
              </div>
            )
          })}
        </>
      ) : null}
      {tab === 'players' ? (
        <>
          {!players.length ? <p className="hint">旁边没有别的旅人。</p> : null}
          {players.map((player: any) => (
            <div key={player.id} className="who">
              <ActorFigure className="roster-fig" look={lookForTraveler(player.id || '', player.templateId, paletteOf(player.dye, dyeRows), sashOf(player.sash, sashRows))} />
              <span><b>{player.name}</b>{player.title ? <small>{player.title}</small> : null}</span>
              <button type="button" onClick={() => call(player.name || '')}>交谈</button>
              <button type="button" onClick={() => gameClient.act('/api/party/invite', { name: player.name })}>组队</button>
            </div>
          ))}
        </>
      ) : null}
    </>
  )
}
