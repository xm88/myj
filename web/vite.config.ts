/** React 客户端：默认仍是 5180，并把 /api 与 /ws 转到同一 Go 服务。测试可通过环境变量改端口和代理目标。 */

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const webPort = Number(process.env.FLOAT_WEB_PORT || 5180)
const apiOrigin = process.env.FLOAT_API_ORIGIN || 'http://127.0.0.1:8787'
const wsOrigin = apiOrigin.replace(/^http/, 'ws')

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: webPort,
    strictPort: true,
    proxy: {
      '/api': apiOrigin,
      '/ws': { target: wsOrigin, ws: true },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: webPort,
    strictPort: true,
    proxy: {
      '/api': apiOrigin,
      '/ws': { target: wsOrigin, ws: true },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
