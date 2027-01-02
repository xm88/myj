/** 按服务器给出的专长筛选侦察灵兽。服务器没给专长时，沿用探索型兼容规则。 */

import type { PetRow } from '../../core/protocol'
import type { ExpeditionOffer, ExpeditionView } from './expeditionTypes'

export type PetCatalogEntry = {
  id: string
  name?: string
  work?: string
  dispatch?: Record<string, number | undefined>
}

export type ScoutBlockReason = 'none' | 'no-qualified' | 'busy' | 'slots-full'

export const DISPATCH_SLOT_LIMIT = 3

const SPECIALTY_LABEL: Record<string, string> = {
  explore: '探索',
  gather: '采集',
  herb: '采药',
  wood: '伐木',
  escort: '护送',
  fish: '钓鱼',
  ore: '挖矿',
  mine: '挖矿',
}

export function specialtyLabel(specialty: string): string {
  return SPECIALTY_LABEL[specialty] ?? specialty
}

export function requiredSpecialtiesOf(exp: ExpeditionView | ExpeditionOffer | null | undefined): string[] {
  if (!exp) return ['explore']
  const listed = exp.requiredSpecialties ?? exp.scout?.requiredSpecialties
  if (Array.isArray(listed) && listed.length) {
    return listed.map((item) => String(item)).filter(Boolean)
  }
  if (exp.needExplore === false || exp.scout?.needExplore === false) return []
  if (exp.needExplore === true || exp.scout?.needExplore === true) return ['explore']
  return ['explore']
}

function catalogOf(pet: PetRow, catalog?: PetCatalogEntry[]) {
  return catalog?.find((item) => item.id === pet.templateId)
}

export function petHasExplore(pet: PetRow, catalog?: PetCatalogEntry[]): boolean {
  const def = catalogOf(pet, catalog)
  const work = pet.work || def?.work || ''
  return work.includes('探索') || Number(def?.dispatch?.explore) > 0
}

export function petMatchesSpecialty(pet: PetRow, catalog: PetCatalogEntry[] | undefined, specialty: string): boolean {
  const def = catalogOf(pet, catalog)
  const work = pet.work || def?.work || ''
  const dispatch = def?.dispatch ?? {}
  if (specialty === 'explore') return petHasExplore(pet, catalog)
  if (specialty === 'gather') {
    return work === '采药' || work === '收集' || work === '搬运' || Number(dispatch.herb) > 0 || Number(dispatch.wood) > 0
  }
  if (specialty === 'herb') return work === '采药' || Number(dispatch.herb) > 0
  if (specialty === 'wood') return Number(dispatch.wood) > 0 || work === '搬运'
  if (specialty === 'escort') return work === '护送' || Number(dispatch.escort) > 0
  if (specialty === 'fish') return work === '钓鱼' || Number(dispatch.fish) > 0
  if (specialty === 'ore' || specialty === 'mine') return work === '挖矿' || Number(dispatch.ore) > 0
  return Number(dispatch[specialty]) > 0 || work.includes(specialtyLabel(specialty))
}

export function petQualifies(pet: PetRow, catalog: PetCatalogEntry[] | undefined, specialties: string[]): boolean {
  if (!specialties.length) return true
  return specialties.some((specialty) => petMatchesSpecialty(pet, catalog, specialty))
}

export function qualifiedPets(pets: PetRow[], catalog: PetCatalogEntry[] | undefined, specialties: string[]): PetRow[] {
  return pets.filter((pet) => petQualifies(pet, catalog, specialties))
}

export function idleQualifiedPets(pets: PetRow[], catalog: PetCatalogEntry[] | undefined, specialties: string[]): PetRow[] {
  return qualifiedPets(pets, catalog, specialties).filter((pet) => !pet.busy)
}

export function idlePetsFromServer(pets: PetRow[], usablePetIds: string[] | undefined): PetRow[] | null {
  if (!Array.isArray(usablePetIds)) return null
  const allow = new Set(usablePetIds)
  return pets.filter((pet) => Boolean(pet.id) && allow.has(String(pet.id)))
}

export function scoutBlockFromServer(block: string | undefined): ScoutBlockReason | null {
  if (block === 'none' || block === 'no-qualified' || block === 'busy' || block === 'slots-full') return block
  return null
}

export function runningDispatchCount(
  ordinaryJobs: { id?: string }[] | undefined,
  expeditions: ExpeditionView[] | undefined,
  pets: PetRow[] | undefined,
): number {
  const busyPets = (pets ?? []).filter((pet) => pet.busy).length
  if (busyPets > 0) return busyPets
  const ordinary = ordinaryJobs?.length ?? 0
  const scouts = (expeditions ?? []).filter((row) => row.status === 'scouting' && row.dispatch).length
  return ordinary + scouts
}

export function scoutBlockReason(input: {
  pets: PetRow[]
  catalog?: PetCatalogEntry[]
  specialties: string[]
  ordinaryJobs?: { id?: string }[]
  expeditions?: ExpeditionView[]
}): ScoutBlockReason {
  const qualified = qualifiedPets(input.pets, input.catalog, input.specialties)
  if (!qualified.length) return 'no-qualified'
  if (runningDispatchCount(input.ordinaryJobs, input.expeditions, input.pets) >= DISPATCH_SLOT_LIMIT) return 'slots-full'
  if (!qualified.some((pet) => !pet.busy)) return 'busy'
  return 'none'
}

export function scoutNeedText(specialties: string[]): string {
  if (!specialties.length) return '空闲灵兽'
  return `${specialties.map(specialtyLabel).join('或')}型灵兽`
}

export function beginnerScoutGuide(pets: PetRow[], specialties: string[]): string {
  const need = scoutNeedText(specialties)
  const onlyCat = pets.length > 0 && pets.every((pet) => pet.templateId === 'forest_cat' || pet.name === '森林猫')
  const hasCat = pets.some((pet) => pet.templateId === 'forest_cat' || pet.name === '森林猫')
  const exploreNeed = !specialties.length || specialties.includes('explore')
  const lines = [`现在没有合格的${need}。`]
  if (onlyCat || (hasCat && exploreNeed)) {
    lines.push('森林猫擅长采药，不能派出侦察。')
  } else if (!pets.length) {
    lines.push('你还没有灵兽。主线会先引导你在翠叶森林契约森林猫，但它擅长采药，侦察仍需要探索型灵兽。')
  }
  if (exploreNeed) {
    lines.push('下一步：到翠叶森林西侧找狼，打到残血后用灵契球契约，可得到能探索的森林狼崽。')
    lines.push('白天或黄昏、晴天时，翠叶森林里偶尔会出现火狐，同样可以契约。')
    lines.push('契约成功后回到手机助手，再派出侦察。不会在这里直接发给你一只灵兽。')
  } else {
    lines.push(`下一步：先契约一只符合${need}要求的灵兽，再回到这里派出。`)
  }
  return lines.join('\n')
}

export function scoutBlockText(reason: ScoutBlockReason, pets: PetRow[], specialties: string[]): string {
  if (reason === 'no-qualified') return beginnerScoutGuide(pets, specialties)
  if (reason === 'slots-full') return '派遣名额已满。同时最多派出 3 只灵兽，先等一只回来再侦察。'
  if (reason === 'busy') return `合格的${scoutNeedText(specialties)}正在忙。等它回来，或换一只空闲的合格灵兽。`
  return ''
}
