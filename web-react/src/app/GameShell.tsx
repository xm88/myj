/** 登录后的壳：保留冒险 / 助手切换。地图、战斗和面板仍由后续阶段迁移。 */

import { AssistantView } from '../features/assistant/AssistantView'
import { gameClient } from '../core/GameClient'
import { useProfile, useSession, useUi, useWorld } from '../stores/hooks'

function goldText(value: number) {
  return Math.floor(Number(value) || 0).toLocaleString('zh-CN')
}

export function GameShell() {
  const mode = useSession((state) => state.mode)
  const connected = useSession((state) => state.connected)
  const displaced = useSession((state) => state.displaced)
  const name = useProfile((state) => state.profile?.name ?? '')
  const level = useProfile((state) => state.profile?.level ?? 0)
  const gold = useProfile((state) => state.profile?.gold ?? 0)
  const mapId = useProfile((state) => state.profile?.mapId ?? '')
  const snapMap = useWorld((state) => state.snap?.mapId ?? '')
  const panel = useUi((state) => state.panel)

  return (
    <>
      <AssistantView />
      <div className={mode === 'assistant' ? 'desk p2-desk tucked' : 'desk p2-desk'} inert={mode === 'assistant' ? true : undefined}>
        <header className="mast">
          <img className="mark" src="/art/fi-ui-emblem.jpg?v=q2" alt="" />
          <b className="brand">浮岛旅团</b>
          <div className="mast-user">
            <span className="name-link">{name}</span>
            <span>Lv.{level}</span>
            <span>{goldText(gold)} 金币</span>
            <span className={connected ? 'conn' : 'conn warn'}>
              <i />
              {connected ? '已连接' : displaced ? '已在别处打开' : '连接中'}
            </span>
            <button className="btn slim" type="button" onClick={() => void gameClient.setMode('assistant')}>
              助手
            </button>
            <button className="btn slim" type="button" onClick={() => gameClient.logout()}>
              离开
            </button>
          </div>
        </header>
        <section className="p2-stage">
          <div className="card">
            <header className="win-bar">冒险</header>
            <h1>已进入游戏</h1>
            <p className="lede">
              旧存档已经登录。点「助手」可切换到旅团助手，再点「回到冒险」回来。地图、战斗和功能面板仍在 Vue 客户端，地址
              http://127.0.0.1:5180 。
            </p>
            <ul className="facts">
              <li>角色：{name || '…'}</li>
              <li>地图：{snapMap || mapId || '…'}</li>
              <li>当前模式：{mode === 'assistant' ? '助手' : '冒险'}</li>
              {panel ? <li>待打开的面板：{panel}。面板迁移在后续阶段。</li> : null}
            </ul>
          </div>
        </section>
      </div>
    </>
  )
}
