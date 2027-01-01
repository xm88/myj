/** 自由镜头：当前地块和相邻地块按世界原点铺开，镜头跟着人走。副本仍只有自己这一张。 */

import { ActionMarkLayer } from './ActionMarkLayer'
import { CameraViewport } from './CameraViewport'
import { CombatEffectLayer } from './CombatEffectLayer'
import { MonsterLayer } from './MonsterLayer'
import { NpcLayer } from './NpcLayer'
import { PlayerLayer } from './PlayerLayer'
import { SceneHud } from './SceneHud'
import { SpotPlate } from './SpotPlate'
import { TerrainLayer } from './TerrainLayer'
import { useSceneBoard } from './useSceneBoard'
import { WeatherLayer } from './WeatherLayer'

export function SceneBoard() {
  const scene = useSceneBoard()
  if (!scene.map) return <div className="scene empty-scene">地图还在加载</div>
  return (
    <CameraViewport scene={scene}>
      <TerrainLayer scene={scene} />
      <WeatherLayer scene={scene} />
      <SceneHud scene={scene} />
      <PlayerLayer scene={scene} />
      <ActionMarkLayer scene={scene} />
      <CombatEffectLayer scene={scene} />
      {scene.spots.map((spot) => {
        if (spot.kind === 'npc') return <NpcLayer key={spot.key} scene={scene} only={spot.key} />
        if (spot.kind === 'pack' || spot.kind === 'monster') return <MonsterLayer key={spot.key} scene={scene} only={spot.key} />
        return <SpotPlate key={spot.key} scene={scene} spot={spot} />
      })}
    </CameraViewport>
  )
}
