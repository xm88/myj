/** World：坐标、怪物、地图快照、战斗视图、意图和动作标记相关的实时数据。 */

import { createStore } from 'zustand/vanilla'
import type { FloatText, Intent, Snapshot } from '../core/protocol'

export interface WorldState {
  snap: Snapshot | null
  view: 'scene' | 'battle'
  intent: Intent | null
  battleLog: string[]
  lastChase: number
  floats: FloatText[]
  floatSeq: number
  engaging: string
  lastBoutKey: string
}

export const initialWorld = (): WorldState => ({
  snap: null,
  view: 'scene',
  intent: null,
  battleLog: [],
  lastChase: 0,
  floats: [],
  floatSeq: 1,
  engaging: '',
  lastBoutKey: '',
})

export const worldStore = createStore<WorldState>(() => initialWorld())
