/** 远征导航：复用世界地图岛屿布局，并按服务器目标和现有地图配置标出采集点与怪物位置。 */

import { Fragment } from 'react'
import { mapThumb } from '../../game/art'
import { WORLD_MAP_ISLANDS, WORLD_MAP_LINKS, worldIsland } from '../panels/worldMapLayout'
import { openPanel } from '../panels/panelApi'
import { rememberedChoiceName } from './expeditionStore'
import { expeditionTargets, mapDisplayName, type ExpeditionMapConfig } from './expeditionTargets'
import { choiceName, type ExpeditionView } from './expeditionTypes'

const STAGES = [
  { id: 'preparing', label: '接取' },
  { id: 'scouting', label: '侦察' },
  { id: 'clue', label: '线索' },
  { id: 'adventuring', label: '探索' },
  { id: 'explored', label: '返航' },
  { id: 'ready', label: '交付' },
] as const

function stageIndex(status: string) {
  if (status === 'claimed') return STAGES.length
  if (status === 'abandoned') return -1
  return STAGES.findIndex((row) => row.id === status)
}

function localMaps(config: ExpeditionMapConfig | null, mapIds: string[]) {
  return mapIds
    .map((mapId) => config?.maps?.find((row) => row.id === mapId))
    .filter((row): row is NonNullable<typeof row> => Boolean(row && row.width && row.height))
}

export function ExpeditionMap({
  expedition,
  config,
  townName,
}: {
  expedition: ExpeditionView | null
  config: ExpeditionMapConfig | null
  townName: string
}) {
  const status = expedition?.status ?? ''
  const current = stageIndex(status)
  const targets = expeditionTargets(expedition, config)
  const locals = localMaps(config, targets.mapIds).filter((map) => (
    targets.nodes.some((row) => row.mapId === map.id)
    || targets.monsters.some((row) => row.mapId === map.id)
    || targets.npcs.some((row) => row.mapId === map.id)
  ))
  const targetNames = targets.mapIds.map((mapId) => mapDisplayName(config, mapId, mapId))

  return (
    <section className="expedition-map" aria-label="远征航线">
      <div className="expedition-world world" aria-label="远征世界地图">
        <img className="world-bg" src="/art/fi-world-bg.jpg" alt="" />
        <svg className="world-links" viewBox="0 0 100 100" preserveAspectRatio="none">
          {WORLD_MAP_LINKS.map(([a, b]) => {
            const from = worldIsland(a)
            const to = worldIsland(b)
            if (!from || !to) return null
            return (
              <Fragment key={a + b}>
                <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
              </Fragment>
            )
          })}
        </svg>
        {WORLD_MAP_ISLANDS.map((island) => {
          const targeted = targets.mapIds.includes(island.id)
          const name = mapDisplayName(config, island.id, island.id)
          return (
            <div
              key={island.id}
              className={['isle', targeted ? 'expedition-target' : ''].filter(Boolean).join(' ')}
              style={{ left: `${island.x}%`, top: `${island.y}%` }}
              data-map-id={island.id}
            >
              <img src={mapThumb(island.id)} alt="" />
              <b>{name}</b>
              {targeted ? <small>远征目标</small> : island.id === 'town_starfall' ? <small>{townName} · 旅团</small> : null}
            </div>
          )
        })}
      </div>

      {locals.map((map) => {
        const width = Number(map.width)
        const height = Number(map.height)
        const nodes = targets.nodes.filter((row) => row.mapId === map.id)
        const monsters = targets.monsters.filter((row) => row.mapId === map.id)
        const npcs = targets.npcs.filter((row) => row.mapId === map.id)
        return (
          <div key={map.id} className="expedition-local" data-local-map={map.id}>
            <p className="expedition-local-title">
              {map.name || map.id}
              {' '}
              <small>
                {width}
                ×
                {height}
              </small>
            </p>
            <div
              className="expedition-local-board"
              style={{ aspectRatio: `${width} / ${height}` }}
              aria-label={`${map.name || map.id}目标位置`}
            >
              {nodes.map((node) => (
                <i
                  key={node.id}
                  className="expedition-mark node"
                  data-node-id={node.id}
                  style={{ left: `${(node.x / width) * 100}%`, top: `${(node.y / height) * 100}%` }}
                  title={`${node.name} ${node.x},${node.y}`}
                >
                  采
                </i>
              ))}
              {monsters.map((mob) => (
                <i
                  key={`${mob.monsterId}:${mob.x}:${mob.y}`}
                  className="expedition-mark monster"
                  data-monster-id={mob.monsterId}
                  style={{ left: `${(mob.x / width) * 100}%`, top: `${(mob.y / height) * 100}%` }}
                  title={`${mob.name} ${mob.x},${mob.y}`}
                >
                  怪
                </i>
              ))}
              {npcs.map((npc) => (
                <i
                  key={npc.npcId}
                  className="expedition-mark npc"
                  data-npc-id={npc.npcId}
                  style={{ left: `${(npc.x / width) * 100}%`, top: `${(npc.y / height) * 100}%` }}
                  title={`${npc.name} ${npc.x},${npc.y}`}
                >
                  人
                </i>
              ))}
            </div>
          </div>
        )
      })}

      <ul className="expedition-target-list">
        {targetNames.length ? <li>目标地图：{targetNames.join('、')}</li> : <li>接下远征后，会在世界地图上标出目标岛屿。</li>}
        {targets.nodes.map((node) => (
          <li key={`${node.mapId}:${node.id}`}>
            采集点 {node.name}（{node.id}）· {mapDisplayName(config, node.mapId)} {node.x},{node.y}
          </li>
        ))}
        {targets.monsters.map((mob) => (
          <li key={`${mob.mapId}:${mob.monsterId}:${mob.x}:${mob.y}`}>
            怪物 {mob.name}（{mob.monsterId}）· {mapDisplayName(config, mob.mapId)} {mob.x},{mob.y}
          </li>
        ))}
        {targets.npcs.map((npc) => (
          <li key={`${npc.mapId}:${npc.npcId}`}>
            人物 {npc.name}（{npc.npcId}）· {mapDisplayName(config, npc.mapId)} {npc.x},{npc.y}
          </li>
        ))}
      </ul>

      <div className="row expedition-map-acts">
        <button className="btn light" type="button" onClick={() => openPanel('travel')}>打开世界地图</button>
      </div>

      <ol className="expedition-stages">
        {STAGES.map((row, index) => {
          const done = current > index || status === 'claimed'
          const on = current === index
          return (
            <li key={row.id} className={[done ? 'done' : '', on ? 'on' : ''].filter(Boolean).join(' ')}>
              {row.label}
            </li>
          )
        })}
      </ol>
      {expedition ? (
        <p className="expedition-map-note">
          {expedition.statusName}
          {expedition.choiceId ? ` · ${choiceName(expedition, rememberedChoiceName(expedition))}` : ''}
        </p>
      ) : (
        <p className="expedition-map-note">接下远征后，航线会按服务器进度点亮，并标出配置里的真实目标。</p>
      )}
    </section>
  )
}
