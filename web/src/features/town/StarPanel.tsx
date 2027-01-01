/** star：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function StarPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [starTab, setStarTab] = useState('gaze')
  const [chartPick, setChartPick] = useState('sparse')
  const [starPick, setStarPick] = useState('still')
  const [starWithPick, setStarWithPick] = useState('share')
  const [starName, setStarName] = useState('')
  const [starMode, setStarMode] = useState('alone')
  const starChartRows = (profile?.star?.chart?.charts ?? []) as { id: string; name: string; color?: string; text: string }[]
  const starAloneLines = (profile?.star?.ask?.alone ?? []) as { id: string; text: string }[]
  const starWithLines = (profile?.star?.ask?.with ?? []) as { id: string; text: string }[]
  const gazeToday = Boolean(profile?.star?.gaze?.today)
  const chartToday = Boolean(profile?.star?.chart?.today)
  const wipeLeft = Math.max(0, Number(profile?.star?.wipe?.until || 0) - clock)
  const wipeReadyNow = wipeLeft <= 0
  const starLeft = Math.max(0, Number(profile?.star?.ask?.until || 0) - clock)
  const starReadyNow = starLeft <= 0
  const gazeRows = (profile?.star?.gaze?.rows ?? []) as { name?: string }[]
  const shownCharts = (profile?.star?.chart?.rows ?? []) as { name?: string; chartName?: string }[]
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkStar(kind: 'gaze' | 'chart' | 'wipe' | 'ask') {
  const spot = profile?.star?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function setStarChart() {
  if (chartToday) return
  void act('/api/chart', { id: chartPick })
}
function askStar() {
  if (!starReadyNow) return
  if (starMode === 'with') {
    if (!starName.trim()) return
    void act('/api/star', { id: starWithPick, name: starName.trim() })
    return
  }
  void act('/api/star', { id: starPick })
}

  return (
    <>
  <div className="seg thin">
    <button className={[(starTab === 'gaze' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setStarTab('gaze') }}>望星</button>
    <button className={[(starTab === 'chart' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setStarTab('chart') }}>换图</button>
    <button className={[(starTab === 'wipe' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setStarTab('wipe') }}>拂台</button>
    <button className={[(starTab === 'ask' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setStarTab('ask') }}>问星</button>
  </div>
  {(starTab === 'gaze') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 48 H70" stroke="#6b4423" strokeWidth="2" strokeLinecap="round"></path>
        <path d="M28 48 V28 H60 V48" fill="#efe2c4" stroke="#6b4423" strokeWidth="1.6"></path>
        <circle cx="36" cy="18" r="1.6" fill="#e2b15a"></circle>
        <circle cx="50" cy="14" r="1.4" fill="#d7e4f2"></circle>
        <circle cx="58" cy="22" r="1.2" fill="#e2b15a"></circle>
      </svg>
      <div>
        <h3>望一会儿</h3>
        <p className="lede">一天一次，人要站在星落镇东北屋东侧的望台上。星不进背包，也不涨采集熟练。记星仍是师门技能。</p>
        <p className="lede">
台上现在 {profile?.star?.gaze?.count || 0}/{profile?.star?.gaze?.cap || 6} 处。{gazeToday ? '今天已经望过了。' : '今天还可以望一会儿。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkStar('gaze')) }}>走到望台</button>
      <button className="btn lantern" type="button" disabled={Boolean(gazeToday || !onTownLane)} onClick={() => { void (act('/api/gaze')) }}>望星</button>
    </div>
    {(!gazeRows.length) ? (<p className="empty">望台上这会儿还是空的。</p>) : null}
    {((gazeRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 望过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (starTab === 'chart') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 18 H40 V46 H16 Z" fill="#d7e4f2" stroke="#6b4423" strokeWidth="1.4"></path>
        <path d="M44 16 H68 V44 H44 Z" fill="#efe2c4" stroke="#6b4423" strokeWidth="1.4"></path>
        <path d="M28 22 H56 V50 H28 Z" fill="#e7d7c4" stroke="#6b4423" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>换一张</h3>
        <p className="lede">只在星落镇东北屋东侧的图架。三张都是现成的，不能自己写。不进背包，也不进衣橱。</p>
        <p className="lede">
架上现在 {profile?.star?.chart?.count || 0}/{profile?.star?.chart?.cap || 6} 张。{chartToday ? '今天已经换过了。' : '今天还可以换一张。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((starChartRows) ?? []).map((chart: any) => (
      <Fragment key={chart.id}>
<div className={['item', (chartPick === chart.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: chart.color || '#d7e4f2' }}></i>
{chart.name}
        <small> · {chart.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setChartPick(chart.id) }}>选这张</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkStar('chart')) }}>走到图架</button>
      <button className="btn lantern" type="button" disabled={Boolean(chartToday || !onTownLane)} onClick={setStarChart}>换上</button>
    </div>
    {(!shownCharts.length) ? (<p className="empty">图架上这会儿还是空的。</p>) : null}
    {((shownCharts) ?? []).map((chart: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{chart.name || '旅人'}
        <small> · {chart.chartName || '图'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (starTab === 'wipe') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M20 44 H68" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M28 44 V30 H60 V44" fill="#efe2c4" stroke="#6b4423" strokeWidth="1.6"></path>
        <path d="M34 24 H54" stroke="#c4513a" strokeWidth="1.4"></path>
      </svg>
      <div>
        <h3>拂一下</h3>
        <p className="lede">只在星落镇东北屋东侧的石台。不扫阶，不拂案。拂完歇 20 秒，人还能走。</p>
        <p className="lede">
{wipeReadyNow ? '台歇好了。' : '台还没拂完，再等 ' + Math.ceil(wipeLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkStar('wipe')) }}>走到石台</button>
      <button className="btn lantern" type="button" disabled={Boolean(!wipeReadyNow || !onTownLane)} onClick={() => { void (act('/api/wipe')) }}>拂台</button>
    </div>
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" strokeWidth="1.4"></circle>
        <circle cx="44" cy="18" r="2" fill="#e2b15a"></circle>
        <path d="M36 40 H28 M52 40 H60" stroke="#c4513a" strokeWidth="1.2"></path>
      </svg>
      <div>
        <h3>问一声</h3>
        <p className="lede">只在星落镇东北屋东侧的问位。可以自己问这星，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
        <p className="lede">
不加金币，不进茶席，也不进师席。{starReadyNow ? '可以问。' : '星还没问完，再等 ' + Math.ceil(starLeft / 1000) + ' 秒。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(starMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setStarMode('alone') }}>自己问</button>
      <button className={[(starMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setStarMode('with') }}>请好友</button>
    </div>
    {(starMode === 'alone') ? (<>
      {((starAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (starPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setStarPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={starName} onChange={(ev) => setStarName(ev.target.value)} />
      </div>
      {((starWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (starWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setStarWithPick(line.id) }}>选这句</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkStar('ask')) }}>走到问位</button>
      <button className="btn lantern" type="button" disabled={Boolean(!starReadyNow || !onTownLane || (starMode === 'with' && !starName.trim()))} onClick={askStar}>问星</button>
    </div>
  </>)}
    </>
  )
}
