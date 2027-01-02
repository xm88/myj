# web

V0.6.1 的默认网页客户端。React + Vite，开发端口 5180，构建目录 `web/dist`。

```bash
npm run dev
```

- 网页：http://127.0.0.1:5180
- `/api` 和 `/ws` 代理到 `127.0.0.1:8787`
- 旧存档登录后，令牌仍在 `localStorage` 的 `float_token`

类型检查：`npm run typecheck -w web`  
测试：`npm run test -w web`  
构建：`npm run build -w web`

浏览器回归会自己拉起隔离数据库上的游戏服和网页，默认端口 `18787` / `15180`，不占用日常开发的 `8787` / `5180`。产物目录、Chrome 路径和端口可用环境变量覆盖：

- `FLOAT_TEST_ARTIFACTS` 或 `BROWSER_ARTIFACTS`：截图和日志目录。未设置时，若存在 `/opt/cursor/artifacts` 就用它，否则用系统临时目录
- `CHROME_PATH` 或 `PUPPETEER_EXECUTABLE_PATH`：浏览器可执行文件。未设置时按 PATH 和 Windows / macOS / Linux 常见安装位置查找
- `FLOAT_TEST_API_PORT` / `FLOAT_TEST_WEB_PORT`：测试用端口
- 网页开发端口和代理目标也可分别用 `FLOAT_WEB_PORT`、`FLOAT_API_ORIGIN` 覆盖；不设时仍是 `5180` 和 `http://127.0.0.1:8787`

回归会顺序跑动作标记、当面交易、普通派遣领取、跨端接续，以及「云海失航」的电脑接取、手机侦察、选路探索和交付。新接取的采集目标绑定翠叶森林，月光湖同类采集不能推进；只有隔离库里改成旧快照的已接实例，才继续按资源种类兼容。远征侦察仍是 60 秒；开发服可用已有的 `/api/dispatches/finish` 提前结束，生产模式会拒绝这个测试开关。

```bash
npm run test:browser -w web
```

Vue 回滚副本在 `web-vue/`。