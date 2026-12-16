/**
 * Headless Electron integration test for THE QUEST ITEMS TAB (owner, 2026-12-16): every quest item held, where it is,
 * ranked, with what is safe to destroy, and the prompt for a fresh `/outputfile inventory`.
 *
 * WIRING ONLY (WORKFLOW.md, "What belongs in e2e"): with no export the tab asks for one; an export with quest items
 * in the bags, the bank and the Dragon's Hoard lists them with where each is, an epic's piece first, a level 50
 * quest's item above a level 1 quest's, the low one marked deletable, and a quest's name opens its page in the tab.
 * The rank itself is unit-tested in tests/questItemCleanup.test.mts.
 *
 * Run: `npm run test:e2e -- quest-items`. Set `EQ_E2E_SHOTS=<folder>` for a picture of the tab.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from 'playwright-core'
import { buildIfStale, check, dumpArtifacts, failures, reportRun, settle } from './appHarness.mjs'
import { makeUserData, mainWindow, removeUserData } from './appWindow.mjs'
import { launchOnFixture, stageFixture } from './logFixture.mjs'
import { shoot } from './questsSteps.mjs'

const HUB = '[data-testid="quest-items-hub"]'
const EXPORT = '[data-testid="quest-items-export"]'
const ROW = '[data-testid="quest-items-row"]'
const EPIC_ITEM = "Lord Bergurgle's Crown"
const HIGH_ITEM = 'Soul Trap'
const LOW_ITEM = 'Aviak Talon'

/** A dump with rows in the bags, the bank and the hoard, as the game writes them. */
function writeDump(installDir: string): void {
  const rows = [
    `General 1\t${LOW_ITEM}\t900001\t2\t0`,
    `General 2\tFish Wing\t900002\t5\t0`,
    `Bank1\t${HIGH_ITEM}\t900003\t1\t0`,
    `Hoard 1\t${EPIC_ITEM}\t900004\t1\t0`
  ]
  writeFileSync(join(installDir, 'Primitive_freeport-Inventory.txt'), ['Location\tName\tID\tCount\tSlots', ...rows, '', 'KeyRing\tName\tID', ''].join('\r\n'))
}

const rowsOf = (page: Page): Promise<{ name: string; tier: string; del: string; text: string }[]> =>
  page.evaluate(
    (s) =>
      [...document.querySelectorAll(s)].map((r) => ({
        name: r.querySelectorAll('td')[1]?.querySelector('button')?.textContent ?? '',
        tier: r.getAttribute('data-tier') ?? '',
        del: r.getAttribute('data-delete') ?? '',
        text: r.textContent ?? ''
      })),
    ROW
  )

async function stepNoExport(page: Page): Promise<boolean> {
  await page.click('[data-testid="nav-questitems"]', { timeout: 30_000 })
  const shown = await page.waitForSelector(HUB, { timeout: 60_000 }).then(
    () => true,
    () => false
  )
  const state = await settle(() => page.evaluate((s) => document.querySelector(s)?.getAttribute('data-state') ?? '', EXPORT), (v) => v !== '', { timeoutMs: 15_000 })
  return check('the Quest Items tab mounts from the nav and, with no export, asks for one', shown && state === 'none', state)
}

type Row = Awaited<ReturnType<typeof rowsOf>>[number]

function stepWhere(rows: readonly Row[]): void {
  const low = rows.find((r) => r.name === LOW_ITEM)
  check('the low-level item is marked deletable', low?.del === '1' && low.text.includes('Can delete'), low?.text ?? '')
  const epic = rows.find((r) => r.name === EPIC_ITEM)
  check("each row says where it is (the hoard's piece)", epic?.text.includes("Dragon's Hoard 1") === true, epic?.text ?? '')
  check("…and the bank's", rows.find((r) => r.name === HIGH_ITEM)?.text.includes('Bank 1') === true)
}

async function stepRanked(page: Page, installDir: string): Promise<void> {
  writeDump(installDir)
  const rows = await settle(() => rowsOf(page), (r) => r.length >= 3, { timeoutMs: 60_000 })
  const names = rows.map((r) => r.name)
  check('an export lists the quest items it holds, not the others', names.includes(EPIC_ITEM) && names.includes(HIGH_ITEM) && names.includes(LOW_ITEM) && !names.includes('Fish Wing'), names.join(' | '))
  check("the epic's piece ranks first", rows[0]?.name === EPIC_ITEM && rows[0]?.tier === 'epic', JSON.stringify(rows[0]))
  check('a level 50 quest item ranks above a level 8 one', names.indexOf(HIGH_ITEM) < names.indexOf(LOW_ITEM))
  stepWhere(rows)
  const state = await page.evaluate((s) => document.querySelector(s)?.getAttribute('data-state') ?? '', EXPORT)
  check('a fresh export turns the prompt into the quiet reminder', state === 'fresh', state)
  await shoot(page, 'quest-items')
}

async function stepFilter(page: Page): Promise<void> {
  await page.click('[data-testid="quest-items-delete"]')
  const rows = await settle(() => rowsOf(page), (r) => r.length > 0 && r.every((x) => x.del === '1'), { timeoutMs: 10_000 })
  check('"Can delete" shows only the deletion suggestions', rows.length > 0 && rows.every((x) => x.del === '1'), rows.map((r) => r.name).join(' | '))
  await page.click('[data-testid="quest-items-all"]')
}

async function stepOpenQuest(page: Page): Promise<void> {
  const clicked = await page.evaluate((s) => {
    const row = [...document.querySelectorAll(s)].find((r) => r.getAttribute('data-tier') === 'epic')
    const link = row?.querySelectorAll('td')[4]?.querySelector('button') as HTMLElement | null | undefined
    link?.click()
    return link != null
  }, ROW)
  const start = clicked && (await page.waitForSelector('[data-testid="quests-start"]', { timeout: 15_000 }).then(() => true, () => false))
  check("a quest's name opens its page in the tab", start)
  const back = await page.evaluate(() => document.querySelector('[data-testid="quests-to-list"]')?.textContent ?? '')
  check('…whose list button says Quest Items', back.includes('Quest Items'), back)
}

async function main(): Promise<void> {
  buildIfStale()
  const log = stageFixture('e2e-copy.log')
  const userData = makeUserData()
  try {
    const run = await launchOnFixture(log, { userData })
    try {
      const page = await mainWindow(run.app)
      if ((process.env.EQ_E2E_SHOTS ?? '') !== '') await run.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().forEach((w) => w.setContentSize(1500, 900)))
      await page.waitForSelector('[data-testid="nav-overview"]', { timeout: 60_000 })
      if (!(await stepNoExport(page))) throw new Error('the Quest Items tab never mounted - nothing below can be asserted')
      await shoot(page, 'quest-items-none')
      await stepRanked(page, log.installDir)
      await stepFilter(page)
      await stepOpenQuest(page)
      if (failures.length) await dumpArtifacts(page, 'quest-items-FAIL')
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
