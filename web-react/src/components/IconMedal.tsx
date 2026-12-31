/** 徽章图标：使用处理后的透明素材地址展示图标，地址变化时重新加载。 */

import { useEffect, useState } from 'react'
import { medalUrl } from '../game/art'

export function IconMedal({ src, tiny }: { src: string; tiny?: boolean }) {
  const [shown, setShown] = useState(src)

  useEffect(() => {
    setShown(src)
    let cancelled = false
    void medalUrl(src).then((url) => {
      if (!cancelled) setShown(url)
    })
    return () => {
      cancelled = true
    }
  }, [src])

  return <img className={tiny ? 'icon tiny' : 'icon'} src={shown} alt="" />
}
