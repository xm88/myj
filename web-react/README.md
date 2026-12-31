# web-react

V0.6.0 的临时 React 工作区。现在只有 P1 迁移壳，不替代 `web/` 里的 Vue 客户端。

```bash
# 先保证游戏服在 8787
npm run dev -w server

# Vue 仍在 5180
npm run dev -w web

# React 壳在 5181
npm run dev -w web-react
```

- Vue：http://127.0.0.1:5180
- React 壳：http://127.0.0.1:5181
- `/api` 和 `/ws` 仍代理到 `127.0.0.1:8787`
- 静态资源共用 `web/public`

类型检查：`npm run typecheck -w web-react`
