/** crib：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function CribPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [cribTab, setCribTab] = useState('hay')
  const [mashPick, setMashPick] = useState('dry')
  const [oatPick, setOatPick] = useState('still')
  const [oatWithPick, setOatWithPick] = useState('share')
  const [oatName, setOatName] = useState('')
  const [oatMode, setOatMode] = useState('alone')
  const cribMashes = (profile?.crib?.mash?.mashes ?? []) as { id: string; name: string; color?: string; text: string }[]
  const oatAloneLines = (profile?.crib?.oat?.alone ?? []) as { id: string; text: string }[]
  const oatWithLines = (profile?.crib?.oat?.with ?? []) as { id: string; text: string }[]
  const hayToday = Boolean(profile?.crib?.hay?.today)
  const mashToday = Boolean(profile?.crib?.mash?.today)
  const troughLeft = Math.max(0, Number(profile?.crib?.trough?.until || 0) - clock)
  const troughReadyNow = troughLeft <= 0
  const oatLeft = Math.max(0, Number(profile?.crib?.oat?.until || 0) - clock)
  const oatReadyNow = oatLeft <= 0
  const hayRows = (profile?.crib?.hay?.rows ?? []) as { name?: string }[]
  const mashRows = (profile?.crib?.mash?.rows ?? []) as { name?: string; mashName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkCrib(kind: 'hay' | 'mash' | 'trough' | 'oat') {
  const spot = profile?.crib?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setMash() {
  if (mashToday) return
  void act('/api/mash', { id: mashPick })
}
function askCrib() {
  if (!oatReadyNow) return
  if (oatMode === 'with') {
    if (!oatName.trim()) return
    void act('/api/oat', { id: oatWithPick, name: oatName.trim() })
    return
  }
  void act('/api/oat', { id: oatPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(cribTab === 'hay' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setCribTab('hay') }}>添料</button>
    <button className={[(cribTab === 'mash' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setCribTab('mash') }}>换料</button>
    <button className={[(cribTab === 'trough' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setCribTab('trough') }}>拂槽</button>
    <button className={[(cribTab === 'oat' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setCribTab('oat') }}>问槽</button>
  </div>
  {(cribTab === 'hay') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M14 46 H74 V56 H14 Z" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5"></path>
        <path d="M28 46 C32 28 40 24 44 46" fill="#c6a15a" stroke="#6b4423" strokeWidth="1.5"></path>
        <path d="M44 46 C48 22 58 26 62 46" fill="#e6c56a" stroke="#6b4423" strokeWidth="1.5"></path>
      </svg>
      <div>
        <h3>添一把</h3>
        <p className="lede">一天一次，人要站在星落镇西边的料架上。料不进背包，也不涨采集熟练。</p>
        <p className="lede">
棚里现在 {profile?.crib?.hay?.count || 0}/{profile?.crib?.hay?.cap || 6} 处。{hayToday ? '今天已经添过了。' : '今天还可以添一把。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkCrib('hay')) }}>走到料架</button>
      <button className="btn lantern" type="button" disabled={Boolean(hayToday || !onTownLane)} onClick={() => { void (act('/api/hay')) }}>添料</button>
    </div>
    {(!hayRows.length) ? (<p className="empty">料架上这会儿还是空的。</p>) : null}
    {((hayRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 添过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (cribTab === 'mash') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 48 H72 V56 H16 Z" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5"></path>
        <path d="M24 30 H40 V48 H24 Z" fill="#c6a15a" stroke="#6b4423" strokeWidth="1.5"></path>
        <path d="M46 26 H64 V48 H46 Z" fill="#7f9a62" stroke="#6b4423" strokeWidth="1.5"></path>
      </svg>
      <div>
        <h3>换一槽</h3>
        <p className="lede">只在星落镇西边的料案。三槽都是现成的，不能自己写。不进背包，也不是粥，不涨料理熟练。</p>
        <p className="lede">
棚里现在 {profile?.crib?.mash?.count || 0}/{profile?.crib?.mash?.cap || 6} 槽。{mashToday ? '今天已经换过了。' : '今天还可以换一槽。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((cribMashes) ?? []).map((mash: any) => (
      <Fragment key={mash.id}>
<div className={['item', (mashPick === mash.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: mash.color || '#c6a15a' }}></i>
{mash.name}
        <small> · {mash.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setMashPick(mash.id) }}>选这槽</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkCrib('mash')) }}>走到料案</button>
      <button className="btn lantern" type="button" disabled={Boolean(mashToday || !onTownLane)} onClick={setMash}>换上</button>
    </div>
    {(!mashRows.length) ? (<p className="empty">料案上这会儿还是空的。</p>) : null}
    {((mashRows) ?? []).map((mash: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{mash.name || '旅人'}
        <small> · {mash.mashName || '料'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (cribTab === 'trough') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M12 28 H76 L68 50 H20 Z" fill="#cbb892" stroke="#6b4423" strokeWidth="1.5"></path>
        <path d="M18 28 V18 H26 V28" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5"></path>
        <path d="M62 28 V18 H70 V28" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5"></path>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇西边的槽台。不进背包，不拂灶，也不拂叶。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{troughReadyNow ? '槽歇好了。' : '槽还没歇，再等 ' + Math.ceil(troughLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkCrib('trough')) }}>走到槽台</button>
      <button className="btn lantern" type="button" disabled={Boolean(!troughReadyNow || !onTownLane)} onClick={() => { void (act('/api/trough')) }}>拂槽</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 46 H70 V56 H18 Z" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5"></path>
        <path d="M30 46 V30 H58 V46" fill="#cbb892" stroke="#6b4423" strokeWidth="1.5"></path>
        <circle cx="44" cy="22" r="6" fill="#c6a15a" stroke="#6b4423" strokeWidth="1.5"></circle>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇西边的问位。可以自己问这槽，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进南灶。{oatReadyNow ? '可以问。' : '槽还没问完，再等 ' + Math.ceil(oatLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(oatMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setOatMode('alone') }}>自己问</button>
      <button className={[(oatMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setOatMode('with') }}>请好友</button>
    </div>
    {(oatMode === 'alone') ? (<>
      {((oatAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (oatPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setOatPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={oatName} onChange={(ev) => setOatName(ev.target.value)} />
      </div>
      {((oatWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (oatWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setOatWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkCrib('oat')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!oatReadyNow || !onTownLane || (oatMode === 'with' && !oatName.trim()))} onClick={askCrib}>问槽</button>
    </div>
  </>)}
    </>
  )
}
