/** 根视图：启动时恢复游戏状态，根据加载、登录和角色创建状态切换界面。 */

import { useEffect } from 'react'
import { gameClient } from '../core/GameClient'
import { GateView } from '../features/auth/GateView'
import { useSession } from '../stores/hooks'
import { GameShell } from './GameShell'

export default function App() {
  const booting = useSession((state) => state.booting)
  const token = useSession((state) => state.token)
  const needCharacter = useSession((state) => state.needCharacter)

  useEffect(() => {
    void gameClient.boot()
  }, [])

  if (booting) return <p className="gate boot-line">正在进入游戏…</p>
  if (!token || needCharacter) return <GateView />
  return <GameShell />
}
