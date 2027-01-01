/** 面板共用的打开、关闭、指令和按需列表。快照不走这里，避免地图刷新带动面板。 */

import { api } from '../../core/api'
import { gameClient } from '../../core/GameClient'
import { profileStore } from '../../stores/profileStore'
import { uiStore } from '../../stores/uiStore'
import { worldStore } from '../../stores/worldStore'

export function openPanel(id: string) {
  uiStore.setState({ panel: id })
}

export function closePanel() {
  uiStore.setState({ panel: '' })
}

export function togglePanel(id: string) {
  uiStore.setState({ panel: uiStore.getState().panel === id ? '' : id })
}

export function act(path: string, body?: unknown) {
  return gameClient.act(path, body)
}

export function go(x: number, y: number, actName?: 'interact', focus?: string) {
  gameClient.go(x, y, actName, focus)
}

export async function loadSide() {
  const panel = uiStore.getState().panel
  if (panel === 'market') {
    const data = await api<{ orders: unknown[] }>('/api/market')
    profileStore.setState({ market: data.orders })
  }
  if (panel === 'social') {
    const mail = await api<{ mail: unknown[] }>('/api/mail')
    const friends = await api<{ friends: unknown[] }>('/api/friends')
    profileStore.setState({ mail: mail.mail, friends: friends.friends })
  }
  if (panel === 'guild') {
    const data = await api<{ guilds: unknown[] }>('/api/guilds')
    profileStore.setState({ guilds: data.guilds })
  }
  if (panel === 'party') {
    const data = await api<{ party: unknown }>('/api/party')
    profileStore.setState({ party: data.party })
  }
}

export function openWhisper(name: string) {
  const ui = uiStore.getState()
  uiStore.setState({ whisperName: name, whisperTick: ui.whisperTick + 1, panel: '' })
}

export function currentMapId() {
  return worldStore.getState().snap?.mapId || profileStore.getState().profile?.mapId || ''
}
