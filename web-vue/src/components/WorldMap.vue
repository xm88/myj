<script setup lang="ts">
/** 世界地图：固定岛屿布局，显示等级解锁，并按当前位置决定航标传送是否可用。 */

import { computed, ref, watch } from 'vue'
import { mapThumb } from '../game/art'
import { useGame } from '../stores/game'

/** 共享游戏状态仓库，组件通过它读取服务端数据和提交操作。 */
const game = useGame()

/** 和设计图一致的十字群岛：高地在北，森林和矿坑夹着星落镇，湖南边是遗迹。 */
const nodes = [
  { id: 'wild_windhigh', x: 50, y: 10 },
  { id: 'wild_thunder', x: 50, y: 28 },
  { id: 'wild_greenleaf', x: 16, y: 50 },
  { id: 'town_starfall', x: 50, y: 50 },
  { id: 'wild_redrock', x: 84, y: 50 },
  { id: 'wild_moonlake', x: 50, y: 72 },
  { id: 'dungeon_ruins', x: 50, y: 90 },
]

/** 世界地图岛屿之间的显示连线，表达地图布局关系。 */
const links = [
  ['wild_windhigh', 'wild_thunder'],
  ['wild_thunder', 'town_starfall'],
  ['wild_greenleaf', 'town_starfall'],
  ['town_starfall', 'wild_redrock'],
  ['town_starfall', 'wild_moonlake'],
  ['wild_moonlake', 'dungeon_ruins'],
]

/** 以地图 ID 建立客户端查找索引。 */
const byId = computed(() => {
  const maps = game.config?.maps ?? []
  return Object.fromEntries(maps.map((map: any) => [map.id, map]))
})

/** 当前地图或最近互动位置的标识，用于标出角色所在位置。 */
const hereId = computed(() => game.snap?.mapId || game.profile?.mapId || 'town_starfall')
/** 角色当前所在地图的模板信息。 */
const here = computed(() => byId.value[hereId.value])
/** 当前角色等级，用于显示地图解锁状态。 */
const level = computed(() => game.profile?.level ?? 1)

/** 读取世界地图固定布局中的岛屿坐标。 */
function place(id: string) {
  return nodes.find((node) => node.id === id)!
}

/** 根据服务器地图配置的等级门槛显示岛屿是否已解锁。 */
function unlocked(id: string) {
  return level.value >= (byId.value[id]?.unlockLevel ?? 99)
}

/** 结合当前地图类型与等级，判断航标界面是否可以申请传送。 */
function canGo(id: string) {
  if (id === hereId.value || !unlocked(id)) return false
  if (here.value?.kind === 'town') return true
  if (here.value?.kind === 'dungeon' && id === 'town_starfall') return true
  return false
}

/** 在当前岛上按本地坐标偏一点，和连续世界里的走动对齐。 */
const pipStyle = computed(() => {
  const node = place(hereId.value)
  const width = here.value?.width || 1
  const height = here.value?.height || 1
  const self = game.snap?.self
  const ox = self ? ((Number(self.x) / width) - 0.5) * 36 : 0
  const oy = self ? ((Number(self.y) / height) - 0.5) * 28 : 0
  return { left: `calc(${node.x}% + ${ox}px)`, top: `calc(${node.y}% + ${oy}px)` }
})

/** 遗迹先打开门槛，不直接传送。别的岛仍走原来的航标。 */
function openIsle(id: string) {
  if (id === 'dungeon_ruins') {
    game.panel = 'dungeon'
    return
  }
  void go(id)
}

/** 向服务器申请航标传送，成功后关闭世界地图面板。 */
async function go(id: string) {
  if (!canGo(id)) return
  await game.act('/api/travel', { mapId: id })
  game.panel = ''
}

const flagName = ref('')
const marks = computed(() => (game.profile?.marks ?? []) as { id: string; name: string; mapId: string; x: number; y: number }[])
const inWorld = computed(() => Boolean(game.snap?.self))
const slipName = ref('')
const slipMap = ref('')
const slips = computed(() => (game.profile?.folio?.pins ?? []) as { id: string; mapId: string; name: string }[])
const places = computed(() => (game.profile?.folio?.places ?? []) as { id: string; name: string }[])
const openPlaces = computed(() => places.value.filter((place) => !slips.value.some((pin) => pin.mapId === place.id)))
const recallMap = computed(() => slips.value.find((pin) => pin.id === game.profile?.folio?.recall)?.mapId || '')
const slipCap = computed(() => Number(game.profile?.folio?.cap || 4))

function booked(id: string) {
  return slips.value.some((pin) => pin.mapId === id)
}

watch(openPlaces, (list) => {
  if (!list.some((place) => place.id === slipMap.value)) slipMap.value = list[0]?.id || ''
}, { immediate: true })

async function pinSlip() {
  const mapId = slipMap.value || openPlaces.value[0]?.id
  const name = slipName.value.trim()
  if (!mapId || !name) return
  await game.act('/api/bookmark', { mapId, name })
  slipName.value = ''
}

async function recallSlip(id: string) {
  await game.act('/api/bookmark/open', { id })
}

function walkMark(mark: { mapId: string; x: number; y: number }) {
  if (mark.mapId !== hereId.value) return
  game.go(Number(mark.x), Number(mark.y))
  game.panel = ''
}

async function dropFlag() {
  const name = flagName.value.trim()
  if (!name || !inWorld.value) return
  await game.act('/api/mark', { name })
  flagName.value = ''
}
</script>

<template>
  <!-- 世界地图：固定岛屿布局，显示等级解锁，并按当前位置决定航标传送是否可用。 -->
  <p class="lede">
    <template v-if="here?.kind === 'town'">在星落镇可以使用航标。点亮的岛可以直接过去。古代遗迹先看门槛。</template>
    <template v-else-if="here?.kind === 'dungeon'">先离开遗迹，回到星落镇。</template>
    <template v-else>你在野外。镜头会连着相邻的地块一起走，走到门外就进入下一片。航标传送仍要回星落镇。</template>
  </p>
  <div class="world">
    <img class="world-bg" src="/art/fi-world-bg.jpg" alt="" />
    <svg class="world-links" viewBox="0 0 100 100" preserveAspectRatio="none">
      <line
        v-for="[a, b] in links"
        :key="a + b"
        :x1="place(a).x"
        :y1="place(a).y"
        :x2="place(b).x"
        :y2="place(b).y"
      />
    </svg>
    <button
      v-for="node in nodes"
      :key="node.id"
      class="isle"
      :class="{ here: node.id === hereId, locked: !unlocked(node.id), ready: canGo(node.id), recalled: recallMap === node.id, booked: booked(node.id) }"
      :style="{ left: node.x + '%', top: node.y + '%' }"
      :disabled="node.id !== 'dungeon_ruins' && !canGo(node.id)"
      @click="openIsle(node.id)"
    >
      <img :src="mapThumb(node.id)" alt="" />
      <b>{{ byId[node.id]?.name ?? node.id }}</b>
      <small v-if="booked(node.id)" class="slip">已夹</small>
      <small v-if="node.id === hereId">你在这里</small>
      <small v-else-if="node.id === 'dungeon_ruins'">{{ unlocked(node.id) ? '看门槛' : (byId[node.id]?.unlockLevel + ' 级门槛') }}</small>
      <small v-else-if="!unlocked(node.id)">{{ byId[node.id]?.unlockLevel }} 级解锁</small>
      <small v-else>Lv.{{ byId[node.id]?.levelMin }}–{{ byId[node.id]?.levelMax }}</small>
    </button>
    <i v-if="here" class="you-pip" :style="pipStyle" />
  </div>
  <p v-if="game.snap?.self?.worldX != null" class="hint">连续坐标 {{ Math.round(game.snap.self.worldX) }} , {{ Math.round(game.snap.self.worldY) }}。小地图跟着这块坐标，不再只画当前这一片。</p>
  <h3>航标旗</h3>
  <p class="lede">最多三面，插在脚下。同一张图里就走过去。人在别的岛，仍用原来的航标送到门口，到了再看小地图上的旗。不新开传送。</p>
  <p v-if="!marks.length" class="empty">还没有旗。在世界里写下名字，插在脚下。</p>
  <div v-for="mark in marks" :key="mark.id" class="item">
    <span>{{ mark.name }}<small> · {{ byId[mark.mapId]?.name ?? '路上' }} · {{ Math.round(mark.x) }}, {{ Math.round(mark.y) }}</small></span>
    <span class="row">
      <button v-if="mark.mapId === hereId" class="btn" @click="walkMark(mark)">走向这面旗</button>
      <button v-else-if="canGo(mark.mapId)" class="btn" @click="go(mark.mapId)">航标送到门口</button>
      <small v-else-if="!unlocked(mark.mapId)">{{ byId[mark.mapId]?.unlockLevel }} 级再去</small>
      <small v-else>先回星落镇再用航标</small>
      <button class="btn light" @click="game.act('/api/mark/forget', { id: mark.id })">拔掉</button>
    </span>
  </div>
  <div class="row" style="margin-top: 8px">
    <input v-model="flagName" maxlength="6" placeholder="旗子的名字" :disabled="!inWorld || marks.length >= 3" @keydown.enter="dropFlag" />
    <button class="btn lantern" :disabled="!inWorld || !flagName.trim() || marks.length >= 3" @click="dropFlag">插在脚下</button>
  </div>
  <h3>地图书签</h3>
  <p class="lede">记下已经去过的地方，最多 {{ slipCap }} 面。点「在图上找」只把这处圈出来。要过去仍用航标、门或回城。书签不传送，野外也不能靠它回星落镇。</p>
  <p v-if="!slips.length" class="empty">还没有书签。先去过一处，再给它起个 1 到 6 个字的名字。</p>
  <div v-for="pin in slips" :key="pin.id" class="item" :class="{ on: recallMap === pin.mapId }">
    <span>{{ pin.name }}<small> · {{ byId[pin.mapId]?.name ?? '路上' }}</small></span>
    <span class="row">
      <button type="button" class="btn" @click="recallSlip(pin.id)">在图上找</button>
      <button v-if="canGo(pin.mapId)" type="button" class="btn light" @click="go(pin.mapId)">仍用航标</button>
      <small v-else-if="pin.mapId !== hereId">不传送</small>
      <button type="button" class="btn light" @click="game.act('/api/bookmark/forget', { id: pin.id })">揭下</button>
    </span>
  </div>
  <div class="row" style="margin-top: 8px">
    <select v-model="slipMap" :disabled="!openPlaces.length || slips.length >= slipCap">
      <option v-for="place in openPlaces" :key="place.id" :value="place.id">{{ place.name }}</option>
    </select>
    <input v-model="slipName" maxlength="6" placeholder="书签的名字" :disabled="slips.length >= slipCap" @keydown.enter="pinSlip" />
    <button type="button" class="btn lantern" :disabled="!slipName.trim() || !openPlaces.length || slips.length >= slipCap" @click="pinSlip">记下</button>
  </div>
</template>
