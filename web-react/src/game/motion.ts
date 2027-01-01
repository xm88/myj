/** 只跟界面有关的短闪烁和走位朝向。不读战斗公式，也不改任何操作。 */

import { useEffect, useRef, useState } from 'react'
import type { Face } from './look'

/** 别人或怪物这一拍朝哪边、脚还在不在动。 */
export interface Gait {
  face: Face
  step: boolean
}

/** 根据两次快照的位移决定朝向。停下后脚步再留一小会儿。 */
export function useGait(source: () => Array<{ id: string; x: number; y: number }>) {
  const list = source()
  const [gait, setGait] = useState<Record<string, Gait>>({})
  const last = useRef(new Map<string, { x: number; y: number; moved: number; face: Face }>())
  const key = list.map((item) => `${item.id}:${item.x}:${item.y}`).join('|')

  useEffect(() => {
    const now = Date.now()
    const next: Record<string, Gait> = {}
    const seen = new Set<string>()
    for (const item of list) {
      seen.add(item.id)
      const prev = last.current.get(item.id)
      let face: Face = prev?.face ?? 'right'
      let step = false
      if (prev) {
        const dx = item.x - prev.x
        const dy = item.y - prev.y
        if (Math.hypot(dx, dy) > 1.2) {
          face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')
          last.current.set(item.id, { x: item.x, y: item.y, moved: now, face })
          step = true
        } else {
          step = now - prev.moved < 320
          last.current.set(item.id, { ...prev, x: item.x, y: item.y })
        }
      } else {
        last.current.set(item.id, { x: item.x, y: item.y, moved: 0, face })
      }
      next[item.id] = { face, step }
    }
    for (const id of last.current.keys()) {
      if (!seen.has(id)) last.current.delete(id)
    }
    setGait(next)
    // list 内容由 key 代表。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { value: gait }
}

/** 数值往下掉时亮一下，给血条和受击用。第一次出现不算。 */
export function useDropFlash(source: () => number, ms = 280) {
  const value = Number(source())
  const [hot, setHot] = useState(false)
  const last = useRef(Number.NaN)

  useEffect(() => {
    const next = Number(value)
    if (!Number.isFinite(next)) return
    let timer = 0
    if (Number.isFinite(last.current) && next < last.current) {
      setHot(true)
      timer = window.setTimeout(() => {
        setHot(false)
      }, ms)
    }
    last.current = next
    return () => window.clearTimeout(timer)
  }, [value, ms])

  return { value: hot }
}
