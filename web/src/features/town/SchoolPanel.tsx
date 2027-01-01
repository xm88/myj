/** school：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { useTown } from './useTown'

export function SchoolPanel() {
  const { profile, snap, clock, act, go } = useTown()
  const [schoolTab, setSchoolTab] = useState('seat')
  const [drillPick, setDrillPick] = useState('breath')
  const [errandPick, setErrandPick] = useState('sweep')
  const schoolDrills = (profile?.school?.drill?.drills ?? []) as { id: string; name: string; color?: string; text: string }[]
  const schoolErrands = (profile?.school?.errand?.errands ?? []) as { id: string; name: string; text: string }[]
  const seatDone = Boolean(profile?.school?.seat?.done)
  const drillToday = Boolean(profile?.school?.drill?.today)
  const errandToday = Boolean(profile?.school?.errand?.today)
  const errandHanded = Boolean(profile?.school?.errand?.handed)
  const errandId = String(profile?.school?.errand?.id || '')
  const seatRows = (profile?.school?.seat?.rows ?? []) as { name?: string }[]
  const drillRows = (profile?.school?.drill?.rows ?? []) as { name?: string; drillName?: string }[]
  const errandLoops = (profile?.school?.errand?.loops ?? {}) as { sweep?: boolean; bird?: boolean; slip?: boolean }
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function walkSchool(kind: 'seat' | 'drill' | 'errand') {
  const spot = profile?.school?.[kind]?.spot
  if (!spot) return
  go(Number(spot.x), Number(spot.y))
}
function practiceDrill() {
  if (drillToday || !seatDone) return
  void act('/api/drill', { id: drillPick })
}
function takeErrand() {
  if (errandToday || !seatDone) return
  void act('/api/errand', { id: errandPick, act: 'take' })
}
function handErrand() {
  if (!errandToday || errandHanded) return
  void act('/api/errand', { id: errandId || errandPick, act: 'hand' })
}
function loopReady(id: string) {
  const loops = errandLoops
  return Boolean(loops[id as 'sweep' | 'bird' | 'slip'])
}

  return (
    <>
  <div className="seg thin">
    <button className={[(schoolTab === 'seat' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setSchoolTab('seat') }}>拜师</button>
    <button className={[(schoolTab === 'drill' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setSchoolTab('drill') }}>师门技能</button>
    <button className={[(schoolTab === 'errand' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setSchoolTab('errand') }}>师门任务</button>
  </div>
  {(schoolTab === 'seat') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M16 46 H72" stroke="#6b4423" strokeWidth="3" strokeLinecap="round"></path>
        <path d="M24 44 H64 V30 H24 Z" fill="#efe2c4" stroke="#6b4423" strokeWidth="2"></path>
        <path d="M36 30 V18 H52 V30" fill="none" stroke="#c4513a" strokeWidth="1.6"></path>
        <circle cx="44" cy="14" r="3" fill="#e2b15a"></circle>
      </svg>
      <div>
        <h3>拜一次</h3>
        <p className="lede">只在星落镇东北屋北边的师席。拜一次就够，不按天重来。不进称谓，也不进引路。</p>
        <p className="lede">
席上现在 {profile?.school?.seat?.count || 0}/{profile?.school?.seat?.cap || 6} 处。{seatDone ? '师席已拜。这不是称谓。' : '还没拜过。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkSchool('seat')) }}>走到师席</button>
      <button className="btn lantern" type="button" disabled={Boolean(seatDone || !onTownLane)} onClick={() => { void (act('/api/seat')) }}>拜师</button>
    </div>
    {(!seatRows.length) ? (<p className="empty">席上这会儿还没有人拜过。</p>) : null}
    {((seatRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · 拜过</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (schoolTab === 'drill') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M44 10 L50 28 H68 L54 38 L60 56 L44 46 L28 56 L34 38 L20 28 H38 Z" fill="#d7e4f2" stroke="#3a4a58" strokeWidth="2"></path>
      </svg>
      <div>
        <h3>记一门</h3>
        <p className="lede">拜过之后，一天在席上记一门。三门都是现成的，不能自己写。只记在册上，不进心法，不改技能栏、系数和伤害。</p>
        <p className="lede">
席上现在 {profile?.school?.drill?.count || 0}/{profile?.school?.drill?.cap || 6} 处。{!seatDone ? '先拜师。' : drillToday ? '今天已经记过了。' : '今天还可以记一门。'}{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((schoolDrills) ?? []).map((drill: any) => (
      <Fragment key={drill.id}>
<div className={['item', (drillPick === drill.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
        <i className="swatch" style={{ background: drill.color || '#c9d4c2' }}></i>
{drill.name}
        <small> · {drill.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setDrillPick(drill.id) }}>选这门</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkSchool('drill')) }}>走到记技的席</button>
      <button className="btn lantern" type="button" disabled={Boolean(!seatDone || drillToday || !onTownLane)} onClick={practiceDrill}>记下</button>
    </div>
    {(!drillRows.length) ? (<p className="empty">记技的席这会儿还是空的。</p>) : null}
    {((drillRows) ?? []).map((row: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{row.name || '旅人'}
        <small> · {row.drillName || '技'}</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M30 12 H58 V50 H30 Z" fill="#f4ead4" stroke="#6b4423" strokeWidth="2"></path>
        <path d="M36 22 H52 M36 30 H52 M36 38 H48" stroke="#8a6244" strokeWidth="1.6" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>领一件</h3>
        <p className="lede">拜过之后，一天领一件镇上已经有的小事。扫阶、喂雀和贴笺仍在原来的地方做，规则不改。做完回到这里交差。不加金币，也不算一日三件事。</p>
        <p className="lede">
{!seatDone ? '先拜师。' : errandHanded ? '今天已经交过了。' : errandToday ? '领的是这一件，做完再交。' : '今天还可以领一件。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((schoolErrands) ?? []).map((errand: any) => (
      <Fragment key={errand.id}>
<div className={['item', ((errandToday ? errandId : errandPick) === errand.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
{errand.name}
        <small> · {errand.text}{loopReady(errand.id) ? ' 今天已经做过。' : ''}</small>
      </span>
      <button className="btn light" type="button" disabled={Boolean(errandToday)} onClick={(ev) => { setErrandPick(errand.id) }}>选这件</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={() => { void (walkSchool('errand')) }}>走到交差的席</button>
      {(!errandToday) ? (<button className="btn lantern" type="button" disabled={Boolean(!seatDone || !onTownLane)} onClick={takeErrand}>领下</button>) : (<button className="btn lantern" type="button" disabled={Boolean(errandHanded || !onTownLane)} onClick={handErrand}>交差</button>)}
    </div>
  </>)}
    </>
  )
}
