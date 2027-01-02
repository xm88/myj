/** 助手界面：集中展示离线派遣和轻量业务操作，服务器开启安全模式避免角色挨打。 */

import { useEffect, useMemo, useState } from 'react'
import { api } from '../../core/api'
import { gameClient } from '../../core/GameClient'
import type { DispatchJob, ExpeditionList, ExpeditionView, NewsItem, PetRow, Profile } from '../../core/protocol'
import { useProfile, useSession } from '../../stores/hooks'
import { profileStore } from '../../stores/profileStore'
import { uiStore } from '../../stores/uiStore'
import { jobStartedAt, petCanScout, progressWidth } from './dispatchProgress'

const LOST_VOYAGE = 'exp_lost_voyage'

function remain(endsAt: number, clock: number) {
  const left = Math.max(0, endsAt - clock)
  const min = Math.floor(left / 60000)
  const sec = Math.floor((left % 60000) / 1000)
  return `${min}:${String(sec).padStart(2, '0')}`
}

function openPlayPanel(panel: string) {
  void gameClient.setMode('play')
  uiStore.setState({ panel })
}

function lostVoyageOf(list: ExpeditionList | null) {
  return list?.active?.find((item) => item.templateId === LOST_VOYAGE || item.name === '云海失航') ?? null
}

export function AssistantView() {
  const profile = useProfile((state) => state.profile)
  const config = useProfile((state) => state.config)
  const news = useProfile((state) => state.news)
  const profileEpoch = useProfile((state) => state.profileEpoch)
  const mode = useSession((state) => state.mode)
  const connected = useSession((state) => state.connected)
  const [clock, setClock] = useState(Date.now())
  const [expedition, setExpedition] = useState<ExpeditionView | null>(null)
  const [pickedPetId, setPickedPetId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function loadExpedition() {
    try {
      const data = await api<ExpeditionList>('/api/expeditions')
      setExpedition(lostVoyageOf(data))
    } catch {
      setExpedition(null)
    }
  }

  useEffect(() => {
    let cancelled = false
    void api<{ news: NewsItem[] }>('/api/news')
      .then((data) => {
        if (!cancelled) profileStore.setState({ news: data.news })
      })
      .catch(() => undefined)
    const timer = window.setInterval(() => setClock(Date.now()), 1000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    if (mode !== 'assistant') return
    void loadExpedition()
  }, [mode, connected, profileEpoch])

  const scoutEndsAt = expedition?.dispatch?.endsAt
  const scoutStatus = expedition?.status
  const scoutReadyFlag = expedition?.scoutReady
  useEffect(() => {
    if (mode !== 'assistant' || scoutStatus !== 'scouting' || !scoutEndsAt) return
    if (clock < scoutEndsAt || scoutReadyFlag) return
    void loadExpedition()
  }, [mode, clock, scoutEndsAt, scoutStatus, scoutReadyFlag])

  const castReadyNow = clock >= Number(profile?.castUntil || 0)
  const pinchReadyNow = clock >= Number(profile?.pinchUntil || 0)
  const seals = profile?.seals ?? []
  const sealLit = useMemo(() => seals.filter((seal) => seal.open).length, [seals])
  const sealGot = useMemo(() => seals.reduce((sum, seal) => sum + Number(seal.got || 0), 0), [seals])
  const sealSpan = useMemo(() => seals.reduce((sum, seal) => sum + Number(seal.span || 0), 0), [seals])
  const scoutPets = useMemo(
    () => (profile?.pets ?? []).filter((pet) => petCanScout(pet, config?.pets)),
    [profile?.pets, config?.pets],
  )

  if (mode !== 'assistant') return null

  async function runExpedition(body: Record<string, unknown>) {
    if (!expedition || busy) return
    setBusy(true)
    try {
      await gameClient.act('/api/expeditions/dispatch', body)
      setPickedPetId(null)
      await loadExpedition()
    } catch {
      await loadExpedition()
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="assistant">
      <div className="sheet">
        <header className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <div className="row" style={{ alignItems: 'center' }}>
            <img className="mark" src="/art/fi-ui-emblem.jpg?v=q2" alt="" />
            <h2>旅团助手</h2>
          </div>
          <div className="row">
            <button className="btn lantern" type="button" onClick={() => void gameClient.setMode('play')}>
              回到冒险
            </button>
            <button className="btn light" type="button" onClick={() => gameClient.logout()}>
              离开
            </button>
          </div>
        </header>
        {profile ? <Hero profile={profile} /> : null}
        <div className="phone-cards">
          <section className="phone-card">
            <div className="card-top">
              <b>派遣</b>{' '}
              <small>灵兽 {profile?.pets?.length ?? 0} 只</small>
            </div>
            {(profile?.dispatches ?? []).map((job: DispatchJob) => {
              const startedAt = jobStartedAt(job, config?.durations)
              const ready = Boolean(job.ready) || clock >= job.endsAt
              return (
                <article key={job.id} className="phone-job">
                  <b>
                    {job.petName} · {job.nodeName}
                  </b>
                  <div className="progress">
                    <i style={{ width: progressWidth(startedAt, job.endsAt, clock, ready) }} />
                  </div>
                  <div>{ready ? '已经回来了' : `剩余 ${remain(job.endsAt, clock)}`}</div>
                  <div className="row">
                    {profile?.devTools && !ready ? (
                      <button className="btn light" type="button" onClick={() => void gameClient.act('/api/dispatches/finish', { id: job.id })}>
                        测试：立刻完成
                      </button>
                    ) : null}
                    <button className="btn lantern" type="button" disabled={!ready} onClick={() => void gameClient.act('/api/dispatches/claim', { id: job.id })}>
                      领取
                    </button>
                  </div>
                </article>
              )
            })}
            {!profile?.dispatches?.length ? <p className="muted">还没有派遣。回冒险找莎雅，或在派遣面板把灵兽派出去。</p> : null}
            <button className="btn" type="button" onClick={() => openPlayPanel('dispatch')}>
              打开派遣
            </button>
          </section>
          <ExpeditionCard
            expedition={expedition}
            pets={profile?.pets ?? []}
            scoutPets={scoutPets}
            clock={clock}
            pickedPetId={pickedPetId}
            busy={busy}
            onPick={setPickedPetId}
            onDispatch={() => {
              if (!expedition || !pickedPetId) return
              void runExpedition({ id: expedition.id, petId: pickedPetId, revision: expedition.revision })
            }}
            onCollect={() => {
              if (!expedition) return
              void runExpedition({ id: expedition.id, revision: expedition.revision, collect: true })
            }}
          />
          <AssistantCard title="拍卖" small="跳市" text="看在售、上架材料。成交仍按原来的旅税结算。" panel="market" />
          <AssistantCard title="旅册" small="图鉴" text="旅迹、遇见过的异兽、契约过的灵兽，还有踏过的地方。" panel="album" />
          <AssistantCard title="名帖" small={profile?.titleName || '未挂称谓'} text={`一日三件事和名字上的称谓。做完不加金币。${profile?.school?.seat?.note ? `${profile.school.seat.note}，不挂到名字上。` : ''}`} panel="slate" />
          <AssistantCard title="好友" small={`驿站 ${profile?.unreadMail || 0}`} text="私聊、短信和登门。短信不带东西。登门一天留一枝露芽。" panel="social" />
          <AssistantCard title="公会" small={profile?.guild?.name ?? '未加入'} text={profile?.guild ? '点卯、公告和捐献都在堂口。' : '还没有公会。点这里去创建或加入。'} panel="guild" />
          <AssistantCard title="引路" small={profile?.trail?.peerName ? `路谊 ${profile.trail.bond}` : '未结'} text="一天互传一句。不加金币和属性。" panel="trail" />
          <AssistantCard title="抛竿" small={castReadyNow ? '可抛' : '歇着'} text="星落镇或月光湖钓一条银鳞鱼。不涨熟练。" panel="cast" />
          <AssistantCard title="采露" small={pinchReadyNow ? '可采' : '歇着'} text="翠叶森林捏一枝露芽。不涨熟练，也不能卖。" panel="pinch" />
          <AssistantCard title="功绩" small={`印 ${sealLit}/${profile?.seals?.length || 0}`} text={`做成一件就亮，细事 ${sealGot}/${sealSpan} 按件记着。不加属性，也不挂到名字上。`} panel="merit" />
          <AssistantCard title="茶席" small={profile?.tea?.ready ? '可坐' : '茶还温着'} text="星落镇坐一会儿。话是现成的，不送东西。" panel="tea" />
          <AssistantCard title="河灯" small={profile?.lamp?.today ? '今日已放' : '一天一盏'} text="月光湖上的一点光。不钓鱼，也不改抛竿。" panel="lamp" />
          <AssistantCard title="巷里" small={profile?.lane?.bird?.today ? '雀已喂' : '可喂雀'} text="抚琴、对弈、喂雀，或在细雨里躲到檐下。不加金币。" panel="lane" />
          <AssistantCard title="院落" small={profile?.yard?.sweep?.today ? '阶已扫' : '可扫阶'} text="扫阶、晾巾、汲水，或在墙上贴一句。不加金币。" panel="yard" />
          <AssistantCard title="龛前" small={profile?.niche?.scent?.today ? '香已上' : '可上香'} text="上香、摇铃、供果，或问一声安。不加金币。" panel="niche" />
          <AssistantCard title="西圃" small={profile?.bed?.soil?.today ? '土已培' : '可培土'} text="培土、插枝、拂叶，或问一声圃。不加金币。" panel="bed" />
          <AssistantCard title="东塾" small={profile?.hall?.ink?.today ? '墨已研' : '可研墨'} text="研墨、铺纸、拂案，或问一声句。不加金币。" panel="hall" />
          <AssistantCard title="南灶" small={profile?.stove?.wood?.today ? '柴已添' : '可添柴'} text="添柴、温粥、拂灶，或问一声灶。不加金币。" panel="stove" />
          <AssistantCard title="槽棚" small={profile?.crib?.hay?.today ? '料已添' : '可添料'} text="添料、换料、拂槽，或问一声槽。不加金币。" panel="crib" />
          <AssistantCard title="磨坊" small={profile?.mill?.grind?.today ? '磨已推' : '可推磨'} text="推磨、换箩、拂磨，或问一声磨。不加金币。" panel="mill" />
          <AssistantCard title="绣棚" small={profile?.loom?.needle?.today ? '针已穿' : '可穿针'} text="穿针、换样、拂架，或问一声绣。不加金币。" panel="loom" />
          <AssistantCard title="窑棚" small={profile?.kiln?.blank?.today ? '坯已揉' : '可揉坯'} text="揉坯、换釉、拂轮，或问一声窑。不加金币。" panel="kiln" />
          <AssistantCard title="北坪" small={profile?.ridge?.brew?.today ? '药已炼' : '可炼药'} text="炼药、合宠、打造，或问一声金。不加金币。" panel="ridge" />
          <AssistantCard title="师席" small={profile?.school?.seat?.done ? '已拜' : '可拜师'} text="拜一次师，记一门技能，或领一件镇上的小事。不加金币。" panel="school" />
          <AssistantCard title="衣橱" small={`${profile?.looks?.length || 0}/3`} text="记下衣色、绦带和坐骑预览。换上不改步子。" panel="looks" />
          <AssistantCard title="染色" small={profile?.dye ? '衣色已换' : '暖茶'} text="披风换个颜色。攻击、防御和步子不读它。" panel="dye" />
          <AssistantCard title="坐骑" small={profile?.mount ? '预览亮着' : '还没亮出'} text="四匹都是看着的。亮出来不改步子。" panel="mount" />
          <AssistantCard title="遗迹" small="门槛" text="先看等级、线路和会遇见谁，再决定进不进。" panel="dungeon" />
        </div>
        <div className="phone-row">
          <button className="tile" type="button" onClick={() => openPlayPanel('bag')}>
            <b>背包</b>
            <div className="muted">{profile?.bag?.length ?? 0} 格</div>
          </button>
          <button className="tile" type="button" onClick={() => openPlayPanel('info')}>
            <b>角色</b>
            <div className="muted">{profile?.weaponName ?? '技能'}</div>
          </button>
        </div>
        <section className="hero" style={{ marginTop: 14 }}>
          <h3>今日传闻</h3>
          {!news.length ? <div className="muted">世界还很安静。</div> : null}
          {news.map((item) => (
            <div key={item.t}>{item.text}</div>
          ))}
        </section>
      </div>
    </main>
  )
}

function ExpeditionCard({
  expedition,
  pets,
  scoutPets,
  clock,
  pickedPetId,
  busy,
  onPick,
  onDispatch,
  onCollect,
}: {
  expedition: ExpeditionView | null
  pets: PetRow[]
  scoutPets: PetRow[]
  clock: number
  pickedPetId: string | null
  busy: boolean
  onPick: (id: string | null) => void
  onDispatch: () => void
  onCollect: () => void
}) {
  const scout = expedition?.dispatch
  const scoutPet = pets.find((pet) => pet.id === scout?.petId)
  const scoutReady = Boolean(expedition?.scoutReady || scout?.ready || (scout && clock >= scout.endsAt))
  const afterClue = expedition && expedition.status !== 'preparing' && expedition.status !== 'scouting'

  return (
    <section className="phone-card">
      <div className="card-top">
        <b>远征</b>{' '}
        <small>{expedition?.statusName || '云海失航'}</small>
      </div>
      {!expedition ? <p className="muted">还没有进行中的「云海失航」。接取后可以在这里派出侦察。</p> : null}
      {expedition ? (
        <article className="phone-job">
          <b>{expedition.name || '云海失航'}</b>
          <div className="muted">{expedition.statusName}</div>
          {expedition.status === 'preparing' ? (
            <>
              <p>先派一只探索型灵兽去侦察。</p>
              {scoutPets.length ? (
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  {scoutPets.map((pet) => (
                    <button
                      key={pet.id}
                      className={pickedPetId === pet.id ? 'btn lantern' : 'btn light'}
                      type="button"
                      onClick={() => onPick(pickedPetId === pet.id ? null : pet.id ?? null)}
                    >
                      {pet.name}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted">现在没有空闲的探索型灵兽。</p>
              )}
              <div className="row">
                <button className="btn lantern" type="button" disabled={!pickedPetId || busy} onClick={onDispatch}>
                  派出侦察
                </button>
              </div>
            </>
          ) : null}
          {expedition.status === 'scouting' && scout ? (
            <>
              <div>
                {scoutPet?.name || '探索灵兽'} · 侦察
              </div>
              <div className="progress">
                <i style={{ width: progressWidth(scout.startedAt, scout.endsAt, clock, scoutReady) }} />
              </div>
              <div>{scoutReady ? '侦察已经回来了' : `剩余 ${remain(scout.endsAt, clock)}`}</div>
              <div className="row">
                <button className="btn lantern" type="button" disabled={!scoutReady || busy} onClick={onCollect}>
                  收取线索
                </button>
              </div>
            </>
          ) : null}
          {afterClue ? <p>线索已经拿到。请到电脑上继续探索。</p> : null}
        </article>
      ) : null}
    </section>
  )
}

function Hero({ profile }: { profile: Profile }) {
  return (
    <section className="hero">
      <div className="muted">Lv.{profile.level}</div>
      <h2>{profile.name}</h2>
      <div>
        金币 {profile.gold} · {profile.weather?.name} · {profile.periodName}
      </div>
      <p className="lede">{profile.weather?.desc}</p>
    </section>
  )
}

function AssistantCard({ title, small, text, panel }: { title: string; small: string; text: string; panel: string }) {
  return (
    <button className="phone-card" type="button" onClick={() => openPlayPanel(panel)}>
      <div className="card-top">
        <b>{title}</b>{' '}
        <small>{small}</small>
      </div>
      <p>{text}</p>
    </button>
  )
}
