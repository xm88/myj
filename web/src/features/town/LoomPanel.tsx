/** loom：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function LoomPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [loomTab, setLoomTab] = useState('needle')
  const [motifPick, setMotifPick] = useState('yun')
  const [loomPick, setLoomPick] = useState('still')
  const [loomWithPick, setLoomWithPick] = useState('share')
  const [loomName, setLoomName] = useState('')
  const [loomMode, setLoomMode] = useState('alone')
  const loomMotifs = (profile?.loom?.motif?.motifs ?? []) as { id: string; name: string; color?: string; text: string }[]
  const loomAloneLines = (profile?.loom?.ask?.alone ?? []) as { id: string; text: string }[]
  const loomWithLines = (profile?.loom?.ask?.with ?? []) as { id: string; text: string }[]
  const needleToday = Boolean(profile?.loom?.needle?.today)
  const motifToday = Boolean(profile?.loom?.motif?.today)
  const frameLeft = Math.max(0, Number(profile?.loom?.frame?.until || 0) - clock)
  const frameReadyNow = frameLeft <= 0
  const loomLeft = Math.max(0, Number(profile?.loom?.ask?.until || 0) - clock)
  const loomReadyNow = loomLeft <= 0
  const needleRows = (profile?.loom?.needle?.rows ?? []) as { name?: string }[]
  const motifRows = (profile?.loom?.motif?.rows ?? []) as { name?: string; motifName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkLoom(kind: 'needle' | 'motif' | 'frame' | 'ask') {
  const spot = profile?.loom?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setMotif() {
  if (motifToday) return
  void act('/api/motif', { id: motifPick })
}
function askLoom() {
  if (!loomReadyNow) return
  if (loomMode === 'with') {
    if (!loomName.trim()) return
    void act('/api/loom', { id: loomWithPick, name: loomName.trim() })
    return
  }
  void act('/api/loom', { id: loomPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(loomTab === 'needle' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setLoomTab('needle') }}>穿针</button>
    <button className={[(loomTab === 'motif' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setLoomTab('motif') }}>换样</button>
    <button className={[(loomTab === 'frame' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setLoomTab('frame') }}>拂架</button>
    <button className={[(loomTab === 'ask' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setLoomTab('ask') }}>问绣</button>
  </div>
  {(loomTab === 'needle') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M22 46 L58 14" stroke="#cbb892" strokeWidth="2" strokeLinecap="round"></path>
        <path d="M58 14 L66 18" stroke="#6b4423" strokeWidth="2.4" strokeLinecap="round"></path>
        <circle cx="20" cy="48" r="3" fill="#c4513a"></circle>
        <path d="M20 48 C12 40 16 30 28 32" fill="none" stroke="#9c2b1a" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>穿一根</h3>
        <p className="lede">一天一次，人要站在星落镇东南的针架上。线不进背包，也不涨采集熟练。</p>
        <p className="lede">
架上现在 {profile?.loom?.needle?.count || 0}/{profile?.loom?.needle?.cap || 6} 处。{needleToday ? '今天已经穿过了。' : '今天还可以穿一根。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkLoom('needle')) }}>走到针架</button>
      <button className="btn lantern" type="button" disabled={Boolean(needleToday || !onTownLane)} onClick={() => { void (act('/api/needle')) }}>穿针</button>
    </div>
    {(!needleRows.length) ? (<p className="empty">针架上这会儿还是空的。</p>) : null}
    {((needleRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 穿过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (loomTab === 'motif') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 16 H70 V50 H18 Z" fill="#f4ead4" stroke="#6b4423" strokeWidth="1.5"></path>
        <path d="M26 28 H40 L33 40 Z M48 24 H62 V40 H48 Z" fill="none" stroke="#c4513a" strokeWidth="1.6"></path>
      </svg>
      <div>
        <h3>换一纹</h3>
        <p className="lede">只在星落镇东南的纹案。三纹都是现成的，不能自己写。不进背包，也不是巾，不进衣橱。</p>
        <p className="lede">
案上现在 {profile?.loom?.motif?.count || 0}/{profile?.loom?.motif?.cap || 6} 纹。{motifToday ? '今天已经换过了。' : '今天还可以换一纹。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((loomMotifs) ?? []).map((motif: any) => (
      <Fragment key={motif.id}>
<div className={['item', (motifPick === motif.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: motif.color || '#d9e3ea' }}></i>
{motif.name}
        <small> · {motif.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setMotifPick(motif.id) }}>选这纹</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkLoom('motif')) }}>走到纹案</button>
      <button className="btn lantern" type="button" disabled={Boolean(motifToday || !onTownLane)} onClick={setMotif}>换上</button>
    </div>
    {(!motifRows.length) ? (<p className="empty">纹案上这会儿还是空的。</p>) : null}
    {((motifRows) ?? []).map((motif: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{motif.name || '旅人'}
        <small> · {motif.motifName || '纹'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (loomTab === 'frame') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <rect x="22" y="12" width="44" height="36" rx="4" fill="none" stroke="#8a6244" strokeWidth="4"></rect>
        <path d="M30 24 H58 M30 32 H58 M30 40 H50" stroke="#9c2b1a" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇东南的绣架。不进背包，不拂灶，也不拂磨。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{frameReadyNow ? '架歇好了。' : '架还没歇，再等 ' + Math.ceil(frameLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkLoom('frame')) }}>走到绣架</button>
      <button className="btn lantern" type="button" disabled={Boolean(!frameReadyNow || !onTownLane)} onClick={() => { void (act('/api/frame')) }}>拂架</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <rect x="30" y="28" width="28" height="20" rx="2" fill="#f4ead4" stroke="#6b4423" strokeWidth="1.4"></rect>
        <circle cx="28" cy="20" r="6" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.3"></circle>
        <circle cx="60" cy="20" r="6" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.3"></circle>
        <path d="M28 26 V34 M60 26 V34" stroke="#6b4423" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇东南的问位。可以自己问这架，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进磨坊。{loomReadyNow ? '可以问。' : '架还没问完，再等 ' + Math.ceil(loomLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(loomMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setLoomMode('alone') }}>自己问</button>
      <button className={[(loomMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setLoomMode('with') }}>请好友</button>
    </div>
    {(loomMode === 'alone') ? (<>
      {((loomAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (loomPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setLoomPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={loomName} onChange={(ev) => setLoomName(ev.target.value)} />
      </div>
      {((loomWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (loomWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setLoomWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkLoom('ask')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!loomReadyNow || !onTownLane || (loomMode === 'with' && !loomName.trim()))} onClick={askLoom}>问绣</button>
    </div>
  </>)}
    </>
  )
}
