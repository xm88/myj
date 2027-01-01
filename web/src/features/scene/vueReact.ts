/** 把 Vue 的 ref / computed / watch 语义接到 React 函数组件里，方便按原 SceneBoard 脚本迁移。 */

import { useEffect, useRef, useState } from 'react'

export interface VueRef<T> {
  value: T
}

export function useVueRef<T>(initial: T): VueRef<T> {
  const [, bump] = useState(0)
  const inner = useRef(initial)
  const box = useRef<VueRef<T> | null>(null)
  if (!box.current) {
    box.current = {
      get value() {
        return inner.current
      },
      set value(next: T) {
        if (Object.is(inner.current, next)) return
        inner.current = next
        bump((n) => n + 1)
      },
    }
  }
  return box.current
}

export function computed<T>(getter: () => T): VueRef<T> {
  return {
    get value() {
      return getter()
    },
    set value(_next: T) {
      /* 只读派生值 */
    },
  }
}

function readSource<T>(source: (() => T) | VueRef<T>): T {
  return typeof source === 'function' ? (source as () => T)() : source.value
}

export function watch<T>(
  source: (() => T) | VueRef<T>,
  cb: (next: T, prev: T | undefined) => void,
  options?: { immediate?: boolean },
) {
  const prev = useRef<T | undefined>(undefined)
  const primed = useRef(false)
  const value = readSource(source)
  const stamp = serialize(value)
  useEffect(() => {
    if (!primed.current) {
      primed.current = true
      if (options?.immediate) cb(value, undefined)
      prev.current = value
      return
    }
    const before = prev.current
    prev.current = value
    cb(value, before)
    // stamp 代表 source 的当前值。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp])
}

function serialize(value: unknown) {
  if (value == null) return String(value)
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value)
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

export function useMount(setup: () => void | (() => void)) {
  useEffect(() => setup(), [])
}
