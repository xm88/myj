/* eslint-disable @typescript-eslint/no-explicit-any */
/** 当面交易：左右两栏分别是自己和对方放上的东西，锁定后再确认。 */

import { Fragment, useState } from 'react'
import { gameClient } from '../../core/GameClient'
import { uiStore } from '../../stores/uiStore'
import { usePanel } from './usePanel'
import { act } from './panelApi'

export function TradePanel() {
  const { profile, trade, callName } = usePanel({ trade: true, callName: true })
  const [gold, setGold] = useState(0)
  const [picked, setPicked] = useState('')
  const [count, setCount] = useState(1)
  const [lockPop, setLockPop] = useState(false)
  function lockTrade() {
    setLockPop(true)
    window.setTimeout(() => setLockPop(false), 380)
    void act('/api/trade/lock')
  }
  const bag = () => (profile?.bag ?? []).filter((item: any) => !item.bound && item.kind !== 'quest')
  function setName(ev: React.ChangeEvent<HTMLInputElement> | React.FormEvent<HTMLInputElement>) {
    uiStore.setState({ callName: (ev.target as HTMLInputElement).value })
  }
  async function invite() {
    const name = callName || ''
    if (!name) {
      gameClient.toast('先在场景里点一个旅人')
      return
    }
    await act('/api/trade/invite', { name })
  }
  async function offerGold() {
    await act('/api/trade/offer', { gold })
  }
  async function offerItem() {
    if (!picked) return
    await act('/api/trade/offer', { itemId: picked, count })
    setPicked('')
  }
  async function removeItem(itemId: string) {
    await act('/api/trade/offer', { remove: itemId })
  }
  return (
    <>
  {(trade) ? (<div className="street">
    <p className={['trade-state', (trade.ready ? 'ready' : ''), (trade.you?.locked && !trade.ready ? 'wait' : '')].filter(Boolean).join(' ')}>
      {(trade.ready) ? (<>
双方已锁定。再点确认才会成交。
      </>) : (trade.you?.locked) ? (<>
你已锁定，等对方锁上。改栏里的东西会解开锁定。
      </>) : (trade.them?.locked) ? (<>
对方已锁定。你锁上之后才能确认。
      </>) : (<>
放入物品或金币，然后锁定。两边都锁定后才能确认。
      </>)}
    </p>
    <div className="trade-panes">
      <section>
        <h3>我 · {trade.you?.name}</h3>
        <p>金币 {trade.you?.gold || 0}</p>
        {((trade.you?.items ?? []) ?? []).map((item: any) => (
          <Fragment key={item.itemId}>
<article className="item">
          <div>
            <b>{item.name}</b>{' '}
            <small>×{item.count}</small>
          </div>
          <button className="btn light" disabled={Boolean(trade.you?.locked)} onClick={() => { void (removeItem(item.itemId)) }}>拿回</button>
        </article>
          </Fragment>
        ))}
        {(!(trade.you?.items ?? []).length) ? (<p className="empty">这一栏还是空的。</p>) : null}
        <div className="seals">
          <em className={[(trade.you?.locked ? 'on' : '')].filter(Boolean).join(' ')}>{trade.you?.locked ? '已锁定' : '未锁定'}</em>
          <em className={[(trade.you?.confirmed ? 'on' : ''), (trade.you?.locked && !trade.you?.confirmed ? 'wait' : '')].filter(Boolean).join(' ')}>{trade.you?.confirmed ? '已确认' : '未确认'}</em>
        </div>
      </section>
      <section>
        <h3>对方 · {trade.them?.name}</h3>
        <p>金币 {trade.them?.gold || 0}</p>
        {((trade.them?.items ?? []) ?? []).map((item: any) => (
          <Fragment key={item.itemId}>
<article className="item">
          <div>
            <b>{item.name}</b>{' '}
            <small>×{item.count}</small>
          </div>
        </article>
          </Fragment>
        ))}
        {(!(trade.them?.items ?? []).length) ? (<p className="empty">对方还没有放入东西。</p>) : null}
        <div className="seals">
          <em className={[(trade.them?.locked ? 'on' : '')].filter(Boolean).join(' ')}>{trade.them?.locked ? '已锁定' : '未锁定'}</em>
          <em className={[(trade.them?.confirmed ? 'on' : ''), (trade.them?.locked && !trade.them?.confirmed ? 'wait' : '')].filter(Boolean).join(' ')}>{trade.them?.confirmed ? '已确认' : '未确认'}</em>
        </div>
      </section>
    </div>
    <div className="row">
      <select disabled={Boolean(trade.you?.locked)} value={picked} onChange={(ev) => setPicked(ev.target.value)}>
        <option value="">从背包放入</option>
        {((bag()) ?? []).map((item: any) => (
          <Fragment key={item.id}>
<option value={item.id}>
{item.name}
 ×{item.count}
        </option>
          </Fragment>
        ))}
      </select>
      <input type="number" min="1" max="99" disabled={Boolean(trade.you?.locked)} value={count} onChange={(ev) => setCount(Number(ev.target.value))} />
      <button className="btn" disabled={Boolean(!picked || trade.you?.locked)} onClick={() => { void offerItem() }}>放入</button>
    </div>
    <div className="row">
      <input type="number" min="0" disabled={Boolean(trade.you?.locked)} value={gold} onChange={(ev) => setGold(Number(ev.target.value))} />
      <button className="btn" disabled={Boolean(trade.you?.locked)} onClick={() => { void offerGold() }}>放入金币</button>
      <button className={['btn', (trade.you?.locked ? 'lantern' : ''), (lockPop ? 'pop' : '')].filter(Boolean).join(' ')} onClick={() => { lockTrade() }}>{trade.you?.locked ? '已锁定' : '锁定'}</button>
      <button className="btn lantern" disabled={Boolean(!trade.ready)} onClick={() => { void (act('/api/trade/confirm')) }}>确认</button>
      <button className="btn danger" onClick={() => { void (act('/api/trade/cancel')) }}>取消</button>
    </div>
  </div>) : (<div className="street">
    <p className="hint">走到另一个旅人旁边，点他的名字发起当面交易。也可以先点「交谈」记下一个名字。</p>
    <div className="row">
      <input value={callName} placeholder="对方名字" onChange={setName} />
      <button className="btn lantern" onClick={() => { void invite() }}>发起交易</button>
    </div>
  </div>)}
    </>
  )
}
