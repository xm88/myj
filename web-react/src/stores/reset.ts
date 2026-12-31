/** 测试用：把四个状态域恢复到启动初值。 */

import { initialProfile, profileStore } from './profileStore'
import { initialSession, sessionStore } from './sessionStore'
import { initialUi, uiStore } from './uiStore'
import { initialWorld, worldStore } from './worldStore'

export function resetStores() {
  sessionStore.setState(initialSession(), true)
  worldStore.setState(initialWorld(), true)
  profileStore.setState(initialProfile(), true)
  uiStore.setState(initialUi(), true)
}
