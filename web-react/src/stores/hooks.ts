/** React 只通过选择器订阅 Zustand vanilla store，禁止读取整份快照。 */

import { useStore } from 'zustand'
import { profileStore, type ProfileState } from './profileStore'
import { sessionStore, type SessionState } from './sessionStore'
import { uiStore, type UiState } from './uiStore'
import { worldStore, type WorldState } from './worldStore'

export function useSession<T>(selector: (state: SessionState) => T): T {
  return useStore(sessionStore, selector)
}

export function useWorld<T>(selector: (state: WorldState) => T): T {
  return useStore(worldStore, selector)
}

export function useProfile<T>(selector: (state: ProfileState) => T): T {
  return useStore(profileStore, selector)
}

export function useUi<T>(selector: (state: UiState) => T): T {
  return useStore(uiStore, selector)
}
