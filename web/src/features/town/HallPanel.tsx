/** hall：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function HallPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [hallTab, setHallTab] = useState('ink')
  const [sheetPick, setSheetPick] = useState('bare')
  const [sayPick, setSayPick] = useState('still')
  const [sayWithPick, setSayWithPick] = useState('share')
  const [sayName, setSayName] = useState('')
  const [sayMode, setSayMode] = useState('alone')
  const hallSheets = (profile?.hall?.sheet?.sheets ?? []) as { id: string; name: string; color?: string; text: string }[]
  const sayAloneLines = (profile?.hall?.say?.alone ?? []) as { id: string; text: string }[]
  const sayWithLines = (profile?.hall?.say?.with ?? []) as { id: string; text: string }[]
  const inkToday = Boolean(profile?.hall?.ink?.today)
  const sheetToday = Boolean(profile?.hall?.sheet?.today)
  const deskLeft = Math.max(0, Number(profile?.hall?.desk?.until || 0) - clock)
  const deskReadyNow = deskLeft <= 0
  const sayLeft = Math.max(0, Number(profile?.hall?.say?.until || 0) - clock)
  const sayReadyNow = sayLeft <= 0
  const inkRows = (profile?.hall?.ink?.rows ?? []) as { name?: string }[]
  const sheetRows = (profile?.hall?.sheet?.rows ?? []) as { name?: string; sheetName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkHall(kind: 'ink' | 'sheet' | 'desk' | 'say') {
  const spot = profile?.hall?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function laySheet() {
  if (sheetToday) return
  void act('/api/sheet', { id: sheetPick })
}
function askSay() {
  if (!sayReadyNow) return
  if (sayMode === 'with') {
    if (!sayName.trim()) return
    void act('/api/say', { id: sayWithPick, name: sayName.trim() })
    return
  }
  void act('/api/say', { id: sayPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(hallTab === 'ink' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setHallTab('ink') }}>研墨</button>
    <button className={[(hallTab === 'sheet' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setHallTab('sheet') }}>铺纸</button>
    <button className={[(hallTab === 'desk' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setHallTab('desk') }}>拂案</button>
    <button className={[(hallTab === 'say' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setHallTab('say') }}>问句</button>
  </div>
  {(hallTab === 'ink') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 46 H70 V54 H18 Z" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5"></path>
        <ellipse cx="44" cy="36" rx="16" ry="8" fill="#2a241c" stroke="#6b4423" strokeWidth="1.5"></ellipse>
        <path d="M58 20 C64 28 62 36 54 34" fill="none" stroke="#6b4423" strokeWidth="2" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>研一下</h3>
        <p className="lede">一天一次，人要站在星落镇东边的墨案上。墨不进背包，也不是香。</p>
        <p className="lede">
案上现在 {profile?.hall?.ink?.count || 0}/{profile?.hall?.ink?.cap || 6} 处。{inkToday ? '今天已经研过了。' : '今天还可以研一下。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkHall('ink')) }}>走到墨案</button>
      <button className="btn lantern" type="button" disabled={Boolean(inkToday || !onTownLane)} onClick={() => { void (act('/api/ink')) }}>研墨</button>
    </div>
    {(!inkRows.length) ? (<p className="empty">墨案上这会儿还是干的。</p>) : null}
    {((inkRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 研过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (hallTab === 'sheet') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M22 50 H66 V56 H22 Z" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5"></path>
        <path d="M30 18 H52 V46 H30 Z" fill="#f4ead4" stroke="#6b4423" strokeWidth="1.5"></path>
        <path d="M56 24 H70 V46 H56 Z" fill="#e6d7a8" stroke="#6b4423" strokeWidth="1.5"></path>
      </svg>
      <div>
        <h3>铺一张</h3>
        <p className="lede">只在星落镇东边的纸案。三张都是现成的，不能自己写。不进背包，也不是墙笺。</p>
        <p className="lede">
案上现在 {profile?.hall?.sheet?.count || 0}/{profile?.hall?.sheet?.cap || 6} 张。{sheetToday ? '今天已经铺过了。' : '今天还可以铺一张。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((hallSheets) ?? []).map((sheet: any) => (
      <Fragment key={sheet.id}>
<div className={['item', (sheetPick === sheet.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: sheet.color || '#f4ead4' }}></i>
{sheet.name}
        <small> · {sheet.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setSheetPick(sheet.id) }}>选这张</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkHall('sheet')) }}>走到纸案</button>
      <button className="btn lantern" type="button" disabled={Boolean(sheetToday || !onTownLane)} onClick={laySheet}>铺上</button>
    </div>
    {(!sheetRows.length) ? (<p className="empty">纸案上这会儿还是空的。</p>) : null}
    {((sheetRows) ?? []).map((sheet: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{sheet.name || '旅人'}
        <small> · {sheet.sheetName || '纸'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (hallTab === 'desk') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 46 H72 V54 H16 Z" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5"></path>
        <path d="M24 46 V28 H64 V46" fill="#cbb892" stroke="#6b4423" strokeWidth="1.5"></path>
        <path d="M34 34 H54" stroke="#6b4423" strokeWidth="1.5" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇东边的书案。不进背包，不扫阶，也不拂叶。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{deskReadyNow ? '案歇好了。' : '案还没歇，再等 ' + Math.ceil(deskLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkHall('desk')) }}>走到书案</button>
      <button className="btn lantern" type="button" disabled={Boolean(!deskReadyNow || !onTownLane)} onClick={() => { void (act('/api/desk')) }}>拂案</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 48 H70 V56 H18 Z" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5"></path>
        <path d="M30 48 V22 H58 V48" fill="#efe2c4" stroke="#6b4423" strokeWidth="1.5"></path>
        <path d="M36 30 H52" stroke="#2a241c" strokeWidth="2" strokeLinecap="round"></path>
        <path d="M36 36 H48" stroke="#2a241c" strokeWidth="2" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇东边的句位。可以自己问这案，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进西圃。{sayReadyNow ? '可以问。' : '句还没问完，再等 ' + Math.ceil(sayLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(sayMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setSayMode('alone') }}>自己问</button>
      <button className={[(sayMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setSayMode('with') }}>请好友</button>
    </div>
    {(sayMode === 'alone') ? (<>
      {((sayAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (sayPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setSayPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={sayName} onChange={(ev) => setSayName(ev.target.value)} />
      </div>
      {((sayWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (sayWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setSayWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkHall('say')) }}>走到句位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!sayReadyNow || !onTownLane || (sayMode === 'with' && !sayName.trim()))} onClick={askSay}>问句</button>
    </div>
  </>)}
    </>
  )
}
