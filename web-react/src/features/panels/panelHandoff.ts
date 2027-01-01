/** 好友面板跳到茶席、对弈、读笺时带过去的选择。不改各活动自己的规则。 */

import { createStore } from 'zustand/vanilla'

export interface PanelHandoff {
  teaName: string
  teaMode: 'alone' | 'with'
  boardName: string
  boardMode: 'alone' | 'with'
  laneTab: 'qin' | 'board' | 'bird' | 'eave'
  visitName: string
  socialTab: 'friend' | 'visit' | 'mail'
  yardTab: 'sweep' | 'linen' | 'well' | 'slip'
  bagTab: 'gear' | 'bag' | 'bank'
}

export const initialHandoff = (): PanelHandoff => ({
  teaName: '',
  teaMode: 'alone',
  boardName: '',
  boardMode: 'alone',
  laneTab: 'qin',
  visitName: '',
  socialTab: 'friend',
  yardTab: 'sweep',
  bagTab: 'bag',
})

export const handoffStore = createStore<PanelHandoff>(() => initialHandoff())
