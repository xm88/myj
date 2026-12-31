# V0.6.0 React 迁移 P0 基线

记录点：`main` 提交 `e196847a59a1439722ac7830ad3eea5c192ad6c8`（V0.5.2）。  
范围：只盘点现有 Vue 客户端，不改玩法、数值、美术、Go 服务和 SQLite。  
Vue 工作区仍是 `web/`。React 壳在后续 P1 另开 `web-react/`。

功能名按本提交源码抄写，不改字。

## 1. Vue 功能清单

客户端是 Vue 3 + Pinia + Vite。入口 `web/src/main.ts`，根视图 `web/src/App.vue`。未登录或未建角色走 `GateView.vue`，进世界后走 `ShellView.vue`。档案走 REST，坐标和战斗走 WebSocket。

### 账号

- 登录页标题「进入游戏」。按钮：「登录」「注册」「游客进入」。
- 游客进入会创建默认剑盾角色。注册后若没有角色，进入「创建角色」：「你是哪一位旅人」。
- 种族来自 `/api/weapons`：人族、魔族、仙族。武器：剑盾、巨剑、法杖、弓。
- 令牌存在 `localStorage` 的 `float_token`。REST 带 `Authorization: Bearer <jwt>`。
- 启动时拉 `/api/config`；有令牌再拉 `/api/profile`。档案 404 表示还要创建角色。

### 跨设备会话

- 进世界后连 `/ws?token=`。连上后客户端发 `{ "type": "mode", "mode": "play" }` 或 `"assistant"`。
- 同一角色被第二个窗口连上时，旧窗口收到 `replaced`，提示「这个角色已经在另一个窗口里打开」，并停止重连。关闭码 `4001` 是同一件事的备用信号。
- 令牌无效或还没有角色时关闭码是 `4003`，提示「登录已过期」。
- 断线后按 800ms 起倍增、上限 8 秒重连。被顶替后不再抢连接。

### 地图

- 地图：星落镇、翠叶森林、月光湖、赤岩矿坑、雷鸣峡谷、风鸣高地、古代遗迹。
- 点地面、地名、人或传送门走路。走近后按 E，或点名字后面的按钮。
- 相邻地图按成对的门拼成连续镜头。快照带 `chunks`、`gates`、`camera`。
- 右上小地图，左下坐标。世界地图可夹书签、插航标旗；书签不传送。
- 点怪物会走近并开战。名册分页：「人物」「怪物」「旅人」。

### 战斗

- 回合战斗视图：旅人、召唤兽、对手分列。轮到你时：「攻击」「技能」「物品」「防御」「逃跑」。
- 快捷键：1–4 技能，F 携带者的灵技，G 守势。可开「连招」。
- 契约、野捕。同伴号令：稳打、猛攻、照应、集火。
- 出手顺序、飘字、短读条。胜负、逃跑后回到地图。

### 经济

- 背包 60 格，仓库 80 格，分「杂物仓」「材料仓」「珍藏仓」。
- 商店买卖、制造、料理、合剂、淬炼。
- 跳市（拍卖）上架、购买、取回。摆摊、当面交易。旅税按服务器结算。
- 派遣：短途侦察、半小时、两小时、四小时、八小时。开发模式可「立刻完成」。

### 社交

- 聊天频道：当前、世界、队伍、公会、私聊、传闻、系统。
- 招呼：招手、作揖、喝彩。
- 好友、同行、驿站、名帖、路谊 / 引路。
- 组队、队伍方向：跟上、打怪、采集、回镇。
- 公会：创建、加入、离开、捐献、公告、点卯。

### 镇上活动

日程条和功能栏里的现用名称：

小事、抛竿、采露、茶席、河灯、巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、北坪、师席、鸢场、星台、酒肆、扇庄、花铺、伞铺、糕饼铺、糖画摊、彩结摊、引路。

功能栏还有：任务、图鉴、道具、灵兽、派遣、制造、跳市、商店、公会、坐骑、染色、衣橱、功绩、遗迹、队伍、好友、名帖、角色、地图、摆摊、交易。

巷里含抚琴、对弈、喂雀、檐下躲雨。院落含扫阶、晾巾、汲水、贴笺。其余摊位各有做、换、拂、问四件小事。做成一件会亮对应功绩印，印只在功绩板上。

### 视觉行为（含 V0.5.2 动作标记）

- 界面是暖色羊皮纸和木框。角色是圆头短袍矢量造型，对话立绘、附近名册和战斗立绘共用一套。
- 天气和时段会染画面。星落镇白天、翠叶森林清晨和白天有时令细雨。
- 系统开了「减少动态效果」时，呼吸、走路和其它动效停住，人和字还在。
- V0.5.2 地图动作标记：自己和旁边的旅人共用一层字，贴在名牌上方。
- 动作字段按 `web/src/game/actionMarks.ts` 的 `ACTION_FIELDS`，分类为：巷里、院落、龛前、西圃、东塾、南灶、槽棚、磨坊、绣棚、窑棚、镇北坪、师席、鸢场、星台、酒肆、扇庄、花铺、伞铺、糕饼铺、糖画摊、彩结摊。
- 茶席、表情、称号和任务提示仍走原来的气泡，不进这一层。不同活动里的「问」按字段分开。
- 单个动作贴在名牌上方；多个动作排成最多两行、四列的紧凑网格；超过 8 格收成 `+N`。
- 靠近地图上边缘时改到下方或侧边。标记不接收点击。减少动态效果时标记不再做位移动画。

主要 Vue 文件：

| 文件 | 作用 |
| --- | --- |
| `web/src/views/GateView.vue` | 登录、注册、游客、创建角色 |
| `web/src/views/ShellView.vue` | 冒险壳、名册、聊天、日程条 |
| `web/src/stores/game.ts` | Pinia：令牌、档案、快照、意图 |
| `web/src/components/SceneBoard.vue` | 地图场景和动作标记 |
| `web/src/components/BattleBoard.vue` | 回合战斗 |
| `web/src/components/Panels.vue` | 功能弹窗 |
| `web/src/components/AssistantView.vue` | 助手 |
| `web/src/components/ActorActionMarks.vue` | 名牌上方动作字 |
| `web/src/api.ts` | REST 客户端 |

## 2. 视觉截图

仓库 `docs/` 目前不存放图片。P0 截图附在本分支的拉取请求里，不提交进 Git。

| 画面 | 说明 |
| --- | --- |
| 登录门 | 「进入游戏」，登录 / 注册 / 游客进入 |
| 星落镇 | 游客进入并跳过新手后的城镇场景 |
| 对话 | 走近铁匠霍特后的对话窗 |
| 翠叶森林 | 从西门进入后的野外场景 |
| 战斗 | 对史莱姆开战，第 1 回合「请出手」 |
| 动作标记 | 伞架「撑伞」后，名牌上方出现「撑」 |

## 3. 客户端实际使用的协议

下列路径和消息来自本提交 Vue 源码检索，以及本机对现网开发服的实测。没有补写客户端未调用的接口。`/api/health` 给开发脚本和健康检查用，Vue 页面本身不请求它。`/api/leaderboard` 未在 Vue 源码中出现。

开发代理与现有 Vue 相同：浏览器访问同源 `/api` 和 `/ws`，Vite 转到 `127.0.0.1:8787`。

### REST：页面启动和登录

| 方法 | 路径 | 谁调用 |
| --- | --- | --- |
| GET | `/api/config` | `game.boot()` |
| GET | `/api/weapons` | `GateView.vue` |
| POST | `/api/auth/login` | 登录 |
| POST | `/api/auth/register` | 注册 |
| POST | `/api/auth/guest` | 游客进入 |
| POST | `/api/characters` | 创建角色 |
| GET | `/api/profile` | 启动、刷新、收到 `dirty` 之后 |
| GET | `/api/news` | 冒险壳、助手 |
| GET | `/api/chat?channel=` | 切频道时拉历史 |
| GET | `/api/album` | 图鉴 |
| GET | `/api/market` | 跳市 |
| GET | `/api/mail` | 好友 / 驿站 |
| GET | `/api/friends` | 好友 |
| GET | `/api/guilds` | 公会 |
| GET | `/api/party` | 队伍 |
| GET | `/api/stalls` | 摆摊列表 |
| GET | `/api/stall?id=` | 某一摊 |

### REST：`game.act` 提交的动作

角色与物品：`/api/equip` `/api/unequip` `/api/use` `/api/storage` `/api/dye` `/api/sash` `/api/mark` `/api/mark/forget` `/api/manual` `/api/skills` `/api/attributes` `/api/attributes/reset` `/api/shop/buy` `/api/shop/sell` `/api/craft` `/api/blend` `/api/temper` `/api/travel` `/api/mount` `/api/title` `/api/day/claim` `/api/look/save` `/api/look/wear` `/api/look/drop` `/api/emote` `/api/dialog`

灵伴与派遣：`/api/pets/active` `/api/pets/deploy` `/api/pets/rest` `/api/pets/feed` `/api/pets/teach` `/api/pets/fuse` `/api/dispatches` `/api/dispatches/claim` `/api/dispatches/finish`

经济与社交：`/api/market/list` `/api/market/buy` `/api/market/cancel` `/api/guilds` `/api/guilds/join` `/api/guilds/leave` `/api/guilds/donate` `/api/guilds/notice` `/api/guilds/roll` `/api/mail/claim` `/api/mail/send` `/api/mail/read` `/api/friends/request` `/api/friends/accept` `/api/friends/remove` `/api/friends/pledge` `/api/friends/break` `/api/party/invite` `/api/party/join` `/api/party/leave` `/api/party/order` `/api/party/aim` `/api/trail/ask` `/api/trail/accept` `/api/trail/decline` `/api/trail/cancel` `/api/trail/line` `/api/trail/leave` `/api/stall/open` `/api/stall/sign` `/api/stall/list` `/api/stall/unlist` `/api/stall/close` `/api/stall/buy` `/api/trade/invite` `/api/trade/offer` `/api/trade/lock` `/api/trade/confirm` `/api/trade/cancel`

镇上与路上：`/api/cast` `/api/pinch` `/api/visit` `/api/bookmark` `/api/bookmark/forget` `/api/bookmark/open` `/api/tea` `/api/lamp` `/api/qin` `/api/board` `/api/birds` `/api/eave` `/api/sweep` `/api/linen` `/api/well` `/api/slip` `/api/scent` `/api/bell` `/api/offer` `/api/greet` `/api/soil` `/api/twig` `/api/leaf` `/api/bed` `/api/ink` `/api/sheet` `/api/desk` `/api/say` `/api/wood` `/api/bowl` `/api/soot` `/api/stove` `/api/hay` `/api/mash` `/api/trough` `/api/oat` `/api/grind` `/api/sieve` `/api/quern` `/api/mill` `/api/needle` `/api/motif` `/api/frame` `/api/loom` `/api/blank` `/api/glaze` `/api/wheel` `/api/kiln` `/api/brew` `/api/pair` `/api/anvil` `/api/gilt` `/api/seat` `/api/drill` `/api/errand` `/api/lift` `/api/face` `/api/reel` `/api/kite` `/api/gaze` `/api/chart` `/api/wipe` `/api/star` `/api/warm` `/api/mug` `/api/slab` `/api/wine` `/api/spread` `/api/vane` `/api/swish` `/api/fan` `/api/arrange` `/api/bloom` `/api/vase` `/api/flora` `/api/hoist` `/api/canopy` `/api/whisk` `/api/parasol` `/api/steam` `/api/cake` `/api/tray` `/api/pastry` `/api/paint` `/api/candy` `/api/plank` `/api/sugar` `/api/braid` `/api/cord` `/api/fray` `/api/knot`

聊天发送走 WebSocket `{ "type": "chat" }`，不走 `POST /api/chat`。Vue 源码里没有 `POST /api/chat`。

### WebSocket：客户端发出

源码里实际 `send` 的类型：

```json
{ "type": "mode", "mode": "play" }
{ "type": "input", "x": 0, "y": 0, "destX": 720, "destY": 340 }
{ "type": "target", "id": null }
{ "type": "interact", "focus": "npc:npc_smith" }
{ "type": "skill", "slot": 1 }
{ "type": "guard" }
{ "type": "engage" }
{ "type": "bout", "action": "attack" }
{ "type": "capture" }
{ "type": "snare" }
{ "type": "chat", "channel": "world", "text": "晚上好" }
```

`skill.slot` 也可以是 `"dodge"` 或 `"pet"`。回合里 `bout.action` 还有 `skill`、`item`、`defend`、`flee`。

### WebSocket：客户端接收

`game.ts` 处理：`snapshot`、`dirty`、`toast`、`dialog`、`chat`、`news`、`trade`、`world`、`replaced`。

### 实测样本

采集时间：2026-12-31。服务版本 `0.5.2`。令牌已抹掉。

`GET /api/health`：

```json
{ "devTools": true, "language": "go", "ok": true, "period": "night", "version": "0.5.2", "weather": "rain" }
```

同一次基线里更早的一次健康检查天气是 `clear`，说明天气会变，样本只代表当时那一次。

`GET /api/weapons`（节选）：

```json
{
  "races": [
    { "id": "human", "name": "人族", "blurb": "五项一起长，没有短板。", "growth": "体力 +1，魔力 +1，力量 +1，敏捷 +1，耐力 +1" },
    { "id": "demon", "name": "魔族" },
    { "id": "immortal", "name": "仙族" }
  ],
  "weapons": [
    { "id": "sword_shield", "name": "剑盾", "blurb": "扛得住，适合和灵伴慢慢磨。" },
    { "id": "greatsword", "name": "巨剑" },
    { "id": "staff", "name": "法杖" },
    { "id": "bow", "name": "弓" }
  ]
}
```

`POST /api/auth/guest` 请求体 `{}`，响应含 `token`。随后 `GET /api/profile` 返回 200，档案含角色、背包、染色列表等。当时 `GET /api/news` 为 `{ "news": [] }`，`GET /api/chat?channel=map` 为 `{ "messages": [] }`。

Vue 游客进入时，浏览器实际打到的 REST 包括：`GET /api/config`、`GET /api/weapons`、`POST /api/auth/guest`、`GET /api/profile`、`GET /api/news`、`GET /api/chat?channel=map`、`GET /api/chat?channel=world`。伞架撑伞时还有 `POST /api/hoist`，成功后再拉 `/api/profile`。

直连游戏服 WebSocket `/ws?token=`，连上后发送 `{ "type": "mode", "mode": "play" }`，先收到：

```json
{
  "type": "world",
  "period": "night",
  "periodName": "夜晚",
  "weather": { "id": "rain", "name": "雨", "desc": "翠叶森林里的森林猫更容易现身，也更好契约。" },
  "weatherNext": "雷暴"
}
```

随后收到 `snapshot`。当时样本里 `camera` 为 `1100`，`chunks` 含星落镇和翠叶森林，邻图怪物以 `afar: true` 出现，例如史莱姆 `hp` 58。星落镇快照里还有镇上活动列表，例如 `canopies`。

Vue 开发页还会连 Vite 自己的热更新 WebSocket。那条连接不是游戏协议，不记进迁移范围。

## 4. 性能基线

只记录这次实际测到的数。没有测到的项目不补。

### 测量环境

- 机器：KVM 虚拟机，4 个 vCPU，型号报成 Intel Xeon。
- `MemTotal` 16387336 kB。测量时 `MemAvailable` 约 4668960 kB。
- 同时读到 `balloon_inflate=2621440`（按 4 KiB 页约 10 GiB）。这是虚拟机气球，不能把 `free` 的可用内存直接当成整机上限。
- 浏览器：headless Chrome，参数含 `--disable-gpu`。这不是带 GPU 的玩家桌面。
- 前端：Vite 开发服 `127.0.0.1:5180`。游戏服：`127.0.0.1:8787`。

### 实际测到的数

| 项目 | 测到的值 | 说明 |
| --- | --- | --- |
| `GET /api/health` 8 次耗时 | 16.63, 5.30, 1.24, 0.86, 0.94, 0.73, 0.64, 0.73 ms | 本机直连 8787，含读完 JSON |
| 打开登录页到出现「游客进入」 | 1021 ms | Puppeteer `networkidle0` 之后等到按钮 |
| 点「游客进入」到出现 `.scene` | 831 ms | 含游客建号和进镇 |
| 登录页 Navigation Timing | `domContentLoaded` 129.2 ms，`loadEventEnd` 146.6 ms，`transferSize` 1007 | 开发服，HTML 很小 |
| 进镇后 `performance.memory` | `usedJSHeapSize` 14375530，`totalJSHeapSize` 29506578，`jsHeapSizeLimit` 4395630592 | 仅 Chrome 暴露的 JS 堆 |
| 进镇后 CDP `JSHeapUsedSize` | 9967460 | 与上一行采样时刻不同 |
| 走完对话、战斗尝试和撑伞后 CDP 堆 | `JSHeapUsedSize` 18260608，`JSHeapTotalSize` 68272128 | 同一页继续操作之后 |
| 进镇后 DOM | Nodes 2997，JSEventListeners 247 | CDP `page.metrics()` |
| 上述操作之后 DOM | Nodes 3140，JSEventListeners 252 | 同一页 |
| headless `requestAnimationFrame` 3 秒 | 181 帧，3005.4 ms，约 60.22 帧/秒 | 只说明这个 headless 环境里 rAF 回调次数，不是 GPU 游戏帧率 |
| Vite 开发进程 RSS | 230688 KB | 测量当时 `ps` |
| Go 游戏服进程 RSS | 22332 KB | `exe/server` |
| `npm run build` 产物 | `index.html` 0.75 kB，CSS 111.19 kB（gzip 21.53 kB），JS 633.90 kB（gzip 166.72 kB） | Vite 报了超过 500 kB 的 chunk 警告 |

没有在真机独显、也没有在 headed 浏览器里复测帧率。上面的 60 帧不能当成玩家机器上的战斗帧率。

## 5. 现有测试和构建

在本提交、依赖安装之后执行。

### `npm test`

命令：仓库根目录 `npm test`，即 `npm run test -w server && npm run test -w web`。

- Go：`ok float-island/server`。第一次完整跑约 12.738s，之后有缓存。
- Web 单元：`actionMarks` 5 条、`markLayout` 8 条，共 13 通过，0 失败。
- 浏览器回归：打印 `action mark browser regression passed`。

补充：若测试脚本自己拉起 5180 / 8787，现有 `web/scripts/action-marks.browser.mjs` 在打印通过后可能不退出，因为子进程 stdio 管道还开着。先手动开好服务再跑 `npm test` 时，整条命令以 0 退出。这是基线现象，P0 不改测试脚本。

### `npm run build`

命令：仓库根目录 `npm run build`，即 `npm run build -w web`。

- 成功，`vite v6.4.3`，74 个模块，约 3.21s。
- 警告：部分 chunk 超过 500 kB。未改分包。

## 6. P0 明确不做的事

- 不替换、不改写 `web/`。
- 不迁移 GameClient、Pinia store、登录、地图、战斗、面板。
- 不改 Go 服务、SQLite、玩法数值和美术。
