/** lane：条件和服务器指令按原 Vue 面板保留，不和其他镇上活动合并。 */

import { Fragment, useState } from 'react'
import { handoffStore } from '../panels/panelHandoff'
import { useTown } from './useTown'

export function LanePanel() {
  const { profile, snap, clock, act, go } = useTown()
  const handoff = handoffStore.getState()
  const [laneTab, setLaneTab] = useState(handoff.laneTab)
  const [qinPick, setQinPick] = useState('fall')
  const [boardPick, setBoardPick] = useState('first')
  const [boardWithPick, setBoardWithPick] = useState('quiet')
  const [boardName, setBoardName] = useState(handoff.boardName)
  const [boardMode, setBoardMode] = useState(handoff.boardMode)
  const qinTunes = (profile?.lane?.qin?.tunes ?? []) as { id: string; name: string; text: string }[]
  const qinLeft = Math.max(0, Number(profile?.lane?.qin?.until || 0) - clock)
  const qinReadyNow = qinLeft <= 0
  const boardAloneLines = (profile?.lane?.board?.alone ?? []) as { id: string; text: string; reply?: string }[]
  const boardWithLines = (profile?.lane?.board?.with ?? []) as { id: string; text: string }[]
  const boardLeft = Math.max(0, Number(profile?.lane?.board?.until || 0) - clock)
  const boardReadyNow = boardLeft <= 0
  const boardStoneId = (boardMode === 'with' ? boardWithPick : boardPick)
  const birdToday = Boolean(profile?.lane?.bird?.today)
  const birdRows = (profile?.lane?.bird?.rows ?? []) as { name?: string }[]
  const eaveLeft = Math.max(0, Number(profile?.lane?.eave?.until || 0) - clock)
  const eaveReadyNow = eaveLeft <= 0
  const eaveRaining = Boolean(profile?.lane?.eave?.raining)
  const onTownLane = (snap?.mapId || profile?.mapId) === 'town_starfall'

function stoneCells(id: string) {
  if (id === 'yield' || id === 'slow') return [4]
  if (id === 'watch') return []
  if (id === 'corner') return [0]
  return [0, 8]
}
function playQin() {
  if (!qinReadyNow) return
  void act('/api/qin', { id: qinPick })
}
function hearQin() {
  if (!qinReadyNow) return
  void act('/api/qin', { listen: true })
}
function sitBoard() {
  if (!boardReadyNow) return
  if (boardMode === 'with') {
    if (!boardName.trim()) return
    void act('/api/board', { id: boardWithPick, name: boardName.trim() })
    return
  }
  void act('/api/board', { id: boardPick })
}
function walkSquare() {
  const square = profile?.lane?.bird?.square
  if (!square) return
  go(Number(square.x), Number(square.y))
}
function walkPorch() {
  const porch = profile?.lane?.eave?.porch
  if (!porch) return
  go(Number(porch.x), Number(porch.y))
}

  return (
    <>
  <div className="seg thin">
    <button className={[(laneTab === 'qin' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setLaneTab('qin') }}>抚琴</button>
    <button className={[(laneTab === 'board' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setLaneTab('board') }}>对弈</button>
    <button className={[(laneTab === 'bird' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setLaneTab('bird') }}>喂雀</button>
    <button className={[(laneTab === 'eave' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setLaneTab('eave') }}>檐下</button>
  </div>
  {(laneTab === 'qin') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M8 40 H80" stroke="#6b4423" strokeWidth="7" strokeLinecap="round"></path>
        <path d="M16 36.5 H74 M16 40 H74 M16 43.5 H74" stroke="#e6c56a" strokeWidth="1"></path>
        <circle cx="80" cy="40" r="3.5" fill="#c4513a" stroke="#6b4423" strokeWidth="1"></circle>
      </svg>
      <div>
        <h3>弹一支</h3>
        <p className="lede">只在星落镇。三支都是现成的，不能自己写。不加金币，也不进茶席。</p>
        <p className="lede">
{qinReadyNow ? '弦歇好了。' : '弦还没歇，再等 ' + Math.ceil(qinLeft / 1000) + ' 秒。'}
{onTownLane ? '' : ' 先回星落镇。'}
        </p>
      </div>
    </div>
    {((qinTunes) ?? []).map((tune: any) => (
      <Fragment key={tune.id}>
<div className={['item', (qinPick === tune.id ? 'on' : '')].filter(Boolean).join(' ')}>
      <span>
{tune.name}
        <small> · {tune.text}</small>
      </span>
      <button className="btn light" type="button" onClick={(ev) => { setQinPick(tune.id) }}>选这支</button>
    </div>
      </Fragment>
    ))}
    <div className="row">
      <button className="btn lantern" type="button" disabled={Boolean(!qinReadyNow)} onClick={playQin}>弹</button>
      <button className="btn light" type="button" disabled={Boolean(!qinReadyNow)} onClick={hearQin}>听</button>
    </div>
    <p className="lede">听的时候，好友正在弹就听见那一支，否则听见街上按时候排好的。听完不算自己弹过。</p>
  </>) : (laneTab === 'board') ? (<>
    <div className="cast-board">
      <div className="lane-board" aria-hidden="true">
        {(Array.from({ length: 9 }, (_, i) => i + 1)).map((cell: any) => (
          <Fragment key={cell}>
<i>
          {(stoneCells(boardStoneId).includes(cell - 1)) ? (<b className={[(cell - 1 === 8 ? 'pale' : '')].filter(Boolean).join(' ')}></b>) : null}
        </i>
          </Fragment>
        ))}
      </div>
      <div>
        <h3>和{profile?.lane?.board?.foe || '石棋'}对坐</h3>
        <p className="lede">只在星落镇。可以自己对石棋，也可以请已经在镇上的好友。不赌，不记胜负，不改物品。</p>
        <p className="lede">
{boardReadyNow ? '可以落子。' : '棋还没收，再等 ' + Math.ceil(boardLeft / 1000) + ' 秒。'}
茶席的话不从这里选。
        </p>
      </div>
    </div>
    <div className="seg thin">
      <button className={[(boardMode === 'alone' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setBoardMode('alone') }}>对石棋</button>
      <button className={[(boardMode === 'with' ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setBoardMode('with') }}>请好友</button>
    </div>
    {(boardMode === 'alone') ? (<>
      {((boardAloneLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (boardPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>
{line.text}
          {(line.reply) ? (<small> · {line.reply}</small>) : null}
        </span>
        <button className="btn light" type="button" onClick={(ev) => { setBoardPick(line.id) }}>选这手</button>
      </div>
        </Fragment>
      ))}
    </>) : (<>
      <div className="row">
        <input placeholder="好友名字" value={boardName} onChange={(ev) => setBoardName(ev.target.value)} />
      </div>
      {((boardWithLines) ?? []).map((line: any) => (
        <Fragment key={line.id}>
<div className={['item', (boardWithPick === line.id ? 'on' : '')].filter(Boolean).join(' ')}>
        <span>{line.text}</span>
        <button className="btn light" type="button" onClick={(ev) => { setBoardWithPick(line.id) }}>选这手</button>
      </div>
        </Fragment>
      ))}
    </>)}
    <div className="row">
      <button className="btn lantern" type="button" disabled={Boolean(!boardReadyNow || (boardMode === 'with' && !boardName.trim()))} onClick={sitBoard}>落子</button>
    </div>
  </>) : (laneTab === 'bird') ? (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M18 40 C28 28 40 26 48 34 C56 26 70 30 66 42 C58 48 40 50 28 44 Z" fill="#8a6a48" stroke="#3a2412" strokeWidth="1.4"></path>
        <path d="M48 34 L62 24" stroke="#3a2412" strokeWidth="1.6" strokeLinecap="round"></path>
        <circle cx="30" cy="36" r="1.4" fill="#2a2118"></circle>
        <path d="M24 52 H64" stroke="#c9a15a" strokeWidth="2" strokeLinecap="round"></path>
      </svg>
      <div>
        <h3>撒一把</h3>
        <p className="lede">一天一次，人要站在星落镇广场中间。碎渣不进背包，也不是露芽。</p>
        <p className="lede">
广场上现在 {profile?.lane?.bird?.count || 0}/{profile?.lane?.bird?.cap || 8} 处。{birdToday ? '今天已经撒过了。' : '今天还可以撒一把。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={walkSquare}>走到广场</button>
      <button className="btn lantern" type="button" disabled={Boolean(birdToday || !onTownLane)} onClick={() => { void (act('/api/birds')) }}>喂雀</button>
    </div>
    {(!birdRows.length) ? (<p className="empty">广场上这会儿没有麻雀。</p>) : null}
    {((birdRows) ?? []).map((bird: any, index: number) => (
      <Fragment key={index}>
<div className="item">
      <span>
{bird.name || '麻雀'}
        <small> · 看着碎渣</small>
      </span>
    </div>
      </Fragment>
    ))}
  </>) : (<>
    <div className="cast-board">
      <svg className="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
        <path d="M8 28 L44 8 L80 28" fill="none" stroke="#6b4423" strokeWidth="4" strokeLinejoin="round"></path>
        <path d="M18 28 V54 H70 V28" fill="none" stroke="#6b4423" strokeWidth="2"></path>
        <path d="M40 54 V36 H54 V54" fill="none" stroke="#c9a15a" strokeWidth="2"></path>
      </svg>
      <div>
        <h3>北屋檐下</h3>
        <p className="lede">街上细雨已经铺着的时候，走到北屋南檐，衣角能干一小会儿。雨还在下，步子不变。</p>
        <p className="lede">
{eaveRaining ? '星落镇这会儿有细雨。' : '街上这会儿没下雨。'}
{eaveReadyNow ? '' : ' 衣角还干着，再等 ' + Math.ceil(eaveLeft / 1000) + ' 秒。'}
        </p>
      </div>
    </div>
    <div className="row">
      <button className="btn light" type="button" disabled={Boolean(!onTownLane)} onClick={walkPorch}>走到檐下</button>
      <button className="btn lantern" type="button" disabled={Boolean(!eaveRaining || !eaveReadyNow)} onClick={() => { void (act('/api/eave')) }}>躲一会儿</button>
    </div>
  </>)}
    </>
  )
}
