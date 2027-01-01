/** niche：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function NichePanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [nicheTab, setNicheTab] = useState('scent')
  const [scentPick, setScentPick] = useState('plain')
  const [offerPick, setOfferPick] = useState('plum')
  const [greetPick, setGreetPick] = useState('still')
  const [greetWithPick, setGreetWithPick] = useState('share')
  const [greetName, setGreetName] = useState('')
  const [greetMode, setGreetMode] = useState('alone')
  const nicheScents = (profile?.niche?.scent?.scents ?? []) as { id: string; name: string; color?: string; text: string }[]
  const nicheOffers = (profile?.niche?.offer?.offers ?? []) as { id: string; name: string; color?: string; text: string }[]
  const greetAloneLines = (profile?.niche?.greet?.alone ?? []) as { id: string; text: string }[]
  const greetWithLines = (profile?.niche?.greet?.with ?? []) as { id: string; text: string }[]
  const scentToday = Boolean(profile?.niche?.scent?.today)
  const offerToday = Boolean(profile?.niche?.offer?.today)
  const bellLeft = Math.max(0, Number(profile?.niche?.bell?.until || 0) - clock)
  const bellReadyNow = bellLeft <= 0
  const greetLeft = Math.max(0, Number(profile?.niche?.greet?.until || 0) - clock)
  const greetReadyNow = greetLeft <= 0
  const scentRows = (profile?.niche?.scent?.rows ?? []) as { name?: string; scentName?: string }[]
  const offerRows = (profile?.niche?.offer?.rows ?? []) as { name?: string; offerName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkNiche(kind: 'scent' | 'bell' | 'offer' | 'greet') {
  const spot = profile?.niche?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function lightScent() {
  if (scentToday) return
  void act('/api/scent', { id: scentPick })
}
function placeOffer() {
  if (offerToday) return
  void act('/api/offer', { id: offerPick })
}
function askGreet() {
  if (!greetReadyNow) return
  if (greetMode === 'with') {
    if (!greetName.trim()) return
    void act('/api/greet', { id: greetWithPick, name: greetName.trim() })
    return
  }
  void act('/api/greet', { id: greetPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(nicheTab === 'scent' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setNicheTab('scent') }}>上香</button>
    <button className={[(nicheTab === 'bell' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setNicheTab('bell') }}>摇铃</button>
    <button className={[(nicheTab === 'offer' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setNicheTab('offer') }}>供果</button>
    <button className={[(nicheTab === 'greet' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setNicheTab('greet') }}>问安</button>
  </div>
  {(nicheTab === 'scent') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 56 H70" stroke="#6b4423" strokeWidth="4" strokeLinecap="round"></path>
        <path d="M44 52 V22" stroke="#8a6244" strokeWidth="3" strokeLinecap="round"></path>
        <circle cx="44" cy="16" r="5" fill="#e7d3a4" stroke="#6b4423" strokeWidth="1.5"></circle>
        <path d="M44 10 C46 4 52 6 50 2" fill="none" stroke="#c9a15a" strokeWidth="1.6" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>上一支</h3>
        <p className="lede">一天一次，人要站在星落镇北面的香案前。三支都是现成的，不能自己写。香不进背包。</p>
        <p className="lede">
案上现在 {profile?.niche?.scent?.count || 0}/{profile?.niche?.scent?.cap || 6} 支。{scentToday ? '今天已经上过了。' : '今天还可以上一支。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((nicheScents) ?? []).map((scent: any) => (
      <Fragment key={scent.id}>
<div className={['item', (scentPick === scent.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: scent.color || '#e7d3a4' }}></i>
{scent.name}
        <small> · {scent.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setScentPick(scent.id) }}>选这支</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkNiche('scent')) }}>走到香案</button>
      <button className="btn lantern" type="button" disabled={Boolean(scentToday || !onTownLane)} onClick={lightScent}>上香</button>
    </div>
    {(!scentRows.length) ? (<p className="empty">香案上这会儿还是空的。</p>) : null}
    {((scentRows) ?? []).map((scent: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{scent.name || '旅人'}
        <small> · {scent.scentName || '香'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (nicheTab === 'bell') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M44 8 V16" stroke="#6b4423" strokeWidth="2" strokeLinecap="round"></path>
        <path d="M28 18 H60 L54 44 H34 Z" fill="#e6c56a" stroke="#6b4423" strokeWidth="2"></path>
        <circle cx="44" cy="50" r="4" fill="#c4513a" stroke="#6b4423" strokeWidth="1.5"></circle>
      </svg>
      <div>
        <h3>摇一下</h3>
        <p className="lede">只在星落镇北面的铃柱。不进招呼，也不改步速。摇完歇 20 秒，人还能走。</p>
        <p className="lede">
{bellReadyNow ? '铃歇好了。' : '铃还没歇，再等 ' + Math.ceil(bellLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkNiche('bell')) }}>走到铃柱</button>
      <button className="btn lantern" type="button" disabled={Boolean(!bellReadyNow || !onTownLane)} onClick={() => { void (act('/api/bell')) }}>摇铃</button>
    </div>
  </>) : (nicheTab === 'offer') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <ellipse cx="44" cy="46" rx="26" ry="8" fill="#efe2c4" stroke="#6b4423" strokeWidth="2"></ellipse>
        <circle cx="36" cy="34" r="7" fill="#7f9a62" stroke="#6b4423" strokeWidth="1.5"></circle>
        <path d="M52 40 C58 28 66 30 62 40" fill="#e2b15a" stroke="#6b4423" strokeWidth="1.5"></path>
      </svg>
      <div>
        <h3>供一份</h3>
        <p className="lede">一天一次，人要站在星落镇北面的供案前。三份都是现成的。不进仓库，也不是茶，更不是井水。</p>
        <p className="lede">
案上现在 {profile?.niche?.offer?.count || 0}/{profile?.niche?.offer?.cap || 6} 份。{offerToday ? '今天已经供过了。' : '今天还可以供一份。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((nicheOffers) ?? []).map((offer: any) => (
      <Fragment key={offer.id}>
<div className={['item', (offerPick === offer.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: offer.color || '#7f9a62' }}></i>
{offer.name}
        <small> · {offer.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setOfferPick(offer.id) }}>选这份</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkNiche('offer')) }}>走到供案</button>
      <button className="btn lantern" type="button" disabled={Boolean(offerToday || !onTownLane)} onClick={placeOffer}>供上</button>
    </div>
    {(!offerRows.length) ? (<p className="empty">供案上这会儿还是空的。</p>) : null}
    {((offerRows) ?? []).map((offer: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{offer.name || '旅人'}
        <small> · {offer.offerName || '果'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 48 H72" stroke="#6b4423" strokeWidth="4" strokeLinecap="round"></path>
        <path d="M28 48 V28 H60 V48" fill="#efe2c4" stroke="#6b4423" strokeWidth="2"></path>
        <path d="M36 28 V16 H52 V28" fill="#cbb892" stroke="#6b4423" strokeWidth="1.5"></path>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇北面的安位。可以自己问石龛，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不改棋。{greetReadyNow ? '可以问。' : '安还没问完，再等 ' + Math.ceil(greetLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(greetMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setGreetMode('alone') }}>自己问</button>
      <button className={[(greetMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setGreetMode('with') }}>请好友</button>
    </div>
    {(greetMode === 'alone') ? (<>
      {((greetAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (greetPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setGreetPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={greetName} onChange={(ev) => setGreetName(ev.target.value)} />
      </div>
      {((greetWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (greetWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setGreetWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkNiche('greet')) }}>走到安位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!greetReadyNow || !onTownLane || (greetMode === 'with' && !greetName.trim()))} onClick={askGreet}>问安</button>
    </div>
  </>)}
    </>
  )
}
