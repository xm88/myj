/** stove：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function StovePanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [stoveTab, setStoveTab] = useState('wood')
  const [bowlPick, setBowlPick] = useState('clear')
  const [kinPick, setKinPick] = useState('still')
  const [kinWithPick, setKinWithPick] = useState('share')
  const [kinName, setKinName] = useState('')
  const [kinMode, setKinMode] = useState('alone')
  const stoveBowls = (profile?.stove?.bowl?.bowls ?? []) as { id: string; name: string; color?: string; text: string }[]
  const kinAloneLines = (profile?.stove?.kin?.alone ?? []) as { id: string; text: string }[]
  const kinWithLines = (profile?.stove?.kin?.with ?? []) as { id: string; text: string }[]
  const woodToday = Boolean(profile?.stove?.wood?.today)
  const bowlToday = Boolean(profile?.stove?.bowl?.today)
  const sootLeft = Math.max(0, Number(profile?.stove?.soot?.until || 0) - clock)
  const sootReadyNow = sootLeft <= 0
  const kinLeft = Math.max(0, Number(profile?.stove?.kin?.until || 0) - clock)
  const kinReadyNow = kinLeft <= 0
  const woodRows = (profile?.stove?.wood?.rows ?? []) as { name?: string }[]
  const bowlRows = (profile?.stove?.bowl?.rows ?? []) as { name?: string; bowlName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkStove(kind: 'wood' | 'bowl' | 'soot' | 'kin') {
  const spot = profile?.stove?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function warmBowl() {
  if (bowlToday) return
  void act('/api/bowl', { id: bowlPick })
}
function askStove() {
  if (!kinReadyNow) return
  if (kinMode === 'with') {
    if (!kinName.trim()) return
    void act('/api/stove', { id: kinWithPick, name: kinName.trim() })
    return
  }
  void act('/api/stove', { id: kinPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(stoveTab === 'wood' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setStoveTab('wood') }}>添柴</button>
    <button className={[(stoveTab === 'bowl' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setStoveTab('bowl') }}>温粥</button>
    <button className={[(stoveTab === 'soot' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setStoveTab('soot') }}>拂灶</button>
    <button className={[(stoveTab === 'kin' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setStoveTab('kin') }}>问灶</button>
  </div>
  {(stoveTab === 'wood') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 40 H72 V52 H16 Z" fill="#6b4423" stroke="#3a2412" strokeWidth="1.5"></path>
        <path d="M24 40 L32 18" stroke="#8a6244" strokeWidth="4" strokeLinecap="round"></path>
        <path d="M40 40 L46 16" stroke="#c4513a" strokeWidth="4" strokeLinecap="round"></path>
        <path d="M56 40 L50 20" stroke="#e6c56a" strokeWidth="4" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>添一把</h3>
        <p className="lede">一天一次，人要站在星落镇南边的柴架上。柴不进背包，也不涨采集熟练。</p>
        <p className="lede">
灶上现在 {profile?.stove?.wood?.count || 0}/{profile?.stove?.wood?.cap || 6} 处。{woodToday ? '今天已经添过了。' : '今天还可以添一把。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkStove('wood')) }}>走到柴架</button>
      <button className="btn lantern" type="button" disabled={Boolean(woodToday || !onTownLane)} onClick={() => { void (act('/api/wood')) }}>添柴</button>
    </div>
    {(!woodRows.length) ? (<p className="empty">柴架上这会儿还是空的。</p>) : null}
    {((woodRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 添过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (stoveTab === 'bowl') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M22 48 H66 V54 H22 Z" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5"></path>
        <path d="M30 28 H52 C52 46 30 46 30 28 Z" fill="#f4ead4" stroke="#6b4423" strokeWidth="1.5"></path>
        <path d="M56 30 H70 C70 44 56 44 56 30 Z" fill="#e6c56a" stroke="#6b4423" strokeWidth="1.5"></path>
      </svg>
      <div>
        <h3>温一碗</h3>
        <p className="lede">只在星落镇南边的粥案。三碗都是现成的，不能自己写。不进背包，也不是茶，不涨料理熟练。</p>
        <p className="lede">
灶上现在 {profile?.stove?.bowl?.count || 0}/{profile?.stove?.bowl?.cap || 6} 碗。{bowlToday ? '今天已经温过了。' : '今天还可以温一碗。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((stoveBowls) ?? []).map((bowl: any) => (
      <Fragment key={bowl.id}>
<div className={['item', (bowlPick === bowl.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: bowl.color || '#f4ead4' }}></i>
{bowl.name}
        <small> · {bowl.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setBowlPick(bowl.id) }}>选这碗</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkStove('bowl')) }}>走到粥案</button>
      <button className="btn lantern" type="button" disabled={Boolean(bowlToday || !onTownLane)} onClick={warmBowl}>温上</button>
    </div>
    {(!bowlRows.length) ? (<p className="empty">粥案上这会儿还是空的。</p>) : null}
    {((bowlRows) ?? []).map((bowl: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{bowl.name || '旅人'}
        <small> · {bowl.bowlName || '粥'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (stoveTab === 'soot') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 46 H70 V56 H18 Z" fill="#6b4423" stroke="#3a2412" strokeWidth="1.5"></path>
        <path d="M28 46 V30 H60 V46" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5"></path>
        <ellipse cx="44" cy="28" rx="12" ry="6" fill="#2a241c" stroke="#6b4423" strokeWidth="1.5"></ellipse>
        <path d="M44 22 V12" stroke="#c4513a" strokeWidth="2" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇南边的灶台。不进背包，不扫阶，也不拂案。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{sootReadyNow ? '灶歇好了。' : '灶还没歇，再等 ' + Math.ceil(sootLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkStove('soot')) }}>走到灶台</button>
      <button className="btn lantern" type="button" disabled={Boolean(!sootReadyNow || !onTownLane)} onClick={() => { void (act('/api/soot')) }}>拂灶</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M20 48 H68 V56 H20 Z" fill="#6b4423" stroke="#3a2412" strokeWidth="1.5"></path>
        <path d="M32 48 V26 H56 V48" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5"></path>
        <circle cx="44" cy="22" r="6" fill="#e6c56a" stroke="#c4513a" strokeWidth="1.5"></circle>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇南边的问位。可以自己问这灶，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进东塾。{kinReadyNow ? '可以问。' : '灶还没问完，再等 ' + Math.ceil(kinLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(kinMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKinMode('alone') }}>自己问</button>
      <button className={[(kinMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKinMode('with') }}>请好友</button>
    </div>
    {(kinMode === 'alone') ? (<>
      {((kinAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (kinPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setKinPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={kinName} onChange={(ev) => setKinName(ev.target.value)} />
      </div>
      {((kinWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (kinWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setKinWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkStove('kin')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!kinReadyNow || !onTownLane || (kinMode === 'with' && !kinName.trim()))} onClick={askStove}>问灶</button>
    </div>
  </>)}
    </>
  )
}
