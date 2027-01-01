/** pastry：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function PastryPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [pastryTab, setPastryTab] = useState('steam')
  const [cakePick, setCakePick] = useState('sugar')
  const [pastryPick, setPastryPick] = useState('still')
  const [pastryWithPick, setPastryWithPick] = useState('share')
  const [pastryName, setPastryName] = useState('')
  const [pastryMode, setPastryMode] = useState('alone')
  const pastryCakeRows = (profile?.pastry?.cake?.cakes ?? []) as { id: string; name: string; color?: string; text: string }[]
  const pastryAloneLines = (profile?.pastry?.ask?.alone ?? []) as { id: string; text: string }[]
  const pastryWithLines = (profile?.pastry?.ask?.with ?? []) as { id: string; text: string }[]
  const steamToday = Boolean(profile?.pastry?.steam?.today)
  const cakeToday = Boolean(profile?.pastry?.cake?.today)
  const steamFull = Number(profile?.pastry?.steam?.count || 0) >= Number(profile?.pastry?.steam?.cap || 6)
  const cakeFull = Number(profile?.pastry?.cake?.count || 0) >= Number(profile?.pastry?.cake?.cap || 6)
  const trayLeft = Math.max(0, Number(profile?.pastry?.tray?.until || 0) - clock)
  const trayReadyNow = trayLeft <= 0
  const pastryLeft = Math.max(0, Number(profile?.pastry?.ask?.until || 0) - clock)
  const pastryReadyNow = pastryLeft <= 0
  const steamRows = (profile?.pastry?.steam?.rows ?? []) as { name?: string }[]
  const shownCakes = (profile?.pastry?.cake?.rows ?? []) as { name?: string; cakeName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkPastry(kind: 'steam' | 'cake' | 'tray' | 'ask') {
  const spot = profile?.pastry?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setPastryCake() {
  if (cakeToday || cakeFull) return
  void act('/api/cake', { id: cakePick })
}
function askPastry() {
  if (!pastryReadyNow) return
  if (pastryMode === 'with') {
    if (!pastryName.trim()) return
    void act('/api/pastry', { id: pastryWithPick, name: pastryName.trim() })
    return
  }
  void act('/api/pastry', { id: pastryPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(pastryTab === 'steam' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setPastryTab('steam') }}>蒸糕</button>
    <button className={[(pastryTab === 'cake' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setPastryTab('cake') }}>换糕</button>
    <button className={[(pastryTab === 'tray' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setPastryTab('tray') }}>拂屉</button>
    <button className={[(pastryTab === 'ask' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setPastryTab('ask') }}>问糕</button>
  </div>
  {(pastryTab === 'steam') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <ellipse cx="44" cy="46" rx="22" ry="8" fill="#c4a484" stroke="#6b4423" strokeWidth="1.4"></ellipse>
        <path d="M24 42 Q44 18 64 42" fill="#e2c48a" stroke="#6b4423" strokeWidth="1.4"></path>
        <path d="M36 28 Q40 20 44 28 M48 26 Q52 18 56 26" stroke="#f4ead4" strokeWidth="1.4" fill="none"></path>
      </svg>
      <div>
        <h3>蒸一块</h3>
        <p className="lede">一天一次，人要站在星落镇北面的糕笼上。糕不进背包，也不涨采集熟练。温粥仍在南灶，温酒仍在北屋西侧。</p>
        <p className="lede">
笼上现在 {profile?.pastry?.steam?.count || 0}/{profile?.pastry?.steam?.cap || 6} 处。{steamToday ? '今天已经蒸过了。' : steamFull ? '笼上已经满了，等下一天。' : '今天还可以蒸一块。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkPastry('steam')) }}>走到糕笼</button>
      <button className="btn lantern" type="button" disabled={Boolean(steamToday || steamFull || !onTownLane)} onClick={() => { void (act('/api/steam')) }}>蒸糕</button>
    </div>
    {(!steamRows.length) ? (<p className="empty">糕笼上这会儿还是空的。</p>) : null}
    {((steamRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 蒸过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (pastryTab === 'cake') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <rect x="16" y="28" width="16" height="12" rx="3" fill="#e2c48a" stroke="#6b4423" strokeWidth="1.3"></rect>
        <rect x="36" y="24" width="16" height="12" rx="3" fill="#c47a5a" stroke="#6b4423" strokeWidth="1.3"></rect>
        <rect x="56" y="30" width="16" height="12" rx="3" fill="#e7d7a0" stroke="#6b4423" strokeWidth="1.3"></rect>
        <path d="M14 48 H74" stroke="#6b4423" strokeWidth="1.6"></path>
      </svg>
      <div>
        <h3>换一块</h3>
        <p className="lede">只在星落镇北面的糕案。三块都是现成的，不能自己写。不进背包，也不进衣橱。温粥仍在南灶。</p>
        <p className="lede">
案上现在 {profile?.pastry?.cake?.count || 0}/{profile?.pastry?.cake?.cap || 6} 块。{cakeToday ? '今天已经换过了。' : cakeFull ? '案上已经满了，等下一天。' : '今天还可以换一块。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((pastryCakeRows) ?? []).map((cake: any) => (
      <Fragment key={cake.id}>
<div className={['item', (cakePick === cake.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: cake.color || '#e2c48a' }}></i>
{cake.name}
        <small> · {cake.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setCakePick(cake.id) }}>选这块</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkPastry('cake')) }}>走到糕案</button>
      <button className="btn lantern" type="button" disabled={Boolean(cakeToday || cakeFull || !onTownLane)} onClick={setPastryCake}>换上</button>
    </div>
    {(!shownCakes.length) ? (<p className="empty">糕案上这会儿还是空的。</p>) : null}
    {((shownCakes) ?? []).map((cake: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{cake.name || '旅人'}
        <small> · {cake.cakeName || '糕'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (pastryTab === 'tray') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 44 H72" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <ellipse cx="44" cy="34" rx="16" ry="6" fill="#e2c48a" stroke="#6b4423" strokeWidth="1.4"></ellipse>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇北面的屉台。不扫阶，不拂灶，也不拂伞。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{trayReadyNow ? '屉歇好了。' : '屉还没拂完，再等 ' + Math.ceil(trayLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkPastry('tray')) }}>走到屉台</button>
      <button className="btn lantern" type="button" disabled={Boolean(!trayReadyNow || !onTownLane)} onClick={() => { void (act('/api/tray')) }}>拂屉</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <rect x="36" y="18" width="16" height="10" rx="3" fill="#e2c48a" stroke="#6b4423" strokeWidth="1.3"></rect>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇北面的问位。可以自己问这糕，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进师席。{pastryReadyNow ? '可以问。' : '糕还没问完，再等 ' + Math.ceil(pastryLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(pastryMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setPastryMode('alone') }}>自己问</button>
      <button className={[(pastryMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setPastryMode('with') }}>请好友</button>
    </div>
    {(pastryMode === 'alone') ? (<>
      {((pastryAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (pastryPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setPastryPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={pastryName} onChange={(ev) => setPastryName(ev.target.value)} />
      </div>
      {((pastryWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (pastryWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setPastryWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkPastry('ask')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!pastryReadyNow || !onTownLane || (pastryMode === 'with' && !pastryName.trim()))} onClick={askPastry}>问糕</button>
    </div>
  </>)}
    </>
  )
}
