/** 电脑端远征窗口：接取、查看服务器状态、选路、返回和领取。侦察派遣留给手机助手。 */

import { useMemo, useState } from 'react'
import { usePanel } from '../panels/usePanel'
import { ExpeditionDetail } from './ExpeditionDetail'
import { ExpeditionMap } from './ExpeditionMap'
import { useExpeditions } from './useExpeditions'
import type { ExpeditionMapConfig } from './expeditionTargets'
import type { ExpeditionOffer, ExpeditionView } from './expeditionTypes'

const FILTERS = [
  { id: 'all', label: '全部' },
  { id: 'available', label: '可接' },
  { id: 'active', label: '进行中' },
  { id: 'ready', label: '可交付' },
  { id: 'history', label: '已结束' },
] as const

type ExpeditionFilter = (typeof FILTERS)[number]['id']

function mapLabel(config: { maps?: { id: string; name?: string }[] } | null, mapId: string | undefined, fallback: string) {
  if (!mapId) return fallback
  return config?.maps?.find((row) => row.id === mapId)?.name ?? fallback
}

export function ExpeditionBoard() {
  const { profile, config } = usePanel({ config: true })
  const { list, loaded, error, stale, busy, connected, reload, run } = useExpeditions(Boolean(profile))
  const [selectedId, setSelectedId] = useState('')
  const [filter, setFilter] = useState<ExpeditionFilter>('all')

  const ready = useMemo(() => list.active.filter((row) => row.status === 'ready'), [list.active])

  const selected = useMemo(() => {
    return list.active.find((row) => row.id === selectedId)
      ?? list.history.find((row) => row.id === selectedId)
      ?? (filter === 'ready' ? ready[0] : null)
      ?? list.active[0]
      ?? list.history[0]
      ?? null
  }, [list, selectedId, filter, ready])

  function accept(offer: ExpeditionOffer) {
    setSelectedId('')
    void run('/api/expeditions/accept', { templateId: offer.templateId }, `accept:${offer.templateId}`)
  }

  function operate(exp: ExpeditionView, path: string, extra: Record<string, unknown> = {}) {
    void run(path, { id: exp.id, revision: exp.revision, ...extra }, exp.id)
  }

  if (!profile) return null

  const townName = mapLabel(config, 'town_starfall', '星落镇')
  const showAvailable = filter === 'all' || filter === 'available'
  const showHistory = filter === 'all' || filter === 'history'
  const showActive = list.active.length > 0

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

      <div className="expedition-filters" role="tablist" aria-label="远征状态筛选">
        {FILTERS.map((row) => (
          <button
            key={row.id}
            type="button"
            role="tab"
            aria-selected={filter === row.id}
            className={filter === row.id ? 'on' : ''}
            onClick={() => setFilter(row.id)}
          >
            {row.label}
          </button>
        ))}
      </div>

      {showActive ? (
        <>
          <h3>进行中</h3>
          {filter === 'ready' && !ready.length ? (
            <p className="empty">现在没有可交付的远征。进行中的条目仍留在这里，方便切回去。</p>
          ) : null}
          {list.active.map((row) => (
            <button
              key={row.id}
              type="button"
              className={['item', 'as-btn', selected?.id === row.id ? 'on' : '', filter === 'ready' && row.status === 'ready' ? 'ready' : ''].filter(Boolean).join(' ')}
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
      ) : filter === 'active' || filter === 'ready' ? (
        <>
          <h3>{filter === 'ready' ? '可交付' : '进行中'}</h3>
          {loaded ? <p className="empty">{filter === 'ready' ? '现在没有可交付的远征。' : '还没有进行中的远征。'}</p> : null}
        </>
      ) : null}

      {showAvailable ? (
        <>
          {list.active.length && !list.available.length && filter === 'all' ? null : (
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
        </>
      ) : null}

      <ExpeditionMap
        expedition={selected}
        config={config as ExpeditionMapConfig | null}
        townName={townName}
      />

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

      {showHistory && list.history.length ? (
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
      ) : showHistory && filter === 'history' && loaded ? (
        <>
          <h3>已结束</h3>
          <p className="empty">还没有已结束的远征。</p>
        </>
      ) : null}
    </div>
  )
}
