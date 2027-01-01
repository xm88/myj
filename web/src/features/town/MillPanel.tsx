/** mill：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function MillPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [millTab, setMillTab] = useState('grind')
  const [sievePick, setSievePick] = useState('qiao')
  const [millPick, setMillPick] = useState('still')
  const [millWithPick, setMillWithPick] = useState('share')
  const [millName, setMillName] = useState('')
  const [millMode, setMillMode] = useState('alone')
  const millSieves = (profile?.mill?.sieve?.sieves ?? []) as { id: string; name: string; color?: string; text: string }[]
  const millAloneLines = (profile?.mill?.ask?.alone ?? []) as { id: string; text: string }[]
  const millWithLines = (profile?.mill?.ask?.with ?? []) as { id: string; text: string }[]
  const grindToday = Boolean(profile?.mill?.grind?.today)
  const sieveToday = Boolean(profile?.mill?.sieve?.today)
  const quernLeft = Math.max(0, Number(profile?.mill?.quern?.until || 0) - clock)
  const quernReadyNow = quernLeft <= 0
  const millLeft = Math.max(0, Number(profile?.mill?.ask?.until || 0) - clock)
  const millReadyNow = millLeft <= 0
  const grindRows = (profile?.mill?.grind?.rows ?? []) as { name?: string }[]
  const sieveRows = (profile?.mill?.sieve?.rows ?? []) as { name?: string; sieveName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkMill(kind: 'grind' | 'sieve' | 'quern' | 'ask') {
  const spot = profile?.mill?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setSieve() {
  if (sieveToday) return
  void act('/api/sieve', { id: sievePick })
}
function askMill() {
  if (!millReadyNow) return
  if (millMode === 'with') {
    if (!millName.trim()) return
    void act('/api/mill', { id: millWithPick, name: millName.trim() })
    return
  }
  void act('/api/mill', { id: millPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(millTab === 'grind' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setMillTab('grind') }}>推磨</button>
    <button className={[(millTab === 'sieve' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setMillTab('sieve') }}>换箩</button>
    <button className={[(millTab === 'quern' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setMillTab('quern') }}>拂磨</button>
    <button className={[(millTab === 'ask' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setMillTab('ask') }}>问磨</button>
  </div>
  {(millTab === 'grind') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <ellipse cx="44" cy="40" rx="26" ry="10" fill="#8a7a68" stroke="#3a2412" strokeWidth="1.5"></ellipse>
        <ellipse cx="44" cy="34" rx="22" ry="8" fill="#cbb892" stroke="#6b4423" strokeWidth="1.5"></ellipse>
        <path d="M44 26 V14" stroke="#6b4423" strokeWidth="2" strokeLinecap="round"></path>
        <path d="M44 16 H62" stroke="#8a6244" strokeWidth="3" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>推一圈</h3>
        <p className="lede">一天一次，人要站在星落镇东北的磨盘上。粉不进背包，也不涨采集熟练。</p>
        <p className="lede">
磨上现在 {profile?.mill?.grind?.count || 0}/{profile?.mill?.grind?.cap || 6} 处。{grindToday ? '今天已经推过了。' : '今天还可以推一圈。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkMill('grind')) }}>走到磨盘</button>
      <button className="btn lantern" type="button" disabled={Boolean(grindToday || !onTownLane)} onClick={() => { void (act('/api/grind')) }}>推磨</button>
    </div>
    {(!grindRows.length) ? (<p className="empty">磨盘上这会儿还是空的。</p>) : null}
    {((grindRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 推过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (millTab === 'sieve') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 28 H70 L62 48 H26 Z" fill="#e6d7a8" stroke="#6b4423" strokeWidth="1.5"></path>
        <path d="M22 34 H66 M26 40 H62 M30 46 H58" stroke="#c6a15a" strokeWidth="1.2"></path>
        <path d="M44 18 V28" stroke="#8a6244" strokeWidth="2" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>换一箩</h3>
        <p className="lede">只在星落镇东北的箩案。三箩都是现成的，不能自己写。不进背包，也不是粥，不涨料理熟练。</p>
        <p className="lede">
案上现在 {profile?.mill?.sieve?.count || 0}/{profile?.mill?.sieve?.cap || 6} 箩。{sieveToday ? '今天已经换过了。' : '今天还可以换一箩。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((millSieves) ?? []).map((sieve: any) => (
      <Fragment key={sieve.id}>
<div className={['item', (sievePick === sieve.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: sieve.color || '#c6a15a' }}></i>
{sieve.name}
        <small> · {sieve.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setSievePick(sieve.id) }}>选这箩</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkMill('sieve')) }}>走到箩案</button>
      <button className="btn lantern" type="button" disabled={Boolean(sieveToday || !onTownLane)} onClick={setSieve}>换上</button>
    </div>
    {(!sieveRows.length) ? (<p className="empty">箩案上这会儿还是空的。</p>) : null}
    {((sieveRows) ?? []).map((sieve: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{sieve.name || '旅人'}
        <small> · {sieve.sieveName || '箩'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (millTab === 'quern') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <ellipse cx="40" cy="40" rx="22" ry="9" fill="#cbb892" stroke="#6b4423" strokeWidth="1.5"></ellipse>
        <path d="M58 18 L70 46" stroke="#8a6244" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M64 42 H74" stroke="#efe2c4" strokeWidth="2" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇东北的磨台。不进背包，不拂槽，也不拂灶。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{quernReadyNow ? '磨歇好了。' : '磨还没歇，再等 ' + Math.ceil(quernLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkMill('quern')) }}>走到磨台</button>
      <button className="btn lantern" type="button" disabled={Boolean(!quernReadyNow || !onTownLane)} onClick={() => { void (act('/api/quern')) }}>拂磨</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <ellipse cx="44" cy="46" rx="24" ry="8" fill="#8a7a68" stroke="#3a2412" strokeWidth="1.5"></ellipse>
        <circle cx="32" cy="24" r="7" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <circle cx="56" cy="24" r="7" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <path d="M32 32 V40 M56 32 V40" stroke="#6b4423" strokeWidth="1.5"></path>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇东北的问位。可以自己问这磨，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进槽棚。{millReadyNow ? '可以问。' : '磨还没问完，再等 ' + Math.ceil(millLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(millMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setMillMode('alone') }}>自己问</button>
      <button className={[(millMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setMillMode('with') }}>请好友</button>
    </div>
    {(millMode === 'alone') ? (<>
      {((millAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (millPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setMillPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={millName} onChange={(ev) => setMillName(ev.target.value)} />
      </div>
      {((millWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (millWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setMillWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkMill('ask')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!millReadyNow || !onTownLane || (millMode === 'with' && !millName.trim()))} onClick={askMill}>问磨</button>
    </div>
  </>)}
    </>
  )
}
