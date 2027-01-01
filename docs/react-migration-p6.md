# V0.6.0 React 迁移 P6 发布准备

范围：React 替换 `web/`，默认工作区不再依赖 Vue 和 Pinia。生产构建、兼容和回滚要验证。不切换线上部署。

## 启动

```bash
npm run dev
```

- React：http://127.0.0.1:5180
- 游戏服：http://127.0.0.1:8787
- `/api` 和 `/ws` 仍走原来的代理
- 生产构建：`npm run build`，产物在 `web/dist`

旧存档用原来的邮箱和密码登录。令牌键仍是 `float_token`。

## 回滚到 Vue

前端出问题、数据库不用回滚时：

1. `npm run build:vue`
2. 用 `web-vue/dist` 替换当前前端静态文件
3. 继续使用原来的域名和 `/api`、`/ws`

开发时也可以 `npm run dev:vue`，打开 http://127.0.0.1:5182 。

## 兼容

- 两套前端使用同一套 REST / WebSocket 协议
- SQLite 结构不变
- 不改战斗、税、门和走路速度
