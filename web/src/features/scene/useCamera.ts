/** 自由镜头：视口尺寸、地块铺开和世界坐标换算。 */

import { useEffect, useState, type RefObject } from 'react'
import { frameOf, worldToScreen, type Chunk } from '../../game/camera'
import type { SceneGame, SceneTimers } from './sceneShared'

export function useCamera(game: SceneGame, boardBox: RefObject<HTMLDivElement | null>, timers: SceneTimers) {
const [view, setView] = useState({ w: 960, h: 540 })
useEffect(() => {
  const el = boardBox.current
  if (!el || typeof ResizeObserver === 'undefined') return
  const apply = () => {
    setView({ w: el.clientWidth || 960, h: el.clientHeight || 540 })
  }
  apply()
  timers.observer = new ResizeObserver(apply)
  timers.observer.observe(el)
  return () => timers.observer?.disconnect()
}, [])

const mapId = (game.snap?.mapId || game.profile?.mapId || 'town_starfall')
const map = (game.config?.maps?.find((item: { id: string }) => item.id === mapId))
const self = (game.snap?.self ?? { x: game.profile?.x ?? 0, y: game.profile?.y ?? 0, hp: 0, maxHp: 0, mp: 0, maxMp: 0, worldX: undefined as number | undefined, worldY: undefined as number | undefined, originX: 0, originY: 0 })
const chunks = (() => {
  const raw = game.snap?.chunks
  if (Array.isArray(raw) && raw.length) {
    return raw.map((chunk) => ({
      id: chunk.id,
      name: chunk.name,
      kind: chunk.kind,
      width: Number(chunk.width) || 1,
      height: Number(chunk.height) || 1,
      originX: Number(chunk.originX) || 0,
      originY: Number(chunk.originY) || 0,
    }))
  }
  if (!map) return []
  return [{
    id: map.id,
    name: map.name,
    kind: map.kind,
    width: map.width || 1,
    height: map.height || 1,
    originX: Number(self.originX) || 0,
    originY: Number(self.originY) || 0,
  }]
})()
const hereChunk = (chunks.find((chunk) => chunk.id === mapId) ?? chunks[0])
const selfWorld = (() => {
  if (self.worldX != null && self.worldY != null) return { x: Number(self.worldX), y: Number(self.worldY) }
  const origin = hereChunk
  return { x: (origin?.originX ?? 0) + Number(self.x), y: (origin?.originY ?? 0) + Number(self.y) }
})()
const frame = (frameOf(selfWorld.x, selfWorld.y, view.w, view.h, Number(game.snap?.camera) || 1100))
const drawChunks = ([...chunks].sort((a, b) => Number(a.id === mapId) - Number(b.id === mapId)))

function chunkBox(chunk: Chunk) {
  const point = worldToScreen(frame, chunk.originX, chunk.originY)
  return {
    left: `${point.x}px`,
    top: `${point.y}px`,
    width: `${chunk.width * frame.scale}px`,
    height: `${chunk.height * frame.scale}px`,
  }
}
function worldOf(id: string, x: number, y: number) {
  const chunk = chunks.find((item) => item.id === id)
  if (!chunk) return { x, y }
  return { x: chunk.originX + x, y: chunk.originY + y }
}
function onScreen(wx: number, wy: number) {
  const point = worldToScreen(frame, wx, wy)
  return point.x >= -80 && point.y >= -80 && point.x <= frame.viewW + 80 && point.y <= frame.viewH + 80
}
const mini = (() => {
  const aspect = 148 / 98
  const width = frame.span * 1.15
  const height = width / aspect
  return { minX: frame.camX - width / 2, minY: frame.camY - height / 2, width, height }
})()
function mm(wx: number, wy: number) {
  const box = mini
  return { left: `${((wx - box.minX) / box.width) * 100}%`, top: `${((wy - box.minY) / box.height) * 100}%` }
}
function land(chunk: Chunk) {
  const box = mini
  return {
    left: `${((chunk.originX - box.minX) / box.width) * 100}%`,
    top: `${((chunk.originY - box.minY) / box.height) * 100}%`,
    width: `${(chunk.width / box.width) * 100}%`,
    height: `${(chunk.height / box.height) * 100}%`,
  }
}
function pinWorld(wx: number, wy: number) {
  const point = worldToScreen(frame, wx, wy)
  return { left: `${point.x}px`, top: `${point.y}px` }
}

  return {
    view,
    setView,
    mapId,
    map,
    self,
    chunks,
    hereChunk,
    selfWorld,
    frame,
    drawChunks,
    chunkBox,
    worldOf,
    onScreen,
    mini,
    mm,
    land,
    pinWorld,
  }
}

export type SceneCamera = ReturnType<typeof useCamera>
