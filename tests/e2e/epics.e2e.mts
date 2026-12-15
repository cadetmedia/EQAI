/**
 * Headless Electron integration test for THE EPICS TAB (owner, 2026-12-15): the class epics on one page, the
 * way Plane of Sky lists its quests, each opening the Quests tab's full tracker.
 *
 * WIRING ONLY (WORKFLOW.md, "What belongs in e2e"): the tab mounts from the nav and lists the epics; an epic's
 * row opens to its next step and the items still to get with their sources; a held item from the inventory
 * export counts toward the row; "Open tracker" opens the epic's quest page in this tab and "← Epics" comes back
 * to the hub; the Quests tab keeps its own list meanwhile. What the cards compute is unit-tested in
 * tests/questEpics.test.mts.
 *
 * Run: `npm run test:e2e -- epics`. Set `EQ_E2E_SHOTS=<folder>` for pictures of the hub and a tracker.
 */
import type { Page } from 'playwright-core'
import { buildIfStale, check, dumpArtifacts, failures, reportRun, settle } from './appHarness.mjs'
import { makeUserData, mainWindow, removeUserData } from './appWindow.mjs'
import { launchOnFixture, stageFixture, writeInventoryItems } from './logFixture.mjs'
import { shoot } from './questsSteps.mjs'

const HUB = '[data-testid="epics-hub"]'
const EPIC = 'Cleric Epic Quest'
const ROW = `[data-testid="epic-row-${EPIC}"]`
const HELD = 'Lord Bergurgle\'s Crown'

const rows = (page: Page): Promise<number> => page.evaluate(() => document.querySelectorAll('[data-testid^="epic-row-"]').length)
const text = (page: Page, sel: string): Promise<string> => page.evaluate((s) => document.querySelector(s)?.textContent ?? '', sel)

async function openTab(page: Page): Promise<boolean> {
  await page.click('[data-testid="nav-epics"]', { timeout: 30_000 })
  const shown = await page.waitForSelector(HUB, { timeout: 60_000 }).then(
    () => true,
    () => false
  )
  if (await page.$('[data-testid="epics-all"]')) await page.click('[data-testid="epics-all"]')
  const n = await settle(() => rows(page), (k) => k >= 15, { timeoutMs: 30_000 })
  return check('the Epics tab mounts from the nav and lists the class epics', shown && n >= 15, `rows=${String(n)}`)
}

async function stepRow(page: Page): Promise<void> {
  await page.click(`${ROW} .MuiAccordionSummary-root`)
  const next = await settle(() => text(page, `${ROW} [data-testid="epic-next"]`), (t) => t !== '', { timeoutMs: 10_000 })
  check("an epic's row opens to its next step", next.length > 0, next)
  const still = await text(page, `${ROW} [data-testid="epic-still"]`)
  check('…and the items still to get with who drops them and where', still.includes('Kill') && still.includes(HELD), still.slice(0, 200))
  await shoot(page, 'epics-hub')
  await shoot(page, 'epics-row-cleric', ROW)
}

async function stepHeld(page: Page, installDir: string): Promise<void> {
  writeInventoryItems(installDir, [HELD])
  const gone = await settle(() => text(page, `${ROW} [data-testid="epic-still"]`), (t) => !t.includes(HELD), { timeoutMs: 30_000 })
  check('an item the inventory export holds leaves the still-to-get list', !gone.includes(HELD))
  const line = await text(page, `${ROW} .MuiAccordionSummary-root`)
  check('…and counts toward the row\'s steps done', !/\b0 \/ \d+ steps/.test(line), line)
  await shoot(page, 'epics-row-cleric-held', ROW)
}

async function stepOpen(page: Page): Promise<void> {
  await page.click(`${ROW} [data-testid="epic-open"]`)
  const start = await page.waitForSelector('[data-testid="quests-start"]', { timeout: 15_000 }).then(
    () => true,
    () => false
  )
  check('"Open tracker" opens the epic\'s full quest page in the Epics tab', start)
  const back = await text(page, '[data-testid="quests-to-list"]')
  check('…whose list button says Epics', back.includes('Epics'), back)
  await shoot(page, 'epics-tracker')
  await page.click('[data-testid="quests-to-list"]')
  const hub = await page.waitForSelector(HUB, { timeout: 10_000 }).then(
    () => true,
    () => false
  )
  check('"← Epics" comes back to the hub', hub)
  await page.click('[data-testid="nav-quests"]')
  const list = await page.waitForSelector('[data-testid="quests-browse"]', { timeout: 30_000 }).then(
    () => true,
    () => false
  )
  check('the Quests tab keeps its own list (its route is its own)', list)
}

async function main(): Promise<void> {
  buildIfStale()
  const log = stageFixture('e2e-copy.log')
  const userData = makeUserData()
  try {
    const run = await launchOnFixture(log, { userData })
    try {
      const page = await mainWindow(run.app)
      if ((process.env.EQ_E2E_SHOTS ?? '') !== '') await run.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().forEach((w) => w.setContentSize(1500, 1100)))
      await page.waitForSelector('[data-testid="nav-overview"]', { timeout: 60_000 })
      if (!(await openTab(page))) throw new Error('the Epics tab never listed epics - nothing below can be asserted')
      await stepRow(page)
      await stepHeld(page, log.installDir)
      await stepOpen(page)
      if (failures.length) await dumpArtifacts(page, 'epics-FAIL')
    } finally {
      await run.close()
    }
  } finally {
    await log.dispose()
    await removeUserData(userData)
  }
  reportRun()
}

main().catch((err: unknown) => {
  console.error('e2e: harness error -', err)
  process.exitCode = 1
})
