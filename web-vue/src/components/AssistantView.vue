<script setup lang="ts">
/** 助手界面：集中展示离线派遣和轻量业务操作，服务器开启安全模式避免角色挨打。 */

import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { api } from '../api'
import { useGame } from '../stores/game'

/** 共享游戏状态仓库，组件通过它读取服务端数据和提交操作。 */
const game = useGame()
/** 界面倒计时的当前时间，仅用于显示，派遣完成由服务器判断。 */
const clock = ref(Date.now())
/** 循环或倒计时的定时器句柄，组件卸载或进程关闭时需要清理。 */
let timer = 0

onMounted(async () => {
  game.news = (await api<{ news: { t: number; text: string }[] }>('/api/news')).news
  timer = window.setInterval(() => {
    clock.value = Date.now()
  }, 1000)
})
onBeforeUnmount(() => window.clearInterval(timer))

/** 将派遣结束时间转换为剩余分钟，已结束时显示可领取状态。 */
const castReadyNow = computed(() => clock.value >= Number(game.profile?.castUntil || 0))
const pinchReadyNow = computed(() => clock.value >= Number(game.profile?.pinchUntil || 0))
const sealLit = computed(() => (game.profile?.seals ?? []).filter((seal: { open?: boolean }) => seal.open).length)
const sealGot = computed(() => (game.profile?.seals ?? []).reduce((sum: number, seal: { got?: number }) => sum + Number(seal.got || 0), 0))
const sealSpan = computed(() => (game.profile?.seals ?? []).reduce((sum: number, seal: { span?: number }) => sum + Number(seal.span || 0), 0))

function remain(endsAt: number) {
  const left = Math.max(0, endsAt - clock.value)
  const min = Math.floor(left / 60000)
  const sec = Math.floor((left % 60000) / 1000)
  return `${min}:${String(sec).padStart(2, '0')}`
}
</script>

<template>
  <!-- 助手界面：集中展示离线派遣和轻量业务操作，服务器开启安全模式避免角色挨打。 -->
  <main class="assistant">
    <div class="sheet">
      <header class="row" style="justify-content:space-between;margin-bottom:12px">
        <div class="row" style="align-items:center">
          <img class="mark" src="/art/fi-ui-emblem.jpg?v=q2" alt="" />
          <h2>旅团助手</h2>
        </div>
        <div class="row">
          <button class="btn lantern" @click="game.setMode('play')">回到冒险</button>
          <button class="btn light" @click="game.logout()">离开</button>
        </div>
      </header>
      <section class="hero" v-if="game.profile">
        <div class="muted">Lv.{{ game.profile.level }}</div>
        <h2>{{ game.profile.name }}</h2>
        <div>金币 {{ game.profile.gold }} · {{ game.profile.weather?.name }} · {{ game.profile.periodName }}</div>
        <p class="lede">{{ game.profile.weather?.desc }}</p>
      </section>
      <div class="phone-cards">
        <section class="phone-card">
          <div class="card-top">
            <b>派遣</b>
            <small>灵兽 {{ game.profile?.pets?.length ?? 0 }} 只</small>
          </div>
          <article v-for="job in game.profile?.dispatches ?? []" :key="job.id" class="phone-job">
            <b>{{ job.petName }} · {{ job.nodeName }}</b>
            <div class="progress"><i :style="{ width: job.ready ? '100%' : '55%' }" /></div>
            <div>{{ job.ready ? '已经回来了' : '剩余 ' + remain(job.endsAt) }}</div>
            <div class="row">
              <button v-if="game.profile.devTools && !job.ready" class="btn light" @click="game.act('/api/dispatches/finish', { id: job.id })">测试：立刻完成</button>
              <button class="btn lantern" :disabled="!job.ready" @click="game.act('/api/dispatches/claim', { id: job.id })">领取</button>
            </div>
          </article>
          <p v-if="!game.profile?.dispatches?.length" class="muted">还没有派遣。回冒险找莎雅，或在派遣面板把灵兽派出去。</p>
          <button class="btn" @click="game.setMode('play'); game.panel = 'dispatch'">打开派遣</button>
        </section>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'market'">
          <div class="card-top"><b>拍卖</b><small>跳市</small></div>
          <p>看在售、上架材料。成交仍按原来的旅税结算。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'album'">
          <div class="card-top"><b>旅册</b><small>图鉴</small></div>
          <p>旅迹、遇见过的异兽、契约过的灵兽，还有踏过的地方。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'slate'">
          <div class="card-top"><b>名帖</b><small>{{ game.profile?.titleName || '未挂称谓' }}</small></div>
          <p>一日三件事和名字上的称谓。做完不加金币。{{ game.profile?.school?.seat?.note ? game.profile.school.seat.note + '，不挂到名字上。' : '' }}</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'social'">
          <div class="card-top"><b>好友</b><small>驿站 {{ game.profile?.unreadMail || 0 }}</small></div>
          <p>私聊、短信和登门。短信不带东西。登门一天留一枝露芽。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'guild'">
          <div class="card-top"><b>公会</b><small>{{ game.profile?.guild?.name ?? '未加入' }}</small></div>
          <p>{{ game.profile?.guild ? '点卯、公告和捐献都在堂口。' : '还没有公会。点这里去创建或加入。' }}</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'trail'">
          <div class="card-top"><b>引路</b><small>{{ game.profile?.trail?.peerName ? '路谊 ' + game.profile.trail.bond : '未结' }}</small></div>
          <p>一天互传一句。不加金币和属性。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'cast'">
          <div class="card-top"><b>抛竿</b><small>{{ castReadyNow ? '可抛' : '歇着' }}</small></div>
          <p>星落镇或月光湖钓一条银鳞鱼。不涨熟练。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'pinch'">
          <div class="card-top"><b>采露</b><small>{{ pinchReadyNow ? '可采' : '歇着' }}</small></div>
          <p>翠叶森林捏一枝露芽。不涨熟练，也不能卖。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'merit'">
          <div class="card-top"><b>功绩</b><small>印 {{ sealLit }}/{{ game.profile?.seals?.length || 0 }}</small></div>
          <p>做成一件就亮，细事 {{ sealGot }}/{{ sealSpan }} 按件记着。不加属性，也不挂到名字上。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'tea'">
          <div class="card-top"><b>茶席</b><small>{{ game.profile?.tea?.ready ? '可坐' : '茶还温着' }}</small></div>
          <p>星落镇坐一会儿。话是现成的，不送东西。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'lamp'">
          <div class="card-top"><b>河灯</b><small>{{ game.profile?.lamp?.today ? '今日已放' : '一天一盏' }}</small></div>
          <p>月光湖上的一点光。不钓鱼，也不改抛竿。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'lane'">
          <div class="card-top"><b>巷里</b><small>{{ game.profile?.lane?.bird?.today ? '雀已喂' : '可喂雀' }}</small></div>
          <p>抚琴、对弈、喂雀，或在细雨里躲到檐下。不加金币。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'yard'">
          <div class="card-top"><b>院落</b><small>{{ game.profile?.yard?.sweep?.today ? '阶已扫' : '可扫阶' }}</small></div>
          <p>扫阶、晾巾、汲水，或在墙上贴一句。不加金币。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'niche'">
          <div class="card-top"><b>龛前</b><small>{{ game.profile?.niche?.scent?.today ? '香已上' : '可上香' }}</small></div>
          <p>上香、摇铃、供果，或问一声安。不加金币。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'bed'">
          <div class="card-top"><b>西圃</b><small>{{ game.profile?.bed?.soil?.today ? '土已培' : '可培土' }}</small></div>
          <p>培土、插枝、拂叶，或问一声圃。不加金币。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'hall'">
          <div class="card-top"><b>东塾</b><small>{{ game.profile?.hall?.ink?.today ? '墨已研' : '可研墨' }}</small></div>
          <p>研墨、铺纸、拂案，或问一声句。不加金币。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'stove'">
          <div class="card-top"><b>南灶</b><small>{{ game.profile?.stove?.wood?.today ? '柴已添' : '可添柴' }}</small></div>
          <p>添柴、温粥、拂灶，或问一声灶。不加金币。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'crib'">
          <div class="card-top"><b>槽棚</b><small>{{ game.profile?.crib?.hay?.today ? '料已添' : '可添料' }}</small></div>
          <p>添料、换料、拂槽，或问一声槽。不加金币。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'mill'">
          <div class="card-top"><b>磨坊</b><small>{{ game.profile?.mill?.grind?.today ? '磨已推' : '可推磨' }}</small></div>
          <p>推磨、换箩、拂磨，或问一声磨。不加金币。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'loom'">
          <div class="card-top"><b>绣棚</b><small>{{ game.profile?.loom?.needle?.today ? '针已穿' : '可穿针' }}</small></div>
          <p>穿针、换样、拂架，或问一声绣。不加金币。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'kiln'">
          <div class="card-top"><b>窑棚</b><small>{{ game.profile?.kiln?.blank?.today ? '坯已揉' : '可揉坯' }}</small></div>
          <p>揉坯、换釉、拂轮，或问一声窑。不加金币。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'ridge'">
          <div class="card-top"><b>北坪</b><small>{{ game.profile?.ridge?.brew?.today ? '药已炼' : '可炼药' }}</small></div>
          <p>炼药、合宠、打造，或问一声金。不加金币。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'school'">
          <div class="card-top"><b>师席</b><small>{{ game.profile?.school?.seat?.done ? '已拜' : '可拜师' }}</small></div>
          <p>拜一次师，记一门技能，或领一件镇上的小事。不加金币。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'looks'">
          <div class="card-top"><b>衣橱</b><small>{{ game.profile?.looks?.length || 0 }}/3</small></div>
          <p>记下衣色、绦带和坐骑预览。换上不改步子。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'dye'">
          <div class="card-top"><b>染色</b><small>{{ game.profile?.dye ? '衣色已换' : '暖茶' }}</small></div>
          <p>披风换个颜色。攻击、防御和步子不读它。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'mount'">
          <div class="card-top"><b>坐骑</b><small>{{ game.profile?.mount ? '预览亮着' : '还没亮出' }}</small></div>
          <p>四匹都是看着的。亮出来不改步子。</p>
        </button>
        <button class="phone-card" type="button" @click="game.setMode('play'); game.panel = 'dungeon'">
          <div class="card-top"><b>遗迹</b><small>门槛</small></div>
          <p>先看等级、线路和会遇见谁，再决定进不进。</p>
        </button>
      </div>
      <div class="phone-row">
        <button class="tile" @click="game.setMode('play'); game.panel = 'bag'"><b>背包</b><div class="muted">{{ game.profile?.bag?.length ?? 0 }} 格</div></button>
        <button class="tile" @click="game.setMode('play'); game.panel = 'info'"><b>角色</b><div class="muted">{{ game.profile?.weaponName ?? '技能' }}</div></button>
      </div>
      <section class="hero" style="margin-top:14px">
        <h3>今日传闻</h3>
        <div v-if="!game.news.length" class="muted">世界还很安静。</div>
        <div v-for="item in game.news" :key="item.t">{{ item.text }}</div>
      </section>
    </div>
  </main>
</template>
