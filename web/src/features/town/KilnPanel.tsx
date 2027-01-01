/** kiln：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function KilnPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [kilnTab, setKilnTab] = useState('blank')
  const [glazePick, setGlazePick] = useState('qing')
  const [kilnPick, setKilnPick] = useState('still')
  const [kilnWithPick, setKilnWithPick] = useState('share')
  const [kilnName, setKilnName] = useState('')
  const [kilnMode, setKilnMode] = useState('alone')
  const kilnGlazes = (profile?.kiln?.glaze?.glazes ?? []) as { id: string; name: string; color?: string; text: string }[]
  const kilnAloneLines = (profile?.kiln?.ask?.alone ?? []) as { id: string; text: string }[]
  const kilnWithLines = (profile?.kiln?.ask?.with ?? []) as { id: string; text: string }[]
  const blankToday = Boolean(profile?.kiln?.blank?.today)
  const glazeToday = Boolean(profile?.kiln?.glaze?.today)
  const wheelLeft = Math.max(0, Number(profile?.kiln?.wheel?.until || 0) - clock)
  const wheelReadyNow = wheelLeft <= 0
  const kilnLeft = Math.max(0, Number(profile?.kiln?.ask?.until || 0) - clock)
  const kilnReadyNow = kilnLeft <= 0
  const blankRows = (profile?.kiln?.blank?.rows ?? []) as { name?: string }[]
  const glazeRows = (profile?.kiln?.glaze?.rows ?? []) as { name?: string; glazeName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkKiln(kind: 'blank' | 'glaze' | 'wheel' | 'ask') {
  const spot = profile?.kiln?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setGlaze() {
  if (glazeToday) return
  void act('/api/glaze', { id: glazePick })
}
function askKiln() {
  if (!kilnReadyNow) return
  if (kilnMode === 'with') {
    if (!kilnName.trim()) return
    void act('/api/kiln', { id: kilnWithPick, name: kilnName.trim() })
    return
  }
  void act('/api/kiln', { id: kilnPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(kilnTab === 'blank' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKilnTab('blank') }}>揉坯</button>
    <button className={[(kilnTab === 'glaze' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKilnTab('glaze') }}>换釉</button>
    <button className={[(kilnTab === 'wheel' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKilnTab('wheel') }}>拂轮</button>
    <button className={[(kilnTab === 'ask' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKilnTab('ask') }}>问窑</button>
  </div>
  {(kilnTab === 'blank') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <ellipse cx="44" cy="40" rx="22" ry="10" fill="#c4a882" stroke="#6b4423" strokeWidth="2"></ellipse>
        <ellipse cx="44" cy="36" rx="16" ry="7" fill="#e6d3b0" stroke="#8a6244" strokeWidth="1.4"></ellipse>
      </svg>
      <div>
        <h3>揉一下</h3>
        <p className="lede">一天一次，人要站在星落镇西南的坯架上。坯不进背包，也不涨采集熟练。也不是土，也不是柴。</p>
        <p className="lede">
棚里现在 {profile?.kiln?.blank?.count || 0}/{profile?.kiln?.blank?.cap || 6} 处。{blankToday ? '今天已经揉过了。' : '今天还可以揉一下。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkKiln('blank')) }}>走到坯架</button>
      <button className="btn lantern" type="button" disabled={Boolean(blankToday || !onTownLane)} onClick={() => { void (act('/api/blank')) }}>揉坯</button>
    </div>
    {(!blankRows.length) ? (<p className="empty">坯架上这会儿还是空的。</p>) : null}
    {((blankRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 揉过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (kilnTab === 'glaze') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M28 22 H60 L54 46 H34 Z" fill="#8fafa0" stroke="#6b4423" strokeWidth="2"></path>
        <path d="M24 22 H64" stroke="#8a6244" strokeWidth="3" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>换一层</h3>
        <p className="lede">只在星落镇西南的釉案。三釉都是现成的，不能自己写。不进背包，也不是巾，不进衣橱。</p>
        <p className="lede">
案上现在 {profile?.kiln?.glaze?.count || 0}/{profile?.kiln?.glaze?.cap || 6} 层。{glazeToday ? '今天已经换过了。' : '今天还可以换一层。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((kilnGlazes) ?? []).map((glaze: any) => (
      <Fragment key={glaze.id}>
<div className={['item', (glazePick === glaze.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: glaze.color || '#8fafa0' }}></i>
{glaze.name}
        <small> · {glaze.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setGlazePick(glaze.id) }}>选这釉</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkKiln('glaze')) }}>走到釉案</button>
      <button className="btn lantern" type="button" disabled={Boolean(glazeToday || !onTownLane)} onClick={setGlaze}>换上</button>
    </div>
    {(!glazeRows.length) ? (<p className="empty">釉案上这会儿还是空的。</p>) : null}
    {((glazeRows) ?? []).map((glaze: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{glaze.name || '旅人'}
        <small> · {glaze.glazeName || '釉'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (kilnTab === 'wheel') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <ellipse cx="44" cy="40" rx="26" ry="8" fill="#8a7a68" stroke="#3a2412" strokeWidth="2"></ellipse>
        <ellipse cx="44" cy="36" rx="16" ry="5" fill="#cbb892" stroke="#6b4423" strokeWidth="1.5"></ellipse>
        <path d="M44 31 V18" stroke="#6b4423" strokeWidth="2" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇西南的轮台。不进背包，不拂灶，也不拂架。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{wheelReadyNow ? '轮歇好了。' : '轮还没歇，再等 ' + Math.ceil(wheelLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkKiln('wheel')) }}>走到轮台</button>
      <button className="btn lantern" type="button" disabled={Boolean(!wheelReadyNow || !onTownLane)} onClick={() => { void (act('/api/wheel')) }}>拂轮</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M24 48 H64" stroke="#6b4423" strokeWidth="2"></path>
        <path d="M30 48 V36 C30 24 58 24 58 36 V48" fill="#8a6244" stroke="#3a2412" strokeWidth="1.6"></path>
        <circle cx="28" cy="20" r="6" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.3"></circle>
        <circle cx="60" cy="20" r="6" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.3"></circle>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇西南的问位。可以自己问这窑，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进南灶。{kilnReadyNow ? '可以问。' : '窑还没问完，再等 ' + Math.ceil(kilnLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(kilnMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKilnMode('alone') }}>自己问</button>
      <button className={[(kilnMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setKilnMode('with') }}>请好友</button>
    </div>
    {(kilnMode === 'alone') ? (<>
      {((kilnAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (kilnPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setKilnPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={kilnName} onChange={(ev) => setKilnName(ev.target.value)} />
      </div>
      {((kilnWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (kilnWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setKilnWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkKiln('ask')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!kilnReadyNow || !onTownLane || (kilnMode === 'with' && !kilnName.trim()))} onClick={askKiln}>问窑</button>
    </div>
  </>)}
    </>
  )
}
