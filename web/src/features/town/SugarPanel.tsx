/** sugar：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function SugarPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [sugarTab, setSugarTab] = useState('paint')
  const [candyPick, setCandyPick] = useState('dragon')
  const [sugarPick, setSugarPick] = useState('still')
  const [sugarWithPick, setSugarWithPick] = useState('share')
  const [sugarName, setSugarName] = useState('')
  const [sugarMode, setSugarMode] = useState('alone')
  const sugarCandyRows = (profile?.sugar?.candy?.candies ?? []) as { id: string; name: string; color?: string; text: string }[]
  const sugarAloneLines = (profile?.sugar?.ask?.alone ?? []) as { id: string; text: string }[]
  const sugarWithLines = (profile?.sugar?.ask?.with ?? []) as { id: string; text: string }[]
  const paintToday = Boolean(profile?.sugar?.paint?.today)
  const candyToday = Boolean(profile?.sugar?.candy?.today)
  const paintFull = Number(profile?.sugar?.paint?.count || 0) >= Number(profile?.sugar?.paint?.cap || 6)
  const candyFull = Number(profile?.sugar?.candy?.count || 0) >= Number(profile?.sugar?.candy?.cap || 6)
  const plankLeft = Math.max(0, Number(profile?.sugar?.plank?.until || 0) - clock)
  const plankReadyNow = plankLeft <= 0
  const sugarLeft = Math.max(0, Number(profile?.sugar?.ask?.until || 0) - clock)
  const sugarReadyNow = sugarLeft <= 0
  const paintRows = (profile?.sugar?.paint?.rows ?? []) as { name?: string }[]
  const shownCandies = (profile?.sugar?.candy?.rows ?? []) as { name?: string; candyName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkSugar(kind: 'paint' | 'candy' | 'plank' | 'ask') {
  const spot = profile?.sugar?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setSugarCandy() {
  if (candyToday || candyFull) return
  void act('/api/candy', { id: candyPick })
}
function askSugar() {
  if (!sugarReadyNow) return
  if (sugarMode === 'with') {
    if (!sugarName.trim()) return
    void act('/api/sugar', { id: sugarWithPick, name: sugarName.trim() })
    return
  }
  void act('/api/sugar', { id: sugarPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(sugarTab === 'paint' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setSugarTab('paint') }}>画糖</button>
    <button className={[(sugarTab === 'candy' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setSugarTab('candy') }}>换糖</button>
    <button className={[(sugarTab === 'plank' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setSugarTab('plank') }}>拂板</button>
    <button className={[(sugarTab === 'ask' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setSugarTab('ask') }}>问糖</button>
  </div>
  {(sugarTab === 'paint') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <ellipse cx="44" cy="46" rx="22" ry="8" fill="#c4a484" stroke="#6b4423" strokeWidth="1.4"></ellipse>
        <path d="M28 40 Q44 18 60 40" fill="none" stroke="#e2b15a" strokeWidth="2.2"></path>
        <path d="M36 34 Q44 24 52 34" fill="none" stroke="#d4786a" strokeWidth="1.6"></path>
      </svg>
      <div>
        <h3>画一块</h3>
        <p className="lede">一天一次，人要站在星落镇东北屋北边东头的糖锅上。糖不进背包，也不涨采集熟练。蒸糕仍在北面，师席仍在东北屋北边。</p>
        <p className="lede">
锅上现在 {profile?.sugar?.paint?.count || 0}/{profile?.sugar?.paint?.cap || 6} 处。{paintToday ? '今天已经画过了。' : paintFull ? '锅上已经满了，等下一天。' : '今天还可以画一块。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkSugar('paint')) }}>走到糖锅</button>
      <button className="btn lantern" type="button" disabled={Boolean(paintToday || paintFull || !onTownLane)} onClick={() => { void (act('/api/paint')) }}>画糖</button>
    </div>
    {(!paintRows.length) ? (<p className="empty">糖锅上这会儿还是空的。</p>) : null}
    {((paintRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 画过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (sugarTab === 'candy') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <rect x="16" y="28" width="16" height="12" rx="3" fill="#e2b15a" stroke="#6b4423" strokeWidth="1.3"></rect>
        <rect x="36" y="24" width="16" height="12" rx="3" fill="#d4786a" stroke="#6b4423" strokeWidth="1.3"></rect>
        <rect x="56" y="30" width="16" height="12" rx="3" fill="#7eb0c9" stroke="#6b4423" strokeWidth="1.3"></rect>
        <path d="M14 48 H74" stroke="#6b4423" strokeWidth="1.6"></path>
      </svg>
      <div>
        <h3>换一块</h3>
        <p className="lede">只在星落镇东北屋北边东头的糖案。三块都是现成的，不能自己写。不进背包，也不进衣橱。蒸糕仍在北面。</p>
        <p className="lede">
案上现在 {profile?.sugar?.candy?.count || 0}/{profile?.sugar?.candy?.cap || 6} 块。{candyToday ? '今天已经换过了。' : candyFull ? '案上已经满了，等下一天。' : '今天还可以换一块。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((sugarCandyRows) ?? []).map((candy: any) => (
      <Fragment key={candy.id}>
<div className={['item', (candyPick === candy.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: candy.color || '#e2b15a' }}></i>
{candy.name}
        <small> · {candy.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setCandyPick(candy.id) }}>选这块</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkSugar('candy')) }}>走到糖案</button>
      <button className="btn lantern" type="button" disabled={Boolean(candyToday || candyFull || !onTownLane)} onClick={setSugarCandy}>换上</button>
    </div>
    {(!shownCandies.length) ? (<p className="empty">糖案上这会儿还是空的。</p>) : null}
    {((shownCandies) ?? []).map((candy: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{candy.name || '旅人'}
        <small> · {candy.candyName || '糖'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (sugarTab === 'plank') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 44 H72" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <ellipse cx="44" cy="34" rx="16" ry="6" fill="#e2b15a" stroke="#6b4423" strokeWidth="1.4"></ellipse>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇东北屋北边东头的糖板。不扫阶，不拂屉，也不拂伞。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{plankReadyNow ? '板歇好了。' : '板还没拂完，再等 ' + Math.ceil(plankLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkSugar('plank')) }}>走到糖板</button>
      <button className="btn lantern" type="button" disabled={Boolean(!plankReadyNow || !onTownLane)} onClick={() => { void (act('/api/plank')) }}>拂板</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <rect x="36" y="18" width="16" height="10" rx="3" fill="#e2b15a" stroke="#6b4423" strokeWidth="1.3"></rect>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇东北屋北边东头的问位。可以自己问这糖，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进师席。{sugarReadyNow ? '可以问。' : '糖还没问完，再等 ' + Math.ceil(sugarLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(sugarMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setSugarMode('alone') }}>自己问</button>
      <button className={[(sugarMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setSugarMode('with') }}>请好友</button>
    </div>
    {(sugarMode === 'alone') ? (<>
      {((sugarAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (sugarPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setSugarPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={sugarName} onChange={(ev) => setSugarName(ev.target.value)} />
      </div>
      {((sugarWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (sugarWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setSugarWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkSugar('ask')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!sugarReadyNow || !onTownLane || (sugarMode === 'with' && !sugarName.trim()))} onClick={askSugar}>问糖</button>
    </div>
  </>)}
    </>
  )
}
