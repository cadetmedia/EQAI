/**
 * Headless Electron spec for THE LIVE QUEST ITEM DROP NOTE (owner, 2026-12-16: "this will read the live log now and let
 * me know when a quest item drops if they are for an epic or high level quest or if they should/could be deleted").
 *
 * WIRING ONLY: the rank and the words are unit-tested (tests/questItemCleanup.test.mts, questItemDropNote). What only
 * the real app can show: loot lines appended to the live log reach the main window's quest item watcher, an epic's piece
 * is said by the epic keep list's own warning (and only once), a high-level quest item and a low-level one each get the
 * Quest Items tab's rank as an Event log line, a plain good gets none, and the keep line raises the alert.
 *
 * Run: `npm run test:e2e -- quest-drops`. Set `EQ_E2E_SHOTS=<folder>` for a picture of the Event log overlay.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ElectronApplication, Page } from 'playwright-core'
import { buildIfStale, check, dumpArtifacts, failures, reportRun, settle } from './appHarness.mjs'
import { makeUserData, mainWindow, overlayWindow, removeUserData } from './appWindow.mjs'
import { launchOnFixture, stageFixture } from './logFixture.mjs'

const EPIC_ITEM = "Lord Bergurgle's Crown"
const HIGH_ITEM = 'Soul Trap'
const LOW_ITEM = 'Aviak Talon'
const PLAIN_ITEM = 'Fish Wing'

interface Bridge {
  toggleOverlay: (k: string) => Promise<boolean>
  getAppFires: () => Promise<Record<string, { matchedText: string }[]>>
}

/** A picture of the hidden overlay window (capturePage, as quest-overlay.e2e.mts takes them). */
async function shoot(app: ElectronApplication, p: Page, name: string): Promise<void> {
  const dir = process.env.EQ_E2E_SHOTS
  if (dir === undefined || dir === '') return
  const win = await app.browserWindow(p)
  const b64 = await win.evaluate(async (w) => {
    const b = w.getContentBounds()
    const rect = { x: 0, y: 0, width: b.width, height: b.height }
    w.webContents.invalidate()
    await new Promise((r) => setTimeout(r, 300))
    await w.webContents.capturePage(rect, { stayHidden: true }).catch(() => undefined)
    await new Promise((r) => setTimeout(r, 300))
    return (await w.webContents.capturePage(rect, { stayHidden: true })).toPNG().toString('base64')
  })
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, `${name}.png`), Buffer.from(b64, 'base64'))
}

const lines = (events: Page): Promise<{ signal: string; text: string }[]> =>
  events.evaluate(() =>
    [...document.querySelectorAll('[data-testid="feed-quest-item"]')].map((e) => ({ signal: e.getAttribute('data-signal') ?? '', text: (e.textContent ?? '').replace(/\s+/g, ' ').trim() }))
  )

const keepFires = (page: Page): Promise<string[]> =>
  page.evaluate(async () => ((await (window as unknown as { eq: Bridge }).eq.getAppFires())['quest-item-keep'] ?? []).map((f) => f.matchedText))

async function stepDrops(page: Page, events: Page, append: (...m: string[]) => void): Promise<void> {
  append(
    `--You have looted a ${EPIC_ITEM} from Lord Bergurgle's corpse.--`,
    `--You have looted a ${HIGH_ITEM} from a lich's corpse.--`,
    `--You have looted an ${LOW_ITEM} from an aviak's corpse.--`,
    `--You have looted a ${PLAIN_ITEM} from a fish's corpse.--`
  )
  const got = await settle(() => lines(events), (l) => l.length >= 3, { timeoutMs: 45_000 })
  const of = (item: string): string[] => got.filter((l) => l.text.includes(item)).map((l) => l.text)
  const epic = of(EPIC_ITEM)
  check("the epic's piece is said once, by the epic keep list", epic.length === 1 && epic[0]?.includes('Keep (epic)') === true, epic.join(' | '))
  const high = of(HIGH_ITEM)
  check('a high-level quest item reads "High level: ... - keep"', high.length === 1 && high[0]?.includes(`High level: ${HIGH_ITEM} - keep`) === true, high.join(' | '))
  const low = of(LOW_ITEM)
  check('a low-level quest item reads "Low level: ... - can destroy"', low.length === 1 && low[0]?.includes(`Low level: ${LOW_ITEM} - can destroy`) === true, low.join(' | '))
  check('a plain good gets no line', of(PLAIN_ITEM).length === 0, got.map((l) => l.text).join(' | '))
  const fires = await settle(() => keepFires(page), (f) => f.some((t) => t.startsWith(HIGH_ITEM)), { timeoutMs: 15_000 })
  check('the high-level keep raises the alert', fires.some((t) => t.startsWith(`${HIGH_ITEM}: Keep`)), fires.join(' | '))
  check('…the can-destroy line does not', !fires.some((t) => t.startsWith(LOW_ITEM)), fires.join(' | '))
}

async function main(): Promise<void> {
  buildIfStale()
  const log = stageFixture('e2e-copy.log')
  const userData = makeUserData()
  try {
    const run = await launchOnFixture(log, { userData })
    try {
      const page = await mainWindow(run.app)
      await page.waitForSelector('[data-testid="nav-overview"]', { timeout: 60_000 })
      await page.evaluate(() => (window as unknown as { eq: Bridge }).eq.toggleOverlay('events'))
      const events = await overlayWindow(run.app, 'events')
      if (!check('the Event log overlay opens', events !== null) || events === null) throw new Error('no Event log overlay')
      await run.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().forEach((w) => w.webContents.getURL().includes('kind=events') && w.setContentSize(560, 420)))
      await stepDrops(page, events, (...m) => log.append(...m))
      await shoot(run.app, events, 'event-log-quest-drops')
      if (failures.length) await dumpArtifacts(page, 'quest-drops-FAIL')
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
