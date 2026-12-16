// The Quest Items tab's rank (shared/quests/questItemCleanup.ts): epics first and never for deletion, the plan next,
// high-level quests kept, low-level and out-of-era quests suggested for deletion, where each copy is.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { heldByStorage, isQuestItem, questItemCleanup, questItemUsesIndex, questItemWhereLine, questItemsShown, questItemSummary, rankQuestItem, type QuestItemUse } from '../src/shared/quests/questItemCleanup'
import { questCountKey } from '../src/shared/quests/questEvidence'
import type { StorageSnapshots } from '../src/shared/outputs/storageSnapshots'

const use = (over: Partial<QuestItemUse>): QuestItemUse => ({ page: 'Q', name: 'Q', epic: false, outOfEra: false, inPlan: false, ...over })
const MARKS = { tagged: true, quest: true, noTrade: false }

test('an epic use outranks everything and is never for deletion, even out of era and low level', () => {
  const r = rankQuestItem([use({ name: 'Cleric Epic Quest', epic: true, minLevel: 10, outOfEra: true })], MARKS)
  assert.equal(r.tier, 'epic')
  assert.equal(r.canDelete, false)
  assert.match(r.reason, /Cleric Epic Quest/)
})

test('a planned quest keeps its items; a high-level or Sky quest keeps them too', () => {
  assert.equal(rankQuestItem([use({ minLevel: 5, inPlan: true })], MARKS).tier, 'plan')
  assert.equal(rankQuestItem([use({ minLevel: 50 })], MARKS).tier, 'high')
  assert.equal(rankQuestItem([use({ sky: true })], MARKS).tier, 'high')
  assert.equal(rankQuestItem([use({ minLevel: 50 })], MARKS).canDelete, false)
})

test('low-level and outgrown quests are suggested for deletion; mid-level ones are kept', () => {
  const low = rankQuestItem([use({ minLevel: 12 })], MARKS)
  assert.deepEqual([low.tier, low.canDelete], ['low', true])
  const mid = rankQuestItem([use({ minLevel: 35 })], MARKS)
  assert.deepEqual([mid.tier, mid.canDelete], ['mid', false])
  const outgrown = rankQuestItem([use({ minLevel: 35 })], MARKS, 60)
  assert.deepEqual([outgrown.tier, outgrown.canDelete], ['low', true])
  assert.match(outgrown.reason, /25 levels under you/)
  assert.equal(rankQuestItem([use({})], MARKS).tier, 'mid', 'no stated level is not low')
})

test('out of era everywhere is a deletion suggestion with the opening date; one in-era quest keeps the level rank', () => {
  const r = rankQuestItem([use({ minLevel: 50, outOfEra: true, lock: 'Mar 3' })], MARKS)
  assert.deepEqual([r.tier, r.canDelete], ['outOfEra', true])
  assert.match(r.reason, /Mar 3/)
  assert.equal(rankQuestItem([use({ minLevel: 50, outOfEra: true }), use({ page: 'B', minLevel: 50 })], MARKS).tier, 'high')
})

test('a QUEST ITEM tag with no known quest is listed for deletion; an untagged item no quest needs is not listed', () => {
  // (and a tradeable good a low quest names is a commodity, not a quest item: below)
  const held = new Map([
    ['a', { name: 'A', where: [{ storage: 'bank' as const, label: 'Bank', count: 1 }] }],
    ['b', { name: 'B', where: [{ storage: 'bank' as const, label: 'Bank', count: 1 }] }]
  ])
  const rows = questItemCleanup({ held, usesOf: () => [], marksOf: (k) => (k === 'a' ? MARKS : { quest: false, noTrade: false }) })
  assert.deepEqual(rows.map((r) => [r.name, r.tier, r.canDelete]), [['A', 'unknown', true]])
})

test('the list is ranked by tier then level, and says where every copy is', () => {
  const s: StorageSnapshots = {
    carried: { at: 1, counts: { 'Low Thing': 1, 'Epic Gem': 1 } },
    bank: { at: 1, counts: { 'Epic Gem': 2, 'Big Claw': 3 } },
    hoard: { at: 1, counts: { 'Big Claw +1': 1 } }
  }
  const held = heldByStorage(s, questCountKey)
  const uses: Record<string, QuestItemUse[]> = {
    'epic gem': [use({ name: 'Wizard Epic Quest', epic: true, minLevel: 46 })],
    'big claw': [use({ minLevel: 55 })],
    'low thing': [use({ minLevel: 8 })]
  }
  const rows = questItemCleanup({ held, usesOf: (k) => uses[k] ?? [], marksOf: () => MARKS })
  assert.deepEqual(rows.map((r) => r.name), ['Epic Gem', 'Big Claw', 'Low Thing'])
  assert.equal(questItemWhereLine(rows[0].where), 'Bank 2 · Bags and worn 1')
  assert.equal(rows[1].total, 4)
  assert.equal(questItemWhereLine(rows[1].where), "Bank 3 · Dragon's Hoard 1")
  assert.deepEqual(questItemSummary(rows).canDelete, 1)
  assert.deepEqual(questItemsShown(rows, 'delete').map((r) => r.name), ['Low Thing'])
  assert.deepEqual(questItemsShown(rows, 'all', 'hoard').map((r) => r.name), ['Big Claw'])
})

test('the uses index reads the pack under both spellings, the plan and the Sky lists', () => {
  const idx = questItemUsesIndex({
    quests: [{ page: 'P', name: 'P quest', minLevel: 20 }],
    items: { 'claw of x': { usedBy: ['P'], page: 'Claw of X (Item)' } },
    isEpic: () => false,
    outOfEra: () => false,
    lock: () => 'Out of era',
    plan: ['P'],
    sky: [{ name: 'Bard Test of Tone', items: [{ name: 'Wind Rune Meda' }] }],
    fold: questCountKey
  })
  assert.equal(idx.get('claw of x')?.[0]?.inPlan, true)
  assert.equal(idx.get(questCountKey('Claw of X (Item)'))?.[0]?.name, 'P quest')
  assert.equal(idx.get('wind rune meda')?.[0]?.sky, true)
})

test('which items: the tag, an epic / Sky / planned quest, or a no-trade item a quest needs; never a tradeable good', () => {
  const plain = { quest: true, noTrade: false }
  assert.equal(isQuestItem([use({ minLevel: 5 })], plain), false, 'Rations a level 5 quest names')
  assert.equal(isQuestItem([use({ minLevel: 5 })], { ...plain, noTrade: true }), true)
  assert.equal(isQuestItem([use({ epic: true })], plain), true)
  assert.equal(isQuestItem([use({ sky: true })], plain), true)
  assert.equal(isQuestItem([use({ inPlan: true })], plain), true)
  assert.equal(isQuestItem([], { tagged: true, quest: false, noTrade: false }), true)
  assert.equal(isQuestItem([], { quest: true, noTrade: true }), true)
  assert.equal(isQuestItem([], { quest: true, noTrade: false }), false)
})

test('the shown name is the data\'s spelling, not the folded key', () => {
  const held = new Map([['soul trap', { name: 'soul trap', where: [{ storage: 'bank' as const, label: 'Bank', count: 1 }] }]])
  const rows = questItemCleanup({ held, usesOf: () => [use({ minLevel: 50 })], marksOf: () => MARKS, nameOf: () => 'Soul Trap' })
  assert.equal(rows[0]?.name, 'Soul Trap')
})

test("an item's quests are named most important first", () => {
  const held = new Map([['eye', { name: 'Eye', where: [{ storage: 'carried' as const, label: 'Bags and worn', count: 1 }] }]])
  const rows = questItemCleanup({ held, usesOf: () => [use({ page: 'a', name: 'A', minLevel: 1 }), use({ page: 'b', name: 'B', minLevel: 46 })], marksOf: () => MARKS })
  assert.deepEqual(rows[0]?.uses.map((u) => u.name), ['B', 'A'])
  assert.match(rows[0]?.reason ?? '', /level 46 quest needs it \(B, A\)/)
})
