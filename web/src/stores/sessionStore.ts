/** Session：登录令牌、启动、角色门槛、连接、重连等待和被其他窗口替换。 */

import { createStore } from 'zustand/vanilla'
import type { GameMode } from '../core/protocol'

export interface SessionState {
  token: string
  connected: boolean
  booting: boolean
  needCharacter: boolean
  displaced: boolean
  retryDelay: number
  mode: GameMode
}

export function readSavedToken(): string {
  try {
    return localStorage.getItem('float_token') || ''
  } catch {
    return ''
  }
}

export const initialSession = (): SessionState => ({
  token: readSavedToken(),
  connected: false,
  booting: true,
  needCharacter: false,
  displaced: false,
  retryDelay: 800,
  mode: 'play',
})

export const sessionStore = createStore<SessionState>(() => initialSession())
