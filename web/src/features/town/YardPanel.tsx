/** yard：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { handoffStore } from '../panels/panelHandoff'
import { useTown } from './useTown'

export function YardPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [yardTab, setYardTab] = useState(handoffStore.getState().yardTab)
  const [clothPick, setClothPick] = useState('plain')
  const [slipPick, setSlipPick] = useState('open')
  const yardCloths = (profile?.yard?.linen?.cloths ?? []) as { id: string; name: string; color?: string; text: string }[]
  const yardLines = (profile?.yard?.slip?.lines ?? []) as { id: string; text: string }[]
  const sweepToday = Boolean(profile?.yard?.sweep?.today)
  const linenToday = Boolean(profile?.yard?.linen?.today)
  const slipToday = Boolean(profile?.yard?.slip?.today)
  const wellLeft = Math.max(0, Number(profile?.yard?.well?.until || 0) - clock)
  const wellReadyNow = wellLeft <= 0
  const slipReadLeft = Math.max(0, Number(profile?.yard?.slip?.until || 0) - clock)
  const slipReadyNow = slipReadLeft <= 0
  const sweepRows = (profile?.yard?.sweep?.rows ?? []) as { name?: string }[]
  const linenRows = (profile?.yard?.linen?.rows ?? []) as { name?: string; clothName?: string }[]
  const slipRows = (profile?.yard?.slip?.rows ?? []) as { name?: string; text?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkYard(kind: 'sweep' | 'linen' | 'well' | 'slip') {
  const spot = profile?.yard?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function hangLinen() {
  if (linenToday) return
  void act('/api/linen', { id: clothPick })
}
function postSlip() {
  if (slipToday) return
  void act('/api/slip', { id: slipPick })
}
function readSlip() {
  if (!slipReadyNow) return
  void act('/api/slip', { listen: true })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(yardTab === 'sweep' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setYardTab('sweep') }}>扫阶</button>
    <button className={[(yardTab === 'linen' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setYardTab('linen') }}>晾巾</button>
    <button className={[(yardTab === 'well' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setYardTab('well') }}>汲水</button>
    <button className={[(yardTab === 'slip' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setYardTab('slip') }}>贴笺</button>
  </div>
  {(yardTab === 'sweep') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 46 L62 14" stroke="#6b4423" strokeWidth="4" strokeLinecap="round"></path>
        <path d="M14 50 H34 M12 54 H36 M16 58 H32" stroke="#c9a15a" strokeWidth="2" strokeLinecap="round"></path>
        <path d="M58 18 L70 10" stroke="#8a6244" strokeWidth="3" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>扫一下</h3>
        <p className="lede">一天一次，人要站在星落镇西南屋的石阶上。扫帚和灰都不进背包。</p>
        <p className="lede">
阶上现在 {profile?.yard?.sweep?.count || 0}/{profile?.yard?.sweep?.cap || 6} 处。{sweepToday ? '今天已经扫过了。' : '今天还可以扫一下。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkYard('sweep')) }}>走到石阶</button>
      <button className="btn lantern" type="button" disabled={Boolean(sweepToday || !onTownLane)} onClick={() => { void (act('/api/sweep')) }}>扫阶</button>
    </div>
    {(!sweepRows.length) ? (<p className="empty">石阶上这会儿还是干的。</p>) : null}
    {((sweepRows) ?? []).map((stroke: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{stroke.name || '旅人'}
        <small> · 扫过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (yardTab === 'linen') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M10 16 H78" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M28 16 V22 H48 V52 H28 Z" fill="#f4ead4" stroke="#6b4423" strokeWidth="2"></path>
        <path d="M54 16 V22 H70 V44 H54 Z" fill="#d7e2c4" stroke="#6b4423" strokeWidth="2"></path>
      </svg>
      <div>
        <h3>晾一条</h3>
        <p className="lede">只在星落镇东北屋的绳子下。三条都是现成的，不能自己写。不进衣橱，也不改衣色。</p>
        <p className="lede">
绳上现在 {profile?.yard?.linen?.count || 0}/{profile?.yard?.linen?.cap || 6} 条。{linenToday ? '今天已经晾过了。' : '今天还可以晾一条。'}
        </p>
      </div>
    </div>
    {((yardCloths) ?? []).map((cloth: any) => (
      <Fragment key={cloth.id}>
<div className={['item', (clothPick === cloth.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: cloth.color || '#f4ead4' }}></i>
{cloth.name}
        <small> · {cloth.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setClothPick(cloth.id) }}>选这条</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkYard('linen')) }}>走到晾绳</button>
      <button className="btn lantern" type="button" disabled={Boolean(linenToday || !onTownLane)} onClick={hangLinen}>晾上</button>
    </div>
    {(!linenRows.length) ? (<p className="empty">绳子上这会儿是空的。</p>) : null}
    {((linenRows) ?? []).map((cloth: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{cloth.name || '旅人'}
        <small> · {cloth.clothName || '巾'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (yardTab === 'well') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <ellipse cx="44" cy="40" rx="26" ry="10" fill="none" stroke="#6b4423" strokeWidth="4"></ellipse>
        <path d="M18 40 V48 H70 V40" fill="none" stroke="#6b4423" strokeWidth="3"></path>
        <ellipse cx="44" cy="40" rx="14" ry="5" fill="#c5d5d8" stroke="#3d7f8a" strokeWidth="2"></ellipse>
        <path d="M44 18 V36" stroke="#6b4423" strokeWidth="2"></path>
        <path d="M36 22 H52" stroke="#6b4423" strokeWidth="2" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>打一桶</h3>
        <p className="lede">只在星落镇西街的井台。井水不进背包，也不改抛竿。打完歇 20 秒，人还能走。</p>
        <p className="lede">
{wellReadyNow ? '桶放稳了。' : '桶还没放稳，再等 ' + Math.ceil(wellLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkYard('well')) }}>走到井台</button>
      <button className="btn lantern" type="button" disabled={Boolean(!wellReadyNow || !onTownLane)} onClick={() => { void (act('/api/well')) }}>汲水</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M24 8 H64 V56 H24 Z" fill="#f6edd6" stroke="#6b4423" strokeWidth="2"></path>
        <path d="M32 22 H56 M32 32 H56 M32 42 H48" stroke="#6b4423" strokeWidth="2" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>贴一句</h3>
        <p className="lede">只在星落镇东南屋的墙边。三句都是现成的，不能自己写。不寄信，也不留露芽。</p>
        <p className="lede">
墙上现在 {profile?.yard?.slip?.count || 0}/{profile?.yard?.slip?.cap || 8} 张。{slipToday ? '今天已经贴过了。' : '今天还可以贴一句。'}{slipReadyNow ? '可以读。' : '纸还没看完，再等 ' + Math.ceil(slipReadLeft / 1000) + ' 秒。'}
        </p>
      </div>
    </div>
    {((yardLines) ?? []).map((line: any) => (
      <Fragment key={line.id}>
<div className={['item', (slipPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>{line.text}</span>
      <button className="btn light" type="button" onClick={(ev) => { setSlipPick(line.id) }}>选这句</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkYard('slip')) }}>走到墙边</button>
      <button className="btn lantern" type="button" disabled={Boolean(slipToday || !onTownLane)} onClick={postSlip}>贴上</button>
      <button className="btn light" type="button" disabled={Boolean(!slipReadyNow || !onTownLane)} onClick={readSlip}>读</button>
    </div>
    <p className="lede">读的时候，好友今天贴过就看见那一张，否则看见墙上按时候排好的。读完不算自己贴过。</p>
    {(!slipRows.length) ? (<p className="empty">墙上这会儿还是空的。</p>) : null}
    {((slipRows) ?? []).map((paper: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{paper.name || '旅人'}
        <small> · {paper.text}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>)}
    </>
  )
}
