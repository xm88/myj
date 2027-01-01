/** React 客户端入口。状态在组件外的 Zustand vanilla store 里。 */

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('找不到 #root')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
