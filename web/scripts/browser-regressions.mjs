/** 一次拉起隔离服务，顺序跑动作标记、交易、派遣领取、跨端接续和云海失航远征。 */
import { startHarness } from './browser-harness.mjs'
import { runActionMarks } from './action-marks.browser.mjs'
import { runTrade } from './trade.browser.mjs'
import { runDispatchClaim } from './dispatch-claim.browser.mjs'
import { runCrossEnd } from './cross-end.browser.mjs'
import { runExpedition } from './expedition.browser.mjs'

const session = await startHarness()
try {
  await runActionMarks(session)
  console.log('action mark browser regression passed')
  await runTrade(session)
  console.log('trade browser regression passed')
  await runDispatchClaim(session)
  console.log('dispatch claim browser regression passed')
  await runCrossEnd(session)
  console.log('cross-end browser regression passed')
  await runExpedition(session)
  console.log('expedition browser regression passed')
} catch (err) {
  console.error(err)
  process.exitCode = 1
} finally {
  await session.close()
}
