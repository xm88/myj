/** flora：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function FloraPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [floraTab, setFloraTab] = useState('arrange')
  const [bloomPick, setBloomPick] = useState('orchid')
  const [floraPick, setFloraPick] = useState('still')
  const [floraWithPick, setFloraWithPick] = useState('share')
  const [floraName, setFloraName] = useState('')
  const [floraMode, setFloraMode] = useState('alone')
  const floraBloomRows = (profile?.flora?.bloom?.blooms ?? []) as { id: string; name: string; color?: string; text: string }[]
  const floraAloneLines = (profile?.flora?.ask?.alone ?? []) as { id: string; text: string }[]
  const floraWithLines = (profile?.flora?.ask?.with ?? []) as { id: string; text: string }[]
  const arrangeToday = Boolean(profile?.flora?.arrange?.today)
  const bloomToday = Boolean(profile?.flora?.bloom?.today)
  const arrangeFull = Number(profile?.flora?.arrange?.count || 0) >= Number(profile?.flora?.arrange?.cap || 6)
  const bloomFull = Number(profile?.flora?.bloom?.count || 0) >= Number(profile?.flora?.bloom?.cap || 6)
  const vaseLeft = Math.max(0, Number(profile?.flora?.vase?.until || 0) - clock)
  const vaseReadyNow = vaseLeft <= 0
  const floraLeft = Math.max(0, Number(profile?.flora?.ask?.until || 0) - clock)
  const floraReadyNow = floraLeft <= 0
  const arrangeRows = (profile?.flora?.arrange?.rows ?? []) as { name?: string }[]
  const shownBlooms = (profile?.flora?.bloom?.rows ?? []) as { name?: string; bloomName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkFlora(kind: 'arrange' | 'bloom' | 'vase' | 'ask') {
  const spot = profile?.flora?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setFloraBloom() {
  if (bloomToday || bloomFull) return
  void act('/api/bloom', { id: bloomPick })
}
function askFlora() {
  if (!floraReadyNow) return
  if (floraMode === 'with') {
    if (!floraName.trim()) return
    void act('/api/flora', { id: floraWithPick, name: floraName.trim() })
    return
  }
  void act('/api/flora', { id: floraPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(floraTab === 'arrange' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setFloraTab('arrange') }}>插花</button>
    <button className={[(floraTab === 'bloom' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setFloraTab('bloom') }}>换花</button>
    <button className={[(floraTab === 'vase' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setFloraTab('vase') }}>拂瓶</button>
    <button className={[(floraTab === 'ask' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setFloraTab('ask') }}>问花</button>
  </div>
  {(floraTab === 'arrange') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M44 54 V30" stroke="#6b4423" strokeWidth="2" strokeLinecap="round"></path>
        <path d="M36 54 H52 V46 H36 Z" fill="#c4a484" stroke="#6b4423" strokeWidth="1.2"></path>
        <circle cx="44" cy="24" r="7" fill="#e7a0c4" stroke="#6b4423" strokeWidth="1.2"></circle>
        <circle cx="36" cy="28" r="5" fill="#d7e2c4" stroke="#6b4423" strokeWidth="1.1"></circle>
        <circle cx="52" cy="28" r="5" fill="#e2c48a" stroke="#6b4423" strokeWidth="1.1"></circle>
      </svg>
      <div>
        <h3>插一瓶</h3>
        <p className="lede">一天一次，人要站在星落镇北屋东侧的花架上。花不进背包，也不涨采集熟练。插枝仍在西圃。</p>
        <p className="lede">
架上现在 {profile?.flora?.arrange?.count || 0}/{profile?.flora?.arrange?.cap || 6} 处。{arrangeToday ? '今天已经插过了。' : arrangeFull ? '架上已经满了，等下一天。' : '今天还可以插一瓶。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkFlora('arrange')) }}>走到花架</button>
      <button className="btn lantern" type="button" disabled={Boolean(arrangeToday || arrangeFull || !onTownLane)} onClick={() => { void (act('/api/arrange')) }}>插花</button>
    </div>
    {(!arrangeRows.length) ? (<p className="empty">花架上这会儿还是空的。</p>) : null}
    {((arrangeRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 插过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (floraTab === 'bloom') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <circle cx="24" cy="34" r="8" fill="#d7e2c4" stroke="#6b4423" strokeWidth="1.3"></circle>
        <circle cx="44" cy="30" r="8" fill="#e2c48a" stroke="#6b4423" strokeWidth="1.3"></circle>
        <circle cx="64" cy="34" r="8" fill="#e7a0c4" stroke="#6b4423" strokeWidth="1.3"></circle>
        <path d="M24 42 V52 M44 38 V52 M64 42 V52" stroke="#6b4423" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>换一枝</h3>
        <p className="lede">只在星落镇北屋东侧的花案。三枝都是现成的，不能自己写。不进背包，也不进衣橱。插枝仍在西圃。</p>
        <p className="lede">
案上现在 {profile?.flora?.bloom?.count || 0}/{profile?.flora?.bloom?.cap || 6} 枝。{bloomToday ? '今天已经换过了。' : bloomFull ? '案上已经满了，等下一天。' : '今天还可以换一枝。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((floraBloomRows) ?? []).map((bloom: any) => (
      <Fragment key={bloom.id}>
<div className={['item', (bloomPick === bloom.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: bloom.color || '#d7e2c4' }}></i>
{bloom.name}
        <small> · {bloom.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setBloomPick(bloom.id) }}>选这枝</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkFlora('bloom')) }}>走到花案</button>
      <button className="btn lantern" type="button" disabled={Boolean(bloomToday || bloomFull || !onTownLane)} onClick={setFloraBloom}>换上</button>
    </div>
    {(!shownBlooms.length) ? (<p className="empty">花案上这会儿还是空的。</p>) : null}
    {((shownBlooms) ?? []).map((bloom: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{bloom.name || '旅人'}
        <small> · {bloom.bloomName || '花'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (floraTab === 'vase') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 44 H72" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M36 44 V30 H52 V44" fill="#c4a484" stroke="#6b4423" strokeWidth="1.4"></path>
        <circle cx="44" cy="22" r="6" fill="#e7a0c4" stroke="#6b4423" strokeWidth="1.2"></circle>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇北屋东侧的瓶台。不扫阶，不拂案，也不拂扇。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{vaseReadyNow ? '瓶歇好了。' : '瓶还没拂完，再等 ' + Math.ceil(vaseLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkFlora('vase')) }}>走到瓶台</button>
      <button className="btn lantern" type="button" disabled={Boolean(!vaseReadyNow || !onTownLane)} onClick={() => { void (act('/api/vase')) }}>拂瓶</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <circle cx="44" cy="20" r="6" fill="#e7a0c4" stroke="#6b4423" strokeWidth="1.2"></circle>
        <path d="M44 26 V36" stroke="#6b4423" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇北屋东侧的问位。可以自己问这花，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进师席。{floraReadyNow ? '可以问。' : '花还没问完，再等 ' + Math.ceil(floraLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(floraMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setFloraMode('alone') }}>自己问</button>
      <button className={[(floraMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setFloraMode('with') }}>请好友</button>
    </div>
    {(floraMode === 'alone') ? (<>
      {((floraAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (floraPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setFloraPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={floraName} onChange={(ev) => setFloraName(ev.target.value)} />
      </div>
      {((floraWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (floraWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setFloraWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkFlora('ask')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!floraReadyNow || !onTownLane || (floraMode === 'with' && !floraName.trim()))} onClick={askFlora}>问花</button>
    </div>
  </>)}
    </>
  )
}
