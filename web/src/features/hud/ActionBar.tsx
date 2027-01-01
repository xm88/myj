/** 底栏技能、守势、连招、快捷药品和常用入口。 */

import { useEffect, useState } from 'react'
import { gameClient } from '../../core/GameClient'
import { useProfile, useUi, useWorld } from '../../stores/hooks'
import { togglePanel } from '../panels/panelApi'

export function ActionBar() {
  const profile = useProfile((state) => state.profile) as Record<string, any> | null
  const config = useProfile((state) => state.config) as Record<string, any> | null
  const snap = useWorld((state) => state.snap) as Record<string, any> | null
  const autoFight = useUi((state) => state.autoFight)
  const showFx = useUi((state) => state.showFx)
  const ambience = useUi((state) => state.ambience)
  const panel = useUi((state) => state.panel)
  const [castKey, setCastKey] = useState('')

  useEffect(() => {
    if (!castKey) return
    const id = window.setTimeout(() => setCastKey(''), 420)
    return () => window.clearTimeout(id)
  }, [castKey])

  const skills = (profile?.loadout ?? []).map((id: string, index: number) => {
    const skill = (config?.skills ?? []).find((item: { id: string; cooldown?: number }) => item.id === id)
    const left = snap?.cooldowns?.[id] ?? 0
    const max = Number(skill?.cooldown) || 0
    const ratio = max > 0 ? Math.max(0, Math.min(1, left / max)) : (left > 0 ? 1 : 0)
    return { index: index + 1, name: skill?.name ?? '技能', left, ratio, mp: skill?.mp ?? 0, desc: skill?.desc ?? '' }
  })
  const quickItems = (() => {
    const bag = (profile?.bag ?? []).filter((item: { kind: string }) => item.kind === 'consumable')
    const order = ['potion_hp', 'potion_hp2', 'bread', 'potion_mp', 'food_atk', 'food_def']
    const picked = []
    for (const id of order) {
      const item = bag.find((row: { templateId: string }) => row.templateId === id)
      if (item) picked.push(item)
    }
    return picked.slice(0, 2)
  })()
  const expPct = profile?.expMax ? Math.max(0, (Number(profile.exp) / Number(profile.expMax)) * 100) : 0
  const self = snap?.self

  function whole(value: unknown) {
    const n = Number(value)
    return Number.isFinite(n) ? Math.round(n) : 0
  }

  function castSkill(slot: number | 'pet') {
    setCastKey(String(slot))
    const cooling = slot !== 'pet' && (skills[slot - 1]?.left ?? 0) > 0
    if (!cooling) gameClient.noteCast()
    gameClient.send({ type: 'skill', slot })
  }

  return (
    <>
      <div className="exp" title={'经验 ' + (profile?.exp ?? 0) + ' / ' + (profile?.expMax ?? 0)}>
        <em>经验</em>
        <i style={{ width: expPct + '%' }} />
        <small>{whole(profile?.exp)}/{whole(profile?.expMax)}</small>
      </div>
      <footer className="hotbar">
        <div className="hot-skills">
          {skills.map((skill: any) => (
            <button
              key={skill.index}
              className={['skill', skill.left > 0 ? 'cooling' : '', castKey === String(skill.index) ? 'cast' : ''].filter(Boolean).join(' ')}
              style={skill.left > 0 ? { ['--cd' as string]: skill.ratio } as React.CSSProperties : undefined}
              title={skill.index + ' · ' + skill.desc + (skill.mp ? ' · 法力 ' + skill.mp : '')}
              disabled={skill.left > 0}
              type="button"
              onClick={() => castSkill(skill.index)}
            >
              <small>{skill.index}{skill.mp ? ` · ${skill.mp}` : ''}</small>
              <span>{skill.name}</span>
              {skill.left > 0 ? <b className="cd">{Math.ceil(skill.left / 1000)}</b> : null}
            </button>
          ))}
          <button className={['skill', castKey === 'pet' ? 'cast' : ''].filter(Boolean).join(' ')} title="F 携带者的灵技" type="button" onClick={() => castSkill('pet')}><small>F</small><span>灵技</span></button>
          <button className={['skill guard', (self?.guard ?? 0) > 0 ? 'on' : ''].filter(Boolean).join(' ')} title="G 这一拍少挨打，也暂不出手" type="button" onClick={() => gameClient.guard()}><small>G</small><span>守势</span></button>
          <button className={['skill', autoFight ? 'on' : ''].filter(Boolean).join(' ')} title="轮到你时自动攻击" type="button" onClick={() => gameClient.setAuto(!autoFight)}><small>连</small><span>{autoFight ? '连招中' : '连招'}</span></button>
          {quickItems.map((item: { id: string; name: string; count: number }) => (
            <button key={item.id} className="skill drink" title={'使用 ' + item.name} type="button" onClick={() => void gameClient.act('/api/use', { itemId: item.id })}>
              <small>×{item.count}</small>
              <span>{item.name}</span>
            </button>
          ))}
        </div>
        <p className="hint hot-hint">1–4 技能 · F 灵技 · G 守势</p>
        <nav className="hot-quick" aria-label="常用">
          <button className={['skill quick', panel === 'bag' ? 'on' : ''].filter(Boolean).join(' ')} title="背包" type="button" onClick={() => togglePanel('bag')}><small>包</small><span>背包</span></button>
          <button className={['skill quick', panel === 'quest' ? 'on' : ''].filter(Boolean).join(' ')} title="任务" type="button" onClick={() => togglePanel('quest')}><small>任</small><span>任务</span></button>
          <button className={['skill quick', panel === 'travel' ? 'on' : ''].filter(Boolean).join(' ')} title="地图" type="button" onClick={() => togglePanel('travel')}><small>图</small><span>地图</span></button>
          <button className={['skill quick', panel === 'album' ? 'on' : ''].filter(Boolean).join(' ')} title="旅迹和图鉴" type="button" onClick={() => togglePanel('album')}><small>册</small><span>图鉴</span></button>
          <button className="skill quick" title="助手" type="button" onClick={() => void gameClient.setMode('assistant')}><small>助</small><span>助手</span></button>
          <button className={['skill quick', showFx ? 'on' : ''].filter(Boolean).join(' ')} title="施法圈，可关" type="button" onClick={() => gameClient.setFx(!showFx)}><small>光</small><span>{showFx ? '光效' : '光关'}</span></button>
          <button className={['skill quick', ambience ? 'on' : ''].filter(Boolean).join(' ')} title="场景氛围底噪，可关" type="button" onClick={() => gameClient.setAmbience(!ambience)}><small>氛</small><span>{ambience ? '氛围' : '静音'}</span></button>
        </nav>
      </footer>
    </>
  )
}
