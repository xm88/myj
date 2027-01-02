/** 远征列表和详情的服务器字段。进度、选择和奖励都以这些值为准。 */

export type ExpeditionObjective = {
  key: string
  stage: string
  type: string
  target: string
  text: string
  current: number
  need: number
  mapId?: string
  nodeId?: string
  nodeKind?: string
  monsterId?: string
  npcId?: string
  itemId?: string
  petId?: string
}

export type ExpeditionUnavailablePet = {
  petId: string
  reason: string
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

export type ExpeditionScout = {
  durationMs?: number
  needExplore?: boolean
  requiredSpecialties?: string[]
  clueItemId?: string
  clueCount?: number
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
  choiceName?: string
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
  needExplore?: boolean
  requiredSpecialties?: string[]
  scout?: ExpeditionScout
  usablePetIds?: string[]
  unavailablePets?: ExpeditionUnavailablePet[]
  scoutBlock?: string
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
  needExplore?: boolean
  requiredSpecialties?: string[]
  scout?: ExpeditionScout
  usablePetIds?: string[]
  unavailablePets?: ExpeditionUnavailablePet[]
  scoutBlock?: string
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

export function asExpeditionList(data: Partial<ExpeditionList> | null | undefined): ExpeditionList {
  return {
    available: Array.isArray(data?.available) ? data.available : [],
    active: Array.isArray(data?.active) ? data.active : [],
    history: Array.isArray(data?.history) ? data.history : [],
  }
}

export function scoutHint(exp: ExpeditionView): string | null {
  if (exp.status === 'preparing') {
    return '远征已接下。请在手机助手里派出符合要求的灵兽侦察，电脑这边不会替你派出，也不会编造侦察结果。'
  }
  if (exp.status === 'scouting') {
    if (exp.scoutReady) {
      return '侦察已经回来。请在手机上领取线索，电脑这边不会替你结算线索。'
    }
    return '侦察正在进行。线索还没回来，进度以服务器为准。'
  }
  return null
}

const LOST_VOYAGE_CHOICES: Record<string, string> = {
  wreck: '调查船骸',
  rescue: '解救旅人',
  beast: '挑战异兽',
}

export function choiceName(exp: ExpeditionView, remembered?: string): string {
  if (exp.choiceName) return exp.choiceName
  const hit = (exp.choices ?? []).find((row) => row.id === exp.choiceId)
  if (hit?.name) return hit.name
  if (remembered) return remembered
  if ((!exp.templateId || exp.templateId === 'exp_lost_voyage') && LOST_VOYAGE_CHOICES[exp.choiceId]) {
    return LOST_VOYAGE_CHOICES[exp.choiceId]
  }
  return exp.choiceId
}

export function phoneNextStep(exp: ExpeditionView): string {
  if (exp.status === 'preparing') return '在这里选择灵兽并派出侦察。'
  if (exp.status === 'scouting') {
    return exp.scoutReady ? '侦察已经回来，在这里收取线索。' : '侦察进行中，回来后在这里收取线索。'
  }
  if (exp.status === 'clue') return '线索已经拿到。请到电脑远征窗口选择航路，不必从这里跳回冒险。'
  if (exp.status === 'adventuring') return '请到电脑上按目标继续探索。进度以服务器为准。'
  if (exp.status === 'explored') return '探索已经完成。请到电脑远征窗口返回旅团。'
  if (exp.status === 'ready') return '可以交付了。请到电脑远征窗口领取奖励。'
  if (exp.status === 'claimed') return '这次远征的奖励已经领过了。'
  if (exp.status === 'abandoned') return '这次远征已经放弃。'
  return exp.statusName || '进度以服务器为准。'
}
