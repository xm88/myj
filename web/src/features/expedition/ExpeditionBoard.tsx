/** 电脑端远征窗口：接取、查看服务器状态、选路、返回和领取。侦察派遣留给手机助手。 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../core/api'
import { gameClient } from '../../core/GameClient'
import { useProfile, useSession } from '../../stores/hooks'
import { usePanel } from '../panels/usePanel'
import { ExpeditionDetail } from './ExpeditionDetail'
import { ExpeditionMap } from './ExpeditionMap'
import {
  EMPTY_EXPEDITION_LIST,
  type ExpeditionList,
  type ExpeditionOffer,
  type ExpeditionView,
} from './expeditionTypes'

function asList(data: Partial<ExpeditionList> | null | undefined): ExpeditionList {
  return {
    available: Array.isArray(data?.available) ? data.available : [],
    active: Array.isArray(data?.active) ? data.active : [],
    history: Array.isArray(data?.history) ? data.history : [],
  }
}

function mapLabel(config: { maps?: { id: string; name?: string }[] } | null, mapId: string | undefined, fallback: string) {
  if (!mapId) return fallback
  return config?.maps?.find((row) => row.id === mapId)?.name ?? fallback
}

export function ExpeditionBoard() {
  const { profile, config } = usePanel({ config: true })
  const connected = useSession((state) => state.connected)
  const profileEpoch = useProfile((state) => state.profileEpoch)
  const [list, setList] = useState<ExpeditionList>(EMPTY_EXPEDITION_LIST)
  const [selectedId, setSelectedId] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const ticket = useRef(0)
  const wasConnected = useRef(connected)

  const load = useCallback(async () => {
    const mine = ++ticket.current
    try {
      const data = asList(await api<ExpeditionList>('/api/expeditions'))
      if (mine !== ticket.current) return data
      setList(data)
      setLoaded(true)
      setSelectedId((current) => {
        if (current && (data.active.some((row) => row.id === current) || data.history.some((row) => row.id === current))) {
          return current
        }
        return data.active[0]?.id || data.history[0]?.id || ''
      })
      return data
    } catch (err) {
      if (mine !== ticket.current) return null
      const text = err instanceof Error ? err.message : '远征列表没有取到'
      setError(text)
      gameClient.toast(text)
      setLoaded(true)
      return null
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load, profileEpoch])

  useEffect(() => {
    if (connected && !wasConnected.current) void load()
    wasConnected.current = connected
  }, [connected, load])

  const watching = list.active.some((row) => row.status === 'scouting' || row.status === 'adventuring')
  useEffect(() => {
    if (!watching || !connected) return
    const timer = window.setInterval(() => {
      void load()
    }, 4000)
    return () => window.clearInterval(timer)
  }, [watching, connected, load])

  const selected = useMemo(() => {
    return list.active.find((row) => row.id === selectedId)
      ?? list.history.find((row) => row.id === selectedId)
      ?? list.active[0]
      ?? null
  }, [list, selectedId])

  async function run(path: string, body: Record<string, unknown>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await api(path, body)
      await gameClient.refresh()
    } catch (err) {
      const text = err instanceof Error ? err.message : '没做成'
      setError(text)
      gameClient.toast(text)
    } finally {
      await load()
      setBusy(false)
    }
  }

  function accept(offer: ExpeditionOffer) {
    void run('/api/expeditions/accept', { templateId: offer.templateId })
  }

  function operate(exp: ExpeditionView, path: string, extra: Record<string, unknown> = {}) {
    void run(path, { id: exp.id, revision: exp.revision, ...extra })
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
      {error ? <p className="expedition-error" role="alert">{error}</p> : null}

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
