// The Epics tab's cards (shared/quests/questEpics.ts) over the real quest pack: every class epic has a card,
// a fresh character's card says where to start, and an epic's held items count toward it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import questDetailsJson from '../src/renderer/src/data/eqlegends/questDetails.json'
import questItemsJson from '../src/renderer/src/data/eqlegends/questItems.json'
import questNpcsJson from '../src/renderer/src/data/eqlegends/questNpcs.json'
import questsJson from '../src/renderer/src/data/eqlegends/quests.json'
import { buildQuestGraph, must } from '../src/shared/quests/questGraph'
import { buildQuestEvidence, questCountKey } from '../src/shared/quests/questEvidence'
import { epicCard, epicHubView, epicProgressLine, epicQuests, type EpicCard } from '../src/shared/quests/questEpics'
import { hydrateQuestPack, type QuestPackFiles } from '../src/shared/quests/questPackCodec'
import type { QuestEntry } from '../src/shared/types'

const REAL: QuestPackFiles = { details: questDetailsJson as never, items: questItemsJson as never, npcs: questNpcsJson as never, quests: questsJson.quests }
const FULL = hydrateQuestPack(REAL)
const QUESTS = REAL.quests as QuestEntry[]
const CAT = new Map<string, QuestEntry>(QUESTS.map((x) => [x.page, x]))

function cardOf(page: string, held: Record<string, number> = {}): EpicCard {
  const evidence = buildQuestEvidence({ held, turnIns: [], loot: [], standings: {}, itemKey: questCountKey })
  const q = must(CAT, page)
  const g = buildQuestGraph({
    quests: [q],
    catalog: (p) => CAT.get(p),
    details: FULL.details,
    items: FULL.items,
    npcs: FULL.npcs,
    inPlan: new Set(),
    progress: { ticks: {}, plan: [], pins: [] },
    evidence,
    options: { countKey: questCountKey }
  })
  return epicCard(q, g, FULL)
}

test('every class epic the pack holds is listed, the class epics first and by name', () => {
  const list = epicQuests(QUESTS, FULL.details)
  const main = list.filter((q) => /epic quest$/i.test(q.name))
  assert.ok(main.length >= 15, `class epics: ${String(main.length)}`)
  assert.deepEqual(list.slice(0, main.length), main, 'the class epics lead')
  assert.deepEqual(main.map((q) => q.name), [...main.map((q) => q.name)].sort((a, b) => a.localeCompare(b)))
  for (const name of ['Bard', 'Cleric', 'Druid', 'Enchanter', 'Magician', 'Monk', 'Necromancer', 'Paladin', 'Ranger', 'Rogue', 'Shadow Knight', 'Shaman', 'Warrior', 'Wizard']) {
    assert.ok(main.some((q) => q.name === `${name} Epic Quest`), name)
  }
})

test("a fresh character's card: nothing done, a next step to take, items to get with where they come from", () => {
  for (const q of epicQuests(QUESTS, FULL.details)) {
    const c = cardOf(q.page)
    assert.equal(c.done, false, q.page)
    assert.ok(c.stepsTotal > 0, q.page)
    assert.ok(c.stepsDone < c.stepsTotal, q.page)
    assert.ok(c.next.length > 0, `${q.page} has a next step`)
    assert.ok(c.next.every((t) => t.text !== ''), q.page)
    assert.ok(c.still.every((r) => r.left > 0 && r.source !== ''), q.page)
    assert.equal(epicProgressLine(c), `${String(c.stepsDone)} / ${String(c.stepsTotal)} steps`)
  }
})

test('a kill row names its mob apart, so the card can link it', () => {
  const kills = epicQuests(QUESTS, FULL.details).flatMap((q) => cardOf(q.page).still.filter((r) => r.npc !== undefined))
  assert.ok(kills.length > 0)
  assert.ok(kills.every((r) => r.source === `Kill · ${r.npc ?? ''}`))
})

test('an item held counts toward the card', () => {
  const before = cardOf('Cleric Epic Quest')
  const row = before.still[0]
  assert.ok(row !== undefined)
  const after = cardOf('Cleric Epic Quest', { [questCountKey(row.item)]: row.need })
  assert.ok(!after.still.some((r) => r.key === row.key), `${row.item} is no longer to get`)
  assert.ok(after.stepsDone > before.stepsDone)
})

test("the hub's view: my classes' epics only, and what moved since the last look", () => {
  const cards = epicQuests(QUESTS, FULL.details).map((q) => cardOf(q.page))
  const cleric = cards.find((c) => c.page === 'Cleric Epic Quest')
  assert.ok(cleric !== undefined)
  const all = epicHubView(cards, { mine: new Set(), onlyMine: true, seen: {}, loading: false })
  assert.equal(all.main.length + all.side.length, cards.length)
  assert.deepEqual(all.moved, [])
  const mine = epicHubView(cards, { mine: new Set(['CLR']), onlyMine: true, seen: { [cleric.page]: cleric.stepsDone - 2 }, loading: false })
  assert.deepEqual(mine.main.map((c) => c.page), ['Cleric Epic Quest'])
  assert.deepEqual(mine.moved.map((m) => [m.card.page, m.by]), [['Cleric Epic Quest', 2]])
  assert.equal(epicHubView(cards, { mine: new Set(['CLR']), onlyMine: false, seen: {}, loading: false }).main[0]?.page, 'Cleric Epic Quest', 'all epics, mine first')
  assert.equal(epicHubView(cards, { mine: new Set(), onlyMine: false, seen: { [cleric.page]: 0 }, loading: true }).moved.length, 0, 'no news while loading')
})
