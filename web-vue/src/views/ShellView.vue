<script setup lang="ts">
/** 冒险主界面：状态栏、附近名册、场景与战斗切换、对话、快捷键、任务引导和聊天。 */

import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { api } from '../api'
import ActorFigure from '../components/ActorFigure.vue'
import { lookForMonster, lookForNpc, lookForTraveler, paletteOf, sashOf } from '../game/look'
import { nearestPacks } from '../game/crowd'
import { syncAmbience } from '../game/ambience'
import { seasonVeil } from '../game/veil'
import { describeQuest, questTracks } from '../game/guide'
import { useDropFlash } from '../game/motion'
import { closestSpot, focusReach, nodeFocus, npcAction, npcFocus, npcHint, npcMark, portalFocus } from '../game/npc'
import AssistantView from '../components/AssistantView.vue'
import BattleBoard from '../components/BattleBoard.vue'
import Panels from '../components/Panels.vue'
import PrimerCard from '../components/PrimerCard.vue'
import SceneBoard from '../components/SceneBoard.vue'
import { useGame } from '../stores/game'

/** 共享游戏状态仓库，组件通过它读取服务端数据和提交操作。 */
const game = useGame()
/** 主界面快捷菜单的展开状态。 */
const menu = ref(false)
/** 日程条上的抛竿倒计时。只用来显示，冷却由服务器拒绝。 */
const clock = ref(Date.now())
let dayTimer = 0
/** 操作帮助的显示状态。 */
const help = ref(false)
/** 当前待发送的聊天文本。 */
const draft = ref('')
/** 底栏正在看的频道。系统和传闻只读。 */
const channelView = ref<'map' | 'world' | 'party' | 'guild' | 'friend' | 'rumor' | 'system'>('map')
const channelTabs = [
  ['map', '当前'],
  ['world', '世界'],
  ['party', '队伍'],
  ['guild', '公会'],
  ['friend', '私聊'],
  ['rumor', '传闻'],
  ['system', '系统'],
] as const
/** 附近名册当前显示 NPC、怪物或其他玩家。 */
const rosterTab = ref<'people' | 'mobs' | 'players'>('people')

/** 服务器推送的自身战斗快照，缺失时部分视图使用档案坐标。 */
const self = computed(() => game.snap?.self)
/** 优先使用实时快照中的地图，再回退到持久化角色档案。 */
const mapId = computed(() => game.snap?.mapId || game.profile?.mapId || '')
/** 当前地图模板，提供尺寸、背景、资源点与传送门配置。 */
const map = computed(() => game.config?.maps?.find((item: { id: string }) => item.id === mapId.value))
/** 角色当前主战灵伴，用于主界面头像与状态显示。 */
const deployedBeast = computed(() => game.profile?.pets?.find((item: { deployed?: boolean }) => item.deployed) ?? null)
const auraPet = computed(() => game.profile?.pets?.find((item: { active: boolean }) => item.active) ?? null)
/** 将自身当前生命换算成血条显示百分比。 */
const hpPct = computed(() => (self.value ? Math.max(0, (self.value.hp / self.value.maxHp) * 100) : 0))
/** 将自身当前法力换算成法力条显示百分比。 */
const mpPct = computed(() => (self.value ? Math.max(0, (self.value.mp / self.value.maxMp) * 100) : 0))
/** 角色经验相对于升级需求的进度条百分比。 */
const expPct = computed(() => (game.profile ? Math.max(0, (game.profile.exp / game.profile.expMax) * 100) : 0))
/** 自己掉血时，顶栏血条亮一下。 */
const hpHurt = useDropFlash(() => Number(self.value?.hp))
/** 技能栏刚按下去的槽位，只负责出手那一下脉冲。 */
const castKey = ref('')
let castTimer = 0

function whole(value: unknown) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.round(n) : 0
}

function castSkill(slot: number | 'pet') {
  castKey.value = String(slot)
  window.clearTimeout(castTimer)
  castTimer = window.setTimeout(() => {
    castKey.value = ''
  }, 420)
  const cooling = slot !== 'pet' && (skills.value[slot - 1]?.left ?? 0) > 0
  if (!cooling) game.noteCast()
  game.send({ type: 'skill', slot })
}

/** NPC 名称、位置、对话和服务入口的配置清单。 */
const npcs = computed(() => (game.config?.npcs ?? []).filter((npc: { mapId: string }) => npc.mapId === mapId.value))
/** 按任务状态排序后的当前地图 NPC 名册。 */
const people = computed(() => {
  const rank: Record<string, number> = { turnin: 0, talk: 1, offer: 2, progress: 3, '': 4 }
  return [...npcs.value].sort((a: { id: string; name: string }, b: { id: string; name: string }) => (rank[npcMark(a, game.profile)] ?? 4) - (rank[npcMark(b, game.profile)] ?? 4))
})
/** 地图资源点或世界地图固定岛屿坐标，具体形状由所在组件定义。 */
const nodes = computed(() => map.value?.nodes ?? [])
/** 当前地图可通往其他地图的传送门列表。 */
const portals = computed(() => map.value?.portals ?? [])
/** 当前角色档案或快照视图，用于派生面板与位置状态。 */
const who = computed(() => game.snap?.self ?? { x: game.profile?.x ?? 0, y: game.profile?.y ?? 0 })
/** 当前分线快照中仍存活的怪物实例，供聚合、选择和任务引导使用。 */
const monsters = computed(() => (game.snap?.entities ?? []).filter((entity: { kind: string; alive: boolean; seam?: boolean; mapId?: string }) => entity.kind === 'monster' && entity.alive && !entity.seam && (!entity.mapId || entity.mapId === mapId.value)))
/** 按模板聚合的附近怪物，使用最近实例作为操作目标。 */
const packs = computed(() => nearestPacks(monsters.value, who.value))
/** 当前分线快照中其他玩家的显示列表。 */
const players = computed(() => (game.snap?.entities ?? []).filter((entity: { kind: string; seam?: boolean; mapId?: string }) => entity.kind === 'player' && !entity.seam && (!entity.mapId || entity.mapId === mapId.value)))
const dyeRows = computed(() => (game.config?.dyes ?? game.profile?.dyes ?? []) as { id?: string; coat?: string; trim?: string; hair?: string }[])
const sashRows = computed(() => (game.config?.sashes ?? game.profile?.sashes ?? []) as { id?: string; color?: string }[])
function travelerLook(player: { id?: string; templateId?: string; dye?: string; sash?: string }) {
  return lookForTraveler(player.id || '', player.templateId, paletteOf(player.dye, dyeRows.value), sashOf(player.sash, sashRows.value))
}
/** 主界面显示的当前任务进度摘要。 */
const questLine = computed(() => describeQuest(game.profile?.quests ?? []))
/** 右侧追踪的几条任务。点一条就按那一条走。 */
const tracked = computed(() => questTracks(game.profile?.quests ?? [], game.pinnedQuest))
/** 可快捷使用的背包恢复道具，具体效果仍由服务器结算。 */
const quickItems = computed(() => {
  const bag = (game.profile?.bag ?? []).filter((item: { kind: string }) => item.kind === 'consumable')
  const order = ['potion_hp', 'potion_hp2', 'bread', 'potion_mp', 'food_atk', 'food_def']
  const picked = []
  for (const id of order) {
    const item = bag.find((row: { templateId: string }) => row.templateId === id)
    if (item) picked.push(item)
  }
  return picked.slice(0, 2)
})
/** 按当前频道收一收。系统和传闻不进发送。 */
function lineIn(channel: string, view: string) {
  if (view === 'world') return channel === 'world'
  if (view === 'guild') return channel.startsWith('guild')
  if (view === 'party') return channel.startsWith('party')
  if (view === 'friend') return channel.startsWith('dm')
  return channel === 'map' || channel.startsWith('map')
}
const talkRows = computed(() => {
  const view = channelView.value
  if (view === 'system') {
    return game.log.slice(0, 12).map((text: string, index: number) => ({ key: `s-${index}`, tag: '系统', name: '', text, kind: 'system' }))
  }
  if (view === 'rumor') {
    return [...(game.news ?? [])].slice(-12).reverse().map((item: { t: number; text: string }, index: number) => ({ key: `n-${item.t}-${index}`, tag: '传闻', name: '', text: item.text, kind: 'rumor' }))
  }
  return game.chat.filter((line) => lineIn(line.channel, view)).slice(-16).reverse().map((line, index) => ({
    key: `${line.t}-${index}`,
    tag: channelTag(line.channel),
    name: line.name,
    text: line.text,
    kind: view,
  }))
})
const talkQuiet = computed(() => channelView.value === 'system' || channelView.value === 'rumor' || (channelView.value === 'friend' && !game.whisperName))
const talkHint = computed(() => {
  if (channelView.value === 'system') return '系统记录只看不发'
  if (channelView.value === 'rumor') return '传闻只看不发'
  if (channelView.value === 'friend' && !game.whisperName) return '先在好友里点私聊'
  if (channelView.value === 'friend') return `对 ${game.whisperName} 说`
  if (channelView.value === 'guild' && !game.profile?.guild) return '先加入公会'
  if (channelView.value === 'party') return '队伍里说一句'
  return '说点什么'
})
/** 当前在提示范围内最近的 NPC、资源点或传送门。 */
const near = computed(() => {
  const spots = [
    ...npcs.value.map((npc: { id: string; name: string; x: number; y: number }) => ({
      focus: npcFocus(npc.id),
      x: npc.x,
      y: npc.y,
      notice: focusReach(npcFocus(npc.id)) + 48,
      prompt: nearPrompt(npc),
    })),
    ...nodes.value.map((node: { id: string; name: string; x: number; y: number }) => ({
      focus: nodeFocus(node.id),
      x: node.x,
      y: node.y,
      notice: focusReach(nodeFocus(node.id)) + 48,
      prompt: `采集${node.name}`,
    })),
    ...portals.value.map((portal: { x: number; y: number; label: string }) => ({
      focus: portalFocus(portal.x, portal.y),
      x: portal.x,
      y: portal.y,
      notice: focusReach(portalFocus(portal.x, portal.y)) + 48,
      prompt: `前往${portal.label}`,
    })),
  ]
  return closestSpot(spots, who.value.x, who.value.y)
})
/** NPC 对话中结构化的任务话题，兼容没有 topics 的旧响应。 */
const dialogTopics = computed(() => (Array.isArray(game.dialog?.topics) ? game.dialog.topics : []))
/** NPC 对话中的商店、制造等功能入口。 */
const dialogServices = computed(() => (game.dialog?.actions ?? []).filter((action: { id: string }) => String(action.id).startsWith('open:')))
const dialogGifts = computed(() => (game.dialog?.actions ?? []).filter((action: { id: string }) => action.id === 'gift'))
/** 当前可通过数字键选择的任务和服务操作。 */
const dialogChoices = computed(() => {
  const quests = dialogTopics.value.filter((topic: { kind: string }) => topic.kind === 'turnin' || topic.kind === 'accept')
  return [...quests, ...dialogGifts.value, ...dialogServices.value]
})
/** 判断对话是否包含可接取或可交付任务，决定默认按钮提示。 */
const hasQuestChoice = computed(() => dialogTopics.value.some((topic: { kind: string }) => topic.kind === 'turnin' || topic.kind === 'accept'))
/** 当前对话的造型，和地图上是同一套颜色和部件。 */
const bust = computed(() => {
  const id = String(game.dialog?.npcId || '')
  const row = (game.config?.npcs ?? []).find((npc: { id: string }) => npc.id === id)
  return lookForNpc(id, row?.title || game.dialog?.title || '', row?.panels ?? [])
})
/** 天气还要多久换，以及下一候的名字。时间用服务器给的截止点。 */
const weatherSoon = computed(() => {
  const until = Number(game.profile?.weatherUntil)
  if (!Number.isFinite(until)) return ''
  const left = until - Date.now()
  if (left <= 0) return '即将转换'
  const min = Math.max(1, Math.ceil(left / 60000))
  const next = game.profile?.weatherNext ? `转${game.profile.weatherNext}` : '转换'
  return `约 ${min} 分钟后${next}`
})

watch(
  () => [game.ambience, game.profile?.weather?.id, game.profile?.period] as const,
  () => {
    syncAmbience(Boolean(game.ambience), String(game.profile?.weather?.id || 'clear'), String(game.profile?.period || 'day'))
  },
  { immediate: true },
)

/** 时段和天气只染界面，不改地图或战斗。 */
const atmoClass = computed(() => {
  const period = String(game.profile?.period || 'day')
  const sky = String(game.profile?.weather?.id || 'clear')
  return ['atmo-' + period, sky === 'clear' ? '' : 'sky-' + sky]
})

/** 武器技能与灵伴技能模板，客户端只选择技能 ID。 */
const skills = computed(() => {
  const loadout: string[] = game.profile?.loadout ?? []
  const all = game.config?.skills ?? []
  return loadout.map((id: string, index: number) => {
    const skill = all.find((item: { id: string; cooldown?: number }) => item.id === id)
    const left = game.snap?.cooldowns?.[id] ?? 0
    const max = Number(skill?.cooldown) || 0
    const ratio = max > 0 ? Math.max(0, Math.min(1, left / max)) : (left > 0 ? 1 : 0)
    return { index: index + 1, name: skill?.name ?? '技能', left, ratio, mp: skill?.mp ?? 0, desc: skill?.desc ?? '' }
  })
})

/** 主界面功能菜单的 ID、图标和显示名称清单。 */
const panels = [
  ['quest', '任务'],
  ['album', '图鉴'],
  ['bag', '道具'],
  ['pets', '灵兽'],
  ['dispatch', '派遣'],
  ['craft', '制造'],
  ['market', '跳市'],
  ['shop', '商店'],
  ['guild', '公会'],
  ['mount', '坐骑'],
  ['dye', '染色'],
  ['looks', '衣橱'],
  ['cast', '抛竿'],
  ['pinch', '采露'],
  ['tea', '茶席'],
  ['lamp', '河灯'],
  ['lane', '巷里'],
  ['yard', '院落'],
  ['niche', '龛前'],
  ['bed', '西圃'],
  ['hall', '东塾'],
  ['stove', '南灶'],
  ['crib', '槽棚'],
  ['mill', '磨坊'],
  ['loom', '绣棚'],
  ['kiln', '窑棚'],
  ['ridge', '北坪'],
  ['school', '师席'],
  ['kite', '鸢场'],
  ['star', '星台'],
  ['wine', '酒肆'],
  ['fan', '扇庄'],
  ['flora', '花铺'],
  ['parasol', '伞铺'],
  ['pastry', '糕饼铺'],
  ['sugar', '糖画摊'],
  ['knot', '彩结摊'],
  ['merit', '功绩'],
  ['trail', '引路'],
  ['dungeon', '遗迹'],
  ['party', '队伍'],
  ['social', '好友'],
  ['slate', '名帖'],
  ['info', '角色'],
  ['travel', '地图'],
  ['stall', '摆摊'],
  ['trade', '交易'],
] as const

/** 主界面优先显示的交互或状态提示。 */
const notice = computed(() => {
  const lines = (game.news ?? []).map((item: { text: string }) => item.text)
  if (!lines.length) return '浮岛旅团：点地图上的地名走路，点右边的「对话」或「战斗」。红字是通往别的地图的路。'
  return lines.join('　　')
})

/** 判断当前是否正在执行移动意图，用于状态与按钮提示。 */
const moving = computed(() => {
  if (game.intent?.kind === 'fight') return '正在靠近目标'
  if (game.intent?.kind === 'capture') return '正在靠近，准备契约'
  if (game.intent?.kind === 'snare') return '正在靠近，准备野捕'
  if (game.intent?.kind === 'move' && game.intent.act === 'interact') return '正在走过去'
  if (game.intent?.kind === 'move') return '赶路中'
  return ''
})

/** 切换指定功能面板，并关闭快捷菜单。 */
function toggle(id: string) {
  game.panel = game.panel === id ? '' : id
  menu.value = false
}

/** 把怪物角色分类转成列表里的首领、精英或稀有标记。 */
function roleName(role: string) {
  if (role === 'boss') return '首领'
  if (role === 'elite') return '精英'
  if (role === 'world') return '稀有'
  return ''
}

/** 从怪物模板查询等级，供附近名册显示。 */
function mobLevel(templateId: string) {
  return game.config?.monsters?.find((item: { id: string }) => item.id === templateId)?.level
}

/** 名册上的怪物和地图用同一种主色。 */
function mobTint(templateId: string) {
  return game.config?.monsters?.find((item: { id: string; tint?: string }) => item.id === templateId)?.tint as string | undefined
}

/** 选中聊天呼叫对象并切换到当前地图频道。 */
function call(name: string) {
  game.callName = name
  pickChannel('map')
}

function pickChannel(id: 'map' | 'world' | 'party' | 'guild' | 'friend' | 'rumor' | 'system') {
  channelView.value = id
  if (id === 'friend') {
    if (!game.whisperName) return
    game.chatChannel = `friend:${game.whisperName}`
    void loadChannel(game.chatChannel)
    return
  }
  if (id === 'map' || id === 'world' || id === 'party' || id === 'guild') {
    game.chatChannel = id
    void loadChannel(id)
  }
}

watch(() => game.whisperTick, () => {
  if (!game.whisperName) return
  pickChannel('friend')
})

/** 把世界、地图或公会频道转换为界面频道标签。 */
function channelTag(channel: string) {
  if (channel === 'world') return '世界'
  if (channel?.startsWith('guild')) return '公会'
  if (channel === 'party' || channel?.startsWith('party')) return '队伍'
  if (channel?.startsWith('dm') || channel?.startsWith('friend')) return '私聊'
  return '区域'
}

/** 把金币收成读得清的数字。 */
function goldText(value: number) {
  return Math.floor(Number(value) || 0).toLocaleString('zh-CN')
}

/** 读取频道历史并合并到本地消息列表，按时间、名字与内容去重。 */
async function loadChannel(channel: string) {
  try {
    const data = await api<{ messages: { player_name: string; text: string; created_at: number; channel?: string }[] }>(`/api/chat?channel=${encodeURIComponent(channel)}`)
    const tag = channel === 'world' ? 'world' : channel === 'guild' ? 'guild:' : channel === 'party' ? 'party:' : channel.startsWith('friend:') ? 'dm:' : 'map:'
    for (const item of data.messages) {
      const exists = game.chat.some((line) => line.t === item.created_at && line.text === item.text && line.name === item.player_name)
      if (!exists) game.chat.push({ name: item.player_name, text: item.text, t: item.created_at, channel: item.channel || tag })
    }
    game.chat = game.chat.slice(-80)
  } catch {
    /* 没进世界时频道会失败，输入时再提示。 */
  }
}

/** 提交当前聊天文本和频道，可加入已选对象的呼叫前缀。 */
function sendChat() {
  if (talkQuiet.value) return
  const text = draft.value.trim()
  if (!text) return
  const channel = channelView.value === 'friend' ? `friend:${game.whisperName}` : game.chatChannel
  const body = channelView.value === 'friend' || !game.callName ? text : `对${game.callName}：${text}`
  game.send({ type: 'chat', channel, text: body })
  draft.value = ''
}

/** 复用 NPC 任务状态规则，生成主界面名册标记。 */
function regardLine(id: string) {
  const row = (game.profile?.regards ?? []).find((item: { id: string; n?: number; tierName?: string; cap?: number }) => item.id === id)
  if (!row?.n) return ''
  return `${row.tierName} ${row.n}/${row.cap}`
}

function mark(npc: { id: string; name: string }) {
  return npcMark(npc, game.profile)
}

/** 按附近 NPC 的任务状态生成交谈、接取或交差提示。 */
function nearPrompt(npc: { id: string; name: string }) {
  const state = mark(npc)
  if (state === 'turnin') return `和${npc.name}交差`
  if (state === 'offer') return `向${npc.name}接任务`
  if (state === 'progress') return `问问${npc.name}`
  return `和${npc.name}说话`
}

/** 为最多九个对话选项生成数字快捷键编号。 */
function choiceNo(id: string) {
  const index = dialogChoices.value.findIndex((item: { id: string }) => item.id === id)
  return index >= 0 && index < 9 ? index + 1 : 0
}

/** 将任务对话话题分类转换成中文状态标签。 */
function topicKind(kind: string) {
  if (kind === 'turnin') return '可以交差'
  if (kind === 'accept') return '可以接受'
  return '进行中'
}

/** 提交接取、交付或服务选项，按服务器响应更新对话和功能面板。 */
async function chooseDialog(actionId: string) {
  const npcId = game.dialog?.npcId
  if (!npcId || !actionId) return
  try {
    const result = await game.act('/api/dialog', { npcId, action: actionId })
    game.dialog = result.dialog ?? null
    if (result.open) game.panel = result.open
  } catch {
    /* 失败原因已经在 toast 里。 */
  }
}

/** 把最近对象转换成移动加精确互动意图，没有目标时显示提示。 */
function interactNear() {
  const spot = near.value
  if (!spot) {
    game.toast('附近没有可以互动的东西')
    return
  }
  game.go(spot.x, spot.y, 'interact', spot.focus)
}

/** 处理快捷键并跳过输入框，避免打字时误触技能和互动。 */
function onKey(ev: KeyboardEvent) {
  const tag = (ev.target as HTMLElement | null)?.tagName?.toLowerCase() ?? ''
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    if (ev.key === 'Escape') (ev.target as HTMLElement).blur()
    return
  }
  if (ev.key === 'Escape') {
    game.panel = ''
    game.dialog = null
    help.value = false
    menu.value = false
    return
  }
  if (game.dialog) {
    if (ev.key === 'Enter') {
      const first = dialogChoices.value.find((item: { id: string; kind?: string }) => item.kind === 'turnin' || item.kind === 'accept')
      if (first) {
        ev.preventDefault()
        void chooseDialog(first.id)
      }
      return
    }
    if (ev.key >= '1' && ev.key <= '9') {
      const choice = dialogChoices.value[Number(ev.key) - 1]
      if (choice) {
        ev.preventDefault()
        void chooseDialog(choice.id)
      }
      return
    }
    return
  }
  if (ev.key.toLowerCase() === 'e') {
    ev.preventDefault()
    interactNear()
    return
  }
  if (ev.key.toLowerCase() === 'g') {
    ev.preventDefault()
    game.guard()
    return
  }
  if (ev.key >= '1' && ev.key <= '4') {
    ev.preventDefault()
    castSkill(Number(ev.key))
  }
  if (ev.key.toLowerCase() === 'f') castSkill('pet')
}

/** 已有攻击目标时从地图标题切换回战斗视图。 */
function onMapName() {
  if (self.value?.targetId) game.view = 'battle'
}

/** 按一条任务走。不传标识时跟当前主步骤。 */
function followQuest(questId?: string) {
  game.pursue(questId)
}

/** 优先走回星落镇的传送门，没有可用门时打开世界地图。 */
function goHome() {
  const doors = map.value?.portals ?? []
  const door = doors.find((portal: { to: string }) => portal.to === 'town_starfall') ?? doors[0]
  if (door) game.go(door.x, door.y, 'interact', portalFocus(door.x, door.y))
  else game.panel = 'travel'
}

watch(mapId, (id) => {
  const kind = game.config?.maps?.find((item: { id: string; kind?: string }) => item.id === id)?.kind
  rosterTab.value = kind === 'town' ? 'people' : 'mobs'
})

const dayDone = computed(() => (game.profile?.day?.goals ?? []).filter((goal: { done?: boolean }) => goal.done).length)
const castLabel = computed(() => {
  const until = Number(game.snap?.self?.castUntil || game.profile?.castUntil || 0)
  const left = Math.max(0, until - clock.value)
  if (left <= 0) return '抛竿 可抛'
  return `抛竿 ${Math.ceil(left / 1000)}秒`
})
const pinchLabel = computed(() => {
  const until = Number(game.snap?.self?.pinchUntil || game.profile?.pinchUntil || 0)
  const left = Math.max(0, until - clock.value)
  if (left <= 0) return '采露 可采'
  return `采露 ${Math.ceil(left / 1000)}秒`
})
const teaLabel = computed(() => {
  const left = Math.max(0, Number(game.profile?.tea?.until || 0) - clock.value)
  if (left <= 0) return '茶席'
  return `茶席 ${Math.ceil(left / 1000)}秒`
})
const lampLabel = computed(() => (game.profile?.lamp?.today ? '河灯 已放' : '河灯'))
const laneLabel = computed(() => (game.profile?.lane?.bird?.today ? '巷里' : '喂雀'))
const yardLabel = computed(() => (game.profile?.yard?.sweep?.today ? '院落' : '扫阶'))
const nicheLabel = computed(() => (game.profile?.niche?.scent?.today ? '龛前' : '上香'))
const bedLabel = computed(() => (game.profile?.bed?.soil?.today ? '西圃' : '培土'))
const hallLabel = computed(() => (game.profile?.hall?.ink?.today ? '东塾' : '研墨'))
const stoveLabel = computed(() => (game.profile?.stove?.wood?.today ? '南灶' : '添柴'))
const cribLabel = computed(() => (game.profile?.crib?.hay?.today ? '槽棚' : '添料'))
const millLabel = computed(() => (game.profile?.mill?.grind?.today ? '磨坊' : '推磨'))
const loomLabel = computed(() => (game.profile?.loom?.needle?.today ? '绣棚' : '穿针'))
const kilnLabel = computed(() => (game.profile?.kiln?.blank?.today ? '窑棚' : '揉坯'))
const ridgeLabel = computed(() => (game.profile?.ridge?.brew?.today ? '北坪' : '炼药'))
const schoolLabel = computed(() => (game.profile?.school?.seat?.done ? '师席' : '拜师'))
const kiteLabel = computed(() => (game.profile?.kite?.lift?.today ? '鸢场' : '起鸢'))
const starLabel = computed(() => (game.profile?.star?.gaze?.today ? '星台' : '望星'))
const wineLabel = computed(() => (game.profile?.wine?.warm?.today ? '酒肆' : '温酒'))
const fanLabel = computed(() => (game.profile?.fan?.spread?.today ? '扇庄' : '开扇'))
const floraLabel = computed(() => (game.profile?.flora?.arrange?.today ? '花铺' : '插花'))
const parasolLabel = computed(() => (game.profile?.parasol?.hoist?.today ? '伞铺' : '撑伞'))
const pastryLabel = computed(() => (game.profile?.pastry?.steam?.today ? '糕饼铺' : '蒸糕'))
const sugarLabel = computed(() => (game.profile?.sugar?.paint?.today ? '糖画摊' : '画糖'))
const knotLabel = computed(() => (game.profile?.knot?.braid?.today ? '彩结摊' : '编结'))
const veilName = computed(() => seasonVeil(game.profile?.veils, mapId.value, String(game.profile?.period || ''))?.name || '')
const trailLabel = computed(() => {
  const trail = game.profile?.trail
  if (!trail?.peerName) return trail?.incoming ? '引路 有请' : '引路 未结'
  if (!trail.said) return `路谊 可传`
  return `路谊 ${trail.bond}/${trail.bondMax}`
})

function greet(id: string) {
  void game.act('/api/emote', { id })
}

onMounted(() => {
  dayTimer = window.setInterval(() => {
    clock.value = Date.now()
  }, 1000)
  window.addEventListener('keydown', onKey)
  void api<{ news: { t: number; text: string }[] }>('/api/news').then((data) => {
    game.news = data.news
  }).catch(() => {})
  void loadChannel('map')
  void loadChannel('world')
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.clearTimeout(castTimer)
  window.clearInterval(dayTimer)
})
</script>

<template>
  <!-- 冒险主界面：状态栏、附近名册、场景与战斗切换、对话、快捷键、任务引导和聊天。 -->
  <Transition name="assist">
    <AssistantView v-if="game.mode === 'assistant'" />
  </Transition>
  <div class="desk" :class="[atmoClass, { tucked: game.mode === 'assistant' }]" :inert="game.mode === 'assistant'">
    <header class="mast">
      <img class="mark" src="/art/fi-ui-emblem.jpg?v=q2" alt="" />
      <b class="brand">浮岛旅团</b>
      <div class="menu">
        <button class="btn slim" @click="menu = !menu">功能</button>
        <div v-if="menu" class="menu-pop">
          <button v-for="[id, label] in panels" :key="id" @click="toggle(id)">{{ label }}</button>
        </div>
      </div>
      <button class="btn slim" @click="help = !help">帮助</button>
      <div class="ticker"><span>{{ notice }}</span></div>
      <div class="mast-user" v-if="game.profile">
        <button class="name-link" title="角色和技能" @click="game.panel = 'info'">{{ game.profile.name }}</button>
        <span>Lv.{{ game.profile.level }}</span>
        <span>{{ goldText(game.profile.gold) }} 金币</span>
        <button class="btn slim" @click="game.setMode('assistant')">助手</button>
        <button class="btn slim" @click="game.logout()">离开</button>
      </div>
    </header>

    <div class="mapbar">
      <div class="place">
        <button class="map-name" :title="self?.targetId ? '回到战斗画面' : map?.desc" @click="onMapName">
          {{ map?.name ?? '…' }}
          <small v-if="game.snap?.line">{{ game.snap.line }} 线</small>
        </button>
        <button v-if="map && map.kind !== 'town'" class="linkish home" @click="goHome">回城</button>
        <button v-if="self?.targetId && game.view === 'scene'" class="linkish" type="button" @click="game.view = 'battle'">返回战斗</button>
      </div>
      <div class="map-acts">
        <button v-if="questLine" class="quest-chip" title="点这里去交任务，或走到下一步" @click="followQuest()">{{ questLine }}</button>
        <button v-if="near && !game.dialog" class="near-act" title="按 E" @click="interactNear">{{ near.prompt }}</button>
        <span v-if="moving" class="moving">{{ moving }}</span>
      </div>
      <div class="vitals" :title="'生命 ' + whole(self?.hp) + '/' + whole(self?.maxHp) + '  法力 ' + whole(self?.mp) + '/' + whole(self?.maxMp) + '  经验 ' + whole(game.profile?.exp) + '/' + whole(game.profile?.expMax)">
        <span class="meter hp" :class="{ hurt: hpHurt }"><em>血</em><i><b :style="{ width: hpPct + '%' }" /></i><small>{{ whole(self?.hp) }}/{{ whole(self?.maxHp) }}</small></span>
        <span class="meter mp"><em>法</em><i><b :style="{ width: mpPct + '%' }" /></i><small>{{ whole(self?.mp) }}/{{ whole(self?.maxMp) }}</small></span>
        <span class="meter xp"><em>经</em><i><b :style="{ width: expPct + '%' }" /></i><small>{{ whole(game.profile?.exp) }}/{{ whole(game.profile?.expMax) }}</small></span>
      </div>
      <div class="map-meta">
        <span class="status">出战 {{ deployedBeast ? deployedBeast.name : '无' }}</span>
        <span class="status">光环 {{ auraPet ? auraPet.name : '无' }}</span>
        <span class="weather" :title="(game.profile?.weather?.desc || '') + (weatherSoon ? ' · ' + weatherSoon : '')">
          <i class="sky-orb" :class="game.profile?.period || 'day'" />
          {{ game.profile?.weather?.name }} · {{ game.profile?.periodName }}
          <small v-if="veilName"> · {{ veilName }}</small>
          <small v-if="weatherSoon">{{ weatherSoon }}</small>
        </span>
        <span class="conn" :class="{ warn: !game.connected }"><i />{{ game.displaced ? '已在其他窗口打开' : game.connected ? '在线' : '重连中' }}</span>
      </div>
    </div>

    <div class="play">
      <BattleBoard v-if="game.view === 'battle'" />
      <SceneBoard v-else />
      <aside class="roster">
        <div class="day-strip" aria-label="日程">
          <button type="button" :class="{ on: game.panel === 'slate' }" @click="toggle('slate')">小事 {{ dayDone }}/3</button>
          <button type="button" :class="{ on: game.panel === 'cast' }" @click="toggle('cast')">{{ castLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'pinch' }" @click="toggle('pinch')">{{ pinchLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'tea' }" @click="toggle('tea')">{{ teaLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'lamp' }" @click="toggle('lamp')">{{ lampLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'lane' }" @click="toggle('lane')">{{ laneLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'yard' }" @click="toggle('yard')">{{ yardLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'niche' }" @click="toggle('niche')">{{ nicheLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'bed' }" @click="toggle('bed')">{{ bedLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'hall' }" @click="toggle('hall')">{{ hallLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'stove' }" @click="toggle('stove')">{{ stoveLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'crib' }" @click="toggle('crib')">{{ cribLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'mill' }" @click="toggle('mill')">{{ millLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'loom' }" @click="toggle('loom')">{{ loomLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'kiln' }" @click="toggle('kiln')">{{ kilnLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'ridge' }" @click="toggle('ridge')">{{ ridgeLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'school' }" @click="toggle('school')">{{ schoolLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'kite' }" @click="toggle('kite')">{{ kiteLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'star' }" @click="toggle('star')">{{ starLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'wine' }" @click="toggle('wine')">{{ wineLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'fan' }" @click="toggle('fan')">{{ fanLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'flora' }" @click="toggle('flora')">{{ floraLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'parasol' }" @click="toggle('parasol')">{{ parasolLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'pastry' }" @click="toggle('pastry')">{{ pastryLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'sugar' }" @click="toggle('sugar')">{{ sugarLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'knot' }" @click="toggle('knot')">{{ knotLabel }}</button>
          <button type="button" :class="{ on: game.panel === 'trail' }" @click="toggle('trail')">{{ trailLabel }}</button>
        </div>
        <div v-if="tracked.length" class="quest-track">
          <b class="track-title">任务</b>
          <button v-for="row in tracked" :key="row.id" :class="[row.kind === 'main' ? 'main' : 'side', { ready: row.ready }]" @click="followQuest(row.id)">
            <b><em class="lane">{{ row.kind === 'main' ? '主线' : '支线' }}</em>{{ row.name }}</b>
            <small>{{ row.line }}</small>
            <i class="qtrack"><b :style="{ width: Math.round(row.ratio * 100) + '%' }" /></i>
          </button>
        </div>
        <div class="roster-tabs">
          <button :class="{ on: rosterTab === 'people' }" @click="rosterTab = 'people'">人物 {{ npcs.length + nodes.length }}</button>
          <button :class="{ on: rosterTab === 'mobs' }" @click="rosterTab = 'mobs'">怪物 {{ monsters.length }}</button>
          <button :class="{ on: rosterTab === 'players' }" @click="rosterTab = 'players'">旅人 {{ players.length }}</button>
        </div>
        <template v-if="rosterTab === 'people'">
          <p v-if="!npcs.length && !nodes.length" class="hint">这里没有可以对话的人。</p>
          <div v-for="npc in people" :key="npc.id" class="who">
            <ActorFigure class="roster-fig" :pip="false" :look="lookForNpc(npc.id, npc.title, npc.panels)" />
            <span>
              <b><i v-if="mark(npc) === 'turnin'" class="qmark">?</i><i v-else-if="mark(npc) === 'offer' || mark(npc) === 'talk'" class="qmark">!</i>{{ npc.name }}</b>
              <small>{{ npcHint(npc, game.profile) }}<template v-if="regardLine(npc.id)"> · {{ regardLine(npc.id) }}</template></small>
            </span>
            <button @click="game.go(npc.x, npc.y, 'interact', npcFocus(npc.id))">{{ npcAction(mark(npc)) }}</button>
          </div>
          <div v-for="node in nodes" :key="node.id" class="who">
            <span><b>{{ node.name }}</b><small>采集</small></span>
            <button @click="game.go(node.x, node.y, 'interact', nodeFocus(node.id))">采集</button>
          </div>
        </template>
        <template v-else-if="rosterTab === 'mobs'">
          <p v-if="!packs.length" class="hint">这片地方现在没有怪物。</p>
          <div v-for="pack in packs" :key="pack.templateId" class="who">
            <ActorFigure class="roster-fig" :pip="false" :look="lookForMonster(pack.templateId, pack.role, mobTint(pack.templateId))" />
            <span>
              <b>{{ pack.name }}<template v-if="pack.count > 1"> ×{{ pack.count }}</template></b>
              <small>{{ [roleName(pack.role || ''), (mobLevel(pack.templateId) ?? '?') + '级', pack.capturable ? '可契约' : ''].filter(Boolean).join(' · ') }}</small>
              <i v-if="pack.maxHp" class="hpbar"><b :style="{ width: Math.max(0, ((pack.hp ?? 0) / pack.maxHp) * 100) + '%' }" /></i>
            </span>
            <span class="acts">
              <button class="fight" @click="game.fight(pack.id)">战斗</button>
              <button v-if="pack.capturable" @click="game.capture(pack.id)">契约</button>
              <button v-if="pack.capturable" @click="game.snare(pack.id)">野捕</button>
            </span>
          </div>
        </template>
        <template v-else>
          <p v-if="!players.length" class="hint">旁边没有别的旅人。</p>
          <div v-for="player in players" :key="player.id" class="who">
            <ActorFigure class="roster-fig" :pip="false" :look="travelerLook(player)" />
            <span><b>{{ player.name }}</b><small v-if="player.title">{{ player.title }}</small></span>
            <button @click="call(player.name)">交谈</button>
            <button @click="game.act('/api/party/invite', { name: player.name })">组队</button>
          </div>
        </template>
      </aside>

      <Transition name="fade">
        <button v-if="game.panel" class="scrim" aria-label="关闭窗口" @click="game.panel = ''" />
      </Transition>
      <Transition name="sheet">
      <div v-if="game.dialog" class="dialog stage" role="dialog" :aria-label="game.dialog.name">
        <aside class="bust">
          <div class="bust-frame" :style="{ '--wash': bust.coat }">
            <ActorFigure :look="bust" />
          </div>
          <b class="bust-name">{{ game.dialog.name }}</b>
          <small>{{ game.dialog.title }}</small>
          <small v-if="game.dialog.regard" class="regard">{{ game.dialog.regard.tierName }} {{ game.dialog.regard.n }}/{{ game.dialog.regard.cap }}</small>
        </aside>
        <div class="dialog-col">
          <header>
            <b>对话</b>
            <button class="btn slim" type="button" @click="game.dialog = null">离开</button>
          </header>
          <div class="dialog-body">
            <p class="say">{{ game.dialog.text }}</p>
            <p v-if="game.dialog.regard" class="regard">{{ game.dialog.regard.tierName }} {{ game.dialog.regard.n }}/{{ game.dialog.regard.cap }}<template v-if="game.dialog.regard.likedName"> · 爱收{{ game.dialog.regard.likedName }}</template></p>
            <template v-if="Array.isArray(game.dialog.topics)">
              <article v-for="topic in dialogTopics" :key="topic.id" class="topic" :class="topic.kind === 'progress' ? 'pending' : topic.kind">
                <div>
                  <b>
                    {{ topic.name }}
                    <small>{{ topicKind(topic.kind) }}</small>
                  </b>
                  <p>{{ topic.desc }}</p>
                  <p v-if="topic.detail" class="hint">{{ topic.detail }}</p>
                  <p v-if="topic.reward" class="reward">{{ topic.kind === 'progress' ? '做完可得 ' : '奖励 ' }}{{ topic.reward }}</p>
                </div>
              </article>
              <div class="talk-choices">
                <button v-for="topic in dialogTopics.filter((item) => item.kind !== 'progress')" :key="'c' + topic.id" class="talk-choice" :class="{ lantern: topic.kind === 'turnin' }" type="button" @click="chooseDialog(topic.id)">
                  <em v-if="choiceNo(topic.id)" class="key">{{ choiceNo(topic.id) }}</em>
                  <span>{{ topic.kind === 'turnin' ? '交付' : '接受' }} · {{ topic.name }}</span>
                </button>
                <button v-for="action in dialogGifts" :key="action.id" class="talk-choice" type="button" @click="chooseDialog(action.id)">
                  <em v-if="choiceNo(action.id)" class="key">{{ choiceNo(action.id) }}</em>
                  <span>{{ action.label }}</span>
                </button>
                <button v-for="action in dialogServices" :key="action.id" class="talk-choice" type="button" @click="chooseDialog(action.id)">
                  <em v-if="choiceNo(action.id)" class="key">{{ choiceNo(action.id) }}</em>
                  <span>{{ action.label }}</span>
                </button>
                <button class="talk-choice leave" type="button" @click="game.dialog = null"><span>离开</span></button>
              </div>
              <p v-if="hasQuestChoice" class="hint">数字键选上面的事，Enter 交付或接受，Esc 离开。</p>
              <p v-else-if="dialogServices.length" class="hint">数字键打开功能，Esc 离开。</p>
            </template>
            <div v-else class="talk-choices">
              <button v-for="action in game.dialog.actions" :key="action.id" class="talk-choice" type="button" @click="chooseDialog(action.id)"><span>{{ action.label }}</span></button>
              <button class="talk-choice leave" type="button" @click="game.dialog = null"><span>离开</span></button>
            </div>
          </div>
        </div>
      </div>
      </Transition>
      <Transition name="sheet">
      <section v-if="help" class="note">
        <header><b>怎么玩</b><button @click="help = false">关闭</button></header>
        <p>画面铺满这一带。左上是你的头像、生命和法力，右上是小地图。点地面会走过去，点名字也一样。地图名和任务在上头，附近的人收在右边的名册里。技能在底下中间，聊天在左下。</p>
        <p>和人说话时，左边是立绘框，台词在羊皮纸上。数字键选事项，Enter 交付或接受，Esc 离开。走近按 E，或点名字后面的按钮。问号是可以交差，叹号是有任务。右边的任务追踪分主线和支线，点一下就会过去。</p>
        <p>点怪物会走近并开战。开战之后按速度轮流出手。旅人、召唤兽和对手分成三列，出手时有飘字和一条短读条。轮到你时中间会亮出「请出手」。可以攻击、放技能、吃药、防御或逃跑。打到七成血可以野捕，三成血再用契约。召唤兽能刻兽纹帖，两只可以合灵。左下角的三步引导可以跳过。</p>
        <p>战斗时如果想先看地图，点「返回地图」。镜头跟着你走过相邻的地块，走到门外就进下一片，不会被拉回入口。副本仍是单独一张。摆摊和当面交易都要站在旁边，成交扣和拍卖一样的旅税。</p>
        <p>点自己的名字，或下面的「角色」，可以看属性和换技能。技能栏一次放 4 个：先点栏位，再点要换上的技能。</p>
        <p>摆摊可以写一句招牌，货按兵器、丹食、材料和杂货分架，旅税还是原来的。队长可以定跟上、打怪、采集或回镇，队员看见方向，步子不变。艾兰、霍特、米娜和林守会记熟脸，认得你之后能挂「镇上的熟脸」，不加属性。制造窗口里的合剂用背包和仓库的材料，不涨熟练。</p>
        <p>右边日程条可以看今日小事、抛竿、采露和路谊。星落镇或月光湖可以抛一竿。翠叶森林可以采一枝露芽，不涨采集熟练。露芽一天能留给一位好友，话是现成的。功绩板上的印不加属性。衣橱能记下三套样子，换上不改属性。聊天栏可以招手、作揖、喝彩，旁边的人看得见。系统开了「减少动态效果」时，招呼只留字，镇上的灯也不闪。东北屋北边的师席可以拜一次师，记一门敛息、盘手或记星，或领一件扫阶、喂雀、贴笺再回来交差。师印记在原来的功绩板上，不挂到名字上。</p>
        <p>星落镇的巷里可以弹一支现成的曲子，或听街上正在弹的；也可以和石棋对一手，或请已经在镇上的好友。广场上一天撒一把碎渣，麻雀只是看着。白天的细雨还在下时，走到北屋檐下能让衣角干一会儿。系统开了「减少动态效果」时，琴音、麻雀和檐滴都停住。</p>
        <p>星落镇的院子里可以扫一下西南屋的石阶，在东北屋的绳子上晾一条现成的巾，到西街井台打一桶，或在东南屋的墙上贴一句现成的话。也可以读：好友今天贴过就看见那一张。扫帚、井水和纸都不进背包，巾也不进衣橱。系统开了「减少动态效果」时，灰、巾摆、水纹和纸都不动，痕迹还在。</p>
        <p>星落镇北面的石龛可以上一支现成的香，摇一下铃，供一份现成的果，或问一声安。可以自己问，也可以请已经在镇上的好友。香和果都不进背包。系统开了「减少动态效果」时，烟、铃摆、盏光和问安的躬都停住，香、铃、果和字还在。</p>
        <p>星落镇西边的圃可以培一下土，插一枝现成的芦、竹或柳，拂一下叶，或问一声圃。可以自己问，也可以请已经在镇上的好友。土和枝都不进背包，也不是露芽，更不是井水。系统开了「减少动态效果」时，土尘、枝摆、叶飘和问圃的侧身都停住，土、枝、叶和字还在。</p>
        <p>星落镇东边的塾可以研一下墨，铺一张现成的素纸、竹纸或芦纸，拂一下书案，或问一声句。可以自己问，也可以请已经在镇上的好友。墨和纸都不进背包，也不是墙笺，更不是晾在绳上的巾。系统开了「减少动态效果」时，墨纹、纸摆、案尘和问句的点头都停住，墨、纸、案和字还在。</p>
        <p>星落镇南边的灶可以添一把柴，温一碗现成的清粥、粟粥或枣粥，拂一下灶台，或问一声灶。可以自己问，也可以请已经在镇上的好友。柴和粥都不进背包，也不是茶，更不涨料理熟练。系统开了「减少动态效果」时，火星、粥气、灶灰和问灶的俯身都停住，柴、粥、灶和字还在。</p>
        <p>星落镇西边的槽棚可以添一把料，换一槽现成的干草、豆秸或麸料，拂一下槽台，或问一声槽。可以自己问，也可以请已经在镇上的好友。料不进背包，也不是粥，更不改坐骑预览。系统开了「减少动态效果」时，草屑、料的换位、槽灰和问槽的低头都停住，料、草、槽和字还在。</p>
        <p>星落镇东北的磨坊可以推一圈磨，换一箩现成的荞箩、稷箩或黍箩，拂一下磨台，或问一声磨。可以自己问，也可以请已经在镇上的好友。粉和箩都不进背包，也不是粥，更不改坐骑预览。系统开了「减少动态效果」时，粉屑、箩的摆动、粉尘和问磨的靠身都停住，磨、箩、粉和字还在。</p>
        <p>星落镇东南的绣棚可以穿一根针，换一纹现成的云纹、回纹或菱纹，拂一下绣架，或问一声绣。可以自己问，也可以请已经在镇上的好友。线和纹都不进背包，也不是巾，更不进衣橱。贴笺仍在东南屋西墙，问句仍在东南屋北面。系统开了「减少动态效果」时，线光、纹的移动、线屑和问绣的倾身都停住，针、纹、架和字还在。</p>
        <p>星落镇西南的窑棚可以揉一下坯，换一层现成的青釉、灰釉或柿釉，拂一下轮台，或问一声窑。可以自己问，也可以请已经在镇上的好友。坯和釉都不进背包，也不是土，也不是柴，更不进衣橱。南灶仍在石阶东边，绣棚仍在东南屋外侧。系统开了「减少动态效果」时，坯的鼓起、釉的移动、泥屑和问窑的扶身都停住，坯、釉、轮和字还在。</p>
        <p>星落镇广场北边的北坪可以碾一下药，合一下现成的并坐、同食或歇爪，敲一下砧，或问一声金。可以自己问，也可以请已经在镇上的好友。药不进背包，也不算合剂。带着的宠物会记在窝上，根骨不动，合灵也不读这里。敲砧不涨制造熟练，也不算打造任务。问金不加金币。龛前、磨坊、晾巾和广场喂雀仍在原来的地方。系统开了「减少动态效果」时，药气、窝的摆动、铁屑和问金的抬身都停住，药、窝、砧和字还在。</p>
        <p>星落镇北屋北边的鸢场可以起一只鸢，换一面现成的燕鸢、蝶鸢或鹤鸢，收一下线，或问一声鸢。可以自己问，也可以请已经在镇上的好友。鸢不进背包，也不是河灯，不在月光湖。收线不抛竿。北屋南檐仍是躲雨的地方，师席仍在东北屋北边。系统开了「减少动态效果」时，鸢不飘，线不收，人也不仰，鸢、面、轴和字还在。</p>
        <p>星落镇东北屋东侧的星台可以望一会儿星，换一张现成的疏星、弦月或河鼓，拂一下石台，或问一声星。可以自己问，也可以请已经在镇上的好友。图不进背包，也不进衣橱。拂台不扫阶。记星仍是师门技能，师席仍在东北屋北边。系统开了「减少动态效果」时，星不闪，图不移，台尘不扬，人也不仰，星、图、台和字还在。</p>
        <p>星落镇北屋西侧的酒肆可以温一杯酒，换一只现成的陶杯、竹杯或瓷杯，拂一下酒桌，或问一声酒。可以自己问，也可以请已经在镇上的好友。酒和杯都不进背包，也不进衣橱。温酒不是温粥。拂桌不扫阶。茶席仍是原来那一张。系统开了「减少动态效果」时，酒气不升，杯不移，桌尘不扬，人也不倾，酒、杯、桌和字还在。</p>
        <p>星落镇东北屋西侧的扇庄可以开一面扇，换一面现成的竹扇、蒲扇或折扇，拂一下扇台，或问一声扇。可以自己问，也可以请已经在镇上的好友。扇和面都不进背包，也不进衣橱。开扇不是起鸢。拂扇不扫阶。师席仍在东北屋北边，星台仍在东北屋东侧。系统开了「减少动态效果」时，扇不摇，面不移，扇尘不扬，人也不侧，扇、面、台和字还在。</p>
        <p>星落镇北屋东侧的花铺可以插一瓶花，换一枝现成的兰、菊或梅，拂一下瓶台，或问一声花。可以自己问，也可以请已经在镇上的好友。花不进背包，也不进衣橱。插花不是插枝。拂瓶不扫阶。酒肆仍在北屋西侧，鸢场仍在北屋北边，西圃仍在西边。系统开了「减少动态效果」时，花不晃，瓶不移，瓶尘不扬，人也不侧，花、瓶和字还在。</p>
        <p>星落镇北屋北边西头的伞铺可以撑一把伞，换一把现成的油伞、竹伞或青伞，拂一下伞台，或问一声伞。可以自己问，也可以请已经在镇上的好友。伞不进背包，也不进衣橱。撑伞不是起鸢。拂伞不扫阶。鸢场仍在北屋北边靠东，花铺仍在北屋东侧，酒肆仍在北屋西侧。系统开了「减少动态效果」时，伞不晃，伞不移，伞尘不扬，人也不侧，伞和字还在。</p>
        <p>星落镇北面、石龛南边和北坪北边之间的糕饼铺可以蒸一块糕，换一块现成的糖糕、枣糕或桂糕，拂一下屉台，或问一声糕。可以自己问，也可以请已经在镇上的好友。糕不进背包，也不进衣橱。蒸糕不是温粥，也不是温酒。拂屉不扫阶。龛前仍在镇北石龛，北坪仍在广场北边，南灶仍在南边。系统开了「减少动态效果」时，糕不冒热气，糕不移，屉尘不扬，人也不侧，糕和字还在。</p>
        <p>星落镇东北屋北边东头、师席东侧和星台西侧之间的糖画摊可以画一块糖，换一块现成的龙糖、凤糖或鱼糖，拂一下糖板，或问一声糖。可以自己问，也可以请已经在镇上的好友。糖不进背包，也不进衣橱。画糖不是蒸糕，也不是温酒。拂板不扫阶。师席仍在东北屋北边，星台仍在东北屋东侧，糕饼铺仍在北面。系统开了「减少动态效果」时，糖丝不牵，糖不移，板尘不扬，人也不侧，糖和字还在。</p>
        <p>星落镇西南屋西侧的彩结摊可以编一枚结，换一枚现成的盘长、如意或双钱，拂一下结台，或问一声结。可以自己问，也可以请已经在镇上的好友。结不进背包，也不进衣橱。编结不是穿针，也不是晾巾。拂结不扫阶。窑棚仍在西南屋南侧，扫阶仍在西南屋东边，糖画摊仍在东北屋北边东头。系统开了「减少动态效果」时，结绳不晃，结不移，结尘不扬，人也不侧，结和字还在。</p>
        <p>下面一排还有任务、图鉴、道具、灵兽、公会、坐骑和遗迹门槛。图鉴里是旅迹、遇见过的异兽、契约过的灵兽，以及踏过的地方。聊天分当前、世界、队伍、公会，传闻和系统只看不发。点别的旅人「交谈」，会在当前频道叫他。</p>
      </section>
      </Transition>
      <PrimerCard />
      <Panels />
      <TransitionGroup name="toast" tag="div" class="toasts">
        <div v-for="item in game.toasts" :key="item.id" class="toast">{{ item.text }}</div>
      </TransitionGroup>
    </div>

    <div class="dock">
    <div class="exp" :title="'经验 ' + (game.profile?.exp ?? 0) + ' / ' + (game.profile?.expMax ?? 0)">
      <em>经验</em>
      <i :style="{ width: expPct + '%' }" />
      <small>{{ whole(game.profile?.exp) }}/{{ whole(game.profile?.expMax) }}</small>
    </div>

    <footer class="hotbar">
      <div class="hot-skills">
        <button
          v-for="skill in skills"
          :key="skill.index"
          class="skill"
          :class="{ cooling: skill.left > 0, cast: castKey === String(skill.index) }"
          :style="skill.left > 0 ? { '--cd': skill.ratio } : undefined"
          :title="skill.index + ' · ' + skill.desc + (skill.mp ? ' · 法力 ' + skill.mp : '')"
          :disabled="skill.left > 0"
          @click="castSkill(skill.index)"
        >
          <small>{{ skill.index }}<template v-if="skill.mp"> · {{ skill.mp }}</template></small>
          <span>{{ skill.name }}</span>
          <b v-if="skill.left > 0" class="cd">{{ Math.ceil(skill.left / 1000) }}</b>
        </button>
        <button class="skill" :class="{ cast: castKey === 'pet' }" title="F 携带者的灵技" @click="castSkill('pet')"><small>F</small><span>灵技</span></button>
        <button class="skill guard" :class="{ on: (self?.guard ?? 0) > 0 }" title="G 这一拍少挨打，也暂不出手" @click="game.guard()"><small>G</small><span>守势</span></button>
        <button class="skill" :class="{ on: game.autoFight }" title="轮到你时自动攻击" @click="game.setAuto(!game.autoFight)"><small>连</small><span>{{ game.autoFight ? '连招中' : '连招' }}</span></button>
        <button v-for="item in quickItems" :key="item.id" class="skill drink" :title="'使用 ' + item.name" @click="game.act('/api/use', { itemId: item.id })">
          <small>×{{ item.count }}</small>
          <span>{{ item.name }}</span>
        </button>
      </div>
      <p class="hint hot-hint">1–4 技能 · F 灵技 · G 守势</p>
      <nav class="hot-quick" aria-label="常用">
        <button class="skill quick" :class="{ on: game.panel === 'bag' }" title="背包" @click="toggle('bag')"><small>包</small><span>背包</span></button>
        <button class="skill quick" :class="{ on: game.panel === 'quest' }" title="任务" @click="toggle('quest')"><small>任</small><span>任务</span></button>
        <button class="skill quick" :class="{ on: game.panel === 'travel' }" title="地图" @click="toggle('travel')"><small>图</small><span>地图</span></button>
        <button class="skill quick" :class="{ on: game.panel === 'album' }" title="旅迹和图鉴" @click="toggle('album')"><small>册</small><span>图鉴</span></button>
        <button class="skill quick" title="助手" @click="game.setMode('assistant')"><small>助</small><span>助手</span></button>
        <button class="skill quick" :class="{ on: game.showFx }" title="施法圈，可关" @click="game.setFx(!game.showFx)"><small>光</small><span>{{ game.showFx ? '光效' : '光关' }}</span></button>
        <button class="skill quick" :class="{ on: game.ambience }" title="场景氛围底噪，可关" @click="game.setAmbience(!game.ambience)"><small>氛</small><span>{{ game.ambience ? '氛围' : '静音' }}</span></button>
      </nav>
    </footer>

    <form class="talk" @submit.prevent="sendChat">
      <div class="channels" role="tablist">
        <button v-for="[id, label] in channelTabs" :key="id" type="button" :class="{ on: channelView === id }" @click="pickChannel(id)">{{ label }}</button>
      </div>
      <div class="logbox">
        <p v-if="!talkRows.length" class="hint">这一栏还没有话。</p>
        <p v-for="line in talkRows" :key="line.key" :class="'ch-' + line.kind">
          <button v-if="line.name" type="button" class="who-name" @click="call(line.name)">[{{ line.tag }}] {{ line.name }}</button>
          <template v-else>[{{ line.tag }}] </template>
          {{ line.text }}
        </p>
      </div>
      <div class="logbox info">
        <p v-if="!game.log.length" class="hint">掉落、任务和系统消息在这里。</p>
        <p v-for="(line, index) in game.log.slice(0, 8)" :key="index">{{ line }}</p>
      </div>
      <div class="composer">
        <button type="button" class="phrase" @click="greet('wave')">招手</button>
        <button type="button" class="phrase" @click="greet('bow')">作揖</button>
        <button type="button" class="phrase" @click="greet('cheer')">喝彩</button>
        <button type="button" class="phrase" :disabled="talkQuiet" @click="draft = '古代遗迹求组'">求组</button>
        <button type="button" class="phrase" :disabled="talkQuiet" @click="draft = '收材料，跳市见'">收货</button>
        <button type="button" class="phrase" :disabled="talkQuiet" @click="draft = '这张图怎么走？'">问路</button>
        <span v-if="game.callName" class="call">对 {{ game.callName }} <button type="button" @click="game.callName = ''">×</button></span>
        <input v-model="draft" maxlength="80" :disabled="talkQuiet" :placeholder="talkHint" />
        <button class="btn" type="submit" :disabled="talkQuiet">发送</button>
      </div>
    </form>

    <nav class="funcs">
      <button v-for="[id, label] in panels" :key="id" :class="{ on: game.panel === id }" @click="toggle(id)">
        {{ label }}<em v-if="id === 'social' && game.profile?.unreadMail">{{ game.profile.unreadMail }}</em><em v-if="id === 'slate' && game.profile?.day?.done && !game.profile?.day?.kept">!</em><em v-if="id === 'info' && game.profile?.unspent">{{ game.profile.unspent }}</em>
      </button>
    </nav>
    </div>
  </div>
</template>
