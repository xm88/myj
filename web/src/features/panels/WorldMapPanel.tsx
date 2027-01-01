/* eslint-disable @typescript-eslint/no-explicit-any */
/** 世界地图：固定岛屿布局，显示等级解锁，并按当前位置决定航标传送是否可用。 */

import { Fragment, useEffect, useState } from 'react'
import { mapThumb } from '../../game/art'
import { gameClient } from '../../core/GameClient'
import { usePanel } from './usePanel'
import { act, closePanel, openPanel } from './panelApi'

const nodes = [
  { id: 'wild_windhigh', x: 50, y: 10 },
  { id: 'wild_thunder', x: 50, y: 28 },
  { id: 'wild_greenleaf', x: 16, y: 50 },
  { id: 'town_starfall', x: 50, y: 50 },
  { id: 'wild_redrock', x: 84, y: 50 },
  { id: 'wild_moonlake', x: 50, y: 72 },
  { id: 'dungeon_ruins', x: 50, y: 90 },
]
const links = [
  ['wild_windhigh', 'wild_thunder'],
  ['wild_thunder', 'town_starfall'],
  ['wild_greenleaf', 'town_starfall'],
  ['town_starfall', 'wild_redrock'],
  ['town_starfall', 'wild_moonlake'],
  ['wild_moonlake', 'dungeon_ruins'],
]

export function WorldMapPanel() {
  const { profile, config, snap } = usePanel({ config: true, snap: true })
  const [flagName, setFlagName] = useState('')
  const [slipName, setSlipName] = useState('')
  const [slipMap, setSlipMap] = useState('')
  const byId = Object.fromEntries((config?.maps ?? []).map((map: any) => [map.id, map]))
  const hereId = snap?.mapId || profile?.mapId || 'town_starfall'
  const here = byId[hereId]
  const level = profile?.level ?? 1
  function place(id: string) {
    return nodes.find((node: any) => node.id === id)!
  }
  function unlocked(id: string) {
    return level >= (byId[id]?.unlockLevel ?? 99)
  }
  function canGo(id: string) {
    if (id === hereId || !unlocked(id)) return false
    if (here?.kind === 'town') return true
    if (here?.kind === 'dungeon' && id === 'town_starfall') return true
    return false
  }
  const pipStyle = (() => {
    const node = place(hereId)
    const width = here?.width || 1
    const height = here?.height || 1
    const self = snap?.self
    const ox = self ? ((Number(self.x) / width) - 0.5) * 36 : 0
    const oy = self ? ((Number(self.y) / height) - 0.5) * 28 : 0
    return { left: `calc(${node.x}% + ${ox}px)`, top: `calc(${node.y}% + ${oy}px)` }
  })()
  function openIsle(id: string) {
    if (id === 'dungeon_ruins') {
      openPanel('dungeon')
      return
    }
    void go(id)
  }
  async function go(id: string) {
    if (!canGo(id)) return
    await act('/api/travel', { mapId: id })
    closePanel()
  }
  const marks = (profile?.marks ?? []) as any[]
  const inWorld = Boolean(snap?.self)
  const slips = (profile?.folio?.pins ?? []) as any[]
  const places = (profile?.folio?.places ?? []) as any[]
  const openPlaces = places.filter((row: any) => !slips.some((pin: any) => pin.mapId === row.id))
  const recallMap = slips.find((pin: any) => pin.id === profile?.folio?.recall)?.mapId || ''
  const slipCap = Number(profile?.folio?.cap || 4)
  function booked(id: string) {
    return slips.some((pin: any) => pin.mapId === id)
  }
  useEffect(() => {
    if (!openPlaces.some((row: any) => row.id === slipMap)) setSlipMap(openPlaces[0]?.id || '')
  }, [openPlaces.map((row: any) => row.id).join(','), slipMap])
  async function pinSlip() {
    const mapId = slipMap || openPlaces[0]?.id
    const name = slipName.trim()
    if (!mapId || !name) return
    await act('/api/bookmark', { mapId, name })
    setSlipName('')
  }
  async function recallSlip(id: string) {
    await act('/api/bookmark/open', { id })
  }
  function walkMark(mark: any) {
    if (mark.mapId !== hereId) return
    gameClient.go(Number(mark.x), Number(mark.y))
    closePanel()
  }
  async function dropFlag() {
    const name = flagName.trim()
    if (!name || !inWorld) return
    await act('/api/mark', { name })
    setFlagName('')
  }
  return (
    <>
  {/* 世界地图：固定岛屿布局，显示等级解锁，并按当前位置决定航标传送是否可用。 */}
  <p className="lede">
    {(here?.kind === 'town') ? (<>
在星落镇可以使用航标。点亮的岛可以直接过去。古代遗迹先看门槛。
    </>) : (here?.kind === 'dungeon') ? (<>
先离开遗迹，回到星落镇。
    </>) : (<>
你在野外。镜头会连着相邻的地块一起走，走到门外就进入下一片。航标传送仍要回星落镇。
    </>)}
  </p>
  <div className="world">
    <img className="world-bg" src="/art/fi-world-bg.jpg" alt="" />
    <svg className="world-links" viewBox="0 0 100 100" preserveAspectRatio="none">
      {((links) ?? []).map(([a, b]) => (
        <Fragment key={a + b}>
<line x1={place(a).x} y1={place(a).y} x2={place(b).x} y2={place(b).y}></line>
        </Fragment>
      ))}
    </svg>
    {((nodes) ?? []).map((node: any) => (
      <Fragment key={node.id}>
<button className={['isle', (node.id === hereId ? 'here' : ''), (!unlocked(node.id) ? 'locked' : ''), (canGo(node.id) ? 'ready' : ''), (recallMap === node.id ? 'recalled' : ''), (booked(node.id) ? 'booked' : '')].filter(Boolean).join(' ')} style={{ left: node.x + '%', top: node.y + '%' }} disabled={Boolean(node.id !== 'dungeon_ruins' && !canGo(node.id))} onClick={() => { void (openIsle(node.id)) }}>
      <img src={mapThumb(node.id)} alt="" />
      <b>{byId[node.id]?.name ?? node.id}</b>
      {(booked(node.id)) ? (<small className="slip">已夹</small>) : null}
      {(node.id === hereId) ? (<small>你在这里</small>) : (node.id === 'dungeon_ruins') ? (<small>{unlocked(node.id) ? '看门槛' : (byId[node.id]?.unlockLevel + ' 级门槛')}</small>) : (!unlocked(node.id)) ? (<small>{byId[node.id]?.unlockLevel} 级解锁</small>) : (<small>Lv.{byId[node.id]?.levelMin}–{byId[node.id]?.levelMax}</small>)}
    </button>
      </Fragment>
    ))}
    {(here) ? (<i className="you-pip" style={pipStyle}></i>) : null}
  </div>
  {(snap?.self?.worldX != null) ? (<p className="hint">连续坐标 {Math.round(snap.self.worldX)} , {Math.round(snap.self.worldY)}。小地图跟着这块坐标，不再只画当前这一片。</p>) : null}
  <h3>航标旗</h3>
  <p className="lede">最多三面，插在脚下。同一张图里就走过去。人在别的岛，仍用原来的航标送到门口，到了再看小地图上的旗。不新开传送。</p>
  {(!marks.length) ? (<p className="empty">还没有旗。在世界里写下名字，插在脚下。</p>) : null}
  {((marks) ?? []).map((mark: any) => (
    <Fragment key={mark.id}>
<div className="item">
    <span>
{mark.name}
      <small> · {byId[mark.mapId]?.name ?? '路上'} · {Math.round(mark.x)}, {Math.round(mark.y)}</small>
    </span>
    <span className="row">
      {(mark.mapId === hereId) ? (<button className="btn" onClick={() => { void (walkMark(mark)) }}>走向这面旗</button>) : (canGo(mark.mapId)) ? (<button className="btn" onClick={() => { void (go(mark.mapId)) }}>航标送到门口</button>) : (!unlocked(mark.mapId)) ? (<small>{byId[mark.mapId]?.unlockLevel} 级再去</small>) : (<small>先回星落镇再用航标</small>)}
      <button className="btn light" onClick={() => { void (act('/api/mark/forget', { id: mark.id })) }}>拔掉</button>
    </span>
  </div>
    </Fragment>
  ))}
  <div className="row" style={{ marginTop: 8 }}>
    <input maxLength={6} placeholder="旗子的名字" disabled={Boolean(!inWorld || marks.length >= 3)} onKeyDown={(ev) => { if (ev.key === 'Enter') { void dropFlag() } }} value={flagName} onChange={(ev) => setFlagName(ev.target.value)} />
    <button className="btn lantern" disabled={Boolean(!inWorld || !flagName.trim() || marks.length >= 3)} onClick={() => { void dropFlag() }}>插在脚下</button>
  </div>
  <h3>地图书签</h3>
  <p className="lede">记下已经去过的地方，最多 {slipCap} 面。点「在图上找」只把这处圈出来。要过去仍用航标、门或回城。书签不传送，野外也不能靠它回星落镇。</p>
  {(!slips.length) ? (<p className="empty">还没有书签。先去过一处，再给它起个 1 到 6 个字的名字。</p>) : null}
  {((slips) ?? []).map((pin: any) => (
    <Fragment key={pin.id}>
<div className={['item', (recallMap === pin.mapId ? 'on' : '')].filter(Boolean).join(' ')}>
    <span>
{pin.name}
      <small> · {byId[pin.mapId]?.name ?? '路上'}</small>
    </span>
    <span className="row">
      <button className="btn" type="button" onClick={() => { void (recallSlip(pin.id)) }}>在图上找</button>
      {(canGo(pin.mapId)) ? (<button className="btn light" type="button" onClick={() => { void (go(pin.mapId)) }}>仍用航标</button>) : (pin.mapId !== hereId) ? (<small>不传送</small>) : null}
      <button className="btn light" type="button" onClick={() => { void (act('/api/bookmark/forget', { id: pin.id })) }}>揭下</button>
    </span>
  </div>
    </Fragment>
  ))}
  <div className="row" style={{ marginTop: 8 }}>
    <select disabled={Boolean(!openPlaces.length || slips.length >= slipCap)} value={slipMap} onChange={(ev) => setSlipMap(ev.target.value)}>
      {((openPlaces) ?? []).map((place: any) => (
        <Fragment key={place.id}>
<option value={place.id}>{place.name}</option>
        </Fragment>
      ))}
    </select>
    <input maxLength={6} placeholder="书签的名字" disabled={Boolean(slips.length >= slipCap)} onKeyDown={(ev) => { if (ev.key === 'Enter') { void pinSlip() } }} value={slipName} onChange={(ev) => setSlipName(ev.target.value)} />
    <button className="btn lantern" type="button" disabled={Boolean(!slipName.trim() || !openPlaces.length || slips.length >= slipCap)} onClick={() => { void pinSlip() }}>记下</button>
  </div>
    </>
  )
}
