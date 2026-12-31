/** 时令细雨：服务器给出地图和时段，网页只决定画不画。不改步速和遇敌。 */

export interface SeasonVeil {
  id?: string
  mapId?: string
  name?: string
  periods?: string[]
}

export function seasonVeil(veils: SeasonVeil[] | undefined, mapId: string, period: string) {
  return (veils ?? []).find((row) => row.mapId === mapId && (row.periods ?? []).includes(period)) || null
}
