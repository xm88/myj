/** 登录后的冒险壳：地图、名册、对话、战斗、功能面板、聊天和底栏。 */

import { useEffect, useState } from 'react'
import { AssistantView } from '../features/assistant/AssistantView'
import { BattleBoard } from '../features/battle/BattleBoard'
import { DialogView } from '../features/scene/DialogView'
import { Roster } from '../features/scene/Roster'
import { SceneBoard } from '../features/scene/SceneBoard'
import { Toasts } from '../components/Toasts'
import { ActionBar } from '../features/hud/ActionBar'
import { ChatDock } from '../features/hud/ChatDock'
import { DayStrip } from '../features/hud/DayStrip'
import { FunctionBar } from '../features/hud/FunctionBar'
import { PrimerCard } from '../features/hud/PrimerCard'
import { PanelRegistry, preloadPanels } from '../features/panels/PanelRegistry'
import { FUNC_PANELS } from '../features/panels/panelMeta'
import { closePanel, openPanel, togglePanel } from '../features/panels/panelApi'
import { gameClient } from '../core/GameClient'
import { syncAmbience } from '../game/ambience'
import { describeQuest, questTracks } from '../game/guide'
import { useDropFlash } from '../game/motion'
import { closestSpot, focusReach, nodeFocus, npcFocus, npcMark, portalFocus } from '../game/npc'
import { seasonVeil } from '../game/veil'
import { useProfile, useSession, useUi, useWorld } from '../stores/hooks'
import { uiStore } from '../stores/uiStore'

function goldText(value: number) {
  return Math.floor(Number(value) || 0).toLocaleString('zh-CN')
}

function whole(value: unknown) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.round(n) : 0
}

export function GameShell() {
  const mode = useSession((state) => state.mode)
  const connected = useSession((state) => state.connected)
  const displaced = useSession((state) => state.displaced)
  const profile = useProfile((state) => state.profile) as Record<string, any> | null
  const config = useProfile((state) => state.config)
  const news = useProfile((state) => state.news)
  const snap = useWorld((state) => state.snap)
  const intent = useWorld((state) => state.intent)
  const view = useWorld((state) => state.view)
  const dialog = useUi((state) => state.dialog) as Record<string, any> | null
  const panel = useUi((state) => state.panel)
  const ambience = useUi((state) => state.ambience)
  const pinnedQuest = useUi((state) => state.pinnedQuest)
  const [help, setHelp] = useState(false)
  const [menu, setMenu] = useState(false)
  const hpHurt = useDropFlash(() => Number(snap?.self?.hp))

  const mapId = snap?.mapId || profile?.mapId || ''
  const map = config?.maps?.find((item: any) => item.id === mapId)
  const self = snap?.self
  const hpPct = self ? Math.max(0, (self.hp / self.maxHp) * 100) : 0
  const mpPct = self ? Math.max(0, (self.mp / self.maxMp) * 100) : 0
  const expPct = profile?.expMax ? Math.max(0, (Number(profile.exp) / Number(profile.expMax)) * 100) : 0
  const period = String(profile?.period || 'day')
  const sky = String(profile?.weather?.id || 'clear')
  const veilName = seasonVeil(profile?.veils ?? config?.veils, mapId, period)?.name || ''
  const questLine = describeQuest((profile?.quests ?? []) as Parameters<typeof describeQuest>[0])
  const tracked = questTracks((profile?.quests ?? []) as Parameters<typeof questTracks>[0], pinnedQuest)
  const notice = news?.length ? news.map((item: any) => item.text).join('　　') : '浮岛旅团：点地图上的地名走路，点右边的「对话」或「战斗」。红字是通往别的地图的路。'
  const deployedBeast = profile?.pets?.find((item: { deployed?: boolean }) => item.deployed) ?? null
  const auraPet = profile?.pets?.find((item: { active: boolean }) => item.active) ?? null

  const npcs = (config?.npcs ?? []).filter((npc: any) => npc.mapId === mapId)
  const nodes = map?.nodes ?? []
  const portals = map?.portals ?? []
  const who = self ?? { x: profile?.x ?? 0, y: profile?.y ?? 0 }
  const near = closestSpot(
    [
      ...npcs.map((npc: any) => ({
        focus: npcFocus(npc.id),
        x: npc.x,
        y: npc.y,
        notice: focusReach(npcFocus(npc.id)) + 48,
        prompt: nearPrompt(npc, profile),
      })),
      ...nodes.map((node: any) => ({
        focus: nodeFocus(node.id),
        x: node.x,
        y: node.y,
        notice: focusReach(nodeFocus(node.id)) + 48,
        prompt: `采集${node.name}`,
      })),
      ...portals.map((portal: any) => ({
        focus: portalFocus(portal.x, portal.y),
        x: portal.x,
        y: portal.y,
        notice: focusReach(portalFocus(portal.x, portal.y)) + 48,
        prompt: `前往${portal.label}`,
      })),
    ],
    who.x,
    who.y,
  )

  const moving = intent?.kind === 'fight' ? '正在靠近目标'
    : intent?.kind === 'capture' ? '正在靠近，准备契约'
    : intent?.kind === 'snare' ? '正在靠近，准备野捕'
    : intent?.kind === 'move' && intent.act === 'interact' ? '正在走过去'
    : intent?.kind === 'move' ? '赶路中'
    : ''

  const weatherSoon = (() => {
    const until = Number(profile?.weatherUntil)
    if (!Number.isFinite(until)) return ''
    const left = until - Date.now()
    if (left <= 0) return '即将转换'
    const min = Math.max(1, Math.ceil(left / 60000))
    const next = profile?.weatherNext ? `转${profile.weatherNext}` : '转换'
    return `约 ${min} 分钟后${next}`
  })()

  useEffect(() => {
    syncAmbience(Boolean(ambience), String(profile?.weather?.id || 'clear'), String(profile?.period || 'day'))
  }, [ambience, profile?.weather?.id, profile?.period])

  useEffect(() => {
    preloadPanels()
  }, [])

  useEffect(() => {
    function onKey(ev: KeyboardEvent) {
      const tag = (ev.target as HTMLElement | null)?.tagName?.toLowerCase() ?? ''
      if (tag === 'input' || tag === 'textarea' || tag === 'select') {
        if (ev.key === 'Escape') (ev.target as HTMLElement).blur()
        return
      }
      if (ev.key === 'Escape') {
        uiStore.setState({ dialog: null, panel: '' })
        setHelp(false)
        setMenu(false)
        return
      }
      const currentDialog = uiStore.getState().dialog as Record<string, any> | null
      if (currentDialog) {
        const topics = Array.isArray(currentDialog.topics) ? currentDialog.topics : []
        const actions = Array.isArray(currentDialog.actions) ? currentDialog.actions : []
        const gifts = actions.filter((action: { id: string }) => action.id === 'gift')
        const services = actions.filter((action: { id: string }) => String(action.id).startsWith('open:'))
        const quests = topics.filter((topic: { kind: string }) => topic.kind === 'turnin' || topic.kind === 'accept')
        const choices = [...quests, ...gifts, ...services]
        if (ev.key === 'Enter') {
          const first = choices.find((item: { kind?: string }) => item.kind === 'turnin' || item.kind === 'accept')
          if (first) {
            ev.preventDefault()
            void chooseDialog(currentDialog.npcId, first.id)
          }
          return
        }
        if (ev.key >= '1' && ev.key <= '9') {
          const choice = choices[Number(ev.key) - 1]
          if (choice) {
            ev.preventDefault()
            void chooseDialog(currentDialog.npcId, choice.id)
          }
        }
        return
      }
      if (ev.key.toLowerCase() === 'e') {
        ev.preventDefault()
        if (!near) {
          gameClient.toast('附近没有可以互动的东西')
          return
        }
        gameClient.go(near.x, near.y, 'interact', near.focus)
        return
      }
      if (ev.key.toLowerCase() === 'g') {
        ev.preventDefault()
        gameClient.guard()
        return
      }
      if (ev.key >= '1' && ev.key <= '4') {
        ev.preventDefault()
        gameClient.send({ type: 'skill', slot: Number(ev.key) })
      }
      if (ev.key.toLowerCase() === 'f') gameClient.send({ type: 'skill', slot: 'pet' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [near])

  function goHome() {
    const doors = map?.portals ?? []
    const door = doors.find((portal: any) => portal.to === 'town_starfall') ?? doors[0]
    if (door) gameClient.go(door.x, door.y, 'interact', portalFocus(door.x, door.y))
    else openPanel('travel')
  }

  return (
    <>
      <AssistantView />
      <div className={['desk', 'atmo-' + period, sky === 'clear' ? '' : 'sky-' + sky, mode === 'assistant' ? 'tucked' : ''].filter(Boolean).join(' ')} inert={mode === 'assistant' ? true : undefined}>
        <header className="mast">
          <img className="mark" src="/art/fi-ui-emblem.jpg?v=q2" alt="" />
          <b className="brand">浮岛旅团</b>
          <div className="menu">
            <button className="btn slim" type="button" onClick={() => setMenu(!menu)}>功能</button>
            {menu ? (
              <div className="menu-pop">
                {FUNC_PANELS.map(([id, label]) => (
                  <button key={id} type="button" onClick={() => { togglePanel(id); setMenu(false) }}>{label}</button>
                ))}
              </div>
            ) : null}
          </div>
          <button className="btn slim" type="button" onClick={() => setHelp(!help)}>帮助</button>
          <div className="ticker"><span>{notice}</span></div>
          <div className="mast-user">
            <button className="name-link" type="button" title="角色和技能" onClick={() => openPanel('info')}>{profile?.name}</button>
            <span>Lv.{profile?.level}</span>
            <span>{goldText(Number(profile?.gold) || 0)} 金币</span>
            <button className="btn slim" type="button" onClick={() => void gameClient.setMode('assistant')}>助手</button>
            <button className="btn slim" type="button" onClick={() => gameClient.logout()}>离开</button>
          </div>
        </header>

        <div className="mapbar">
          <div className="place">
            <button className="map-name" type="button" title={self?.targetId ? '回到战斗画面' : map?.desc} onClick={() => { if (self?.targetId) gameClient.setView('battle') }}>
              {map?.name ?? '…'}
              {snap?.line ? <small> {snap.line} 线</small> : null}
            </button>
            {map && map.kind !== 'town' ? <button className="linkish home" type="button" onClick={goHome}>回城</button> : null}
            {self?.targetId && view === 'scene' ? <button className="linkish" type="button" onClick={() => gameClient.setView('battle')}>返回战斗</button> : null}
          </div>
          <div className="map-acts">
            {questLine ? <button className="quest-chip" type="button" title="点这里去交任务，或走到下一步" onClick={() => gameClient.pursue()}>{questLine}</button> : null}
            {near && !dialog ? <button className="near-act" type="button" title="按 E" onClick={() => gameClient.go(near.x, near.y, 'interact', near.focus)}>{near.prompt}</button> : null}
            {moving ? <span className="moving">{moving}</span> : null}
          </div>
          <div className="vitals" title={'生命 ' + whole(self?.hp) + '/' + whole(self?.maxHp) + '  法力 ' + whole(self?.mp) + '/' + whole(self?.maxMp) + '  经验 ' + whole(profile?.exp) + '/' + whole(profile?.expMax)}>
            <span className={['meter hp', hpHurt.value ? 'hurt' : ''].filter(Boolean).join(' ')}><em>血</em><i><b style={{ width: hpPct + '%' }} /></i><small>{whole(self?.hp)}/{whole(self?.maxHp)}</small></span>
            <span className="meter mp"><em>法</em><i><b style={{ width: mpPct + '%' }} /></i><small>{whole(self?.mp)}/{whole(self?.maxMp)}</small></span>
            <span className="meter xp"><em>经</em><i><b style={{ width: expPct + '%' }} /></i><small>{whole(profile?.exp)}/{whole(profile?.expMax)}</small></span>
          </div>
          <div className="map-meta">
            <span className="status">出战 {deployedBeast ? deployedBeast.name : '无'}</span>
            <span className="status">光环 {auraPet ? auraPet.name : '无'}</span>
            <span className="weather" title={(profile?.weather?.desc || '') + (weatherSoon ? ' · ' + weatherSoon : '')}>
              <i className={'sky-orb ' + (profile?.period || 'day')} />
              {profile?.weather?.name} · {profile?.periodName}
              {veilName ? <small> · {veilName}</small> : null}
              {weatherSoon ? <small>{weatherSoon}</small> : null}
            </span>
            <span className={connected ? 'conn' : 'conn warn'}><i />{displaced ? '已在其他窗口打开' : connected ? '在线' : '重连中'}</span>
          </div>
        </div>

        <div className="play">
          {view === 'battle' ? <BattleBoard /> : <SceneBoard />}
          <aside className="roster">
            <DayStrip />
            {tracked.length ? (
              <div className="quest-track">
                <b className="track-title">任务</b>
                {tracked.map((row: any) => (
                  <button key={row.id} className={[row.kind === 'main' ? 'main' : 'side', row.ready ? 'ready' : ''].filter(Boolean).join(' ')} type="button" onClick={() => gameClient.pursue(row.id)}>
                    <b><em className="lane">{row.kind === 'main' ? '主线' : '支线'}</em>{row.name}</b>{' '}
                    <small>{row.line}</small>
                    <i className="qtrack"><b style={{ width: Math.round(row.ratio * 100) + '%' }} /></i>
                  </button>
                ))}
              </div>
            ) : null}
            <Roster />
          </aside>
          {panel ? <button className="scrim" aria-label="关闭窗口" type="button" onClick={() => closePanel()} /> : null}
          {dialog ? <DialogView /> : null}
          {help ? (
            <section className="note">
              <header><b>怎么玩</b><button type="button" onClick={() => setHelp(false)}>关闭</button></header>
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
          ) : null}
          <PrimerCard />
          <PanelRegistry />
          <Toasts />
        </div>

        <div className="dock">
          <ActionBar />
          <ChatDock />
          <FunctionBar />
        </div>
      </div>
    </>
  )
}

async function chooseDialog(npcId: string | undefined, actionId: string) {
  if (!npcId || !actionId) return
  try {
    const result = await gameClient.act('/api/dialog', { npcId, action: actionId })
    uiStore.setState({ dialog: result.dialog ?? null })
    if (result.open) uiStore.setState({ panel: String(result.open) })
  } catch {
    /* 失败原因已经在 toast 里。 */
  }
}

function nearPrompt(npc: { id: string; name: string }, profile: { quests?: unknown[]; available?: unknown[] } | null) {
  const state = npcMark(npc, profile as Parameters<typeof npcMark>[1])
  if (state === 'turnin') return `和${npc.name}交差`
  if (state === 'offer') return `向${npc.name}接任务`
  if (state === 'progress') return `问问${npc.name}`
  return `和${npc.name}说话`
}
