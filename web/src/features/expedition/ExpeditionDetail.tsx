/** 单条远征的状态、选择、目标和交付。操作只提交服务器给的 revision。 */

import { rememberedChoiceName } from './expeditionStore'
import { choiceName, scoutHint, type ExpeditionView } from './expeditionTypes'

function itemLabel(config: { items?: { id: string; name?: string }[] } | null, itemId: string) {
  return config?.items?.find((row) => row.id === itemId)?.name ?? itemId
}

export function ExpeditionDetail({
  expedition,
  busy,
  config,
  onChoose,
  onReturn,
  onClaim,
  onAbandon,
}: {
  expedition: ExpeditionView
  busy: boolean
  config: { items?: { id: string; name?: string }[] } | null
  onChoose: (choiceId: string) => void
  onReturn: () => void
  onClaim: () => void
  onAbandon: () => void
}) {
  const hint = scoutHint(expedition)
  const objectives = expedition.objectives ?? []
  const reward = expedition.reward
  const canAbandon = expedition.status !== 'claimed' && expedition.status !== 'abandoned'

  return (
    <article className="expedition-detail">
      <header className="sheet-head">
        <b>{expedition.name}</b>
        <small>
          {expedition.statusName}
          {' · 进度 '}
          {expedition.revision}
        </small>
      </header>
      {hint ? <p className="empty expedition-hint">{hint}</p> : null}
      {!hint && expedition.desc ? <p className="lede">{expedition.desc}</p> : null}

      {expedition.status === 'clue' ? (
        <>
          <h3>选择航路</h3>
          <p className="lede">线索已经到手。选一条路，之后按服务器记下的目标去走。</p>
          <div className="choice">
            {(expedition.choices ?? []).map((choice) => (
              <button
                key={choice.id}
                type="button"
                disabled={busy}
                onClick={() => onChoose(choice.id)}
              >
                {choice.name}
              </button>
            ))}
          </div>
        </>
      ) : null}

      {objectives.length ? (
        <>
          <h3>探索目标</h3>
          {expedition.choiceId ? <p className="lede">当前航路：{choiceName(expedition, rememberedChoiceName(expedition))}</p> : null}
          {objectives.map((goal) => (
            <div key={goal.key} className="qline">
              <span>{goal.text}</span>
              <span>
                {goal.current}
                /
                {goal.need}
              </span>
              <span className="qbar">
                <i style={{ width: Math.min(100, (goal.current / Math.max(1, goal.need)) * 100) + '%' }} />
              </span>
            </div>
          ))}
        </>
      ) : null}

      {expedition.status === 'adventuring' ? (
        <p className="empty">按上面的目标去走。进度由服务器结算，完成后才能返回旅团。</p>
      ) : null}

      {expedition.status === 'explored' ? (
        <div className="row expedition-acts">
          <button className="btn lantern" type="button" disabled={busy} onClick={onReturn}>返回旅团</button>
        </div>
      ) : null}

      {expedition.status === 'ready' ? (
        <div className="row expedition-acts">
          <button className="btn lantern" type="button" disabled={busy} onClick={onClaim}>领取奖励</button>
        </div>
      ) : null}

      {reward && (expedition.status === 'ready' || expedition.status === 'claimed' || expedition.status === 'explored') ? (
        <p className="expedition-reward">
          交付报酬：经验 {reward.exp ?? 0}，金币 {reward.gold ?? 0}
          {(reward.items ?? []).map((item) => `，${itemLabel(config, item.itemId)} ×${item.count}`).join('')}
        </p>
      ) : null}

      {expedition.status === 'claimed' ? <p className="empty">这次远征的奖励已经领过了。</p> : null}
      {expedition.status === 'abandoned' ? <p className="empty">这次远征已经放弃。</p> : null}

      {canAbandon ? (
        <div className="row expedition-acts">
          <button className="btn light" type="button" disabled={busy} onClick={onAbandon}>放弃远征</button>
        </div>
      ) : null}
    </article>
  )
}
