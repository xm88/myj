/** 随人物移动的动作标记。只负责折行、溢出汇总和落点，不接收点击。 */

import type { ActionMark } from '../game/actionMarks'
import type { MarkLayout } from '../game/markLayout'

export function ActorActionMarks({
  marks,
  extra = 0,
  layout,
  actorKey,
}: {
  marks: ActionMark[]
  extra?: number
  layout: MarkLayout
  actorKey?: string
}) {
  const style = {
    left: `${layout.left}px`,
    top: `${layout.top}px`,
    width: `${layout.width}px`,
    gridTemplateColumns: `repeat(${Math.max(1, layout.cols)}, minmax(0, 1fr))`,
  }
  return (
    layout.visible && (marks.length || extra) ? (
      <span
        className={['action-marks', 'is-' + layout.placement].filter(Boolean).join(' ')}
        style={style}
        data-action-marks=""
        data-actor={actorKey || 'self'}
        data-placement={layout.placement}
        data-extra={extra || undefined}
        aria-hidden="true"
      >
        {marks.map((mark) => (
          <span className="emote-bubble" data-mark-id={mark.id} key={mark.id}>{mark.text}</span>
        ))}
        {extra ? <span className="emote-bubble action-more" data-mark-id="+n">+{extra}</span> : null}
      </span>
    ) : null
  )
}
