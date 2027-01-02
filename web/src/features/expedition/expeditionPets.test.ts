import { describe, expect, it } from 'vitest'
import {
  beginnerScoutGuide,
  idlePetsFromServer,
  idleQualifiedPets,
  requiredSpecialtiesOf,
  scoutBlockFromServer,
  scoutBlockReason,
} from './expeditionPets'

const catalog = [
  { id: 'fire_fox', name: '火狐', work: '探索', dispatch: { explore: 0.22 } },
  { id: 'forest_cat', name: '森林猫', work: '采药', dispatch: { herb: 0.28 } },
  { id: 'dog_knight', name: '狗骑士', work: '护送', dispatch: { escort: 0.34 } },
]

const fox = { id: 'pet-fox', name: '火狐', templateId: 'fire_fox', work: '探索', busy: false }
const cat = { id: 'pet-cat', name: '森林猫', templateId: 'forest_cat', work: '采药', busy: false }
const dog = { id: 'pet-dog', name: '狗骑士', templateId: 'dog_knight', work: '护送', busy: false }

describe('远征灵兽筛选', () => {
  it('服务器没给专长时仍按探索型兼容', () => {
    expect(requiredSpecialtiesOf({ templateId: 'exp_lost_voyage' } as never)).toEqual(['explore'])
    expect(idleQualifiedPets([fox, cat], catalog, ['explore']).map((pet) => pet.name)).toEqual(['火狐'])
  })

  it('服务器给出采集或护送专长时按该要求筛选', () => {
    expect(requiredSpecialtiesOf({ requiredSpecialties: ['gather'] } as never)).toEqual(['gather'])
    expect(idleQualifiedPets([fox, cat, dog], catalog, ['gather']).map((pet) => pet.name)).toEqual(['森林猫'])
    expect(idleQualifiedPets([fox, cat, dog], catalog, ['escort']).map((pet) => pet.name)).toEqual(['狗骑士'])
  })

  it('服务器给出可用灵兽和阻塞原因时优先使用这些字段', () => {
    expect(idlePetsFromServer([fox, cat], ['pet-fox'])?.map((pet) => pet.name)).toEqual(['火狐'])
    expect(idlePetsFromServer([fox, cat], undefined)).toBeNull()
    expect(scoutBlockFromServer('busy')).toBe('busy')
    expect(scoutBlockFromServer('specialty')).toBeNull()
  })

  it('区分没有合格灵兽、灵兽忙碌和名额已满', () => {
    expect(scoutBlockReason({ pets: [cat], catalog, specialties: ['explore'] })).toBe('no-qualified')
    expect(scoutBlockReason({
      pets: [{ ...fox, busy: true }, cat],
      catalog,
      specialties: ['explore'],
    })).toBe('busy')
    expect(scoutBlockReason({
      pets: [
        { ...fox, busy: true },
        { ...cat, busy: true },
        { ...dog, busy: true },
      ],
      catalog,
      specialties: ['explore'],
    })).toBe('slots-full')
  })

  it('只有森林猫时给出可执行的下一步，不假装已经发了灵兽', () => {
    const text = beginnerScoutGuide([cat], ['explore'])
    expect(text).toContain('森林猫擅长采药')
    expect(text).toContain('森林狼崽')
    expect(text).toContain('火狐')
    expect(text).toContain('不会在这里直接发给你一只灵兽')
  })
})
