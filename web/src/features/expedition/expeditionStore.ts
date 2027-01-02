/** PC 和手机共用的远征列表。刷新失败时保留上次有效数据，避免两边各自清空。 */

import { createStore } from 'zustand/vanilla'
import { api } from '../../core/api'
import { gameClient } from '../../core/GameClient'
import {
  EMPTY_EXPEDITION_LIST,
  asExpeditionList,
  type ExpeditionList,
  type ExpeditionView,
} from './expeditionTypes'

export type ExpeditionStoreState = {
  list: ExpeditionList
  loaded: boolean
  error: string
  stale: boolean
  busyKey: string
  choiceNames: Record<string, string>
}

export const initialExpeditionState = (): ExpeditionStoreState => ({
  list: EMPTY_EXPEDITION_LIST,
  loaded: false,
  error: '',
  stale: false,
  busyKey: '',
  choiceNames: {},
})

export const expeditionStore = createStore<ExpeditionStoreState>(() => initialExpeditionState())

let ticket = 0
let session = 0
let inflight: Promise<ExpeditionList | null> | null = null

function sameSession(mine: number) {
  return mine === session
}

function rememberChoices(list: ExpeditionList, previous: Record<string, string>) {
  const next = { ...previous }
  const rows = [...list.active, ...list.history]
  for (const exp of rows) {
    if (exp.choiceId && exp.choiceName) next[`${exp.id}:${exp.choiceId}`] = exp.choiceName
    for (const choice of exp.choices ?? []) {
      if (choice.id && choice.name) next[`${exp.id}:${choice.id}`] = choice.name
    }
  }
  return next
}

export function rememberedChoiceName(exp: ExpeditionView | null | undefined): string {
  if (!exp?.choiceId) return ''
  return expeditionStore.getState().choiceNames[`${exp.id}:${exp.choiceId}`] ?? ''
}

export function resetExpeditionStore() {
  ticket += 1
  session += 1
  inflight = null
  expeditionStore.setState(initialExpeditionState(), true)
}

async function fetchList(mine: number): Promise<ExpeditionList | null> {
  try {
    const data = asExpeditionList(await api<ExpeditionList>('/api/expeditions'))
    if (mine !== ticket) return data
    const current = expeditionStore.getState()
    expeditionStore.setState({
      list: data,
      loaded: true,
      error: '',
      stale: false,
      choiceNames: rememberChoices(data, current.choiceNames),
    })
    return data
  } catch (err) {
    if (mine !== ticket) return null
    const text = err instanceof Error ? err.message : '远征列表没有取到'
    const current = expeditionStore.getState()
    expeditionStore.setState({
      loaded: true,
      error: text,
      stale: current.loaded,
    })
    return null
  }
}

export function loadExpeditions(force = false): Promise<ExpeditionList | null> {
  if (!force && inflight) return inflight
  const mine = ++ticket
  const pending = fetchList(mine).finally(() => {
    if (inflight === pending) inflight = null
  })
  inflight = pending
  return pending
}

export async function runExpeditionAction(
  path: string,
  body: Record<string, unknown>,
  busyKey: string,
): Promise<boolean> {
  if (expeditionStore.getState().busyKey) return false
  const mine = session
  expeditionStore.setState({ busyKey, error: '' })
  try {
    await api(path, body)
    if (!sameSession(mine)) return false
    await gameClient.refresh()
    if (!sameSession(mine)) return false
    await loadExpeditions(true)
    return sameSession(mine)
  } catch (err) {
    if (!sameSession(mine)) return false
    const text = err instanceof Error ? err.message : '没做成'
    gameClient.toast(text)
    await loadExpeditions(true)
    if (!sameSession(mine)) return false
    expeditionStore.setState({ error: text })
    return false
  } finally {
    if (sameSession(mine)) expeditionStore.setState({ busyKey: '' })
  }
}
