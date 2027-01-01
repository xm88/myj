/** bed：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function BedPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [bedTab, setBedTab] = useState('soil')
  const [twigPick, setTwigPick] = useState('rush')
  const [plotPick, setPlotPick] = useState('still')
  const [plotWithPick, setPlotWithPick] = useState('share')
  const [plotName, setPlotName] = useState('')
  const [plotMode, setPlotMode] = useState('alone')
  const bedTwigs = (profile?.bed?.twig?.twigs ?? []) as { id: string; name: string; color?: string; text: string }[]
  const plotAloneLines = (profile?.bed?.plot?.alone ?? []) as { id: string; text: string }[]
  const plotWithLines = (profile?.bed?.plot?.with ?? []) as { id: string; text: string }[]
  const soilToday = Boolean(profile?.bed?.soil?.today)
  const twigToday = Boolean(profile?.bed?.twig?.today)
  const leafLeft = Math.max(0, Number(profile?.bed?.leaf?.until || 0) - clock)
  const leafReadyNow = leafLeft <= 0
  const plotLeft = Math.max(0, Number(profile?.bed?.plot?.until || 0) - clock)
  const plotReadyNow = plotLeft <= 0
  const soilRows = (profile?.bed?.soil?.rows ?? []) as { name?: string }[]
  const twigRows = (profile?.bed?.twig?.rows ?? []) as { name?: string; twigName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkBed(kind: 'soil' | 'twig' | 'leaf' | 'plot') {
  const spot = profile?.bed?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function plantTwig() {
  if (twigToday) return
  void act('/api/twig', { id: twigPick })
}
function askPlot() {
  if (!plotReadyNow) return
  if (plotMode === 'with') {
    if (!plotName.trim()) return
    void act('/api/bed', { id: plotWithPick, name: plotName.trim() })
    return
  }
  void act('/api/bed', { id: plotPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(bedTab === 'soil' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setBedTab('soil') }}>培土</button>
    <button className={[(bedTab === 'twig' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setBedTab('twig') }}>插枝</button>
    <button className={[(bedTab === 'leaf' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setBedTab('leaf') }}>拂叶</button>
    <button className={[(bedTab === 'plot' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setBedTab('plot') }}>问圃</button>
  </div>
  {(bedTab === 'soil') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M14 46 C28 40 40 48 52 42 C64 36 74 44 80 40" fill="none" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M22 46 H46 V56 H22 Z" fill="#8a6244" stroke="#3a2412" strokeWidth="1.5"></path>
        <path d="M50 42 H70 V54 H50 Z" fill="#a67a52" stroke="#3a2412" strokeWidth="1.5"></path>
      </svg>
      <div>
        <h3>培一下</h3>
        <p className="lede">一天一次，人要站在星落镇西边的土畦上。土不进背包，也不是井水。</p>
        <p className="lede">
畦上现在 {profile?.bed?.soil?.count || 0}/{profile?.bed?.soil?.cap || 6} 处。{soilToday ? '今天已经培过了。' : '今天还可以培一下。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkBed('soil')) }}>走到土畦</button>
      <button className="btn lantern" type="button" disabled={Boolean(soilToday || !onTownLane)} onClick={() => { void (act('/api/soil')) }}>培土</button>
    </div>
    {(!soilRows.length) ? (<p className="empty">土畦上这会儿还是平的。</p>) : null}
    {((soilRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 培过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (bedTab === 'twig') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 56 H70" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M32 56 C34 36 28 24 36 14" fill="none" stroke="#7f9a62" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M52 56 C50 40 58 28 54 16" fill="none" stroke="#c9a15a" strokeWidth="3" strokeLinecap="round"></path>
        <circle cx="36" cy="14" r="3" fill="#d7e2c4" stroke="#3a2412" strokeWidth="1"></circle>
      </svg>
      <div>
        <h3>插一枝</h3>
        <p className="lede">只在星落镇西边的枝畦。三枝都是现成的，不能自己写。不进背包，也不是露芽。</p>
        <p className="lede">
畦上现在 {profile?.bed?.twig?.count || 0}/{profile?.bed?.twig?.cap || 6} 枝。{twigToday ? '今天已经插过了。' : '今天还可以插一枝。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((bedTwigs) ?? []).map((twig: any) => (
      <Fragment key={twig.id}>
<div className={['item', (twigPick === twig.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: twig.color || '#d7e2c4' }}></i>
{twig.name}
        <small> · {twig.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setTwigPick(twig.id) }}>选这枝</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkBed('twig')) }}>走到枝畦</button>
      <button className="btn lantern" type="button" disabled={Boolean(twigToday || !onTownLane)} onClick={plantTwig}>插上</button>
    </div>
    {(!twigRows.length) ? (<p className="empty">枝畦上这会儿还是空的。</p>) : null}
    {((twigRows) ?? []).map((twig: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{twig.name || '旅人'}
        <small> · {twig.twigName || '枝'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (bedTab === 'leaf') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M44 52 V22" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M44 28 C28 20 24 36 44 40 C64 36 60 20 44 28 Z" fill="#7f9a62" stroke="#3a2412" strokeWidth="1.5"></path>
        <path d="M44 18 C36 8 28 14 32 22" fill="none" stroke="#7f9a62" strokeWidth="2" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇西边的叶畦。不进背包，不喂雀，也不改细雨。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{leafReadyNow ? '叶歇好了。' : '叶还没歇，再等 ' + Math.ceil(leafLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkBed('leaf')) }}>走到叶畦</button>
      <button className="btn lantern" type="button" disabled={Boolean(!leafReadyNow || !onTownLane)} onClick={() => { void (act('/api/leaf')) }}>拂叶</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 48 C30 40 58 40 72 48" fill="none" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M28 48 V30 H60 V48" fill="#d7e2c4" stroke="#6b4423" strokeWidth="1.5"></path>
        <path d="M40 30 V18 H48 V30" fill="#7f9a62" stroke="#3a2412" strokeWidth="1.2"></path>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇西边的圃边。可以自己问这畦，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进龛前。{plotReadyNow ? '可以问。' : '圃还没问完，再等 ' + Math.ceil(plotLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(plotMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setPlotMode('alone') }}>自己问</button>
      <button className={[(plotMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setPlotMode('with') }}>请好友</button>
    </div>
    {(plotMode === 'alone') ? (<>
      {((plotAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (plotPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setPlotPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={plotName} onChange={(ev) => setPlotName(ev.target.value)} />
      </div>
      {((plotWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (plotWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setPlotWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkBed('plot')) }}>走到圃边</button>
      <button className="btn lantern" type="button" disabled={Boolean(!plotReadyNow || !onTownLane || (plotMode === 'with' && !plotName.trim()))} onClick={askPlot}>问圃</button>
    </div>
  </>)}
    </>
  )
}
