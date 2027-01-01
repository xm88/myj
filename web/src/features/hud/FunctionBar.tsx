/** 右侧功能栏。未读邮件、今日小事和未分配潜力仍用原来的角标。 */

import { useProfile, useUi } from '../../stores/hooks'
import { FUNC_PANELS } from '../panels/panelMeta'
import { togglePanel } from '../panels/panelApi'

export function FunctionBar() {
  const panel = useUi((state) => state.panel)
  const profile = useProfile((state) => state.profile) as Record<string, any> | null
  return (
    <nav className="funcs">
      {FUNC_PANELS.map(([id, label]) => (
        <button key={id} className={panel === id ? 'on' : ''} type="button" onClick={() => togglePanel(id)}>
          {label}
          {id === 'social' && profile?.unreadMail ? <em>{profile.unreadMail}</em> : null}
          {id === 'slate' && profile?.day?.done && !profile?.day?.kept ? <em>!</em> : null}
          {id === 'info' && profile?.unspent ? <em>{profile.unspent}</em> : null}
        </button>
      ))}
    </nav>
  )
}
