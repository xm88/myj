/** 登录与角色创建：游客、注册、登录及种族武器选择共用服务器提供的规则。 */

import { useEffect, useState } from 'react'
import { IconMedal } from '../../components/IconMedal'
import { Toasts } from '../../components/Toasts'
import { api } from '../../core/api'
import { gameClient } from '../../core/GameClient'
import { weaponIcon } from '../../game/art'
import { useSession } from '../../stores/hooks'
import { sessionStore } from '../../stores/sessionStore'

type Weapon = { id: string; name: string; blurb: string }
type Race = { id: string; name: string; blurb: string; growth: string }

export function GateView() {
  const needCharacter = useSession((state) => state.needCharacter)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [weapon, setWeapon] = useState('sword_shield')
  const [race, setRace] = useState('human')
  const [weapons, setWeapons] = useState<Weapon[]>([])
  const [races, setRaces] = useState<Race[]>([])

  useEffect(() => {
    api<{ weapons: Weapon[]; races?: Race[] }>('/api/weapons')
      .then((data) => {
        setWeapons(data.weapons)
        setRaces(data.races ?? [])
      })
      .catch(() => {
        gameClient.toast('武器列表没有加载出来')
      })
  }, [])

  async function enter(path: string, body?: object) {
    try {
      const result = await api<{ token: string }>(path, body ?? {})
      gameClient.saveToken(result.token)
      await gameClient.refresh()
      if (!sessionStore.getState().needCharacter) gameClient.connect()
    } catch (err) {
      gameClient.toast(err instanceof Error ? err.message : '进不去')
    }
  }

  async function create() {
    try {
      await api('/api/characters', { name, weaponType: weapon, race })
      await gameClient.refresh()
      gameClient.connect()
    } catch (err) {
      gameClient.toast(err instanceof Error ? err.message : '创建失败')
    }
  }

  if (needCharacter) {
    return (
      <main className="gate">
        <section className="card">
          <header className="win-bar">创建角色</header>
          <img className="emblem" src="/art/fi-ui-emblem.jpg?v=q2" alt="" />
          <h1>你是哪一位旅人</h1>
          <p className="lede">先选种族。每级怎么长，从这里定下，以后不能改。武器还能换。</p>
          <label className="field">
            <span>名字</span>
            <input value={name} maxLength={12} placeholder="两个字到十二个字" onChange={(event) => setName(event.target.value)} />
          </label>
          <div className="weapons">
            {races.map((item) => (
              <button key={item.id} type="button" className={race === item.id ? 'weapon on' : 'weapon'} onClick={() => setRace(item.id)}>
                <b>{item.name}</b>{' '}
                <small>{item.blurb}</small>
                <small>{item.growth}</small>
              </button>
            ))}
          </div>
          <div className="weapons">
            {weapons.map((item) => (
              <button key={item.id} type="button" className={weapon === item.id ? 'weapon on' : 'weapon'} onClick={() => setWeapon(item.id)}>
                <IconMedal src={weaponIcon[item.id] ?? ''} />
                <b>{item.name}</b>{' '}
                <small>{item.blurb}</small>
              </button>
            ))}
          </div>
          <div className="row" style={{ marginTop: 16 }}>
            <button className="btn lantern" type="button" onClick={() => void create()}>
              进入星落镇
            </button>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="gate">
      <section className="card">
        <header className="win-bar">浮岛旅团</header>
        <img className="emblem" src="/art/fi-ui-emblem.jpg?v=q2" alt="" />
        <h1>进入游戏</h1>
        <p className="lede">点地名走路，点名字旁边的按钮对话或战斗。同一个角色，也可以用助手收派遣。</p>
        <Toasts inline />
        <div className="row">
          <label className="field" style={{ flex: 1 }}>
            <span>邮箱</span>
            <input value={email} autoComplete="username" onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label className="field" style={{ flex: 1 }}>
            <span>密码</span>
            <input value={password} type="password" autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} />
          </label>
        </div>
        <div className="row">
          <button className="btn" type="button" onClick={() => void enter('/api/auth/login', { email, password })}>
            登录
          </button>
          <button className="btn light" type="button" onClick={() => void enter('/api/auth/register', { email, password })}>
            注册
          </button>
          <button className="btn lantern" type="button" onClick={() => void enter('/api/auth/guest')}>
            游客进入
          </button>
        </div>
      </section>
    </main>
  )
}
