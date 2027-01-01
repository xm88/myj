/** 面板分包的加载中、失败和手动重试。加载或失败时仍给出窗口和关闭按钮。 */

import {
  Component,
  createContext,
  lazy,
  Suspense,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ErrorInfo,
  type ReactNode,
} from 'react'
import { loadWithRetry, PANEL_LOAD_RETRIES, PANEL_LOAD_RETRY_MS } from './lazyPanel'
import { closePanel } from './panelApi'

const PanelRetryContext = createContext(0)
const PanelRetryOptionsContext = createContext({
  retries: PANEL_LOAD_RETRIES,
  delayMs: PANEL_LOAD_RETRY_MS,
})

type LazyCacheEntry = {
  generation: number
  retries: number
  delayMs: number
  Lazy: ReturnType<typeof lazy>
}

const lazyCache = new WeakMap<() => Promise<Record<string, unknown>>, Map<string, LazyCacheEntry>>()

function getRetryLazy(
  load: () => Promise<Record<string, unknown>>,
  name: string,
  generation: number,
  retries: number,
  delayMs: number,
) {
  let byName = lazyCache.get(load)
  if (!byName) {
    byName = new Map()
    lazyCache.set(load, byName)
  }
  const hit = byName.get(name)
  if (hit && hit.generation === generation && hit.retries === retries && hit.delayMs === delayMs) {
    return hit.Lazy
  }
  const Lazy = lazy(() =>
    loadWithRetry(
      () =>
        load().then((mod) => {
          const view = mod[name]
          if (typeof view !== 'function') throw new Error(`面板模块缺少 ${name}`)
          return { default: view as ComponentType<Record<string, unknown>> }
        }),
      retries,
      delayMs,
    ),
  )
  byName.set(name, { generation, retries, delayMs, Lazy })
  return Lazy
}

export function PanelLoadNotice() {
  return (
    <div className="panel-load" role="status" aria-live="polite">
      <i className="panel-load-spin" aria-hidden="true" />
      <p>窗口还在打开…</p>
    </div>
  )
}

export function PanelLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="panel-load-error" role="alert">
      <p>窗口内容没有加载成功。可以再试一次，或先关掉窗口继续走。</p>
      <button className="btn" type="button" onClick={onRetry}>重新打开</button>
    </div>
  )
}

function PanelStatusWindow({
  title,
  heading,
  children,
}: {
  title: string
  heading: string
  children: ReactNode
}) {
  return (
    <section className="panel panel-load-shell">
      <div className="panel-head">
        <div className="panel-title">
          <h2>{heading}</h2>
          <small>{title}</small>
        </div>
        <button className="btn light" type="button" onClick={() => closePanel()}>关闭</button>
      </div>
      <div className="panel-body">{children}</div>
    </section>
  )
}

class PanelChunkBoundary extends Component<
  { title: string; onRetry: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    /* 失败原因留在错误界面里，不把异常抛到游戏壳上。 */
  }

  render() {
    if (this.state.failed) {
      return (
        <PanelStatusWindow title={this.props.title} heading="这个窗口暂时没打开">
          <PanelLoadError onRetry={this.props.onRetry} />
        </PanelStatusWindow>
      )
    }
    return this.props.children
  }
}

export function PanelBodyShell({
  panel,
  title,
  retries = PANEL_LOAD_RETRIES,
  delayMs = PANEL_LOAD_RETRY_MS,
  children,
}: {
  panel: string
  title: string
  retries?: number
  delayMs?: number
  children: ReactNode
}) {
  const [generation, setGeneration] = useState(0)
  const options = useMemo(() => ({ retries, delayMs }), [retries, delayMs])

  useEffect(() => {
    setGeneration(0)
  }, [panel])

  return (
    <PanelRetryOptionsContext.Provider value={options}>
      <PanelChunkBoundary key={`${panel}:${generation}`} title={title} onRetry={() => setGeneration((n) => n + 1)}>
        <Suspense
          fallback={(
            <PanelStatusWindow title={title} heading="窗口还在打开">
              <PanelLoadNotice />
            </PanelStatusWindow>
          )}
        >
          <PanelRetryContext.Provider value={generation}>{children}</PanelRetryContext.Provider>
        </Suspense>
      </PanelChunkBoundary>
    </PanelRetryOptionsContext.Provider>
  )
}

export function LazyPanel({
  load,
  name,
  panelProps,
}: {
  load: () => Promise<Record<string, unknown>>
  name: string
  panelProps?: Record<string, unknown>
}) {
  const generation = useContext(PanelRetryContext)
  const { retries, delayMs } = useContext(PanelRetryOptionsContext)
  const Lazy = getRetryLazy(load, name, generation, retries, delayMs)
  return <Lazy {...panelProps} />
}
