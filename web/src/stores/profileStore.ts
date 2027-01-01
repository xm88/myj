/** Profile：REST 档案、公共配置，以及打开面板时才拉取的列表。快照不得覆盖背包。 */

import { createStore } from 'zustand/vanilla'
import type { GameConfig, NewsItem, Profile } from '../core/protocol'

export interface ProfileState {
  config: GameConfig | null
  profile: Profile | null
  profileEpoch: number
  news: NewsItem[]
  market: unknown[]
  mail: unknown[]
  friends: unknown[]
  guilds: unknown[]
  party: unknown
}

export const initialProfile = (): ProfileState => ({
  config: null,
  profile: null,
  profileEpoch: 0,
  news: [],
  market: [],
  mail: [],
  friends: [],
  guilds: [],
  party: null,
})

export const profileStore = createStore<ProfileState>(() => initialProfile())
