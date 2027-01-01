/** parasol：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function ParasolPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [parasolTab, setParasolTab] = useState('hoist')
  const [canopyPick, setCanopyPick] = useState('oil')
  const [parasolPick, setParasolPick] = useState('still')
  const [parasolWithPick, setParasolWithPick] = useState('share')
  const [parasolName, setParasolName] = useState('')
  const [parasolMode, setParasolMode] = useState('alone')
  const parasolCanopyRows = (profile?.parasol?.canopy?.canopies ?? []) as { id: string; name: string; color?: string; text: string }[]
  const parasolAloneLines = (profile?.parasol?.ask?.alone ?? []) as { id: string; text: string }[]
  const parasolWithLines = (profile?.parasol?.ask?.with ?? []) as { id: string; text: string }[]
  const hoistToday = Boolean(profile?.parasol?.hoist?.today)
  const canopyToday = Boolean(profile?.parasol?.canopy?.today)
  const hoistFull = Number(profile?.parasol?.hoist?.count || 0) >= Number(profile?.parasol?.hoist?.cap || 6)
  const canopyFull = Number(profile?.parasol?.canopy?.count || 0) >= Number(profile?.parasol?.canopy?.cap || 6)
  const whiskLeft = Math.max(0, Number(profile?.parasol?.whisk?.until || 0) - clock)
  const whiskReadyNow = whiskLeft <= 0
  const parasolLeft = Math.max(0, Number(profile?.parasol?.ask?.until || 0) - clock)
  const parasolReadyNow = parasolLeft <= 0
  const hoistRows = (profile?.parasol?.hoist?.rows ?? []) as { name?: string }[]
  const shownCanopies = (profile?.parasol?.canopy?.rows ?? []) as { name?: string; canopyName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkParasol(kind: 'hoist' | 'canopy' | 'whisk' | 'ask') {
  const spot = profile?.parasol?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setParasolCanopy() {
  if (canopyToday || canopyFull) return
  void act('/api/canopy', { id: canopyPick })
}
function askParasol() {
  if (!parasolReadyNow) return
  if (parasolMode === 'with') {
    if (!parasolName.trim()) return
    void act('/api/parasol', { id: parasolWithPick, name: parasolName.trim() })
    return
  }
  void act('/api/parasol', { id: parasolPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(parasolTab === 'hoist' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setParasolTab('hoist') }}>撑伞</button>
    <button className={[(parasolTab === 'canopy' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setParasolTab('canopy') }}>换伞</button>
    <button className={[(parasolTab === 'whisk' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setParasolTab('whisk') }}>拂伞</button>
    <button className={[(parasolTab === 'ask' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setParasolTab('ask') }}>问伞</button>
  </div>
  {(parasolTab === 'hoist') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M44 54 V30" stroke="#6b4423" strokeWidth="2" strokeLinecap="round"></path>
        <path d="M22 32 Q44 12 66 32" fill="#8fb8c9" stroke="#6b4423" strokeWidth="1.4"></path>
        <path d="M44 30 V22" stroke="#6b4423" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>撑一把</h3>
        <p className="lede">一天一次，人要站在星落镇北屋北边西头的伞架上。伞不进背包，也不涨采集熟练。起鸢仍在北屋北边靠东。</p>
        <p className="lede">
架上现在 {profile?.parasol?.hoist?.count || 0}/{profile?.parasol?.hoist?.cap || 6} 处。{hoistToday ? '今天已经撑过了。' : hoistFull ? '架上已经满了，等下一天。' : '今天还可以撑一把。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkParasol('hoist')) }}>走到伞架</button>
      <button className="btn lantern" type="button" disabled={Boolean(hoistToday || hoistFull || !onTownLane)} onClick={() => { void (act('/api/hoist')) }}>撑伞</button>
    </div>
    {(!hoistRows.length) ? (<p className="empty">伞架上这会儿还是空的。</p>) : null}
    {((hoistRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 撑过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (parasolTab === 'canopy') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 36 Q28 20 40 36" fill="#c4a484" stroke="#6b4423" strokeWidth="1.3"></path>
        <path d="M36 34 Q48 16 60 34" fill="#d7e2c4" stroke="#6b4423" strokeWidth="1.3"></path>
        <path d="M52 38 Q64 22 76 38" fill="#8fb8c9" stroke="#6b4423" strokeWidth="1.3"></path>
        <path d="M28 36 V50 M48 34 V50 M64 38 V50" stroke="#6b4423" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>换一把</h3>
        <p className="lede">只在星落镇北屋北边西头的伞案。三把都是现成的，不能自己写。不进背包，也不进衣橱。起鸢仍在北屋北边靠东。</p>
        <p className="lede">
案上现在 {profile?.parasol?.canopy?.count || 0}/{profile?.parasol?.canopy?.cap || 6} 把。{canopyToday ? '今天已经换过了。' : canopyFull ? '案上已经满了，等下一天。' : '今天还可以换一把。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((parasolCanopyRows) ?? []).map((canopy: any) => (
      <Fragment key={canopy.id}>
<div className={['item', (canopyPick === canopy.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: canopy.color || '#8fb8c9' }}></i>
{canopy.name}
        <small> · {canopy.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setCanopyPick(canopy.id) }}>选这把</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkParasol('canopy')) }}>走到伞案</button>
      <button className="btn lantern" type="button" disabled={Boolean(canopyToday || canopyFull || !onTownLane)} onClick={setParasolCanopy}>换上</button>
    </div>
    {(!shownCanopies.length) ? (<p className="empty">伞案上这会儿还是空的。</p>) : null}
    {((shownCanopies) ?? []).map((canopy: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{canopy.name || '旅人'}
        <small> · {canopy.canopyName || '伞'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (parasolTab === 'whisk') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 44 H72" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M32 28 Q44 16 56 28" fill="#8fb8c9" stroke="#6b4423" strokeWidth="1.4"></path>
        <path d="M44 28 V44" stroke="#6b4423" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇北屋北边西头的伞台。不扫阶，不拂瓶，也不拂扇。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{whiskReadyNow ? '伞歇好了。' : '伞还没拂完，再等 ' + Math.ceil(whiskLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkParasol('whisk')) }}>走到伞台</button>
      <button className="btn lantern" type="button" disabled={Boolean(!whiskReadyNow || !onTownLane)} onClick={() => { void (act('/api/whisk')) }}>拂伞</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <path d="M32 22 Q44 10 56 22" fill="#8fb8c9" stroke="#6b4423" strokeWidth="1.3"></path>
        <path d="M44 22 V34" stroke="#6b4423" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇北屋北边西头的问位。可以自己问这伞，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进师席。{parasolReadyNow ? '可以问。' : '伞还没问完，再等 ' + Math.ceil(parasolLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(parasolMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setParasolMode('alone') }}>自己问</button>
      <button className={[(parasolMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setParasolMode('with') }}>请好友</button>
    </div>
    {(parasolMode === 'alone') ? (<>
      {((parasolAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (parasolPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setParasolPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={parasolName} onChange={(ev) => setParasolName(ev.target.value)} />
      </div>
      {((parasolWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (parasolWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setParasolWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkParasol('ask')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!parasolReadyNow || !onTownLane || (parasolMode === 'with' && !parasolName.trim()))} onClick={askParasol}>问伞</button>
    </div>
  </>)}
    </>
  )
}
