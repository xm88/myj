/** 世界地图岛屿位置。远征导航和旅行面板共用这一份，避免各画一套坐标。 */

export const WORLD_MAP_ISLANDS = [
  { id: 'wild_windhigh', x: 50, y: 10 },
  { id: 'wild_thunder', x: 50, y: 28 },
  { id: 'wild_greenleaf', x: 16, y: 50 },
  { id: 'town_starfall', x: 50, y: 50 },
  { id: 'wild_redrock', x: 84, y: 50 },
  { id: 'wild_moonlake', x: 50, y: 72 },
  { id: 'dungeon_ruins', x: 50, y: 90 },
] as const

export const WORLD_MAP_LINKS = [
  ['wild_windhigh', 'wild_thunder'],
  ['wild_thunder', 'town_starfall'],
  ['wild_greenleaf', 'town_starfall'],
  ['town_starfall', 'wild_redrock'],
  ['town_starfall', 'wild_moonlake'],
  ['wild_moonlake', 'dungeon_ruins'],
] as const

export function worldIsland(id: string) {
  return WORLD_MAP_ISLANDS.find((row) => row.id === id)
}
