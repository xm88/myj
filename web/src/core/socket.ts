/** 原生 WebSocket 地址。开发时走与 Vue 相同的 /ws 代理。 */

export function worldSocketUrl(token: string, loc: { protocol: string; host: string } = location): string {
  const proto = loc.protocol === 'https:' ? 'wss' : 'ws'
  return `${proto}://${loc.host}/ws?token=${encodeURIComponent(token)}`
}

export type SocketFactory = (url: string) => WebSocket

export function createWorldSocket(url: string): WebSocket {
  return new WebSocket(url)
}
