/** 弹窗里共用的点选状态。切换面板时清空，和原来的 Panels.vue 一致。 */

import { createStore } from 'zustand/vanilla'

export interface PanelPick {
  pickedId: string | null
  bagTab: 'gear' | 'bag' | 'bank'
  bagFilter: 'all' | 'equipment' | 'consumable' | 'material' | 'quest'
  bagSort: 'shelf' | 'kind' | 'stack'
  bankShelf: 'sundry' | 'stock' | 'keeps'
  craftTab: 'all' | 'craft' | 'cook' | 'blend'
  craftFlash: string
  marketTab: 'browse' | 'sell'
  price: number
  count: number
  petLane: 'all' | 'beast' | 'pet'
  durationId: string
  nodeId: string
  infoTab: 'sheet' | 'skill' | 'log'
  skillSlot: number
  fuseOffer: string
  coverSkill: string
  questFilter: 'all' | 'main' | 'side' | 'open'
  shopLane: 'buy' | 'sell'
  shopFilter: 'all' | 'afford' | 'potion' | 'material'
  guildTab: 'hall' | 'roster' | 'list'
  socialTab: 'friend' | 'visit' | 'mail'
}

export const initialPick = (): PanelPick => ({
  pickedId: null,
  bagTab: 'bag',
  bagFilter: 'all',
  bagSort: 'shelf',
  bankShelf: 'sundry',
  craftTab: 'all',
  craftFlash: '',
  marketTab: 'browse',
  price: 20,
  count: 1,
  petLane: 'all',
  durationId: 'scout',
  nodeId: 'node_green_herb',
  infoTab: 'sheet',
  skillSlot: 0,
  fuseOffer: '',
  coverSkill: '',
  questFilter: 'all',
  shopLane: 'buy',
  shopFilter: 'all',
  guildTab: 'hall',
  socialTab: 'friend',
})

export const pickStore = createStore<PanelPick>(() => initialPick())

export function resetPick(panel: string, profile: { pets?: { id?: string; deployed?: boolean; active?: boolean }[] } | null) {
  const next = initialPick()
  if (panel === 'pets') {
    const pets = profile?.pets ?? []
    const deployed = pets.find((pet) => pet.deployed)
    const active = pets.find((pet) => pet.active)
    next.pickedId = deployed?.id ?? active?.id ?? pets[0]?.id ?? null
  }
  pickStore.setState(next, true)
}
