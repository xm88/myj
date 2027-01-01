/** kite：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function KitePanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [kiteTab, setKiteTab] = useState('lift')
  const [facePick, setFacePick] = useState('yan')
  const [kitePick, setKitePick] = useState('still')
  const [kiteWithPick, setKiteWithPick] = useState('share')
  const [kiteName, setKiteName] = useState('')
  const [kiteMode, setKiteMode] = useState('alone')
  const kiteFaceRows = (profile?.kite?.face?.faces ?? []) as { id: string; name: string; color?: string; text: string }[]
  const kiteAloneLines = (profile?.kite?.ask?.alone ?? []) as { id: string; text: string }[]
  const kiteWithLines = (profile?.kite?.ask?.with ?? []) as { id: string; text: string }[]
  const liftToday = Boolean(profile?.kite?.lift?.today)
  const faceToday = Boolean(profile?.kite?.face?.today)
  const reelLeft = Math.max(0, Number(profile?.kite?.reel?.until || 0) - clock)
  const reelReadyNow = reelLeft <= 0
  const kiteLeft = Math.max(0, Number(profile?.kite?.ask?.until || 0) - clock)
  const kiteReadyNow = kiteLeft <= 0
  const liftRows = (profile?.kite?.lift?.rows ?? []) as { name?: string }[]
  const shownFaces = (profile?.kite?.face?.rows ?? []) as { name?: string; faceName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkKite(kind: 'lift' | 'face' | 'reel' | 'ask') {
  const spot = profile?.kite?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setKiteFace() {
  if (faceToday) return
  void act('/api/face', { id: facePick })
}
function askKite() {
  if (!kiteReadyNow) return
  if (kiteMode === 'with') {
    if (!kiteName.trim()) return
    void act('/api/kite', { id: kiteWithPick, name: kiteName.trim() })
    return
  }
  void act('/api/kite', { id: kitePick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(kiteTab === 'lift' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKiteTab('lift') }}>起鸢</button>
    <button className={[(kiteTab === 'face' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKiteTab('face') }}>换鸢</button>
    <button className={[(kiteTab === 'reel' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKiteTab('reel') }}>收线</button>
    <button className={[(kiteTab === 'ask' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKiteTab('ask') }}>问鸢</button>
  </div>
  {(kiteTab === 'lift') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M44 10 L62 32 L44 54 L26 32 Z" fill="#e7d7c4" stroke="#6b4423" strokeWidth="2"></path>
        <path d="M44 10 V54 M26 32 H62" stroke="#c4513a" strokeWidth="1.2"></path>
        <path d="M44 54 V60" stroke="#c4513a" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>起一只</h3>
        <p className="lede">一天一次，人要站在星落镇北屋北边的鸢架上。鸢不进背包，也不涨采集熟练。也不是河灯，不在月光湖。</p>
        <p className="lede">
场上现在 {profile?.kite?.lift?.count || 0}/{profile?.kite?.lift?.cap || 6} 处。{liftToday ? '今天已经起过了。' : '今天还可以起一只。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkKite('lift')) }}>走到鸢架</button>
      <button className="btn lantern" type="button" disabled={Boolean(liftToday || !onTownLane)} onClick={() => { void (act('/api/lift')) }}>起鸢</button>
    </div>
    {(!liftRows.length) ? (<p className="empty">鸢架上这会儿还是空的。</p>) : null}
    {((liftRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 起过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (kiteTab === 'face') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M28 16 L44 32 L28 48 L12 32 Z" fill="#e7d7c4" stroke="#6b4423" strokeWidth="1.6"></path>
        <path d="M52 16 L68 32 L52 48 L36 32 Z" fill="#d4b4c8" stroke="#6b4423" strokeWidth="1.6"></path>
        <path d="M76 20 L84 32 L76 44 L68 32 Z" fill="#e8eef2" stroke="#6b4423" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>换一面</h3>
        <p className="lede">只在星落镇北屋北边的鸢案。三面都是现成的，不能自己写。不进背包，也不是河灯，不进衣橱。</p>
        <p className="lede">
案上现在 {profile?.kite?.face?.count || 0}/{profile?.kite?.face?.cap || 6} 面。{faceToday ? '今天已经换过了。' : '今天还可以换一面。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((kiteFaceRows) ?? []).map((face: any) => (
      <Fragment key={face.id}>
<div className={['item', (facePick === face.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: face.color || '#e7d7c4' }}></i>
{face.name}
        <small> · {face.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setFacePick(face.id) }}>选这面</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkKite('face')) }}>走到鸢案</button>
      <button className="btn lantern" type="button" disabled={Boolean(faceToday || !onTownLane)} onClick={setKiteFace}>换上</button>
    </div>
    {(!shownFaces.length) ? (<p className="empty">鸢案上这会儿还是空的。</p>) : null}
    {((shownFaces) ?? []).map((face: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{face.name || '旅人'}
        <small> · {face.faceName || '鸢'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (kiteTab === 'reel') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <circle cx="36" cy="36" r="12" fill="none" stroke="#8a6244" strokeWidth="3"></circle>
        <circle cx="36" cy="36" r="3" fill="#6b4423"></circle>
        <path d="M48 36 C58 28 64 18 72 12" stroke="#c4513a" strokeWidth="1.4" fill="none"></path>
        <path d="M72 12 L80 18 L72 24 L64 18 Z" fill="#e7d7c4" stroke="#6b4423" strokeWidth="1.3"></path>
      </svg>
      <div>
        <h3>收一下</h3>
        <p className="lede">只在星落镇北屋北边的线轴。不抛竿，不放河灯。收完歇 20 秒，人还能走。</p>
        <p className="lede">
{reelReadyNow ? '线歇好了。' : '线还没收完，再等 ' + Math.ceil(reelLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkKite('reel')) }}>走到线轴</button>
      <button className="btn lantern" type="button" disabled={Boolean(!reelReadyNow || !onTownLane)} onClick={() => { void (act('/api/reel')) }}>收线</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <path d="M44 14 L54 28 L44 42 L34 28 Z" fill="#e8eef2" stroke="#6b4423" strokeWidth="1.4"></path>
        <path d="M36 40 H28 M52 40 H60" stroke="#c4513a" strokeWidth="1.2"></path>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇北屋北边的问位。可以自己问这鸢，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进师席。{kiteReadyNow ? '可以问。' : '鸢还没问完，再等 ' + Math.ceil(kiteLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(kiteMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKiteMode('alone') }}>自己问</button>
      <button className={[(kiteMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKiteMode('with') }}>请好友</button>
    </div>
    {(kiteMode === 'alone') ? (<>
      {((kiteAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (kitePick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setKitePick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={kiteName} onChange={(ev) => setKiteName(ev.target.value)} />
      </div>
      {((kiteWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (kiteWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setKiteWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkKite('ask')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!kiteReadyNow || !onTownLane || (kiteMode === 'with' && !kiteName.trim()))} onClick={askKite}>问鸢</button>
    </div>
  </>)}
    </>
  )
}
