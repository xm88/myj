/** fan：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function FanPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [fanTab, setFanTab] = useState('spread')
  const [vanePick, setVanePick] = useState('bamboo')
  const [fanPick, setFanPick] = useState('still')
  const [fanWithPick, setFanWithPick] = useState('share')
  const [fanName, setFanName] = useState('')
  const [fanMode, setFanMode] = useState('alone')
  const fanVaneRows = (profile?.fan?.vane?.vanes ?? []) as { id: string; name: string; color?: string; text: string }[]
  const fanAloneLines = (profile?.fan?.ask?.alone ?? []) as { id: string; text: string }[]
  const fanWithLines = (profile?.fan?.ask?.with ?? []) as { id: string; text: string }[]
  const spreadToday = Boolean(profile?.fan?.spread?.today)
  const vaneToday = Boolean(profile?.fan?.vane?.today)
  const swishLeft = Math.max(0, Number(profile?.fan?.swish?.until || 0) - clock)
  const swishReadyNow = swishLeft <= 0
  const fanLeft = Math.max(0, Number(profile?.fan?.ask?.until || 0) - clock)
  const fanReadyNow = fanLeft <= 0
  const spreadRows = (profile?.fan?.spread?.rows ?? []) as { name?: string }[]
  const shownVanes = (profile?.fan?.vane?.rows ?? []) as { name?: string; vaneName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkFan(kind: 'spread' | 'vane' | 'swish' | 'ask') {
  const spot = profile?.fan?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setFanVane() {
  if (vaneToday) return
  void act('/api/vane', { id: vanePick })
}
function askFan() {
  if (!fanReadyNow) return
  if (fanMode === 'with') {
    if (!fanName.trim()) return
    void act('/api/fan', { id: fanWithPick, name: fanName.trim() })
    return
  }
  void act('/api/fan', { id: fanPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(fanTab === 'spread' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setFanTab('spread') }}>开扇</button>
    <button className={[(fanTab === 'vane' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setFanTab('vane') }}>换面</button>
    <button className={[(fanTab === 'swish' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setFanTab('swish') }}>拂扇</button>
    <button className={[(fanTab === 'ask' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setFanTab('ask') }}>问扇</button>
  </div>
  {(fanTab === 'spread') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M44 52 V28" stroke="#6b4423" strokeWidth="2" strokeLinecap="round"></path>
        <path d="M44 28 C28 18 22 30 28 40 C34 28 40 24 44 28 C48 24 54 28 60 40 C66 30 60 18 44 28" fill="#d7e2c4" stroke="#6b4423" strokeWidth="1.4"></path>
        <circle cx="44" cy="28" r="2" fill="#c4513a"></circle>
      </svg>
      <div>
        <h3>开一面</h3>
        <p className="lede">一天一次，人要站在星落镇东北屋西侧的扇架上。扇不进背包，也不涨采集熟练。起鸢仍在北屋北边。</p>
        <p className="lede">
架上现在 {profile?.fan?.spread?.count || 0}/{profile?.fan?.spread?.cap || 6} 处。{spreadToday ? '今天已经开过了。' : '今天还可以开一面。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkFan('spread')) }}>走到扇架</button>
      <button className="btn lantern" type="button" disabled={Boolean(spreadToday || !onTownLane)} onClick={() => { void (act('/api/spread')) }}>开扇</button>
    </div>
    {(!spreadRows.length) ? (<p className="empty">扇架上这会儿还是空的。</p>) : null}
    {((spreadRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 开过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (fanTab === 'vane') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 46 C18 22 34 18 34 46" fill="#d7e2c4" stroke="#6b4423" strokeWidth="1.4"></path>
        <path d="M38 46 C38 20 54 16 54 46" fill="#e2c48a" stroke="#6b4423" strokeWidth="1.4"></path>
        <path d="M58 48 L66 22 L74 48 Z" fill="#efe2c4" stroke="#6b4423" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>换一面</h3>
        <p className="lede">只在星落镇东北屋西侧的面案。三面都是现成的，不能自己写。不进背包，也不进衣橱。换鸢仍在鸢场。</p>
        <p className="lede">
案上现在 {profile?.fan?.vane?.count || 0}/{profile?.fan?.vane?.cap || 6} 面。{vaneToday ? '今天已经换过了。' : '今天还可以换一面。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((fanVaneRows) ?? []).map((vane: any) => (
      <Fragment key={vane.id}>
<div className={['item', (vanePick === vane.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: vane.color || '#d7e2c4' }}></i>
{vane.name}
        <small> · {vane.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setVanePick(vane.id) }}>选这面</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkFan('vane')) }}>走到面案</button>
      <button className="btn lantern" type="button" disabled={Boolean(vaneToday || !onTownLane)} onClick={setFanVane}>换上</button>
    </div>
    {(!shownVanes.length) ? (<p className="empty">面案上这会儿还是空的。</p>) : null}
    {((shownVanes) ?? []).map((vane: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{vane.name || '旅人'}
        <small> · {vane.vaneName || '扇'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (fanTab === 'swish') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 42 H72" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M44 42 V24" stroke="#6b4423" strokeWidth="2"></path>
        <path d="M44 24 C32 16 28 28 34 34 C40 26 44 22 44 24 C44 22 48 26 54 34 C60 28 56 16 44 24" fill="#efe2c4" stroke="#6b4423" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇东北屋西侧的扇台。不扫阶，不拂案，也不拂台，也不拂桌。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{swishReadyNow ? '扇歇好了。' : '扇还没拂完，再等 ' + Math.ceil(swishLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkFan('swish')) }}>走到扇台</button>
      <button className="btn lantern" type="button" disabled={Boolean(!swishReadyNow || !onTownLane)} onClick={() => { void (act('/api/swish')) }}>拂扇</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <path d="M44 18 V34" stroke="#6b4423" strokeWidth="1.6"></path>
        <path d="M44 18 C36 12 32 20 36 26 C40 20 44 16 44 18 C44 16 48 20 52 26 C56 20 52 12 44 18" fill="#d7e2c4" stroke="#6b4423" strokeWidth="1.2"></path>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇东北屋西侧的问位。可以自己问这扇，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进师席。{fanReadyNow ? '可以问。' : '扇还没问完，再等 ' + Math.ceil(fanLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(fanMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setFanMode('alone') }}>自己问</button>
      <button className={[(fanMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setFanMode('with') }}>请好友</button>
    </div>
    {(fanMode === 'alone') ? (<>
      {((fanAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (fanPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setFanPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={fanName} onChange={(ev) => setFanName(ev.target.value)} />
      </div>
      {((fanWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (fanWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setFanWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkFan('ask')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!fanReadyNow || !onTownLane || (fanMode === 'with' && !fanName.trim()))} onClick={askFan}>问扇</button>
    </div>
  </>)}
    </>
  )
}
