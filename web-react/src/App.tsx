/** P1 迁移壳：证明 React 开发服能独立打开，并核对共用的 /api 代理。 */

import { useEffect, useState } from 'react'

type Health = {
  ok?: boolean
  version?: string
  language?: string
  weather?: string
  period?: string
}

export default function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [healthError, setHealthError] = useState('')

  useEffect(() => {
    let cancelled = false
    fetch('/api/health')
      .then(async (response) => {
        const data = (await response.json()) as Health
        if (!response.ok) throw new Error('健康检查失败')
        if (!cancelled) setHealth(data)
      })
      .catch((err: unknown) => {
        if (!cancelled) setHealthError(err instanceof Error ? err.message : '游戏服没有响应')
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main className="shell">
      <section className="card">
        <header className="win-bar">浮岛旅团</header>
        <img className="emblem" src="/art/fi-ui-emblem.jpg?v=q2" alt="" />
        <p className="kicker">V0.6.0 React 迁移 · P1</p>
        <h1>这是迁移壳，不是已经迁完的游戏</h1>
        <p className="lede">
          当前可玩客户端仍是 Vue，地址 http://127.0.0.1:5180 。这一页只证明 React + TypeScript
          能在 5181 独立启动，并继续走原来的 /api 和 /ws 代理。
        </p>
        <ul className="facts">
          <li>没有迁移登录、地图、战斗、面板，也没有接 Pinia。</li>
          <li>没有改玩法、数值、美术、Go 服务和 SQLite。</li>
          <li>静态图继续用 Vue 工作区里的 /art 资源。</li>
        </ul>
        <dl className="health">
          <div>
            <dt>开发端口</dt>
            <dd>5181</dd>
          </div>
          <div>
            <dt>游戏服健康检查</dt>
            <dd>
              {health
                ? `${health.ok ? '可用' : '异常'} · ${health.version ?? '未知版本'} · ${health.language ?? ''}`
                : healthError || '正在询问 /api/health …'}
            </dd>
          </div>
        </dl>
        <p className="hint">
          要走路、对话或开战，请回到 Vue。P2 及之后才开始迁 GameClient、store 和各个界面。
        </p>
      </section>
    </main>
  )
}
