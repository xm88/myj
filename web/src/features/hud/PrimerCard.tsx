/** 可跳过的三步：进镇、接第一只召唤兽、打第一场。进度记在本机。 */

import { useEffect, useState } from 'react'
import { gameClient } from '../../core/GameClient'
import { nearestPacks } from '../../game/crowd'
import { npcFocus, portalFocus } from '../../game/npc'
import { primerStep } from '../../game/primer'
import { useProfile, useWorld } from '../../stores/hooks'

const skipKey = 'float_primer'
const foughtKey = 'float_primer_fought'

const copy: Record<string, { title: string; text: string; cta: string }> = {
  town: {
    title: '进镇',
    text: '你到了星落镇。先去和镇长艾兰说一句话，主线会从这里往下走。',
    cta: '去找镇长',
  },
  beast: {
    title: '接兽',
    text: '第一只召唤兽是翠叶森林的森林猫。打到三成血再契约；七成血也可以用捕兽索试一次，套住的猫还不熟。',
    cta: '前往翠叶',
  },
  fight: {
    title: '首战',
    text: '点一只怪物开战。轮到你和召唤兽时，中间会亮出动作，出手会有飘字和一条短读条。',
    cta: '去打一场',
  },
}

export function PrimerCard() {
  const profile = useProfile((state) => state.profile) as Record<string, any> | null
  const config = useProfile((state) => state.config) as Record<string, any> | null
  const snap = useWorld((state) => state.snap) as Record<string, any> | null
  const [skipped, setSkipped] = useState(() => localStorage.getItem(skipKey) === 'skip')
  const fought = localStorage.getItem(foughtKey) === '1' || Boolean(snap?.bout)

  useEffect(() => {
    if (snap?.bout) localStorage.setItem(foughtKey, '1')
  }, [snap?.bout])

  const step = primerStep({
    ready: Boolean(profile?.quests),
    skipped,
    fought,
    quests: profile?.quests ?? [],
    pets: profile?.pets ?? [],
  })
  const card = step === 'done' ? null : copy[step]
  if (!card) return null

  function skip() {
    setSkipped(true)
    localStorage.setItem(skipKey, 'skip')
    gameClient.toast('引导已跳过，可以随时从任务追踪继续')
  }

  function go() {
    const mapId = snap?.mapId || profile?.mapId || ''
    if (step === 'town') {
      const elder = (config?.npcs ?? []).find((npc: { id: string }) => npc.id === 'npc_elder')
      if (elder?.mapId === mapId && typeof elder.x === 'number' && typeof elder.y === 'number') gameClient.go(elder.x, elder.y, 'interact', npcFocus(elder.id))
      else gameClient.pursue('q_main_01')
      return
    }
    if (step === 'beast') {
      const here = (config?.maps ?? []).find((map: { id: string }) => map.id === mapId)
      const door = here?.portals?.find((portal: { to: string }) => portal.to === 'wild_greenleaf')
      if (door) {
        gameClient.go(door.x, door.y, 'interact', portalFocus(door.x, door.y))
        return
      }
      const packs = nearestPacks(
        (snap?.entities ?? []).filter((entity: { kind: string; alive: boolean }) => entity.kind === 'monster' && entity.alive),
        snap?.self ?? { x: 0, y: 0 },
      )
      const cat = packs.find((pack: any) => pack.templateId === 'forest_cat')
      if (cat) gameClient.fight(cat.id)
      else gameClient.toast('森林猫在翠叶的空地上。打残后再契约。')
      return
    }
    const packs = nearestPacks(
      (snap?.entities ?? []).filter((entity: { kind: string; alive: boolean }) => entity.kind === 'monster' && entity.alive),
      snap?.self ?? { x: 0, y: 0 },
    )
    const slime = packs.find((pack: any) => pack.templateId === 'slime') ?? packs[0]
    if (slime) {
      gameClient.fight(slime.id)
      return
    }
    const here = (config?.maps ?? []).find((map: { id: string }) => map.id === mapId)
    const door = here?.portals?.find((portal: { to: string }) => portal.to === 'wild_greenleaf')
    if (door) gameClient.go(door.x, door.y, 'interact', portalFocus(door.x, door.y))
    else gameClient.toast('这片地方现在没有怪物。往翠叶森林走。')
  }

  return (
    <aside className="primer">
      <header>
        <b>新手 · {card.title}</b>
        <button type="button" onClick={skip}>跳过</button>
      </header>
      <ol>
        <li className={[step === 'town' ? 'on' : '', step !== 'town' ? 'done' : ''].filter(Boolean).join(' ')}>进镇</li>
        <li className={[step === 'beast' ? 'on' : '', step === 'fight' ? 'done' : ''].filter(Boolean).join(' ')}>接兽</li>
        <li className={step === 'fight' ? 'on' : ''}>首战</li>
      </ol>
      <p>{card.text}</p>
      <button className="btn lantern" type="button" onClick={go}>{card.cta}</button>
    </aside>
  )
}
