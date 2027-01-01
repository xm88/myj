/* eslint-disable @typescript-eslint/no-explicit-any */
/** 摆摊：自己开摊上架，或查看附近摊位并购买。价格和归属由服务器校验。 */

import { Fragment, useEffect, useState } from 'react'
import { api } from '../../core/api'
import { uiStore } from '../../stores/uiStore'
import { useUi } from '../../stores/hooks'
import { usePanel } from './usePanel'
import { act } from './panelApi'

export function StallPanel() {
  const { profile, config } = usePanel()
  const stallFocus = useUi((s) => s.stallFocus)
  const [stalls, setStalls] = useState<any[]>([])
  const [detail, setDetail] = useState<any>(null)
  const [title, setTitle] = useState('路边摊')
  const [sign, setSign] = useState('')
  const [price, setPrice] = useState(12)
  const [count, setCount] = useState(1)
  const [picked, setPicked] = useState('')
  const [listedPop, setListedPop] = useState(false)
  const mine = () => profile?.stall
  function shelfGroups(goods: any[] | undefined) {
    const rows = (config?.stallShelves ?? []) as { id: string; name: string }[]
    const list = goods ?? []
    const grouped = rows.map((shelf: any) => ({ ...shelf, goods: list.filter((good: any) => good.shelf === shelf.id) })).filter((shelf: any) => shelf.goods.length)
    const known = new Set(rows.map((shelf: any) => shelf.id))
    const rest = list.filter((good: any) => !known.has(good.shelf))
    if (rest.length) grouped.push({ id: 'rest', name: '杂货架', goods: rest })
    return grouped
  }
  function due(price: number, count = 1) {
    const rate = Number(config?.constants?.marketTax ?? 0.05)
    const n = Math.max(1, Number(count) || 1)
    const pay = n <= 1 ? Math.floor(Number(price) || 0) : Math.floor((Number(price) || 0) / n)
    const tax = Math.floor(pay * rate)
    return { pay, tax, net: pay - tax }
  }
  const bag = () => (profile?.bag ?? []).filter((item: any) => !item.bound && item.kind !== 'quest')
  async function loadList() {
    const data = await api<{ stalls: any[] }>('/api/stalls')
    setStalls(data.stalls ?? [])
  }
  async function openDetail(id: string) {
    if (uiStore.getState().stallFocus !== id) uiStore.setState({ stallFocus: id })
    setDetail(await api('/api/stall?id=' + encodeURIComponent(id)))
  }
  async function refresh() {
    await loadList()
    const id = stallFocus || mine()?.id
    if (id) {
      try {
        setDetail(await api('/api/stall?id=' + encodeURIComponent(id)))
      } catch {
        setDetail(mine())
      }
    }
  }
  useEffect(() => {
    setSign(String(mine()?.sign || ''))
    void refresh()
  }, [])
  useEffect(() => {
    if (stallFocus) void openDetail(stallFocus)
  }, [stallFocus])
  async function openStall() {
    await act('/api/stall/open', { title, sign })
    await refresh()
  }
  async function saveSign() {
    await act('/api/stall/sign', { sign })
    await refresh()
  }
  async function listGoods() {
    if (!picked) return
    setListedPop(true)
    window.setTimeout(() => setListedPop(false), 380)
    await act('/api/stall/list', { itemId: picked, count, price })
    setPicked('')
    await refresh()
  }
  async function unlist(id: string) {
    await act('/api/stall/unlist', { id })
    await refresh()
  }
  async function closeStall() {
    await act('/api/stall/close')
    setDetail(null)
    uiStore.setState({ stallFocus: '' })
    await refresh()
  }
  async function buy(id: string) {
    await act('/api/stall/buy', { id, count: 1 })
    await refresh()
  }
  return (
    <>
  <div className="street">
    {(mine()) ? (<section>
      <h3>
{mine().title}
 · 我的摊
      </h3>
      {(mine().sign) ? (<p className="stall-board">{mine().sign}</p>) : null}
      <p className="hint">人会站在原地。收摊后才能走路。标价是这一摞的总价。招牌和架子不改旅税。</p>
      <div className="row">
        <input maxLength={16} placeholder="招牌，最多 16 个字" value={sign} onChange={(ev) => setSign(ev.target.value)} />
        <button className="btn light" onClick={() => { void saveSign() }}>改招牌</button>
      </div>
      {((shelfGroups(mine().goods)) ?? []).map((shelf: any) => (
        <Fragment key={shelf.id}>
<section className="shelf">
        <h3 className="shelf-name">{shelf.name}</h3>
        {((shelf.goods) ?? []).map((good: any) => (
          <Fragment key={good.id}>
<article className="item">
          <div>
            <b>
{good.name}
              <small>×{good.count}</small>
            </b>
            <div className="quote">
              <span>
总价 
                <b>{good.price}</b>
              </span>
              <span>
一件 
                <b>{due(good.price, good.count).pay}</b>
              </span>
              <span>
旅税 
                <b>{due(good.price, good.count).tax}</b>
              </span>
              <span>
到手 
                <b className="net">{due(good.price, good.count).net}</b>
              </span>
            </div>
          </div>
          <button className="btn light" onClick={() => { void (unlist(good.id)) }}>下架</button>
        </article>
          </Fragment>
        ))}
      </section>
        </Fragment>
      ))}
      {(!mine().goods?.length) ? (<p className="empty">摊上还是空的。</p>) : null}
      <div className="row">
        <select value={picked} onChange={(ev) => setPicked(ev.target.value)}>
          <option value="">选背包里的东西</option>
          {((bag()) ?? []).map((item: any) => (
            <Fragment key={item.id}>
<option value={item.id}>
{item.name}
 ×{item.count}
          </option>
            </Fragment>
          ))}
        </select>
        <input type="number" min="1" max="99" value={count} onChange={(ev) => setCount(Number(ev.target.value))} />
        <input type="number" min="1" value={price} onChange={(ev) => setPrice(Number(ev.target.value))} />
        <button className={['btn', (listedPop ? 'pop' : '')].filter(Boolean).join(' ')} disabled={Boolean(!picked)} onClick={() => { void listGoods() }}>上架</button>
        <button className="btn danger" onClick={() => { void closeStall() }}>收摊</button>
      </div>
      {(picked) ? (<p className="quote">
        <span>
买家支付这一摞 
          <b>{Math.floor(Number(price) || 0)}</b>
        </span>
        <span>
买一件 
          <b>{due(price, count).pay}</b>
        </span>
        <span>
旅税 
          <b>{due(price, count).tax}</b>
        </span>
        <span>
到手 
          <b className="net">{due(price, count).net}</b>
        </span>
      </p>) : null}
    </section>) : (<section>
      <h3>在这里摆摊</h3>
      <p className="hint">站在想摆的地方再开。副本里不能摆。</p>
      <div className="row">
        <input maxLength={8} placeholder="摊名" value={title} onChange={(ev) => setTitle(ev.target.value)} />
        <input maxLength={16} placeholder="招牌，可以空着" value={sign} onChange={(ev) => setSign(ev.target.value)} />
        <button className="btn lantern" onClick={() => { void openStall() }}>开摊</button>
      </div>
    </section>)}
    <h3>附近的摊</h3>
    {(!stalls.length) ? (<p className="empty">旁边没有摊。走到界边时，对面的摊也会出现在这里。</p>) : null}
    {((stalls) ?? []).map((stall: any) => (
      <Fragment key={stall.id}>
<button className="item as-btn" onClick={() => { void (openDetail(stall.id)) }}>
      <div>
        <b>{stall.title}</b>
        {(stall.sign) ? (<small className="stall-board">{stall.sign}</small>) : null}
        <small>
{stall.owner}
          {(stall.seam) ? (<>
 · 界外
          </>) : null}
          {(stall.mine) ? (<>
 · 我的
          </>) : null}
 · {stall.listed ? stall.listed + ' 件' : '空摊'}
          {(stall.shelves) ? (<>
 · {stall.shelves}
          </>) : (stall.sample) ? (<>
 · {stall.sample}
          </>) : null}
        </small>
      </div>
    </button>
      </Fragment>
    ))}
    {(detail && !detail.mine) ? (<section>
      <h3>
{detail.title}
 · {detail.owner}
      </h3>
      {(detail.sign) ? (<p className="stall-board">{detail.sign}</p>) : null}
      {((shelfGroups(detail.goods)) ?? []).map((shelf: any) => (
        <Fragment key={shelf.id}>
<section className="shelf">
        <h3 className="shelf-name">{shelf.name}</h3>
        {((shelf.goods) ?? []).map((good: any) => (
          <Fragment key={good.id}>
<article className="item">
          <div>
            <b>
{good.name}
              <small>×{good.count}</small>
            </b>
            <div className="quote">
              <span>
你支付 
                <b>{due(good.price, good.count).pay}</b>
              </span>
              <span>
旅税 
                <b>{due(good.price, good.count).tax}</b>
              </span>
              <span>
对方到手 
                <b className="net">{due(good.price, good.count).net}</b>
              </span>
            </div>
          </div>
          <button className="btn lantern" onClick={() => { void (buy(good.id)) }}>买下</button>
        </article>
          </Fragment>
        ))}
      </section>
        </Fragment>
      ))}
      {(!detail.goods?.length) ? (<p className="empty">这家暂时没有货。</p>) : null}
    </section>) : null}
  </div>
    </>
  )
}
