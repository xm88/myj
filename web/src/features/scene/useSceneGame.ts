/** 场景读取世界、档案和界面操作。 */

import { useRef } from 'react'
import { gameClient } from '../../core/GameClient'
import { useProfile, useUi, useWorld } from '../../stores/hooks'
import { uiStore } from '../../stores/uiStore'
import type { SceneGame, SceneTimers } from './sceneShared'

export function useSceneGame() {
  const snap = useWorld((state) => state.snap)
  const intent = useWorld((state) => state.intent)
  const floatHits = useWorld((state) => state.floats)
  const profile = useProfile((state) => state.profile)
  const config = useProfile((state) => state.config)
  const castSeq = useUi((state) => state.castSeq)
  const game: SceneGame = {
    snap,
    intent,
    floats: floatHits,
    profile,
    config,
    castSeq,
    go: (x: number, y: number, act?: 'interact', focus?: string) => gameClient.go(x, y, act, focus),
    goAcross: (worldX: number, worldY: number, mapId: string, act?: 'interact', focus?: string) => gameClient.goAcross(worldX, worldY, mapId, act, focus),
    fight: (id: string) => gameClient.fight(id),
    act: (path: string, body?: unknown) => gameClient.act(path, body),
    get callName() { return uiStore.getState().callName },
    set callName(value: string) { uiStore.setState({ callName: value }) },
    get stallFocus() { return uiStore.getState().stallFocus },
    set stallFocus(value: string) { uiStore.setState({ stallFocus: value }) },
    get panel() { return uiStore.getState().panel },
    set panel(value: string) { uiStore.setState({ panel: value }) },
  }
  const boardBox = useRef<HTMLDivElement | null>(null)
  const timerBox = useRef<SceneTimers>({ observer: null, clickTimer: 0, castFxTimer: 0, veilTimer: 0 })
  return { game, boardBox, timers: timerBox.current }
}
