/** 地图动作标记的浏览器回归：DOM 边界断言，不只靠截图。 */
import { join } from 'node:path'
import {
  clickIn,
  clickIncludes,
  clickLantern,
  closePanel,
  enterGuest,
  isDirectRun,
  startHarness,
  wait,
  walkNear,
} from './browser-harness.mjs'

function assertInside(box, scene, label) {
  if (box.left < scene.left - 1.5 || box.top < scene.top - 1.5 || box.right > scene.right + 1.5 || box.bottom > scene.bottom + 1.5) {
    throw new Error(`${label} 超出场景 ${JSON.stringify({ box, scene })}`)
  }
}

async function markBoxes(page, actor = 'self') {
  return page.evaluate((who) => {
    const scene = document.querySelector('.scene')
    const plate = who === 'self'
      ? document.querySelector('.pin.you .plate-line')
      : document.querySelector('.tag.figure.mate .plate-line')
    const marks = document.querySelector(`[data-action-marks][data-actor="${who}"]`)
      || (who === 'self' ? document.querySelector('[data-action-marks][data-actor="self"]') : document.querySelector('[data-action-marks]:not([data-actor="self"])'))
    if (!scene || !marks) return null
    const sceneBox = scene.getBoundingClientRect()
    const plateBox = plate ? plate.getBoundingClientRect() : null
    const markBox = marks.getBoundingClientRect()
    const style = getComputedStyle(marks)
    return {
      scene: { left: sceneBox.left, top: sceneBox.top, right: sceneBox.right, bottom: sceneBox.bottom, width: sceneBox.width, height: sceneBox.height },
      plate: plateBox ? { left: plateBox.left, top: plateBox.top, right: plateBox.right, bottom: plateBox.bottom } : null,
      marks: { left: markBox.left, top: markBox.top, right: markBox.right, bottom: markBox.bottom, width: markBox.width, height: markBox.height },
      placement: marks.getAttribute('data-placement'),
      pointerEvents: style.pointerEvents,
      animation: style.animationName,
      texts: [...marks.querySelectorAll('[data-mark-id]')].map((node) => ({ id: node.getAttribute('data-mark-id'), text: node.textContent })),
    }
  }, actor)
}

async function assertMarks(page, expectPlacement) {
  const box = await markBoxes(page)
  if (!box) throw new Error('动作标记没有出现')
  if (box.pointerEvents !== 'none') throw new Error('动作标记拦住了点击')
  assertInside(box.marks, box.scene, '动作标记')
  if (box.placement === 'above' && box.plate && box.marks.bottom > box.plate.top - 1) {
    throw new Error(`动作标记压到了名牌 ${JSON.stringify(box)}`)
  }
  if (expectPlacement && box.placement !== expectPlacement) {
    throw new Error(`落点是 ${box.placement}，期望 ${expectPlacement}`)
  }
  return box
}

async function setSceneHeight(page, height) {
  await page.evaluate((h) => {
    const scene = document.querySelector('.scene')
    if (scene) scene.style.minHeight = h + 'px'
    if (scene) scene.style.height = h + 'px'
  }, height)
  await wait(300)
}

async function openParasol(page) {
  const opened = await page.$('.panel.win-parasol')
  if (!opened) await clickIncludes(page, '.day-strip', '伞')
  await page.waitForSelector('.panel.win-parasol', { timeout: 5000 })
}

export async function runActionMarks(session) {
  const artifacts = session.artifacts
  const browser = await session.launch()
  const page = await browser.newPage()
  try {
    await enterGuest(page, session.webUrl)
    await openParasol(page)
    await clickIn(page, '.panel', '走到伞架')
    await walkNear(page, 128, 24)
    const hoistDisabled = await page.$eval('.panel.win-parasol button.btn.lantern', (el) => el.disabled)
    if (hoistDisabled) throw new Error('撑伞按钮不可用，伞架可能已满或今天已经撑过')
    await clickLantern(page, '.panel.win-parasol', '撑伞')
    await page.waitForSelector('[data-action-marks][data-actor="self"]', { timeout: 8000 })
    await closePanel(page)
    let box = await assertMarks(page, 'above')
    if (!box.texts.some((row) => row.id === 'hoist' && row.text === '撑')) throw new Error('撑伞标记没有出现')
    await page.screenshot({ path: join(artifacts, 'action-marks-above-nameplate.png') })
    await openParasol(page)

    await clickIn(page, '.panel', '换伞')
    await clickIn(page, '.panel', '走到伞案')
    await walkNear(page, 164, 24)
    await clickIn(page, '.panel', '换上')
    await wait(350)
    await clickIn(page, '.panel', '拂伞')
    await clickIn(page, '.panel', '走到伞台')
    await walkNear(page, 200, 24)
    await clickLantern(page, '.panel.win-parasol', '拂伞')
    await wait(350)
    await clickIn(page, '.panel', '问伞')
    await clickIn(page, '.panel', '走到问位')
    await walkNear(page, 236, 24)
    await clickLantern(page, '.panel.win-parasol', '问伞')
    await wait(500)
    await closePanel(page)
    box = await markBoxes(page)
    if (!box) throw new Error('伞铺动作做完后标记不见了')
    await assertMarks(page)
    if (box.texts.length < 2) throw new Error('多个动作没有排进同一层标记')
    await page.screenshot({ path: join(artifacts, 'action-marks-grid.png') })

    for (const height of [360, 560, 768, 1080]) {
      await page.setViewport({ width: height === 360 ? 760 : 1280, height: Math.max(640, height + 180) })
      await setSceneHeight(page, height)
      if (await markBoxes(page)) await assertMarks(page)
    }

    await page.setViewport({ width: 420, height: 780 })
    await wait(300)
    if (await markBoxes(page)) await assertMarks(page)

    await page.setViewport({ width: 960, height: 420 })
    await wait(300)
    if (await markBoxes(page)) await assertMarks(page)

    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await wait(200)
    const reduced = await markBoxes(page)
    if (reduced) {
      if (!reduced.texts.length) throw new Error('减少动态效果后动作字消失了')
      if (reduced.animation && reduced.animation !== 'none') throw new Error('减少动态效果后仍有位移动画')
    }

    await page.setViewport({ width: 1280, height: 900 })
    await clickIncludes(page, '.menu', '功能')
    await clickIn(page, '.menu-pop', '功绩')
    await page.waitForSelector('.panel.win-merit', { timeout: 5000 })
    const merit = await page.$eval('.panel.win-merit', (el) => el.innerText)
    if (!merit.includes('伞印')) throw new Error('功绩板上没有伞印')
    await clickIn(page, '.panel.win-merit', '关闭')

    await clickIn(page, '.mast-user', '助手')
    await page.waitForSelector('.assistant', { timeout: 8000 })
    const assistantHasMap = await page.$('.assistant .scene')
    if (assistantHasMap) throw new Error('助手页被强行加入了地图')
    const assistantText = await page.$eval('.assistant', (el) => el.innerText)
    if (!assistantText.includes('旅团助手')) throw new Error('助手页功能不见了')
    await clickIn(page, '.assistant', '回到冒险')
    await page.waitForSelector('.scene', { timeout: 8000 })

    const otherContext = await browser.createBrowserContext()
    const other = await otherContext.newPage()
    await other.setViewport({ width: 1280, height: 900 })
    await enterGuest(other, session.webUrl)
    await openParasol(other)
    await clickIn(other, '.panel', '拂伞')
    await clickIn(other, '.panel', '走到伞台')
    await walkNear(other, 200, 24)
    await clickLantern(other, '.panel.win-parasol', '拂伞')
    await closePanel(other)
    await wait(700)
    const peer = await markBoxes(page, 'peer')
    if (!peer) throw new Error('没有看见其他玩家的动作标记')
    if (peer.pointerEvents !== 'none') throw new Error('其他玩家的动作标记拦住了点击')
    assertInside(peer.marks, peer.scene, '其他玩家动作标记')
    if (peer.placement !== 'above' && peer.placement !== 'below' && peer.placement !== 'side') {
      throw new Error('其他玩家标记没有落点')
    }
    await page.screenshot({ path: join(artifacts, 'action-marks-edge.png') })
  } finally {
    await browser.close()
  }
}

if (isDirectRun(import.meta.url)) {
  const session = await startHarness()
  try {
    await runActionMarks(session)
    console.log('action mark browser regression passed')
  } catch (err) {
    console.error(err)
    process.exitCode = 1
  } finally {
    await session.close()
  }
}
