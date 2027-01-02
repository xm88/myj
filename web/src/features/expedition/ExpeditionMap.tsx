/** 远征航线示意：只根据服务器状态点亮阶段，不在本地推演进度。 */

import { rememberedChoiceName } from './expeditionStore'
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
  const index = STAGES.findIndex((row) => row.id === status)
  return index
}

export function ExpeditionMap({
  expedition,
  mapName,
  townName,
}: {
  expedition: ExpeditionView | null
  mapName: string
  townName: string
}) {
  const status = expedition?.status ?? ''
  const current = stageIndex(status)
  const exploring = status === 'adventuring' || status === 'explored' || status === 'ready' || status === 'claimed'
  const scouting = status === 'scouting' || status === 'clue' || exploring

  return (
    <section className="expedition-map" aria-label="远征航线">
      <div className="expedition-route">
        <div className={['expedition-port', status ? 'on' : ''].filter(Boolean).join(' ')}>
          <b>{townName}</b>
          <small>旅团</small>
        </div>
        <i className={['expedition-lane', scouting ? 'on' : ''].filter(Boolean).join(' ')} aria-hidden="true" />
        <div className={['expedition-port', exploring ? 'on' : ''].filter(Boolean).join(' ')}>
          <b>{mapName}</b>
          <small>{exploring ? '探索中' : '航路'}</small>
        </div>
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
        <p className="expedition-map-note">接下远征后，航线会按服务器进度点亮。</p>
      )}
    </section>
  )
}
