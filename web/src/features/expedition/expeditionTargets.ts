/** 把服务器远征目标对到现有地图配置上的地图、采集点和怪物刷新位置。不编造坐标。 */

import type { ExpeditionObjective, ExpeditionView } from './expeditionTypes'

export type ExpeditionMapConfig = {
  maps?: {
    id: string
    name?: string
    width?: number
    height?: number
    nodes?: { id: string; name?: string; kind?: string; x?: number; y?: number }[]
    spawns?: { monsterId: string; x?: number; y?: number }[]
    rares?: { monsterId: string; x?: number; y?: number }[]
  }[]
  monsters?: { id: string; name?: string }[]
  npcs?: { id: string; name?: string; mapId: string; x?: number; y?: number }[]
}

export type LocatedNode = {
  mapId: string
  id: string
  name: string
  kind: string
  x: number
  y: number
}

export type LocatedMonster = {
  mapId: string
  monsterId: string
  name: string
  x: number
  y: number
}

export type LocatedNpc = {
  mapId: string
  npcId: string
  name: string
  x: number
  y: number
}

export type ExpeditionTargets = {
  mapIds: string[]
  nodes: LocatedNode[]
  monsters: LocatedMonster[]
  npcs: LocatedNpc[]
}

function coords(x: unknown, y: unknown): { x: number; y: number } | null {
  if (typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y)) {
    return { x, y }
  }
  return null
}

function mapById(config: ExpeditionMapConfig | null | undefined, mapId: string) {
  return config?.maps?.find((row) => row.id === mapId)
}

function mapsHostingMonster(config: ExpeditionMapConfig | null | undefined, monsterId: string) {
  return (config?.maps ?? [])
    .filter((map) => (map.spawns ?? []).some((row) => row.monsterId === monsterId)
      || (map.rares ?? []).some((row) => row.monsterId === monsterId))
    .map((map) => map.id)
}

function mapsHostingNode(config: ExpeditionMapConfig | null | undefined, nodeId: string) {
  return (config?.maps ?? [])
    .filter((map) => (map.nodes ?? []).some((row) => row.id === nodeId))
    .map((map) => map.id)
}

function monsterName(config: ExpeditionMapConfig | null | undefined, monsterId: string) {
  return config?.monsters?.find((row) => row.id === monsterId)?.name || monsterId
}

function gatherNodes(
  config: ExpeditionMapConfig | null | undefined,
  mapId: string,
  goal: ExpeditionObjective,
) {
  const nodes = mapById(config, mapId)?.nodes ?? []
  if (goal.nodeId) return nodes.filter((row) => row.id === goal.nodeId)
  if (goal.nodeKind) return nodes.filter((row) => row.kind === goal.nodeKind)
  if (goal.target && nodes.some((row) => row.id === goal.target)) {
    return nodes.filter((row) => row.id === goal.target)
  }
  if (goal.target) return nodes.filter((row) => row.kind === goal.target)
  return []
}

function gatherMapIds(
  expedition: ExpeditionView,
  config: ExpeditionMapConfig | null | undefined,
  goal: ExpeditionObjective,
) {
  if (goal.mapId) return [goal.mapId]
  if (goal.nodeId) {
    const hosted = mapsHostingNode(config, goal.nodeId)
    if (hosted.length) return hosted
  }
  if (expedition.mapId) return [expedition.mapId]
  return []
}

function killMapIds(
  expedition: ExpeditionView,
  config: ExpeditionMapConfig | null | undefined,
  goal: ExpeditionObjective,
  monsterId: string,
) {
  if (goal.mapId) return [goal.mapId]
  const hosted = mapsHostingMonster(config, monsterId)
  if (hosted.length) return hosted
  if (expedition.mapId) return [expedition.mapId]
  return []
}

/** 未完成目标优先；没有目标时仍标出远征模板上的目标地图。 */
export function expeditionTargets(
  expedition: ExpeditionView | null | undefined,
  config: ExpeditionMapConfig | null | undefined,
): ExpeditionTargets {
  const mapIds: string[] = []
  const nodes: LocatedNode[] = []
  const monsters: LocatedMonster[] = []
  const npcs: LocatedNpc[] = []
  const seenMaps = new Set<string>()
  const seenNodes = new Set<string>()
  const seenMonsters = new Set<string>()
  const seenNpcs = new Set<string>()

  function addMap(mapId: string | undefined) {
    if (!mapId || seenMaps.has(mapId)) return
    seenMaps.add(mapId)
    mapIds.push(mapId)
  }

  if (!expedition) return { mapIds, nodes, monsters, npcs }

  const goals = expedition.objectives ?? []
  const open = goals.filter((goal) => goal.current < goal.need)
  const focus = open.length ? open : goals

  if (!focus.length) addMap(expedition.mapId)

  for (const goal of focus) {
    if (goal.type === 'enter') {
      addMap(goal.mapId || goal.target)
      continue
    }

    if (goal.type === 'gather') {
      for (const mapId of gatherMapIds(expedition, config, goal)) {
        addMap(mapId)
        for (const node of gatherNodes(config, mapId, goal)) {
          const point = coords(node.x, node.y)
          if (!point) continue
          const key = `${mapId}:${node.id}`
          if (seenNodes.has(key)) continue
          seenNodes.add(key)
          nodes.push({
            mapId,
            id: node.id,
            name: node.name || node.id,
            kind: node.kind || '',
            x: point.x,
            y: point.y,
          })
        }
      }
      continue
    }

    if (goal.type === 'kill' || goal.type === 'capture') {
      const monsterId = goal.monsterId || (goal.type === 'kill' ? goal.target : '')
      if (!monsterId) continue
      const name = monsterName(config, monsterId)
      for (const mapId of killMapIds(expedition, config, goal, monsterId)) {
        addMap(mapId)
        const map = mapById(config, mapId)
        const spots = [...(map?.spawns ?? []), ...(map?.rares ?? [])].filter((row) => row.monsterId === monsterId)
        for (const spot of spots) {
          const point = coords(spot.x, spot.y)
          if (!point) continue
          const key = `${mapId}:${monsterId}:${point.x}:${point.y}`
          if (seenMonsters.has(key)) continue
          seenMonsters.add(key)
          monsters.push({ mapId, monsterId, name, x: point.x, y: point.y })
        }
      }
      continue
    }

    if (goal.type === 'talk') {
      const npcId = goal.npcId || goal.target
      const npc = config?.npcs?.find((row) => row.id === npcId)
      const point = npc ? coords(npc.x, npc.y) : null
      if (!npc || !point) continue
      addMap(goal.mapId || npc.mapId)
      const key = `${npc.mapId}:${npc.id}`
      if (seenNpcs.has(key)) continue
      seenNpcs.add(key)
      npcs.push({
        mapId: npc.mapId,
        npcId: npc.id,
        name: npc.name || npc.id,
        x: point.x,
        y: point.y,
      })
      continue
    }

    addMap(goal.mapId)
  }

  return { mapIds, nodes, monsters, npcs }
}

export function mapDisplayName(config: ExpeditionMapConfig | null | undefined, mapId: string, fallback = mapId) {
  return config?.maps?.find((row) => row.id === mapId)?.name || fallback
}
