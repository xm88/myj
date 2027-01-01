/* eslint-disable @typescript-eslint/no-explicit-any */
/** 旅册：旅迹、异兽、灵兽和踏过的地方。见闻由服务器记，这里只翻页。 */

import { Fragment, useEffect, useState } from 'react'
import { ActorFigure } from '../../components/ActorFigure'
import { api } from '../../core/api'
import { gameClient } from '../../core/GameClient'
import { lookForMonster, lookForPet } from '../../game/look'
import { usePanel } from './usePanel'

export function AlbumPanel() {
  const { profile } = usePanel()
  const [book, setBook] = useState<any>(null)
  const [tab, setTab] = useState<'deed' | 'beast' | 'pet' | 'land'>('deed')
  const [beastFilter, setBeastFilter] = useState<'all' | 'known' | 'unknown'>('all')
  const [petFilter, setPetFilter] = useState<'all' | 'known' | 'unknown'>('all')
  const [picked, setPicked] = useState('')

  useEffect(() => {
    let ticket = 0
    async function load() {
      const mine = ++ticket
      try {
        const next = await api<any>('/api/album')
        if (mine !== ticket) return
        setBook(next)
      } catch (err) {
        if (mine === ticket) gameClient.toast(err instanceof Error ? err.message : '旅册没有翻开')
      }
    }
    void load()
    return () => {
      ticket += 1
    }
  }, [profile])

  const summary = book?.summary
  const deeds = book?.deeds ?? []
  const beasts = (() => {
    const rows = book?.beasts ?? []
    if (beastFilter === 'known') return rows.filter((row: any) => row.state !== 'unknown')
    if (beastFilter === 'unknown') return rows.filter((row: any) => row.state === 'unknown')
    return rows
  })()
  const pets = (() => {
    const rows = book?.companions ?? []
    if (petFilter === 'known') return rows.filter((row: any) => row.known)
    if (petFilter === 'unknown') return rows.filter((row: any) => !row.known)
    return rows
  })()
  const lands = book?.lands ?? []
  const selectedDeed = deeds.find((row: any) => row.id === picked) ?? deeds.find((row: any) => !row.done) ?? deeds[0] ?? null
  const selectedBeast = beasts.find((row: any) => row.id === picked) ?? beasts[0] ?? null
  const selectedPet = pets.find((row: any) => row.id === picked) ?? pets[0] ?? null
  const selectedLand = lands.find((row: any) => row.id === picked) ?? lands[0] ?? null
  function width(current: number, need: number) {
    if (!need) return '0%'
    return `${Math.min(100, Math.max(0, (current / need) * 100))}%`
  }
  function beastLook(beast: any) {
    if (beast.state === 'unknown') return lookForMonster(beast.id, 'normal', '#8a7a66')
    return lookForMonster(beast.id, beast.role, beast.tint)
  }
  const setPicked_ = setPicked
  void setPicked_

  return (
    <>
      {!book ? <p className="empty">正在翻开旅册…</p> : (
        <>
          <p className="album-sum">
            旅迹 {summary?.deedsDone}/{summary?.deeds}
            · 异兽 {summary?.seen}/{summary?.beasts}
            · 灵兽 {summary?.pets}/{summary?.petTotal}
            · 踏足 {summary?.maps}/{summary?.mapTotal}
          </p>
          <div className="seg album-tabs">
            <button className={tab === 'deed' ? 'on' : ''} type="button" onClick={() => setTab('deed')}>旅迹</button>
            <button className={tab === 'beast' ? 'on' : ''} type="button" onClick={() => setTab('beast')}>异兽</button>
            <button className={tab === 'pet' ? 'on' : ''} type="button" onClick={() => setTab('pet')}>灵兽</button>
            <button className={tab === 'land' ? 'on' : ''} type="button" onClick={() => setTab('land')}>山川</button>
          </div>
          {tab === 'deed' ? (
            <div className="album-layout">
              <div className="deed-list">
                {deeds.map((deed: any) => (
                  <button key={deed.id} type="button" className={['deed', deed.done ? 'done' : '', selectedDeed?.id === deed.id ? 'on' : ''].filter(Boolean).join(' ')} onClick={() => setPicked(deed.id)}>
                    <i className="seal">{deed.done ? '成' : '迹'}</i>
                    <span>
                      <b>{deed.name}</b>{' '}
                      <small>{deed.blurb}</small>
                      <em className="deed-bar"><i style={{ width: width(deed.current, deed.need) }} /></em>
                    </span>
                    <em className="count">{Math.min(deed.current, deed.need)}/{deed.need}</em>
                  </button>
                ))}
              </div>
              {selectedDeed ? (
                <aside className={['album-side', selectedDeed.done ? 'done' : ''].filter(Boolean).join(' ')}>
                  <i className="seal big">{selectedDeed.done ? '成' : '迹'}</i>
                  <h3>{selectedDeed.name}</h3>
                  <p>{selectedDeed.blurb}</p>
                  <p className="hint">{selectedDeed.done ? '已经记下。' : '还差一截。'} {Math.min(selectedDeed.current, selectedDeed.need)}/{selectedDeed.need}</p>
                </aside>
              ) : null}
            </div>
          ) : tab === 'beast' ? (
            <>
              <div className="seg album-tabs thin">
                <button type="button" className={beastFilter === 'all' ? 'on' : ''} onClick={() => setBeastFilter('all')}>全部</button>
                <button type="button" className={beastFilter === 'known' ? 'on' : ''} onClick={() => setBeastFilter('known')}>已见</button>
                <button type="button" className={beastFilter === 'unknown' ? 'on' : ''} onClick={() => setBeastFilter('unknown')}>未遇</button>
              </div>
              {!beasts.length ? <p className="empty">这一栏是空的。</p> : (
                <div className="album-layout">
                  <div className="album-grid">
                    {beasts.map((beast: any) => (
                      <button key={beast.id} type="button" className={['album-card', beast.state, selectedBeast?.id === beast.id ? 'on' : ''].filter(Boolean).join(' ')} aria-label={beast.state === 'unknown' ? '未曾遇见的异兽' : beast.name} onClick={() => setPicked(beast.id)}>
                        <ActorFigure className="album-fig" look={beastLook(beast)} />
                        <b className="nm">{beast.state === 'unknown' ? '？？？' : beast.name}</b>{' '}
                        <small>{beast.state === 'unknown' ? '未遇' : beast.stateName}</small>
                      </button>
                    ))}
                  </div>
                  {selectedBeast ? (
                    <aside className="album-side">
                      <ActorFigure className="album-fig side" look={beastLook(selectedBeast)} />
                      <h3>{selectedBeast.state === 'unknown' ? '未曾遇见' : selectedBeast.name}</h3>
                      {selectedBeast.state === 'unknown' ? <p>还没遇见。走进它活动的地方，打一场就会记上。</p> : (
                        <>
                          <p>{selectedBeast.roleName} · {selectedBeast.level} 级 · {selectedBeast.element}</p>
                          <p>{selectedBeast.places.length ? selectedBeast.places.join('、') : '没有固定的出没地'}</p>
                          <p>{selectedBeast.state === 'met' ? '遇见过，还没击败。' : `击败 ${selectedBeast.kills} 次。`}</p>
                        </>
                      )}
                    </aside>
                  ) : null}
                </div>
              )}
            </>
          ) : tab === 'pet' ? (
            <>
              <div className="seg album-tabs thin">
                <button type="button" className={petFilter === 'all' ? 'on' : ''} onClick={() => setPetFilter('all')}>全部</button>
                <button type="button" className={petFilter === 'known' ? 'on' : ''} onClick={() => setPetFilter('known')}>已契约</button>
                <button type="button" className={petFilter === 'unknown' ? 'on' : ''} onClick={() => setPetFilter('unknown')}>未契约</button>
              </div>
              {!pets.length ? <p className="empty">这一栏是空的。</p> : (
                <div className="album-layout">
                  <div className="album-grid">
                    {pets.map((pet: any) => (
                      <button key={pet.id} type="button" className={['album-card', !pet.known ? 'unknown' : '', pet.known ? 'felled' : '', selectedPet?.id === pet.id ? 'on' : ''].filter(Boolean).join(' ')} aria-label={pet.known ? pet.name : '尚未契约的灵兽'} onClick={() => setPicked(pet.id)}>
                        <ActorFigure className="album-fig" look={lookForPet(pet.id)} />
                        <b className="nm">{pet.known ? pet.name : '？？？'}</b>{' '}
                        <small>{pet.known ? pet.roleName : '未契约'}</small>
                      </button>
                    ))}
                  </div>
                  {selectedPet ? (
                    <aside className="album-side">
                      <ActorFigure className="album-fig side" look={lookForPet(selectedPet.id)} />
                      <h3>{selectedPet.known ? selectedPet.name : '尚未契约'}</h3>
                      {!selectedPet.known ? <p>还没契约。契约或获赠之后，会留在这本册子里。</p> : (
                        <>
                          <p>{selectedPet.roleName} · {selectedPet.rarityName}</p>
                          <p>{selectedPet.battle} · {selectedPet.work}</p>
                          <p>{selectedPet.desc}</p>
                        </>
                      )}
                    </aside>
                  ) : null}
                </div>
              )}
            </>
          ) : (
            <div className="album-layout">
              <div className="album-grid lands">
                {lands.map((land: any) => (
                  <button key={land.id} type="button" className={['album-card land', !land.visited ? 'unknown' : '', land.visited ? 'felled' : '', selectedLand?.id === land.id ? 'on' : ''].filter(Boolean).join(' ')} onClick={() => setPicked(land.id)}>
                    <i className="seal">{land.kind === 'town' ? '镇' : land.kind === 'dungeon' ? '副本' : '野'}</i>
                    <b className="nm">{land.name}</b>{' '}
                    <small>{land.visited ? '已踏足' : '尚未踏足'}</small>
                  </button>
                ))}
              </div>
              {selectedLand ? (
                <aside className="album-side">
                  <h3>{selectedLand.name}</h3>
                  <p>{selectedLand.kindName} · {selectedLand.unlockLevel} 级可入</p>
                  <p>{selectedLand.visited ? '已经踏过。' : '还没去过。'}</p>
                  <p>{selectedLand.blurb}</p>
                </aside>
              ) : null}
            </div>
          )}
        </>
      )}
    </>
  )
}
