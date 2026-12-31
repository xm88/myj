<script setup lang="ts">
/** 功能弹窗：统一角色、装备、派遣、制造、拍卖、公会、社交、任务和队伍操作。 */

import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { api } from '../api'
import ActorFigure from './ActorFigure.vue'
import IconMedal from './IconMedal.vue'
import WorldMap from './WorldMap.vue'
import AlbumBoard from './AlbumBoard.vue'
import StallBoard from './StallBoard.vue'
import TradeBoard from './TradeBoard.vue'
import { itemIcon, portrait, weaponIcon } from '../game/art'
import { lookForPet, lookForSelf, paletteOf, sashOf } from '../game/look'
import { verseLane, verseLanes } from '../game/verse'
import MountGlyph from './MountGlyph.vue'
import { npcFocus, portalFocus } from '../game/npc'
import { companionOrders } from '../game/orders'
import { useGame } from '../stores/game'

/**
 * 弹窗都是「先点选，再操作」。
 * 格子和列表在 panel-body 里滚动，装备、出战、出发、制作、上架固定在底部，不再盖住图标。
 * pickedId 在不同弹窗里分别指向物品、灵伴或配方，切换弹窗时清空。
 */
const game = useGame()
/** 上架拍卖时提交的整单价格，合法范围由服务器校验。 */
const price = ref(20)
/** 买卖或转移时提交的数量，服务器按物品规则再次校验。 */
const count = ref(1)
/** 创建公会的名称输入。 */
const guildName = ref('')
/** 申请添加好友的目标角色名输入。 */
const friendName = ref('')
/** 功绩板上当前看着的那一枚印。空着就看第一枚。 */
const meritPick = ref('')
/** 驿站短信的收件人和正文。不带附件。 */
const noteName = ref('')
const noteBody = ref('')
/** 向公会捐赠的金币输入，最低值由服务器校验。 */
const donate = ref(50)
/** 公会窗口先看堂口，再看名册和可加入的名录。 */
const guildTab = ref<'hall' | 'roster' | 'list'>('hall')
/** 会长正在改的公告。 */
const noticeDraft = ref('')
/** 坐骑预览里点中的那一匹，还没亮出。 */
const mountPick = ref('')
/** 当前选择的灵伴派遣时长模板 ID。 */
const durationId = ref('scout')
/** 当前选择的灵伴派遣路线模板 ID。 */
const nodeId = ref('node_green_herb')
/** 背包面板当前显示装备、背包或仓库页签。 */
const bagTab = ref<'gear' | 'bag' | 'bank'>('bag')
/** 背包里再按种类筛一层，方便在材料堆里找装备。 */
const bagFilter = ref<'all' | 'equipment' | 'consumable' | 'material' | 'quest'>('all')
/** 背包排序。默认保持服务器给的顺序。 */
const bagSort = ref<'shelf' | 'kind' | 'stack'>('shelf')
/** 仓库当前打开的一间。三间共用原来的格子，存仓时进这一间。 */
const bankShelf = ref<'sundry' | 'stock' | 'keeps'>('sundry')
const shelfRows = [
  { id: 'sundry' as const, name: '杂物仓' },
  { id: 'stock' as const, name: '材料仓' },
  { id: 'keeps' as const, name: '珍藏仓' },
]
/** 商店先看货架，也可以直接把背包里能卖的卖掉。 */
const shopLane = ref<'buy' | 'sell'>('buy')
/** 货架再按买得起、药品或材料收一收。 */
const shopFilter = ref<'all' | 'afford' | 'potion' | 'material'>('all')
/** 任务日志按进行中的主线、支线，或只看可接。 */
const questFilter = ref<'all' | 'main' | 'side' | 'open'>('all')
/** 刚刚做成的配方，用来在列表上闪一下。 */
const craftFlash = ref('')
/** 当前选中的物品、灵伴或配方 ID；切换面板时清空。 */
const pickedId = ref<string | null>(null)
/** 制造列表当前选择全部、制造或料理配方。 */
const craftTab = ref<'all' | 'craft' | 'cook' | 'blend'>('all')
/** 社交面板当前选择好友或邮件列表。 */
const socialTab = ref<'friend' | 'visit' | 'mail'>('friend')
/** 组队邀请的目标角色名输入。 */
const partyName = ref('')
/** 拍卖面板当前显示浏览订单或上架物品页签。 */
const marketTab = ref<'browse' | 'sell'>('browse')
/** 角色面板当前显示属性、技能或玩法记录。 */
const infoTab = ref<'sheet' | 'skill' | 'log'>('sheet')
/** 当前待替换的技能栏索引，成功选择后自动移到下一栏。 */
const skillSlot = ref(0)
/** 灵兽列表按召唤兽、宠物或全部来看。 */
const petLane = ref<'all' | 'beast' | 'pet'>('all')
/** 合灵时献上的那只。 */
const fuseOffer = ref('')
/** 兽纹帖栏满时要覆掉的旧招。 */
const coverSkill = ref('')

/** 装备部位的固定展示顺序。 */
const slotOrder = ['weapon', 'head', 'chest', 'gloves', 'boots', 'ring'] as const
/** 装备部位对应的中文显示名称。 */
const slotNames: Record<string, string> = { weapon: '武器', head: '头', chest: '衣', gloves: '手', boots: '鞋', ring: '戒' }

/** 功能面板 ID 到窗口标题的映射。 */
const titles: Record<string, string> = {
  bag: '道具',
  pets: '召唤兽与宠物',
  dispatch: '派遣',
  craft: '制造',
  market: '跳市',
  guild: '公会',
  mount: '坐骑',
  dye: '染色',
  looks: '衣橱',
  cast: '抛竿',
  pinch: '采露',
  tea: '茶席',
  lamp: '河灯',
  lane: '巷里',
  yard: '院落',
  niche: '龛前',
  bed: '西圃',
  hall: '东塾',
  stove: '南灶',
  crib: '槽棚',
  mill: '磨坊',
  loom: '绣棚',
  kiln: '窑棚',
  ridge: '北坪',
  school: '师席',
  kite: '鸢场',
  star: '星台',
  wine: '酒肆',
  fan: '扇庄',
  flora: '花铺',
  parasol: '伞铺',
  pastry: '糕饼铺',
  sugar: '糖画摊',
  knot: '彩结摊',
  merit: '功绩',
  trail: '引路',
  dungeon: '遗迹门槛',
  travel: '世界地图',
  social: '好友',
  slate: '名帖',
  quest: '任务',
  party: '队伍',
  shop: '商店',
  info: '角色',
  stall: '摆摊',
  trade: '当面交易',
  album: '旅册',
}
/** 根据当前打开的面板选择窗口标题。 */
const title = computed(() => titles[game.panel] ?? '窗口')
/** 功绩板上的印。顺序和分栏都跟服务器的目录走。 */
const meritSeals = computed(() => (game.profile?.seals ?? []) as { id: string; name: string; need: string; band?: string; open?: boolean; got?: number; span?: number; marks?: { id: string; name: string; done?: boolean }[] }[])
const meritBands = computed(() => {
  const out: { name: string; seals: typeof meritSeals.value }[] = []
  for (const seal of meritSeals.value) {
    const name = seal.band || '功绩'
    const last = out[out.length - 1]
    if (!last || last.name !== name) out.push({ name, seals: [seal] })
    else last.seals.push(seal)
  }
  return out
})
const meritFocus = computed(() => meritSeals.value.find((seal) => seal.id === meritPick.value) ?? meritSeals.value.find((seal) => seal.open) ?? meritSeals.value[0])
const meritLit = computed(() => meritSeals.value.filter((seal) => seal.open).length)
const meritGot = computed(() => meritSeals.value.reduce((sum, seal) => sum + Number(seal.got || 0), 0))
const meritSpan = computed(() => meritSeals.value.reduce((sum, seal) => sum + Number(seal.span || 0), 0))
/** 点分栏时看这一栏里已经亮的印，没有就看第一枚。 */
function pickMeritBand(name: string) {
  const band = meritBands.value.find((row) => row.name === name)
  const seal = band?.seals.find((row) => row.open) ?? band?.seals[0]
  if (seal) meritPick.value = seal.id
}
/** 窗口标题下的一行说明，只写和这一扇窗有关的事。 */
const kicker = computed(() => {
  const lines: Record<string, string> = {
    bag: '双击就能穿上或喝掉。仓库分三间，格子还是原来的',
    pets: '召唤兽出战进回合，宠物携带给光环',
    quest: '报酬写在条目上。钉上的任务排到追踪最前',
    shop: '买得出价，也能把背包里收的东西卖给米娜',
    craft: '配方仍看背包。合剂可以连仓库一起算，不涨熟练',
    party: '号令管出手。队长定的目标只告诉队员往哪边走',
    guild: '点卯和捐献只涨公会。战斗和金币收入不跟着变',
    social: '短信仍不带东西。登门一天留一枝露芽',
    slate: '一日三件事和挂在名字上的称谓。不加属性',
    mount: '亮出来给自己和旁边的人看。步子还是原来的',
    dye: '只改披风的颜色。攻击、防御和步子不读它',
    looks: '记下三套样子。换上只改衣色、绦带和坐骑预览',
    cast: '星落镇或月光湖抛一次竿。不涨采集熟练',
    pinch: '翠叶森林采一枝露芽。不涨采集熟练',
    tea: '星落镇坐一会儿。话是现成的，不送东西',
    lamp: '月光湖一天一盏。不钓鱼，也不改抛竿',
    lane: '星落镇弹一曲、对一手、喂一次雀，或在檐下停一下',
    yard: '星落镇扫一下阶、晾一条巾、打一桶水，或贴一句笺',
    niche: '星落镇上一次香、摇一下铃、供一份果，或问一声安',
    bed: '星落镇培一下土、插一枝、拂一下叶，或问一声圃',
    hall: '星落镇研一下墨、铺一张纸、拂一下案，或问一声句',
    stove: '星落镇添一把柴、温一碗粥、拂一下灶，或问一声灶',
    crib: '星落镇添一把料、换一槽料、拂一下槽，或问一声槽',
    mill: '星落镇推一圈磨、换一箩、拂一下磨，或问一声磨',
    loom: '星落镇穿一根针、换一纹样、拂一下架，或问一声绣',
    kiln: '星落镇揉一下坯、换一层釉、拂一下轮，或问一声窑',
    ridge: '星落镇北坪炼一下药、合一下宠、敲一下砧，或问一声金',
    school: '星落镇东北屋北边拜一次师、记一门技能，或领一件镇上已有的小事',
    kite: '星落镇北屋北边起一只鸢、换一面、收一下线，或问一声鸢',
    star: '星落镇东北屋东侧望一会儿星、换一张图、拂一下台，或问一声星',
    wine: '星落镇北屋西侧温一杯酒、换一只杯、拂一下桌，或问一声酒',
    fan: '星落镇东北屋西侧开一面扇、换一面、拂一下扇，或问一声扇',
    flora: '星落镇北屋东侧插一瓶花、换一枝、拂一下瓶，或问一声花',
    parasol: '星落镇北屋北边西头撑一把伞、换一把、拂一下伞，或问一声伞',
    pastry: '星落镇北面蒸一块糕、换一块、拂一下屉，或问一声糕',
    sugar: '星落镇东北屋北边东头画一块糖、换一块、拂一下板，或问一声糖',
    knot: '星落镇西南屋西侧编一枚结、换一枚、拂一下结，或问一声结',
    merit: '做成一件就亮。细事按件记着，不加属性，也不进名字',
    trail: '一天互传一句。路谊不加金币、经验和属性',
    dungeon: '先看门槛，再决定进不进。线路和等级门没改',
    stall: '买家支付标价，旅税从卖家手里扣。招牌和架子不改税',
    trade: '两边锁定之后才能确认',
    album: '旅迹、异兽、灵兽，还有踏过的地方',
  }
  return lines[game.panel] ?? ''
})

/** 从配置中选择提供商店货物的 NPC。 */
const shopNpc = computed(() => (game.config?.npcs ?? []).find((npc: any) => npc.shop?.length))
/** 把商店价格与物品模板的名称、说明合成商品列表。 */
const shopGoods = computed(() => {
  const items = game.config?.items ?? []
  return (shopNpc.value?.shop ?? []).map((good: { itemId: string; price: number }) => {
    const item = items.find((row: { id: string; sell?: number; kind?: string }) => row.id === good.itemId)
    return { ...good, name: item?.name ?? good.itemId, desc: item?.desc ?? '', sell: item?.sell ?? 0, kind: item?.kind ?? 'material' }
  })
})
/** 背包里某一模板一共有多少个。 */
function ownedCount(templateId: string) {
  return (game.profile?.bag ?? []).filter((item: { templateId: string }) => item.templateId === templateId).reduce((sum: number, item: { count: number }) => sum + Number(item.count || 0), 0)
}
/** 背包和仓库加在一起。合剂先用背包，不够再动仓库。 */
function heldCount(templateId: string) {
  const piles = [...(game.profile?.bag ?? []), ...(game.profile?.bank ?? [])]
  return piles.filter((item: { templateId: string }) => item.templateId === templateId).reduce((sum: number, item: { count: number }) => sum + Number(item.count || 0), 0)
}

/** 打开拍卖、社交、公会或队伍面板时按需读取列表数据。 */
async function loadSide() {
  if (game.panel === 'market') game.market = (await api<{ orders: any[] }>('/api/market')).orders
  if (game.panel === 'social') {
    game.mail = (await api<{ mail: any[] }>('/api/mail')).mail
    game.friends = (await api<{ friends: any[] }>('/api/friends')).friends
  }
  if (game.panel === 'guild') game.guilds = (await api<{ guilds: any[] }>('/api/guilds')).guilds
  if (game.panel === 'party') game.party = (await api<{ party: any }>('/api/party')).party
}

/** 将技能元素标识转换成属性面板里的中文说明。 */
const elements: Record<string, string> = {
  physical: '物理',
  fire: '火',
  water: '水',
  thunder: '雷',
  wind: '风',
  earth: '土',
}

/** 当前角色档案或快照视图，用于派生面板与位置状态。 */
const who = computed(() => game.profile)
/** 从角色当前地图 ID 查找中文地图名称。 */
const mapName = computed(() => game.config?.maps?.find((item: { id: string }) => item.id === who.value?.mapId)?.name ?? '')
/** 当前武器允许放入技能栏的技能模板列表。 */
const weaponSkills = computed(() => (game.config?.skills ?? []).filter((skill: { weapon?: string }) => skill.weapon === who.value?.weaponType))
/** 按角色技能栏 ID 顺序解析技能模板，保持栏位对应关系。 */
const barSkills = computed(() => (who.value?.loadout ?? []).map((id: string) => (game.config?.skills ?? []).find((skill: { id: string }) => skill.id === id)))
/** 任务按主线、支线分成两栏。空的一栏不显示。 */
function questLanes<T extends { kind?: string }>(list: T[] | undefined) {
  const rows = list ?? []
  return [
    { id: 'main' as const, label: '主线', rows: rows.filter((quest) => quest.kind === 'main') },
    { id: 'side' as const, label: '支线', rows: rows.filter((quest) => quest.kind !== 'main') },
  ].filter((lane) => lane.rows.length)
}
/** 当前设为主战的灵伴，面板展示与技能入口共用。 */
const activePet = computed(() => who.value?.pets?.find((pet: { active: boolean }) => pet.active) ?? null)
/** 累计五项自行分配的潜力，用于角色属性展示。 */
const spentPoints = computed(() => {
  const attrs = who.value?.attributes
  if (!attrs) return 0
  return (attrs.vit ?? 0) + (attrs.mag ?? 0) + (attrs.str ?? 0) + (attrs.agi ?? 0) + (attrs.end ?? 0)
})
/** 将服务器战斗面板整理成伤害、防御、暴击等成对展示行。 */
const combatRows = computed(() => {
  const stats = who.value?.stats
  if (!stats) return []
  return [
    ['伤害', stats.atk, '灵力', Math.round((stats.spell ?? 0) * 10) / 10],
    ['防御', stats.def, '速度', stats.speed],
    ['暴击', `${Math.round(stats.critRate * 1000) / 10}%`, '出手', `${Math.round(stats.attackInterval / 100) / 10} 秒`],
  ]
})

/** 将当前值与上限转换为零到百分之百的界面进度条宽度。 */
function barWidth(current: number, max: number) {
  if (!max) return '0%'
  return `${Math.min(100, Math.max(0, (current / max) * 100))}%`
}
/** 按固定顺序展示武器、采集、制造与料理熟练。 */
const lifeTracks = computed(() => {
  const tracks = who.value?.tracks
  if (!tracks) return []
  return [
    ['武器熟练', tracks.weapon],
    ['采集', tracks.gather],
    ['制造', tracks.craft],
    ['料理', tracks.cook],
  ]
})

/** 把熟练经验转换成进度条宽度，缺失上限时显示为空进度。 */
function trackWidth(track: { exp: number; expMax: number } | undefined) {
  if (!track?.expMax) return '0%'
  return `${Math.min(100, (track.exp / track.expMax) * 100)}%`
}

/** 从技能配置组合消耗、冷却、倍率和特殊效果说明。 */
function skillNote(skill: { mp?: number; cooldown?: number; coefficient?: number; aoe?: boolean; healPct?: number; forceCrit?: boolean; tauntMs?: number; element?: string }) {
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

/** 将增益类型、比例和剩余秒数转换成面板提示。 */
function buffText(buff: { stat: string; value: number; until: number }) {
  const name: Record<string, string> = { atkPct: '攻击', defPct: '防御', critRate: '暴击', speedPct: '移速' }
  const left = Math.max(0, Math.ceil((buff.until - Date.now()) / 1000))
  return `${name[buff.stat] ?? buff.stat} +${Math.round(buff.value * 1000) / 10}% · ${left} 秒`
}

function itemShelf(item: { bin?: string }) {
  return item.bin === 'stock' || item.bin === 'keeps' ? item.bin : 'sundry'
}
function shelfCount(id: string) {
  return (game.profile?.bank ?? []).filter((item: { bin?: string }) => itemShelf(item) === id).length
}
const shelfItems = computed(() => (game.profile?.bank ?? []).filter((item: { bin?: string }) => itemShelf(item) === bankShelf.value))
const shelfLabel = computed(() => shelfRows.find((row) => row.id === bankShelf.value)?.name ?? '杂物仓')
const bankCap = computed(() => Number(game.config?.constants?.bankCap ?? 80))

/** 存、取或在三间仓之间挪。数量按整摞走，不另收费。 */
function storeItem(direction: 'deposit' | 'withdraw' | 'shift', bin?: string) {
  if (!picked.value) return
  const body: { itemId: string; direction: string; count: number; bin?: string } = {
    itemId: picked.value.id,
    direction,
    count: picked.value.count,
  }
  if (direction === 'deposit') body.bin = bankShelf.value
  if (direction === 'shift' && bin) body.bin = bin
  void game.act('/api/storage', body).then(() => {
    pickedId.value = null
  })
}

const dyeRows = computed(() => (game.config?.dyes ?? game.profile?.dyes ?? []) as { id: string; name: string; coat: string; trim: string; hair: string; blurb: string }[])
const dyePick = ref('')
const wornDyeId = computed(() => String(game.profile?.dye || 'tea'))
const shownDye = computed(() => dyeRows.value.find((row) => row.id === (dyePick.value || wornDyeId.value)) ?? dyeRows.value.find((row) => row.id === 'tea'))
const sashRows = computed(() => (game.config?.sashes ?? game.profile?.sashes ?? []) as { id: string; name: string; color: string; blurb: string }[])
const sashPick = ref('')
const wornSashId = computed(() => String(game.profile?.sash || 'plain'))
const shownSash = computed(() => sashRows.value.find((row) => row.id === (sashPick.value || wornSashId.value)) ?? sashRows.value.find((row) => row.id === 'plain'))
const previewLook = computed(() => lookForSelf(game.profile?.weaponType, shownDye.value, sashOf(shownSash.value?.id, sashRows.value)))
const trailName = ref('')
const visitName = ref('')
const visitPick = ref('gate')
const teaName = ref('')
const teaPick = ref('own')
const teaWithPick = ref('across')
const teaMode = ref<'alone' | 'with'>('alone')
const laneTab = ref<'qin' | 'board' | 'bird' | 'eave'>('qin')
const qinPick = ref('fall')
const boardPick = ref('first')
const boardWithPick = ref('quiet')
const boardName = ref('')
const boardMode = ref<'alone' | 'with'>('alone')
const yardTab = ref<'sweep' | 'linen' | 'well' | 'slip'>('sweep')
const clothPick = ref('plain')
const slipPick = ref('open')
const nicheTab = ref<'scent' | 'bell' | 'offer' | 'greet'>('scent')
const scentPick = ref('plain')
const offerPick = ref('plum')
const greetPick = ref('still')
const greetWithPick = ref('share')
const greetName = ref('')
const greetMode = ref<'alone' | 'with'>('alone')
const bedTab = ref<'soil' | 'twig' | 'leaf' | 'plot'>('soil')
const twigPick = ref('rush')
const plotPick = ref('still')
const plotWithPick = ref('share')
const plotName = ref('')
const plotMode = ref<'alone' | 'with'>('alone')
const hallTab = ref<'ink' | 'sheet' | 'desk' | 'say'>('ink')
const sheetPick = ref('bare')
const sayPick = ref('still')
const sayWithPick = ref('share')
const sayName = ref('')
const sayMode = ref<'alone' | 'with'>('alone')
const stoveTab = ref<'wood' | 'bowl' | 'soot' | 'kin'>('wood')
const bowlPick = ref('clear')
const kinPick = ref('still')
const kinWithPick = ref('share')
const kinName = ref('')
const kinMode = ref<'alone' | 'with'>('alone')
const cribTab = ref<'hay' | 'mash' | 'trough' | 'oat'>('hay')
const mashPick = ref('dry')
const oatPick = ref('still')
const oatWithPick = ref('share')
const oatName = ref('')
const oatMode = ref<'alone' | 'with'>('alone')
const millTab = ref<'grind' | 'sieve' | 'quern' | 'ask'>('grind')
const sievePick = ref('qiao')
const millPick = ref('still')
const millWithPick = ref('share')
const millName = ref('')
const millMode = ref<'alone' | 'with'>('alone')
const loomTab = ref<'needle' | 'motif' | 'frame' | 'ask'>('needle')
const motifPick = ref('yun')
const loomPick = ref('still')
const loomWithPick = ref('share')
const loomName = ref('')
const loomMode = ref<'alone' | 'with'>('alone')
const kilnTab = ref<'blank' | 'glaze' | 'wheel' | 'ask'>('blank')
const glazePick = ref('qing')
const kilnPick = ref('still')
const kilnWithPick = ref('share')
const kilnName = ref('')
const kilnMode = ref<'alone' | 'with'>('alone')
const ridgeTab = ref<'brew' | 'pair' | 'anvil' | 'ask'>('brew')
const pairPick = ref('beside')
const giltPick = ref('still')
const giltWithPick = ref('share')
const giltName = ref('')
const giltMode = ref<'alone' | 'with'>('alone')
const schoolTab = ref<'seat' | 'drill' | 'errand'>('seat')
const drillPick = ref('breath')
const errandPick = ref('sweep')
const kiteTab = ref<'lift' | 'face' | 'reel' | 'ask'>('lift')
const facePick = ref('yan')
const kitePick = ref('still')
const kiteWithPick = ref('share')
const kiteName = ref('')
const kiteMode = ref<'alone' | 'with'>('alone')
const starTab = ref<'gaze' | 'chart' | 'wipe' | 'ask'>('gaze')
const chartPick = ref('sparse')
const starPick = ref('still')
const starWithPick = ref('share')
const starName = ref('')
const starMode = ref<'alone' | 'with'>('alone')
const wineTab = ref<'warm' | 'mug' | 'slab' | 'ask'>('warm')
const mugPick = ref('clay')
const winePick = ref('still')
const wineWithPick = ref('share')
const wineName = ref('')
const wineMode = ref<'alone' | 'with'>('alone')
const fanTab = ref<'spread' | 'vane' | 'swish' | 'ask'>('spread')
const vanePick = ref('bamboo')
const fanPick = ref('still')
const fanWithPick = ref('share')
const fanName = ref('')
const fanMode = ref<'alone' | 'with'>('alone')
const floraTab = ref<'arrange' | 'bloom' | 'vase' | 'ask'>('arrange')
const bloomPick = ref('orchid')
const floraPick = ref('still')
const floraWithPick = ref('share')
const floraName = ref('')
const floraMode = ref<'alone' | 'with'>('alone')
const parasolTab = ref<'hoist' | 'canopy' | 'whisk' | 'ask'>('hoist')
const canopyPick = ref('oil')
const parasolPick = ref('still')
const parasolWithPick = ref('share')
const parasolName = ref('')
const parasolMode = ref<'alone' | 'with'>('alone')
const pastryTab = ref<'steam' | 'cake' | 'tray' | 'ask'>('steam')
const cakePick = ref('sugar')
const pastryPick = ref('still')
const pastryWithPick = ref('share')
const pastryName = ref('')
const pastryMode = ref<'alone' | 'with'>('alone')
const sugarTab = ref<'paint' | 'candy' | 'plank' | 'ask'>('paint')
const candyPick = ref('dragon')
const sugarPick = ref('still')
const sugarWithPick = ref('share')
const sugarName = ref('')
const sugarMode = ref<'alone' | 'with'>('alone')
const knotTab = ref<'braid' | 'cord' | 'fray' | 'ask'>('braid')
const cordPick = ref('panchang')
const knotPick = ref('still')
const knotWithPick = ref('share')
const knotName = ref('')
const knotMode = ref<'alone' | 'with'>('alone')
const lookName = ref('')
const lookPick = ref('')
const savedLooks = computed(() => (game.profile?.looks ?? []) as { id: string; name: string; dye?: string; mount?: string; sash?: string; label?: string }[])
const shownSaved = computed(() => savedLooks.value.find((row) => row.id === lookPick.value))
const wardrobeLook = computed(() => {
  const row = shownSaved.value
  const dyeId = row ? (row.dye || 'tea') : wornDyeId.value
  const sashId = sashPick.value || (row ? row.sash : game.profile?.sash)
  return lookForSelf(game.profile?.weaponType, dyeRows.value.find((item) => item.id === dyeId), sashOf(sashId, sashRows.value))
})
const wardrobeMount = computed(() => (shownSaved.value ? shownSaved.value.mount || '' : String(game.profile?.mount || '')))
const clock = ref(Date.now())
let castClock = 0
onMounted(() => {
  castClock = window.setInterval(() => {
    clock.value = Date.now()
  }, 1000)
})
onBeforeUnmount(() => window.clearInterval(castClock))
const castUntil = computed(() => Number(game.snap?.self?.castUntil || game.profile?.castUntil || 0))
const castLeft = computed(() => Math.max(0, castUntil.value - clock.value))
const castReadyNow = computed(() => castLeft.value <= 0)
const pinchUntil = computed(() => Number(game.snap?.self?.pinchUntil || game.profile?.pinchUntil || 0))
const pinchLeft = computed(() => Math.max(0, pinchUntil.value - clock.value))
const pinchReadyNow = computed(() => pinchLeft.value <= 0)
const visitLines = computed(() => (game.profile?.visit?.lines ?? []) as { id: string; text: string }[])
const sprigCount = computed(() => Number(game.profile?.sprig || 0))
const teaAlone = computed(() => (game.profile?.tea?.alone ?? []) as { id: string; text: string }[])
const teaWithLines = computed(() => (game.profile?.tea?.with ?? []) as { id: string; text: string }[])
const teaLeft = computed(() => Math.max(0, Number(game.profile?.tea?.until || 0) - clock.value))
const teaReadyNow = computed(() => teaLeft.value <= 0)
const onLake = computed(() => (game.snap?.mapId || game.profile?.mapId) === 'wild_moonlake')
const lampToday = computed(() => Boolean(game.profile?.lamp?.today))
const lampRows = computed(() => (game.profile?.lamp?.rows ?? []) as { name?: string }[])
const qinTunes = computed(() => (game.profile?.lane?.qin?.tunes ?? []) as { id: string; name: string; text: string }[])
const qinLeft = computed(() => Math.max(0, Number(game.profile?.lane?.qin?.until || 0) - clock.value))
const qinReadyNow = computed(() => qinLeft.value <= 0)
const boardAloneLines = computed(() => (game.profile?.lane?.board?.alone ?? []) as { id: string; text: string; reply?: string }[])
const boardWithLines = computed(() => (game.profile?.lane?.board?.with ?? []) as { id: string; text: string }[])
const boardLeft = computed(() => Math.max(0, Number(game.profile?.lane?.board?.until || 0) - clock.value))
const boardReadyNow = computed(() => boardLeft.value <= 0)
const boardStoneId = computed(() => (boardMode.value === 'with' ? boardWithPick.value : boardPick.value))
const birdToday = computed(() => Boolean(game.profile?.lane?.bird?.today))
const birdRows = computed(() => (game.profile?.lane?.bird?.rows ?? []) as { name?: string }[])
const eaveLeft = computed(() => Math.max(0, Number(game.profile?.lane?.eave?.until || 0) - clock.value))
const eaveReadyNow = computed(() => eaveLeft.value <= 0)
const eaveRaining = computed(() => Boolean(game.profile?.lane?.eave?.raining))
const onTownLane = computed(() => (game.snap?.mapId || game.profile?.mapId) === 'town_starfall')
const yardCloths = computed(() => (game.profile?.yard?.linen?.cloths ?? []) as { id: string; name: string; color?: string; text: string }[])
const yardLines = computed(() => (game.profile?.yard?.slip?.lines ?? []) as { id: string; text: string }[])
const sweepToday = computed(() => Boolean(game.profile?.yard?.sweep?.today))
const linenToday = computed(() => Boolean(game.profile?.yard?.linen?.today))
const slipToday = computed(() => Boolean(game.profile?.yard?.slip?.today))
const wellLeft = computed(() => Math.max(0, Number(game.profile?.yard?.well?.until || 0) - clock.value))
const wellReadyNow = computed(() => wellLeft.value <= 0)
const slipReadLeft = computed(() => Math.max(0, Number(game.profile?.yard?.slip?.until || 0) - clock.value))
const slipReadyNow = computed(() => slipReadLeft.value <= 0)
const sweepRows = computed(() => (game.profile?.yard?.sweep?.rows ?? []) as { name?: string }[])
const linenRows = computed(() => (game.profile?.yard?.linen?.rows ?? []) as { name?: string; clothName?: string }[])
const slipRows = computed(() => (game.profile?.yard?.slip?.rows ?? []) as { name?: string; text?: string }[])
const nicheScents = computed(() => (game.profile?.niche?.scent?.scents ?? []) as { id: string; name: string; color?: string; text: string }[])
const nicheOffers = computed(() => (game.profile?.niche?.offer?.offers ?? []) as { id: string; name: string; color?: string; text: string }[])
const greetAloneLines = computed(() => (game.profile?.niche?.greet?.alone ?? []) as { id: string; text: string }[])
const greetWithLines = computed(() => (game.profile?.niche?.greet?.with ?? []) as { id: string; text: string }[])
const scentToday = computed(() => Boolean(game.profile?.niche?.scent?.today))
const offerToday = computed(() => Boolean(game.profile?.niche?.offer?.today))
const bellLeft = computed(() => Math.max(0, Number(game.profile?.niche?.bell?.until || 0) - clock.value))
const bellReadyNow = computed(() => bellLeft.value <= 0)
const greetLeft = computed(() => Math.max(0, Number(game.profile?.niche?.greet?.until || 0) - clock.value))
const greetReadyNow = computed(() => greetLeft.value <= 0)
const scentRows = computed(() => (game.profile?.niche?.scent?.rows ?? []) as { name?: string; scentName?: string }[])
const offerRows = computed(() => (game.profile?.niche?.offer?.rows ?? []) as { name?: string; offerName?: string }[])
const bedTwigs = computed(() => (game.profile?.bed?.twig?.twigs ?? []) as { id: string; name: string; color?: string; text: string }[])
const plotAloneLines = computed(() => (game.profile?.bed?.plot?.alone ?? []) as { id: string; text: string }[])
const plotWithLines = computed(() => (game.profile?.bed?.plot?.with ?? []) as { id: string; text: string }[])
const soilToday = computed(() => Boolean(game.profile?.bed?.soil?.today))
const twigToday = computed(() => Boolean(game.profile?.bed?.twig?.today))
const leafLeft = computed(() => Math.max(0, Number(game.profile?.bed?.leaf?.until || 0) - clock.value))
const leafReadyNow = computed(() => leafLeft.value <= 0)
const plotLeft = computed(() => Math.max(0, Number(game.profile?.bed?.plot?.until || 0) - clock.value))
const plotReadyNow = computed(() => plotLeft.value <= 0)
const hallSheets = computed(() => (game.profile?.hall?.sheet?.sheets ?? []) as { id: string; name: string; color?: string; text: string }[])
const sayAloneLines = computed(() => (game.profile?.hall?.say?.alone ?? []) as { id: string; text: string }[])
const sayWithLines = computed(() => (game.profile?.hall?.say?.with ?? []) as { id: string; text: string }[])
const inkToday = computed(() => Boolean(game.profile?.hall?.ink?.today))
const sheetToday = computed(() => Boolean(game.profile?.hall?.sheet?.today))
const deskLeft = computed(() => Math.max(0, Number(game.profile?.hall?.desk?.until || 0) - clock.value))
const deskReadyNow = computed(() => deskLeft.value <= 0)
const sayLeft = computed(() => Math.max(0, Number(game.profile?.hall?.say?.until || 0) - clock.value))
const sayReadyNow = computed(() => sayLeft.value <= 0)
const inkRows = computed(() => (game.profile?.hall?.ink?.rows ?? []) as { name?: string }[])
const sheetRows = computed(() => (game.profile?.hall?.sheet?.rows ?? []) as { name?: string; sheetName?: string }[])
const stoveBowls = computed(() => (game.profile?.stove?.bowl?.bowls ?? []) as { id: string; name: string; color?: string; text: string }[])
const kinAloneLines = computed(() => (game.profile?.stove?.kin?.alone ?? []) as { id: string; text: string }[])
const kinWithLines = computed(() => (game.profile?.stove?.kin?.with ?? []) as { id: string; text: string }[])
const woodToday = computed(() => Boolean(game.profile?.stove?.wood?.today))
const bowlToday = computed(() => Boolean(game.profile?.stove?.bowl?.today))
const sootLeft = computed(() => Math.max(0, Number(game.profile?.stove?.soot?.until || 0) - clock.value))
const sootReadyNow = computed(() => sootLeft.value <= 0)
const kinLeft = computed(() => Math.max(0, Number(game.profile?.stove?.kin?.until || 0) - clock.value))
const kinReadyNow = computed(() => kinLeft.value <= 0)
const woodRows = computed(() => (game.profile?.stove?.wood?.rows ?? []) as { name?: string }[])
const bowlRows = computed(() => (game.profile?.stove?.bowl?.rows ?? []) as { name?: string; bowlName?: string }[])
const cribMashes = computed(() => (game.profile?.crib?.mash?.mashes ?? []) as { id: string; name: string; color?: string; text: string }[])
const oatAloneLines = computed(() => (game.profile?.crib?.oat?.alone ?? []) as { id: string; text: string }[])
const oatWithLines = computed(() => (game.profile?.crib?.oat?.with ?? []) as { id: string; text: string }[])
const hayToday = computed(() => Boolean(game.profile?.crib?.hay?.today))
const mashToday = computed(() => Boolean(game.profile?.crib?.mash?.today))
const troughLeft = computed(() => Math.max(0, Number(game.profile?.crib?.trough?.until || 0) - clock.value))
const troughReadyNow = computed(() => troughLeft.value <= 0)
const oatLeft = computed(() => Math.max(0, Number(game.profile?.crib?.oat?.until || 0) - clock.value))
const oatReadyNow = computed(() => oatLeft.value <= 0)
const hayRows = computed(() => (game.profile?.crib?.hay?.rows ?? []) as { name?: string }[])
const mashRows = computed(() => (game.profile?.crib?.mash?.rows ?? []) as { name?: string; mashName?: string }[])
const millSieves = computed(() => (game.profile?.mill?.sieve?.sieves ?? []) as { id: string; name: string; color?: string; text: string }[])
const millAloneLines = computed(() => (game.profile?.mill?.ask?.alone ?? []) as { id: string; text: string }[])
const millWithLines = computed(() => (game.profile?.mill?.ask?.with ?? []) as { id: string; text: string }[])
const grindToday = computed(() => Boolean(game.profile?.mill?.grind?.today))
const sieveToday = computed(() => Boolean(game.profile?.mill?.sieve?.today))
const quernLeft = computed(() => Math.max(0, Number(game.profile?.mill?.quern?.until || 0) - clock.value))
const quernReadyNow = computed(() => quernLeft.value <= 0)
const millLeft = computed(() => Math.max(0, Number(game.profile?.mill?.ask?.until || 0) - clock.value))
const millReadyNow = computed(() => millLeft.value <= 0)
const grindRows = computed(() => (game.profile?.mill?.grind?.rows ?? []) as { name?: string }[])
const sieveRows = computed(() => (game.profile?.mill?.sieve?.rows ?? []) as { name?: string; sieveName?: string }[])
const loomMotifs = computed(() => (game.profile?.loom?.motif?.motifs ?? []) as { id: string; name: string; color?: string; text: string }[])
const loomAloneLines = computed(() => (game.profile?.loom?.ask?.alone ?? []) as { id: string; text: string }[])
const loomWithLines = computed(() => (game.profile?.loom?.ask?.with ?? []) as { id: string; text: string }[])
const needleToday = computed(() => Boolean(game.profile?.loom?.needle?.today))
const motifToday = computed(() => Boolean(game.profile?.loom?.motif?.today))
const frameLeft = computed(() => Math.max(0, Number(game.profile?.loom?.frame?.until || 0) - clock.value))
const frameReadyNow = computed(() => frameLeft.value <= 0)
const loomLeft = computed(() => Math.max(0, Number(game.profile?.loom?.ask?.until || 0) - clock.value))
const loomReadyNow = computed(() => loomLeft.value <= 0)
const needleRows = computed(() => (game.profile?.loom?.needle?.rows ?? []) as { name?: string }[])
const motifRows = computed(() => (game.profile?.loom?.motif?.rows ?? []) as { name?: string; motifName?: string }[])
const kilnGlazes = computed(() => (game.profile?.kiln?.glaze?.glazes ?? []) as { id: string; name: string; color?: string; text: string }[])
const kilnAloneLines = computed(() => (game.profile?.kiln?.ask?.alone ?? []) as { id: string; text: string }[])
const kilnWithLines = computed(() => (game.profile?.kiln?.ask?.with ?? []) as { id: string; text: string }[])
const blankToday = computed(() => Boolean(game.profile?.kiln?.blank?.today))
const glazeToday = computed(() => Boolean(game.profile?.kiln?.glaze?.today))
const wheelLeft = computed(() => Math.max(0, Number(game.profile?.kiln?.wheel?.until || 0) - clock.value))
const wheelReadyNow = computed(() => wheelLeft.value <= 0)
const kilnLeft = computed(() => Math.max(0, Number(game.profile?.kiln?.ask?.until || 0) - clock.value))
const kilnReadyNow = computed(() => kilnLeft.value <= 0)
const blankRows = computed(() => (game.profile?.kiln?.blank?.rows ?? []) as { name?: string }[])
const glazeRows = computed(() => (game.profile?.kiln?.glaze?.rows ?? []) as { name?: string; glazeName?: string }[])
const ridgePairs = computed(() => (game.profile?.ridge?.pair?.pairs ?? []) as { id: string; name: string; color?: string; text: string }[])
const giltAloneLines = computed(() => (game.profile?.ridge?.ask?.alone ?? []) as { id: string; text: string }[])
const giltWithLines = computed(() => (game.profile?.ridge?.ask?.with ?? []) as { id: string; text: string }[])
const brewToday = computed(() => Boolean(game.profile?.ridge?.brew?.today))
const pairToday = computed(() => Boolean(game.profile?.ridge?.pair?.today))
const anvilLeft = computed(() => Math.max(0, Number(game.profile?.ridge?.anvil?.until || 0) - clock.value))
const anvilReadyNow = computed(() => anvilLeft.value <= 0)
const giltLeft = computed(() => Math.max(0, Number(game.profile?.ridge?.ask?.until || 0) - clock.value))
const giltReadyNow = computed(() => giltLeft.value <= 0)
const brewRows = computed(() => (game.profile?.ridge?.brew?.rows ?? []) as { name?: string }[])
const nestRows = computed(() => (game.profile?.ridge?.pair?.rows ?? []) as { name?: string; pairName?: string; pet?: string }[])
const soilRows = computed(() => (game.profile?.bed?.soil?.rows ?? []) as { name?: string }[])
const twigRows = computed(() => (game.profile?.bed?.twig?.rows ?? []) as { name?: string; twigName?: string }[])

function stoneCells(id: string) {
  if (id === 'yield' || id === 'slow') return [4]
  if (id === 'watch') return []
  if (id === 'corner') return [0]
  return [0, 8]
}

function sitTea() {
  if (!teaReadyNow.value) return
  if (teaMode.value === 'with') {
    if (!teaName.value.trim()) return
    void game.act('/api/tea', { id: teaWithPick.value, name: teaName.value.trim() })
    return
  }
  void game.act('/api/tea', { id: teaPick.value })
}

function playQin() {
  if (!qinReadyNow.value) return
  void game.act('/api/qin', { id: qinPick.value })
}

function hearQin() {
  if (!qinReadyNow.value) return
  void game.act('/api/qin', { listen: true })
}

function sitBoard() {
  if (!boardReadyNow.value) return
  if (boardMode.value === 'with') {
    if (!boardName.value.trim()) return
    void game.act('/api/board', { id: boardWithPick.value, name: boardName.value.trim() })
    return
  }
  void game.act('/api/board', { id: boardPick.value })
}

function walkSquare() {
  const square = game.profile?.lane?.bird?.square
  if (!square) return
  game.go(Number(square.x), Number(square.y))
}

function walkPorch() {
  const porch = game.profile?.lane?.eave?.porch
  if (!porch) return
  game.go(Number(porch.x), Number(porch.y))
}

function walkYard(kind: 'sweep' | 'linen' | 'well' | 'slip') {
  const spot = game.profile?.yard?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function hangLinen() {
  if (linenToday.value) return
  void game.act('/api/linen', { id: clothPick.value })
}

function postSlip() {
  if (slipToday.value) return
  void game.act('/api/slip', { id: slipPick.value })
}

function readSlip() {
  if (!slipReadyNow.value) return
  void game.act('/api/slip', { listen: true })
}

function walkNiche(kind: 'scent' | 'bell' | 'offer' | 'greet') {
  const spot = game.profile?.niche?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function lightScent() {
  if (scentToday.value) return
  void game.act('/api/scent', { id: scentPick.value })
}

function placeOffer() {
  if (offerToday.value) return
  void game.act('/api/offer', { id: offerPick.value })
}

function askGreet() {
  if (!greetReadyNow.value) return
  if (greetMode.value === 'with') {
    if (!greetName.value.trim()) return
    void game.act('/api/greet', { id: greetWithPick.value, name: greetName.value.trim() })
    return
  }
  void game.act('/api/greet', { id: greetPick.value })
}

function walkBed(kind: 'soil' | 'twig' | 'leaf' | 'plot') {
  const spot = game.profile?.bed?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function plantTwig() {
  if (twigToday.value) return
  void game.act('/api/twig', { id: twigPick.value })
}

function askPlot() {
  if (!plotReadyNow.value) return
  if (plotMode.value === 'with') {
    if (!plotName.value.trim()) return
    void game.act('/api/bed', { id: plotWithPick.value, name: plotName.value.trim() })
    return
  }
  void game.act('/api/bed', { id: plotPick.value })
}

function walkHall(kind: 'ink' | 'sheet' | 'desk' | 'say') {
  const spot = game.profile?.hall?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function laySheet() {
  if (sheetToday.value) return
  void game.act('/api/sheet', { id: sheetPick.value })
}

function askSay() {
  if (!sayReadyNow.value) return
  if (sayMode.value === 'with') {
    if (!sayName.value.trim()) return
    void game.act('/api/say', { id: sayWithPick.value, name: sayName.value.trim() })
    return
  }
  void game.act('/api/say', { id: sayPick.value })
}

function walkStove(kind: 'wood' | 'bowl' | 'soot' | 'kin') {
  const spot = game.profile?.stove?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function warmBowl() {
  if (bowlToday.value) return
  void game.act('/api/bowl', { id: bowlPick.value })
}

function walkCrib(kind: 'hay' | 'mash' | 'trough' | 'oat') {
  const spot = game.profile?.crib?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setMash() {
  if (mashToday.value) return
  void game.act('/api/mash', { id: mashPick.value })
}

function askCrib() {
  if (!oatReadyNow.value) return
  if (oatMode.value === 'with') {
    if (!oatName.value.trim()) return
    void game.act('/api/oat', { id: oatWithPick.value, name: oatName.value.trim() })
    return
  }
  void game.act('/api/oat', { id: oatPick.value })
}

function walkMill(kind: 'grind' | 'sieve' | 'quern' | 'ask') {
  const spot = game.profile?.mill?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setSieve() {
  if (sieveToday.value) return
  void game.act('/api/sieve', { id: sievePick.value })
}

function askMill() {
  if (!millReadyNow.value) return
  if (millMode.value === 'with') {
    if (!millName.value.trim()) return
    void game.act('/api/mill', { id: millWithPick.value, name: millName.value.trim() })
    return
  }
  void game.act('/api/mill', { id: millPick.value })
}

function walkLoom(kind: 'needle' | 'motif' | 'frame' | 'ask') {
  const spot = game.profile?.loom?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setMotif() {
  if (motifToday.value) return
  void game.act('/api/motif', { id: motifPick.value })
}

function askLoom() {
  if (!loomReadyNow.value) return
  if (loomMode.value === 'with') {
    if (!loomName.value.trim()) return
    void game.act('/api/loom', { id: loomWithPick.value, name: loomName.value.trim() })
    return
  }
  void game.act('/api/loom', { id: loomPick.value })
}

function walkKiln(kind: 'blank' | 'glaze' | 'wheel' | 'ask') {
  const spot = game.profile?.kiln?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setGlaze() {
  if (glazeToday.value) return
  void game.act('/api/glaze', { id: glazePick.value })
}

function askKiln() {
  if (!kilnReadyNow.value) return
  if (kilnMode.value === 'with') {
    if (!kilnName.value.trim()) return
    void game.act('/api/kiln', { id: kilnWithPick.value, name: kilnName.value.trim() })
    return
  }
  void game.act('/api/kiln', { id: kilnPick.value })
}

function walkRidge(kind: 'brew' | 'pair' | 'anvil' | 'ask') {
  const spot = game.profile?.ridge?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setPair() {
  if (pairToday.value) return
  void game.act('/api/pair', { id: pairPick.value })
}

function askGilt() {
  if (!giltReadyNow.value) return
  if (giltMode.value === 'with') {
    if (!giltName.value.trim()) return
    void game.act('/api/gilt', { id: giltWithPick.value, name: giltName.value.trim() })
    return
  }
  void game.act('/api/gilt', { id: giltPick.value })
}

const schoolDrills = computed(() => (game.profile?.school?.drill?.drills ?? []) as { id: string; name: string; color?: string; text: string }[])
const schoolErrands = computed(() => (game.profile?.school?.errand?.errands ?? []) as { id: string; name: string; text: string }[])
const seatDone = computed(() => Boolean(game.profile?.school?.seat?.done))
const drillToday = computed(() => Boolean(game.profile?.school?.drill?.today))
const errandToday = computed(() => Boolean(game.profile?.school?.errand?.today))
const errandHanded = computed(() => Boolean(game.profile?.school?.errand?.handed))
const errandId = computed(() => String(game.profile?.school?.errand?.id || ''))
const seatRows = computed(() => (game.profile?.school?.seat?.rows ?? []) as { name?: string }[])
const drillRows = computed(() => (game.profile?.school?.drill?.rows ?? []) as { name?: string; drillName?: string }[])
const errandLoops = computed(() => (game.profile?.school?.errand?.loops ?? {}) as { sweep?: boolean; bird?: boolean; slip?: boolean })

function walkSchool(kind: 'seat' | 'drill' | 'errand') {
  const spot = game.profile?.school?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function practiceDrill() {
  if (drillToday.value || !seatDone.value) return
  void game.act('/api/drill', { id: drillPick.value })
}

function takeErrand() {
  if (errandToday.value || !seatDone.value) return
  void game.act('/api/errand', { id: errandPick.value, act: 'take' })
}

function handErrand() {
  if (!errandToday.value || errandHanded.value) return
  void game.act('/api/errand', { id: errandId.value || errandPick.value, act: 'hand' })
}

function loopReady(id: string) {
  const loops = errandLoops.value
  return Boolean(loops[id as 'sweep' | 'bird' | 'slip'])
}

const kiteFaceRows = computed(() => (game.profile?.kite?.face?.faces ?? []) as { id: string; name: string; color?: string; text: string }[])
const kiteAloneLines = computed(() => (game.profile?.kite?.ask?.alone ?? []) as { id: string; text: string }[])
const kiteWithLines = computed(() => (game.profile?.kite?.ask?.with ?? []) as { id: string; text: string }[])
const liftToday = computed(() => Boolean(game.profile?.kite?.lift?.today))
const faceToday = computed(() => Boolean(game.profile?.kite?.face?.today))
const reelLeft = computed(() => Math.max(0, Number(game.profile?.kite?.reel?.until || 0) - clock.value))
const reelReadyNow = computed(() => reelLeft.value <= 0)
const kiteLeft = computed(() => Math.max(0, Number(game.profile?.kite?.ask?.until || 0) - clock.value))
const kiteReadyNow = computed(() => kiteLeft.value <= 0)
const liftRows = computed(() => (game.profile?.kite?.lift?.rows ?? []) as { name?: string }[])
const shownFaces = computed(() => (game.profile?.kite?.face?.rows ?? []) as { name?: string; faceName?: string }[])

function walkKite(kind: 'lift' | 'face' | 'reel' | 'ask') {
  const spot = game.profile?.kite?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setKiteFace() {
  if (faceToday.value) return
  void game.act('/api/face', { id: facePick.value })
}

function askKite() {
  if (!kiteReadyNow.value) return
  if (kiteMode.value === 'with') {
    if (!kiteName.value.trim()) return
    void game.act('/api/kite', { id: kiteWithPick.value, name: kiteName.value.trim() })
    return
  }
  void game.act('/api/kite', { id: kitePick.value })
}

const starChartRows = computed(() => (game.profile?.star?.chart?.charts ?? []) as { id: string; name: string; color?: string; text: string }[])
const starAloneLines = computed(() => (game.profile?.star?.ask?.alone ?? []) as { id: string; text: string }[])
const starWithLines = computed(() => (game.profile?.star?.ask?.with ?? []) as { id: string; text: string }[])
const gazeToday = computed(() => Boolean(game.profile?.star?.gaze?.today))
const chartToday = computed(() => Boolean(game.profile?.star?.chart?.today))
const wipeLeft = computed(() => Math.max(0, Number(game.profile?.star?.wipe?.until || 0) - clock.value))
const wipeReadyNow = computed(() => wipeLeft.value <= 0)
const starLeft = computed(() => Math.max(0, Number(game.profile?.star?.ask?.until || 0) - clock.value))
const starReadyNow = computed(() => starLeft.value <= 0)
const gazeRows = computed(() => (game.profile?.star?.gaze?.rows ?? []) as { name?: string }[])
const shownCharts = computed(() => (game.profile?.star?.chart?.rows ?? []) as { name?: string; chartName?: string }[])

function walkStar(kind: 'gaze' | 'chart' | 'wipe' | 'ask') {
  const spot = game.profile?.star?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setStarChart() {
  if (chartToday.value) return
  void game.act('/api/chart', { id: chartPick.value })
}

function askStar() {
  if (!starReadyNow.value) return
  if (starMode.value === 'with') {
    if (!starName.value.trim()) return
    void game.act('/api/star', { id: starWithPick.value, name: starName.value.trim() })
    return
  }
  void game.act('/api/star', { id: starPick.value })
}

const wineMugRows = computed(() => (game.profile?.wine?.mug?.mugs ?? []) as { id: string; name: string; color?: string; text: string }[])
const wineAloneLines = computed(() => (game.profile?.wine?.ask?.alone ?? []) as { id: string; text: string }[])
const wineWithLines = computed(() => (game.profile?.wine?.ask?.with ?? []) as { id: string; text: string }[])
const warmToday = computed(() => Boolean(game.profile?.wine?.warm?.today))
const mugToday = computed(() => Boolean(game.profile?.wine?.mug?.today))
const slabLeft = computed(() => Math.max(0, Number(game.profile?.wine?.slab?.until || 0) - clock.value))
const slabReadyNow = computed(() => slabLeft.value <= 0)
const wineLeft = computed(() => Math.max(0, Number(game.profile?.wine?.ask?.until || 0) - clock.value))
const wineReadyNow = computed(() => wineLeft.value <= 0)
const warmRows = computed(() => (game.profile?.wine?.warm?.rows ?? []) as { name?: string }[])
const shownMugs = computed(() => (game.profile?.wine?.mug?.rows ?? []) as { name?: string; mugName?: string }[])

function walkWine(kind: 'warm' | 'mug' | 'slab' | 'ask') {
  const spot = game.profile?.wine?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setWineMug() {
  if (mugToday.value) return
  void game.act('/api/mug', { id: mugPick.value })
}

function askWine() {
  if (!wineReadyNow.value) return
  if (wineMode.value === 'with') {
    if (!wineName.value.trim()) return
    void game.act('/api/wine', { id: wineWithPick.value, name: wineName.value.trim() })
    return
  }
  void game.act('/api/wine', { id: winePick.value })
}

const fanVaneRows = computed(() => (game.profile?.fan?.vane?.vanes ?? []) as { id: string; name: string; color?: string; text: string }[])
const fanAloneLines = computed(() => (game.profile?.fan?.ask?.alone ?? []) as { id: string; text: string }[])
const fanWithLines = computed(() => (game.profile?.fan?.ask?.with ?? []) as { id: string; text: string }[])
const spreadToday = computed(() => Boolean(game.profile?.fan?.spread?.today))
const vaneToday = computed(() => Boolean(game.profile?.fan?.vane?.today))
const swishLeft = computed(() => Math.max(0, Number(game.profile?.fan?.swish?.until || 0) - clock.value))
const swishReadyNow = computed(() => swishLeft.value <= 0)
const fanLeft = computed(() => Math.max(0, Number(game.profile?.fan?.ask?.until || 0) - clock.value))
const fanReadyNow = computed(() => fanLeft.value <= 0)
const spreadRows = computed(() => (game.profile?.fan?.spread?.rows ?? []) as { name?: string }[])
const shownVanes = computed(() => (game.profile?.fan?.vane?.rows ?? []) as { name?: string; vaneName?: string }[])

function walkFan(kind: 'spread' | 'vane' | 'swish' | 'ask') {
  const spot = game.profile?.fan?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setFanVane() {
  if (vaneToday.value) return
  void game.act('/api/vane', { id: vanePick.value })
}

function askFan() {
  if (!fanReadyNow.value) return
  if (fanMode.value === 'with') {
    if (!fanName.value.trim()) return
    void game.act('/api/fan', { id: fanWithPick.value, name: fanName.value.trim() })
    return
  }
  void game.act('/api/fan', { id: fanPick.value })
}

const floraBloomRows = computed(() => (game.profile?.flora?.bloom?.blooms ?? []) as { id: string; name: string; color?: string; text: string }[])
const floraAloneLines = computed(() => (game.profile?.flora?.ask?.alone ?? []) as { id: string; text: string }[])
const floraWithLines = computed(() => (game.profile?.flora?.ask?.with ?? []) as { id: string; text: string }[])
const arrangeToday = computed(() => Boolean(game.profile?.flora?.arrange?.today))
const bloomToday = computed(() => Boolean(game.profile?.flora?.bloom?.today))
const arrangeFull = computed(() => Number(game.profile?.flora?.arrange?.count || 0) >= Number(game.profile?.flora?.arrange?.cap || 6))
const bloomFull = computed(() => Number(game.profile?.flora?.bloom?.count || 0) >= Number(game.profile?.flora?.bloom?.cap || 6))
const vaseLeft = computed(() => Math.max(0, Number(game.profile?.flora?.vase?.until || 0) - clock.value))
const vaseReadyNow = computed(() => vaseLeft.value <= 0)
const floraLeft = computed(() => Math.max(0, Number(game.profile?.flora?.ask?.until || 0) - clock.value))
const floraReadyNow = computed(() => floraLeft.value <= 0)
const arrangeRows = computed(() => (game.profile?.flora?.arrange?.rows ?? []) as { name?: string }[])
const shownBlooms = computed(() => (game.profile?.flora?.bloom?.rows ?? []) as { name?: string; bloomName?: string }[])

function walkFlora(kind: 'arrange' | 'bloom' | 'vase' | 'ask') {
  const spot = game.profile?.flora?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setFloraBloom() {
  if (bloomToday.value || bloomFull.value) return
  void game.act('/api/bloom', { id: bloomPick.value })
}

function askFlora() {
  if (!floraReadyNow.value) return
  if (floraMode.value === 'with') {
    if (!floraName.value.trim()) return
    void game.act('/api/flora', { id: floraWithPick.value, name: floraName.value.trim() })
    return
  }
  void game.act('/api/flora', { id: floraPick.value })
}

const parasolCanopyRows = computed(() => (game.profile?.parasol?.canopy?.canopies ?? []) as { id: string; name: string; color?: string; text: string }[])
const parasolAloneLines = computed(() => (game.profile?.parasol?.ask?.alone ?? []) as { id: string; text: string }[])
const parasolWithLines = computed(() => (game.profile?.parasol?.ask?.with ?? []) as { id: string; text: string }[])
const hoistToday = computed(() => Boolean(game.profile?.parasol?.hoist?.today))
const canopyToday = computed(() => Boolean(game.profile?.parasol?.canopy?.today))
const hoistFull = computed(() => Number(game.profile?.parasol?.hoist?.count || 0) >= Number(game.profile?.parasol?.hoist?.cap || 6))
const canopyFull = computed(() => Number(game.profile?.parasol?.canopy?.count || 0) >= Number(game.profile?.parasol?.canopy?.cap || 6))
const whiskLeft = computed(() => Math.max(0, Number(game.profile?.parasol?.whisk?.until || 0) - clock.value))
const whiskReadyNow = computed(() => whiskLeft.value <= 0)
const parasolLeft = computed(() => Math.max(0, Number(game.profile?.parasol?.ask?.until || 0) - clock.value))
const parasolReadyNow = computed(() => parasolLeft.value <= 0)
const hoistRows = computed(() => (game.profile?.parasol?.hoist?.rows ?? []) as { name?: string }[])
const shownCanopies = computed(() => (game.profile?.parasol?.canopy?.rows ?? []) as { name?: string; canopyName?: string }[])

function walkParasol(kind: 'hoist' | 'canopy' | 'whisk' | 'ask') {
  const spot = game.profile?.parasol?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setParasolCanopy() {
  if (canopyToday.value || canopyFull.value) return
  void game.act('/api/canopy', { id: canopyPick.value })
}

function askParasol() {
  if (!parasolReadyNow.value) return
  if (parasolMode.value === 'with') {
    if (!parasolName.value.trim()) return
    void game.act('/api/parasol', { id: parasolWithPick.value, name: parasolName.value.trim() })
    return
  }
  void game.act('/api/parasol', { id: parasolPick.value })
}

const pastryCakeRows = computed(() => (game.profile?.pastry?.cake?.cakes ?? []) as { id: string; name: string; color?: string; text: string }[])
const pastryAloneLines = computed(() => (game.profile?.pastry?.ask?.alone ?? []) as { id: string; text: string }[])
const pastryWithLines = computed(() => (game.profile?.pastry?.ask?.with ?? []) as { id: string; text: string }[])
const steamToday = computed(() => Boolean(game.profile?.pastry?.steam?.today))
const cakeToday = computed(() => Boolean(game.profile?.pastry?.cake?.today))
const steamFull = computed(() => Number(game.profile?.pastry?.steam?.count || 0) >= Number(game.profile?.pastry?.steam?.cap || 6))
const cakeFull = computed(() => Number(game.profile?.pastry?.cake?.count || 0) >= Number(game.profile?.pastry?.cake?.cap || 6))
const trayLeft = computed(() => Math.max(0, Number(game.profile?.pastry?.tray?.until || 0) - clock.value))
const trayReadyNow = computed(() => trayLeft.value <= 0)
const pastryLeft = computed(() => Math.max(0, Number(game.profile?.pastry?.ask?.until || 0) - clock.value))
const pastryReadyNow = computed(() => pastryLeft.value <= 0)
const steamRows = computed(() => (game.profile?.pastry?.steam?.rows ?? []) as { name?: string }[])
const shownCakes = computed(() => (game.profile?.pastry?.cake?.rows ?? []) as { name?: string; cakeName?: string }[])

function walkPastry(kind: 'steam' | 'cake' | 'tray' | 'ask') {
  const spot = game.profile?.pastry?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setPastryCake() {
  if (cakeToday.value || cakeFull.value) return
  void game.act('/api/cake', { id: cakePick.value })
}

function askPastry() {
  if (!pastryReadyNow.value) return
  if (pastryMode.value === 'with') {
    if (!pastryName.value.trim()) return
    void game.act('/api/pastry', { id: pastryWithPick.value, name: pastryName.value.trim() })
    return
  }
  void game.act('/api/pastry', { id: pastryPick.value })
}

const sugarCandyRows = computed(() => (game.profile?.sugar?.candy?.candies ?? []) as { id: string; name: string; color?: string; text: string }[])
const sugarAloneLines = computed(() => (game.profile?.sugar?.ask?.alone ?? []) as { id: string; text: string }[])
const sugarWithLines = computed(() => (game.profile?.sugar?.ask?.with ?? []) as { id: string; text: string }[])
const paintToday = computed(() => Boolean(game.profile?.sugar?.paint?.today))
const candyToday = computed(() => Boolean(game.profile?.sugar?.candy?.today))
const paintFull = computed(() => Number(game.profile?.sugar?.paint?.count || 0) >= Number(game.profile?.sugar?.paint?.cap || 6))
const candyFull = computed(() => Number(game.profile?.sugar?.candy?.count || 0) >= Number(game.profile?.sugar?.candy?.cap || 6))
const plankLeft = computed(() => Math.max(0, Number(game.profile?.sugar?.plank?.until || 0) - clock.value))
const plankReadyNow = computed(() => plankLeft.value <= 0)
const sugarLeft = computed(() => Math.max(0, Number(game.profile?.sugar?.ask?.until || 0) - clock.value))
const sugarReadyNow = computed(() => sugarLeft.value <= 0)
const paintRows = computed(() => (game.profile?.sugar?.paint?.rows ?? []) as { name?: string }[])
const shownCandies = computed(() => (game.profile?.sugar?.candy?.rows ?? []) as { name?: string; candyName?: string }[])

function walkSugar(kind: 'paint' | 'candy' | 'plank' | 'ask') {
  const spot = game.profile?.sugar?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setSugarCandy() {
  if (candyToday.value || candyFull.value) return
  void game.act('/api/candy', { id: candyPick.value })
}

function askSugar() {
  if (!sugarReadyNow.value) return
  if (sugarMode.value === 'with') {
    if (!sugarName.value.trim()) return
    void game.act('/api/sugar', { id: sugarWithPick.value, name: sugarName.value.trim() })
    return
  }
  void game.act('/api/sugar', { id: sugarPick.value })
}

const knotCordRows = computed(() => (game.profile?.knot?.cord?.cords ?? []) as { id: string; name: string; color?: string; text: string }[])
const knotAloneLines = computed(() => (game.profile?.knot?.ask?.alone ?? []) as { id: string; text: string }[])
const knotWithLines = computed(() => (game.profile?.knot?.ask?.with ?? []) as { id: string; text: string }[])
const braidToday = computed(() => Boolean(game.profile?.knot?.braid?.today))
const cordToday = computed(() => Boolean(game.profile?.knot?.cord?.today))
const braidFull = computed(() => Number(game.profile?.knot?.braid?.count || 0) >= Number(game.profile?.knot?.braid?.cap || 6))
const cordFull = computed(() => Number(game.profile?.knot?.cord?.count || 0) >= Number(game.profile?.knot?.cord?.cap || 6))
const frayLeft = computed(() => Math.max(0, Number(game.profile?.knot?.fray?.until || 0) - clock.value))
const frayReadyNow = computed(() => frayLeft.value <= 0)
const knotLeft = computed(() => Math.max(0, Number(game.profile?.knot?.ask?.until || 0) - clock.value))
const knotReadyNow = computed(() => knotLeft.value <= 0)
const braidRows = computed(() => (game.profile?.knot?.braid?.rows ?? []) as { name?: string }[])
const shownCords = computed(() => (game.profile?.knot?.cord?.rows ?? []) as { name?: string; cordName?: string }[])

function walkKnot(kind: 'braid' | 'cord' | 'fray' | 'ask') {
  const spot = game.profile?.knot?.[kind]?.spot
  if (!spot) return
  game.go(Number(spot.x), Number(spot.y))
}

function setKnotCord() {
  if (cordToday.value || cordFull.value) return
  void game.act('/api/cord', { id: cordPick.value })
}

function askKnot() {
  if (!knotReadyNow.value) return
  if (knotMode.value === 'with') {
    if (!knotName.value.trim()) return
    void game.act('/api/knot', { id: knotWithPick.value, name: knotName.value.trim() })
    return
  }
  void game.act('/api/knot', { id: knotPick.value })
}

function askStove() {
  if (!kinReadyNow.value) return
  if (kinMode.value === 'with') {
    if (!kinName.value.trim()) return
    void game.act('/api/stove', { id: kinWithPick.value, name: kinName.value.trim() })
    return
  }
  void game.act('/api/stove', { id: kinPick.value })
}

async function applyDye(id: string) {
  await game.act('/api/dye', { id: id === 'tea' ? '' : id })
  dyePick.value = ''
}

function studied(id: string) {
  return (game.profile?.manual?.studied ?? []).includes(id)
}
async function studySkill(id: string) {
  await game.act('/api/manual', { id })
}
const bookLanes = computed(() => {
  const grouped: Record<string, any[]> = { root: [], guard: [], edge: [] }
  for (const skill of weaponSkills.value) grouped[verseLane(skill)]?.push(skill)
  return verseLanes
    .map((lane) => ({ ...lane, skills: grouped[lane.id] ?? [] }))
    .filter((lane) => lane.skills.length)
})

/** 把技能放入当前选中栏位；已有技能通过互换位置保持四栏不重复。 */
async function putSkill(skillId: string) {
  const ids = [...(who.value?.loadout ?? [])]
  if (ids.length !== 4) return
  const from = ids.indexOf(skillId)
  const to = skillSlot.value
  if (from === to) return
  if (from >= 0) ids[from] = ids[to]
  ids[to] = skillId
  await game.act('/api/skills', { ids })
  skillSlot.value = (to + 1) % 4
}

/** 打开背包面板并切到已装备物品页签。 */
function openGear() {
  bagTab.value = 'gear'
  game.panel = 'bag'
}

/** 向服务器申请分配一点指定属性，余额与面板由响应更新。 */
function addAttr(key: string) {
  return game.act('/api/attributes', { [key]: 1 })
}

/** 申请重置潜力分配，客户端读取服务器返回的新余额。 */
function washAttrs() {
  return game.act('/api/attributes/reset', {})
}

watch(() => game.panel, (panel) => {
  pickedId.value = null
  if (panel === 'info') infoTab.value = 'sheet'
  if (panel === 'pets') {
    const pets = game.profile?.pets ?? []
    const deployed = pets.find((pet: any) => pet.deployed)
    const active = pets.find((pet: any) => pet.active)
    pickedId.value = deployed?.id ?? active?.id ?? pets[0]?.id ?? null
  }
  void loadSide()
})

/** 将装备品质标识转换为统一的颜色样式类。 */
function qualityClass(quality: string | null) {
  return quality ? `q-${quality}` : ''
}

/** 按当前筛选显示背包格子，再按种类或数量排。 */
const shownBag = computed(() => {
  const bag = [...(game.profile?.bag ?? [])]
  const filtered = bagFilter.value === 'all'
    ? bag
    : bagFilter.value === 'quest'
      ? bag.filter((item: { bound?: boolean; kind?: string }) => item.bound || item.kind === 'quest')
      : bag.filter((item: { kind?: string; bound?: boolean }) => item.kind === bagFilter.value && !(bagFilter.value === 'material' && item.bound))
  if (bagSort.value === 'kind') filtered.sort((a: { kind?: string; name?: string }, b: { kind?: string; name?: string }) => String(a.kind).localeCompare(String(b.kind)) || String(a.name).localeCompare(String(b.name), 'zh'))
  if (bagSort.value === 'stack') filtered.sort((a: { count?: number }, b: { count?: number }) => Number(b.count || 0) - Number(a.count || 0))
  return filtered
})
/** 货架按买得起和种类收过之后的商品。 */
const shownGoods = computed(() => shopGoods.value.filter((good: { price: number; kind?: string }) => {
  if (shopFilter.value === 'afford' && Number(game.profile?.gold ?? 0) < good.price) return false
  if (shopFilter.value === 'potion' && good.kind !== 'consumable') return false
  if (shopFilter.value === 'material' && good.kind !== 'material') return false
  return true
}))
/** 商人肯收的背包物品。 */
const sellables = computed(() => (game.profile?.bag ?? []).filter((item: { bound?: boolean; sell?: number }) => !item.bound && Number(item.sell) > 0))
/** 这些消耗品不在背包里双击直接用。 */
const heldBack = new Set(['capture_orb', 'beast_grain', 'vigor_fruit', 'beast_seal'])

/** 把属性行收成对照用的数字。百分比和元素按原值相加。 */
function statTotals(item: { lines?: { stat: string; value: number }[] } | null) {
  const totals: Record<string, number> = {}
  for (const line of item?.lines ?? []) totals[line.stat] = (totals[line.stat] ?? 0) + Number(line.value)
  return totals
}

/** 属性在对比里怎么读。百分比单独标出来。 */
function formatDelta(stat: string, name: string, value: number) {
  const rounded = Math.round(value * 10) / 10
  const head = `${rounded > 0 ? '+' : ''}${rounded}`
  if (stat.endsWith('Pct') || stat.startsWith('elem_') || stat === 'critRate' || stat === 'critDmg') {
    return `${name} ${rounded > 0 ? '+' : ''}${Math.round(value * 1000) / 10}%`
  }
  return `${name} ${head}`
}

/** 从装备、背包和仓库中解析当前选中的物品实例。 */
const picked = computed(() => {
  const id = pickedId.value
  if (!id || !game.profile) return null
  const worn = Object.values(game.profile.equipment ?? {}).find((item: any) => item?.id === id)
  return worn || game.profile.bag?.find((item: any) => item.id === id) || game.profile.bank?.find((item: any) => item.id === id) || null
})

/** 和同一部位身上那件比。正数是换上会多出来的。 */
const compareRows = computed(() => {
  const item = picked.value
  if (!item || item.kind !== 'equipment' || item.location === 'equipped') return []
  const worn = game.profile?.equipment?.[item.slot]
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
})
/** 选中的武器如果会换套路，给一句提醒。 */
const weaponShift = computed(() => {
  const item = picked.value
  if (!item || item.slot !== 'weapon' || item.location === 'equipped' || !item.weaponType) return ''
  if (item.weaponType === game.profile?.weaponType) return ''
  return '换上后，技能会改成这把武器的套路'
})

/** 根据当前选中 ID 查找角色拥有的灵兽实例。 */
const pickedPet = computed(() => game.profile?.pets?.find((pet: any) => pet.id === pickedId.value) ?? null)
const deployedBeast = computed(() => game.profile?.pets?.find((pet: any) => pet.role === 'beast' && pet.deployed) ?? null)
const carriedPet = computed(() => game.profile?.pets?.find((pet: any) => pet.active) ?? null)
const shownPets = computed(() => {
  const pets = game.profile?.pets ?? []
  if (petLane.value === 'all') return pets
  return pets.filter((pet: any) => pet.role === petLane.value)
})
function bagOf(templateId: string) {
  return (game.profile?.bag ?? []).find((item: { templateId: string }) => item.templateId === templateId)
}
const slips = computed(() => {
  const defs = game.config?.items ?? []
  const names = new Map((game.config?.skills ?? []).map((skill: { id: string; name: string }) => [skill.id, skill.name]))
  return (game.profile?.bag ?? []).flatMap((item: { id: string; templateId: string; name: string; count: number }) => {
    const teach = defs.find((row: { id: string; teach?: string }) => row.id === item.templateId)?.teach
    if (!teach) return []
    return [{ ...item, teach, skillName: names.get(teach) || item.name }]
  })
})
const fuseChoices = computed(() => (game.profile?.pets ?? []).filter((pet: { id: string; role?: string; busy?: boolean }) => pet.role === 'beast' && pet.id !== pickedPet.value?.id && !pet.busy))
function petMark(pet: { busy?: boolean; deployed?: boolean; active?: boolean; role?: string; level?: number }) {
  if (pet.busy) return '派遣中'
  if (pet.deployed) return '出战'
  if (pet.active && pet.role === 'pet') return '携带'
  if (pet.active) return '光环'
  return 'Lv.' + pet.level
}

/** 上架时的旅税和到手金币。标价是整单，不是单价。 */
const listTax = computed(() => {
  const total = Math.floor(Number(price.value) || 0)
  const rate = Number(game.config?.constants?.marketTax ?? 0.05)
  const tax = Math.floor(total * rate)
  return { total, tax, net: total - tax }
})
/** 同类在售里最低的单件价格，给标价做参照。 */
const priceHint = computed(() => {
  const item = picked.value
  if (!item) return ''
  const peers = (game.market ?? []).filter((order: { templateId: string }) => order.templateId === item.templateId)
  if (!peers.length) return '跳市上还没有同类'
  const unit = Math.min(...peers.map((order: { price: number; count: number }) => order.price / Math.max(1, order.count)))
  return `同类最低大约 ${Math.round(unit)} /个`
})

/** 按当前制造或料理页签筛选可显示的配方。 */
const recipes = computed(() => {
  const all = game.config?.recipes ?? []
  if (craftTab.value === 'all') return all
  return all.filter((recipe: any) => recipe.life === craftTab.value)
})

/** 在当前配方列表中解析选中的制造目标。 */
const pickedRecipe = computed(() => recipes.value.find((recipe: any) => recipe.id === pickedId.value) ?? null)
/** 解析选中的派遣路线，显示资源与等级条件。 */
const pickedNode = computed(() => game.config?.dispatchNodes?.find((node: any) => node.id === nodeId.value) ?? null)
/** 解析选中的派遣时长，显示预计时间和奖励倍率。 */
const pickedDuration = computed(() => game.config?.durations?.find((item: any) => item.id === durationId.value) ?? null)

watch(craftTab, () => {
  if (pickedId.value && !recipes.value.some((recipe: any) => recipe.id === pickedId.value)) pickedId.value = null
})

/** 去找发布任务的人。不在这张图上时，先走向能过去的门。 */
function goNpc(id: string) {
  const npc = (game.config?.npcs ?? []).find((item: { id: string }) => item.id === id)
  if (!npc) return
  const mapId = game.snap?.mapId || game.profile?.mapId || ''
  game.panel = ''
  if (npc.mapId === mapId) {
    game.go(npc.x, npc.y, 'interact', npcFocus(npc.id))
    return
  }
  const here = (game.config?.maps ?? []).find((item: { id: string }) => item.id === mapId)
  const door = here?.portals?.find((portal: { to: string }) => portal.to === npc.mapId) ?? here?.portals?.find((portal: { to: string }) => portal.to === 'town_starfall')
  if (door) game.go(door.x, door.y, 'interact', portalFocus(door.x, door.y))
  else game.panel = 'travel'
}

function whole(value: unknown) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.round(n) : 0
}

/** 切换当前选中实例，再次点击同一实例时取消选中。 */
function pick(id: string) {
  pickedId.value = pickedId.value === id ? null : id
}

/** 材料模板的中文名。配置里没有时退回标识。 */
function itemName(id: string) {
  return game.config?.items?.find((row: { id: string; name?: string }) => row.id === id)?.name ?? id
}

/** 金币够不够买这么多个。 */
function canAfford(price: number, count = 1) {
  return Number(game.profile?.gold ?? 0) >= price * count
}

/** 配方现在做不了的原因。空字符串表示可以做。 */
function craftReady(recipe: { life: string; skill: number; gold: number; inputs: { itemId: string; count: number }[] }) {
  const track = game.profile?.tracks?.[recipe.life]
  if (Number(track?.level ?? 1) < recipe.skill) return '等级不够'
  if (!canAfford(recipe.gold)) return '金币不够'
  for (const input of recipe.inputs) {
    if (ownedCount(input.itemId) < input.count) return '材料不够'
  }
  return ''
}

/** 合剂看背包加仓库，不看生活等级。 */
function blendReady(blend: { gold: number; inputs: { itemId: string; count: number }[] }) {
  if (!canAfford(blend.gold)) return '金币不够'
  for (const input of blend.inputs) {
    if (heldCount(input.itemId) < input.count) return '材料不够'
  }
  return ''
}

/** 做成之后在这一行上留一下名字，方便看出刚才出了什么。 */
async function makeRecipe(recipe: { id: string; name: string; life: string; skill: number; gold: number; inputs: { itemId: string; count: number }[] }) {
  const block = craftReady(recipe)
  if (block) {
    game.toast(block)
    return
  }
  await game.act('/api/craft', { recipeId: recipe.id })
  craftFlash.value = recipe.id
}

/** 双击背包：装备直接穿上，普通药品直接喝。 */
async function quickItem(item: { id: string; kind?: string; location?: string; templateId?: string }) {
  pickedId.value = item.id
  if (item.kind === 'equipment' && item.location === 'bag') {
    await game.act('/api/equip', { itemId: item.id })
    return
  }
  if (item.kind === 'consumable' && item.location === 'bag' && item.templateId && !heldBack.has(item.templateId)) {
    await game.act('/api/use', { itemId: item.id })
  }
}

/** 单击选中，连点第二下走快捷。 */
function onBagClick(item: { id: string; kind?: string; location?: string; templateId?: string }, ev: MouseEvent) {
  if (ev.detail >= 2) {
    void quickItem(item)
    return
  }
  pick(item.id)
}

/** 公会经验条：500 一点一级，10 级封顶。和捐献用的是同一条。 */
const guildPace = computed(() => {
  const guild = game.profile?.guild
  if (!guild) return { into: 0, width: '0%', full: false }
  const full = Number(guild.level) >= 10
  const into = full ? 500 : Number(guild.exp) % 500
  return { into, width: `${Math.min(100, (into / 500) * 100)}%`, full }
})
/** 坐骑图鉴。等级不够的只能看剪影说明，不能亮出。 */
const mountRows = computed(() => (game.config?.mounts ?? game.profile?.mounts ?? []) as { id: string; name: string; level: number; blurb: string }[])
const shownMount = computed(() => mountRows.value.find((row) => row.id === (mountPick.value || game.profile?.mount)) ?? mountRows.value[0])
const selfLook = computed(() => lookForSelf(game.profile?.weaponType, paletteOf(game.profile?.dye, dyeRows.value), sashOf(game.profile?.sash, sashRows.value)))
/** 古代遗迹的门槛，怪物名单从地图刷新里收，不另写一份掉落。 */
const ruins = computed(() => (game.config?.maps ?? []).find((item: { id: string }) => item.id === 'dungeon_ruins') as {
  name?: string
  desc?: string
  unlockLevel?: number
  levelMin?: number
  levelMax?: number
  spawns?: { monsterId?: string }[]
} | undefined)
const ruinsFoes = computed(() => {
  const seen = new Set<string>()
  const rows: { id: string; name: string; level?: number; role?: string }[] = []
  for (const spawn of ruins.value?.spawns ?? []) {
    const id = String(spawn.monsterId || '')
    if (!id || seen.has(id)) continue
    seen.add(id)
    const mob = game.config?.monsters?.find((item: { id: string }) => item.id === id) as { name?: string; level?: number; role?: string } | undefined
    rows.push({ id, name: mob?.name ?? id, level: mob?.level, role: mob?.role })
  }
  return rows
})
const ruinsHere = computed(() => (game.snap?.mapId || game.profile?.mapId) === 'dungeon_ruins')
const ruinsTown = computed(() => {
  const id = game.snap?.mapId || game.profile?.mapId
  const row = (game.config?.maps ?? []).find((item: { id: string }) => item.id === id) as { kind?: string } | undefined
  return row?.kind === 'town'
})
const ruinsReady = computed(() => Number(game.profile?.level ?? 1) >= Number(ruins.value?.unlockLevel ?? 25))
function foeMark(role?: string) {
  if (role === 'boss') return '首领'
  if (role === 'elite') return '精英'
  return '普通'
}
async function saveNotice() {
  await game.act('/api/guilds/notice', { text: noticeDraft.value })
}
function openWhisper(name: string) {
  game.whisperName = name
  game.whisperTick += 1
  game.panel = ''
}
async function sendNote() {
  const name = noteName.value.trim()
  const body = noteBody.value.trim()
  if (!name || !body) return
  await game.act('/api/mail/send', { name, body })
  noteBody.value = ''
  await loadSide()
}
async function showMount(id: string) {
  await game.act('/api/mount', { id })
}
async function enterRuins() {
  await game.act('/api/travel', { mapId: ruinsHere.value ? 'town_starfall' : 'dungeon_ruins' })
  game.panel = ''
}

/** 任务列表按主线、支线或可接收一下。 */
function shownLanes<T extends { kind?: string }>(list: T[] | undefined) {
  return questLanes(list).filter((lane) => questFilter.value === 'all' || questFilter.value === 'open' || lane.id === questFilter.value)
}

</script>

<template>
  <!-- 功能弹窗：统一角色、装备、派遣、制造、拍卖、公会、社交、任务和队伍操作。 -->
  <Transition name="sheet">
  <section v-if="game.panel" class="panel" :class="['win-' + game.panel, { wide: game.panel === 'travel' || game.panel === 'album' || game.panel === 'merit' }]">
    <div class="panel-head">
      <div class="panel-title">
        <h2>{{ title }}</h2>
        <small v-if="kicker">{{ kicker }}</small>
      </div>
      <button class="btn light" @click="game.panel = ''">关闭</button>
    </div>

    <div v-if="game.panel === 'bag'" class="seg">
      <button :class="{ on: bagTab === 'gear' }" @click="bagTab = 'gear'; pickedId = null">装备</button>
      <button :class="{ on: bagTab === 'bag' }" @click="bagTab = 'bag'; pickedId = null">背包 {{ game.profile.bag.length }}</button>
      <button :class="{ on: bagTab === 'bank' }" @click="bagTab = 'bank'; pickedId = null">仓库 {{ game.profile.bank.length }}/{{ bankCap }}</button>
    </div>
    <div v-if="game.panel === 'bag' && bagTab === 'bank'" class="seg thin">
      <button v-for="row in shelfRows" :key="row.id" :class="{ on: bankShelf === row.id }" @click="bankShelf = row.id; pickedId = null">{{ row.name }} {{ shelfCount(row.id) }}</button>
    </div>
    <div v-if="game.panel === 'bag' && bagTab === 'bag'" class="seg thin">
      <button :class="{ on: bagFilter === 'all' }" @click="bagFilter = 'all'">全部</button>
      <button :class="{ on: bagFilter === 'equipment' }" @click="bagFilter = 'equipment'">装备</button>
      <button :class="{ on: bagFilter === 'consumable' }" @click="bagFilter = 'consumable'">药品</button>
      <button :class="{ on: bagFilter === 'material' }" @click="bagFilter = 'material'">材料</button>
      <button :class="{ on: bagFilter === 'quest' }" @click="bagFilter = 'quest'">任务</button>
    </div>
    <div v-if="game.panel === 'bag' && bagTab === 'bag'" class="seg thin">
      <button :class="{ on: bagSort === 'shelf' }" @click="bagSort = 'shelf'">原序</button>
      <button :class="{ on: bagSort === 'kind' }" @click="bagSort = 'kind'">种类</button>
      <button :class="{ on: bagSort === 'stack' }" @click="bagSort = 'stack'">数量</button>
    </div>
    <div v-else-if="game.panel === 'craft'" class="seg">
      <button :class="{ on: craftTab === 'all' }" @click="craftTab = 'all'">全部</button>
      <button :class="{ on: craftTab === 'craft' }" @click="craftTab = 'craft'">制造</button>
      <button :class="{ on: craftTab === 'cook' }" @click="craftTab = 'cook'">料理</button>
      <button :class="{ on: craftTab === 'blend' }" @click="craftTab = 'blend'">合剂</button>
    </div>
    <div v-else-if="game.panel === 'market'" class="seg">
      <button :class="{ on: marketTab === 'browse' }" @click="marketTab = 'browse'; pickedId = null">在售</button>
      <button :class="{ on: marketTab === 'sell' }" @click="marketTab = 'sell'; pickedId = null">我要卖</button>
    </div>
    <div v-else-if="game.panel === 'social'" class="seg">
      <button :class="{ on: socialTab === 'friend' }" @click="socialTab = 'friend'">好友</button>
      <button :class="{ on: socialTab === 'visit' }" @click="socialTab = 'visit'">登门</button>
      <button :class="{ on: socialTab === 'mail' }" @click="socialTab = 'mail'">驿站</button>
    </div>
    <div v-else-if="game.panel === 'guild'" class="seg">
      <button :class="{ on: guildTab === 'hall' }" @click="guildTab = 'hall'">堂口</button>
      <button :class="{ on: guildTab === 'roster' }" @click="guildTab = 'roster'">名册</button>
      <button :class="{ on: guildTab === 'list' }" @click="guildTab = 'list'">名录</button>
    </div>
    <div v-else-if="game.panel === 'info'" class="seg">
      <button :class="{ on: infoTab === 'sheet' }" @click="infoTab = 'sheet'">资料</button>
      <button :class="{ on: infoTab === 'skill' }" @click="infoTab = 'skill'">心法</button>
      <button :class="{ on: infoTab === 'log' }" @click="infoTab = 'log'">消息</button>
    </div>

    <div class="panel-body">
      <AlbumBoard v-if="game.panel === 'album'" />
      <template v-else-if="game.panel === 'bag'">
        <div v-if="bagTab === 'gear'" class="gear">
          <button
            v-for="slot in slotOrder"
            :key="slot"
            class="slot"
            :class="{ on: game.profile.equipment[slot] && pickedId === game.profile.equipment[slot].id, vacant: !game.profile.equipment[slot] }"
            @click="game.profile.equipment[slot] && pick(game.profile.equipment[slot].id)"
          >
            <IconMedal v-if="game.profile.equipment[slot]" :src="itemIcon(game.profile.equipment[slot].templateId)" />
            <span class="slot-name">{{ game.profile.equipment[slot]?.name ?? slotNames[slot] }}</span>
            <small>{{ game.profile.equipment[slot] ? slotNames[slot] : '空' }}</small>
          </button>
        </div>

        <div v-else-if="bagTab === 'bag'" class="bag-grid">
          <p v-if="!shownBag.length" class="empty">这一类是空的。换个筛选，或去森林打史莱姆。</p>
          <button v-for="item in shownBag" :key="item.id" class="slot" :class="{ on: pickedId === item.id }" @click="onBagClick(item, $event)">
            <IconMedal :src="itemIcon(item.templateId)" />
            <span class="slot-name" :class="qualityClass(item.quality)">{{ item.name }}</span>
            <small v-if="item.temper" class="temper-mark">淬{{ item.temper }}</small>
            <b v-if="item.count > 1" class="qty">{{ item.count }}</b>
          </button>
        </div>

        <div v-else class="bag-grid">
          <p class="empty shelf-note">三间加起来仍是 {{ bankCap }} 格。存进来的进「{{ shelfLabel }}」，不另收费。</p>
          <p v-if="!shelfItems.length" class="empty">这间是空的。在背包里点一件东西，再存进{{ shelfLabel }}。</p>
          <button v-for="item in shelfItems" :key="item.id" class="slot" :class="{ on: pickedId === item.id }" @click="pick(item.id)">
            <IconMedal :src="itemIcon(item.templateId)" />
            <span class="slot-name">{{ item.name }}</span>
            <b v-if="item.count > 1" class="qty">{{ item.count }}</b>
          </button>
        </div>
      </template>

      <template v-else-if="game.panel === 'pets'">
        <div class="deploy-bar">
          <div class="deploy-slot">
            <small>出战召唤兽</small>
            <div v-if="deployedBeast" class="deploy-who">
              <ActorFigure class="mini-fig" :look="lookForPet(deployedBeast.templateId)" />
              <span>
                <b>{{ deployedBeast.name }}</b>
                <small>Lv.{{ deployedBeast.level }} · 元息 {{ deployedBeast.vigor }}/{{ deployedBeast.vigorMax }}</small>
              </span>
            </div>
            <p v-else class="empty">空着。选一只召唤兽，再按出战。</p>
          </div>
          <div class="deploy-slot">
            <small>携带光环</small>
            <div v-if="carriedPet" class="deploy-who">
              <ActorFigure class="mini-fig" :look="lookForPet(carriedPet.templateId)" />
              <span>
                <b>{{ carriedPet.name }}</b>
                <small>{{ carriedPet.roleName }} · Lv.{{ carriedPet.level }}</small>
              </span>
            </div>
            <p v-else class="empty">还没携带。宠物会给光环，召唤兽也可以顶上。</p>
          </div>
        </div>
        <div class="choice">
          <button type="button" :class="{ on: petLane === 'all' }" @click="petLane = 'all'">全部</button>
          <button type="button" :class="{ on: petLane === 'beast' }" @click="petLane = 'beast'">召唤兽</button>
          <button type="button" :class="{ on: petLane === 'pet' }" @click="petLane = 'pet'">宠物</button>
        </div>
        <p v-if="!game.profile.pets.length" class="empty">还没有灵兽。到翠叶森林把森林猫打到残血，再契约。猫会作为召唤兽出战。</p>
        <p v-else-if="!shownPets.length" class="empty">这一栏是空的。</p>
        <div v-else class="bag-grid">
          <button
            v-for="pet in shownPets"
            :key="pet.id"
            class="slot pet"
            :class="{ on: pickedId === pet.id, busy: pet.busy, beast: pet.role === 'beast', companion: pet.role === 'pet' }"
            @click="pick(pet.id)"
          >
            <ActorFigure class="mini-fig" :look="lookForPet(pet.templateId)" />
            <span class="slot-name">{{ pet.name }}</span>
            <small>{{ pet.roleName }} · {{ petMark(pet) }}</small>
          </button>
        </div>
      </template>

      <template v-else-if="game.panel === 'dispatch'">
        <p v-if="!game.profile.pets.length" class="empty">先契约一只灵伴，才能把它们派出去。</p>
        <template v-else>
          <p class="lede">点一只没出门的灵伴，再选地点和时长。短途侦察只要一分钟。</p>
          <div class="bag-grid">
            <button
              v-for="pet in game.profile.pets"
              :key="pet.id"
              class="slot"
              :class="{ on: pickedId === pet.id, busy: pet.busy }"
              :disabled="pet.busy"
              @click="pick(pet.id)"
            >
              <IconMedal :src="portrait(pet.templateId)" />
              <span class="slot-name">{{ pet.name }}</span>
              <small>{{ pet.busy ? '外出中' : '可派遣' }}</small>
            </button>
          </div>
          <div class="choice">
            <button
              v-for="node in game.config.dispatchNodes"
              :key="node.id"
              :class="{ on: nodeId === node.id }"
              :disabled="game.profile.level < node.unlockLevel"
              @click="nodeId = node.id"
            >
              {{ node.name }}
              <small v-if="game.profile.level < node.unlockLevel">{{ node.unlockLevel }}级</small>
            </button>
          </div>
          <div class="choice">
            <button v-for="item in game.config.durations" :key="item.id" :class="{ on: durationId === item.id }" @click="durationId = item.id">{{ item.name }}</button>
          </div>
        </template>
        <h3>进行中</h3>
        <p v-if="!game.profile.dispatches.length" class="empty">现在没有灵伴在外面。</p>
        <div v-for="job in game.profile.dispatches" :key="job.id" class="item">
          <div>
            <b>{{ job.petName }} · {{ job.nodeName }}</b>
            <small>{{ job.ready ? '已经回来了' : '还在路上' }}</small>
          </div>
          <div class="row">
            <button v-if="game.profile.devTools && !job.ready" class="btn light" @click="game.act('/api/dispatches/finish', { id: job.id })">立刻完成</button>
            <button class="btn lantern" :disabled="!job.ready" @click="game.act('/api/dispatches/claim', { id: job.id })">领取</button>
          </div>
        </div>
      </template>

      <template v-else-if="game.panel === 'craft'">
        <div v-if="craftTab === 'blend'" class="list blend-bench">
          <p class="lede">两味。材料先扣背包，不够再扣仓库。不涨熟练，原来的配方还在。</p>
          <article v-for="blend in game.config?.blends ?? []" :key="blend.id" class="item">
            <span class="item-main">
              <IconMedal :src="itemIcon(blend.output.itemId)" />
              <span>
                <b>{{ blend.name }}</b>
                <small>{{ blend.gold }} 金币 · {{ blendReady(blend) || '可以合' }}</small>
                <small>{{ blend.blurb }}</small>
                <span class="ings">
                  <span v-for="input in blend.inputs" :key="input.itemId" :class="{ short: heldCount(input.itemId) < input.count }">
                    <IconMedal tiny :src="itemIcon(input.itemId)" />
                    {{ itemName(input.itemId) }} {{ heldCount(input.itemId) }}/{{ input.count }}
                  </span>
                </span>
              </span>
            </span>
            <button class="btn lantern" :disabled="!!blendReady(blend)" @click="game.act('/api/blend', { id: blend.id })">{{ blendReady(blend) || '合' }}</button>
          </article>
        </div>
        <div v-else class="list">
          <button v-for="recipe in recipes" :key="recipe.id" class="item" :class="{ on: pickedId === recipe.id, flash: craftFlash === recipe.id, short: craftReady(recipe) }" @click="pick(recipe.id)">
            <span class="item-main">
              <IconMedal :src="itemIcon(recipe.output.itemId)" />
              <span>
                <b>{{ recipe.name }}</b>
                <small>{{ recipe.life === 'cook' ? '料理' : '制造' }} {{ recipe.skill }} 级 · {{ recipe.gold }} 金币 · {{ craftReady(recipe) || '可以做' }}</small>
                <span class="ings">
                  <span v-for="input in recipe.inputs" :key="input.itemId" :class="{ short: ownedCount(input.itemId) < input.count }">
                    <IconMedal tiny :src="itemIcon(input.itemId)" />
                    {{ itemName(input.itemId) }} {{ ownedCount(input.itemId) }}/{{ input.count }}
                  </span>
                </span>
              </span>
            </span>
          </button>
        </div>
      </template>

      <template v-else-if="game.panel === 'market'">
        <template v-if="marketTab === 'browse'">
          <p class="lede market-board">旅团跳市 · 旅税 {{ Math.round((game.config?.constants?.marketTax ?? 0.05) * 100) }}% · {{ game.market.length }} 单在售</p>
          <p v-if="!game.market.length" class="empty">拍卖行还没有货。先从背包挑一件挂上去。</p>
          <div class="list">
            <div v-for="order in game.market" :key="order.id" class="item lot">
              <div class="item-main">
                <IconMedal :src="itemIcon(order.templateId)" />
                <div>
                  <b :class="qualityClass(order.extra?.quality)">{{ order.name }} ×{{ order.count }}</b>
                  <small>{{ order.sellerName }} · 支付 {{ order.price }} · 约 {{ Math.round(order.price / Math.max(1, order.count)) }}/个 · 卖家到手 {{ order.price - Math.floor(order.price * (game.config?.constants?.marketTax ?? 0.05)) }}</small>
                </div>
              </div>
              <button v-if="order.sellerId === game.profile.id" class="btn light" @click="game.act('/api/market/cancel', { id: order.id }).then(loadSide)">取回</button>
              <button v-else class="btn" @click="game.act('/api/market/buy', { id: order.id }).then(loadSide)">购买</button>
            </div>
          </div>
        </template>
        <template v-else>
          <p v-if="!picked" class="lede">点一件能交易的东西。标价是买家支付的整单，成交扣 5% 旅税。</p>
          <div class="bag-grid">
            <button v-for="item in game.profile.bag.filter((row: any) => !row.bound)" :key="item.id" class="slot" :class="{ on: pickedId === item.id }" @click="pick(item.id)">
              <IconMedal :src="itemIcon(item.templateId)" />
              <span class="slot-name">{{ item.name }}</span>
              <b v-if="item.count > 1" class="qty">{{ item.count }}</b>
            </button>
          </div>
          <p v-if="!game.profile.bag.filter((row: any) => !row.bound).length" class="empty">背包里没有可以上架的东西。</p>
        </template>
      </template>

      <template v-else-if="game.panel === 'guild'">
        <template v-if="guildTab === 'hall'">
          <div v-if="game.profile.guild" class="hall-board">
            <h3>{{ game.profile.guild.name }} · {{ game.profile.guild.level }} 级</h3>
            <p class="notice">{{ game.profile.guild.notice }}</p>
            <div class="hall-meter">
              <span>{{ guildPace.full ? '已经满级' : '距下一级' }}</span>
              <i><b :style="{ width: guildPace.width }" /></i>
              <small>{{ guildPace.full ? '10 / 10' : guildPace.into + ' / 500' }}</small>
            </div>
            <p class="lede">捐献仍是 50 金币起，500 经验一级。点卯一天一次，只加 20 公会经验。</p>
            <div v-if="game.profile.guild.role === 'leader'" class="row">
              <input v-model="noticeDraft" maxlength="40" placeholder="改一句公告" />
              <button class="btn" @click="saveNotice">张贴</button>
            </div>
            <div class="row">
              <input v-model.number="donate" type="number" min="50" style="width:100px" />
              <button class="btn" @click="game.act('/api/guilds/donate', { gold: donate })">捐献</button>
              <button class="btn lantern" :disabled="game.profile.guild.rolled" @click="game.act('/api/guilds/roll')">{{ game.profile.guild.rolled ? '今日已点卯' : '点卯' }}</button>
              <button class="btn light" @click="game.act('/api/guilds/leave')">离开</button>
            </div>
          </div>
          <div v-else class="hall-board">
            <h3>还没有堂口</h3>
            <p class="lede">创建要 200 金币。有成员时会长不能直接走。没有公会岛，也不加战斗。</p>
            <div class="row">
              <input v-model="guildName" maxlength="8" placeholder="公会名" />
              <button class="btn lantern" @click="game.act('/api/guilds', { name: guildName }).then(() => { guildTab = 'hall' })">创建</button>
            </div>
          </div>
        </template>
        <template v-else-if="guildTab === 'roster'">
          <p v-if="!game.profile.guild" class="empty">先创建或加入，名册才会出现。</p>
          <div v-for="member in game.profile.guild?.members ?? []" :key="member.id" class="item">
            <span>{{ member.name }} · {{ member.level }} 级<small> · {{ member.role === 'leader' ? '会长' : '成员' }} · 捐献 {{ member.contrib || 0 }}</small></span>
          </div>
        </template>
        <template v-else>
          <p v-if="game.profile.guild" class="lede">你已经在「{{ game.profile.guild.name }}」。要换，先离开。</p>
          <p v-if="!game.guilds.length" class="empty">还没有别人的公会。</p>
          <div v-for="guild in game.guilds" :key="guild.id" class="item">
            <span>{{ guild.name }} · {{ guild.level }} 级 · {{ guild.members }} 人 · 会长 {{ guild.leaderName }}</span>
            <button v-if="!game.profile.guild" class="btn" @click="game.act('/api/guilds/join', { guildId: guild.id }).then(loadSide)">加入</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'dye'">
        <div class="mount-stage">
          <div class="ride stage">
            <ActorFigure :look="previewLook" />
          </div>
          <div v-if="shownDye">
            <h3>{{ shownDye.name }}</h3>
            <p class="lede">{{ shownDye.blurb }}</p>
            <p class="lede">旁边的人也能看见。攻击、防御、生命和步子不读这个。</p>
            <div class="row">
              <button class="btn lantern" :disabled="wornDyeId === shownDye.id" @click="applyDye(shownDye.id)">染上</button>
              <button class="btn light" :disabled="!game.profile.dye" @click="applyDye('tea')">染回暖茶</button>
            </div>
          </div>
        </div>
        <div class="mount-grid">
          <button v-for="row in dyeRows" :key="row.id" type="button" class="mount-card dye-card" :class="{ on: shownDye?.id === row.id, worn: wornDyeId === row.id }" @click="dyePick = row.id">
            <i class="dye-swatch" :style="{ background: row.coat }" />
            <b>{{ row.name }}</b>
            <small>{{ wornDyeId === row.id ? '现在这身' : '可预览' }}</small>
          </button>
        </div>
      </template>

      <template v-else-if="game.panel === 'looks'">
        <div class="mount-stage">
          <div class="ride stage" :class="{ on: !!wardrobeMount }">
            <MountGlyph v-if="wardrobeMount" :id="wardrobeMount" />
            <ActorFigure :look="wardrobeLook" />
          </div>
          <div>
            <h3>{{ shownSaved?.name || '现在这身' }}</h3>
            <p class="lede">{{ shownSaved?.label || '衣色、绦带和坐骑预览可以收成一套。最多三套。' }}</p>
            <p class="lede">换上不加攻击、防御、生命，步子也不变。坐骑等级不够时，只换衣色和绦带。</p>
            <div class="row">
              <input v-model="lookName" maxlength="6" placeholder="给这身起个名" @keydown.enter="game.act('/api/look/save', { name: lookName }).then(() => { lookName = '' })" />
              <button class="btn lantern" @click="game.act('/api/look/save', { name: lookName }).then(() => { lookName = '' })">记下</button>
              <button v-if="shownSaved" class="btn" @click="game.act('/api/look/wear', { id: shownSaved.id })">换上</button>
              <button v-if="shownSaved" class="btn light" @click="game.act('/api/look/drop', { id: shownSaved.id }).then(() => { lookPick = '' })">拿掉</button>
            </div>
          </div>
        </div>
        <h3>绦带</h3>
        <p v-if="shownSash" class="lede">{{ shownSash.blurb }}</p>
        <div class="mount-grid">
          <button v-for="row in sashRows" :key="row.id" type="button" class="mount-card dye-card" :class="{ on: shownSash?.id === row.id, worn: wornSashId === row.id }" @click="sashPick = row.id">
            <i class="dye-swatch" :style="{ background: row.color || '#d08a3c' }" />
            <b>{{ row.name }}</b>
            <small>{{ wornSashId === row.id ? '系着' : '可系' }}</small>
          </button>
        </div>
        <div class="row">
          <button class="btn lantern" :disabled="!shownSash || wornSashId === shownSash.id" @click="game.act('/api/sash', { id: shownSash?.id || 'plain' }).then(() => { sashPick = ''; lookPick = '' })">系上</button>
        </div>
        <h3>已记下</h3>
        <p v-if="!savedLooks.length" class="empty">还没有记下的样子。先染色或系绦，再起个名。</p>
        <div v-for="row in savedLooks" :key="row.id" class="item" :class="{ on: shownSaved?.id === row.id }">
          <span>{{ row.name }}<small>{{ row.label }}</small></span>
          <button class="btn light" @click="lookPick = row.id">看</button>
        </div>
      </template>

      <template v-else-if="game.panel === 'cast'">
        <div class="cast-board">
          <svg class="rod" viewBox="0 0 88 48" aria-hidden="true">
            <path d="M10 36 Q36 10 78 8" fill="none" stroke="#6b3a1e" stroke-width="3" stroke-linecap="round" />
            <path d="M78 8 Q66 22 48 34" fill="none" stroke="#d5eef2" stroke-width="1.4" />
            <circle cx="48" cy="34" r="3.2" fill="#7eb8c9" stroke="#2a1810" stroke-width="1" />
          </svg>
          <div>
            <h3>抛一竿</h3>
            <p class="lede">站在星落镇或月光湖边上。钓上一条银鳞鱼，竿要歇一会儿。</p>
            <p class="lede">不涨采集熟练，也不动地图上的鱼点。战斗里不能抛。</p>
            <p class="lede">{{ castReadyNow ? '竿歇好了。' : '竿还要歇 ' + Math.ceil(castLeft / 1000) + ' 秒。' }}</p>
            <button class="btn lantern" :disabled="!castReadyNow" @click="game.act('/api/cast')">抛竿</button>
          </div>
        </div>
      </template>

      <template v-else-if="game.panel === 'pinch'">
        <div class="cast-board">
          <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
            <path d="M40 58 V22" fill="none" stroke="#3e6b3a" stroke-width="3" stroke-linecap="round" />
            <path d="M40 40 C24 34 14 22 18 12 C32 16 40 28 40 40Z" fill="#7aaa84" stroke="#2f4a28" stroke-width="1.4" />
            <path d="M40 32 C56 26 70 14 66 8 C52 12 44 22 40 32Z" fill="#d5e2b0" stroke="#2f4a28" stroke-width="1.4" />
            <circle cx="40" cy="16" r="3" fill="#e6c56a" stroke="#6b4423" stroke-width="1" />
          </svg>
          <div>
            <h3>采一枝</h3>
            <p class="lede">站在翠叶森林的林边。捏一枝露芽，手要歇一会儿。</p>
            <p class="lede">不涨采集熟练，也不动地图上的药点。战斗里不能采。露芽不能卖，也不能摆出来。</p>
            <p class="lede">背包里现有露芽 {{ sprigCount }}。{{ pinchReadyNow ? '手歇好了。' : '还要歇 ' + Math.ceil(pinchLeft / 1000) + ' 秒。' }}</p>
            <button class="btn lantern" :disabled="!pinchReadyNow" @click="game.act('/api/pinch')">采露</button>
          </div>
        </div>
      </template>

      <template v-else-if="game.panel === 'tea'">
        <div class="cast-board">
          <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
            <path d="M18 26 H58 V40 C58 50 48 56 38 56 C28 56 18 50 18 40 Z" fill="#f4e2c4" stroke="#6b4423" stroke-width="2" />
            <path d="M58 30 H70 C76 30 76 42 68 42 H58" fill="none" stroke="#6b4423" stroke-width="2" />
            <path d="M30 22 C32 16 36 16 38 22" fill="none" stroke="#c9a15a" stroke-width="1.6" stroke-linecap="round" />
            <path d="M24 60 H54" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
          </svg>
          <div>
            <h3>坐一会儿</h3>
            <p class="lede">茶席只在星落镇。可以自己坐，也可以请已经在镇上的好友。话从下面选，不能自己写，也不送东西。</p>
            <p class="lede">不加金币，不改属性。人还能走动。{{ teaReadyNow ? '可以入座。' : '茶还温着，再等 ' + Math.ceil(teaLeft / 1000) + ' 秒。' }}</p>
          </div>
        </div>
        <div class="seg thin">
          <button type="button" :class="{ on: teaMode === 'alone' }" @click="teaMode = 'alone'">自己坐</button>
          <button type="button" :class="{ on: teaMode === 'with' }" @click="teaMode = 'with'">请好友</button>
        </div>
        <template v-if="teaMode === 'alone'">
          <div v-for="line in teaAlone" :key="line.id" class="item" :class="{ on: teaPick === line.id }">
            <span>{{ line.text }}</span>
            <button type="button" class="btn light" @click="teaPick = line.id">选这句</button>
          </div>
        </template>
        <template v-else>
          <div class="row">
            <input v-model="teaName" placeholder="好友名字" />
          </div>
          <div v-for="line in teaWithLines" :key="line.id" class="item" :class="{ on: teaWithPick === line.id }">
            <span>{{ line.text }}</span>
            <button type="button" class="btn light" @click="teaWithPick = line.id">选这句</button>
          </div>
        </template>
        <div class="row">
          <button type="button" class="btn lantern" :disabled="!teaReadyNow || (teaMode === 'with' && !teaName.trim())" @click="sitTea">入座</button>
        </div>
      </template>

      <template v-else-if="game.panel === 'lamp'">
        <div class="cast-board">
          <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
            <path d="M44 8 V18" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
            <path d="M30 22 H58 L52 48 H36 Z" fill="#f6d48a" stroke="#c4513a" stroke-width="2" />
            <circle cx="44" cy="34" r="6" fill="#fff6d2" />
            <path d="M34 52 H54" stroke="#3d7f8a" stroke-width="3" stroke-linecap="round" />
            <path d="M28 58 H60" stroke="#1c4a58" stroke-width="2" stroke-linecap="round" opacity="0.45" />
          </svg>
          <div>
            <h3>放一盏</h3>
            <p class="lede">人在{{ game.profile?.lamp?.mapName || '月光湖' }}边上，一天放一盏。灯停在水面上，只供看。</p>
            <p class="lede">不钓鱼，不改抛竿，也不动背包。湖上现在 {{ game.profile?.lamp?.count || 0 }}/{{ game.profile?.lamp?.cap || 12 }} 盏。</p>
            <p class="lede">{{ lampToday ? '今天这一盏已经放过了。' : (onLake ? '今天还可以放一盏。' : '先到月光湖再放。') }}</p>
            <button type="button" class="btn lantern" :disabled="lampToday || !onLake" @click="game.act('/api/lamp')">放河灯</button>
          </div>
        </div>
        <p v-if="!lampRows.length" class="empty">今天的湖面上还没有灯。</p>
        <div v-for="(lamp, index) in lampRows" :key="index" class="item">
          <span>{{ lamp.name || '河灯' }}<small> · 水面上</small></span>
        </div>
      </template>

      <template v-else-if="game.panel === 'lane'">
        <div class="seg thin">
          <button type="button" :class="{ on: laneTab === 'qin' }" @click="laneTab = 'qin'">抚琴</button>
          <button type="button" :class="{ on: laneTab === 'board' }" @click="laneTab = 'board'">对弈</button>
          <button type="button" :class="{ on: laneTab === 'bird' }" @click="laneTab = 'bird'">喂雀</button>
          <button type="button" :class="{ on: laneTab === 'eave' }" @click="laneTab = 'eave'">檐下</button>
        </div>
        <template v-if="laneTab === 'qin'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M8 40 H80" stroke="#6b4423" stroke-width="7" stroke-linecap="round" />
              <path d="M16 36.5 H74 M16 40 H74 M16 43.5 H74" stroke="#e6c56a" stroke-width="1" />
              <circle cx="80" cy="40" r="3.5" fill="#c4513a" stroke="#6b4423" stroke-width="1" />
            </svg>
            <div>
              <h3>弹一支</h3>
              <p class="lede">只在星落镇。三支都是现成的，不能自己写。不加金币，也不进茶席。</p>
              <p class="lede">{{ qinReadyNow ? '弦歇好了。' : '弦还没歇，再等 ' + Math.ceil(qinLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="tune in qinTunes" :key="tune.id" class="item" :class="{ on: qinPick === tune.id }">
            <span>{{ tune.name }}<small> · {{ tune.text }}</small></span>
            <button type="button" class="btn light" @click="qinPick = tune.id">选这支</button>
          </div>
          <div class="row">
            <button type="button" class="btn lantern" :disabled="!qinReadyNow" @click="playQin">弹</button>
            <button type="button" class="btn light" :disabled="!qinReadyNow" @click="hearQin">听</button>
          </div>
          <p class="lede">听的时候，好友正在弹就听见那一支，否则听见街上按时候排好的。听完不算自己弹过。</p>
        </template>
        <template v-else-if="laneTab === 'board'">
          <div class="cast-board">
            <div class="lane-board" aria-hidden="true">
              <i v-for="cell in 9" :key="cell">
                <b v-if="stoneCells(boardStoneId).includes(cell - 1)" :class="{ pale: cell - 1 === 8 }" />
              </i>
            </div>
            <div>
              <h3>和{{ game.profile?.lane?.board?.foe || '石棋' }}对坐</h3>
              <p class="lede">只在星落镇。可以自己对石棋，也可以请已经在镇上的好友。不赌，不记胜负，不改物品。</p>
              <p class="lede">{{ boardReadyNow ? '可以落子。' : '棋还没收，再等 ' + Math.ceil(boardLeft / 1000) + ' 秒。' }}茶席的话不从这里选。</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: boardMode === 'alone' }" @click="boardMode = 'alone'">对石棋</button>
            <button type="button" :class="{ on: boardMode === 'with' }" @click="boardMode = 'with'">请好友</button>
          </div>
          <template v-if="boardMode === 'alone'">
            <div v-for="line in boardAloneLines" :key="line.id" class="item" :class="{ on: boardPick === line.id }">
              <span>{{ line.text }}<small v-if="line.reply"> · {{ line.reply }}</small></span>
              <button type="button" class="btn light" @click="boardPick = line.id">选这手</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="boardName" placeholder="好友名字" />
            </div>
            <div v-for="line in boardWithLines" :key="line.id" class="item" :class="{ on: boardWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="boardWithPick = line.id">选这手</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn lantern" :disabled="!boardReadyNow || (boardMode === 'with' && !boardName.trim())" @click="sitBoard">落子</button>
          </div>
        </template>
        <template v-else-if="laneTab === 'bird'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 40 C28 28 40 26 48 34 C56 26 70 30 66 42 C58 48 40 50 28 44 Z" fill="#8a6a48" stroke="#3a2412" stroke-width="1.4" />
              <path d="M48 34 L62 24" stroke="#3a2412" stroke-width="1.6" stroke-linecap="round" />
              <circle cx="30" cy="36" r="1.4" fill="#2a2118" />
              <path d="M24 52 H64" stroke="#c9a15a" stroke-width="2" stroke-linecap="round" />
            </svg>
            <div>
              <h3>撒一把</h3>
              <p class="lede">一天一次，人要站在星落镇广场中间。碎渣不进背包，也不是露芽。</p>
              <p class="lede">广场上现在 {{ game.profile?.lane?.bird?.count || 0 }}/{{ game.profile?.lane?.bird?.cap || 8 }} 处。{{ birdToday ? '今天已经撒过了。' : '今天还可以撒一把。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkSquare">走到广场</button>
            <button type="button" class="btn lantern" :disabled="birdToday || !onTownLane" @click="game.act('/api/birds')">喂雀</button>
          </div>
          <p v-if="!birdRows.length" class="empty">广场上这会儿没有麻雀。</p>
          <div v-for="(bird, index) in birdRows" :key="index" class="item">
            <span>{{ bird.name || '麻雀' }}<small> · 看着碎渣</small></span>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M8 28 L44 8 L80 28" fill="none" stroke="#6b4423" stroke-width="4" stroke-linejoin="round" />
              <path d="M18 28 V54 H70 V28" fill="none" stroke="#6b4423" stroke-width="2" />
              <path d="M40 54 V36 H54 V54" fill="none" stroke="#c9a15a" stroke-width="2" />
            </svg>
            <div>
              <h3>北屋檐下</h3>
              <p class="lede">街上细雨已经铺着的时候，走到北屋南檐，衣角能干一小会儿。雨还在下，步子不变。</p>
              <p class="lede">{{ eaveRaining ? '星落镇这会儿有细雨。' : '街上这会儿没下雨。' }}{{ eaveReadyNow ? '' : ' 衣角还干着，再等 ' + Math.ceil(eaveLeft / 1000) + ' 秒。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkPorch">走到檐下</button>
            <button type="button" class="btn lantern" :disabled="!eaveRaining || !eaveReadyNow" @click="game.act('/api/eave')">躲一会儿</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'yard'">
        <div class="seg thin">
          <button type="button" :class="{ on: yardTab === 'sweep' }" @click="yardTab = 'sweep'">扫阶</button>
          <button type="button" :class="{ on: yardTab === 'linen' }" @click="yardTab = 'linen'">晾巾</button>
          <button type="button" :class="{ on: yardTab === 'well' }" @click="yardTab = 'well'">汲水</button>
          <button type="button" :class="{ on: yardTab === 'slip' }" @click="yardTab = 'slip'">贴笺</button>
        </div>
        <template v-if="yardTab === 'sweep'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 46 L62 14" stroke="#6b4423" stroke-width="4" stroke-linecap="round" />
              <path d="M14 50 H34 M12 54 H36 M16 58 H32" stroke="#c9a15a" stroke-width="2" stroke-linecap="round" />
              <path d="M58 18 L70 10" stroke="#8a6244" stroke-width="3" stroke-linecap="round" />
            </svg>
            <div>
              <h3>扫一下</h3>
              <p class="lede">一天一次，人要站在星落镇西南屋的石阶上。扫帚和灰都不进背包。</p>
              <p class="lede">阶上现在 {{ game.profile?.yard?.sweep?.count || 0 }}/{{ game.profile?.yard?.sweep?.cap || 6 }} 处。{{ sweepToday ? '今天已经扫过了。' : '今天还可以扫一下。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkYard('sweep')">走到石阶</button>
            <button type="button" class="btn lantern" :disabled="sweepToday || !onTownLane" @click="game.act('/api/sweep')">扫阶</button>
          </div>
          <p v-if="!sweepRows.length" class="empty">石阶上这会儿还是干的。</p>
          <div v-for="(stroke, index) in sweepRows" :key="index" class="item">
            <span>{{ stroke.name || '旅人' }}<small> · 扫过</small></span>
          </div>
        </template>
        <template v-else-if="yardTab === 'linen'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M10 16 H78" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <path d="M28 16 V22 H48 V52 H28 Z" fill="#f4ead4" stroke="#6b4423" stroke-width="2" />
              <path d="M54 16 V22 H70 V44 H54 Z" fill="#d7e2c4" stroke="#6b4423" stroke-width="2" />
            </svg>
            <div>
              <h3>晾一条</h3>
              <p class="lede">只在星落镇东北屋的绳子下。三条都是现成的，不能自己写。不进衣橱，也不改衣色。</p>
              <p class="lede">绳上现在 {{ game.profile?.yard?.linen?.count || 0 }}/{{ game.profile?.yard?.linen?.cap || 6 }} 条。{{ linenToday ? '今天已经晾过了。' : '今天还可以晾一条。' }}</p>
            </div>
          </div>
          <div v-for="cloth in yardCloths" :key="cloth.id" class="item" :class="{ on: clothPick === cloth.id }">
            <span><i class="swatch" :style="{ background: cloth.color || '#f4ead4' }" />{{ cloth.name }}<small> · {{ cloth.text }}</small></span>
            <button type="button" class="btn light" @click="clothPick = cloth.id">选这条</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkYard('linen')">走到晾绳</button>
            <button type="button" class="btn lantern" :disabled="linenToday || !onTownLane" @click="hangLinen">晾上</button>
          </div>
          <p v-if="!linenRows.length" class="empty">绳子上这会儿是空的。</p>
          <div v-for="(cloth, index) in linenRows" :key="index" class="item">
            <span>{{ cloth.name || '旅人' }}<small> · {{ cloth.clothName || '巾' }}</small></span>
          </div>
        </template>
        <template v-else-if="yardTab === 'well'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <ellipse cx="44" cy="40" rx="26" ry="10" fill="none" stroke="#6b4423" stroke-width="4" />
              <path d="M18 40 V48 H70 V40" fill="none" stroke="#6b4423" stroke-width="3" />
              <ellipse cx="44" cy="40" rx="14" ry="5" fill="#c5d5d8" stroke="#3d7f8a" stroke-width="2" />
              <path d="M44 18 V36" stroke="#6b4423" stroke-width="2" />
              <path d="M36 22 H52" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
            </svg>
            <div>
              <h3>打一桶</h3>
              <p class="lede">只在星落镇西街的井台。井水不进背包，也不改抛竿。打完歇 20 秒，人还能走。</p>
              <p class="lede">{{ wellReadyNow ? '桶放稳了。' : '桶还没放稳，再等 ' + Math.ceil(wellLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkYard('well')">走到井台</button>
            <button type="button" class="btn lantern" :disabled="!wellReadyNow || !onTownLane" @click="game.act('/api/well')">汲水</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M24 8 H64 V56 H24 Z" fill="#f6edd6" stroke="#6b4423" stroke-width="2" />
              <path d="M32 22 H56 M32 32 H56 M32 42 H48" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
            </svg>
            <div>
              <h3>贴一句</h3>
              <p class="lede">只在星落镇东南屋的墙边。三句都是现成的，不能自己写。不寄信，也不留露芽。</p>
              <p class="lede">墙上现在 {{ game.profile?.yard?.slip?.count || 0 }}/{{ game.profile?.yard?.slip?.cap || 8 }} 张。{{ slipToday ? '今天已经贴过了。' : '今天还可以贴一句。' }}{{ slipReadyNow ? '可以读。' : '纸还没看完，再等 ' + Math.ceil(slipReadLeft / 1000) + ' 秒。' }}</p>
            </div>
          </div>
          <div v-for="line in yardLines" :key="line.id" class="item" :class="{ on: slipPick === line.id }">
            <span>{{ line.text }}</span>
            <button type="button" class="btn light" @click="slipPick = line.id">选这句</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkYard('slip')">走到墙边</button>
            <button type="button" class="btn lantern" :disabled="slipToday || !onTownLane" @click="postSlip">贴上</button>
            <button type="button" class="btn light" :disabled="!slipReadyNow || !onTownLane" @click="readSlip">读</button>
          </div>
          <p class="lede">读的时候，好友今天贴过就看见那一张，否则看见墙上按时候排好的。读完不算自己贴过。</p>
          <p v-if="!slipRows.length" class="empty">墙上这会儿还是空的。</p>
          <div v-for="(paper, index) in slipRows" :key="index" class="item">
            <span>{{ paper.name || '旅人' }}<small> · {{ paper.text }}</small></span>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'niche'">
        <div class="seg thin">
          <button type="button" :class="{ on: nicheTab === 'scent' }" @click="nicheTab = 'scent'">上香</button>
          <button type="button" :class="{ on: nicheTab === 'bell' }" @click="nicheTab = 'bell'">摇铃</button>
          <button type="button" :class="{ on: nicheTab === 'offer' }" @click="nicheTab = 'offer'">供果</button>
          <button type="button" :class="{ on: nicheTab === 'greet' }" @click="nicheTab = 'greet'">问安</button>
        </div>
        <template v-if="nicheTab === 'scent'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 56 H70" stroke="#6b4423" stroke-width="4" stroke-linecap="round" />
              <path d="M44 52 V22" stroke="#8a6244" stroke-width="3" stroke-linecap="round" />
              <circle cx="44" cy="16" r="5" fill="#e7d3a4" stroke="#6b4423" stroke-width="1.5" />
              <path d="M44 10 C46 4 52 6 50 2" fill="none" stroke="#c9a15a" stroke-width="1.6" stroke-linecap="round" />
            </svg>
            <div>
              <h3>上一支</h3>
              <p class="lede">一天一次，人要站在星落镇北面的香案前。三支都是现成的，不能自己写。香不进背包。</p>
              <p class="lede">案上现在 {{ game.profile?.niche?.scent?.count || 0 }}/{{ game.profile?.niche?.scent?.cap || 6 }} 支。{{ scentToday ? '今天已经上过了。' : '今天还可以上一支。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="scent in nicheScents" :key="scent.id" class="item" :class="{ on: scentPick === scent.id }">
            <span><i class="swatch" :style="{ background: scent.color || '#e7d3a4' }" />{{ scent.name }}<small> · {{ scent.text }}</small></span>
            <button type="button" class="btn light" @click="scentPick = scent.id">选这支</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkNiche('scent')">走到香案</button>
            <button type="button" class="btn lantern" :disabled="scentToday || !onTownLane" @click="lightScent">上香</button>
          </div>
          <p v-if="!scentRows.length" class="empty">香案上这会儿还是空的。</p>
          <div v-for="(scent, index) in scentRows" :key="index" class="item">
            <span>{{ scent.name || '旅人' }}<small> · {{ scent.scentName || '香' }}</small></span>
          </div>
        </template>
        <template v-else-if="nicheTab === 'bell'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M44 8 V16" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
              <path d="M28 18 H60 L54 44 H34 Z" fill="#e6c56a" stroke="#6b4423" stroke-width="2" />
              <circle cx="44" cy="50" r="4" fill="#c4513a" stroke="#6b4423" stroke-width="1.5" />
            </svg>
            <div>
              <h3>摇一下</h3>
              <p class="lede">只在星落镇北面的铃柱。不进招呼，也不改步速。摇完歇 20 秒，人还能走。</p>
              <p class="lede">{{ bellReadyNow ? '铃歇好了。' : '铃还没歇，再等 ' + Math.ceil(bellLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkNiche('bell')">走到铃柱</button>
            <button type="button" class="btn lantern" :disabled="!bellReadyNow || !onTownLane" @click="game.act('/api/bell')">摇铃</button>
          </div>
        </template>
        <template v-else-if="nicheTab === 'offer'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <ellipse cx="44" cy="46" rx="26" ry="8" fill="#efe2c4" stroke="#6b4423" stroke-width="2" />
              <circle cx="36" cy="34" r="7" fill="#7f9a62" stroke="#6b4423" stroke-width="1.5" />
              <path d="M52 40 C58 28 66 30 62 40" fill="#e2b15a" stroke="#6b4423" stroke-width="1.5" />
            </svg>
            <div>
              <h3>供一份</h3>
              <p class="lede">一天一次，人要站在星落镇北面的供案前。三份都是现成的。不进仓库，也不是茶，更不是井水。</p>
              <p class="lede">案上现在 {{ game.profile?.niche?.offer?.count || 0 }}/{{ game.profile?.niche?.offer?.cap || 6 }} 份。{{ offerToday ? '今天已经供过了。' : '今天还可以供一份。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="offer in nicheOffers" :key="offer.id" class="item" :class="{ on: offerPick === offer.id }">
            <span><i class="swatch" :style="{ background: offer.color || '#7f9a62' }" />{{ offer.name }}<small> · {{ offer.text }}</small></span>
            <button type="button" class="btn light" @click="offerPick = offer.id">选这份</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkNiche('offer')">走到供案</button>
            <button type="button" class="btn lantern" :disabled="offerToday || !onTownLane" @click="placeOffer">供上</button>
          </div>
          <p v-if="!offerRows.length" class="empty">供案上这会儿还是空的。</p>
          <div v-for="(offer, index) in offerRows" :key="index" class="item">
            <span>{{ offer.name || '旅人' }}<small> · {{ offer.offerName || '果' }}</small></span>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 48 H72" stroke="#6b4423" stroke-width="4" stroke-linecap="round" />
              <path d="M28 48 V28 H60 V48" fill="#efe2c4" stroke="#6b4423" stroke-width="2" />
              <path d="M36 28 V16 H52 V28" fill="#cbb892" stroke="#6b4423" stroke-width="1.5" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇北面的安位。可以自己问石龛，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不改棋。{{ greetReadyNow ? '可以问。' : '安还没问完，再等 ' + Math.ceil(greetLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: greetMode === 'alone' }" @click="greetMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: greetMode === 'with' }" @click="greetMode = 'with'">请好友</button>
          </div>
          <template v-if="greetMode === 'alone'">
            <div v-for="line in greetAloneLines" :key="line.id" class="item" :class="{ on: greetPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="greetPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="greetName" placeholder="好友名字" />
            </div>
            <div v-for="line in greetWithLines" :key="line.id" class="item" :class="{ on: greetWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="greetWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkNiche('greet')">走到安位</button>
            <button type="button" class="btn lantern" :disabled="!greetReadyNow || !onTownLane || (greetMode === 'with' && !greetName.trim())" @click="askGreet">问安</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'bed'">
        <div class="seg thin">
          <button type="button" :class="{ on: bedTab === 'soil' }" @click="bedTab = 'soil'">培土</button>
          <button type="button" :class="{ on: bedTab === 'twig' }" @click="bedTab = 'twig'">插枝</button>
          <button type="button" :class="{ on: bedTab === 'leaf' }" @click="bedTab = 'leaf'">拂叶</button>
          <button type="button" :class="{ on: bedTab === 'plot' }" @click="bedTab = 'plot'">问圃</button>
        </div>
        <template v-if="bedTab === 'soil'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M14 46 C28 40 40 48 52 42 C64 36 74 44 80 40" fill="none" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <path d="M22 46 H46 V56 H22 Z" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
              <path d="M50 42 H70 V54 H50 Z" fill="#a67a52" stroke="#3a2412" stroke-width="1.5" />
            </svg>
            <div>
              <h3>培一下</h3>
              <p class="lede">一天一次，人要站在星落镇西边的土畦上。土不进背包，也不是井水。</p>
              <p class="lede">畦上现在 {{ game.profile?.bed?.soil?.count || 0 }}/{{ game.profile?.bed?.soil?.cap || 6 }} 处。{{ soilToday ? '今天已经培过了。' : '今天还可以培一下。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkBed('soil')">走到土畦</button>
            <button type="button" class="btn lantern" :disabled="soilToday || !onTownLane" @click="game.act('/api/soil')">培土</button>
          </div>
          <p v-if="!soilRows.length" class="empty">土畦上这会儿还是平的。</p>
          <div v-for="(row, index) in soilRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 培过</small></span>
          </div>
        </template>
        <template v-else-if="bedTab === 'twig'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 56 H70" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <path d="M32 56 C34 36 28 24 36 14" fill="none" stroke="#7f9a62" stroke-width="3" stroke-linecap="round" />
              <path d="M52 56 C50 40 58 28 54 16" fill="none" stroke="#c9a15a" stroke-width="3" stroke-linecap="round" />
              <circle cx="36" cy="14" r="3" fill="#d7e2c4" stroke="#3a2412" stroke-width="1" />
            </svg>
            <div>
              <h3>插一枝</h3>
              <p class="lede">只在星落镇西边的枝畦。三枝都是现成的，不能自己写。不进背包，也不是露芽。</p>
              <p class="lede">畦上现在 {{ game.profile?.bed?.twig?.count || 0 }}/{{ game.profile?.bed?.twig?.cap || 6 }} 枝。{{ twigToday ? '今天已经插过了。' : '今天还可以插一枝。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="twig in bedTwigs" :key="twig.id" class="item" :class="{ on: twigPick === twig.id }">
            <span><i class="swatch" :style="{ background: twig.color || '#d7e2c4' }" />{{ twig.name }}<small> · {{ twig.text }}</small></span>
            <button type="button" class="btn light" @click="twigPick = twig.id">选这枝</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkBed('twig')">走到枝畦</button>
            <button type="button" class="btn lantern" :disabled="twigToday || !onTownLane" @click="plantTwig">插上</button>
          </div>
          <p v-if="!twigRows.length" class="empty">枝畦上这会儿还是空的。</p>
          <div v-for="(twig, index) in twigRows" :key="index" class="item">
            <span>{{ twig.name || '旅人' }}<small> · {{ twig.twigName || '枝' }}</small></span>
          </div>
        </template>
        <template v-else-if="bedTab === 'leaf'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M44 52 V22" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <path d="M44 28 C28 20 24 36 44 40 C64 36 60 20 44 28 Z" fill="#7f9a62" stroke="#3a2412" stroke-width="1.5" />
              <path d="M44 18 C36 8 28 14 32 22" fill="none" stroke="#7f9a62" stroke-width="2" stroke-linecap="round" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇西边的叶畦。不进背包，不喂雀，也不改细雨。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ leafReadyNow ? '叶歇好了。' : '叶还没歇，再等 ' + Math.ceil(leafLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkBed('leaf')">走到叶畦</button>
            <button type="button" class="btn lantern" :disabled="!leafReadyNow || !onTownLane" @click="game.act('/api/leaf')">拂叶</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 48 C30 40 58 40 72 48" fill="none" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <path d="M28 48 V30 H60 V48" fill="#d7e2c4" stroke="#6b4423" stroke-width="1.5" />
              <path d="M40 30 V18 H48 V30" fill="#7f9a62" stroke="#3a2412" stroke-width="1.2" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇西边的圃边。可以自己问这畦，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进龛前。{{ plotReadyNow ? '可以问。' : '圃还没问完，再等 ' + Math.ceil(plotLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: plotMode === 'alone' }" @click="plotMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: plotMode === 'with' }" @click="plotMode = 'with'">请好友</button>
          </div>
          <template v-if="plotMode === 'alone'">
            <div v-for="line in plotAloneLines" :key="line.id" class="item" :class="{ on: plotPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="plotPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="plotName" placeholder="好友名字" />
            </div>
            <div v-for="line in plotWithLines" :key="line.id" class="item" :class="{ on: plotWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="plotWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkBed('plot')">走到圃边</button>
            <button type="button" class="btn lantern" :disabled="!plotReadyNow || !onTownLane || (plotMode === 'with' && !plotName.trim())" @click="askPlot">问圃</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'hall'">
        <div class="seg thin">
          <button type="button" :class="{ on: hallTab === 'ink' }" @click="hallTab = 'ink'">研墨</button>
          <button type="button" :class="{ on: hallTab === 'sheet' }" @click="hallTab = 'sheet'">铺纸</button>
          <button type="button" :class="{ on: hallTab === 'desk' }" @click="hallTab = 'desk'">拂案</button>
          <button type="button" :class="{ on: hallTab === 'say' }" @click="hallTab = 'say'">问句</button>
        </div>
        <template v-if="hallTab === 'ink'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 46 H70 V54 H18 Z" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
              <ellipse cx="44" cy="36" rx="16" ry="8" fill="#2a241c" stroke="#6b4423" stroke-width="1.5" />
              <path d="M58 20 C64 28 62 36 54 34" fill="none" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
            </svg>
            <div>
              <h3>研一下</h3>
              <p class="lede">一天一次，人要站在星落镇东边的墨案上。墨不进背包，也不是香。</p>
              <p class="lede">案上现在 {{ game.profile?.hall?.ink?.count || 0 }}/{{ game.profile?.hall?.ink?.cap || 6 }} 处。{{ inkToday ? '今天已经研过了。' : '今天还可以研一下。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkHall('ink')">走到墨案</button>
            <button type="button" class="btn lantern" :disabled="inkToday || !onTownLane" @click="game.act('/api/ink')">研墨</button>
          </div>
          <p v-if="!inkRows.length" class="empty">墨案上这会儿还是干的。</p>
          <div v-for="(row, index) in inkRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 研过</small></span>
          </div>
        </template>
        <template v-else-if="hallTab === 'sheet'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M22 50 H66 V56 H22 Z" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
              <path d="M30 18 H52 V46 H30 Z" fill="#f4ead4" stroke="#6b4423" stroke-width="1.5" />
              <path d="M56 24 H70 V46 H56 Z" fill="#e6d7a8" stroke="#6b4423" stroke-width="1.5" />
            </svg>
            <div>
              <h3>铺一张</h3>
              <p class="lede">只在星落镇东边的纸案。三张都是现成的，不能自己写。不进背包，也不是墙笺。</p>
              <p class="lede">案上现在 {{ game.profile?.hall?.sheet?.count || 0 }}/{{ game.profile?.hall?.sheet?.cap || 6 }} 张。{{ sheetToday ? '今天已经铺过了。' : '今天还可以铺一张。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="sheet in hallSheets" :key="sheet.id" class="item" :class="{ on: sheetPick === sheet.id }">
            <span><i class="swatch" :style="{ background: sheet.color || '#f4ead4' }" />{{ sheet.name }}<small> · {{ sheet.text }}</small></span>
            <button type="button" class="btn light" @click="sheetPick = sheet.id">选这张</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkHall('sheet')">走到纸案</button>
            <button type="button" class="btn lantern" :disabled="sheetToday || !onTownLane" @click="laySheet">铺上</button>
          </div>
          <p v-if="!sheetRows.length" class="empty">纸案上这会儿还是空的。</p>
          <div v-for="(sheet, index) in sheetRows" :key="index" class="item">
            <span>{{ sheet.name || '旅人' }}<small> · {{ sheet.sheetName || '纸' }}</small></span>
          </div>
        </template>
        <template v-else-if="hallTab === 'desk'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 46 H72 V54 H16 Z" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
              <path d="M24 46 V28 H64 V46" fill="#cbb892" stroke="#6b4423" stroke-width="1.5" />
              <path d="M34 34 H54" stroke="#6b4423" stroke-width="1.5" stroke-linecap="round" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇东边的书案。不进背包，不扫阶，也不拂叶。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ deskReadyNow ? '案歇好了。' : '案还没歇，再等 ' + Math.ceil(deskLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkHall('desk')">走到书案</button>
            <button type="button" class="btn lantern" :disabled="!deskReadyNow || !onTownLane" @click="game.act('/api/desk')">拂案</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 48 H70 V56 H18 Z" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
              <path d="M30 48 V22 H58 V48" fill="#efe2c4" stroke="#6b4423" stroke-width="1.5" />
              <path d="M36 30 H52" stroke="#2a241c" stroke-width="2" stroke-linecap="round" />
              <path d="M36 36 H48" stroke="#2a241c" stroke-width="2" stroke-linecap="round" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇东边的句位。可以自己问这案，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进西圃。{{ sayReadyNow ? '可以问。' : '句还没问完，再等 ' + Math.ceil(sayLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: sayMode === 'alone' }" @click="sayMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: sayMode === 'with' }" @click="sayMode = 'with'">请好友</button>
          </div>
          <template v-if="sayMode === 'alone'">
            <div v-for="line in sayAloneLines" :key="line.id" class="item" :class="{ on: sayPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="sayPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="sayName" placeholder="好友名字" />
            </div>
            <div v-for="line in sayWithLines" :key="line.id" class="item" :class="{ on: sayWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="sayWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkHall('say')">走到句位</button>
            <button type="button" class="btn lantern" :disabled="!sayReadyNow || !onTownLane || (sayMode === 'with' && !sayName.trim())" @click="askSay">问句</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'stove'">
        <div class="seg thin">
          <button type="button" :class="{ on: stoveTab === 'wood' }" @click="stoveTab = 'wood'">添柴</button>
          <button type="button" :class="{ on: stoveTab === 'bowl' }" @click="stoveTab = 'bowl'">温粥</button>
          <button type="button" :class="{ on: stoveTab === 'soot' }" @click="stoveTab = 'soot'">拂灶</button>
          <button type="button" :class="{ on: stoveTab === 'kin' }" @click="stoveTab = 'kin'">问灶</button>
        </div>
        <template v-if="stoveTab === 'wood'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 40 H72 V52 H16 Z" fill="#6b4423" stroke="#3a2412" stroke-width="1.5" />
              <path d="M24 40 L32 18" stroke="#8a6244" stroke-width="4" stroke-linecap="round" />
              <path d="M40 40 L46 16" stroke="#c4513a" stroke-width="4" stroke-linecap="round" />
              <path d="M56 40 L50 20" stroke="#e6c56a" stroke-width="4" stroke-linecap="round" />
            </svg>
            <div>
              <h3>添一把</h3>
              <p class="lede">一天一次，人要站在星落镇南边的柴架上。柴不进背包，也不涨采集熟练。</p>
              <p class="lede">灶上现在 {{ game.profile?.stove?.wood?.count || 0 }}/{{ game.profile?.stove?.wood?.cap || 6 }} 处。{{ woodToday ? '今天已经添过了。' : '今天还可以添一把。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkStove('wood')">走到柴架</button>
            <button type="button" class="btn lantern" :disabled="woodToday || !onTownLane" @click="game.act('/api/wood')">添柴</button>
          </div>
          <p v-if="!woodRows.length" class="empty">柴架上这会儿还是空的。</p>
          <div v-for="(row, index) in woodRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 添过</small></span>
          </div>
        </template>
        <template v-else-if="stoveTab === 'bowl'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M22 48 H66 V54 H22 Z" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
              <path d="M30 28 H52 C52 46 30 46 30 28 Z" fill="#f4ead4" stroke="#6b4423" stroke-width="1.5" />
              <path d="M56 30 H70 C70 44 56 44 56 30 Z" fill="#e6c56a" stroke="#6b4423" stroke-width="1.5" />
            </svg>
            <div>
              <h3>温一碗</h3>
              <p class="lede">只在星落镇南边的粥案。三碗都是现成的，不能自己写。不进背包，也不是茶，不涨料理熟练。</p>
              <p class="lede">灶上现在 {{ game.profile?.stove?.bowl?.count || 0 }}/{{ game.profile?.stove?.bowl?.cap || 6 }} 碗。{{ bowlToday ? '今天已经温过了。' : '今天还可以温一碗。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="bowl in stoveBowls" :key="bowl.id" class="item" :class="{ on: bowlPick === bowl.id }">
            <span><i class="swatch" :style="{ background: bowl.color || '#f4ead4' }" />{{ bowl.name }}<small> · {{ bowl.text }}</small></span>
            <button type="button" class="btn light" @click="bowlPick = bowl.id">选这碗</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkStove('bowl')">走到粥案</button>
            <button type="button" class="btn lantern" :disabled="bowlToday || !onTownLane" @click="warmBowl">温上</button>
          </div>
          <p v-if="!bowlRows.length" class="empty">粥案上这会儿还是空的。</p>
          <div v-for="(bowl, index) in bowlRows" :key="index" class="item">
            <span>{{ bowl.name || '旅人' }}<small> · {{ bowl.bowlName || '粥' }}</small></span>
          </div>
        </template>
        <template v-else-if="stoveTab === 'soot'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 46 H70 V56 H18 Z" fill="#6b4423" stroke="#3a2412" stroke-width="1.5" />
              <path d="M28 46 V30 H60 V46" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
              <ellipse cx="44" cy="28" rx="12" ry="6" fill="#2a241c" stroke="#6b4423" stroke-width="1.5" />
              <path d="M44 22 V12" stroke="#c4513a" stroke-width="2" stroke-linecap="round" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇南边的灶台。不进背包，不扫阶，也不拂案。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ sootReadyNow ? '灶歇好了。' : '灶还没歇，再等 ' + Math.ceil(sootLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkStove('soot')">走到灶台</button>
            <button type="button" class="btn lantern" :disabled="!sootReadyNow || !onTownLane" @click="game.act('/api/soot')">拂灶</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M20 48 H68 V56 H20 Z" fill="#6b4423" stroke="#3a2412" stroke-width="1.5" />
              <path d="M32 48 V26 H56 V48" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
              <circle cx="44" cy="22" r="6" fill="#e6c56a" stroke="#c4513a" stroke-width="1.5" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇南边的问位。可以自己问这灶，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进东塾。{{ kinReadyNow ? '可以问。' : '灶还没问完，再等 ' + Math.ceil(kinLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: kinMode === 'alone' }" @click="kinMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: kinMode === 'with' }" @click="kinMode = 'with'">请好友</button>
          </div>
          <template v-if="kinMode === 'alone'">
            <div v-for="line in kinAloneLines" :key="line.id" class="item" :class="{ on: kinPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="kinPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="kinName" placeholder="好友名字" />
            </div>
            <div v-for="line in kinWithLines" :key="line.id" class="item" :class="{ on: kinWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="kinWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkStove('kin')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!kinReadyNow || !onTownLane || (kinMode === 'with' && !kinName.trim())" @click="askStove">问灶</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'crib'">
        <div class="seg thin">
          <button type="button" :class="{ on: cribTab === 'hay' }" @click="cribTab = 'hay'">添料</button>
          <button type="button" :class="{ on: cribTab === 'mash' }" @click="cribTab = 'mash'">换料</button>
          <button type="button" :class="{ on: cribTab === 'trough' }" @click="cribTab = 'trough'">拂槽</button>
          <button type="button" :class="{ on: cribTab === 'oat' }" @click="cribTab = 'oat'">问槽</button>
        </div>
        <template v-if="cribTab === 'hay'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M14 46 H74 V56 H14 Z" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
              <path d="M28 46 C32 28 40 24 44 46" fill="#c6a15a" stroke="#6b4423" stroke-width="1.5" />
              <path d="M44 46 C48 22 58 26 62 46" fill="#e6c56a" stroke="#6b4423" stroke-width="1.5" />
            </svg>
            <div>
              <h3>添一把</h3>
              <p class="lede">一天一次，人要站在星落镇西边的料架上。料不进背包，也不涨采集熟练。</p>
              <p class="lede">棚里现在 {{ game.profile?.crib?.hay?.count || 0 }}/{{ game.profile?.crib?.hay?.cap || 6 }} 处。{{ hayToday ? '今天已经添过了。' : '今天还可以添一把。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkCrib('hay')">走到料架</button>
            <button type="button" class="btn lantern" :disabled="hayToday || !onTownLane" @click="game.act('/api/hay')">添料</button>
          </div>
          <p v-if="!hayRows.length" class="empty">料架上这会儿还是空的。</p>
          <div v-for="(row, index) in hayRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 添过</small></span>
          </div>
        </template>
        <template v-else-if="cribTab === 'mash'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 48 H72 V56 H16 Z" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
              <path d="M24 30 H40 V48 H24 Z" fill="#c6a15a" stroke="#6b4423" stroke-width="1.5" />
              <path d="M46 26 H64 V48 H46 Z" fill="#7f9a62" stroke="#6b4423" stroke-width="1.5" />
            </svg>
            <div>
              <h3>换一槽</h3>
              <p class="lede">只在星落镇西边的料案。三槽都是现成的，不能自己写。不进背包，也不是粥，不涨料理熟练。</p>
              <p class="lede">棚里现在 {{ game.profile?.crib?.mash?.count || 0 }}/{{ game.profile?.crib?.mash?.cap || 6 }} 槽。{{ mashToday ? '今天已经换过了。' : '今天还可以换一槽。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="mash in cribMashes" :key="mash.id" class="item" :class="{ on: mashPick === mash.id }">
            <span><i class="swatch" :style="{ background: mash.color || '#c6a15a' }" />{{ mash.name }}<small> · {{ mash.text }}</small></span>
            <button type="button" class="btn light" @click="mashPick = mash.id">选这槽</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkCrib('mash')">走到料案</button>
            <button type="button" class="btn lantern" :disabled="mashToday || !onTownLane" @click="setMash">换上</button>
          </div>
          <p v-if="!mashRows.length" class="empty">料案上这会儿还是空的。</p>
          <div v-for="(mash, index) in mashRows" :key="index" class="item">
            <span>{{ mash.name || '旅人' }}<small> · {{ mash.mashName || '料' }}</small></span>
          </div>
        </template>
        <template v-else-if="cribTab === 'trough'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M12 28 H76 L68 50 H20 Z" fill="#cbb892" stroke="#6b4423" stroke-width="1.5" />
              <path d="M18 28 V18 H26 V28" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
              <path d="M62 28 V18 H70 V28" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇西边的槽台。不进背包，不拂灶，也不拂叶。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ troughReadyNow ? '槽歇好了。' : '槽还没歇，再等 ' + Math.ceil(troughLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkCrib('trough')">走到槽台</button>
            <button type="button" class="btn lantern" :disabled="!troughReadyNow || !onTownLane" @click="game.act('/api/trough')">拂槽</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 46 H70 V56 H18 Z" fill="#8a6244" stroke="#3a2412" stroke-width="1.5" />
              <path d="M30 46 V30 H58 V46" fill="#cbb892" stroke="#6b4423" stroke-width="1.5" />
              <circle cx="44" cy="22" r="6" fill="#c6a15a" stroke="#6b4423" stroke-width="1.5" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇西边的问位。可以自己问这槽，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进南灶。{{ oatReadyNow ? '可以问。' : '槽还没问完，再等 ' + Math.ceil(oatLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: oatMode === 'alone' }" @click="oatMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: oatMode === 'with' }" @click="oatMode = 'with'">请好友</button>
          </div>
          <template v-if="oatMode === 'alone'">
            <div v-for="line in oatAloneLines" :key="line.id" class="item" :class="{ on: oatPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="oatPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="oatName" placeholder="好友名字" />
            </div>
            <div v-for="line in oatWithLines" :key="line.id" class="item" :class="{ on: oatWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="oatWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkCrib('oat')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!oatReadyNow || !onTownLane || (oatMode === 'with' && !oatName.trim())" @click="askCrib">问槽</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'mill'">
        <div class="seg thin">
          <button type="button" :class="{ on: millTab === 'grind' }" @click="millTab = 'grind'">推磨</button>
          <button type="button" :class="{ on: millTab === 'sieve' }" @click="millTab = 'sieve'">换箩</button>
          <button type="button" :class="{ on: millTab === 'quern' }" @click="millTab = 'quern'">拂磨</button>
          <button type="button" :class="{ on: millTab === 'ask' }" @click="millTab = 'ask'">问磨</button>
        </div>
        <template v-if="millTab === 'grind'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <ellipse cx="44" cy="40" rx="26" ry="10" fill="#8a7a68" stroke="#3a2412" stroke-width="1.5" />
              <ellipse cx="44" cy="34" rx="22" ry="8" fill="#cbb892" stroke="#6b4423" stroke-width="1.5" />
              <path d="M44 26 V14" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
              <path d="M44 16 H62" stroke="#8a6244" stroke-width="3" stroke-linecap="round" />
            </svg>
            <div>
              <h3>推一圈</h3>
              <p class="lede">一天一次，人要站在星落镇东北的磨盘上。粉不进背包，也不涨采集熟练。</p>
              <p class="lede">磨上现在 {{ game.profile?.mill?.grind?.count || 0 }}/{{ game.profile?.mill?.grind?.cap || 6 }} 处。{{ grindToday ? '今天已经推过了。' : '今天还可以推一圈。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkMill('grind')">走到磨盘</button>
            <button type="button" class="btn lantern" :disabled="grindToday || !onTownLane" @click="game.act('/api/grind')">推磨</button>
          </div>
          <p v-if="!grindRows.length" class="empty">磨盘上这会儿还是空的。</p>
          <div v-for="(row, index) in grindRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 推过</small></span>
          </div>
        </template>
        <template v-else-if="millTab === 'sieve'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 28 H70 L62 48 H26 Z" fill="#e6d7a8" stroke="#6b4423" stroke-width="1.5" />
              <path d="M22 34 H66 M26 40 H62 M30 46 H58" stroke="#c6a15a" stroke-width="1.2" />
              <path d="M44 18 V28" stroke="#8a6244" stroke-width="2" stroke-linecap="round" />
            </svg>
            <div>
              <h3>换一箩</h3>
              <p class="lede">只在星落镇东北的箩案。三箩都是现成的，不能自己写。不进背包，也不是粥，不涨料理熟练。</p>
              <p class="lede">案上现在 {{ game.profile?.mill?.sieve?.count || 0 }}/{{ game.profile?.mill?.sieve?.cap || 6 }} 箩。{{ sieveToday ? '今天已经换过了。' : '今天还可以换一箩。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="sieve in millSieves" :key="sieve.id" class="item" :class="{ on: sievePick === sieve.id }">
            <span><i class="swatch" :style="{ background: sieve.color || '#c6a15a' }" />{{ sieve.name }}<small> · {{ sieve.text }}</small></span>
            <button type="button" class="btn light" @click="sievePick = sieve.id">选这箩</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkMill('sieve')">走到箩案</button>
            <button type="button" class="btn lantern" :disabled="sieveToday || !onTownLane" @click="setSieve">换上</button>
          </div>
          <p v-if="!sieveRows.length" class="empty">箩案上这会儿还是空的。</p>
          <div v-for="(sieve, index) in sieveRows" :key="index" class="item">
            <span>{{ sieve.name || '旅人' }}<small> · {{ sieve.sieveName || '箩' }}</small></span>
          </div>
        </template>
        <template v-else-if="millTab === 'quern'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <ellipse cx="40" cy="40" rx="22" ry="9" fill="#cbb892" stroke="#6b4423" stroke-width="1.5" />
              <path d="M58 18 L70 46" stroke="#8a6244" stroke-width="3" stroke-linecap="round" />
              <path d="M64 42 H74" stroke="#efe2c4" stroke-width="2" stroke-linecap="round" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇东北的磨台。不进背包，不拂槽，也不拂灶。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ quernReadyNow ? '磨歇好了。' : '磨还没歇，再等 ' + Math.ceil(quernLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkMill('quern')">走到磨台</button>
            <button type="button" class="btn lantern" :disabled="!quernReadyNow || !onTownLane" @click="game.act('/api/quern')">拂磨</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <ellipse cx="44" cy="46" rx="24" ry="8" fill="#8a7a68" stroke="#3a2412" stroke-width="1.5" />
              <circle cx="32" cy="24" r="7" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="56" cy="24" r="7" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <path d="M32 32 V40 M56 32 V40" stroke="#6b4423" stroke-width="1.5" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇东北的问位。可以自己问这磨，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进槽棚。{{ millReadyNow ? '可以问。' : '磨还没问完，再等 ' + Math.ceil(millLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: millMode === 'alone' }" @click="millMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: millMode === 'with' }" @click="millMode = 'with'">请好友</button>
          </div>
          <template v-if="millMode === 'alone'">
            <div v-for="line in millAloneLines" :key="line.id" class="item" :class="{ on: millPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="millPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="millName" placeholder="好友名字" />
            </div>
            <div v-for="line in millWithLines" :key="line.id" class="item" :class="{ on: millWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="millWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkMill('ask')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!millReadyNow || !onTownLane || (millMode === 'with' && !millName.trim())" @click="askMill">问磨</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'loom'">
        <div class="seg thin">
          <button type="button" :class="{ on: loomTab === 'needle' }" @click="loomTab = 'needle'">穿针</button>
          <button type="button" :class="{ on: loomTab === 'motif' }" @click="loomTab = 'motif'">换样</button>
          <button type="button" :class="{ on: loomTab === 'frame' }" @click="loomTab = 'frame'">拂架</button>
          <button type="button" :class="{ on: loomTab === 'ask' }" @click="loomTab = 'ask'">问绣</button>
        </div>
        <template v-if="loomTab === 'needle'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M22 46 L58 14" stroke="#cbb892" stroke-width="2" stroke-linecap="round" />
              <path d="M58 14 L66 18" stroke="#6b4423" stroke-width="2.4" stroke-linecap="round" />
              <circle cx="20" cy="48" r="3" fill="#c4513a" />
              <path d="M20 48 C12 40 16 30 28 32" fill="none" stroke="#9c2b1a" stroke-width="1.4" />
            </svg>
            <div>
              <h3>穿一根</h3>
              <p class="lede">一天一次，人要站在星落镇东南的针架上。线不进背包，也不涨采集熟练。</p>
              <p class="lede">架上现在 {{ game.profile?.loom?.needle?.count || 0 }}/{{ game.profile?.loom?.needle?.cap || 6 }} 处。{{ needleToday ? '今天已经穿过了。' : '今天还可以穿一根。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkLoom('needle')">走到针架</button>
            <button type="button" class="btn lantern" :disabled="needleToday || !onTownLane" @click="game.act('/api/needle')">穿针</button>
          </div>
          <p v-if="!needleRows.length" class="empty">针架上这会儿还是空的。</p>
          <div v-for="(row, index) in needleRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 穿过</small></span>
          </div>
        </template>
        <template v-else-if="loomTab === 'motif'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 16 H70 V50 H18 Z" fill="#f4ead4" stroke="#6b4423" stroke-width="1.5" />
              <path d="M26 28 H40 L33 40 Z M48 24 H62 V40 H48 Z" fill="none" stroke="#c4513a" stroke-width="1.6" />
            </svg>
            <div>
              <h3>换一纹</h3>
              <p class="lede">只在星落镇东南的纹案。三纹都是现成的，不能自己写。不进背包，也不是巾，不进衣橱。</p>
              <p class="lede">案上现在 {{ game.profile?.loom?.motif?.count || 0 }}/{{ game.profile?.loom?.motif?.cap || 6 }} 纹。{{ motifToday ? '今天已经换过了。' : '今天还可以换一纹。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="motif in loomMotifs" :key="motif.id" class="item" :class="{ on: motifPick === motif.id }">
            <span><i class="swatch" :style="{ background: motif.color || '#d9e3ea' }" />{{ motif.name }}<small> · {{ motif.text }}</small></span>
            <button type="button" class="btn light" @click="motifPick = motif.id">选这纹</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkLoom('motif')">走到纹案</button>
            <button type="button" class="btn lantern" :disabled="motifToday || !onTownLane" @click="setMotif">换上</button>
          </div>
          <p v-if="!motifRows.length" class="empty">纹案上这会儿还是空的。</p>
          <div v-for="(motif, index) in motifRows" :key="index" class="item">
            <span>{{ motif.name || '旅人' }}<small> · {{ motif.motifName || '纹' }}</small></span>
          </div>
        </template>
        <template v-else-if="loomTab === 'frame'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <rect x="22" y="12" width="44" height="36" rx="4" fill="none" stroke="#8a6244" stroke-width="4" />
              <path d="M30 24 H58 M30 32 H58 M30 40 H50" stroke="#9c2b1a" stroke-width="1.4" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇东南的绣架。不进背包，不拂灶，也不拂磨。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ frameReadyNow ? '架歇好了。' : '架还没歇，再等 ' + Math.ceil(frameLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkLoom('frame')">走到绣架</button>
            <button type="button" class="btn lantern" :disabled="!frameReadyNow || !onTownLane" @click="game.act('/api/frame')">拂架</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <rect x="30" y="28" width="28" height="20" rx="2" fill="#f4ead4" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="28" cy="20" r="6" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.3" />
              <circle cx="60" cy="20" r="6" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.3" />
              <path d="M28 26 V34 M60 26 V34" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇东南的问位。可以自己问这架，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进磨坊。{{ loomReadyNow ? '可以问。' : '架还没问完，再等 ' + Math.ceil(loomLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: loomMode === 'alone' }" @click="loomMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: loomMode === 'with' }" @click="loomMode = 'with'">请好友</button>
          </div>
          <template v-if="loomMode === 'alone'">
            <div v-for="line in loomAloneLines" :key="line.id" class="item" :class="{ on: loomPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="loomPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="loomName" placeholder="好友名字" />
            </div>
            <div v-for="line in loomWithLines" :key="line.id" class="item" :class="{ on: loomWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="loomWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkLoom('ask')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!loomReadyNow || !onTownLane || (loomMode === 'with' && !loomName.trim())" @click="askLoom">问绣</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'kiln'">
        <div class="seg thin">
          <button type="button" :class="{ on: kilnTab === 'blank' }" @click="kilnTab = 'blank'">揉坯</button>
          <button type="button" :class="{ on: kilnTab === 'glaze' }" @click="kilnTab = 'glaze'">换釉</button>
          <button type="button" :class="{ on: kilnTab === 'wheel' }" @click="kilnTab = 'wheel'">拂轮</button>
          <button type="button" :class="{ on: kilnTab === 'ask' }" @click="kilnTab = 'ask'">问窑</button>
        </div>
        <template v-if="kilnTab === 'blank'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <ellipse cx="44" cy="40" rx="22" ry="10" fill="#c4a882" stroke="#6b4423" stroke-width="2" />
              <ellipse cx="44" cy="36" rx="16" ry="7" fill="#e6d3b0" stroke="#8a6244" stroke-width="1.4" />
            </svg>
            <div>
              <h3>揉一下</h3>
              <p class="lede">一天一次，人要站在星落镇西南的坯架上。坯不进背包，也不涨采集熟练。也不是土，也不是柴。</p>
              <p class="lede">棚里现在 {{ game.profile?.kiln?.blank?.count || 0 }}/{{ game.profile?.kiln?.blank?.cap || 6 }} 处。{{ blankToday ? '今天已经揉过了。' : '今天还可以揉一下。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkKiln('blank')">走到坯架</button>
            <button type="button" class="btn lantern" :disabled="blankToday || !onTownLane" @click="game.act('/api/blank')">揉坯</button>
          </div>
          <p v-if="!blankRows.length" class="empty">坯架上这会儿还是空的。</p>
          <div v-for="(row, index) in blankRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 揉过</small></span>
          </div>
        </template>
        <template v-else-if="kilnTab === 'glaze'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M28 22 H60 L54 46 H34 Z" fill="#8fafa0" stroke="#6b4423" stroke-width="2" />
              <path d="M24 22 H64" stroke="#8a6244" stroke-width="3" stroke-linecap="round" />
            </svg>
            <div>
              <h3>换一层</h3>
              <p class="lede">只在星落镇西南的釉案。三釉都是现成的，不能自己写。不进背包，也不是巾，不进衣橱。</p>
              <p class="lede">案上现在 {{ game.profile?.kiln?.glaze?.count || 0 }}/{{ game.profile?.kiln?.glaze?.cap || 6 }} 层。{{ glazeToday ? '今天已经换过了。' : '今天还可以换一层。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="glaze in kilnGlazes" :key="glaze.id" class="item" :class="{ on: glazePick === glaze.id }">
            <span><i class="swatch" :style="{ background: glaze.color || '#8fafa0' }" />{{ glaze.name }}<small> · {{ glaze.text }}</small></span>
            <button type="button" class="btn light" @click="glazePick = glaze.id">选这釉</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkKiln('glaze')">走到釉案</button>
            <button type="button" class="btn lantern" :disabled="glazeToday || !onTownLane" @click="setGlaze">换上</button>
          </div>
          <p v-if="!glazeRows.length" class="empty">釉案上这会儿还是空的。</p>
          <div v-for="(glaze, index) in glazeRows" :key="index" class="item">
            <span>{{ glaze.name || '旅人' }}<small> · {{ glaze.glazeName || '釉' }}</small></span>
          </div>
        </template>
        <template v-else-if="kilnTab === 'wheel'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <ellipse cx="44" cy="40" rx="26" ry="8" fill="#8a7a68" stroke="#3a2412" stroke-width="2" />
              <ellipse cx="44" cy="36" rx="16" ry="5" fill="#cbb892" stroke="#6b4423" stroke-width="1.5" />
              <path d="M44 31 V18" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇西南的轮台。不进背包，不拂灶，也不拂架。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ wheelReadyNow ? '轮歇好了。' : '轮还没歇，再等 ' + Math.ceil(wheelLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkKiln('wheel')">走到轮台</button>
            <button type="button" class="btn lantern" :disabled="!wheelReadyNow || !onTownLane" @click="game.act('/api/wheel')">拂轮</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M24 48 H64" stroke="#6b4423" stroke-width="2" />
              <path d="M30 48 V36 C30 24 58 24 58 36 V48" fill="#8a6244" stroke="#3a2412" stroke-width="1.6" />
              <circle cx="28" cy="20" r="6" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.3" />
              <circle cx="60" cy="20" r="6" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.3" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇西南的问位。可以自己问这窑，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进南灶。{{ kilnReadyNow ? '可以问。' : '窑还没问完，再等 ' + Math.ceil(kilnLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: kilnMode === 'alone' }" @click="kilnMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: kilnMode === 'with' }" @click="kilnMode = 'with'">请好友</button>
          </div>
          <template v-if="kilnMode === 'alone'">
            <div v-for="line in kilnAloneLines" :key="line.id" class="item" :class="{ on: kilnPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="kilnPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="kilnName" placeholder="好友名字" />
            </div>
            <div v-for="line in kilnWithLines" :key="line.id" class="item" :class="{ on: kilnWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="kilnWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkKiln('ask')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!kilnReadyNow || !onTownLane || (kilnMode === 'with' && !kilnName.trim())" @click="askKiln">问窑</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'ridge'">
        <div class="seg thin">
          <button type="button" :class="{ on: ridgeTab === 'brew' }" @click="ridgeTab = 'brew'">炼药</button>
          <button type="button" :class="{ on: ridgeTab === 'pair' }" @click="ridgeTab = 'pair'">合宠</button>
          <button type="button" :class="{ on: ridgeTab === 'anvil' }" @click="ridgeTab = 'anvil'">打造</button>
          <button type="button" :class="{ on: ridgeTab === 'ask' }" @click="ridgeTab = 'ask'">炼金</button>
        </div>
        <template v-if="ridgeTab === 'brew'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M28 24 H60 L54 48 H34 Z" fill="#c4d2a4" stroke="#4d5a32" stroke-width="2" />
              <path d="M40 24 V14 H48 V24" stroke="#6b4423" stroke-width="2" />
              <circle cx="36" cy="16" r="2" fill="#e7f0d4" />
              <circle cx="52" cy="12" r="2" fill="#e7f0d4" />
            </svg>
            <div>
              <h3>碾一下</h3>
              <p class="lede">一天一次，人要站在星落镇北坪的药臼上。药不进背包，也不算合剂，不涨料理熟练。</p>
              <p class="lede">坪上现在 {{ game.profile?.ridge?.brew?.count || 0 }}/{{ game.profile?.ridge?.brew?.cap || 6 }} 处。{{ brewToday ? '今天已经炼过了。' : '今天还可以碾一下。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkRidge('brew')">走到药臼</button>
            <button type="button" class="btn lantern" :disabled="brewToday || !onTownLane" @click="game.act('/api/brew')">炼药</button>
          </div>
          <p v-if="!brewRows.length" class="empty">药臼这会儿还是空的。</p>
          <div v-for="(row, index) in brewRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 炼过</small></span>
          </div>
        </template>
        <template v-else-if="ridgeTab === 'pair'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <ellipse cx="36" cy="40" rx="14" ry="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="2" />
              <ellipse cx="54" cy="40" rx="14" ry="8" fill="#d2a15a" stroke="#6b4423" stroke-width="2" />
              <circle cx="32" cy="28" r="6" fill="#f4ead4" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="56" cy="28" r="6" fill="#f4ead4" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>合一下</h3>
              <p class="lede">只在星落镇北坪的宠窝。三样都是现成的，不能自己写。带着的宠物会记在窝上。根骨不动，合灵也不读这里。</p>
              <p class="lede">坪上现在 {{ game.profile?.ridge?.pair?.count || 0 }}/{{ game.profile?.ridge?.pair?.cap || 6 }} 处。{{ pairToday ? '今天已经合过了。' : '今天还可以合一下。' }}{{ game.profile?.ridge?.pair?.pet ? ' 上次记下的是' + game.profile.ridge.pair.pet + '。' : '' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="pair in ridgePairs" :key="pair.id" class="item" :class="{ on: pairPick === pair.id }">
            <span><i class="swatch" :style="{ background: pair.color || '#e7c9a8' }" />{{ pair.name }}<small> · {{ pair.text }}</small></span>
            <button type="button" class="btn light" @click="pairPick = pair.id">选这样</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkRidge('pair')">走到宠窝</button>
            <button type="button" class="btn lantern" :disabled="pairToday || !onTownLane" @click="setPair">合上</button>
          </div>
          <p v-if="!nestRows.length" class="empty">宠窝这会儿还是空的。</p>
          <div v-for="(nest, index) in nestRows" :key="index" class="item">
            <span>{{ nest.name || '旅人' }}<small> · {{ nest.pairName || '窝' }}{{ nest.pet ? ' · ' + nest.pet : '' }}</small></span>
          </div>
        </template>
        <template v-else-if="ridgeTab === 'anvil'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 40 H70" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <path d="M26 40 V24 H62 V40" fill="#8a7a68" stroke="#3a2412" stroke-width="2" />
              <path d="M34 24 V16 H54 V24" fill="#c4a882" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>敲一下</h3>
              <p class="lede">只在星落镇北坪的砧台。不进背包，不涨制造熟练，也不算打造任务，更不淬炼。敲完歇 20 秒，人还能走。</p>
              <p class="lede">{{ anvilReadyNow ? '砧歇好了。' : '砧还没歇，再等 ' + Math.ceil(anvilLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkRidge('anvil')">走到砧台</button>
            <button type="button" class="btn lantern" :disabled="!anvilReadyNow || !onTownLane" @click="game.act('/api/anvil')">打造</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M34 18 H54 L50 46 H38 Z" fill="#c4a882" stroke="#6b4423" stroke-width="2" />
              <path d="M40 18 C40 8 48 8 48 18" fill="none" stroke="#e2b15a" stroke-width="2" />
              <circle cx="30" cy="22" r="5" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.3" />
              <circle cx="58" cy="22" r="5" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.3" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇北坪的问位。可以自己问这屑，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进窑棚。{{ giltReadyNow ? '可以问。' : '金还没问完，再等 ' + Math.ceil(giltLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: giltMode === 'alone' }" @click="giltMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: giltMode === 'with' }" @click="giltMode = 'with'">请好友</button>
          </div>
          <template v-if="giltMode === 'alone'">
            <div v-for="line in giltAloneLines" :key="line.id" class="item" :class="{ on: giltPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="giltPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="giltName" placeholder="好友名字" />
            </div>
            <div v-for="line in giltWithLines" :key="line.id" class="item" :class="{ on: giltWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="giltWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkRidge('ask')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!giltReadyNow || !onTownLane || (giltMode === 'with' && !giltName.trim())" @click="askGilt">炼金</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'school'">
        <div class="seg thin">
          <button type="button" :class="{ on: schoolTab === 'seat' }" @click="schoolTab = 'seat'">拜师</button>
          <button type="button" :class="{ on: schoolTab === 'drill' }" @click="schoolTab = 'drill'">师门技能</button>
          <button type="button" :class="{ on: schoolTab === 'errand' }" @click="schoolTab = 'errand'">师门任务</button>
        </div>
        <template v-if="schoolTab === 'seat'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 46 H72" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <path d="M24 44 H64 V30 H24 Z" fill="#efe2c4" stroke="#6b4423" stroke-width="2" />
              <path d="M36 30 V18 H52 V30" fill="none" stroke="#c4513a" stroke-width="1.6" />
              <circle cx="44" cy="14" r="3" fill="#e2b15a" />
            </svg>
            <div>
              <h3>拜一次</h3>
              <p class="lede">只在星落镇东北屋北边的师席。拜一次就够，不按天重来。不进称谓，也不进引路。</p>
              <p class="lede">席上现在 {{ game.profile?.school?.seat?.count || 0 }}/{{ game.profile?.school?.seat?.cap || 6 }} 处。{{ seatDone ? '师席已拜。这不是称谓。' : '还没拜过。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkSchool('seat')">走到师席</button>
            <button type="button" class="btn lantern" :disabled="seatDone || !onTownLane" @click="game.act('/api/seat')">拜师</button>
          </div>
          <p v-if="!seatRows.length" class="empty">席上这会儿还没有人拜过。</p>
          <div v-for="(row, index) in seatRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 拜过</small></span>
          </div>
        </template>
        <template v-else-if="schoolTab === 'drill'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M44 10 L50 28 H68 L54 38 L60 56 L44 46 L28 56 L34 38 L20 28 H38 Z" fill="#d7e4f2" stroke="#3a4a58" stroke-width="2" />
            </svg>
            <div>
              <h3>记一门</h3>
              <p class="lede">拜过之后，一天在席上记一门。三门都是现成的，不能自己写。只记在册上，不进心法，不改技能栏、系数和伤害。</p>
              <p class="lede">席上现在 {{ game.profile?.school?.drill?.count || 0 }}/{{ game.profile?.school?.drill?.cap || 6 }} 处。{{ !seatDone ? '先拜师。' : drillToday ? '今天已经记过了。' : '今天还可以记一门。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="drill in schoolDrills" :key="drill.id" class="item" :class="{ on: drillPick === drill.id }">
            <span><i class="swatch" :style="{ background: drill.color || '#c9d4c2' }" />{{ drill.name }}<small> · {{ drill.text }}</small></span>
            <button type="button" class="btn light" @click="drillPick = drill.id">选这门</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkSchool('drill')">走到记技的席</button>
            <button type="button" class="btn lantern" :disabled="!seatDone || drillToday || !onTownLane" @click="practiceDrill">记下</button>
          </div>
          <p v-if="!drillRows.length" class="empty">记技的席这会儿还是空的。</p>
          <div v-for="(row, index) in drillRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · {{ row.drillName || '技' }}</small></span>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M30 12 H58 V50 H30 Z" fill="#f4ead4" stroke="#6b4423" stroke-width="2" />
              <path d="M36 22 H52 M36 30 H52 M36 38 H48" stroke="#8a6244" stroke-width="1.6" stroke-linecap="round" />
            </svg>
            <div>
              <h3>领一件</h3>
              <p class="lede">拜过之后，一天领一件镇上已经有的小事。扫阶、喂雀和贴笺仍在原来的地方做，规则不改。做完回到这里交差。不加金币，也不算一日三件事。</p>
              <p class="lede">{{ !seatDone ? '先拜师。' : errandHanded ? '今天已经交过了。' : errandToday ? '领的是这一件，做完再交。' : '今天还可以领一件。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="errand in schoolErrands" :key="errand.id" class="item" :class="{ on: (errandToday ? errandId : errandPick) === errand.id }">
            <span>{{ errand.name }}<small> · {{ errand.text }}{{ loopReady(errand.id) ? ' 今天已经做过。' : '' }}</small></span>
            <button type="button" class="btn light" :disabled="errandToday" @click="errandPick = errand.id">选这件</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkSchool('errand')">走到交差的席</button>
            <button v-if="!errandToday" type="button" class="btn lantern" :disabled="!seatDone || !onTownLane" @click="takeErrand">领下</button>
            <button v-else type="button" class="btn lantern" :disabled="errandHanded || !onTownLane" @click="handErrand">交差</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'kite'">
        <div class="seg thin">
          <button type="button" :class="{ on: kiteTab === 'lift' }" @click="kiteTab = 'lift'">起鸢</button>
          <button type="button" :class="{ on: kiteTab === 'face' }" @click="kiteTab = 'face'">换鸢</button>
          <button type="button" :class="{ on: kiteTab === 'reel' }" @click="kiteTab = 'reel'">收线</button>
          <button type="button" :class="{ on: kiteTab === 'ask' }" @click="kiteTab = 'ask'">问鸢</button>
        </div>
        <template v-if="kiteTab === 'lift'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M44 10 L62 32 L44 54 L26 32 Z" fill="#e7d7c4" stroke="#6b4423" stroke-width="2" />
              <path d="M44 10 V54 M26 32 H62" stroke="#c4513a" stroke-width="1.2" />
              <path d="M44 54 V60" stroke="#c4513a" stroke-width="1.4" />
            </svg>
            <div>
              <h3>起一只</h3>
              <p class="lede">一天一次，人要站在星落镇北屋北边的鸢架上。鸢不进背包，也不涨采集熟练。也不是河灯，不在月光湖。</p>
              <p class="lede">场上现在 {{ game.profile?.kite?.lift?.count || 0 }}/{{ game.profile?.kite?.lift?.cap || 6 }} 处。{{ liftToday ? '今天已经起过了。' : '今天还可以起一只。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkKite('lift')">走到鸢架</button>
            <button type="button" class="btn lantern" :disabled="liftToday || !onTownLane" @click="game.act('/api/lift')">起鸢</button>
          </div>
          <p v-if="!liftRows.length" class="empty">鸢架上这会儿还是空的。</p>
          <div v-for="(row, index) in liftRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 起过</small></span>
          </div>
        </template>
        <template v-else-if="kiteTab === 'face'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M28 16 L44 32 L28 48 L12 32 Z" fill="#e7d7c4" stroke="#6b4423" stroke-width="1.6" />
              <path d="M52 16 L68 32 L52 48 L36 32 Z" fill="#d4b4c8" stroke="#6b4423" stroke-width="1.6" />
              <path d="M76 20 L84 32 L76 44 L68 32 Z" fill="#e8eef2" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>换一面</h3>
              <p class="lede">只在星落镇北屋北边的鸢案。三面都是现成的，不能自己写。不进背包，也不是河灯，不进衣橱。</p>
              <p class="lede">案上现在 {{ game.profile?.kite?.face?.count || 0 }}/{{ game.profile?.kite?.face?.cap || 6 }} 面。{{ faceToday ? '今天已经换过了。' : '今天还可以换一面。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="face in kiteFaceRows" :key="face.id" class="item" :class="{ on: facePick === face.id }">
            <span><i class="swatch" :style="{ background: face.color || '#e7d7c4' }" />{{ face.name }}<small> · {{ face.text }}</small></span>
            <button type="button" class="btn light" @click="facePick = face.id">选这面</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkKite('face')">走到鸢案</button>
            <button type="button" class="btn lantern" :disabled="faceToday || !onTownLane" @click="setKiteFace">换上</button>
          </div>
          <p v-if="!shownFaces.length" class="empty">鸢案上这会儿还是空的。</p>
          <div v-for="(face, index) in shownFaces" :key="index" class="item">
            <span>{{ face.name || '旅人' }}<small> · {{ face.faceName || '鸢' }}</small></span>
          </div>
        </template>
        <template v-else-if="kiteTab === 'reel'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <circle cx="36" cy="36" r="12" fill="none" stroke="#8a6244" stroke-width="3" />
              <circle cx="36" cy="36" r="3" fill="#6b4423" />
              <path d="M48 36 C58 28 64 18 72 12" stroke="#c4513a" stroke-width="1.4" fill="none" />
              <path d="M72 12 L80 18 L72 24 L64 18 Z" fill="#e7d7c4" stroke="#6b4423" stroke-width="1.3" />
            </svg>
            <div>
              <h3>收一下</h3>
              <p class="lede">只在星落镇北屋北边的线轴。不抛竿，不放河灯。收完歇 20 秒，人还能走。</p>
              <p class="lede">{{ reelReadyNow ? '线歇好了。' : '线还没收完，再等 ' + Math.ceil(reelLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkKite('reel')">走到线轴</button>
            <button type="button" class="btn lantern" :disabled="!reelReadyNow || !onTownLane" @click="game.act('/api/reel')">收线</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <path d="M44 14 L54 28 L44 42 L34 28 Z" fill="#e8eef2" stroke="#6b4423" stroke-width="1.4" />
              <path d="M36 40 H28 M52 40 H60" stroke="#c4513a" stroke-width="1.2" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇北屋北边的问位。可以自己问这鸢，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进师席。{{ kiteReadyNow ? '可以问。' : '鸢还没问完，再等 ' + Math.ceil(kiteLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: kiteMode === 'alone' }" @click="kiteMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: kiteMode === 'with' }" @click="kiteMode = 'with'">请好友</button>
          </div>
          <template v-if="kiteMode === 'alone'">
            <div v-for="line in kiteAloneLines" :key="line.id" class="item" :class="{ on: kitePick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="kitePick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="kiteName" placeholder="好友名字" />
            </div>
            <div v-for="line in kiteWithLines" :key="line.id" class="item" :class="{ on: kiteWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="kiteWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkKite('ask')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!kiteReadyNow || !onTownLane || (kiteMode === 'with' && !kiteName.trim())" @click="askKite">问鸢</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'star'">
        <div class="seg thin">
          <button type="button" :class="{ on: starTab === 'gaze' }" @click="starTab = 'gaze'">望星</button>
          <button type="button" :class="{ on: starTab === 'chart' }" @click="starTab = 'chart'">换图</button>
          <button type="button" :class="{ on: starTab === 'wipe' }" @click="starTab = 'wipe'">拂台</button>
          <button type="button" :class="{ on: starTab === 'ask' }" @click="starTab = 'ask'">问星</button>
        </div>
        <template v-if="starTab === 'gaze'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 48 H70" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
              <path d="M28 48 V28 H60 V48" fill="#efe2c4" stroke="#6b4423" stroke-width="1.6" />
              <circle cx="36" cy="18" r="1.6" fill="#e2b15a" />
              <circle cx="50" cy="14" r="1.4" fill="#d7e4f2" />
              <circle cx="58" cy="22" r="1.2" fill="#e2b15a" />
            </svg>
            <div>
              <h3>望一会儿</h3>
              <p class="lede">一天一次，人要站在星落镇东北屋东侧的望台上。星不进背包，也不涨采集熟练。记星仍是师门技能。</p>
              <p class="lede">台上现在 {{ game.profile?.star?.gaze?.count || 0 }}/{{ game.profile?.star?.gaze?.cap || 6 }} 处。{{ gazeToday ? '今天已经望过了。' : '今天还可以望一会儿。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkStar('gaze')">走到望台</button>
            <button type="button" class="btn lantern" :disabled="gazeToday || !onTownLane" @click="game.act('/api/gaze')">望星</button>
          </div>
          <p v-if="!gazeRows.length" class="empty">望台上这会儿还是空的。</p>
          <div v-for="(row, index) in gazeRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 望过</small></span>
          </div>
        </template>
        <template v-else-if="starTab === 'chart'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 18 H40 V46 H16 Z" fill="#d7e4f2" stroke="#6b4423" stroke-width="1.4" />
              <path d="M44 16 H68 V44 H44 Z" fill="#efe2c4" stroke="#6b4423" stroke-width="1.4" />
              <path d="M28 22 H56 V50 H28 Z" fill="#e7d7c4" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>换一张</h3>
              <p class="lede">只在星落镇东北屋东侧的图架。三张都是现成的，不能自己写。不进背包，也不进衣橱。</p>
              <p class="lede">架上现在 {{ game.profile?.star?.chart?.count || 0 }}/{{ game.profile?.star?.chart?.cap || 6 }} 张。{{ chartToday ? '今天已经换过了。' : '今天还可以换一张。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="chart in starChartRows" :key="chart.id" class="item" :class="{ on: chartPick === chart.id }">
            <span><i class="swatch" :style="{ background: chart.color || '#d7e4f2' }" />{{ chart.name }}<small> · {{ chart.text }}</small></span>
            <button type="button" class="btn light" @click="chartPick = chart.id">选这张</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkStar('chart')">走到图架</button>
            <button type="button" class="btn lantern" :disabled="chartToday || !onTownLane" @click="setStarChart">换上</button>
          </div>
          <p v-if="!shownCharts.length" class="empty">图架上这会儿还是空的。</p>
          <div v-for="(chart, index) in shownCharts" :key="index" class="item">
            <span>{{ chart.name || '旅人' }}<small> · {{ chart.chartName || '图' }}</small></span>
          </div>
        </template>
        <template v-else-if="starTab === 'wipe'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M20 44 H68" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <path d="M28 44 V30 H60 V44" fill="#efe2c4" stroke="#6b4423" stroke-width="1.6" />
              <path d="M34 24 H54" stroke="#c4513a" stroke-width="1.4" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇东北屋东侧的石台。不扫阶，不拂案。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ wipeReadyNow ? '台歇好了。' : '台还没拂完，再等 ' + Math.ceil(wipeLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkStar('wipe')">走到石台</button>
            <button type="button" class="btn lantern" :disabled="!wipeReadyNow || !onTownLane" @click="game.act('/api/wipe')">拂台</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="44" cy="18" r="2" fill="#e2b15a" />
              <path d="M36 40 H28 M52 40 H60" stroke="#c4513a" stroke-width="1.2" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇东北屋东侧的问位。可以自己问这星，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进师席。{{ starReadyNow ? '可以问。' : '星还没问完，再等 ' + Math.ceil(starLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: starMode === 'alone' }" @click="starMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: starMode === 'with' }" @click="starMode = 'with'">请好友</button>
          </div>
          <template v-if="starMode === 'alone'">
            <div v-for="line in starAloneLines" :key="line.id" class="item" :class="{ on: starPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="starPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="starName" placeholder="好友名字" />
            </div>
            <div v-for="line in starWithLines" :key="line.id" class="item" :class="{ on: starWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="starWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkStar('ask')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!starReadyNow || !onTownLane || (starMode === 'with' && !starName.trim())" @click="askStar">问星</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'wine'">
        <div class="seg thin">
          <button type="button" :class="{ on: wineTab === 'warm' }" @click="wineTab = 'warm'">温酒</button>
          <button type="button" :class="{ on: wineTab === 'mug' }" @click="wineTab = 'mug'">换杯</button>
          <button type="button" :class="{ on: wineTab === 'slab' }" @click="wineTab = 'slab'">拂桌</button>
          <button type="button" :class="{ on: wineTab === 'ask' }" @click="wineTab = 'ask'">问酒</button>
        </div>
        <template v-if="wineTab === 'warm'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M22 50 H66" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
              <path d="M30 50 V28 H58 V50" fill="#c4a484" stroke="#6b4423" stroke-width="1.6" />
              <path d="M36 28 C36 18 52 18 52 28" fill="none" stroke="#c4513a" stroke-width="1.4" />
              <circle cx="44" cy="16" r="2" fill="#e2b15a" />
            </svg>
            <div>
              <h3>温一杯</h3>
              <p class="lede">一天一次，人要站在星落镇北屋西侧的酒炉上。酒不进背包，也不涨采集熟练。温粥仍在南灶。</p>
              <p class="lede">炉上现在 {{ game.profile?.wine?.warm?.count || 0 }}/{{ game.profile?.wine?.warm?.cap || 6 }} 处。{{ warmToday ? '今天已经温过了。' : '今天还可以温一杯。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkWine('warm')">走到酒炉</button>
            <button type="button" class="btn lantern" :disabled="warmToday || !onTownLane" @click="game.act('/api/warm')">温酒</button>
          </div>
          <p v-if="!warmRows.length" class="empty">酒炉上这会儿还是空的。</p>
          <div v-for="(row, index) in warmRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 温过</small></span>
          </div>
        </template>
        <template v-else-if="wineTab === 'mug'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 22 H34 V46 H18 Z" fill="#c4a484" stroke="#6b4423" stroke-width="1.4" />
              <path d="M38 20 H54 V44 H38 Z" fill="#d7e2c4" stroke="#6b4423" stroke-width="1.4" />
              <path d="M58 24 H74 V48 H58 Z" fill="#e8eef2" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>换一只</h3>
              <p class="lede">只在星落镇北屋西侧的杯架。三只都是现成的，不能自己写。不进背包，也不进衣橱。茶席仍是原来那一张。</p>
              <p class="lede">架上现在 {{ game.profile?.wine?.mug?.count || 0 }}/{{ game.profile?.wine?.mug?.cap || 6 }} 只。{{ mugToday ? '今天已经换过了。' : '今天还可以换一只。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="mug in wineMugRows" :key="mug.id" class="item" :class="{ on: mugPick === mug.id }">
            <span><i class="swatch" :style="{ background: mug.color || '#c4a484' }" />{{ mug.name }}<small> · {{ mug.text }}</small></span>
            <button type="button" class="btn light" @click="mugPick = mug.id">选这只</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkWine('mug')">走到杯架</button>
            <button type="button" class="btn lantern" :disabled="mugToday || !onTownLane" @click="setWineMug">换上</button>
          </div>
          <p v-if="!shownMugs.length" class="empty">杯架上这会儿还是空的。</p>
          <div v-for="(mug, index) in shownMugs" :key="index" class="item">
            <span>{{ mug.name || '旅人' }}<small> · {{ mug.mugName || '杯' }}</small></span>
          </div>
        </template>
        <template v-else-if="wineTab === 'slab'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 42 H72" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <path d="M24 42 V28 H64 V42" fill="#efe2c4" stroke="#6b4423" stroke-width="1.6" />
              <path d="M34 22 H54" stroke="#c4513a" stroke-width="1.4" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇北屋西侧的酒桌。不扫阶，不拂案，也不拂台。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ slabReadyNow ? '桌歇好了。' : '桌还没拂完，再等 ' + Math.ceil(slabLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkWine('slab')">走到酒桌</button>
            <button type="button" class="btn lantern" :disabled="!slabReadyNow || !onTownLane" @click="game.act('/api/slab')">拂桌</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <path d="M40 22 H48 V34 H40 Z" fill="#c4a484" stroke="#6b4423" stroke-width="1.2" />
              <path d="M36 40 H28 M52 40 H60" stroke="#c4513a" stroke-width="1.2" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇北屋西侧的问位。可以自己问这酒，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进师席。{{ wineReadyNow ? '可以问。' : '酒还没问完，再等 ' + Math.ceil(wineLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: wineMode === 'alone' }" @click="wineMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: wineMode === 'with' }" @click="wineMode = 'with'">请好友</button>
          </div>
          <template v-if="wineMode === 'alone'">
            <div v-for="line in wineAloneLines" :key="line.id" class="item" :class="{ on: winePick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="winePick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="wineName" placeholder="好友名字" />
            </div>
            <div v-for="line in wineWithLines" :key="line.id" class="item" :class="{ on: wineWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="wineWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkWine('ask')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!wineReadyNow || !onTownLane || (wineMode === 'with' && !wineName.trim())" @click="askWine">问酒</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'fan'">
        <div class="seg thin">
          <button type="button" :class="{ on: fanTab === 'spread' }" @click="fanTab = 'spread'">开扇</button>
          <button type="button" :class="{ on: fanTab === 'vane' }" @click="fanTab = 'vane'">换面</button>
          <button type="button" :class="{ on: fanTab === 'swish' }" @click="fanTab = 'swish'">拂扇</button>
          <button type="button" :class="{ on: fanTab === 'ask' }" @click="fanTab = 'ask'">问扇</button>
        </div>
        <template v-if="fanTab === 'spread'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M44 52 V28" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
              <path d="M44 28 C28 18 22 30 28 40 C34 28 40 24 44 28 C48 24 54 28 60 40 C66 30 60 18 44 28" fill="#d7e2c4" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="44" cy="28" r="2" fill="#c4513a" />
            </svg>
            <div>
              <h3>开一面</h3>
              <p class="lede">一天一次，人要站在星落镇东北屋西侧的扇架上。扇不进背包，也不涨采集熟练。起鸢仍在北屋北边。</p>
              <p class="lede">架上现在 {{ game.profile?.fan?.spread?.count || 0 }}/{{ game.profile?.fan?.spread?.cap || 6 }} 处。{{ spreadToday ? '今天已经开过了。' : '今天还可以开一面。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkFan('spread')">走到扇架</button>
            <button type="button" class="btn lantern" :disabled="spreadToday || !onTownLane" @click="game.act('/api/spread')">开扇</button>
          </div>
          <p v-if="!spreadRows.length" class="empty">扇架上这会儿还是空的。</p>
          <div v-for="(row, index) in spreadRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 开过</small></span>
          </div>
        </template>
        <template v-else-if="fanTab === 'vane'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M18 46 C18 22 34 18 34 46" fill="#d7e2c4" stroke="#6b4423" stroke-width="1.4" />
              <path d="M38 46 C38 20 54 16 54 46" fill="#e2c48a" stroke="#6b4423" stroke-width="1.4" />
              <path d="M58 48 L66 22 L74 48 Z" fill="#efe2c4" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>换一面</h3>
              <p class="lede">只在星落镇东北屋西侧的面案。三面都是现成的，不能自己写。不进背包，也不进衣橱。换鸢仍在鸢场。</p>
              <p class="lede">案上现在 {{ game.profile?.fan?.vane?.count || 0 }}/{{ game.profile?.fan?.vane?.cap || 6 }} 面。{{ vaneToday ? '今天已经换过了。' : '今天还可以换一面。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="vane in fanVaneRows" :key="vane.id" class="item" :class="{ on: vanePick === vane.id }">
            <span><i class="swatch" :style="{ background: vane.color || '#d7e2c4' }" />{{ vane.name }}<small> · {{ vane.text }}</small></span>
            <button type="button" class="btn light" @click="vanePick = vane.id">选这面</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkFan('vane')">走到面案</button>
            <button type="button" class="btn lantern" :disabled="vaneToday || !onTownLane" @click="setFanVane">换上</button>
          </div>
          <p v-if="!shownVanes.length" class="empty">面案上这会儿还是空的。</p>
          <div v-for="(vane, index) in shownVanes" :key="index" class="item">
            <span>{{ vane.name || '旅人' }}<small> · {{ vane.vaneName || '扇' }}</small></span>
          </div>
        </template>
        <template v-else-if="fanTab === 'swish'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 42 H72" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <path d="M44 42 V24" stroke="#6b4423" stroke-width="2" />
              <path d="M44 24 C32 16 28 28 34 34 C40 26 44 22 44 24 C44 22 48 26 54 34 C60 28 56 16 44 24" fill="#efe2c4" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇东北屋西侧的扇台。不扫阶，不拂案，也不拂台，也不拂桌。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ swishReadyNow ? '扇歇好了。' : '扇还没拂完，再等 ' + Math.ceil(swishLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkFan('swish')">走到扇台</button>
            <button type="button" class="btn lantern" :disabled="!swishReadyNow || !onTownLane" @click="game.act('/api/swish')">拂扇</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <path d="M44 18 V34" stroke="#6b4423" stroke-width="1.6" />
              <path d="M44 18 C36 12 32 20 36 26 C40 20 44 16 44 18 C44 16 48 20 52 26 C56 20 52 12 44 18" fill="#d7e2c4" stroke="#6b4423" stroke-width="1.2" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇东北屋西侧的问位。可以自己问这扇，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进师席。{{ fanReadyNow ? '可以问。' : '扇还没问完，再等 ' + Math.ceil(fanLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: fanMode === 'alone' }" @click="fanMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: fanMode === 'with' }" @click="fanMode = 'with'">请好友</button>
          </div>
          <template v-if="fanMode === 'alone'">
            <div v-for="line in fanAloneLines" :key="line.id" class="item" :class="{ on: fanPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="fanPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="fanName" placeholder="好友名字" />
            </div>
            <div v-for="line in fanWithLines" :key="line.id" class="item" :class="{ on: fanWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="fanWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkFan('ask')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!fanReadyNow || !onTownLane || (fanMode === 'with' && !fanName.trim())" @click="askFan">问扇</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'flora'">
        <div class="seg thin">
          <button type="button" :class="{ on: floraTab === 'arrange' }" @click="floraTab = 'arrange'">插花</button>
          <button type="button" :class="{ on: floraTab === 'bloom' }" @click="floraTab = 'bloom'">换花</button>
          <button type="button" :class="{ on: floraTab === 'vase' }" @click="floraTab = 'vase'">拂瓶</button>
          <button type="button" :class="{ on: floraTab === 'ask' }" @click="floraTab = 'ask'">问花</button>
        </div>
        <template v-if="floraTab === 'arrange'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M44 54 V30" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
              <path d="M36 54 H52 V46 H36 Z" fill="#c4a484" stroke="#6b4423" stroke-width="1.2" />
              <circle cx="44" cy="24" r="7" fill="#e7a0c4" stroke="#6b4423" stroke-width="1.2" />
              <circle cx="36" cy="28" r="5" fill="#d7e2c4" stroke="#6b4423" stroke-width="1.1" />
              <circle cx="52" cy="28" r="5" fill="#e2c48a" stroke="#6b4423" stroke-width="1.1" />
            </svg>
            <div>
              <h3>插一瓶</h3>
              <p class="lede">一天一次，人要站在星落镇北屋东侧的花架上。花不进背包，也不涨采集熟练。插枝仍在西圃。</p>
              <p class="lede">架上现在 {{ game.profile?.flora?.arrange?.count || 0 }}/{{ game.profile?.flora?.arrange?.cap || 6 }} 处。{{ arrangeToday ? '今天已经插过了。' : arrangeFull ? '架上已经满了，等下一天。' : '今天还可以插一瓶。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkFlora('arrange')">走到花架</button>
            <button type="button" class="btn lantern" :disabled="arrangeToday || arrangeFull || !onTownLane" @click="game.act('/api/arrange')">插花</button>
          </div>
          <p v-if="!arrangeRows.length" class="empty">花架上这会儿还是空的。</p>
          <div v-for="(row, index) in arrangeRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 插过</small></span>
          </div>
        </template>
        <template v-else-if="floraTab === 'bloom'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <circle cx="24" cy="34" r="8" fill="#d7e2c4" stroke="#6b4423" stroke-width="1.3" />
              <circle cx="44" cy="30" r="8" fill="#e2c48a" stroke="#6b4423" stroke-width="1.3" />
              <circle cx="64" cy="34" r="8" fill="#e7a0c4" stroke="#6b4423" stroke-width="1.3" />
              <path d="M24 42 V52 M44 38 V52 M64 42 V52" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>换一枝</h3>
              <p class="lede">只在星落镇北屋东侧的花案。三枝都是现成的，不能自己写。不进背包，也不进衣橱。插枝仍在西圃。</p>
              <p class="lede">案上现在 {{ game.profile?.flora?.bloom?.count || 0 }}/{{ game.profile?.flora?.bloom?.cap || 6 }} 枝。{{ bloomToday ? '今天已经换过了。' : bloomFull ? '案上已经满了，等下一天。' : '今天还可以换一枝。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="bloom in floraBloomRows" :key="bloom.id" class="item" :class="{ on: bloomPick === bloom.id }">
            <span><i class="swatch" :style="{ background: bloom.color || '#d7e2c4' }" />{{ bloom.name }}<small> · {{ bloom.text }}</small></span>
            <button type="button" class="btn light" @click="bloomPick = bloom.id">选这枝</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkFlora('bloom')">走到花案</button>
            <button type="button" class="btn lantern" :disabled="bloomToday || bloomFull || !onTownLane" @click="setFloraBloom">换上</button>
          </div>
          <p v-if="!shownBlooms.length" class="empty">花案上这会儿还是空的。</p>
          <div v-for="(bloom, index) in shownBlooms" :key="index" class="item">
            <span>{{ bloom.name || '旅人' }}<small> · {{ bloom.bloomName || '花' }}</small></span>
          </div>
        </template>
        <template v-else-if="floraTab === 'vase'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 44 H72" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <path d="M36 44 V30 H52 V44" fill="#c4a484" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="44" cy="22" r="6" fill="#e7a0c4" stroke="#6b4423" stroke-width="1.2" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇北屋东侧的瓶台。不扫阶，不拂案，也不拂扇。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ vaseReadyNow ? '瓶歇好了。' : '瓶还没拂完，再等 ' + Math.ceil(vaseLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkFlora('vase')">走到瓶台</button>
            <button type="button" class="btn lantern" :disabled="!vaseReadyNow || !onTownLane" @click="game.act('/api/vase')">拂瓶</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="44" cy="20" r="6" fill="#e7a0c4" stroke="#6b4423" stroke-width="1.2" />
              <path d="M44 26 V36" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇北屋东侧的问位。可以自己问这花，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进师席。{{ floraReadyNow ? '可以问。' : '花还没问完，再等 ' + Math.ceil(floraLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: floraMode === 'alone' }" @click="floraMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: floraMode === 'with' }" @click="floraMode = 'with'">请好友</button>
          </div>
          <template v-if="floraMode === 'alone'">
            <div v-for="line in floraAloneLines" :key="line.id" class="item" :class="{ on: floraPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="floraPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="floraName" placeholder="好友名字" />
            </div>
            <div v-for="line in floraWithLines" :key="line.id" class="item" :class="{ on: floraWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="floraWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkFlora('ask')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!floraReadyNow || !onTownLane || (floraMode === 'with' && !floraName.trim())" @click="askFlora">问花</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'parasol'">
        <div class="seg thin">
          <button type="button" :class="{ on: parasolTab === 'hoist' }" @click="parasolTab = 'hoist'">撑伞</button>
          <button type="button" :class="{ on: parasolTab === 'canopy' }" @click="parasolTab = 'canopy'">换伞</button>
          <button type="button" :class="{ on: parasolTab === 'whisk' }" @click="parasolTab = 'whisk'">拂伞</button>
          <button type="button" :class="{ on: parasolTab === 'ask' }" @click="parasolTab = 'ask'">问伞</button>
        </div>
        <template v-if="parasolTab === 'hoist'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M44 54 V30" stroke="#6b4423" stroke-width="2" stroke-linecap="round" />
              <path d="M22 32 Q44 12 66 32" fill="#8fb8c9" stroke="#6b4423" stroke-width="1.4" />
              <path d="M44 30 V22" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>撑一把</h3>
              <p class="lede">一天一次，人要站在星落镇北屋北边西头的伞架上。伞不进背包，也不涨采集熟练。起鸢仍在北屋北边靠东。</p>
              <p class="lede">架上现在 {{ game.profile?.parasol?.hoist?.count || 0 }}/{{ game.profile?.parasol?.hoist?.cap || 6 }} 处。{{ hoistToday ? '今天已经撑过了。' : hoistFull ? '架上已经满了，等下一天。' : '今天还可以撑一把。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkParasol('hoist')">走到伞架</button>
            <button type="button" class="btn lantern" :disabled="hoistToday || hoistFull || !onTownLane" @click="game.act('/api/hoist')">撑伞</button>
          </div>
          <p v-if="!hoistRows.length" class="empty">伞架上这会儿还是空的。</p>
          <div v-for="(row, index) in hoistRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 撑过</small></span>
          </div>
        </template>
        <template v-else-if="parasolTab === 'canopy'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 36 Q28 20 40 36" fill="#c4a484" stroke="#6b4423" stroke-width="1.3" />
              <path d="M36 34 Q48 16 60 34" fill="#d7e2c4" stroke="#6b4423" stroke-width="1.3" />
              <path d="M52 38 Q64 22 76 38" fill="#8fb8c9" stroke="#6b4423" stroke-width="1.3" />
              <path d="M28 36 V50 M48 34 V50 M64 38 V50" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>换一把</h3>
              <p class="lede">只在星落镇北屋北边西头的伞案。三把都是现成的，不能自己写。不进背包，也不进衣橱。起鸢仍在北屋北边靠东。</p>
              <p class="lede">案上现在 {{ game.profile?.parasol?.canopy?.count || 0 }}/{{ game.profile?.parasol?.canopy?.cap || 6 }} 把。{{ canopyToday ? '今天已经换过了。' : canopyFull ? '案上已经满了，等下一天。' : '今天还可以换一把。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="canopy in parasolCanopyRows" :key="canopy.id" class="item" :class="{ on: canopyPick === canopy.id }">
            <span><i class="swatch" :style="{ background: canopy.color || '#8fb8c9' }" />{{ canopy.name }}<small> · {{ canopy.text }}</small></span>
            <button type="button" class="btn light" @click="canopyPick = canopy.id">选这把</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkParasol('canopy')">走到伞案</button>
            <button type="button" class="btn lantern" :disabled="canopyToday || canopyFull || !onTownLane" @click="setParasolCanopy">换上</button>
          </div>
          <p v-if="!shownCanopies.length" class="empty">伞案上这会儿还是空的。</p>
          <div v-for="(canopy, index) in shownCanopies" :key="index" class="item">
            <span>{{ canopy.name || '旅人' }}<small> · {{ canopy.canopyName || '伞' }}</small></span>
          </div>
        </template>
        <template v-else-if="parasolTab === 'whisk'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 44 H72" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <path d="M32 28 Q44 16 56 28" fill="#8fb8c9" stroke="#6b4423" stroke-width="1.4" />
              <path d="M44 28 V44" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇北屋北边西头的伞台。不扫阶，不拂瓶，也不拂扇。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ whiskReadyNow ? '伞歇好了。' : '伞还没拂完，再等 ' + Math.ceil(whiskLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkParasol('whisk')">走到伞台</button>
            <button type="button" class="btn lantern" :disabled="!whiskReadyNow || !onTownLane" @click="game.act('/api/whisk')">拂伞</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <path d="M32 22 Q44 10 56 22" fill="#8fb8c9" stroke="#6b4423" stroke-width="1.3" />
              <path d="M44 22 V34" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇北屋北边西头的问位。可以自己问这伞，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进师席。{{ parasolReadyNow ? '可以问。' : '伞还没问完，再等 ' + Math.ceil(parasolLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: parasolMode === 'alone' }" @click="parasolMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: parasolMode === 'with' }" @click="parasolMode = 'with'">请好友</button>
          </div>
          <template v-if="parasolMode === 'alone'">
            <div v-for="line in parasolAloneLines" :key="line.id" class="item" :class="{ on: parasolPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="parasolPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="parasolName" placeholder="好友名字" />
            </div>
            <div v-for="line in parasolWithLines" :key="line.id" class="item" :class="{ on: parasolWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="parasolWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkParasol('ask')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!parasolReadyNow || !onTownLane || (parasolMode === 'with' && !parasolName.trim())" @click="askParasol">问伞</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'pastry'">
        <div class="seg thin">
          <button type="button" :class="{ on: pastryTab === 'steam' }" @click="pastryTab = 'steam'">蒸糕</button>
          <button type="button" :class="{ on: pastryTab === 'cake' }" @click="pastryTab = 'cake'">换糕</button>
          <button type="button" :class="{ on: pastryTab === 'tray' }" @click="pastryTab = 'tray'">拂屉</button>
          <button type="button" :class="{ on: pastryTab === 'ask' }" @click="pastryTab = 'ask'">问糕</button>
        </div>
        <template v-if="pastryTab === 'steam'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <ellipse cx="44" cy="46" rx="22" ry="8" fill="#c4a484" stroke="#6b4423" stroke-width="1.4" />
              <path d="M24 42 Q44 18 64 42" fill="#e2c48a" stroke="#6b4423" stroke-width="1.4" />
              <path d="M36 28 Q40 20 44 28 M48 26 Q52 18 56 26" stroke="#f4ead4" stroke-width="1.4" fill="none" />
            </svg>
            <div>
              <h3>蒸一块</h3>
              <p class="lede">一天一次，人要站在星落镇北面的糕笼上。糕不进背包，也不涨采集熟练。温粥仍在南灶，温酒仍在北屋西侧。</p>
              <p class="lede">笼上现在 {{ game.profile?.pastry?.steam?.count || 0 }}/{{ game.profile?.pastry?.steam?.cap || 6 }} 处。{{ steamToday ? '今天已经蒸过了。' : steamFull ? '笼上已经满了，等下一天。' : '今天还可以蒸一块。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkPastry('steam')">走到糕笼</button>
            <button type="button" class="btn lantern" :disabled="steamToday || steamFull || !onTownLane" @click="game.act('/api/steam')">蒸糕</button>
          </div>
          <p v-if="!steamRows.length" class="empty">糕笼上这会儿还是空的。</p>
          <div v-for="(row, index) in steamRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 蒸过</small></span>
          </div>
        </template>
        <template v-else-if="pastryTab === 'cake'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <rect x="16" y="28" width="16" height="12" rx="3" fill="#e2c48a" stroke="#6b4423" stroke-width="1.3" />
              <rect x="36" y="24" width="16" height="12" rx="3" fill="#c47a5a" stroke="#6b4423" stroke-width="1.3" />
              <rect x="56" y="30" width="16" height="12" rx="3" fill="#e7d7a0" stroke="#6b4423" stroke-width="1.3" />
              <path d="M14 48 H74" stroke="#6b4423" stroke-width="1.6" />
            </svg>
            <div>
              <h3>换一块</h3>
              <p class="lede">只在星落镇北面的糕案。三块都是现成的，不能自己写。不进背包，也不进衣橱。温粥仍在南灶。</p>
              <p class="lede">案上现在 {{ game.profile?.pastry?.cake?.count || 0 }}/{{ game.profile?.pastry?.cake?.cap || 6 }} 块。{{ cakeToday ? '今天已经换过了。' : cakeFull ? '案上已经满了，等下一天。' : '今天还可以换一块。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="cake in pastryCakeRows" :key="cake.id" class="item" :class="{ on: cakePick === cake.id }">
            <span><i class="swatch" :style="{ background: cake.color || '#e2c48a' }" />{{ cake.name }}<small> · {{ cake.text }}</small></span>
            <button type="button" class="btn light" @click="cakePick = cake.id">选这块</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkPastry('cake')">走到糕案</button>
            <button type="button" class="btn lantern" :disabled="cakeToday || cakeFull || !onTownLane" @click="setPastryCake">换上</button>
          </div>
          <p v-if="!shownCakes.length" class="empty">糕案上这会儿还是空的。</p>
          <div v-for="(cake, index) in shownCakes" :key="index" class="item">
            <span>{{ cake.name || '旅人' }}<small> · {{ cake.cakeName || '糕' }}</small></span>
          </div>
        </template>
        <template v-else-if="pastryTab === 'tray'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 44 H72" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <ellipse cx="44" cy="34" rx="16" ry="6" fill="#e2c48a" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇北面的屉台。不扫阶，不拂灶，也不拂伞。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ trayReadyNow ? '屉歇好了。' : '屉还没拂完，再等 ' + Math.ceil(trayLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkPastry('tray')">走到屉台</button>
            <button type="button" class="btn lantern" :disabled="!trayReadyNow || !onTownLane" @click="game.act('/api/tray')">拂屉</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <rect x="36" y="18" width="16" height="10" rx="3" fill="#e2c48a" stroke="#6b4423" stroke-width="1.3" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇北面的问位。可以自己问这糕，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进师席。{{ pastryReadyNow ? '可以问。' : '糕还没问完，再等 ' + Math.ceil(pastryLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: pastryMode === 'alone' }" @click="pastryMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: pastryMode === 'with' }" @click="pastryMode = 'with'">请好友</button>
          </div>
          <template v-if="pastryMode === 'alone'">
            <div v-for="line in pastryAloneLines" :key="line.id" class="item" :class="{ on: pastryPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="pastryPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="pastryName" placeholder="好友名字" />
            </div>
            <div v-for="line in pastryWithLines" :key="line.id" class="item" :class="{ on: pastryWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="pastryWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkPastry('ask')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!pastryReadyNow || !onTownLane || (pastryMode === 'with' && !pastryName.trim())" @click="askPastry">问糕</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'sugar'">
        <div class="seg thin">
          <button type="button" :class="{ on: sugarTab === 'paint' }" @click="sugarTab = 'paint'">画糖</button>
          <button type="button" :class="{ on: sugarTab === 'candy' }" @click="sugarTab = 'candy'">换糖</button>
          <button type="button" :class="{ on: sugarTab === 'plank' }" @click="sugarTab = 'plank'">拂板</button>
          <button type="button" :class="{ on: sugarTab === 'ask' }" @click="sugarTab = 'ask'">问糖</button>
        </div>
        <template v-if="sugarTab === 'paint'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <ellipse cx="44" cy="46" rx="22" ry="8" fill="#c4a484" stroke="#6b4423" stroke-width="1.4" />
              <path d="M28 40 Q44 18 60 40" fill="none" stroke="#e2b15a" stroke-width="2.2" />
              <path d="M36 34 Q44 24 52 34" fill="none" stroke="#d4786a" stroke-width="1.6" />
            </svg>
            <div>
              <h3>画一块</h3>
              <p class="lede">一天一次，人要站在星落镇东北屋北边东头的糖锅上。糖不进背包，也不涨采集熟练。蒸糕仍在北面，师席仍在东北屋北边。</p>
              <p class="lede">锅上现在 {{ game.profile?.sugar?.paint?.count || 0 }}/{{ game.profile?.sugar?.paint?.cap || 6 }} 处。{{ paintToday ? '今天已经画过了。' : paintFull ? '锅上已经满了，等下一天。' : '今天还可以画一块。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkSugar('paint')">走到糖锅</button>
            <button type="button" class="btn lantern" :disabled="paintToday || paintFull || !onTownLane" @click="game.act('/api/paint')">画糖</button>
          </div>
          <p v-if="!paintRows.length" class="empty">糖锅上这会儿还是空的。</p>
          <div v-for="(row, index) in paintRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 画过</small></span>
          </div>
        </template>
        <template v-else-if="sugarTab === 'candy'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <rect x="16" y="28" width="16" height="12" rx="3" fill="#e2b15a" stroke="#6b4423" stroke-width="1.3" />
              <rect x="36" y="24" width="16" height="12" rx="3" fill="#d4786a" stroke="#6b4423" stroke-width="1.3" />
              <rect x="56" y="30" width="16" height="12" rx="3" fill="#7eb0c9" stroke="#6b4423" stroke-width="1.3" />
              <path d="M14 48 H74" stroke="#6b4423" stroke-width="1.6" />
            </svg>
            <div>
              <h3>换一块</h3>
              <p class="lede">只在星落镇东北屋北边东头的糖案。三块都是现成的，不能自己写。不进背包，也不进衣橱。蒸糕仍在北面。</p>
              <p class="lede">案上现在 {{ game.profile?.sugar?.candy?.count || 0 }}/{{ game.profile?.sugar?.candy?.cap || 6 }} 块。{{ candyToday ? '今天已经换过了。' : candyFull ? '案上已经满了，等下一天。' : '今天还可以换一块。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="candy in sugarCandyRows" :key="candy.id" class="item" :class="{ on: candyPick === candy.id }">
            <span><i class="swatch" :style="{ background: candy.color || '#e2b15a' }" />{{ candy.name }}<small> · {{ candy.text }}</small></span>
            <button type="button" class="btn light" @click="candyPick = candy.id">选这块</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkSugar('candy')">走到糖案</button>
            <button type="button" class="btn lantern" :disabled="candyToday || candyFull || !onTownLane" @click="setSugarCandy">换上</button>
          </div>
          <p v-if="!shownCandies.length" class="empty">糖案上这会儿还是空的。</p>
          <div v-for="(candy, index) in shownCandies" :key="index" class="item">
            <span>{{ candy.name || '旅人' }}<small> · {{ candy.candyName || '糖' }}</small></span>
          </div>
        </template>
        <template v-else-if="sugarTab === 'plank'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 44 H72" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <ellipse cx="44" cy="34" rx="16" ry="6" fill="#e2b15a" stroke="#6b4423" stroke-width="1.4" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇东北屋北边东头的糖板。不扫阶，不拂屉，也不拂伞。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ plankReadyNow ? '板歇好了。' : '板还没拂完，再等 ' + Math.ceil(plankLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkSugar('plank')">走到糖板</button>
            <button type="button" class="btn lantern" :disabled="!plankReadyNow || !onTownLane" @click="game.act('/api/plank')">拂板</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <rect x="36" y="18" width="16" height="10" rx="3" fill="#e2b15a" stroke="#6b4423" stroke-width="1.3" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇东北屋北边东头的问位。可以自己问这糖，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进师席。{{ sugarReadyNow ? '可以问。' : '糖还没问完，再等 ' + Math.ceil(sugarLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: sugarMode === 'alone' }" @click="sugarMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: sugarMode === 'with' }" @click="sugarMode = 'with'">请好友</button>
          </div>
          <template v-if="sugarMode === 'alone'">
            <div v-for="line in sugarAloneLines" :key="line.id" class="item" :class="{ on: sugarPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="sugarPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="sugarName" placeholder="好友名字" />
            </div>
            <div v-for="line in sugarWithLines" :key="line.id" class="item" :class="{ on: sugarWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="sugarWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkSugar('ask')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!sugarReadyNow || !onTownLane || (sugarMode === 'with' && !sugarName.trim())" @click="askSugar">问糖</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'knot'">
        <div class="seg thin">
          <button type="button" :class="{ on: knotTab === 'braid' }" @click="knotTab = 'braid'">编结</button>
          <button type="button" :class="{ on: knotTab === 'cord' }" @click="knotTab = 'cord'">换结</button>
          <button type="button" :class="{ on: knotTab === 'fray' }" @click="knotTab = 'fray'">拂结</button>
          <button type="button" :class="{ on: knotTab === 'ask' }" @click="knotTab = 'ask'">问结</button>
        </div>
        <template v-if="knotTab === 'braid'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M28 18 Q44 34 28 50" fill="none" stroke="#d4786a" stroke-width="2.2" />
              <path d="M60 18 Q44 34 60 50" fill="none" stroke="#e2b15a" stroke-width="2.2" />
              <circle cx="44" cy="34" r="6" fill="#7eb0c9" stroke="#6b4423" stroke-width="1.3" />
            </svg>
            <div>
              <h3>编一枚</h3>
              <p class="lede">一天一次，人要站在星落镇西南屋西侧的结架上。结不进背包，也不涨采集熟练。窑棚仍在西南屋南侧，扫阶仍在西南屋东边。</p>
              <p class="lede">架上现在 {{ game.profile?.knot?.braid?.count || 0 }}/{{ game.profile?.knot?.braid?.cap || 6 }} 处。{{ braidToday ? '今天已经编过了。' : braidFull ? '架上已经满了，等下一天。' : '今天还可以编一枚。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkKnot('braid')">走到结架</button>
            <button type="button" class="btn lantern" :disabled="braidToday || braidFull || !onTownLane" @click="game.act('/api/braid')">编结</button>
          </div>
          <p v-if="!braidRows.length" class="empty">结架上这会儿还是空的。</p>
          <div v-for="(row, index) in braidRows" :key="index" class="item">
            <span>{{ row.name || '旅人' }}<small> · 编过</small></span>
          </div>
        </template>
        <template v-else-if="knotTab === 'cord'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <circle cx="24" cy="32" r="8" fill="#d4786a" stroke="#6b4423" stroke-width="1.3" />
              <circle cx="44" cy="28" r="8" fill="#e2b15a" stroke="#6b4423" stroke-width="1.3" />
              <circle cx="64" cy="34" r="8" fill="#7eb0c9" stroke="#6b4423" stroke-width="1.3" />
              <path d="M14 48 H74" stroke="#6b4423" stroke-width="1.6" />
            </svg>
            <div>
              <h3>换一枚</h3>
              <p class="lede">只在星落镇西南屋西侧的结案。三枚都是现成的，不能自己写。不进背包，也不进衣橱。画糖仍在东北屋北边东头。</p>
              <p class="lede">案上现在 {{ game.profile?.knot?.cord?.count || 0 }}/{{ game.profile?.knot?.cord?.cap || 6 }} 枚。{{ cordToday ? '今天已经换过了。' : cordFull ? '案上已经满了，等下一天。' : '今天还可以换一枚。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div v-for="cord in knotCordRows" :key="cord.id" class="item" :class="{ on: cordPick === cord.id }">
            <span><i class="swatch" :style="{ background: cord.color || '#d4786a' }" />{{ cord.name }}<small> · {{ cord.text }}</small></span>
            <button type="button" class="btn light" @click="cordPick = cord.id">选这枚</button>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkKnot('cord')">走到结案</button>
            <button type="button" class="btn lantern" :disabled="cordToday || cordFull || !onTownLane" @click="setKnotCord">换上</button>
          </div>
          <p v-if="!shownCords.length" class="empty">结案上这会儿还是空的。</p>
          <div v-for="(cord, index) in shownCords" :key="index" class="item">
            <span>{{ cord.name || '旅人' }}<small> · {{ cord.cordName || '结' }}</small></span>
          </div>
        </template>
        <template v-else-if="knotTab === 'fray'">
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <path d="M16 44 H72" stroke="#6b4423" stroke-width="3" stroke-linecap="round" />
              <path d="M32 20 Q44 36 32 48" fill="none" stroke="#d4786a" stroke-width="2" />
              <path d="M56 20 Q44 36 56 48" fill="none" stroke="#e2b15a" stroke-width="2" />
            </svg>
            <div>
              <h3>拂一下</h3>
              <p class="lede">只在星落镇西南屋西侧的结台。不扫阶，不拂轮，也不拂板。拂完歇 20 秒，人还能走。</p>
              <p class="lede">{{ frayReadyNow ? '结歇好了。' : '结还没拂完，再等 ' + Math.ceil(frayLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkKnot('fray')">走到结台</button>
            <button type="button" class="btn lantern" :disabled="!frayReadyNow || !onTownLane" @click="game.act('/api/fray')">拂结</button>
          </div>
        </template>
        <template v-else>
          <div class="cast-board">
            <svg class="rod sprig" viewBox="0 0 88 64" aria-hidden="true">
              <circle cx="28" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <circle cx="60" cy="40" r="8" fill="#e7c9a8" stroke="#6b4423" stroke-width="1.4" />
              <path d="M36 18 Q44 28 36 38" fill="none" stroke="#d4786a" stroke-width="1.8" />
              <path d="M52 18 Q44 28 52 38" fill="none" stroke="#e2b15a" stroke-width="1.8" />
            </svg>
            <div>
              <h3>问一声</h3>
              <p class="lede">只在星落镇西南屋西侧的问位。可以自己问这结，也可以请已经在镇上的好友。话从下面选，不能自己写。</p>
              <p class="lede">不加金币，不进茶席，也不进师席。{{ knotReadyNow ? '可以问。' : '结还没问完，再等 ' + Math.ceil(knotLeft / 1000) + ' 秒。' }}{{ onTownLane ? '' : ' 先回星落镇。' }}</p>
            </div>
          </div>
          <div class="seg thin">
            <button type="button" :class="{ on: knotMode === 'alone' }" @click="knotMode = 'alone'">自己问</button>
            <button type="button" :class="{ on: knotMode === 'with' }" @click="knotMode = 'with'">请好友</button>
          </div>
          <template v-if="knotMode === 'alone'">
            <div v-for="line in knotAloneLines" :key="line.id" class="item" :class="{ on: knotPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="knotPick = line.id">选这句</button>
            </div>
          </template>
          <template v-else>
            <div class="row">
              <input v-model="knotName" placeholder="好友名字" />
            </div>
            <div v-for="line in knotWithLines" :key="line.id" class="item" :class="{ on: knotWithPick === line.id }">
              <span>{{ line.text }}</span>
              <button type="button" class="btn light" @click="knotWithPick = line.id">选这句</button>
            </div>
          </template>
          <div class="row">
            <button type="button" class="btn light" :disabled="!onTownLane" @click="walkKnot('ask')">走到问位</button>
            <button type="button" class="btn lantern" :disabled="!knotReadyNow || !onTownLane || (knotMode === 'with' && !knotName.trim())" @click="askKnot">问结</button>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'merit'">
        <div class="merit-sum">
          <b>已亮 {{ meritLit }}/{{ meritSeals.length }}</b>
          <span>细事 {{ meritGot }}/{{ meritSpan }}</span>
        </div>
        <div class="seg thin merit-tabs">
          <button v-for="band in meritBands" :key="band.name" type="button" :class="{ on: meritFocus && meritFocus.band === band.name }" @click="pickMeritBand(band.name)">{{ band.name }} {{ band.seals.filter((seal) => seal.open).length }}/{{ band.seals.length }}</button>
        </div>
        <div v-if="meritFocus" class="merit-board">
          <div class="seal-grid">
            <button v-for="seal in (meritBands.find((band) => band.name === meritFocus.band)?.seals ?? [])" :key="seal.id" type="button" class="merit-seal" :class="{ open: seal.open, on: meritFocus.id === seal.id }" @click="meritPick = seal.id">
              <svg class="merit-stamp" viewBox="0 0 64 64" aria-hidden="true">
                <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" stroke-width="2.4" />
                <circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" stroke-width="1" />
                <text x="32" y="39" text-anchor="middle">{{ String(seal.name || '').slice(0, 1) }}</text>
              </svg>
              <b>{{ seal.name }}</b>
              <small>{{ seal.open ? '已亮' : '未记' }} {{ seal.got || 0 }}/{{ seal.span || 0 }}</small>
              <span class="merit-dots" aria-hidden="true">
                <i v-for="mark in seal.marks || []" :key="mark.id" :class="{ on: mark.done }" />
              </span>
            </button>
          </div>
          <article class="merit-slip">
            <svg class="merit-stamp big" viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" stroke-width="2.4" />
              <circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" stroke-width="1" />
              <text x="32" y="39" text-anchor="middle">{{ String(meritFocus.name || '').slice(0, 1) }}</text>
            </svg>
            <h3>{{ meritFocus.name }}</h3>
            <p class="lede">{{ meritFocus.open ? '已记下。不挂到名字上。' : '还没记下。' }}{{ meritFocus.need }}</p>
            <p v-if="(meritFocus.span || 0) > 1" class="lede">做成一件就亮。细事 {{ meritFocus.got || 0 }}/{{ meritFocus.span }}。</p>
            <div class="merit-bar" aria-hidden="true"><b :style="{ width: ((meritFocus.span ? (meritFocus.got || 0) / meritFocus.span : 0) * 100) + '%' }" /></div>
            <ul class="merit-marks">
              <li v-for="mark in meritFocus.marks || []" :key="mark.id" :class="{ on: mark.done }">
                <i />
                <span>{{ mark.name }}</span>
                <small>{{ mark.done ? '已记' : '未记' }}</small>
              </li>
            </ul>
          </article>
        </div>
        <p v-else class="empty">功绩还没从档案里回来。</p>
      </template>

      <template v-else-if="game.panel === 'trail'">
        <p class="lede">和一位旅人结路谊。等级高的当引路人，另一位跟着学。一天各传一句，两句都到了路谊才往前，最高 {{ game.profile?.trail?.bondMax || 6 }}。不加金币、经验和属性。</p>
        <p v-if="game.profile?.trail?.peerName" class="lede">
          你是{{ game.profile.trail.roleName }}，对方是 {{ game.profile.trail.peerName }}。
          路谊 {{ game.profile.trail.bond }}/{{ game.profile.trail.bondMax }}。
          {{ game.profile.trail.said ? '今天这句已经传了。' : '今天还可以传一句。' }}
          {{ game.profile.trail.peerLine ? '对方今天说：' + game.profile.trail.peerLine : (game.profile.trail.peerSaid ? '对方也传过了。' : '还在等对方。') }}
        </p>
        <div v-else class="row">
          <input v-model="trailName" placeholder="对方名字" />
          <button class="btn" @click="game.act('/api/trail/ask', { name: trailName, role: 'lead' })">我来引路</button>
          <button class="btn light" @click="game.act('/api/trail/ask', { name: trailName, role: 'walk' })">请你引路</button>
        </div>
        <div v-if="game.profile?.trail?.incoming" class="item">
          <span>{{ game.profile.trail.incoming.name }} 请你当{{ game.profile.trail.incoming.roleName }}</span>
          <span class="row">
            <button class="btn" @click="game.act('/api/trail/accept')">答应</button>
            <button class="btn light" @click="game.act('/api/trail/decline')">回绝</button>
          </span>
        </div>
        <div v-if="game.profile?.trail?.outgoing" class="item">
          <span>已请 {{ game.profile.trail.outgoing.name }}，你想当{{ game.profile.trail.outgoing.roleName }}</span>
          <button class="btn light" @click="game.act('/api/trail/cancel')">收回</button>
        </div>
        <div v-for="line in game.profile?.trail?.lines ?? []" :key="line.id" class="item">
          <span>{{ line.text }}</span>
          <button class="btn" :disabled="game.profile?.trail?.said" @click="game.act('/api/trail/line', { id: line.id })">传这句</button>
        </div>
        <div v-if="game.profile?.trail?.peerName" class="row">
          <button class="btn light" @click="game.act('/api/trail/leave')">散了路谊</button>
        </div>
        <p class="lede">路谊到 {{ game.profile?.trail?.titleAt || 3 }} 可以在名帖挂「认得路的人」。</p>
      </template>

      <template v-else-if="game.panel === 'mount'">
        <div class="mount-stage">
          <div class="ride stage" :class="{ on: shownMount }">
            <MountGlyph v-if="shownMount" :id="shownMount.id" />
            <ActorFigure :look="selfLook" />
          </div>
          <div v-if="shownMount">
            <h3>{{ shownMount.name }}</h3>
            <p class="lede">{{ shownMount.blurb }}</p>
            <p class="lede">{{ game.profile.level >= shownMount.level ? '你的等级够了，可以亮出。' : '要 ' + shownMount.level + ' 级才能亮出。' }}</p>
            <div class="row">
              <button class="btn lantern" :disabled="game.profile.level < shownMount.level" @click="showMount(shownMount.id)">亮出</button>
              <button class="btn light" :disabled="!game.profile.mount" @click="showMount('')">收起</button>
            </div>
          </div>
        </div>
        <div class="mount-grid">
          <button v-for="row in mountRows" :key="row.id" type="button" class="mount-card" :class="{ on: shownMount?.id === row.id, locked: game.profile.level < row.level, worn: game.profile.mount === row.id }" @click="mountPick = row.id">
            <MountGlyph :id="row.id" />
            <b>{{ row.name }}</b>
            <small>{{ game.profile.mount === row.id ? '亮着' : game.profile.level < row.level ? row.level + ' 级' : '可预览' }}</small>
          </button>
        </div>
      </template>

      <template v-else-if="game.panel === 'dungeon'">
        <article class="gate-board">
          <h3>{{ ruins?.name || '古代遗迹' }}</h3>
          <p class="lede">{{ ruins?.desc }}</p>
          <ul class="gate-facts">
            <li>门槛 {{ ruins?.unlockLevel ?? 25 }} 级 · 建议 {{ ruins?.levelMin }}–{{ ruins?.levelMax }}</li>
            <li>{{ game.party ? '跟队长进同一条线路' : '现在一个人一条线路' }}</li>
            <li>里面不能摆摊。离开回到星落镇</li>
          </ul>
          <h3>会遇见</h3>
          <p v-if="!ruinsFoes.length" class="empty">门槛上还没写出会见谁。</p>
          <div v-for="foe in ruinsFoes" :key="foe.id" class="item">
            <span>{{ foe.name }}<small> · {{ foeMark(foe.role) }}<template v-if="foe.level"> · {{ foe.level }} 级</template></small></span>
          </div>
          <p v-if="!ruinsTown && !ruinsHere" class="lede">你在野外。先回星落镇，再用这里或航标进门。</p>
          <p v-else-if="!ruinsReady && !ruinsHere" class="lede">还差 {{ (ruins?.unlockLevel ?? 25) - (game.profile?.level ?? 1) }} 级。门槛不会因为预览坐骑而放开。</p>
          <div class="row">
            <button class="btn lantern" :disabled="ruinsHere ? false : !(ruinsTown && ruinsReady)" @click="enterRuins">{{ ruinsHere ? '离开遗迹' : '进入遗迹' }}</button>
            <button class="btn light" @click="game.panel = 'travel'">返回地图</button>
          </div>
        </article>
      </template>

      <template v-else-if="game.panel === 'travel'">
        <WorldMap />
      </template>

      <template v-else-if="game.panel === 'stall'">
        <StallBoard />
      </template>

      <template v-else-if="game.panel === 'trade'">
        <TradeBoard />
      </template>

      <template v-else-if="game.panel === 'quest'">
        <div class="seg thin quest-seg">
          <button :class="{ on: questFilter === 'all' }" @click="questFilter = 'all'">全部</button>
          <button :class="{ on: questFilter === 'main' }" @click="questFilter = 'main'">主线</button>
          <button :class="{ on: questFilter === 'side' }" @click="questFilter = 'side'">支线</button>
          <button :class="{ on: questFilter === 'open' }" @click="questFilter = 'open'">可接</button>
        </div>
        <template v-if="questFilter !== 'open'">
          <h3>进行中</h3>
          <p v-if="!game.profile.quests.length" class="empty">还没有接任务。去场景里点一个人的「对话」。</p>
          <p v-else-if="!shownLanes(game.profile.quests).length" class="empty">这一类没有进行中的任务。</p>
          <section v-for="lane in shownLanes(game.profile.quests)" :key="'on-' + lane.id" class="quest-lane" :class="lane.id">
            <h3><em>{{ lane.label }}</em></h3>
            <article v-for="quest in lane.rows" :key="quest.id" class="item quest-card" :class="[lane.id, { pinned: game.pinnedQuest === quest.id }]">
              <div>
                <b>{{ quest.name }}</b>
                <small>{{ lane.label }} · 交给 {{ quest.turnin || '委托人' }}</small>
                <small v-if="quest.desc" class="qdesc">{{ quest.desc }}</small>
                <small v-if="quest.reward" class="qreward">报酬 {{ quest.reward }}</small>
                <div v-for="(goal, index) in quest.objectives" :key="index" class="qline">
                  <span>{{ goal.text }}</span>
                  <span>{{ goal.current }}/{{ goal.need }}</span>
                  <span class="qbar"><i :style="{ width: Math.min(100, (goal.current / Math.max(1, goal.need)) * 100) + '%' }" /></span>
                </div>
              </div>
              <div class="row">
                <button class="btn light" @click="game.pinQuest(quest.id)">{{ game.pinnedQuest === quest.id ? '已钉' : '钉上' }}</button>
                <button class="btn" @click="game.pursue(quest.id); game.panel = ''">前往</button>
              </div>
            </article>
          </section>
        </template>
        <template v-if="questFilter === 'all' || questFilter === 'open'">
          <h3>可以去接</h3>
          <p v-if="!game.profile.available?.length" class="empty">暂时没有新的委托。先把身上的做完，或者再升一级。</p>
          <section v-for="lane in questLanes(game.profile.available)" :key="'open-' + lane.id" class="quest-lane" :class="lane.id">
            <h3><em>{{ lane.label }}</em></h3>
            <div v-for="quest in lane.rows" :key="quest.id" class="item quest-card" :class="lane.id">
              <div>
                <b>{{ quest.name }}</b>
                <small>{{ lane.label }} · 去找 {{ quest.giver }} 对话</small>
                <small v-if="quest.desc" class="qdesc">{{ quest.desc }}</small>
                <small v-if="quest.reward" class="qreward">报酬 {{ quest.reward }}</small>
              </div>
              <button class="btn light" @click="goNpc(quest.giverId)">找人</button>
            </div>
          </section>
        </template>
      </template>

      <template v-else-if="game.panel === 'shop'">
        <div class="seg thin">
          <button :class="{ on: shopLane === 'buy' }" @click="shopLane = 'buy'">购买</button>
          <button :class="{ on: shopLane === 'sell' }" @click="shopLane = 'sell'">出售</button>
        </div>
        <template v-if="shopLane === 'buy'">
          <p class="lede">杂货由米娜出售。火砂用来淬炼。灵契球打到三成血再契约，捕兽索七成血就能野捕。兽纹帖刻指定的一招。</p>
          <div class="seg thin">
            <button :class="{ on: shopFilter === 'all' }" @click="shopFilter = 'all'">全部</button>
            <button :class="{ on: shopFilter === 'afford' }" @click="shopFilter = 'afford'">买得起</button>
            <button :class="{ on: shopFilter === 'potion' }" @click="shopFilter = 'potion'">药品</button>
            <button :class="{ on: shopFilter === 'material' }" @click="shopFilter = 'material'">材料</button>
          </div>
          <p v-if="!shownGoods.length" class="empty">这一栏没有货。换个筛选，或先去挣点金币。</p>
          <div class="list">
            <div v-for="good in shownGoods" :key="good.itemId" class="item">
              <div class="item-main">
                <IconMedal :src="itemIcon(good.itemId)" />
                <div>
                  <b>{{ good.name }}</b>
                  <small>{{ good.desc }}</small>
                  <small>买 {{ good.price }} · 卖店 {{ good.sell || '不收' }} · 身上 {{ ownedCount(good.itemId) }}</small>
                </div>
              </div>
              <div class="row">
                <button class="btn" :disabled="!canAfford(good.price)" @click="game.act('/api/shop/buy', { npcId: shopNpc.id, itemId: good.itemId, count: 1 })">买 1</button>
                <button class="btn light" :disabled="!canAfford(good.price, 5)" @click="game.act('/api/shop/buy', { npcId: shopNpc.id, itemId: good.itemId, count: 5 })">买 5</button>
              </div>
            </div>
          </div>
        </template>
        <template v-else>
          <p class="lede">卖的是背包里商人肯收的东西。装备一次卖一件。</p>
          <p v-if="!sellables.length" class="empty">背包里没有能卖的。任务物品和绑定的不会出现在这里。</p>
          <div class="list">
            <div v-for="item in sellables" :key="item.id" class="item">
              <div class="item-main">
                <IconMedal :src="itemIcon(item.templateId)" />
                <div>
                  <b>{{ item.name }}<template v-if="item.count > 1"> ×{{ item.count }}</template></b>
                  <small>收购 {{ item.sell }} /个 · 全卖 {{ item.sell * item.count }} 金币</small>
                </div>
              </div>
              <div class="row">
                <button class="btn light" @click="game.act('/api/shop/sell', { itemId: item.id, count: 1 })">卖 1</button>
                <button v-if="item.count > 1" class="btn" @click="game.act('/api/shop/sell', { itemId: item.id, count: item.count })">卖光</button>
              </div>
            </div>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'party'">
        <div class="order-picks">
          <button v-for="order in companionOrders" :key="order.id" type="button" :class="{ on: (game.profile?.companionOrder || 'steady') === order.id }" @click="game.act('/api/party/order', { order: order.id })">
            <b>{{ order.name }}</b>
            <small>{{ order.hint }}</small>
          </button>
        </div>
        <p class="lede">现在是「{{ game.profile?.companionOrderName || '稳打' }}」。没组队时，你自己超时没选也会听这个。</p>
        <div v-if="game.party">
          <p class="lede">队长带着队伍。古代遗迹会跟队长进同一条线路。目标不改步子，也不改号令。</p>
          <p v-if="game.party.follow" class="stall-board">{{ game.party.follow.text }}</p>
          <div class="order-picks">
            <button
              v-for="aim in game.config?.partyAims ?? []"
              :key="aim.id"
              type="button"
              :class="{ on: game.party.aim === aim.id }"
              :disabled="game.party.leaderId !== game.profile.id"
              @click="game.act('/api/party/aim', { aim: aim.id }).then((result) => { game.party = result?.party ?? game.party })"
            >
              <b>{{ aim.name }}</b>
              <small>{{ aim.hint }}</small>
            </button>
          </div>
          <div v-for="member in game.party.members" :key="member.id" class="item">
            <span>{{ member.name }}<small v-if="member.id === game.party.leaderId"> · 队长</small></span>
          </div>
          <div class="row" style="margin-top: 10px">
            <button class="btn light" @click="game.act('/api/party/leave', {}).then(loadSide)">离开队伍</button>
          </div>
        </div>
        <p v-else class="empty">你还没有队伍。在场景里点其他旅人的「组队」，或在这里填写名字。</p>
        <div class="row" style="margin-top: 10px">
          <input v-model="partyName" placeholder="对方名字" @keydown.enter="game.act('/api/party/invite', { name: partyName }).then(loadSide)" />
          <button class="btn" @click="game.act('/api/party/invite', { name: partyName }).then(loadSide)">邀请</button>
          <button class="btn light" @click="game.act('/api/party/join', {}).then(loadSide)">接受邀请</button>
        </div>
      </template>

      <template v-else-if="game.panel === 'info' && who">
        <template v-if="infoTab === 'sheet'">
          <div class="mh">
            <div class="mh-top">
              <div class="mh-portrait">
                <img :src="weaponIcon[who.weaponType] || '/art/fi-ui-emblem.jpg?v=q2'" alt="" />
                <small>{{ who.weaponName }}</small>
              </div>
              <div>
                <b class="mh-name">{{ who.name }}</b>
                <div class="mh-meta">
                  <span>{{ who.raceName || '人族' }}</span>
                  <span v-if="who.titleName">{{ who.titleName }}</span>
                  <span>等级 {{ who.level }}</span>
                  <span>{{ mapName || '路上' }}</span>
                  <span>{{ who.gold }} 金币</span>
                  <span v-if="who.guild">{{ who.guild.name }}</span>
                  <span v-for="face in (who.regards ?? []).filter((row) => row.n > 0)" :key="face.id">{{ face.name }} {{ face.tierName }}</span>
                  <span v-if="activePet">灵伴 {{ activePet.name }}</span>
                </div>
                <div class="mh-bar">
                  <em>气血</em>
                  <i><b class="hp" :style="{ width: barWidth(who.hp, who.maxHp) }" /></i>
                  <small>{{ whole(who.hp) }}/{{ whole(who.maxHp) }}</small>
                </div>
                <div class="mh-bar">
                  <em>魔法</em>
                  <i><b class="mp" :style="{ width: barWidth(who.mp, who.maxMp) }" /></i>
                  <small>{{ whole(who.mp) }}/{{ whole(who.maxMp) }}</small>
                </div>
                <div class="mh-bar">
                  <em>经验</em>
                  <i><b class="xp" :style="{ width: barWidth(who.exp, who.expMax) }" /></i>
                  <small>{{ whole(who.exp) }}/{{ whole(who.expMax) }}</small>
                </div>
              </div>
            </div>
            <div class="mh-combat">
              <template v-for="(pair, index) in combatRows" :key="index">
                <span><em>{{ pair[0] }}</em><b>{{ pair[1] }}</b></span>
                <span><em>{{ pair[2] }}</em><b>{{ pair[3] }}</b></span>
              </template>
            </div>
            <div class="mh-points">
              <div class="mh-pot">
                <em>潜力</em>
                <b>{{ who.unspent }}</b>
                <small v-if="who.raceGrowth">每级 {{ who.raceGrowth }}</small>
                <button v-if="spentPoints > 0" class="btn light" type="button" @click="washAttrs">洗点</button>
              </div>
              <div v-for="row in who.attributeRows" :key="row.key" class="mh-attr">
                <em>{{ row.name }}</em>
                <button class="plus" type="button" :disabled="!who.unspent" :title="row.hint" @click="addAttr(row.key)">+</button>
                <b>{{ row.value }}</b>
                <small>{{ row.gain || row.hint }}</small>
              </div>
            </div>
          </div>
          <div v-for="[label, track] in lifeTracks" :key="label" class="track">
            <b>{{ label }} {{ track.level }} 级<small> {{ whole(track.exp) }}/{{ whole(track.expMax) }}</small></b>
            <div class="qbar light"><i :style="{ width: trackWidth(track) }" /></div>
          </div>
          <h3>身上</h3>
          <div v-for="slot in slotOrder" :key="slot" class="item">
            <span><small>{{ slotNames[slot] }}</small> {{ who.equipment?.[slot]?.name ?? '空着' }}</span>
          </div>
          <div v-if="who.buffs?.length" class="list">
            <h3>状态</h3>
            <div v-for="buff in who.buffs" :key="buff.id" class="item">{{ buffText(buff) }}</div>
          </div>
          <div class="row" style="margin-top: 8px">
            <button class="btn light" @click="openGear">去换装</button>
          </div>
        </template>
        <template v-else-if="infoTab === 'skill'">
          <p class="lede">现在是{{ who.weaponName }}。心法修为就是武器熟练，{{ who.tracks?.weapon?.level ?? 1 }} 级。先温习再记到下面的栏位。温习不改威力，换武器仍换成那把武器的默认四招。</p>
          <section v-for="lane in bookLanes" :key="lane.id" class="verse-lane">
            <h3>{{ lane.name }}<small> {{ lane.hint }}</small></h3>
            <div v-for="skill in lane.skills" :key="skill.id" class="item verse" :class="{ studied: studied(skill.id), open: game.profile.manual?.focus === skill.id }">
              <div>
                <b>{{ skill.name }}<template v-if="who.loadout?.includes(skill.id)"> · 栏位 {{ who.loadout.indexOf(skill.id) + 1 }}</template></b>
                <small v-if="studied(skill.id)">{{ skill.desc }}</small>
                <small v-else>还没温习。翻开才看得到口诀，栏上的招仍能用。</small>
                <small>{{ skillNote(skill) }}</small>
              </div>
              <div class="row">
                <button class="btn light" type="button" @click="studySkill(skill.id)">{{ studied(skill.id) ? '再看' : '温习' }}</button>
                <button class="btn" type="button" @click="putSkill(skill.id)">记到 {{ skillSlot + 1 }}</button>
              </div>
            </div>
          </section>
        </template>
        <template v-else>
          <h3>你的消息</h3>
          <p v-if="!game.log.length" class="empty">还没有掉落、任务或系统消息。</p>
          <div v-for="(line, index) in game.log" :key="index" class="item">{{ line }}</div>
          <h3>传闻</h3>
          <p v-if="!game.news.length" class="empty">世界还很安静。</p>
          <div v-for="item in game.news" :key="item.t" class="item">{{ item.text }}</div>
        </template>
      </template>

      <template v-else-if="game.panel === 'social'">
        <template v-if="socialTab === 'friend'">
          <p class="lede">加上好友就能私聊、寄短信，也可以互相同行。同行只是称谓，不加属性。</p>
          <div class="row">
            <input v-model="friendName" placeholder="对方名字" @keydown.enter="game.act('/api/friends/request', { name: friendName }).then(loadSide)" />
            <button class="btn" @click="game.act('/api/friends/request', { name: friendName }).then(loadSide)">申请</button>
          </div>
          <p v-if="!game.friends.length" class="empty">还没有好友。</p>
          <div v-for="friend in game.friends" :key="friend.id" class="item">
            <span>
              {{ friend.name }}
              · {{ friend.status === 'accepted' ? (friend.online ? '在线' : '离线') : (friend.incoming ? '想加你' : '等答应') }}
              <small v-if="friend.bonded">同行</small>
              <small v-else-if="friend.pledged">已邀同行</small>
            </span>
            <span class="row">
              <button v-if="friend.incoming" class="btn" @click="game.act('/api/friends/accept', { id: friend.id }).then(loadSide)">同意</button>
              <button v-if="friend.incoming" class="btn light" @click="game.act('/api/friends/remove', { id: friend.id }).then(loadSide)">回绝</button>
              <button v-if="friend.status === 'accepted'" class="btn" @click="openWhisper(friend.name)">私聊</button>
              <button v-if="friend.status === 'accepted'" class="btn light" @click="visitName = friend.name; socialTab = 'visit'">留露</button>
              <button v-if="friend.status === 'accepted'" class="btn light" @click="teaName = friend.name; teaMode = 'with'; game.panel = 'tea'">同坐</button>
              <button v-if="friend.status === 'accepted'" class="btn light" @click="boardName = friend.name; boardMode = 'with'; laneTab = 'board'; game.panel = 'lane'">对弈</button>
              <button v-if="friend.status === 'accepted'" class="btn light" @click="yardTab = 'slip'; game.panel = 'yard'">读笺</button>
              <button v-if="friend.status === 'accepted' && !friend.bonded && !friend.pledged" class="btn light" @click="game.act('/api/friends/pledge', { name: friend.name }).then(loadSide)">邀同行</button>
              <button v-if="friend.pledgeIn && !friend.bonded" class="btn" @click="game.act('/api/friends/pledge', { name: friend.name }).then(loadSide)">答应</button>
              <button v-if="friend.bonded" class="btn light" @click="game.act('/api/friends/break').then(loadSide)">散了</button>
              <button v-if="friend.outgoing" class="btn light" @click="game.act('/api/friends/remove', { id: friend.id }).then(loadSide)">撤回</button>
              <button v-if="friend.status === 'accepted'" class="btn light" @click="game.act('/api/friends/remove', { id: friend.id }).then(loadSide)">删除</button>
            </span>
          </div>
        </template>
        <template v-else-if="socialTab === 'visit'">
          <p class="lede">一天留一枝露芽给好友。话从下面三句里选，不能自己写。露芽从背包扣掉，进对方驿站。不加金币。</p>
          <p class="lede">背包里有 {{ sprigCount }} 枝。{{ game.profile?.visit?.today ? '今天这一枝已经留过了。' : '今天还可以留一枝。' }}</p>
          <div class="row">
            <input v-model="visitName" placeholder="好友名字" />
          </div>
          <div v-for="line in visitLines" :key="line.id" class="item" :class="{ on: visitPick === line.id }">
            <span>{{ line.text }}</span>
            <button class="btn light" @click="visitPick = line.id">选这句</button>
          </div>
          <div class="row">
            <button class="btn lantern" :disabled="game.profile?.visit?.today || sprigCount < 1 || !visitName.trim()" @click="game.act('/api/visit', { name: visitName, id: visitPick })">留下</button>
          </div>
        </template>
        <template v-else>
          <p class="lede">驿站代转短信。自己写的信没有附件。登门留下的露芽，在这里领。</p>
          <div class="row">
            <input v-model="noteName" placeholder="好友名字" />
            <input v-model="noteBody" maxlength="60" placeholder="写一句，不带东西" @keydown.enter="sendNote" />
            <button class="btn" @click="sendNote">寄出</button>
          </div>
          <p v-if="!game.mail.length" class="empty">驿站还没有信。</p>
          <div v-for="letter in game.mail" :key="letter.id" class="mail" :class="{ fresh: !letter.read }">
            <div>
              <b>{{ letter.from || '驿站' }} · {{ letter.title }}</b>
              <div>{{ letter.body }}</div>
            </div>
            <span class="row">
              <button v-if="!letter.claimed" class="btn" @click="game.act('/api/mail/claim', { id: letter.id }).then(loadSide)">领取</button>
              <button v-else-if="!letter.read" class="btn light" @click="game.act('/api/mail/read', { id: letter.id }).then(loadSide)">读过</button>
            </span>
          </div>
        </template>
      </template>

      <template v-else-if="game.panel === 'slate'">
        <h3>今日小事</h3>
        <p class="lede">和公会点卯分开。做完只解锁称谓「今日有闲」，不加金币、经验，也不改战斗。</p>
        <div v-for="goal in game.profile.day?.goals ?? []" :key="goal.id" class="item">
          <span>{{ goal.done ? '已记' : '未记' }} · {{ goal.name }}<small>{{ goal.hint }}</small></span>
        </div>
        <div class="row">
          <button class="btn lantern" :disabled="!game.profile.day?.done || game.profile.day?.kept" @click="game.act('/api/day/claim')">
            {{ game.profile.day?.kept ? '今日已收下' : '收下称谓' }}
          </button>
        </div>
        <h3>师席</h3>
        <p class="lede">{{ game.profile?.school?.seat?.note || '还没在师席拜过。' }} 这不是称谓，不挂到名字上，也不进引路。</p>
        <h3>称谓</h3>
        <p v-if="game.profile.bondName" class="lede">同行的人：{{ game.profile.bondName }}</p>
        <p class="lede">挂在地图名字上面。旁边的人也能看见。不加攻击、防御、生命或速度。</p>
        <div v-for="row in game.profile.titles ?? []" :key="row.id" class="item" :class="{ on: row.on }">
          <span>{{ row.name }}<small>{{ row.need }}</small></span>
          <button v-if="row.on" class="btn light" @click="game.act('/api/title', { id: '' })">卸下</button>
          <button v-else class="btn" :disabled="!row.open" @click="game.act('/api/title', { id: row.id })">{{ row.open ? '挂上' : '未解锁' }}</button>
        </div>
      </template>
    </div>

    <div v-if="game.panel === 'bag' && picked" class="detail">
      <div class="item-main">
        <IconMedal :src="itemIcon(picked.templateId)" />
        <div>
          <b :class="qualityClass(picked.quality)">{{ picked.name }}</b>
          <small>{{ picked.desc }}</small>
          <small v-for="line in picked.lines ?? []" :key="line.stat + line.name">{{ formatDelta(line.stat, line.name, line.value) }}</small>
          <small v-if="picked.sell > 0">商人收购 {{ picked.sell }} 金币</small>
          <small v-if="picked.kind === 'equipment'" class="temper-line">
            淬炼 {{ picked.temper || 0 }}/{{ picked.temperMax || 6 }}
            <template v-if="(picked.temper || 0) < (picked.temperMax || 6)"> · 火砂 ×{{ picked.temperGrit }}（身上 {{ ownedCount('temper_grit') }}）· {{ picked.temperGold }} 金币 · 大约 {{ picked.temperChance }}%</template>
            <template v-else> · 已经淬满</template>
          </small>
          <small v-if="weaponShift" class="shift">{{ weaponShift }}</small>
          <small v-for="row in compareRows" :key="row.stat" :class="row.up ? 'up' : 'down'">对比身上 {{ row.text }}</small>
        </div>
      </div>
      <div class="row">
        <button v-if="picked.kind === 'equipment' && (picked.temper || 0) < (picked.temperMax || 6) && picked.location !== 'bank'" class="btn lantern" @click="game.act('/api/temper', { itemId: picked.id })">淬炼</button>
        <button v-if="picked.kind === 'equipment' && picked.location !== 'equipped'" class="btn" @click="game.act('/api/equip', { itemId: picked.id })">装备</button>
        <button v-if="picked.location === 'equipped'" class="btn light" @click="game.act('/api/unequip', { slot: picked.slot }).then(() => pickedId = null)">卸下</button>
        <button v-if="picked.kind === 'consumable' && picked.location === 'bag'" class="btn" @click="game.act('/api/use', { itemId: picked.id })">使用</button>
        <button v-if="picked.location === 'bag' && !picked.bound" class="btn light" @click="storeItem('deposit')">存进{{ shelfLabel }}</button>
        <button v-if="picked.location === 'bank'" class="btn" @click="storeItem('withdraw')">取出</button>
        <button v-for="row in shelfRows.filter((row) => row.id !== itemShelf(picked))" v-show="picked.location === 'bank'" :key="row.id" class="btn light" @click="storeItem('shift', row.id)">挪到{{ row.name }}</button>
        <button v-if="picked.location === 'bag' && !picked.bound && picked.sell > 0" class="btn light" @click="game.act('/api/shop/sell', { itemId: picked.id, count: 1 })">卖 1 个</button>
      </div>
    </div>

    <div v-else-if="game.panel === 'pets' && pickedPet" class="detail">
      <div class="deploy-who">
        <ActorFigure class="detail-fig" :look="lookForPet(pickedPet.templateId)" />
        <div>
          <b>{{ pickedPet.name }} · Lv.{{ pickedPet.level }}/{{ pickedPet.levelCap }}</b>
          <small>{{ pickedPet.roleName }} · {{ pickedPet.battle }} · 派遣 {{ pickedPet.work }}</small>
          <small>长势 {{ Number(pickedPet.growth).toFixed(2) }} · 信赖 {{ pickedPet.loyalty }} · <em class="mood" :class="pickedPet.mood">{{ pickedPet.moodName }}</em> · 元息 {{ pickedPet.vigor }}/{{ pickedPet.vigorMax }}</small>
        </div>
      </div>
      <p>{{ pickedPet.desc }}</p>
      <div class="qbar light"><i :style="{ width: (pickedPet.expMax ? Math.min(100, (pickedPet.exp / pickedPet.expMax) * 100) : 0) + '%' }" /></div>
      <div v-if="pickedPet.roots?.length" class="roots">
        <div v-for="root in pickedPet.roots" :key="root.key" class="root-line">
          <span>{{ root.name }}</span>
          <i class="track"><b :style="{ width: Math.min(100, (root.value / 80) * 100) + '%' }" /></i>
          <em>{{ root.value }}</em>
        </div>
      </div>
      <small v-if="pickedPet.panel">生命 {{ pickedPet.panel.hp }} · 爪击 {{ pickedPet.panel.atk }} · 甲 {{ pickedPet.panel.def }} · 灵息 {{ pickedPet.panel.spell }} · 身法 {{ pickedPet.panel.speed }}</small>
      <div class="skill-pills">
        <em v-for="skill in pickedPet.skills" :key="skill.id" :title="skill.desc">{{ skill.name }}</em>
        <em v-if="!pickedPet.skills?.length">还没有兽技</em>
      </div>
      <div class="row">
        <template v-if="pickedPet.role === 'beast'">
          <button v-if="!pickedPet.deployed" class="btn lantern" :disabled="pickedPet.busy || pickedPet.vigor < 1 || pickedPet.loyalty < 15" @click="game.act('/api/pets/deploy', { petId: pickedPet.id })">出战</button>
          <button v-else class="btn light" @click="game.act('/api/pets/rest', { petId: pickedPet.id })">休息</button>
        </template>
        <button v-if="!pickedPet.active" class="btn" :disabled="pickedPet.busy" @click="game.act('/api/pets/active', { petId: pickedPet.id })">携带</button>
        <button v-else class="btn light" @click="game.act('/api/pets/active', { petId: null })">卸下光环</button>
        <button class="btn" :disabled="!bagOf('beast_grain')" @click="bagOf('beast_grain') && game.act('/api/pets/feed', { petId: pickedPet.id, itemId: bagOf('beast_grain').id })">喂干粮</button>
        <button class="btn" :disabled="!bagOf('vigor_fruit')" @click="bagOf('vigor_fruit') && game.act('/api/pets/feed', { petId: pickedPet.id, itemId: bagOf('vigor_fruit').id })">喂元息果</button>
        <button v-if="pickedPet.role === 'beast'" class="btn" :disabled="!bagOf('beast_seal') || pickedPet.skills.length >= pickedPet.slots" @click="bagOf('beast_seal') && game.act('/api/pets/teach', { petId: pickedPet.id, itemId: bagOf('beast_seal').id })">刻印</button>
      </div>
      <p v-if="pickedPet.role === 'beast'" class="hint">打完一场元息 -1。信赖低于 40 会犹豫，低于 15 不肯出战。喂干粮或元息果会立刻写回。</p>
      <div v-if="pickedPet.role === 'beast' && slips.length" class="slip-row">
        <select v-if="pickedPet.skills.length >= pickedPet.slots" v-model="coverSkill">
          <option value="">栏满了，覆掉哪一招</option>
          <option v-for="skill in pickedPet.skills" :key="skill.id" :value="skill.id">{{ skill.name }}</option>
        </select>
        <button
          v-for="slip in slips"
          :key="slip.id"
          class="btn"
          :disabled="pickedPet.skills.length >= pickedPet.slots && !coverSkill"
          @click="game.act('/api/pets/teach', { petId: pickedPet.id, itemId: slip.id, cover: coverSkill })"
        >{{ slip.skillName }} ×{{ slip.count }}</button>
      </div>
      <div v-if="pickedPet.role === 'beast' && fuseChoices.length" class="slip-row">
        <select v-model="fuseOffer">
          <option value="">合灵：献上一只召唤兽</option>
          <option v-for="pet in fuseChoices" :key="pet.id" :value="pet.id">{{ pet.name }} · 长势 {{ Number(pet.growth).toFixed(2) }}</option>
        </select>
        <button class="btn lantern" :disabled="!fuseOffer" @click="game.act('/api/pets/fuse', { keepId: pickedPet.id, offerId: fuseOffer }).then(() => { fuseOffer = '' }).catch(() => {})">合灵</button>
      </div>
    </div>

    <div v-else-if="game.panel === 'dispatch' && game.profile.pets.length" class="detail">
      <b v-if="pickedPet">{{ pickedPet.name }} · {{ pickedNode?.name }} · {{ pickedDuration?.name }}</b>
      <b v-else>先点一只灵伴</b>
      <div class="row">
        <button class="btn lantern" :disabled="!pickedPet" @click="game.act('/api/dispatches', { petId: pickedId, nodeId, durationId }).then(() => pickedId = null)">出发</button>
      </div>
    </div>

    <div v-else-if="game.panel === 'craft' && pickedRecipe" class="detail">
      <div class="item-main">
        <IconMedal :src="itemIcon(pickedRecipe.output.itemId)" />
        <div>
          <b>{{ pickedRecipe.name }}</b>
          <small>{{ pickedRecipe.life === 'cook' ? '料理' : '制造' }} {{ pickedRecipe.skill }} 级 · 花费 {{ pickedRecipe.gold }} 金币 · {{ craftReady(pickedRecipe) || '材料齐了' }}</small>
        </div>
      </div>
      <div class="row">
        <button class="btn lantern" :disabled="!!craftReady(pickedRecipe)" @click="makeRecipe(pickedRecipe)">{{ craftReady(pickedRecipe) || '制作' }}</button>
      </div>
    </div>

    <div v-else-if="game.panel === 'info' && infoTab === 'skill'" class="detail">
      <div class="skill-bar">
        <button v-for="(skill, index) in barSkills" :key="index" type="button" :class="{ on: skillSlot === index }" @click="skillSlot = index">
          <small>{{ index + 1 }}</small>
          <b>{{ skill?.name ?? '空' }}</b>
          <small v-if="skill && studied(skill.id)">已温习</small>
        </button>
      </div>
      <small v-if="barSkills[skillSlot]">{{ barSkills[skillSlot].desc }} · {{ skillNote(barSkills[skillSlot]) }}</small>
    </div>

    <div v-else-if="game.panel === 'market' && marketTab === 'sell' && picked" class="detail">
      <div class="row">
        <label class="field"><span>{{ picked.name }} · 数量</span><input v-model.number="count" type="number" min="1" :max="picked.count" /></label>
        <label class="field"><span>整单价格</span><input v-model.number="price" type="number" min="1" /></label>
        <button class="btn lantern" @click="game.act('/api/market/list', { itemId: picked.id, count, price }).then(() => { pickedId = null; loadSide() })">上架</button>
        <small>买家支付 {{ listTax.total }}，旅税 {{ listTax.tax }}，你到手 {{ listTax.net }}。{{ priceHint }}</small>
      </div>
    </div>
  </section>
  </Transition>
</template>
