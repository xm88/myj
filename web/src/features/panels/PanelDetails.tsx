/* eslint-disable @typescript-eslint/no-explicit-any */
/** 背包、灵兽、派遣、制造、角色心法和跳市上架的底部操作条。 */

import { Fragment } from 'react'
import { useStore } from 'zustand'
import { ActorFigure } from '../../components/ActorFigure'
import { IconMedal } from '../../components/IconMedal'
import { itemIcon } from '../../game/art'
import { lookForPet } from '../../game/look'
import { usePanel } from './usePanel'
import { pickStore } from './panelPick'
import { act, loadSide } from './panelApi'

function qualityClass(quality: string | null | undefined) {
  return quality ? `q-${quality}` : ''
}
function ownedCount(profile: any, templateId: string) {
  return (profile?.bag ?? []).filter((item: any) => item.templateId === templateId).reduce((sum: number, item: any) => sum + Number(item.count || 0), 0)
}
function itemShelf(item: { bin?: string }) {
  return item.bin === 'stock' || item.bin === 'keeps' ? item.bin : 'sundry'
}
function formatDelta(stat: string, name: string, value: number) {
  const rounded = Math.round(value * 10) / 10
  const head = `${rounded > 0 ? '+' : ''}${rounded}`
  if (stat.endsWith('Pct') || stat.startsWith('elem_') || stat === 'critRate' || stat === 'critDmg') {
    return `${name} ${rounded > 0 ? '+' : ''}${Math.round(value * 1000) / 10}%`
  }
  return `${name} ${head}`
}
function canAfford(profile: any, price: number, count = 1) {
  return Number(profile?.gold ?? 0) >= price * count
}

const shelfRows = [
  { id: 'sundry' as const, name: '杂物仓' },
  { id: 'stock' as const, name: '材料仓' },
  { id: 'keeps' as const, name: '珍藏仓' },
]
const elements: Record<string, string> = { physical: '物理', fire: '火', water: '水', thunder: '雷', wind: '风', earth: '土' }

export function PanelDetails() {
  const { profile, config, market, panel } = usePanel({ config: true, market: true, panel: true })
  const pickedId = useStore(pickStore, (s) => s.pickedId)
  const bankShelf = useStore(pickStore, (s) => s.bankShelf)
  const craftTab = useStore(pickStore, (s) => s.craftTab)
  const marketTab = useStore(pickStore, (s) => s.marketTab)
  const price = useStore(pickStore, (s) => s.price)
  const count = useStore(pickStore, (s) => s.count)
  const nodeId = useStore(pickStore, (s) => s.nodeId)
  const durationId = useStore(pickStore, (s) => s.durationId)
  const infoTab = useStore(pickStore, (s) => s.infoTab)
  const skillSlot = useStore(pickStore, (s) => s.skillSlot)
  const fuseOffer = useStore(pickStore, (s) => s.fuseOffer)
  const coverSkill = useStore(pickStore, (s) => s.coverSkill)
  const setPickedId = (pickedId: string | null) => pickStore.setState({ pickedId })
  const setPrice = (price: number) => pickStore.setState({ price })
  const setCount = (count: number) => pickStore.setState({ count })
  const setSkillSlot = (skillSlot: number) => pickStore.setState({ skillSlot })
  const setFuseOffer = (fuseOffer: string) => pickStore.setState({ fuseOffer })
  const setCoverSkill = (coverSkill: string) => pickStore.setState({ coverSkill })
  const shelfLabel = shelfRows.find((row: any) => row.id === bankShelf)?.name ?? '杂物仓'
  const picked = (() => {
    const id = pickedId
    if (!id || !profile) return null
    const worn = Object.values(profile.equipment ?? {}).find((item: any) => item?.id === id)
    return worn || profile.bag?.find((item: any) => item.id === id) || profile.bank?.find((item: any) => item.id === id) || null
  })()
  function statTotals(item: any) {
    const totals: Record<string, number> = {}
    for (const line of item?.lines ?? []) totals[line.stat] = (totals[line.stat] ?? 0) + Number(line.value)
    return totals
  }
  const compareRows = (() => {
    const item = picked
    if (!item || item.kind !== 'equipment' || item.location === 'equipped') return []
    const worn = profile?.equipment?.[item.slot]
    const next = statTotals(item)
    const prev = statTotals(worn)
    const labels: Record<string, string> = { atk: '攻击', def: '防御', hp: '生命', mp: '法力', speed: '速度', critRate: '暴击', critDmg: '暴伤' }
    const names: Record<string, string> = {}
    for (const line of [...(worn?.lines ?? []), ...(item.lines ?? [])]) names[line.stat] = labels[line.stat] || line.name
    const stats = new Set([...Object.keys(next), ...Object.keys(prev)])
    const rows = []
    for (const stat of stats) {
      const delta = Math.round(((next[stat] ?? 0) - (prev[stat] ?? 0)) * 10) / 10
      if (!delta) continue
      rows.push({ stat, up: delta > 0, text: formatDelta(stat, names[stat] || stat, delta) })
    }
    return rows
  })()
  const weaponShift = (() => {
    const item = picked
    if (!item || item.slot !== 'weapon' || item.location === 'equipped' || !item.weaponType) return ''
    if (item.weaponType === profile?.weaponType) return ''
    return '换上后，技能会改成这把武器的套路'
  })()
  function storeItem(direction: 'deposit' | 'withdraw' | 'shift', bin?: string) {
    if (!picked) return
    const body: any = { itemId: picked.id, direction, count: picked.count }
    if (direction === 'deposit') body.bin = bankShelf
    if (direction === 'shift' && bin) body.bin = bin
    void act('/api/storage', body).then(() => setPickedId(null))
  }
  const pickedPet = profile?.pets?.find((pet: any) => pet.id === pickedId) ?? null
  function bagOf(templateId: string) {
    return (profile?.bag ?? []).find((item: any) => item.templateId === templateId)
  }
  const slips = (() => {
    const defs = config?.items ?? []
    const names = new Map((config?.skills ?? []).map((skill: any) => [skill.id, skill.name]))
    return (profile?.bag ?? []).flatMap((item: any) => {
      const teach = defs.find((row: any) => row.id === item.templateId)?.teach
      if (!teach) return []
      return [{ ...item, teach, skillName: names.get(teach) || item.name }]
    })
  })()
  const fuseChoices = (profile?.pets ?? []).filter((pet: any) => pet.role === 'beast' && pet.id !== pickedPet?.id && !pet.busy)
  const pickedNode = config?.dispatchNodes?.find((node: any) => node.id === nodeId) ?? null
  const pickedDuration = config?.durations?.find((item: any) => item.id === durationId) ?? null
  const recipes = (config?.recipes ?? []).filter((recipe: any) => craftTab === 'all' || recipe.life === craftTab)
  const pickedRecipe = recipes.find((recipe: any) => recipe.id === pickedId) ?? null
  function craftReady(recipe: any) {
    const track = profile?.tracks?.[recipe.life]
    if (Number(track?.level ?? 1) < recipe.skill) return '等级不够'
    if (!canAfford(profile, recipe.gold)) return '金币不够'
    for (const input of recipe.inputs) {
      if (ownedCount(profile, input.itemId) < input.count) return '材料不够'
    }
    return ''
  }
  async function makeRecipe(recipe: any) {
    const block = craftReady(recipe)
    if (block) return
    await act('/api/craft', { recipeId: recipe.id })
    pickStore.setState({ craftFlash: recipe.id })
  }
  const barSkills = (profile?.loadout ?? []).map((id: string) => (config?.skills ?? []).find((skill: any) => skill.id === id))
  function studied(id: string) {
    return (profile?.manual?.studied ?? []).includes(id)
  }
  function skillNote(skill: any) {
    const bits = []
    if (skill.mp) bits.push(`法力 ${skill.mp}`)
    if (skill.cooldown) bits.push(`冷却 ${Math.round(skill.cooldown / 100) / 10} 秒`)
    if (skill.coefficient) bits.push(`威力 ${skill.coefficient}`)
    if (skill.element && skill.element !== 'physical') bits.push(elements[skill.element] ?? skill.element)
    if (skill.aoe) bits.push('范围')
    if (skill.healPct) bits.push(`治疗 ${Math.round(skill.healPct * 100)}%`)
    if (skill.forceCrit) bits.push('必定暴击')
    if (skill.tauntMs) bits.push('嘲讽')
    return bits.join(' · ')
  }
  const listTax = (() => {
    const total = Math.floor(Number(price) || 0)
    const rate = Number(config?.constants?.marketTax ?? 0.05)
    const tax = Math.floor(total * rate)
    return { total, tax, net: total - tax }
  })()
  const priceHint = (() => {
    const item = picked
    if (!item) return ''
    const peers = (market ?? []).filter((order: any) => order.templateId === item.templateId)
    if (!peers.length) return '跳市上还没有同类'
    const unit = Math.min(...peers.map((order: any) => order.price / Math.max(1, order.count)))
    return `同类最低大约 ${Math.round(unit)} /个`
  })()
  if (!profile) return null
  return (
    <>
  {(panel === 'bag' && picked) ? (<div className="detail">
    <div className="item-main">
      <IconMedal src={itemIcon(picked.templateId)} />
      <div>
        <b className={[qualityClass(picked.quality)].filter(Boolean).join(' ')}>{picked.name}</b>{' '}
        <small>{picked.desc}</small>
        {((picked.lines ?? []) ?? []).map((line: any) => (
          <Fragment key={line.stat + line.name}>
<small>{formatDelta(line.stat, line.name, line.value)}</small>
          </Fragment>
        ))}
        {(picked.sell > 0) ? (<small>商人收购 {picked.sell} 金币</small>) : null}
        {(picked.kind === 'equipment') ? (<small className="temper-line">

            淬炼 {picked.temper || 0}/{picked.temperMax || 6}
            
          {((picked.temper || 0) < (picked.temperMax || 6)) ? (<>
 · 火砂 ×{picked.temperGrit}（身上 {ownedCount(profile, 'temper_grit')}）· {picked.temperGold} 金币 · 大约 {picked.temperChance}%
          </>) : (<>
 · 已经淬满
          </>)}
        </small>) : null}
        {(weaponShift) ? (<small className="shift">{weaponShift}</small>) : null}
        {((compareRows) ?? []).map((row: any) => (
          <Fragment key={row.stat}>
<small className={[row.up ? 'up' : 'down'].filter(Boolean).join(' ')}>对比身上 {row.text}</small>
          </Fragment>
        ))}
      </div>
    </div>
    <div className="row">
      {(picked.kind === 'equipment' && (picked.temper || 0) < (picked.temperMax || 6) && picked.location !== 'bank') ? (<button className="btn lantern" onClick={() => { void (act('/api/temper', { itemId: picked.id })) }}>淬炼</button>) : null}
      {(picked.kind === 'equipment' && picked.location !== 'equipped') ? (<button className="btn" onClick={() => { void (act('/api/equip', { itemId: picked.id })) }}>装备</button>) : null}
      {(picked.location === 'equipped') ? (<button className="btn light" onClick={() => { void (act('/api/unequip', { slot: picked.slot }).then(() => { setPickedId(null) })) }}>卸下</button>) : null}
      {(picked.kind === 'consumable' && picked.location === 'bag') ? (<button className="btn" onClick={() => { void (act('/api/use', { itemId: picked.id })) }}>使用</button>) : null}
      {(picked.location === 'bag' && !picked.bound) ? (<button className="btn light" onClick={() => { void (storeItem('deposit')) }}>存进{shelfLabel}</button>) : null}
      {(picked.location === 'bank') ? (<button className="btn" onClick={() => { void (storeItem('withdraw')) }}>取出</button>) : null}
      {((shelfRows.filter((row: any) => row.id !== itemShelf(picked))) ?? []).map((row: any) => (
        <Fragment key={row.id}>
{(picked.location === 'bank') ? (<button className="btn light" onClick={() => { void (storeItem('shift', row.id)) }}>挪到{row.name}</button>) : null}
        </Fragment>
      ))}
      {(picked.location === 'bag' && !picked.bound && picked.sell > 0) ? (<button className="btn light" onClick={() => { void (act('/api/shop/sell', { itemId: picked.id, count: 1 })) }}>卖 1 个</button>) : null}
    </div>
  </div>) : (panel === 'pets' && pickedPet) ? (<div className="detail">
    <div className="deploy-who">
      <ActorFigure className="detail-fig" look={lookForPet(pickedPet.templateId)} />
      <div>
        <b>
{pickedPet.name}
 · Lv.{pickedPet.level}/{pickedPet.levelCap}
        </b>{' '}
        <small>
{pickedPet.roleName}
 · {pickedPet.battle} · 派遣 {pickedPet.work}
        </small>
        <small>
长势 {Number(pickedPet.growth).toFixed(2)} · 信赖 {pickedPet.loyalty} · 
          <em className={['mood', pickedPet.mood].filter(Boolean).join(' ')}>{pickedPet.moodName}</em>
 · 元息 {pickedPet.vigor}/{pickedPet.vigorMax}
        </small>
      </div>
    </div>
    <p>{pickedPet.desc}</p>
    <div className="qbar light">
      <i style={{ width: (pickedPet.expMax ? Math.min(100, (pickedPet.exp / pickedPet.expMax) * 100) : 0) + '%' }}></i>
    </div>
    {(pickedPet.roots?.length) ? (<div className="roots">
      {((pickedPet.roots) ?? []).map((root: any) => (
        <Fragment key={root.key}>
<div className="root-line">
        <span>{root.name}</span>
        <i className="track"><b style={{ width: Math.min(100, (root.value / 80) * 100) + '%' }}></b></i>
        <em>{root.value}</em>
      </div>
        </Fragment>
      ))}
    </div>) : null}
    {(pickedPet.panel) ? (<small>
生命 {pickedPet.panel.hp} · 爪击 {pickedPet.panel.atk} · 甲 {pickedPet.panel.def} · 灵息 {pickedPet.panel.spell} · 身法 {pickedPet.panel.speed}
    </small>) : null}
    <div className="skill-pills">
      {((pickedPet.skills) ?? []).map((skill: any) => (
        <Fragment key={skill.id}>
<em title={skill.desc}>{skill.name}</em>
        </Fragment>
      ))}
      {(!pickedPet.skills?.length) ? (<em>还没有兽技</em>) : null}
    </div>
    <div className="row">
      {(pickedPet.role === 'beast') ? (<>
        {(!pickedPet.deployed) ? (<button className="btn lantern" disabled={Boolean(pickedPet.busy || pickedPet.vigor < 1 || pickedPet.loyalty < 15)} onClick={() => { void (act('/api/pets/deploy', { petId: pickedPet.id })) }}>出战</button>) : (<button className="btn light" onClick={() => { void (act('/api/pets/rest', { petId: pickedPet.id })) }}>休息</button>)}
      </>) : null}
      {(!pickedPet.active) ? (<button className="btn" disabled={Boolean(pickedPet.busy)} onClick={() => { void (act('/api/pets/active', { petId: pickedPet.id })) }}>携带</button>) : (<button className="btn light" onClick={() => { void (act('/api/pets/active', { petId: null })) }}>卸下光环</button>)}
      <button className="btn" disabled={Boolean(!bagOf('beast_grain'))} onClick={() => { void (bagOf('beast_grain') && act('/api/pets/feed', { petId: pickedPet.id, itemId: bagOf('beast_grain').id })) }}>喂干粮</button>
      <button className="btn" disabled={Boolean(!bagOf('vigor_fruit'))} onClick={() => { void (bagOf('vigor_fruit') && act('/api/pets/feed', { petId: pickedPet.id, itemId: bagOf('vigor_fruit').id })) }}>喂元息果</button>
      {(pickedPet.role === 'beast') ? (<button className="btn" disabled={Boolean(!bagOf('beast_seal') || pickedPet.skills.length >= pickedPet.slots)} onClick={() => { void (bagOf('beast_seal') && act('/api/pets/teach', { petId: pickedPet.id, itemId: bagOf('beast_seal').id })) }}>刻印</button>) : null}
    </div>
    {(pickedPet.role === 'beast') ? (<p className="hint">打完一场元息 -1。信赖低于 40 会犹豫，低于 15 不肯出战。喂干粮或元息果会立刻写回。</p>) : null}
    {(pickedPet.role === 'beast' && slips.length) ? (<div className="slip-row">
      {(pickedPet.skills.length >= pickedPet.slots) ? (<select value={coverSkill} onChange={(ev) => setCoverSkill(ev.target.value)}>
        <option value="">栏满了，覆掉哪一招</option>
        {((pickedPet.skills) ?? []).map((skill: any) => (
          <Fragment key={skill.id}>
<option value={skill.id}>{skill.name}</option>
          </Fragment>
        ))}
      </select>) : null}
      {((slips) ?? []).map((slip: any) => (
        <Fragment key={slip.id}>
<button className="btn" disabled={Boolean(pickedPet.skills.length >= pickedPet.slots && !coverSkill)} onClick={() => { void (act('/api/pets/teach', { petId: pickedPet.id, itemId: slip.id, cover: coverSkill })) }}>
{slip.skillName}
 ×{slip.count}
      </button>
        </Fragment>
      ))}
    </div>) : null}
    {(pickedPet.role === 'beast' && fuseChoices.length) ? (<div className="slip-row">
      <select value={fuseOffer} onChange={(ev) => setFuseOffer(ev.target.value)}>
        <option value="">合灵：献上一只召唤兽</option>
        {((fuseChoices) ?? []).map((pet: any) => (
          <Fragment key={pet.id}>
<option value={pet.id}>
{pet.name}
 · 长势 {Number(pet.growth).toFixed(2)}
        </option>
          </Fragment>
        ))}
      </select>
      <button className="btn lantern" disabled={Boolean(!fuseOffer)} onClick={() => { void (act('/api/pets/fuse', { keepId: pickedPet.id, offerId: fuseOffer }).then(() => { setFuseOffer('') }).catch(() => {})) }}>合灵</button>
    </div>) : null}
  </div>) : (panel === 'dispatch' && profile.pets.length) ? (<div className="detail">
    {(pickedPet) ? (<b>
{pickedPet.name}
 · {pickedNode?.name} · {pickedDuration?.name}
    </b>) : (<b>先点一只灵伴</b>)}
    <div className="row">
      <button className="btn lantern" disabled={Boolean(!pickedPet)} onClick={() => { void (act('/api/dispatches', { petId: pickedId, nodeId, durationId }).then(() => { setPickedId(null) })) }}>出发</button>
    </div>
  </div>) : (panel === 'craft' && pickedRecipe) ? (<div className="detail">
    <div className="item-main">
      <IconMedal src={itemIcon(pickedRecipe.output.itemId)} />
      <div>
        <b>{pickedRecipe.name}</b>{' '}
        <small>
{pickedRecipe.life === 'cook' ? '料理' : '制造'}
 {pickedRecipe.skill} 级 · 花费 {pickedRecipe.gold} 金币 · {craftReady(pickedRecipe) || '材料齐了'}
        </small>
      </div>
    </div>
    <div className="row">
      <button className="btn lantern" disabled={Boolean(!!craftReady(pickedRecipe))} onClick={() => { void (makeRecipe(pickedRecipe)) }}>{craftReady(pickedRecipe) || '制作'}</button>
    </div>
  </div>) : (panel === 'info' && infoTab === 'skill') ? (<div className="detail">
    <div className="skill-bar">
      {((barSkills) ?? []).map((skill: any, index: number) => (
        <Fragment key={index}>
<button className={[(skillSlot === index ? 'on' : '')].filter(Boolean).join(' ')} type="button" onClick={(ev) => { setSkillSlot(index) }}>
        <small>{index + 1}</small>
        <b>{skill?.name ?? '空'}</b>
        {(skill && studied(skill.id)) ? (<small>已温习</small>) : null}
      </button>
        </Fragment>
      ))}
    </div>
    {(barSkills[skillSlot]) ? (<small>
{barSkills[skillSlot].desc}
 · {skillNote(barSkills[skillSlot])}
    </small>) : null}
  </div>) : (panel === 'market' && marketTab === 'sell' && picked) ? (<div className="detail">
    <div className="row">
      <label className="field">
        <span>
{picked.name}
 · 数量
        </span>
        <input type="number" min="1" max={picked.count} value={count} onChange={(ev) => setCount(Number(ev.target.value))} />
      </label>
      <label className="field">
        <span>整单价格</span>
        <input type="number" min="1" value={price} onChange={(ev) => setPrice(Number(ev.target.value))} />
      </label>
      <button className="btn lantern" onClick={() => { void (act('/api/market/list', { itemId: picked.id, count, price }).then(() => { setPickedId(null); loadSide() })) }}>上架</button>
      <small>买家支付 {listTax.total}，旅税 {listTax.tax}，你到手 {listTax.net}。{priceHint}</small>
    </div>
  </div>) : null}
    </>
  )
}
