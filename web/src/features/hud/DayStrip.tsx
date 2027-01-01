/** 右侧日程条：今日小事和镇上活动入口。冷却只负责显示，服务器仍会拒绝。 */

import { useUi } from '../../stores/hooks'
import { useProfile, useWorld } from '../../stores/hooks'
import { togglePanel } from '../panels/panelApi'
import { useClock } from '../town/useTown'

export function DayStrip() {
  const panel = useUi((state) => state.panel)
  const profile = useProfile((state) => state.profile) as Record<string, any> | null
  const snap = useWorld((state) => state.snap) as Record<string, any> | null
  const clock = useClock()
  const dayDone = (profile?.day?.goals ?? []).filter((goal: { done?: boolean }) => goal.done).length
  const castUntil = Number(snap?.self?.castUntil || profile?.castUntil || 0)
  const pinchUntil = Number(snap?.self?.pinchUntil || profile?.pinchUntil || 0)
  const teaLeft = Math.max(0, Number(profile?.tea?.until || 0) - clock)
  const castLeft = Math.max(0, castUntil - clock)
  const pinchLeft = Math.max(0, pinchUntil - clock)
  const trail = profile?.trail
  const trailLabel = !trail?.peerName ? (trail?.incoming ? '引路 有请' : '引路 未结') : !trail.said ? '路谊 可传' : `路谊 ${trail.bond}/${trail.bondMax}`

  const items: [string, string][] = [
    ['slate', `小事 ${dayDone}/3`],
    ['cast', castLeft <= 0 ? '抛竿 可抛' : `抛竿 ${Math.ceil(castLeft / 1000)}秒`],
    ['pinch', pinchLeft <= 0 ? '采露 可采' : `采露 ${Math.ceil(pinchLeft / 1000)}秒`],
    ['tea', teaLeft <= 0 ? '茶席' : `茶席 ${Math.ceil(teaLeft / 1000)}秒`],
    ['lamp', profile?.lamp?.today ? '河灯 已放' : '河灯'],
    ['lane', profile?.lane?.bird?.today ? '巷里' : '喂雀'],
    ['yard', profile?.yard?.sweep?.today ? '院落' : '扫阶'],
    ['niche', profile?.niche?.scent?.today ? '龛前' : '上香'],
    ['bed', profile?.bed?.soil?.today ? '西圃' : '培土'],
    ['hall', profile?.hall?.ink?.today ? '东塾' : '研墨'],
    ['stove', profile?.stove?.wood?.today ? '南灶' : '添柴'],
    ['crib', profile?.crib?.hay?.today ? '槽棚' : '添料'],
    ['mill', profile?.mill?.grind?.today ? '磨坊' : '推磨'],
    ['loom', profile?.loom?.needle?.today ? '绣棚' : '穿针'],
    ['kiln', profile?.kiln?.blank?.today ? '窑棚' : '揉坯'],
    ['ridge', profile?.ridge?.brew?.today ? '北坪' : '炼药'],
    ['school', profile?.school?.seat?.done ? '师席' : '拜师'],
    ['kite', profile?.kite?.lift?.today ? '鸢场' : '起鸢'],
    ['star', profile?.star?.gaze?.today ? '星台' : '望星'],
    ['wine', profile?.wine?.warm?.today ? '酒肆' : '温酒'],
    ['fan', profile?.fan?.spread?.today ? '扇庄' : '开扇'],
    ['flora', profile?.flora?.arrange?.today ? '花铺' : '插花'],
    ['parasol', profile?.parasol?.hoist?.today ? '伞铺' : '撑伞'],
    ['pastry', profile?.pastry?.steam?.today ? '糕饼铺' : '蒸糕'],
    ['sugar', profile?.sugar?.paint?.today ? '糖画摊' : '画糖'],
    ['knot', profile?.knot?.braid?.today ? '彩结摊' : '编结'],
    ['trail', trailLabel],
  ]

  return (
    <div className="day-strip" aria-label="日程">
      {items.map(([id, label]) => (
        <button key={id} type="button" className={panel === id ? 'on' : ''} onClick={() => togglePanel(id)}>{label}</button>
      ))}
    </div>
  )
}
