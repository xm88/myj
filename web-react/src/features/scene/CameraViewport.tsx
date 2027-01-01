/** 自由镜头视口：尺寸变化时更新镜头，点地走路。 */

import { useEffect, type ReactNode } from 'react'
import type { SceneBoardModel } from './useSceneBoard'

export function CameraViewport({ scene, children }: { scene: SceneBoardModel; children: ReactNode }) {
  const { boardBox, walk, viewBox } = scene
  useEffect(() => {
    const el = boardBox.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const apply = () => {
      viewBox.value = { w: el.clientWidth || 960, h: el.clientHeight || 540 }
    }
    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(el)
    return () => observer.disconnect()
  }, [boardBox, viewBox])
  return (
    <div className="scene" ref={boardBox} onClick={walk}>
      {children}
    </div>
  )
}
