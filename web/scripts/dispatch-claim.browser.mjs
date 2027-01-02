/** 派遣领取的真实浏览器回归：尽量在界面里契约森林猫，派出短途后在助手页领取。 */
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import {
  bagCount,
  clickIn,
  clickIncludes,
  enterGuest,
  isDirectRun,
  mapName,
  openFunc,
  resumeWithToken,
  startHarness,
  tokenOf,
  wait,
} from './browser-harness.mjs'

async function waitMap(page, name, timeout = 45000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if ((await mapName(page)).includes(name)) return
    await wait(250)
  }
  throw new Error('没有进入' + name + '，现在是 ' + await mapName(page))
}

async function clickWhoButton(page, name, action) {
  return page.evaluate((who, act) => {
    const row = [...document.querySelectorAll('.roster .who')].find((item) => (item.textContent || '').includes(who))
    const btn = row && [...row.querySelectorAll('button')].find((item) => (item.textContent || '').trim() === act)
    if (!btn) return false
    btn.click()
    return true
  }, name, action)
}

async function foeHp(page) {
  return page.evaluate(() => {
    const text = document.querySelector('.lane-foe')?.innerText || ''
    const match = text.match(/(\d+)\s*\/\s*(\d+)/)
    return match ? { hp: Number(match[1]), max: Number(match[2]) } : null
  })
}

async function returnToScene(page) {
  if (await page.$('.scene')) return
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((item) => (item.textContent || '').includes('返回地图') || (item.textContent || '').includes('胜利'))
    btn?.click()
  })
  await page.waitForSelector('.scene', { timeout: 8000 }).catch(() => {})
}

async function ownsForestCat(page) {
  await returnToScene(page)
  await openFunc(page, '灵兽')
  await page.waitForSelector('.panel.win-pets', { timeout: 5000 })
  const owned = await page.evaluate(() => [...document.querySelectorAll('.panel.win-pets .slot-name')].some((node) => (node.textContent || '').includes('森林猫')))
  await clickIn(page, '.panel.win-pets', '关闭')
  return owned
}

async function selfHpRatio(page) {
  return page.evaluate(() => {
    const text = document.querySelector('.lane-self')?.innerText || document.querySelector('.meter.hp')?.innerText || ''
    const match = text.match(/(\d+)\s*\/\s*(\d+)/)
    return match ? Number(match[1]) / Number(match[2]) : 1
  })
}

let lastBreadAt = 0

async function eatBread(page) {
  if (Date.now() - lastBreadAt < 1600) return
  lastBreadAt = Date.now()
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((item) => (item.textContent || '').includes('干粮'))
    btn?.click()
  })
  await wait(200)
}

async function captureCat(page) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await returnToScene(page)
      await clickIncludes(page, '.roster-tabs', '怪物')
      if (!(await clickWhoButton(page, '森林猫', '战斗'))) throw new Error('名册里没有森林猫')
      await page.waitForSelector('.battle', { timeout: 25000 })
      const fightStart = Date.now()
      while (Date.now() - fightStart < 60000) {
        const hp = await foeHp(page)
        if (hp && hp.max && hp.hp > 0 && hp.hp / hp.max <= 0.3) break
        if (await selfHpRatio(page) < 0.55) await eatBread(page)
        await page.evaluate(() => {
          const btn = [...document.querySelectorAll('.battle button')].find((item) => (item.textContent || '').trim() === '攻击' && !item.disabled)
          btn?.click()
        })
        await wait(300)
      }
      await page.evaluate(() => {
        const btn = [...document.querySelectorAll('.battle button')].find((item) => (item.textContent || '').trim() === '逃跑' && !item.disabled)
        btn?.click()
      })
      await wait(1500)
      await returnToScene(page)
      await clickIncludes(page, '.roster-tabs', '怪物')
      if (!(await clickWhoButton(page, '森林猫', '契约'))) throw new Error('名册里没有可契约的森林猫')
      const captureStart = Date.now()
      while (Date.now() - captureStart < 18000) {
        if (await selfHpRatio(page) < 0.6) await eatBread(page)
        const text = await page.evaluate(() => document.body.innerText)
        if (text.includes('契约成功')) {
          await returnToScene(page)
          return
        }
        if (text.includes('契约失败') || text.includes('三成血') || text.includes('击倒')) break
        await wait(400)
      }
      await returnToScene(page)
      if (await ownsForestCat(page)) return
    } catch {
      await returnToScene(page)
    }
    const waitStart = Date.now()
    while (Date.now() - waitStart < 20000) {
      await clickIncludes(page, '.roster-tabs', '怪物').catch(() => {})
      const hasCat = await page.evaluate(() => [...document.querySelectorAll('.roster .who')].some((node) => (node.textContent || '').includes('森林猫')))
      if (hasCat) break
      await wait(1000)
    }
  }
  if (await ownsForestCat(page)) return
  throw new Error('多次契约都没有得到森林猫')
}

async function seedForestCat(session, page) {
  const token = await tokenOf(page)
  const profile = await page.evaluate(async (saved) => {
    const res = await fetch('/api/profile', { headers: { authorization: 'Bearer ' + saved } })
    return res.json()
  }, token)
  if (!profile?.id) throw new Error('没法读取角色编号来准备派遣用的灵伴')
  const petId = 'browser_pet_' + Date.now()
  const roots = JSON.stringify({ bone: 40, shell: 40, blood: 40, mind: 40, step: 40 })
  const db = new DatabaseSync(session.dbFile)
  try {
    db.prepare('INSERT INTO player_pets(id,player_id,template_id,level,exp,active,created_at,growth,roots,skills,loyalty,vigor,deployed) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(petId, profile.id, 'forest_cat', 1, 0, 1, Date.now(), 1, roots, '[]', 80, 80, 1)
  } finally {
    db.close()
  }
  await resumeWithToken(page, session.webUrl, token)
}

async function petNames(page) {
  await openFunc(page, '灵兽')
  await page.waitForSelector('.panel.win-pets', { timeout: 5000 })
  const names = await page.evaluate(() => [...document.querySelectorAll('.panel.win-pets .slot-name')].map((node) => (node.textContent || '').trim()))
  await clickIn(page, '.panel.win-pets', '关闭')
  return names.join(' ')
}

export async function runDispatchClaim(session) {
  const browser = await session.launch()
  const page = await browser.newPage()
  try {
    await enterGuest(page, session.webUrl)
    await clickIncludes(page, '.hot-quick', '地图')
    await page.waitForSelector('.panel.win-travel', { timeout: 5000 })
    await clickIncludes(page, '.panel.win-travel', '翠叶森林')
    await waitMap(page, '翠叶森林')
    try {
      await captureCat(page)
    } catch {
      await seedForestCat(session, page)
    }
    const pets = await petNames(page)
    if (!pets.includes('森林猫')) throw new Error('派遣前灵兽面板没有森林猫')

    const herbsBefore = await bagCount(page, '翠叶草')
    await openFunc(page, '派遣')
    await page.waitForSelector('.panel.win-dispatch', { timeout: 5000 })
    const picked = await page.evaluate(() => {
      const slot = [...document.querySelectorAll('.panel.win-dispatch button.slot')].find((item) => !item.disabled && (item.textContent || '').includes('可派遣'))
      if (!slot) return false
      slot.click()
      return true
    })
    if (!picked) {
      const text = await page.$eval('.panel.win-dispatch', (el) => el.innerText)
      throw new Error('派遣面板没有可派出的灵伴：' + text)
    }
    await clickIncludes(page, '.panel.win-dispatch', '翠叶药圃')
    await clickIn(page, '.panel.win-dispatch', '短途侦察')
    await clickIn(page, '.panel.win-dispatch', '出发')
    await page.waitForFunction(() => (document.querySelector('.panel.win-dispatch')?.innerText || '').includes('还在路上') || (document.querySelector('.panel.win-dispatch')?.innerText || '').includes('已经回来了'), { timeout: 8000 })
    await clickIn(page, '.panel.win-dispatch', '关闭')

    await clickIn(page, '.mast-user', '助手')
    await page.waitForSelector('.assistant', { timeout: 8000 })
    const assistant = await page.$eval('.assistant', (el) => el.innerText)
    if (!assistant.includes('翠叶药圃') && !assistant.includes('森林猫')) throw new Error('助手页没有看到进行中的派遣')
    const finish = await page.evaluate(() => {
      const btn = [...document.querySelectorAll('.assistant button')].find((item) => (item.textContent || '').includes('立刻完成'))
      if (!btn) return false
      btn.click()
      return true
    })
    if (!finish) throw new Error('开发环境助手页没有立刻完成按钮')
    await page.waitForFunction(() => {
      const btn = [...document.querySelectorAll('.assistant button')].find((item) => (item.textContent || '').trim() === '领取')
      return btn && !btn.disabled
    }, { timeout: 8000 })
    await clickIn(page, '.assistant', '领取')
    await page.waitForFunction(() => (document.querySelector('.assistant')?.innerText || '').includes('还没有派遣'), { timeout: 8000 })
    await clickIn(page, '.assistant', '回到冒险')
    await page.waitForSelector('.scene', { timeout: 8000 })
    const herbsAfter = await bagCount(page, '翠叶草')
    if (!(herbsAfter > herbsBefore)) throw new Error(`领取后翠叶草是 ${herbsAfter}，领取前是 ${herbsBefore}`)
    await page.screenshot({ path: join(session.artifacts, 'dispatch-claim.png') })
  } finally {
    await browser.close()
  }
}

if (isDirectRun(import.meta.url)) {
  const session = await startHarness()
  try {
    await runDispatchClaim(session)
    console.log('dispatch claim browser regression passed')
  } catch (err) {
    console.error(err)
    process.exitCode = 1
  } finally {
    await session.close()
  }
}
