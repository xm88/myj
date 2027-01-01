/** 当面交易的真实浏览器回归：两个游客靠近后放入金币和干粮，锁定确认后核对背包与金币。 */
import { join } from 'node:path'
import {
  bagCount,
  clickIn,
  enterGuest,
  fillReactInput,
  isDirectRun,
  openFunc,
  playerGold,
  playerName,
  startHarness,
  wait,
} from './browser-harness.mjs'

async function offerGold(page, gold) {
  const inputs = await page.$$('.panel.win-trade input[type="number"]')
  const input = inputs[inputs.length - 1]
  if (!input) throw new Error('交易栏里没有金币输入框')
  await input.click({ clickCount: 3 })
  await input.type(String(gold))
  await clickIn(page, '.panel.win-trade', '放入金币')
  await page.waitForFunction((want) => {
    const pane = document.querySelector('.panel.win-trade .trade-panes section')
    return (pane?.innerText || '').includes('金币 ' + want)
  }, { timeout: 5000 }, gold)
}

async function offerBread(page) {
  const value = await page.evaluate(() => {
    const select = document.querySelector('.panel.win-trade select')
    const option = select && [...select.options].find((item) => (item.textContent || '').includes('干粮'))
    return option ? option.value : ''
  })
  if (!value) throw new Error('交易栏里没有干粮')
  await page.select('.panel.win-trade select', value)
  await clickIn(page, '.panel.win-trade', '放入')
  await page.waitForFunction(() => {
    const panes = [...document.querySelectorAll('.panel.win-trade .trade-panes section')]
    return panes.some((pane) => (pane.innerText || '').includes('干粮') && (pane.innerText || '').includes('拿回'))
  }, { timeout: 5000 })
}

async function inviteTrade(page, otherName) {
  const mate = await page.$('.tag.mate')
  if (mate) {
    await mate.click()
  } else {
    await openFunc(page, '交易')
    await page.waitForSelector('.panel.win-trade', { timeout: 5000 })
    await fillReactInput(page, '.panel.win-trade input:not([type="number"])', otherName)
    await clickIn(page, '.panel.win-trade', '发起交易')
  }
  await page.waitForSelector('.panel.win-trade .trade-panes', { timeout: 8000 })
}

export async function runTrade(session) {
  const browser = await session.launch()
  try {
    const leftCtx = await browser.createBrowserContext()
    const rightCtx = await browser.createBrowserContext()
    const left = await leftCtx.newPage()
    const right = await rightCtx.newPage()
    await left.setViewport({ width: 1280, height: 900 })
    await right.setViewport({ width: 1280, height: 900 })
    await enterGuest(left, session.webUrl)
    await enterGuest(right, session.webUrl)
    const leftName = await playerName(left)
    const rightName = await playerName(right)
    if (!leftName || !rightName || leftName === rightName) throw new Error('两个游客名字没有分开')
    const leftGold = await playerGold(left)
    const rightGold = await playerGold(right)
    const leftBread = await bagCount(left, '干粮')
    const rightBread = await bagCount(right, '干粮')
    if (leftBread < 1 || rightBread < 1) throw new Error('新角色背包里没有干粮')

    await left.waitForFunction(() => document.querySelector('.tag.mate') || [...document.querySelectorAll('.roster-tabs button')].some((node) => (node.textContent || '').includes('旅人')), { timeout: 10000 })
    await inviteTrade(left, rightName)
    await right.waitForSelector('.panel.win-trade .trade-panes', { timeout: 8000 })

    await offerGold(left, 5)
    await offerBread(right)
    await clickIn(left, '.panel.win-trade', '锁定')
    await left.waitForFunction(() => (document.querySelector('.panel.win-trade')?.innerText || '').includes('已锁定'), { timeout: 8000 })
    await clickIn(right, '.panel.win-trade', '锁定')
    await right.waitForFunction(() => (document.querySelector('.panel.win-trade')?.innerText || '').includes('双方已锁定'), { timeout: 8000 })
    try {
      await left.waitForFunction(() => {
        const text = document.querySelector('.panel.win-trade')?.innerText || ''
        const btn = [...document.querySelectorAll('.panel.win-trade button')].find((item) => (item.textContent || '').trim() === '确认')
        return text.includes('双方已锁定') && btn && !btn.disabled
      }, { timeout: 10000 })
    } catch (err) {
      const leftText = await left.$eval('.panel.win-trade', (el) => el.innerText).catch(() => '')
      const rightText = await right.$eval('.panel.win-trade', (el) => el.innerText).catch(() => '')
      throw new Error('双方锁定后确认仍不可用\n左边：' + leftText + '\n右边：' + rightText)
    }
    await clickIn(left, '.panel.win-trade', '确认')
    await left.waitForFunction(() => (document.querySelector('.panel.win-trade')?.innerText || '').includes('已确认'), { timeout: 8000 })
    await right.waitForFunction(() => {
      const btn = [...document.querySelectorAll('.panel.win-trade button')].find((item) => (item.textContent || '').trim() === '确认')
      return btn && !btn.disabled
    }, { timeout: 8000 })
    await clickIn(right, '.panel.win-trade', '确认')
    try {
      await left.waitForFunction(() => !document.querySelector('.panel.win-trade .trade-panes'), { timeout: 8000 })
    } catch (err) {
      const leftText = await left.$eval('.panel.win-trade', (el) => el.innerText).catch(() => document.body.innerText)
      const rightText = await right.$eval('.panel.win-trade', (el) => el.innerText).catch(() => document.body.innerText)
      throw new Error('确认后交易窗没有关上\n左边：' + leftText + '\n右边：' + rightText)
    }
    await wait(400)

    const leftGoldAfter = await playerGold(left)
    const rightGoldAfter = await playerGold(right)
    const leftBreadAfter = await bagCount(left, '干粮')
    const rightBreadAfter = await bagCount(right, '干粮')
    if (leftGoldAfter !== leftGold - 5) throw new Error(`左边金币是 ${leftGoldAfter}，期望 ${leftGold - 5}`)
    if (rightGoldAfter !== rightGold + 5) throw new Error(`右边金币是 ${rightGoldAfter}，期望 ${rightGold + 5}`)
    if (leftBreadAfter !== leftBread + 1) throw new Error(`左边干粮是 ${leftBreadAfter}，期望 ${leftBread + 1}`)
    if (rightBreadAfter !== rightBread - 1) throw new Error(`右边干粮是 ${rightBreadAfter}，期望 ${rightBread - 1}`)
    await left.screenshot({ path: join(session.artifacts, 'trade-complete.png') })
  } finally {
    await browser.close()
  }
}

if (isDirectRun(import.meta.url)) {
  const session = await startHarness()
  try {
    await runTrade(session)
    console.log('trade browser regression passed')
  } catch (err) {
    console.error(err)
    process.exitCode = 1
  } finally {
    await session.close()
  }
}
