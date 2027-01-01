# web-react

V0.6.0 的临时 React 工作区。P5 已迁功能面板、聊天、底栏和右侧功能栏。不替代 `web/` 里的 Vue 客户端。

```bash
# 先保证游戏服在 8787
npm run dev -w server

# Vue 仍在 5180
npm run dev -w web

# React 在 5181
npm run dev -w web-react
```

- Vue：http://127.0.0.1:5180
- React：http://127.0.0.1:5181
- `/api` 和 `/ws` 仍代理到 `127.0.0.1:8787`
- 静态资源共用 `web/public`
- 根目录 `npm run dev` 仍只启动游戏服和 Vue

旧存档登录：在 React 登录页填原来的邮箱和密码。令牌仍存在 `localStorage` 的 `float_token`。登录后进入地图，可点地走路、找 NPC 对话、按 E 互动，也可点怪物开战。开战之后按速度轮流出手，可以攻击、放技能、吃药、防御或逃跑。点「助手」或「回到冒险」切换模式。顶栏「功能」、底栏技能和聊天、右侧功能栏和日程条都能打开原来的面板。

类型检查：`npm run typecheck -w web-react`  
测试：`npm run test -w web-react`  
构建：`npm run build -w web-react`
