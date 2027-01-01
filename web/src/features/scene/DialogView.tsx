/** 地图上的 NPC 对话。服务入口会打开对应功能面板。 */

import { gameClient } from '../../core/GameClient'
import { lookForNpc } from '../../game/look'
import { useProfile, useUi } from '../../stores/hooks'
import { uiStore } from '../../stores/uiStore'
import { ActorFigure } from '../../components/ActorFigure'

interface DialogTopic {
  id: string
  name: string
  kind: string
  desc?: string
  detail?: string
  reward?: string
}

interface DialogAction {
  id: string
  label: string
}

interface DialogState {
  npcId?: string
  name?: string
  title?: string
  text?: string
  regard?: { tierName?: string; n?: number; cap?: number; likedName?: string }
  topics?: DialogTopic[]
  actions?: DialogAction[]
}

function topicKind(kind: string) {
  if (kind === 'turnin') return '可以交差'
  if (kind === 'accept') return '可以接受'
  return '进行中'
}

export function DialogView() {
  const dialog = useUi((state) => state.dialog) as DialogState | null
  const npcs = useProfile((state) => state.config?.npcs ?? [])
  if (!dialog) return null
  const topics = Array.isArray(dialog.topics) ? dialog.topics : []
  const actions = Array.isArray(dialog.actions) ? dialog.actions : []
  const gifts = actions.filter((action: any) => action.id === 'gift')
  const services = actions.filter((action: any) => String(action.id).startsWith('open:'))
  const quests = topics.filter((topic: any) => topic.kind === 'turnin' || topic.kind === 'accept')
  const choices = [...quests, ...gifts, ...services]
  const hasQuestChoice = topics.some((topic: any) => topic.kind === 'turnin' || topic.kind === 'accept')
  const row = npcs.find((npc: any) => npc.id === String(dialog.npcId || ''))
  const bust = lookForNpc(String(dialog.npcId || ''), row?.title || dialog.title || '', row?.panels ?? [])

  function choiceNo(id: string) {
    const index = choices.findIndex((item) => item.id === id)
    return index >= 0 && index < 9 ? index + 1 : 0
  }

  async function chooseDialog(actionId: string) {
    const npcId = dialog?.npcId
    if (!npcId || !actionId) return
    try {
      const result = await gameClient.act('/api/dialog', { npcId, action: actionId })
      uiStore.setState({ dialog: result.dialog ?? null })
      if (result.open) uiStore.setState({ panel: String(result.open) })
    } catch {
      /* 失败原因已经在 toast 里。 */
    }
  }

  return (
    <div className="dialog stage" role="dialog" aria-label={dialog.name}>
      <aside className="bust">
        <div className="bust-frame" style={{ ['--wash' as string]: bust.coat } as React.CSSProperties}>
          <ActorFigure look={bust} />
        </div>
        <b className="bust-name">{dialog.name}</b>{' '}
        <small>{dialog.title}</small>
        {dialog.regard ? <small className="regard">{dialog.regard.tierName} {dialog.regard.n}/{dialog.regard.cap}</small> : null}
      </aside>
      <div className="dialog-col">
        <header>
          <b>对话</b>
          <button className="btn slim" type="button" onClick={() => uiStore.setState({ dialog: null })}>离开</button>
        </header>
        <div className="dialog-body">
          <p className="say">{dialog.text}</p>
          {dialog.regard ? <p className="regard">{dialog.regard.tierName} {dialog.regard.n}/{dialog.regard.cap}{dialog.regard.likedName ? ` · 爱收${dialog.regard.likedName}` : ''}</p> : null}
          {Array.isArray(dialog.topics) ? (
            <>
              {topics.map((topic) => (
                <article key={topic.id} className={topic.kind === 'progress' ? 'topic pending' : `topic ${topic.kind}`}>
                  <div>
                    <b>
                      {topic.name}
                      <small>{topicKind(topic.kind)}</small>
                    </b>
                    <p>{topic.desc}</p>
                    {topic.detail ? <p className="hint">{topic.detail}</p> : null}
                    {topic.reward ? <p className="reward">{topic.kind === 'progress' ? '做完可得 ' : '奖励 '}{topic.reward}</p> : null}
                  </div>
                </article>
              ))}
              <div className="talk-choices">
                {topics.filter((item: any) => item.kind !== 'progress').map((topic) => (
                  <button key={'c' + topic.id} className={topic.kind === 'turnin' ? 'talk-choice lantern' : 'talk-choice'} type="button" onClick={() => void chooseDialog(topic.id)}>
                    {choiceNo(topic.id) ? <em className="key">{choiceNo(topic.id)}</em> : null}
                    <span>{topic.kind === 'turnin' ? '交付' : '接受'} · {topic.name}</span>
                  </button>
                ))}
                {gifts.map((action) => (
                  <button key={action.id} className="talk-choice" type="button" onClick={() => void chooseDialog(action.id)}>
                    {choiceNo(action.id) ? <em className="key">{choiceNo(action.id)}</em> : null}
                    <span>{action.label}</span>
                  </button>
                ))}
                {services.map((action) => (
                  <button key={action.id} className="talk-choice" type="button" onClick={() => void chooseDialog(action.id)}>
                    {choiceNo(action.id) ? <em className="key">{choiceNo(action.id)}</em> : null}
                    <span>{action.label}</span>
                  </button>
                ))}
                <button className="talk-choice leave" type="button" onClick={() => uiStore.setState({ dialog: null })}><span>离开</span></button>
              </div>
              {hasQuestChoice ? <p className="hint">数字键选上面的事，Enter 交付或接受，Esc 离开。</p> : services.length ? <p className="hint">数字键打开功能，Esc 离开。</p> : null}
            </>
          ) : (
            <div className="talk-choices">
              {actions.map((action) => (
                <button key={action.id} className="talk-choice" type="button" onClick={() => void chooseDialog(action.id)}><span>{action.label}</span></button>
              ))}
              <button className="talk-choice leave" type="button" onClick={() => uiStore.setState({ dialog: null })}><span>离开</span></button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
