/** pinch：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function PinchPanel() {
  const { profile, snap, clock, act, go } = useTown()

  const pinchUntil = Number(snap?.self?.pinchUntil || profile?.pinchUntil || 0)
  const pinchLeft = Math.max(0, pinchUntil - clock)
  const pinchReadyNow = pinchLeft <= 0
  const sprigCount = Number(profile?.sprig || 0)



  return (
    <>
  <div className="cast-board">
    <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
      <path d="M40 58 V22" fill="none" stroke="#3e6b3a" strokeWidth="3" strokeLinecap="round"></path>
      <path d="M40 40 C24 34 14 22 18 12 C32 16 40 28 40 40Z" fill="#7aaa84" stroke="#2f4a28" strokeWidth="1.4"></path>
      <path d="M40 32 C56 26 70 14 66 8 C52 12 44 22 40 32Z" fill="#d5e2b0" stroke="#2f4a28" strokeWidth="1.4"></path>
      <circle cx="40" cy="16" r="3" fill="#e6c56a" stroke="#6b4423" strokeWidth="1"></circle>
    </svg>
    <div>
      <h3>采一枝</h3>
      <p className="lede">站在翠叶森林的林边。捏一枝露芽，手要歇一会儿。</p>
      <p className="lede">不涨采集熟练，也不动地图上的药点。战斗里不能采。露芽不能卖，也不能摆出来。</p>
      <p className="lede">
背包里现有露芽 {sprigCount}。{pinchReadyNow ? '手歇好了。' : '还要歇 ' + Math.ceil(pinchLeft / 1000) + ' 秒。'}
      </p>
      <button className="btn lantern" disabled={Boolean(!pinchReadyNow)} onClick={() => { void (act('/api/pinch')) }}>采露</button>
    </div>
  </div>
    </>
  )
}
