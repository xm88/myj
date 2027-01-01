/** Vue 回滚副本：不占用默认 5180。静态资源继续用 web/public。 */

import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  publicDir: fileURLToPath(new URL('../web/public', import.meta.url)),
  build: {
    outDir: 'dist',
  },
  server: {
    host: '0.0.0.0',
    port: 5182,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:8787',
      '/ws': { target: 'ws://127.0.0.1:8787', ws: true },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 5182,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:8787',
      '/ws': { target: 'ws://127.0.0.1:8787', ws: true },
    },
  },
})
