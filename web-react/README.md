# web-react

V0.6.0 的临时 React 工作区。P2 已迁登录、角色创建、助手和会话核心，不替代 `web/` 里的 Vue 客户端。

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

旧存档登录：在 React 登录页填原来的邮箱和密码。令牌仍存在 `localStorage` 的 `float_token`。登录后可点「助手」或「回到冒险」切换模式。地图、战斗和面板还在 Vue。

类型检查：`npm run typecheck -w web-react`  
测试：`npm run test -w web-react`  
构建：`npm run build -w web-react`
