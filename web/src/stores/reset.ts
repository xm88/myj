/** 测试用：把四个状态域恢复到启动初值。 */

import { initialProfile, profileStore } from './profileStore'
import { initialSession, sessionStore } from './sessionStore'
import { initialUi, uiStore } from './uiStore'
import { initialWorld, worldStore } from './worldStore'
import { initialPick, pickStore } from '../features/panels/panelPick'
import { handoffStore, initialHandoff } from '../features/panels/panelHandoff'
import { resetExpeditionStore } from '../features/expedition/expeditionStore'

export function resetStores() {
  sessionStore.setState(initialSession(), true)
  worldStore.setState(initialWorld(), true)
  profileStore.setState(initialProfile(), true)
  uiStore.setState(initialUi(), true)
  pickStore.setState(initialPick(), true)
  handoffStore.setState(initialHandoff(), true)
  resetExpeditionStore()
}
