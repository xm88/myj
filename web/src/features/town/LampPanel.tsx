/** lamp：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function LampPanel() {
  const { profile, snap, clock, act, go } = useTown()

  const onLake = (snap?.mapId || profile?.mapId) === 'wild_moonlake'
  const lampToday = Boolean(profile?.lamp?.today)
  const lampRows = (profile?.lamp?.rows ?? []) as { name?: string }[]



  return (
    <>
  <div className="cast-board">
    <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
      <path d="M44 8 V18" stroke="#6b4423" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M30 22 H58 L52 48 H36 Z" fill="#f6d48a" stroke="#c4513a" strokeWidth="2"></path>
      <circle cx="44" cy="34" r="6" fill="#fff6d2"></circle>
      <path d="M34 52 H54" stroke="#3d7f8a" strokeWidth="3" strokeLinecap="round"></path>
      <path d="M28 58 H60" stroke="#1c4a58" strokeWidth="2" strokeLinecap="round" opacity="0.45"></path>
    </svg>
    <div>
      <h3>放一盏</h3>
      <p className="lede">人在{profile?.lamp?.mapName || '月光湖'}边上，一天放一盏。灯停在水面上，只供看。</p>
      <p className="lede">不钓鱼，不改抛竿，也不动背包。湖上现在 {profile?.lamp?.count || 0}/{profile?.lamp?.cap || 12} 盏。</p>
      <p className="lede">{lampToday ? '今天这一盏已经放过了。' : (onLake ? '今天还可以放一盏。' : '先到月光湖再放。')}</p>
      <button className="btn lantern" type="button" disabled={Boolean(lampToday || !onLake)} onClick={() => { void (act('/api/lamp')) }}>放河灯</button>
    </div>
  </div>
  {(!lampRows.length) ? (<p className="empty">今天的湖面上还没有灯。</p>) : null}
  {((lampRows) ?? []).map((lamp: any, index: number) => (
    <Fragment key={index}>
<div className="item">
    <span>
{lamp.name || '河灯'}
      <small> · 水面上</small>
    </span>
  </div>
    </Fragment>
  ))}
    </>
  )
}
