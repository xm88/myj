/** 「云海失航」跨端浏览器回归：电脑接取、手机侦察、选路探索和交付。使用隔离库，不写日常存档。 */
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
  playerGold,
  playerName,
  resumeWithToken,
  startHarness,
  tokenOf,
  wait,
} from './browser-harness.mjs'

const PET_ROOTS = JSON.stringify({ bone: 40, shell: 40, blood: 40, mind: 40, step: 40 })

async function apiCall(page, token, path, body) {
  return page.evaluate(async (saved, url, payload) => {
    const res = await fetch(url, {
      method: payload === undefined ? 'GET' : 'POST',
      headers: { authorization: 'Bearer ' + saved, 'content-type': 'application/json' },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    })
    const data = await res.json().catch(() => ({}))
    return { ok: res.ok, status: res.status, data }
  }, token, path, body)
}

async function apiOk(page, token, path, body) {
  const result = await apiCall(page, token, path, body)
  if (!result.ok) throw new Error(`${path} 失败 ${result.status} ${JSON.stringify(result.data)}`)
  return result.data
}

async function profileOf(page, token) {
  return apiOk(page, token, '/api/profile')
}

async function expeditionList(page, token) {
  return apiOk(page, token, '/api/expeditions')
}

async function activeExpedition(page, token) {
  const list = await expeditionList(page, token)
  const row = (list.active || [])[0]
  if (!row) throw new Error('没有进行中的远征：' + JSON.stringify(list))
  return row
}

function objectiveOf(exp, key) {
  return (exp.objectives || []).find((row) => row.key === key) || null
}

async function waitMap(page, name, timeout = 45000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if ((await mapName(page)).includes(name)) return
    await wait(250)
  }
  const travel = await page.$eval('.panel.win-travel', (el) => el.innerText).catch(() => '')
  throw new Error('没有进入' + name + '，现在是 ' + await mapName(page) + (travel ? '；地图：' + travel : ''))
}

async function waitStatus(page, token, status, timeout = 20000) {
  const start = Date.now()
  let last = null
  while (Date.now() - start < timeout) {
    last = await activeExpedition(page, token).catch(() => null)
    if (last?.status === status) return last
    const list = await expeditionList(page, token)
    const history = (list.history || []).find((row) => row.status === status)
    if (history) return history
    await wait(300)
  }
  throw new Error(`远征没有进入 ${status}，现在是 ${JSON.stringify(last)}`)
}

async function waitObjective(page, token, key, current, timeout = 45000) {
  const start = Date.now()
  let last = null
  while (Date.now() - start < timeout) {
    const exp = await expeditionList(page, token)
    const row = [...(exp.active || []), ...(exp.history || [])][0]
    last = row
    const goal = objectiveOf(row || {}, key)
    if (goal && Number(goal.current) === current) return row
    await wait(300)
  }
  throw new Error(`目标 ${key} 没有到 ${current}，现在是 ${JSON.stringify(last)}`)
}

function withDb(session, fn) {
  const db = new DatabaseSync(session.dbFile)
  try {
    return fn(db)
  } finally {
    db.close()
  }
}

async function seedPet(session, page, templateId) {
  const token = await tokenOf(page)
  const profile = await profileOf(page, token)
  if (!profile?.id) throw new Error('没法读取角色编号来准备灵兽')
  const petId = 'browser_exp_' + templateId + '_' + Date.now()
  withDb(session, (db) => {
    db.prepare('INSERT INTO player_pets(id,player_id,template_id,level,exp,active,created_at,growth,roots,skills,loyalty,vigor,deployed) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(petId, profile.id, templateId, 1, 0, 1, Date.now(), 1, PET_ROOTS, '[]', 80, 80, 1)
  })
  await resumeWithToken(page, session.webUrl, token)
  return { token, playerId: profile.id, petId }
}

async function bagHas(page, token, itemName) {
  const profile = await profileOf(page, token)
  return (profile.bag || []).some((item) => item.name === itemName && Number(item.count || item.qty || 1) > 0)
}

async function setLevel(session, page, token, playerId, level) {
  await session.pauseApi()
  withDb(session, (db) => {
    db.prepare('UPDATE players SET level=? WHERE id=?').run(level, playerId)
  })
  await session.resumeApi()
  await resumeWithToken(page, session.webUrl, token)
  const profile = await profileOf(page, token)
  if (Number(profile.level) < level) throw new Error(`角色等级仍是 ${profile.level}，没法去月光湖`)
}

function gatherIdentity(session, expId, key) {
  return withDb(session, (db) => db.prepare('SELECT map_id, node_kind, target FROM expedition_objectives WHERE expedition_id=? AND objective_key=?').get(expId, key))
}

/** 把已接实例改成 #67 之前的旧快照：采集目标只留 nodeKind，不改当前配置。 */
async function prepareOldNodeKindSnapshot(session, page, token, expId) {
  await session.pauseApi()
  withDb(session, (db) => {
    const row = db.prepare('SELECT template_snapshot FROM expeditions WHERE id=?').get(expId)
    if (!row?.template_snapshot) throw new Error('旧快照准备失败：没有模板快照')
    const snap = JSON.parse(String(row.template_snapshot))
    snap.version = 1
    for (const choice of snap.choices || []) {
      for (const goal of choice.objectives || []) {
        if (goal.type === 'gather') delete goal.mapId
      }
    }
    db.prepare('UPDATE expeditions SET template_version=?, template_snapshot=? WHERE id=?').run(1, JSON.stringify(snap), expId)
    db.prepare("UPDATE expedition_objectives SET map_id='' WHERE expedition_id=? AND type='gather'").run(expId)
  })
  await session.resumeApi()
  await resumeWithToken(page, session.webUrl, token)
}

async function clickEnabled(page, selector, text) {
  await page.waitForFunction((sel, want) => {
    const rootNode = document.querySelector(sel) || document
    const node = [...rootNode.querySelectorAll('button')].find((item) => (item.textContent || '').trim() === want)
    return Boolean(node && !node.disabled)
  }, { timeout: 8000 }, selector, text)
  await clickIn(page, selector, text)
}

async function openExpedition(page) {
  if (await page.$('.panel.win-expedition')) return
  await openFunc(page, '远征')
  await page.waitForSelector('.panel.win-expedition', { timeout: 8000 })
  await page.waitForFunction(() => {
    const text = document.querySelector('.panel.win-expedition')?.innerText || ''
    return text.includes('云海失航') || text.includes('现在没有可接的远征') || text.includes('进行中')
  }, { timeout: 8000 })
}

async function expeditionText(page) {
  await openExpedition(page)
  return page.$eval('.panel.win-expedition', (el) => el.innerText)
}

async function acceptOnPc(page) {
  await openExpedition(page)
  const text = await page.$eval('.panel.win-expedition', (el) => el.innerText)
  if (!text.includes('云海失航')) throw new Error('远征窗口没有云海失航：' + text)
  await clickIn(page, '.panel.win-expedition', '接下')
  await page.waitForFunction(() => (document.querySelector('.panel.win-expedition')?.innerText || '').includes('准备中'), { timeout: 8000 })
}

async function openAssistant(page) {
  if (await page.$('.assistant')) return
  await clickIn(page, '.mast-user', '助手')
  await page.waitForSelector('.assistant', { timeout: 8000 })
}

async function assistantText(page) {
  await openAssistant(page)
  return page.$eval('.assistant', (el) => el.innerText)
}

async function travelTown(page) {
  if ((await mapName(page)).includes('星落镇')) return
  const home = await page.$('button.home')
  if (home) {
    await home.click()
    await waitMap(page, '星落镇')
    return
  }
  await clickIncludes(page, '.hot-quick', '地图')
  await page.waitForSelector('.panel.win-travel', { timeout: 5000 })
  await clickIncludes(page, '.panel.win-travel', '星落镇')
  await waitMap(page, '星落镇')
}

async function travelTo(page, name) {
  if ((await mapName(page)).includes(name)) return
  await travelTown(page)
  await clickIncludes(page, '.hot-quick', '地图')
  await page.waitForSelector('.panel.win-travel', { timeout: 5000 })
  await clickIncludes(page, '.panel.win-travel', name)
  await waitMap(page, name)
}

async function gatherNode(page, nodeName) {
  await clickIncludes(page, '.roster-tabs', '人物')
  const clicked = await page.evaluate((want) => {
    const row = [...document.querySelectorAll('.roster .who')].find((item) => (item.textContent || '').includes(want) && (item.textContent || '').includes('采集'))
    const btn = row && [...row.querySelectorAll('button')].find((item) => (item.textContent || '').trim() === '采集')
    if (!btn) return false
    btn.click()
    return true
  }, nodeName)
  if (!clicked) throw new Error('名册里没有可采集的' + nodeName)
  const start = Date.now()
  while (Date.now() - start < 45000) {
    const text = await page.evaluate(() => document.body.innerText)
    if (text.includes('采集到') && text.includes(nodeName)) return
    await wait(250)
  }
  throw new Error('没有采集到' + nodeName + '，页面：' + await page.evaluate(() => document.body.innerText.slice(0, 400)))
}

async function finishScout(page, token) {
  const exp = await activeExpedition(page, token)
  const job = exp.dispatch?.id
  if (!job) throw new Error('侦察派遣编号缺失：' + JSON.stringify(exp))
  await apiOk(page, token, '/api/dispatches/finish', { id: job })
}

async function playToAdventuring(session, page, choiceName) {
  const seeded = await seedPet(session, page, 'fire_fox')
  await acceptOnPc(page)
  await openAssistant(page)
  await page.waitForFunction(() => (document.querySelector('.assistant')?.innerText || '').includes('云海失航'), { timeout: 8000 })
  await clickIncludes(page, '.assistant', '火狐')
  await clickEnabled(page, '.assistant', '派出侦察')
  await page.waitForFunction(() => (document.querySelector('.assistant')?.innerText || '').includes('侦察中'), { timeout: 8000 })
  await finishScout(page, seeded.token)
  await page.waitForFunction(() => {
    const btn = [...document.querySelectorAll('.assistant button')].find((item) => (item.textContent || '').trim() === '收取线索')
    return btn && !btn.disabled
  }, { timeout: 12000 })
  await clickEnabled(page, '.assistant', '收取线索')
  await page.waitForFunction(() => (document.querySelector('.assistant')?.innerText || '').includes('线索已经拿到'), { timeout: 8000 })
  await clickIn(page, '.assistant', '回到冒险')
  await page.waitForSelector('.scene', { timeout: 8000 })
  await openExpedition(page)
  await clickEnabled(page, '.panel.win-expedition', choiceName)
  await page.waitForFunction(() => (document.querySelector('.panel.win-expedition')?.innerText || '').includes('冒险中'), { timeout: 8000 })
  return seeded
}

async function runBeginnerGuide(session, browser) {
  const ctx = await browser.createBrowserContext()
  const pc = await ctx.newPage()
  await pc.setViewport({ width: 1280, height: 900 })
  await enterGuest(pc, session.webUrl)
  const seeded = await seedPet(session, pc, 'forest_cat')
  await acceptOnPc(pc)
  const token = seeded.token
  const name = await playerName(pc)

  const phoneCtx = await browser.createBrowserContext()
  const phone = await phoneCtx.newPage()
  await phone.setViewport({ width: 420, height: 780 })
  await resumeWithToken(phone, session.webUrl, token)
  const text = await assistantText(phone)
  if (!text.includes('云海失航')) throw new Error('新手手机没有看到已接的云海失航：' + text)
  if (!text.includes('森林猫擅长采药')) throw new Error('只有森林猫时没有说明不能侦察：' + text)
  if (!text.includes('森林狼崽') || !text.includes('火狐')) throw new Error('新手引导没有指向探索灵兽：' + text)
  if (!text.includes('不会在这里直接发给你一只灵兽')) throw new Error('新手引导没有说明不会直接发灵兽：' + text)
  const dispatchEnabled = await phone.evaluate(() => {
    const btn = [...document.querySelectorAll('.assistant button')].find((item) => (item.textContent || '').trim() === '派出侦察')
    return Boolean(btn && !btn.disabled)
  })
  if (dispatchEnabled) throw new Error('只有森林猫时派出侦察仍可点')
  const catPick = await phone.evaluate(() => [...document.querySelectorAll('.assistant button')].some((item) => (item.textContent || '').trim() === '森林猫'))
  if (catPick) throw new Error('只有森林猫时仍把它列成可派出的侦察灵兽')
  await phone.screenshot({ path: join(session.artifacts, 'expedition-beginner-guide.png') })

  const otherCtx = await browser.createBrowserContext()
  const other = await otherCtx.newPage()
  await enterGuest(other, session.webUrl)
  const otherToken = await tokenOf(other)
  const otherList = await expeditionList(other, otherToken)
  if ((otherList.active || []).some((row) => row.name === '云海失航')) {
    throw new Error('另一个角色看到了别人的远征')
  }
  if (!(otherList.available || []).some((row) => row.templateId === 'exp_lost_voyage')) {
    throw new Error('另一个角色看不到可接的云海失航')
  }
  if (!name) throw new Error('新手角色没有名字')
  await otherCtx.close()
  await phoneCtx.close()
  await ctx.close()
}

async function runCrossEndFlow(session, browser) {
  const pcCtx = await browser.createBrowserContext()
  const pc = await pcCtx.newPage()
  await pc.setViewport({ width: 1280, height: 900 })
  await enterGuest(pc, session.webUrl)
  const seeded = await seedPet(session, pc, 'fire_fox')
  const token = seeded.token
  const goldBefore = await playerGold(pc)

  await acceptOnPc(pc)
  let board = await expeditionText(pc)
  if (!board.includes('请在手机助手里派出')) throw new Error('电脑接取后没有提示去手机侦察：' + board)
  await pc.reload({ waitUntil: 'domcontentloaded' })
  await pc.waitForSelector('.scene', { timeout: 20000 })
  board = await expeditionText(pc)
  if (!board.includes('准备中')) throw new Error('刷新后电脑没有保留准备中：' + board)
  await pc.screenshot({ path: join(session.artifacts, 'expedition-pc-accepted.png') })

  const phoneCtx = await browser.createBrowserContext()
  const phone = await phoneCtx.newPage()
  await phone.setViewport({ width: 420, height: 780 })
  await resumeWithToken(phone, session.webUrl, token)
  await openAssistant(phone)
  await phone.waitForFunction(() => (document.querySelector('.assistant')?.innerText || '').includes('先派一只'), { timeout: 8000 })
  await clickIncludes(phone, '.assistant', '火狐')
  await clickEnabled(phone, '.assistant', '派出侦察')
  await phone.waitForFunction(() => (document.querySelector('.assistant')?.innerText || '').includes('侦察中'), { timeout: 8000 })
  let phoneText = await assistantText(phone)
  if (!phoneText.includes('剩余')) throw new Error('手机没有显示侦察倒计时：' + phoneText)
  const ordinaryClaim = await phone.evaluate(() => [...document.querySelectorAll('.assistant button')].some((item) => (item.textContent || '').trim() === '领取'))
  if (ordinaryClaim) throw new Error('远征侦察误用了普通派遣领取按钮')

  await phone.reload({ waitUntil: 'domcontentloaded' })
  await phone.waitForSelector('.scene, .assistant', { timeout: 20000 })
  phoneText = await assistantText(phone)
  if (!phoneText.includes('侦察中')) throw new Error('刷新后手机没有保留侦察中：' + phoneText)

  await phone.setOfflineMode(true)
  await wait(1200)
  await phone.setOfflineMode(false)
  await phone.waitForFunction(() => (document.body.innerText || '').includes('在线') || (document.querySelector('.assistant')?.innerText || '').includes('云海失航'), { timeout: 15000 })
  phoneText = await assistantText(phone)
  if (!phoneText.includes('侦察中') && !phoneText.includes('侦察已经回来')) {
    throw new Error('断线重连后手机丢了侦察进度：' + phoneText)
  }

  await finishScout(phone, token)
  await phone.waitForFunction(() => {
    const btn = [...document.querySelectorAll('.assistant button')].find((item) => (item.textContent || '').trim() === '收取线索')
    return btn && !btn.disabled
  }, { timeout: 12000 })
  await clickEnabled(phone, '.assistant', '收取线索')
  await phone.waitForFunction(() => (document.querySelector('.assistant')?.innerText || '').includes('线索已经拿到'), { timeout: 8000 })
  const afterCollect = await activeExpedition(phone, token)
  if (afterCollect.status !== 'clue') throw new Error('收取线索后状态不是 clue：' + JSON.stringify(afterCollect))
  if (!(await bagHas(phone, token, '神秘地图碎片'))) throw new Error('收取线索后背包没有神秘地图碎片')
  await phone.screenshot({ path: join(session.artifacts, 'expedition-phone-clue.png') })

  const pcAgainCtx = await browser.createBrowserContext()
  const pcAgain = await pcAgainCtx.newPage()
  await pcAgain.setViewport({ width: 1280, height: 900 })
  await resumeWithToken(pcAgain, session.webUrl, token)
  board = await expeditionText(pcAgain)
  if (!board.includes('选择航路') || !board.includes('调查船骸')) throw new Error('回到电脑后不能选路：' + board)
  await clickEnabled(pcAgain, '.panel.win-expedition', '调查船骸')
  await pcAgain.waitForFunction(() => (document.querySelector('.panel.win-expedition')?.innerText || '').includes('冒险中'), { timeout: 8000 })

  await travelTo(pcAgain, '翠叶森林')
  await waitObjective(pcAgain, token, 'enter_greenleaf', 1)
  await session.restartApi()
  await resumeWithToken(pcAgain, session.webUrl, token)
  const afterRestart = await activeExpedition(pcAgain, token)
  if (afterRestart.status !== 'adventuring') throw new Error('重启后远征状态丢了：' + JSON.stringify(afterRestart))
  if (Number(objectiveOf(afterRestart, 'enter_greenleaf')?.current) !== 1) {
    throw new Error('重启后进入翠叶森林的进度丢了：' + JSON.stringify(afterRestart))
  }
  board = await expeditionText(pcAgain)
  if (!board.includes('冒险中') || !board.includes('前往翠叶森林')) throw new Error('重启刷新后电脑没有保留探索进度：' + board)

  await travelTo(pcAgain, '翠叶森林')
  await gatherNode(pcAgain, '翠叶草')
  await waitObjective(pcAgain, token, 'gather_herb', 1)
  await waitStatus(pcAgain, token, 'explored')
  board = await expeditionText(pcAgain)
  if (!board.includes('返回旅团')) throw new Error('探索完成后没有返回旅团：' + board)
  await clickEnabled(pcAgain, '.panel.win-expedition', '返回旅团')
  await pcAgain.waitForFunction(() => (document.querySelector('.panel.win-expedition')?.innerText || '').includes('领取奖励'), { timeout: 8000 })
  const ready = await waitStatus(pcAgain, token, 'ready')
  await clickEnabled(pcAgain, '.panel.win-expedition', '领取奖励')
  try {
    await pcAgain.waitForFunction(() => {
      const text = document.querySelector('.panel.win-expedition')?.innerText || ''
      return text.includes('已经领过了') || text.includes('已领取')
    }, { timeout: 8000 })
  } catch (err) {
    const text = await pcAgain.$eval('.panel.win-expedition', (el) => el.innerText).catch(() => '')
    throw new Error('领取后界面没有显示已领取：' + text + ' / ' + err)
  }
  const goldAfter = await playerGold(pcAgain)
  if (goldAfter !== goldBefore + 25) throw new Error(`领取后金币是 ${goldAfter}，领取前是 ${goldBefore}`)
  const wood = await bagCount(pcAgain, '浮木')
  if (!(wood >= 4)) throw new Error('领取后没有远征浮木奖励，浮木=' + wood)
  const feather = await bagCount(pcAgain, '风羽')
  if (!(feather >= 2)) throw new Error('领取后没有远征风羽奖励，风羽=' + feather)

  const replay = await apiCall(pcAgain, token, '/api/expeditions/claim', { id: ready.id, revision: ready.revision })
  if (replay.ok) throw new Error('第二次领取居然成功了')
  const goldReplay = await playerGold(pcAgain)
  if (goldReplay !== goldAfter) throw new Error('重复领取改了金币')
  const claimed = await expeditionList(pcAgain, token)
  if ((claimed.history || []).filter((row) => row.status === 'claimed').length !== 1) {
    throw new Error('领取记录不是恰好一次：' + JSON.stringify(claimed))
  }
  if ((claimed.available || []).some((row) => row.templateId === 'exp_lost_voyage')) {
    throw new Error('完成后云海失航仍可再接')
  }

  const events = withDb(session, (db) => db.prepare('SELECT event_key, COUNT(*) AS n FROM expedition_events WHERE expedition_id=? GROUP BY event_key').all(ready.id))
  const dup = events.find((row) => Number(row.n) > 1)
  if (dup) throw new Error('同一远征事件被记了两次：' + JSON.stringify(dup))
  const gatherEvents = events.filter((row) => String(row.event_key).startsWith('progress:'))
  if (!gatherEvents.length) throw new Error('真实采集没有写下进度事件')

  await pcAgain.reload({ waitUntil: 'domcontentloaded' })
  await pcAgain.waitForSelector('.scene', { timeout: 20000 })
  board = await expeditionText(pcAgain)
  if (!board.includes('已经领过了') && !board.includes('已领取')) throw new Error('刷新后领取结果丢了：' + board)
  await pcAgain.screenshot({ path: join(session.artifacts, 'expedition-pc-claimed.png') })

  await openFunc(pcAgain, '任务')
  await pcAgain.waitForSelector('.panel.win-quest', { timeout: 5000 })
  const questText = await pcAgain.$eval('.panel.win-quest', (el) => el.innerText)
  if (!questText.includes('任务') && !questText.includes('主线') && !questText.includes('没有')) {
    throw new Error('任务面板打不开：' + questText)
  }

  await pcAgainCtx.close()
  await phoneCtx.close()
  await pcCtx.close()
}

async function runFreshMappedGather(session, browser) {
  const ctx = await browser.createBrowserContext()
  const page = await ctx.newPage()
  await page.setViewport({ width: 1280, height: 900 })
  await enterGuest(page, session.webUrl)
  const seeded = await playToAdventuring(session, page, '调查船骸')
  await setLevel(session, page, seeded.token, seeded.playerId, 10)
  const before = await activeExpedition(page, seeded.token)
  if (Number(before.templateVersion) !== 2) {
    throw new Error('新接取的云海失航不是模板版本 2：' + JSON.stringify(before))
  }
  const identity = gatherIdentity(session, before.id, 'gather_herb')
  if (String(identity?.map_id || '') !== 'wild_greenleaf' || String(identity?.node_kind) !== 'herb') {
    throw new Error('新接取的采集目标没有绑定翠叶森林：' + JSON.stringify(identity))
  }
  if (String(objectiveOf(before, 'gather_herb')?.mapId || '') !== 'wild_greenleaf') {
    throw new Error('接口没有返回采集目标地图：' + JSON.stringify(objectiveOf(before, 'gather_herb')))
  }
  await travelTo(page, '月光湖')
  await gatherNode(page, '月光露')
  await wait(800)
  const wrong = await activeExpedition(page, seeded.token)
  if (Number(objectiveOf(wrong, 'gather_herb')?.current) !== 0) {
    throw new Error('新接取后月光湖同类采集推进了翠叶森林目标：' + JSON.stringify(wrong))
  }
  if (wrong.status !== 'adventuring') throw new Error('错图采集把远征推进到了 ' + wrong.status)
  await travelTo(page, '翠叶森林')
  await gatherNode(page, '翠叶草')
  await waitObjective(page, seeded.token, 'gather_herb', 1)
  await ctx.close()
}

async function runOldSnapshotNodeKind(session, browser) {
  const ctx = await browser.createBrowserContext()
  const page = await ctx.newPage()
  await page.setViewport({ width: 1280, height: 900 })
  await enterGuest(page, session.webUrl)
  const seeded = await playToAdventuring(session, page, '调查船骸')
  await setLevel(session, page, seeded.token, seeded.playerId, 10)
  const current = await activeExpedition(page, seeded.token)
  await prepareOldNodeKindSnapshot(session, page, seeded.token, current.id)
  const before = await activeExpedition(page, seeded.token)
  if (Number(before.templateVersion) !== 1) {
    throw new Error('旧快照没有保持模板版本 1：' + JSON.stringify(before))
  }
  const identity = gatherIdentity(session, before.id, 'gather_herb')
  if (String(identity?.map_id || '') !== '' || String(identity?.node_kind) !== 'herb') {
    throw new Error('旧快照采集目标不再是只写 nodeKind：' + JSON.stringify(identity))
  }
  await travelTo(page, '月光湖')
  await gatherNode(page, '月光露')
  await waitObjective(page, seeded.token, 'gather_herb', 1)
  await ctx.close()
}

export async function runExpedition(session) {
  const browser = await session.launch()
  try {
    await runBeginnerGuide(session, browser)
    await runCrossEndFlow(session, browser)
    await runFreshMappedGather(session, browser)
    await runOldSnapshotNodeKind(session, browser)
  } finally {
    await browser.close()
  }
}

if (isDirectRun(import.meta.url)) {
  const session = await startHarness()
  try {
    await runExpedition(session)
    console.log('expedition browser regression passed')
  } catch (err) {
    console.error(err)
    process.exitCode = 1
  } finally {
    await session.close()
  }
}
