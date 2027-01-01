/** tea：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { handoffStore } from '../panels/panelHandoff'
import { useTown } from './useTown'

export function TeaPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const handoff = handoffStore.getState()
  const [teaName, setTeaName] = useState(handoff.teaName)
  const [teaPick, setTeaPick] = useState('own')
  const [teaWithPick, setTeaWithPick] = useState('across')
  const [teaMode, setTeaMode] = useState(handoff.teaMode)
  const teaAlone = (profile?.tea?.alone ?? []) as { id: string; text: string }[]
  const teaWithLines = (profile?.tea?.with ?? []) as { id: string; text: string }[]
  const teaLeft = Math.max(0, Number(profile?.tea?.until || 0) - clock)
  const teaReadyNow = teaLeft <= 0

function sitTea() {
  if (!teaReadyNow) return
  if (teaMode === 'with') {
    if (!teaName.trim()) return
    void act('/api/tea', { id: teaWithPick, name: teaName.trim() })
    return
  }
  void act('/api/tea', { id: teaPick })
}

  return (
    <>
  <div className="cast-board">
    <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
      <path d="M18 26 H58 V40 C58 50 48 56 38 56 C28 56 18 50 18 40 Z" fill="#f4e2c4" stroke="#6b4423" strokeWidth="2"></path>
      <path d="M58 30 H70 C76 30 76 42 68 42 H58" fill="none" stroke="#6b4423" strokeWidth="2"></path>
      <path d="M30 22 C32 16 36 16 38 22" fill="none" stroke="#c9a15a" strokeWidth="1.6" strokeLinecap="round"></path>
      <path d="M24 60 H54" stroke="#6b4423" strokeWidth="2" strokeLinecap="round"></path>
    </svg>
    <div>
      <h3>坐一会儿</h3>
      <p className="lede">茶席只在星落镇。可以自己坐，也可以请已经在镇上的好友。话从下面选，不能自己写，也不送东西。</p>
      <p className="lede">不加金币，不改属性。人还能走动。{teaReadyNow ? '可以入座。' : '茶还温着，再等 ' + Math.ceil(teaLeft / 1000) + ' 秒。'}</p>
    </div>
  </div>
  <div className="seg thin">
    <button className={[(teaMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setTeaMode('alone') }}>自己坐</button>
    <button className={[(teaMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setTeaMode('with') }}>请好友</button>
  </div>
  {(teaMode === 'alone') ? (<>
    {((teaAlone) ?? []).map((line: any) => (
      <Fragment key={line.id}>
<div className={['item', (teaPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>{line.text}</span>
      <button className="btn light" type="button" onClick={(ev) => { setTeaPick(line.id) }}>选这句</button>
    </div>
      </Fragment>
    ))}
  </>) : (<>
    <div className="row">
      <input placeholder="好友名字" value={teaName} onChange={(ev) => setTeaName(ev.target.value)} />
    </div>
    {((teaWithLines) ?? []).map((line: any) => (
      <Fragment key={line.id}>
<div className={['item', (teaWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>{line.text}</span>
      <button className="btn light" type="button" onClick={(ev) => { setTeaWithPick(line.id) }}>选这句</button>
    </div>
      </Fragment>
    ))}
  </>)}
  <div className="row">
    <button className="btn lantern" type="button" disabled={Boolean(!teaReadyNow || (teaMode === 'with' && !teaName.trim()))} onClick={sitTea}>入座</button>
  </div>
    </>
  )
}
