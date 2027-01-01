import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, authHeader } from './api'

describe('REST 封装', () => {
  afterEach(() => {
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  it('沿用 float_token 作为 Bearer 头', () => {
    localStorage.setItem('float_token', 'abc')
    expect(authHeader()).toEqual({ authorization: 'Bearer abc' })
  })

  it('没有 body 时发 GET，有 body 时发 POST', async () => {
    const fetchMock = vi.fn(async (_path: string, init?: RequestInit) => {
      void init
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    })
    vi.stubGlobal('fetch', fetchMock)
    await api('/api/config')
    await api('/api/auth/login', { email: 'a@b.c', password: 'x' })
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: 'GET' })
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({ method: 'POST' })
  })

  it('把服务器中文错误转成 ApiError', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: '邮箱或密码不对' }), { status: 401 })))
    await expect(api('/api/auth/login', { email: 'a', password: 'b' })).rejects.toEqual(expect.any(ApiError))
    await expect(api('/api/auth/login', { email: 'a', password: 'b' })).rejects.toMatchObject({ message: '邮箱或密码不对', status: 401 })
  })
})
