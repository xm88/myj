/** UI：窗口、对话、聊天、提示、本机设置和发光动画序号。 */

import { createStore } from 'zustand/vanilla'
import type { ChatLine, Toast } from '../core/protocol'

export interface UiState {
  panel: string
  dialog: unknown
  toasts: Toast[]
  log: string[]
  chat: ChatLine[]
  chatChannel: string
  callName: string
  whisperName: string
  whisperTick: number
  toastSeq: number
  autoFight: boolean
  showFx: boolean
  ambience: boolean
  pinnedQuest: string
  castSeq: number
  trade: unknown
  stallFocus: string
}

export const initialUi = (): UiState => ({
  panel: '',
  dialog: null,
  toasts: [],
  log: [],
  chat: [],
  chatChannel: 'map',
  callName: '',
  whisperName: '',
  whisperTick: 0,
  toastSeq: 1,
  autoFight: (() => {
    try {
      return localStorage.getItem('float_auto') === '1'
    } catch {
      return false
    }
  })(),
  showFx: (() => {
    try {
      return localStorage.getItem('float_fx') !== '0'
    } catch {
      return true
    }
  })(),
  ambience: (() => {
    try {
      return localStorage.getItem('float_ambience') === '1'
    } catch {
      return false
    }
  })(),
  pinnedQuest: (() => {
    try {
      return localStorage.getItem('float_pin') || ''
    } catch {
      return ''
    }
  })(),
  castSeq: 0,
  trade: null,
  stallFocus: '',
})

export const uiStore = createStore<UiState>(() => initialUi())
