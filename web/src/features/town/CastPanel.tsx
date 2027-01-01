/** cast：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function CastPanel() {
  const { profile, snap, clock, act, go } = useTown()

  const castUntil = Number(snap?.self?.castUntil || profile?.castUntil || 0)
  const castLeft = Math.max(0, castUntil - clock)
  const castReadyNow = castLeft <= 0



  return (
    <>
  <div className="cast-board">
    <svg className="rod" viewBox="0 0 88 48" aria-hidden="true">
      <path d="M10 36 Q36 10 78 8" fill="none" stroke="#6b3a1e" strokeWidth="3" strokeLinecap="round"></path>
      <path d="M78 8 Q66 22 48 34" fill="none" stroke="#d5eef2" strokeWidth="1.4"></path>
      <circle cx="48" cy="34" r="3.2" fill="#7eb8c9" stroke="#2a1810" strokeWidth="1"></circle>
    </svg>
    <div>
      <h3>抛一竿</h3>
      <p className="lede">站在星落镇或月光湖边上。钓上一条银鳞鱼，竿要歇一会儿。</p>
      <p className="lede">不涨采集熟练，也不动地图上的鱼点。战斗里不能抛。</p>
      <p className="lede">{castReadyNow ? '竿歇好了。' : '竿还要歇 ' + Math.ceil(castLeft / 1000) + ' 秒。'}</p>
      <button className="btn lantern" disabled={Boolean(!castReadyNow)} onClick={() => { void (act('/api/cast')) }}>抛竿</button>
    </div>
  </div>
    </>
  )
}
