/** 订阅共享远征状态，并在档案变化、重连和侦察进行中向服务器核对。 */

import { useCallback, useEffect, useRef } from 'react'
import { useStore } from 'zustand'
import { useProfile, useSession } from '../../stores/hooks'
import { expeditionStore, loadExpeditions, runExpeditionAction } from './expeditionStore'

export function useExpeditions(enabled = true) {
  const list = useStore(expeditionStore, (state) => state.list)
  const loaded = useStore(expeditionStore, (state) => state.loaded)
  const error = useStore(expeditionStore, (state) => state.error)
  const stale = useStore(expeditionStore, (state) => state.stale)
  const busyKey = useStore(expeditionStore, (state) => state.busyKey)
  const choiceNames = useStore(expeditionStore, (state) => state.choiceNames)
  const connected = useSession((state) => state.connected)
  const profileEpoch = useProfile((state) => state.profileEpoch)
  const wasConnected = useRef(connected)

  const reload = useCallback(() => loadExpeditions(true), [])

  useEffect(() => {
    if (!enabled) return
    void loadExpeditions()
  }, [enabled, profileEpoch])

  useEffect(() => {
    if (!enabled) return
    if (connected && !wasConnected.current) void loadExpeditions(true)
    wasConnected.current = connected
  }, [connected, enabled])

  const watching = list.active.some((row) => row.status === 'scouting' || row.status === 'adventuring')
  useEffect(() => {
    if (!enabled || !watching || !connected) return
    const timer = window.setInterval(() => {
      void loadExpeditions(true)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [watching, connected, enabled])

  return {
    list,
    loaded,
    error,
    stale,
    busyKey,
    busy: Boolean(busyKey),
    choiceNames,
    connected,
    reload,
    run: runExpeditionAction,
  }
}
