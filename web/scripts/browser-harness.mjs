/** 浏览器回归共用骨架：可配置产物目录、Chrome、隔离数据库，并回收测试拉起的服务进程。 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import puppeteer from 'puppeteer-core'

export const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

const children = []
let dbDir = ''
let closing = false

export function wait(ms) {
  return new Promise((resolveWait) => setTimeout(resolveWait, ms))
}

export function isDirectRun(metaUrl) {
  const entry = process.argv[1]
  if (!entry) return false
  return pathToFileURL(resolve(entry)).href === metaUrl
}

function envText(name) {
  const value = process.env[name]
  return value && String(value).trim() ? String(value).trim() : ''
}

function which(bin) {
  const paths = (process.env.PATH || '').split(delimiter)
  const exts = process.platform === 'win32'
    ? (process.env.PATHEXT || '.EXE;.CMD;.BAT').split(';').filter(Boolean)
    : ['']
  for (const dir of paths) {
    for (const ext of exts) {
      const full = join(dir, process.platform === 'win32' && !bin.toLowerCase().endsWith(ext.toLowerCase()) ? bin + ext : bin)
      if (existsSync(full)) return full
    }
  }
  return ''
}

/** 产物目录：环境变量优先；本机若已有 /opt/cursor/artifacts 就沿用；否则落到系统临时目录。 */
export function resolveArtifactDir() {
  const configured = envText('FLOAT_TEST_ARTIFACTS') || envText('BROWSER_ARTIFACTS')
  const dir = configured
    || (existsSync('/opt/cursor/artifacts') ? '/opt/cursor/artifacts' : join(tmpdir(), 'float-island-browser-artifacts'))
  mkdirSync(dir, { recursive: true })
  return dir
}

/** Chrome / Chromium / Edge：先读配置，再按 PATH 和各系统常见安装位置查找。 */
export function resolveChromePath() {
  const configured = envText('CHROME_PATH') || envText('PUPPETEER_EXECUTABLE_PATH') || envText('GOOGLE_CHROME_BIN')
  if (configured) {
    if (!existsSync(configured)) throw new Error('找不到配置的浏览器：' + configured)
    return configured
  }
  const names = process.platform === 'win32'
    ? ['chrome', 'msedge', 'chromium']
    : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'chrome']
  for (const name of names) {
    const found = which(name)
    if (found) return found
  }
  const candidates = []
  if (process.platform === 'win32') {
    const local = process.env.LOCALAPPDATA || ''
    const pf = process.env.PROGRAMFILES || 'C:\\Program Files'
    const pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)'
    candidates.push(
      join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      join(local, 'Chromium', 'Application', 'chrome.exe'),
    )
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    )
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/local/bin/google-chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/snap/bin/chromium',
      '/usr/bin/microsoft-edge',
    )
  }
  const hit = candidates.find((item) => item && existsSync(item))
  if (!hit) throw new Error('找不到 Chrome / Chromium。请设置 CHROME_PATH 或 PUPPETEER_EXECUTABLE_PATH。')
  return hit
}

export function testPorts() {
  return {
    web: Number(envText('FLOAT_TEST_WEB_PORT') || 15180),
    api: Number(envText('FLOAT_TEST_API_PORT') || 18787),
  }
}

async function portBusy(port) {
  try {
    await fetch('http://127.0.0.1:' + port, { signal: AbortSignal.timeout(800) })
    return true
  } catch {
    try {
      await fetch('http://127.0.0.1:' + port + '/api/health', { signal: AbortSignal.timeout(800) })
      return true
    } catch {
      return false
    }
  }
}

async function waitFor(url, timeout = 60000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    try {
      const res = await fetch(url)
      if (res.ok || res.status === 404) return
    } catch {}
    await wait(250)
  }
  throw new Error('timeout waiting for ' + url)
}

function npmBin() {
  return process.platform === 'win32' ? 'npm.cmd' : 'npm'
}

function start(args, cwd, env, logFile) {
  const child = spawn(npmBin(), args, {
    cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    env,
    shell: process.platform === 'win32',
    detached: process.platform !== 'win32',
    windowsHide: true,
  })
  const chunks = []
  const take = (buf) => {
    chunks.push(String(buf))
    if (chunks.join('').length > 200000) chunks.splice(0, chunks.length - 20)
  }
  child.stdout?.on('data', take)
  child.stderr?.on('data', take)
  child.logFile = logFile
  child.dump = () => chunks.join('')
  children.push(child)
  return child
}

function killTree(child) {
  if (!child?.pid) return
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
    return
  }
  try { process.kill(-child.pid, 'SIGTERM') } catch {
    try { child.kill('SIGTERM') } catch {}
  }
}

function forceKillTree(child) {
  if (!child?.pid) return
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
    return
  }
  try { process.kill(-child.pid, 'SIGKILL') } catch {
    try { child.kill('SIGKILL') } catch {}
  }
}

async function waitExit(child, ms) {
  if (child.exitCode != null || child.signalCode) return
  await Promise.race([
    new Promise((resolveExit) => child.once('exit', resolveExit)),
    wait(ms),
  ])
}

export async function stopServers() {
  if (closing) return
  closing = true
  for (const child of children) killTree(child)
  await Promise.all(children.map((child) => waitExit(child, 4000)))
  for (const child of children) {
    if (child.exitCode == null && !child.signalCode) forceKillTree(child)
  }
  await Promise.all(children.map((child) => waitExit(child, 2000)))
  children.length = 0
  if (dbDir) {
    try { rmSync(dbDir, { recursive: true, force: true }) } catch {}
    dbDir = ''
  }
  closing = false
}

function bindStopHooks() {
  const halt = () => { void stopServers() }
  process.on('exit', halt)
  process.on('SIGINT', () => { halt(); process.exit(130) })
  process.on('SIGTERM', () => { halt(); process.exit(143) })
}

let hooksBound = false

/** 拉起隔离库上的游戏服和网页。不复用已经在跑的开发进程，避免写进日常存档。 */
export async function startHarness() {
  if (!hooksBound) {
    bindStopHooks()
    hooksBound = true
  }
  const artifacts = resolveArtifactDir()
  const chrome = resolveChromePath()
  const ports = testPorts()
  if (await portBusy(ports.api) || await portBusy(ports.web)) {
    throw new Error(`测试端口 ${ports.api} 或 ${ports.web} 已被占用。请关掉占用进程，或设置 FLOAT_TEST_API_PORT / FLOAT_TEST_WEB_PORT。`)
  }
  dbDir = mkdtempSync(join(tmpdir(), 'float-island-browser-db-'))
  const dbFile = join(dbDir, 'float-island.sqlite')
  const apiOrigin = 'http://127.0.0.1:' + ports.api
  const webUrl = 'http://127.0.0.1:' + ports.web
  const shared = {
    ...process.env,
    NODE_ENV: process.env.NODE_ENV === 'production' ? 'development' : (process.env.NODE_ENV || 'development'),
    PORT: String(ports.api),
    FLOAT_DB: dbFile,
    FLOAT_ROOT: root,
    FLOAT_WEB_PORT: String(ports.web),
    FLOAT_API_ORIGIN: apiOrigin,
  }
  let server = start(['run', 'dev', '-w', 'server'], root, shared, join(artifacts, 'browser-server.log'))
  const web = start(['run', 'dev', '-w', 'web'], root, shared, join(artifacts, 'browser-web.log'))
  try {
    await waitFor(apiOrigin + '/api/health')
    await waitFor(webUrl)
  } catch (err) {
    writeFileSync(server.logFile, server.dump())
    writeFileSync(web.logFile, web.dump())
    await stopServers()
    throw err
  }
  writeFileSync(server.logFile, server.dump())
  writeFileSync(web.logFile, web.dump())

  async function haltChild(child) {
    killTree(child)
    await waitExit(child, 4000)
    if (child.exitCode == null && !child.signalCode) forceKillTree(child)
    await waitExit(child, 2000)
    const idx = children.indexOf(child)
    if (idx >= 0) children.splice(idx, 1)
  }

  return {
    artifacts,
    chrome,
    webUrl,
    apiOrigin,
    dbFile,
    ports,
    async launch() {
      return puppeteer.launch({
        executablePath: chrome,
        headless: true,
        args: ['--no-sandbox', '--disable-gpu', '--window-size=1280,900'],
        defaultViewport: { width: 1280, height: 900 },
      })
    },
    /** 停掉游戏服，保留隔离库。关服时会把在线角色写回存档。 */
    async pauseApi() {
      writeFileSync(server.logFile, server.dump())
      await haltChild(server)
      const startWait = Date.now()
      while (Date.now() - startWait < 15000) {
        if (!(await portBusy(ports.api))) break
        await wait(200)
      }
      if (await portBusy(ports.api)) throw new Error('游戏服端口仍被占用')
    },
    async resumeApi() {
      server = start(['run', 'dev', '-w', 'server'], root, shared, join(artifacts, 'browser-server.log'))
      try {
        await waitFor(apiOrigin + '/api/health')
      } catch (err) {
        writeFileSync(server.logFile, server.dump())
        throw err
      }
      writeFileSync(server.logFile, server.dump())
    },
    /** 只重启游戏服，沿用同一份隔离库，用来核对远征进度是否落盘。 */
    async restartApi() {
      await this.pauseApi()
      await this.resumeApi()
    },
    async close() {
      writeFileSync(server.logFile, server.dump())
      writeFileSync(web.logFile, web.dump())
      await stopServers()
    },
  }
}

export async function clickIn(page, selector, text) {
  const clicked = await page.evaluate((sel, want) => {
    const rootNode = document.querySelector(sel) || document
    const node = [...rootNode.querySelectorAll('button')].find((item) => (item.textContent || '').trim() === want)
    if (!node) return false
    node.click()
    return true
  }, selector, text)
  if (!clicked) throw new Error(`在 ${selector} 里找不到按钮 ${text}`)
}

export async function clickIncludes(page, selector, text) {
  const clicked = await page.evaluate((sel, want) => {
    const rootNode = document.querySelector(sel) || document
    const node = [...rootNode.querySelectorAll('button')].find((item) => (item.textContent || '').includes(want))
    if (!node) return false
    node.click()
    return true
  }, selector, text)
  if (!clicked) throw new Error(`在 ${selector} 里找不到含 ${text} 的按钮`)
}

export async function clickLantern(page, panelSel, text) {
  const clicked = await page.evaluate((sel, want) => {
    const rootNode = document.querySelector(sel)
    if (!rootNode) return false
    const node = [...rootNode.querySelectorAll('button.btn.lantern')].find((item) => (item.textContent || '').trim() === want)
    if (!node) return false
    node.click()
    return true
  }, panelSel, text)
  if (!clicked) throw new Error(`在 ${panelSel} 里找不到确认按钮 ${text}`)
}

export async function enterGuest(page, webUrl) {
  await page.goto(webUrl, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some((node) => (node.textContent || '').includes('游客进入') || document.querySelector('.scene')), { timeout: 20000 })
  if (!(await page.$('.scene'))) {
    await clickIn(page, 'body', '游客进入')
  }
  await page.waitForSelector('.scene', { timeout: 20000 })
  const skip = await page.$('.primer button')
  if (skip) await skip.click()
  await wait(400)
}

export async function coords(page) {
  return page.$eval('.coords', (el) => {
    const text = el.childNodes[0]?.textContent || el.textContent || ''
    const match = text.match(/(-?\d+)\s*,\s*(-?\d+)/)
    return match ? { x: Number(match[1]), y: Number(match[2]) } : { x: 0, y: 0 }
  })
}

export async function walkNear(page, x, y, near = 10, timeout = 45000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    const now = await coords(page)
    if (Math.hypot(now.x - x, now.y - y) <= near) return
    await wait(200)
  }
  throw new Error(`没有走到 ${x},${y}，现在 ${JSON.stringify(await coords(page))}`)
}

export async function openFunc(page, label) {
  await clickIncludes(page, '.menu', '功能')
  await page.waitForSelector('.menu-pop', { timeout: 5000 })
  await clickIn(page, '.menu-pop', label)
}

export async function closePanel(page) {
  if (await page.$('.panel')) await clickIn(page, '.panel', '关闭')
  await wait(200)
}

export async function playerName(page) {
  return page.$eval('.name-link', (el) => (el.textContent || '').trim())
}

export async function playerGold(page) {
  return page.$eval('.mast-user', (el) => {
    const span = [...el.querySelectorAll('span')].find((node) => (node.textContent || '').includes('金币'))
    const match = ((span?.textContent || el.textContent || '').replace(/,/g, '')).match(/(\d+)\s*金币/)
    return match ? Number(match[1]) : NaN
  })
}

export async function mapName(page) {
  return page.$eval('.map-name', (el) => (el.textContent || '').trim())
}

export async function fillReactInput(page, selector, value) {
  await page.$eval(selector, (el, next) => {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
    setter?.call(el, String(next))
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }, value)
}

export async function bagCount(page, itemName) {
  await openFunc(page, '道具')
  await page.waitForSelector('.panel.win-bag', { timeout: 5000 })
  const bagTab = await page.$('.panel.win-bag .seg button')
  if (bagTab) {
    await page.evaluate(() => {
      const node = [...document.querySelectorAll('.panel.win-bag .seg button')].find((item) => (item.textContent || '').includes('背包'))
      node?.click()
    })
    await wait(200)
  }
  const count = await page.evaluate((want) => {
    const rows = [...document.querySelectorAll('.panel.win-bag .bag-grid .slot')]
    let total = 0
    for (const row of rows) {
      const name = (row.querySelector('.slot-name')?.textContent || '').trim()
      if (name !== want) continue
      const qty = row.querySelector('.qty')
      total += qty ? Number(qty.textContent || 1) : 1
    }
    return total
  }, itemName)
  await closePanel(page)
  return count
}

export async function tokenOf(page) {
  return page.evaluate(() => localStorage.getItem('float_token') || '')
}

export async function resumeWithToken(page, webUrl, token) {
  await page.goto(webUrl, { waitUntil: 'domcontentloaded' })
  await page.evaluate((saved) => localStorage.setItem('float_token', saved), token)
  await page.goto(webUrl, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.scene, .assistant', { timeout: 20000 })
  const skip = await page.$('.primer button')
  if (skip) await skip.click()
  await wait(400)
}
