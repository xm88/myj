/** 短提示列表。登录页和冒险壳共用。 */

import { useUi } from '../stores/hooks'

export function Toasts({ inline }: { inline?: boolean }) {
  const toasts = useUi((state) => state.toasts)
  return (
    <div className="toasts" style={inline ? { position: 'static', marginBottom: 12 } : undefined}>
      {toasts.map((item) => (
        <div key={item.id} className="toast">
          {item.text}
        </div>
      ))}
    </div>
  )
}
