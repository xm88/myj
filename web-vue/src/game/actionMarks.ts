/** 地图动作标记：字段、唯一 ID、分类和显示顺序。茶席和表情仍走原来的气泡，不进这一层。 */

export interface ActionField {
  id: string
  category: string
  order: number
}

export interface ActionMark {
  id: string
  text: string
  category: string
  order: number
}

export interface VisibleMarks {
  shown: ActionMark[]
  extra: number
}

/** 日常活动字段。唯一键是字段 ID，不拿显示文字合并。 */
export const ACTION_FIELDS: ActionField[] = [
  { id: 'qin', category: '巷里', order: 0 },
  { id: 'board', category: '巷里', order: 1 },
  { id: 'eave', category: '巷里', order: 2 },
  { id: 'sweep', category: '院落', order: 3 },
  { id: 'linen', category: '院落', order: 4 },
  { id: 'well', category: '院落', order: 5 },
  { id: 'slip', category: '院落', order: 6 },
  { id: 'scent', category: '龛前', order: 7 },
  { id: 'bell', category: '龛前', order: 8 },
  { id: 'offer', category: '龛前', order: 9 },
  { id: 'greet', category: '龛前', order: 10 },
  { id: 'soil', category: '西圃', order: 11 },
  { id: 'twig', category: '西圃', order: 12 },
  { id: 'leaf', category: '西圃', order: 13 },
  { id: 'plot', category: '西圃', order: 14 },
  { id: 'ink', category: '东塾', order: 15 },
  { id: 'sheet', category: '东塾', order: 16 },
  { id: 'desk', category: '东塾', order: 17 },
  { id: 'say', category: '东塾', order: 18 },
  { id: 'wood', category: '南灶', order: 19 },
  { id: 'bowl', category: '南灶', order: 20 },
  { id: 'soot', category: '南灶', order: 21 },
  { id: 'kin', category: '南灶', order: 22 },
  { id: 'hay', category: '槽棚', order: 23 },
  { id: 'mash', category: '槽棚', order: 24 },
  { id: 'trough', category: '槽棚', order: 25 },
  { id: 'oat', category: '槽棚', order: 26 },
  { id: 'grind', category: '磨坊', order: 27 },
  { id: 'sieve', category: '磨坊', order: 28 },
  { id: 'quern', category: '磨坊', order: 29 },
  { id: 'mill', category: '磨坊', order: 30 },
  { id: 'needle', category: '绣棚', order: 31 },
  { id: 'motif', category: '绣棚', order: 32 },
  { id: 'frame', category: '绣棚', order: 33 },
  { id: 'loom', category: '绣棚', order: 34 },
  { id: 'blank', category: '窑棚', order: 35 },
  { id: 'glaze', category: '窑棚', order: 36 },
  { id: 'wheel', category: '窑棚', order: 37 },
  { id: 'kiln', category: '窑棚', order: 38 },
  { id: 'brew', category: '镇北坪', order: 39 },
  { id: 'pair', category: '镇北坪', order: 40 },
  { id: 'anvil', category: '镇北坪', order: 41 },
  { id: 'gilt', category: '镇北坪', order: 42 },
  { id: 'seat', category: '师席', order: 43 },
  { id: 'drill', category: '师席', order: 44 },
  { id: 'errand', category: '师席', order: 45 },
  { id: 'lift', category: '鸢场', order: 46 },
  { id: 'face', category: '鸢场', order: 47 },
  { id: 'reel', category: '鸢场', order: 48 },
  { id: 'kite', category: '鸢场', order: 49 },
  { id: 'gaze', category: '星台', order: 50 },
  { id: 'chart', category: '星台', order: 51 },
  { id: 'wipe', category: '星台', order: 52 },
  { id: 'star', category: '星台', order: 53 },
  { id: 'warm', category: '酒肆', order: 54 },
  { id: 'mug', category: '酒肆', order: 55 },
  { id: 'slab', category: '酒肆', order: 56 },
  { id: 'wine', category: '酒肆', order: 57 },
  { id: 'spread', category: '扇庄', order: 58 },
  { id: 'vane', category: '扇庄', order: 59 },
  { id: 'swish', category: '扇庄', order: 60 },
  { id: 'fan', category: '扇庄', order: 61 },
  { id: 'arrange', category: '花铺', order: 62 },
  { id: 'bloom', category: '花铺', order: 63 },
  { id: 'vase', category: '花铺', order: 64 },
  { id: 'flora', category: '花铺', order: 65 },
  { id: 'hoist', category: '伞铺', order: 66 },
  { id: 'canopy', category: '伞铺', order: 67 },
  { id: 'whisk', category: '伞铺', order: 68 },
  { id: 'parasol', category: '伞铺', order: 69 },
  { id: 'steam', category: '糕饼铺', order: 70 },
  { id: 'cake', category: '糕饼铺', order: 71 },
  { id: 'tray', category: '糕饼铺', order: 72 },
  { id: 'pastry', category: '糕饼铺', order: 73 },
  { id: 'paint', category: '糖画摊', order: 74 },
  { id: 'candy', category: '糖画摊', order: 75 },
  { id: 'plank', category: '糖画摊', order: 76 },
  { id: 'sugar', category: '糖画摊', order: 77 },
  { id: 'braid', category: '彩结摊', order: 78 },
  { id: 'cord', category: '彩结摊', order: 79 },
  { id: 'fray', category: '彩结摊', order: 80 },
  { id: 'knot', category: '彩结摊', order: 81 },
]

export const ACTION_FIELD_IDS = ACTION_FIELDS.map((field) => field.id)

const FIELD_BY_ID = new Map(ACTION_FIELDS.map((field) => [field.id, field]))

export const MAX_MARK_SLOTS = 8

/** 只收快照里此刻有效的动作字。空串不算。 */
export function marksFromActor(actor: Record<string, unknown> | null | undefined): ActionMark[] {
  if (!actor) return []
  const marks: ActionMark[] = []
  for (const field of ACTION_FIELDS) {
    const text = String(actor[field.id] ?? '').trim()
    if (!text) continue
    marks.push({ id: field.id, text, category: field.category, order: field.order })
  }
  return marks
}

/** 把动作字段抄到名字牌数据上，自己和旁边的人用同一套键。 */
export function copyActionFields(actor: Record<string, unknown> | null | undefined): Record<string, string> {
  const out: Record<string, string> = {}
  for (const field of ACTION_FIELDS) {
    out[field.id] = String(actor?.[field.id] ?? '')
  }
  return out
}

export function fieldOf(id: string) {
  return FIELD_BY_ID.get(id)
}

/** 首次加载按分类和字段顺序。之后最近变化的排前面。 */
export function sortActionMarks(marks: ActionMark[], recency?: Map<string, number> | null): ActionMark[] {
  return [...marks].sort((a, b) => {
    const aSeen = recency?.get(a.id) ?? 0
    const bSeen = recency?.get(b.id) ?? 0
    if (aSeen !== bSeen) return bSeen - aSeen
    return a.order - b.order
  })
}

/** 最多 8 格。超出时留 7 个动作，最后一格给 +N。 */
export function pickVisibleMarks(marks: ActionMark[], recency?: Map<string, number> | null, maxSlots = MAX_MARK_SLOTS): VisibleMarks {
  const sorted = sortActionMarks(marks, recency)
  if (sorted.length <= maxSlots) return { shown: sorted, extra: 0 }
  const keep = Math.max(1, maxSlots - 1)
  return { shown: sorted.slice(0, keep), extra: sorted.length - keep }
}

/** 记下客户端看到的变化顺序。快照没有可靠时间戳时用这一份。 */
export class MarkWatch {
  private prev = new Map<string, string>()
  private recency = new Map<string, number>()
  private seq = 0
  private primed = false

  observe(actor: Record<string, unknown> | null | undefined): Map<string, number> {
    const next = new Map<string, string>()
    for (const mark of marksFromActor(actor)) next.set(mark.id, mark.text)
    if (!this.primed) {
      this.prev = next
      this.primed = true
      return this.recency
    }
    for (const [id, text] of next) {
      if (this.prev.get(id) !== text) {
        this.seq += 1
        this.recency.set(id, this.seq)
      }
    }
    for (const id of [...this.recency.keys()]) {
      if (!next.has(id)) this.recency.delete(id)
    }
    this.prev = next
    return this.recency
  }
}
