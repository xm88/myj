# web-vue

V0.5.2 的 Vue 客户端副本，只用于回滚。默认 `npm run dev` 不会启动它。

```bash
# 开发回滚页
npm run dev:vue

# 生产回滚构建
npm run build:vue
```

- 开发：http://127.0.0.1:5182
- 构建产物：`web-vue/dist`
- `/api` 和 `/ws` 仍代理到 `127.0.0.1:8787`
- 静态资源共用 `web/public`
- 回滚前端时不要改 SQLite，也不要改 Go 服务

旧存档仍用 `float_token`。
