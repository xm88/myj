/** 镇上活动共用的档案、快照、冷却时钟和指令入口。各活动自己的条件和服务器路径不放在这里。 */

import { useEffect, useState } from 'react'
import { gameClient } from '../../core/GameClient'
import { useProfile, useWorld } from '../../stores/hooks'

export function useClock(ms = 1000) {
  const [clock, setClock] = useState(Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setClock(Date.now()), ms)
    return () => window.clearInterval(id)
  }, [ms])
  return clock
}

export function useTown() {
  const profile = useProfile((state) => state.profile) as Record<string, any> | null
  const mapId = useWorld((state) => state.snap?.mapId ?? null)
  const castUntil = useWorld((state) => state.snap?.self?.castUntil)
  const pinchUntil = useWorld((state) => state.snap?.self?.pinchUntil)
  const clock = useClock()
  const snap = {
    mapId,
    self: { castUntil, pinchUntil },
  }
  return {
    profile,
    snap,
    clock,
    act: (path: string, body?: unknown) => gameClient.act(path, body),
    go: (x: number, y: number, act?: 'interact', focus?: string) => gameClient.go(x, y, act, focus),
  }
}
