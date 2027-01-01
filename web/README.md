# web

V0.6.0 的默认网页客户端。React + Vite，开发端口 5180，构建目录 `web/dist`。

```bash
npm run dev
```

- 网页：http://127.0.0.1:5180
- `/api` 和 `/ws` 代理到 `127.0.0.1:8787`
- 旧存档登录后，令牌仍在 `localStorage` 的 `float_token`

类型检查：`npm run typecheck -w web`  
测试：`npm run test -w web`  
构建：`npm run build -w web`

Vue 回滚副本在 `web-vue/`。