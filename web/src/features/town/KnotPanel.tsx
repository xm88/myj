/** knot：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function KnotPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [knotTab, setKnotTab] = useState('braid')
  const [cordPick, setCordPick] = useState('panchang')
  const [knotPick, setKnotPick] = useState('still')
  const [knotWithPick, setKnotWithPick] = useState('share')
  const [knotName, setKnotName] = useState('')
  const [knotMode, setKnotMode] = useState('alone')
  const knotCordRows = (profile?.knot?.cord?.cords ?? []) as { id: string; name: string; color?: string; text: string }[]
  const knotAloneLines = (profile?.knot?.ask?.alone ?? []) as { id: string; text: string }[]
  const knotWithLines = (profile?.knot?.ask?.with ?? []) as { id: string; text: string }[]
  const braidToday = Boolean(profile?.knot?.braid?.today)
  const cordToday = Boolean(profile?.knot?.cord?.today)
  const braidFull = Number(profile?.knot?.braid?.count || 0) >= Number(profile?.knot?.braid?.cap || 6)
  const cordFull = Number(profile?.knot?.cord?.count || 0) >= Number(profile?.knot?.cord?.cap || 6)
  const frayLeft = Math.max(0, Number(profile?.knot?.fray?.until || 0) - clock)
  const frayReadyNow = frayLeft <= 0
  const knotLeft = Math.max(0, Number(profile?.knot?.ask?.until || 0) - clock)
  const knotReadyNow = knotLeft <= 0
  const braidRows = (profile?.knot?.braid?.rows ?? []) as { name?: string }[]
  const shownCords = (profile?.knot?.cord?.rows ?? []) as { name?: string; cordName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkKnot(kind: 'braid' | 'cord' | 'fray' | 'ask') {
  const spot = profile?.knot?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setKnotCord() {
  if (cordToday || cordFull) return
  void act('/api/cord', { id: cordPick })
}
function askKnot() {
  if (!knotReadyNow) return
  if (knotMode === 'with') {
    if (!knotName.trim()) return
    void act('/api/knot', { id: knotWithPick, name: knotName.trim() })
    return
  }
  void act('/api/knot', { id: knotPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(knotTab === 'braid' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKnotTab('braid') }}>编结</button>
    <button className={[(knotTab === 'cord' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKnotTab('cord') }}>换结</button>
    <button className={[(knotTab === 'fray' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKnotTab('fray') }}>拂结</button>
    <button className={[(knotTab === 'ask' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKnotTab('ask') }}>问结</button>
  </div>
  {(knotTab === 'braid') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M28 18 Q44 34 28 50" fill="none" stroke="#d4786a" strokeWidth="2.2"></path>
        <path d="M60 18 Q44 34 60 50" fill="none" stroke="#e2b15a" strokeWidth="2.2"></path>
        <circle cx="44" cy="34" r="6" fill="#7eb0c9" stroke="#6b4423" strokeWidth="1.3"></circle>
      </svg>
      <div>
        <h3>编一枚</h3>
        <p className="lede">一天一次，人要站在星落镇西南屋西侧的结架上。结不进背包，也不涨采集熟练。窑棚仍在西南屋南侧，扫阶仍在西南屋东边。</p>
        <p className="lede">
架上现在 {profile?.knot?.braid?.count || 0}/{profile?.knot?.braid?.cap || 6} 处。{braidToday ? '今天已经编过了。' : braidFull ? '架上已经满了，等下一天。' : '今天还可以编一枚。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkKnot('braid')) }}>走到结架</button>
      <button className="btn lantern" type="button" disabled={Boolean(braidToday || braidFull || !onTownLane)} onClick={() => { void (act('/api/braid')) }}>编结</button>
    </div>
    {(!braidRows.length) ? (<p className="empty">结架上这会儿还是空的。</p>) : null}
    {((braidRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 编过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (knotTab === 'cord') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <circle cx="24" cy="32" r="8" fill="#d4786a" stroke="#6b4423" strokeWidth="1.3"></circle>
        <circle cx="44" cy="28" r="8" fill="#e2b15a" stroke="#6b4423" strokeWidth="1.3"></circle>
        <circle cx="64" cy="34" r="8" fill="#7eb0c9" stroke="#6b4423" strokeWidth="1.3"></circle>
        <path d="M14 48 H74" stroke="#6b4423" strokeWidth="1.6"></path>
      </svg>
      <div>
        <h3>换一枚</h3>
        <p className="lede">只在星落镇西南屋西侧的结案。三枚都是现成的，不能自己写。不进背包，也不进衣橱。画糖仍在东北屋北边东头。</p>
        <p className="lede">
案上现在 {profile?.knot?.cord?.count || 0}/{profile?.knot?.cord?.cap || 6} 枚。{cordToday ? '今天已经换过了。' : cordFull ? '案上已经满了，等下一天。' : '今天还可以换一枚。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((knotCordRows) ?? []).map((cord: any) => (
      <Fragment key={cord.id}>
<div className={['item', (cordPick === cord.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: cord.color || '#d4786a' }}></i>
{cord.name}
        <small> · {cord.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setCordPick(cord.id) }}>选这枚</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkKnot('cord')) }}>走到结案</button>
      <button className="btn lantern" type="button" disabled={Boolean(cordToday || cordFull || !onTownLane)} onClick={setKnotCord}>换上</button>
    </div>
    {(!shownCords.length) ? (<p className="empty">结案上这会儿还是空的。</p>) : null}
    {((shownCords) ?? []).map((cord: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{cord.name || '旅人'}
        <small> · {cord.cordName || '结'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (knotTab === 'fray') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 44 H72" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M32 20 Q44 36 32 48" fill="none" stroke="#d4786a" strokeWidth="2"></path>
        <path d="M56 20 Q44 36 56 48" fill="none" stroke="#e2b15a" strokeWidth="2"></path>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇西南屋西侧的结台。不扫阶，不拂轮，也不拂板。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{frayReadyNow ? '结歇好了。' : '结还没拂完，再等 ' + Math.ceil(frayLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkKnot('fray')) }}>走到结台</button>
      <button className="btn lantern" type="button" disabled={Boolean(!frayReadyNow || !onTownLane)} onClick={() => { void (act('/api/fray')) }}>拂结</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <path d="M36 18 Q44 28 36 38" fill="none" stroke="#d4786a" strokeWidth="1.8"></path>
        <path d="M52 18 Q44 28 52 38" fill="none" stroke="#e2b15a" strokeWidth="1.8"></path>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇西南屋西侧的问位。可以自己问这结，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进师席。{knotReadyNow ? '可以问。' : '结还没问完，再等 ' + Math.ceil(knotLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(knotMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKnotMode('alone') }}>自己问</button>
      <button className={[(knotMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKnotMode('with') }}>请好友</button>
    </div>
    {(knotMode === 'alone') ? (<>
      {((knotAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (knotPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setKnotPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={knotName} onChange={(ev) => setKnotName(ev.target.value)} />
      </div>
      {((knotWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (knotWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setKnotWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkKnot('ask')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!knotReadyNow || !onTownLane || (knotMode === 'with' && !knotName.trim()))} onClick={askKnot}>问结</button>
    </div>
  </>)}
    </>
  )
}
