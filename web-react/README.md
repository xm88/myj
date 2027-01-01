# web-react

V0.6.0 的临时 React 工作区。P3 已迁地图场景：镜头、地块、人物、NPC、移动、互动和动作标记。不替代 `web/` 里的 Vue 客户端。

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

旧存档登录：在 React 登录页填原来的邮箱和密码。令牌仍存在 `localStorage` 的 `float_token`。登录后进入地图，可点地走路、找 NPC 对话、按 E 互动，也可点「助手」或「回到冒险」切换模式。战斗界面和功能面板还在 Vue。

类型检查：`npm run typecheck -w web-react`  
测试：`npm run test -w web-react`  
构建：`npm run build -w web-react`
