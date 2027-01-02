/** 跨端接续的真实浏览器回归：冒险与助手来回切换，再用同一令牌在另一个窗口接上同一角色。 */
import { join } from 'node:path'
import {
  clickIn,
  coords,
  enterGuest,
  isDirectRun,
  playerGold,
  playerName,
  resumeWithToken,
  startHarness,
  tokenOf,
  wait,
} from './browser-harness.mjs'

export async function runCrossEnd(session) {
  const browser = await session.launch()
  try {
    const firstCtx = await browser.createBrowserContext()
    const page = await firstCtx.newPage()
    await page.setViewport({ width: 1280, height: 900 })
    await enterGuest(page, session.webUrl)
    const name = await playerName(page)
    const gold = await playerGold(page)
    const here = await coords(page)
    const token = await tokenOf(page)
    if (!name || !token) throw new Error('游客进入后没有角色名或令牌')

    await clickIn(page, '.mast-user', '助手')
    await page.waitForSelector('.assistant .hero', { timeout: 8000 })
    const assistantText = await page.$eval('.assistant', (el) => el.innerText)
    if (!assistantText.includes('旅团助手')) throw new Error('没有进入助手页')
    if (!assistantText.includes(name)) throw new Error('助手页角色名对不上')
    const assistantGold = await page.$eval('.assistant .hero', (el) => {
      const match = (el.textContent || '').replace(/,/g, '').match(/金币\s*(\d+)/)
      return match ? Number(match[1]) : NaN
    })
    if (assistantGold !== gold) throw new Error(`助手页金币是 ${assistantGold}，冒险里是 ${gold}；页面：${assistantText}`)
    if (await page.$('.assistant .scene')) throw new Error('助手页被强行加入了地图')

    await clickIn(page, '.assistant', '回到冒险')
    await page.waitForSelector('.scene', { timeout: 8000 })
    if ((await playerName(page)) !== name) throw new Error('回到冒险后角色变了')
    if ((await playerGold(page)) !== gold) throw new Error('回到冒险后金币变了')

    const secondCtx = await browser.createBrowserContext()
    const other = await secondCtx.newPage()
    await other.setViewport({ width: 420, height: 780 })
    await resumeWithToken(other, session.webUrl, token)
    await other.waitForSelector('.scene', { timeout: 15000 })
    if ((await playerName(other)) !== name) throw new Error('另一端接上的不是同一个角色')
    if ((await playerGold(other)) !== gold) throw new Error('另一端金币没有接上')
    const there = await coords(other)
    if (Math.hypot(there.x - here.x, there.y - here.y) > 8) {
      throw new Error(`另一端坐标是 ${JSON.stringify(there)}，原来是 ${JSON.stringify(here)}`)
    }

    await page.waitForFunction(() => (document.body.innerText || '').includes('已在其他窗口打开') || (document.body.innerText || '').includes('另一个窗口'), { timeout: 8000 })

    await clickIn(other, '.mast-user', '助手')
    await other.waitForSelector('.assistant', { timeout: 8000 })
    const resumed = await other.$eval('.assistant', (el) => el.innerText)
    if (!resumed.includes(name)) throw new Error('窄屏助手没有接上同一角色')
    await other.screenshot({ path: join(session.artifacts, 'cross-end-assistant.png') })
    await clickIn(other, '.assistant', '回到冒险')
    await other.waitForSelector('.scene', { timeout: 8000 })
    await wait(300)
    if ((await playerName(other)) !== name) throw new Error('窄屏回到冒险后角色变了')
  } finally {
    await browser.close()
  }
}

if (isDirectRun(import.meta.url)) {
  const session = await startHarness()
  try {
    await runCrossEnd(session)
    console.log('cross-end browser regression passed')
  } catch (err) {
    console.error(err)
    process.exitCode = 1
  } finally {
    await session.close()
  }
}
