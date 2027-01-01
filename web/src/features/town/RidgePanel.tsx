/** ridge：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function RidgePanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [ridgeTab, setRidgeTab] = useState('brew')
  const [pairPick, setPairPick] = useState('beside')
  const [giltPick, setGiltPick] = useState('still')
  const [giltWithPick, setGiltWithPick] = useState('share')
  const [giltName, setGiltName] = useState('')
  const [giltMode, setGiltMode] = useState('alone')
  const ridgePairs = (profile?.ridge?.pair?.pairs ?? []) as { id: string; name: string; color?: string; text: string }[]
  const giltAloneLines = (profile?.ridge?.ask?.alone ?? []) as { id: string; text: string }[]
  const giltWithLines = (profile?.ridge?.ask?.with ?? []) as { id: string; text: string }[]
  const brewToday = Boolean(profile?.ridge?.brew?.today)
  const pairToday = Boolean(profile?.ridge?.pair?.today)
  const anvilLeft = Math.max(0, Number(profile?.ridge?.anvil?.until || 0) - clock)
  const anvilReadyNow = anvilLeft <= 0
  const giltLeft = Math.max(0, Number(profile?.ridge?.ask?.until || 0) - clock)
  const giltReadyNow = giltLeft <= 0
  const brewRows = (profile?.ridge?.brew?.rows ?? []) as { name?: string }[]
  const nestRows = (profile?.ridge?.pair?.rows ?? []) as { name?: string; pairName?: string; pet?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkRidge(kind: 'brew' | 'pair' | 'anvil' | 'ask') {
  const spot = profile?.ridge?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setPair() {
  if (pairToday) return
  void act('/api/pair', { id: pairPick })
}
function askGilt() {
  if (!giltReadyNow) return
  if (giltMode === 'with') {
    if (!giltName.trim()) return
    void act('/api/gilt', { id: giltWithPick, name: giltName.trim() })
    return
  }
  void act('/api/gilt', { id: giltPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(ridgeTab === 'brew' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setRidgeTab('brew') }}>炼药</button>
    <button className={[(ridgeTab === 'pair' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setRidgeTab('pair') }}>合宠</button>
    <button className={[(ridgeTab === 'anvil' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setRidgeTab('anvil') }}>打造</button>
    <button className={[(ridgeTab === 'ask' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setRidgeTab('ask') }}>炼金</button>
  </div>
  {(ridgeTab === 'brew') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M28 24 H60 L54 48 H34 Z" fill="#c4d2a4" stroke="#4d5a32" strokeWidth="2"></path>
        <path d="M40 24 V14 H48 V24" stroke="#6b4423" strokeWidth="2"></path>
        <circle cx="36" cy="16" r="2" fill="#e7f0d4"></circle>
        <circle cx="52" cy="12" r="2" fill="#e7f0d4"></circle>
      </svg>
      <div>
        <h3>碾一下</h3>
        <p className="lede">一天一次，人要站在星落镇北坪的药臼上。药不进背包，也不算合剂，不涨料理熟练。</p>
        <p className="lede">
坪上现在 {profile?.ridge?.brew?.count || 0}/{profile?.ridge?.brew?.cap || 6} 处。{brewToday ? '今天已经炼过了。' : '今天还可以碾一下。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkRidge('brew')) }}>走到药臼</button>
      <button className="btn lantern" type="button" disabled={Boolean(brewToday || !onTownLane)} onClick={() => { void (act('/api/brew')) }}>炼药</button>
    </div>
    {(!brewRows.length) ? (<p className="empty">药臼这会儿还是空的。</p>) : null}
    {((brewRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 炼过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (ridgeTab === 'pair') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <ellipse cx="36" cy="40" rx="14" ry="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="2"></ellipse>
        <ellipse cx="54" cy="40" rx="14" ry="8" fill="#d2a15a" stroke="#6b4423" strokeWidth="2"></ellipse>
        <circle cx="32" cy="28" r="6" fill="#f4ead4" stroke="#6b4423" strokeWidth="1.4"></circle>
        <circle cx="56" cy="28" r="6" fill="#f4ead4" stroke="#6b4423" strokeWidth="1.4"></circle>
      </svg>
      <div>
        <h3>合一下</h3>
        <p className="lede">只在星落镇北坪的宠窝。三样都是现成的，不能自己写。带着的宠物会记在窝上。根骨不动，合灵也不读这里。</p>
        <p className="lede">
坪上现在 {profile?.ridge?.pair?.count || 0}/{profile?.ridge?.pair?.cap || 6} 处。{pairToday ? '今天已经合过了。' : '今天还可以合一下。'}{profile?.ridge?.pair?.pet ? ' 上次记下的是' + profile.ridge.pair.pet + '。' : ''}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((ridgePairs) ?? []).map((pair: any) => (
      <Fragment key={pair.id}>
<div className={['item', (pairPick === pair.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: pair.color || '#e7c9a8' }}></i>
{pair.name}
        <small> · {pair.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setPairPick(pair.id) }}>选这样</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkRidge('pair')) }}>走到宠窝</button>
      <button className="btn lantern" type="button" disabled={Boolean(pairToday || !onTownLane)} onClick={setPair}>合上</button>
    </div>
    {(!nestRows.length) ? (<p className="empty">宠窝这会儿还是空的。</p>) : null}
    {((nestRows) ?? []).map((nest: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{nest.name || '旅人'}
        <small> · {nest.pairName || '窝'}{nest.pet ? ' · ' + nest.pet : ''}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (ridgeTab === 'anvil') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 40 H70" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M26 40 V24 H62 V40" fill="#8a7a68" stroke="#3a2412" strokeWidth="2"></path>
        <path d="M34 24 V16 H54 V24" fill="#c4a882" stroke="#6b4423" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>敲一下</h3>
        <p className="lede">只在星落镇北坪的砧台。不进背包，不涨制造熟练，也不算打造任务，更不淬炼。敲完歇 20 秒，人还能走。</p>
        <p className="lede">
{anvilReadyNow ? '砧歇好了。' : '砧还没歇，再等 ' + Math.ceil(anvilLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkRidge('anvil')) }}>走到砧台</button>
      <button className="btn lantern" type="button" disabled={Boolean(!anvilReadyNow || !onTownLane)} onClick={() => { void (act('/api/anvil')) }}>打造</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M34 18 H54 L50 46 H38 Z" fill="#c4a882" stroke="#6b4423" strokeWidth="2"></path>
        <path d="M40 18 C40 8 48 8 48 18" fill="none" stroke="#e2b15a" strokeWidth="2"></path>
        <circle cx="30" cy="22" r="5" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.3"></circle>
        <circle cx="58" cy="22" r="5" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.3"></circle>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇北坪的问位。可以自己问这屑，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进窑棚。{giltReadyNow ? '可以问。' : '金还没问完，再等 ' + Math.ceil(giltLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(giltMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setGiltMode('alone') }}>自己问</button>
      <button className={[(giltMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setGiltMode('with') }}>请好友</button>
    </div>
    {(giltMode === 'alone') ? (<>
      {((giltAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (giltPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setGiltPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={giltName} onChange={(ev) => setGiltName(ev.target.value)} />
      </div>
      {((giltWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (giltWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setGiltWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkRidge('ask')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!giltReadyNow || !onTownLane || (giltMode === 'with' && !giltName.trim()))} onClick={askGilt}>炼金</button>
    </div>
  </>)}
    </>
  )
}
