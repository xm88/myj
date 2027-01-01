/** 业务面板分包加载：失败先自动重试，仍失败再交给窗口里的错误界面。 */

export const PANEL_LOAD_RETRIES = 2
export const PANEL_LOAD_RETRY_MS = 160

export function wait(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })
}

export async function loadWithRetry<T>(
  loader: () => Promise<T>,
  retries = PANEL_LOAD_RETRIES,
  delayMs = PANEL_LOAD_RETRY_MS,
): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await loader()
    } catch (error) {
      lastError = error
      if (attempt < retries) await wait(delayMs * (attempt + 1))
    }
  }
  throw lastError instanceof Error ? lastError : new Error('面板加载失败')
}
