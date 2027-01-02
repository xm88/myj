/** 手机助手远征列表：按服务器状态展示每条远征，选宠、收线索都留在助手里。 */

import { useMemo, useState } from 'react'
import type { PetRow } from '../../core/protocol'
import { progressWidth } from '../assistant/dispatchProgress'
import {
  idlePetsFromServer,
  idleQualifiedPets,
  requiredSpecialtiesOf,
  scoutBlockFromServer,
  scoutBlockReason,
  scoutBlockText,
  scoutNeedText,
} from './expeditionPets'
import { choiceName, phoneNextStep, type ExpeditionList, type ExpeditionView } from './expeditionTypes'

function remain(endsAt: number, clock: number) {
  const left = Math.max(0, endsAt - clock)
  const min = Math.floor(left / 60000)
  const sec = Math.floor((left % 60000) / 1000)
  return `${min}:${String(sec).padStart(2, '0')}`
}

export function PhoneExpeditionList({
  list,
  loaded,
  error,
  stale,
  busyKey,
  pets,
  catalog,
  ordinaryJobs,
  clock,
  choiceNames,
  onRetry,
  onDispatch,
  onCollect,
}: {
  list: ExpeditionList
  loaded: boolean
  error: string
  stale: boolean
  busyKey: string
  pets: PetRow[]
  catalog?: { id: string; name?: string; work?: string; dispatch?: Record<string, number | undefined> }[]
  ordinaryJobs?: { id?: string }[]
  clock: number
  choiceNames: Record<string, string>
  onRetry: () => void
  onDispatch: (exp: ExpeditionView, petId: string) => void
  onCollect: (exp: ExpeditionView) => void
}) {
  const [picked, setPicked] = useState<Record<string, string | null>>({})
  const active = list.active
  const available = list.available

  return (
    <section className="phone-card">
      <div className="card-top">
        <b>远征</b>{' '}
        <small>{active.length ? `${active.length} 条进行中` : '按服务器状态'}</small>
      </div>
      {error ? (
        <p className="expedition-error" role="alert">
          {error}
          {stale ? ' 仍显示上次成功取到的远征。' : ''}
          {' '}
          <button className="btn light" type="button" onClick={onRetry}>重试</button>
        </p>
      ) : null}
      {!loaded && !active.length && !available.length ? <p className="muted">正在向服务器核对远征。</p> : null}
      {loaded && !active.length && !available.length && !error ? (
        <p className="muted">现在没有可接或进行中的远征。可在电脑远征窗口查看。</p>
      ) : null}

      {available.map((offer) => (
        <article key={offer.templateId} className="phone-job">
          <b>{offer.name}</b>
          <div className="muted">{offer.minLevel}级可接</div>
          {offer.desc ? <p className="muted">{offer.desc}</p> : null}
          <p>请在电脑远征窗口接下。手机这边不会替你接取，也不必跳回冒险界面。</p>
        </article>
      ))}

      {active.map((exp) => (
        <PhoneExpeditionCard
          key={exp.id}
          expedition={exp}
          pets={pets}
          catalog={catalog}
          ordinaryJobs={ordinaryJobs}
          expeditions={active}
          clock={clock}
          pickedPetId={picked[exp.id] ?? null}
          busy={busyKey === exp.id}
          remembered={choiceNames[`${exp.id}:${exp.choiceId}`]}
          onPick={(petId) => setPicked((current) => ({ ...current, [exp.id]: petId }))}
          onDispatch={(petId) => onDispatch(exp, petId)}
          onCollect={() => onCollect(exp)}
        />
      ))}
    </section>
  )
}

function PhoneExpeditionCard({
  expedition,
  pets,
  catalog,
  ordinaryJobs,
  expeditions,
  clock,
  pickedPetId,
  busy,
  remembered,
  onPick,
  onDispatch,
  onCollect,
}: {
  expedition: ExpeditionView
  pets: PetRow[]
  catalog?: { id: string; name?: string; work?: string; dispatch?: Record<string, number | undefined> }[]
  ordinaryJobs?: { id?: string }[]
  expeditions: ExpeditionView[]
  clock: number
  pickedPetId: string | null
  busy: boolean
  remembered?: string
  onPick: (id: string | null) => void
  onDispatch: (petId: string) => void
  onCollect: () => void
}) {
  const specialties = requiredSpecialtiesOf(expedition)
  const idle = useMemo(() => {
    const fromServer = idlePetsFromServer(pets, expedition.usablePetIds)
    return fromServer ?? idleQualifiedPets(pets, catalog, specialties)
  }, [pets, catalog, specialties, expedition.usablePetIds])
  const block = scoutBlockFromServer(expedition.scoutBlock)
    ?? scoutBlockReason({ pets, catalog, specialties, ordinaryJobs, expeditions })
  const scout = expedition.dispatch
  const scoutPet = pets.find((pet) => pet.id === scout?.petId)
  const scoutReady = Boolean(expedition.scoutReady || scout?.ready || (scout && clock >= scout.endsAt))
  const branch = expedition.choiceId ? choiceName(expedition, remembered) : ''

  return (
    <article className="phone-job">
      <b>{expedition.name}</b>
      <div className="muted">{expedition.statusName}</div>
      {branch ? <div className="muted">当前分支：{branch}</div> : null}

      {expedition.status === 'preparing' ? (
        <>
          <p>先派一只{scoutNeedText(specialties)}去侦察。</p>
          {block === 'none' ? (
            <div className="row" style={{ flexWrap: 'wrap' }}>
              {idle.map((pet) => (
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
            scoutBlockText(block, pets, specialties).split('\n').map((line) => (
              <p key={line} className="muted">{line}</p>
            ))
          )}
          <div className="row">
            <button
              className="btn lantern"
              type="button"
              disabled={!pickedPetId || busy || block !== 'none'}
              onClick={() => {
                if (pickedPetId) onDispatch(pickedPetId)
              }}
            >
              派出侦察
            </button>
          </div>
        </>
      ) : null}

      {expedition.status === 'scouting' && scout ? (
        <>
          <div>
            {scoutPet?.name || '侦察灵兽'} · 侦察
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

      {expedition.status !== 'preparing' && expedition.status !== 'scouting' ? (
        <>
          {(expedition.objectives ?? []).map((goal) => (
            <div key={goal.key} className="muted">
              {goal.text} {goal.current}/{goal.need}
            </div>
          ))}
          <p>{phoneNextStep(expedition)}</p>
        </>
      ) : null}
    </article>
  )
}
