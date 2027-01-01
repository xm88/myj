/** wine：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function WinePanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [wineTab, setWineTab] = useState('warm')
  const [mugPick, setMugPick] = useState('clay')
  const [winePick, setWinePick] = useState('still')
  const [wineWithPick, setWineWithPick] = useState('share')
  const [wineName, setWineName] = useState('')
  const [wineMode, setWineMode] = useState('alone')
  const wineMugRows = (profile?.wine?.mug?.mugs ?? []) as { id: string; name: string; color?: string; text: string }[]
  const wineAloneLines = (profile?.wine?.ask?.alone ?? []) as { id: string; text: string }[]
  const wineWithLines = (profile?.wine?.ask?.with ?? []) as { id: string; text: string }[]
  const warmToday = Boolean(profile?.wine?.warm?.today)
  const mugToday = Boolean(profile?.wine?.mug?.today)
  const slabLeft = Math.max(0, Number(profile?.wine?.slab?.until || 0) - clock)
  const slabReadyNow = slabLeft <= 0
  const wineLeft = Math.max(0, Number(profile?.wine?.ask?.until || 0) - clock)
  const wineReadyNow = wineLeft <= 0
  const warmRows = (profile?.wine?.warm?.rows ?? []) as { name?: string }[]
  const shownMugs = (profile?.wine?.mug?.rows ?? []) as { name?: string; mugName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkWine(kind: 'warm' | 'mug' | 'slab' | 'ask') {
  const spot = profile?.wine?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setWineMug() {
  if (mugToday) return
  void act('/api/mug', { id: mugPick })
}
function askWine() {
  if (!wineReadyNow) return
  if (wineMode === 'with') {
    if (!wineName.trim()) return
    void act('/api/wine', { id: wineWithPick, name: wineName.trim() })
    return
  }
  void act('/api/wine', { id: winePick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(wineTab === 'warm' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setWineTab('warm') }}>温酒</button>
    <button className={[(wineTab === 'mug' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setWineTab('mug') }}>换杯</button>
    <button className={[(wineTab === 'slab' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setWineTab('slab') }}>拂桌</button>
    <button className={[(wineTab === 'ask' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setWineTab('ask') }}>问酒</button>
  </div>
  {(wineTab === 'warm') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M22 50 H66" stroke="#6b4423" strokeWidth="2" strokeLinecap="round"></path>
        <path d="M30 50 V28 H58 V50" fill="#c4a484" stroke="#6b4423" strokeWidth="1.6"></path>
        <path d="M36 28 C36 18 52 18 52 28" fill="none" stroke="#c4513a" strokeWidth="1.4"></path>
        <circle cx="44" cy="16" r="2" fill="#e2b15a"></circle>
      </svg>
      <div>
        <h3>温一杯</h3>
        <p className="lede">一天一次，人要站在星落镇北屋西侧的酒炉上。酒不进背包，也不涨采集熟练。温粥仍在南灶。</p>
        <p className="lede">
炉上现在 {profile?.wine?.warm?.count || 0}/{profile?.wine?.warm?.cap || 6} 处。{warmToday ? '今天已经温过了。' : '今天还可以温一杯。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkWine('warm')) }}>走到酒炉</button>
      <button className="btn lantern" type="button" disabled={Boolean(warmToday || !onTownLane)} onClick={() => { void (act('/api/warm')) }}>温酒</button>
    </div>
    {(!warmRows.length) ? (<p className="empty">酒炉上这会儿还是空的。</p>) : null}
    {((warmRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 温过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (wineTab === 'mug') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 22 H34 V46 H18 Z" fill="#c4a484" stroke="#6b4423" strokeWidth="1.4"></path>
        <path d="M38 20 H54 V44 H38 Z" fill="#d7e2c4" stroke="#6b4423" strokeWidth="1.4"></path>
        <path d="M58 24 H74 V48 H58 Z" fill="#e8eef2" stroke="#6b4423" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>换一只</h3>
        <p className="lede">只在星落镇北屋西侧的杯架。三只都是现成的，不能自己写。不进背包，也不进衣橱。茶席仍是原来那一张。</p>
        <p className="lede">
架上现在 {profile?.wine?.mug?.count || 0}/{profile?.wine?.mug?.cap || 6} 只。{mugToday ? '今天已经换过了。' : '今天还可以换一只。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((wineMugRows) ?? []).map((mug: any) => (
      <Fragment key={mug.id}>
<div className={['item', (mugPick === mug.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: mug.color || '#c4a484' }}></i>
{mug.name}
        <small> · {mug.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setMugPick(mug.id) }}>选这只</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkWine('mug')) }}>走到杯架</button>
      <button className="btn lantern" type="button" disabled={Boolean(mugToday || !onTownLane)} onClick={setWineMug}>换上</button>
    </div>
    {(!shownMugs.length) ? (<p className="empty">杯架上这会儿还是空的。</p>) : null}
    {((shownMugs) ?? []).map((mug: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{mug.name || '旅人'}
        <small> · {mug.mugName || '杯'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (wineTab === 'slab') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 42 H72" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M24 42 V28 H64 V42" fill="#efe2c4" stroke="#6b4423" strokeWidth="1.6"></path>
        <path d="M34 22 H54" stroke="#c4513a" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇北屋西侧的酒桌。不扫阶，不拂案，也不拂台。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{slabReadyNow ? '桌歇好了。' : '桌还没拂完，再等 ' + Math.ceil(slabLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkWine('slab')) }}>走到酒桌</button>
      <button className="btn lantern" type="button" disabled={Boolean(!slabReadyNow || !onTownLane)} onClick={() => { void (act('/api/slab')) }}>拂桌</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <path d="M40 22 H48 V34 H40 Z" fill="#c4a484" stroke="#6b4423" strokeWidth="1.2"></path>
        <path d="M36 40 H28 M52 40 H60" stroke="#c4513a" strokeWidth="1.2"></path>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇北屋西侧的问位。可以自己问这酒，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进师席。{wineReadyNow ? '可以问。' : '酒还没问完，再等 ' + Math.ceil(wineLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(wineMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setWineMode('alone') }}>自己问</button>
      <button className={[(wineMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setWineMode('with') }}>请好友</button>
    </div>
    {(wineMode === 'alone') ? (<>
      {((wineAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (winePick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setWinePick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={wineName} onChange={(ev) => setWineName(ev.target.value)} />
      </div>
      {((wineWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (wineWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setWineWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkWine('ask')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!wineReadyNow || !onTownLane || (wineMode === 'with' && !wineName.trim()))} onClick={askWine}>问酒</button>
    </div>
  </>)}
    </>
  )
}
