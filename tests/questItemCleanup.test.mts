// The Quest Items tab's rank (shared/quests/questItemCleanup.ts): epics first and never for deletion, the plan next,
// high-level quests kept, low-level and out-of-era quests suggested for deletion, where each copy is.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { heldByStorage, isQuestItem, questItemCleanup, questItemDropNote, questItemUsesIndex, questItemWhereLine, questItemsShown, questItemSummary, rankQuestItem, type QuestItemUse } from '../src/shared/quests/questItemCleanup'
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
    prereqs: () => undefined,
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

const chainIndex = (prereqs: Record<string, string[]>, items: Record<string, { usedBy?: string[]; sources?: { kind: string; from?: string }[] }>): ReturnType<typeof questItemUsesIndex> =>
  questItemUsesIndex({
    quests: [
      { page: 'Sash', name: 'Monk Sash Quests', minLevel: 10 },
      { page: 'Circle', name: 'The Lost Circle', minLevel: 20 },
      { page: 'Epic', name: 'Monk Epic Quest', minLevel: 46 },
      { page: 'Feeder', name: 'Feeder Quest', minLevel: 15 },
      { page: 'Big', name: 'Big Quest', minLevel: 55 },
      { page: 'Alone', name: 'Alone Quest', minLevel: 12 }
    ],
    items,
    prereqs: (p) => prereqs[p],
    isEpic: (p) => p === 'Epic',
    outOfEra: () => false,
    lock: () => 'Out of era',
    plan: [],
    sky: [],
    fold: questCountKey
  })

test('a sub- or pre-quest of an epic ranks as the epic, at any depth (prereqQuests)', () => {
  const idx = chainIndex({ Epic: ['Circle'], Circle: ['Sash'] }, { 'sash cloth': { usedBy: ['Sash'] }, 'lone bone': { usedBy: ['Alone'] } })
  const u = idx.get('sash cloth')?.[0]
  assert.equal(u?.leadsTo?.name, 'Monk Epic Quest')
  const r = rankQuestItem(idx.get('sash cloth') ?? [], MARKS)
  assert.deepEqual([r.tier, r.canDelete], ['epic', false])
  assert.match(r.reason, /Monk Sash Quests \(leads to Monk Epic Quest\)/)
  assert.equal(idx.get('lone bone')?.[0]?.leadsTo, undefined, 'a quest that leads nowhere keeps its own rank')
  assert.equal(rankQuestItem(idx.get('lone bone') ?? [], MARKS).tier, 'low')
})

test("a quest whose reward is the only way to get another quest's item leads to that quest", () => {
  const idx = chainIndex({}, { 'feeder bit': { usedBy: ['Feeder'] }, 'feeder prize': { usedBy: ['Big'], sources: [{ kind: 'questReward', from: 'Feeder' }] } })
  const r = rankQuestItem(idx.get('feeder bit') ?? [], MARKS)
  assert.deepEqual([r.tier, r.level, r.canDelete], ['high', 55, false])
  assert.match(r.reason, /Feeder Quest \(leads to Big Quest\)/)
  // a reward the item can also be got another way is no sub-quest
  const idx2 = chainIndex({}, { 'feeder bit': { usedBy: ['Feeder'] }, 'feeder prize': { usedBy: ['Big'], sources: [{ kind: 'questReward', from: 'Feeder' }, { kind: 'drop', from: 'a rat' }] } })
  assert.equal(rankQuestItem(idx2.get('feeder bit') ?? [], MARKS).tier, 'low')
})

test('a cycle of prerequisites ends', () => {
  const idx = chainIndex({ Sash: ['Circle'], Circle: ['Sash'] }, { x: { usedBy: ['Sash'] } })
  assert.equal(idx.get('x')?.[0]?.leadsTo?.name, 'The Lost Circle')
})

test("in the Epic tier, an epic's own piece sorts above one a quest leading to an epic needs", () => {
  const where = [{ storage: 'bank' as const, label: 'Bank', count: 1 }]
  const held = new Map([
    ['horn', { name: 'Horn', where }],
    ['crown', { name: 'Crown', where }]
  ])
  const epic = use({ page: 'E', name: 'Shadow Knight Epic Quest', epic: true })
  const uses: Record<string, QuestItemUse[]> = {
    horn: [use({ page: 'D', name: 'Darkforge Armor Quests', minLevel: 33, leadsTo: epic })],
    crown: [use({ page: 'C', name: 'Cleric Epic Quest', epic: true })]
  }
  const rows = questItemCleanup({ held, usesOf: (k) => uses[k] ?? [], marksOf: () => MARKS })
  assert.deepEqual(rows.map((r) => [r.name, r.tier]), [['Crown', 'epic'], ['Horn', 'epic']])
})

// ---- the live drop note (QuestItemWatcher → questDropNotes.ts) ----

test('a looted epic piece reads "Epic: X - keep" for the epic, linking its page', () => {
  const n = questItemDropNote('Gnoll Fang', [use({ page: 'Ranger_Epic', name: 'Ranger Epic Quest', epic: true }), use({ page: 'L', name: 'Low', minLevel: 5 })], MARKS)
  assert.equal(n?.short, 'Epic: Gnoll Fang - keep')
  assert.equal(n?.quest, 'Ranger Epic Quest and 1 more quest')
  assert.equal(n?.page, 'Ranger_Epic')
  assert.equal(n?.canDelete, false)
})

test('a high-level drop names the level; a low-level one says it can be destroyed', () => {
  const hi = questItemDropNote('Blue Diamond', [use({ name: 'The Deep', minLevel: 55 })], MARKS)
  assert.deepEqual([hi?.short, hi?.quest], ['High level: Blue Diamond - keep', 'The Deep (level 55)'])
  const lo = questItemDropNote('Bat Wing', [use({ name: 'Bat Wing Soup', minLevel: 5 })], MARKS)
  assert.deepEqual([lo?.short, lo?.quest, lo?.canDelete], ['Low level: Bat Wing - can destroy', 'Bat Wing Soup (level 5)', true])
  assert.match(lo?.text ?? '', /^Bat Wing: Low value/)
})

test('a low quest that leads to an epic drops as Epic, and says what it leads to', () => {
  const epic = use({ page: 'Monk_Epic', name: 'Monk Epic Quest', epic: true })
  const n = questItemDropNote('Sash Piece', [use({ name: 'The Lost Circle', minLevel: 15, leadsTo: epic })], MARKS)
  assert.equal(n?.short, 'Epic: Sash Piece - keep')
  assert.equal(n?.quest, 'The Lost Circle (leads to Monk Epic Quest)')
  assert.equal(n?.page, 'Monk_Epic')
})

test('out of era, a Plane of Sky quest and no quest at all each say so; a plain good is no note', () => {
  assert.equal(questItemDropNote('Rune', [use({ name: 'Later', minLevel: 50, outOfEra: true, lock: 'Mar 3' })], MARKS)?.quest, 'Later (Mar 3)')
  assert.equal(questItemDropNote('Essence', [use({ name: 'Sky Trial', sky: true })], MARKS)?.quest, 'Sky Trial (Plane of Sky)')
  const none = questItemDropNote('Odd Rock', [], MARKS)
  assert.deepEqual([none?.short, none?.quest], ['No known quest: Odd Rock - can destroy', ''])
  assert.equal(questItemDropNote('Rations', [use({ minLevel: 5 })], { quest: false, noTrade: false }), null)
})
