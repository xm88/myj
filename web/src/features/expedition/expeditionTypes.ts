/** 远征列表和详情的服务器字段。进度、选择和奖励都以这些值为准。 */

export type ExpeditionObjective = {
  key: string
  stage: string
  type: string
  target: string
  text: string
  current: number
  need: number
}

export type ExpeditionChoice = {
  id: string
  name: string
  encounterId?: string
}

export type ExpeditionReward = {
  id?: string
  exp?: number
  gold?: number
  flag?: string
  items?: { itemId: string; count: number }[]
}

export type ExpeditionDispatch = {
  id: string
  petId: string
  status: string
  startedAt: number
  endsAt: number
  ready: boolean
}

export type ExpeditionView = {
  id: string
  templateId: string
  templateVersion?: number
  name: string
  desc: string
  status: string
  statusName: string
  stage: string
  choiceId: string
  revision: number
  weatherId?: string
  period?: string
  createdAt?: number
  updatedAt?: number
  claimedAt?: number | null
  giverId?: string
  turninId?: string
  minLevel?: number
  mapId?: string
  kind?: string
  choices?: ExpeditionChoice[]
  objectives?: ExpeditionObjective[]
  reward?: ExpeditionReward
  dispatch?: ExpeditionDispatch
  scoutReady?: boolean
}

export type ExpeditionOffer = {
  templateId: string
  name: string
  desc: string
  kind?: string
  minLevel: number
  giverId?: string
  mapId?: string
}

export type ExpeditionList = {
  available: ExpeditionOffer[]
  active: ExpeditionView[]
  history: ExpeditionView[]
}

export const EMPTY_EXPEDITION_LIST: ExpeditionList = {
  available: [],
  active: [],
  history: [],
}

export function scoutHint(exp: ExpeditionView): string | null {
  if (exp.status === 'preparing') {
    return '远征已接下。请在手机助手里派出探索灵兽侦察，电脑这边不会替你派出，也不会编造侦察结果。'
  }
  if (exp.status === 'scouting') {
    if (exp.scoutReady) {
      return '侦察已经回来。请在手机上领取线索，电脑这边不会替你结算线索。'
    }
    return '侦察正在进行。线索还没回来，进度以服务器为准。'
  }
  return null
}

export function choiceName(exp: ExpeditionView): string {
  const hit = (exp.choices ?? []).find((row) => row.id === exp.choiceId)
  if (hit) return hit.name
  if (exp.choiceId === 'wreck') return '调查船骸'
  if (exp.choiceId === 'rescue') return '解救旅人'
  if (exp.choiceId === 'beast') return '挑战异兽'
  return exp.choiceId
}
