/** 电脑端远征窗口：接取、查看服务器状态、选路、返回和领取。侦察派遣留给手机助手。 */

import { useMemo, useState } from 'react'
import { usePanel } from '../panels/usePanel'
import { ExpeditionDetail } from './ExpeditionDetail'
import { ExpeditionMap } from './ExpeditionMap'
import { useExpeditions } from './useExpeditions'
import type { ExpeditionOffer, ExpeditionView } from './expeditionTypes'

function mapLabel(config: { maps?: { id: string; name?: string }[] } | null, mapId: string | undefined, fallback: string) {
  if (!mapId) return fallback
  return config?.maps?.find((row) => row.id === mapId)?.name ?? fallback
}

export function ExpeditionBoard() {
  const { profile, config } = usePanel({ config: true })
  const { list, loaded, error, stale, busy, connected, reload, run } = useExpeditions(Boolean(profile))
  const [selectedId, setSelectedId] = useState('')

  const selected = useMemo(() => {
    return list.active.find((row) => row.id === selectedId)
      ?? list.history.find((row) => row.id === selectedId)
      ?? list.active[0]
      ?? list.history[0]
      ?? null
  }, [list, selectedId])

  function accept(offer: ExpeditionOffer) {
    void run('/api/expeditions/accept', { templateId: offer.templateId }, `accept:${offer.templateId}`)
  }

  function operate(exp: ExpeditionView, path: string, extra: Record<string, unknown> = {}) {
    void run(path, { id: exp.id, revision: exp.revision, ...extra }, exp.id)
  }

  if (!profile) return null

  const townName = mapLabel(config, 'town_starfall', '星落镇')
  const destName = mapLabel(config, selected?.mapId || list.available[0]?.mapId, '翠叶森林')

  return (
    <div className="expedition-board">
      {list.active.length ? null : (
        <p className="lede">莎雅把失踪航船的残讯交给旅团。低等级旅人也可以接「云海失航」。进度和奖励都以服务器为准。</p>
      )}
      {!connected ? <p className="empty">正在重连。连上后会再向服务器核对远征进度。</p> : null}
      {error ? (
        <p className="expedition-error" role="alert">
          {error}
          {stale ? ' 仍显示上次成功取到的远征。' : ''}
          {' '}
          <button className="btn light" type="button" onClick={() => void reload()}>重试</button>
        </p>
      ) : null}

      <ExpeditionMap expedition={selected} mapName={destName} townName={townName} />

      {list.active.length && !list.available.length ? null : (
        <>
          <h3>可以接</h3>
          {!loaded ? <p className="empty">正在向服务器核对远征。</p> : null}
          {loaded && !list.available.length ? <p className="empty">现在没有可接的远征。</p> : null}
        </>
      )}
      {list.available.map((offer) => (
        <div key={offer.templateId} className="item expedition-offer">
          <div>
            <b>{offer.name}</b>
            {' '}
            <small>
              {offer.minLevel}
              级可接
            </small>
            {offer.desc ? <small className="qdesc">{offer.desc}</small> : null}
          </div>
          <button className="btn lantern" type="button" disabled={busy} onClick={() => accept(offer)}>接下</button>
        </div>
      ))}

      {list.active.length === 1 ? null : (
        <>
          <h3>进行中</h3>
          {loaded && !list.active.length ? <p className="empty">还没有进行中的远征。</p> : null}
          {list.active.map((row) => (
            <button
              key={row.id}
              type="button"
              className={['item', 'as-btn', selected?.id === row.id ? 'on' : ''].filter(Boolean).join(' ')}
              onClick={() => setSelectedId(row.id)}
            >
              <div>
                <b>{row.name}</b>
                {' '}
                <small>{row.statusName}</small>
              </div>
            </button>
          ))}
        </>
      )}

      {selected && (list.active.some((row) => row.id === selected.id) || list.history.some((row) => row.id === selected.id)) ? (
        <ExpeditionDetail
          expedition={selected}
          busy={busy}
          config={config}
          onChoose={(choiceId) => operate(selected, '/api/expeditions/choose', { choiceId })}
          onReturn={() => operate(selected, '/api/expeditions/choose', { choiceId: 'return' })}
          onClaim={() => operate(selected, '/api/expeditions/claim')}
          onAbandon={() => operate(selected, '/api/expeditions/abandon')}
        />
      ) : null}

      {list.history.length ? (
        <>
          <h3>已结束</h3>
          {list.history.map((row) => (
            <button
              key={row.id}
              type="button"
              className={['item', 'as-btn', selected?.id === row.id ? 'on' : ''].filter(Boolean).join(' ')}
              onClick={() => setSelectedId(row.id)}
            >
              <div>
                <b>{row.name}</b>
                {' '}
                <small>{row.statusName}</small>
              </div>
            </button>
          ))}
        </>
      ) : null}
    </div>
  )
}
