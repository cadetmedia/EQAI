// shared/quests/questItemCleanup.ts — THE QUEST ITEMS TAB: every quest item the character holds, where it is, and how
// much it matters (owner, 2026-12-16: "a tab that looks at every item marked with a quest tag in my possession (bank,
// bags, or dragons horde etc), tells you where it is ... and then ranks them on how important they are ... if they are
// part of any epic quest or high level quest they should be ranked higher than if they are for a low level quest ...
// suggest that they can be deleted if low level or out of era"). Pure (tests/questItemCleanup.test.mts).
//
// WHICH ITEMS. A held item (any storage the exports keep: storageSnapshots.ts) is listed when
//   - its item page carries the QUEST ITEM tag (the pack's `flags`), or
//   - an epic, a Plane of Sky quest or a quest in the plan needs it, or
//   - a quest needs it (the pack's `usedBy`) and it is NO DROP / NO TRADE / LORE, or the item data links it to a
//     quest and it is no-trade.
// A plain tradeable good a low-level quest happens to name (Rations, Water Flasks, Bone Chips) is a commodity, not a
// quest item: listing it would advise destroying the player's food. A quest's REWARD is not a quest item by that
// alone: the finished epic in your bags is not something a quest still wants.
//
// THE RANK, strongest reason first (one tier per item, the score orders within a tier):
//   1. epic     an epic quest needs it (`isEpicQuest`): never suggested for deletion, whatever its era or level.
//   2. plan     a quest in the Quests tab's plan needs it: you said you are doing that quest.
//   3. high     its highest in-era quest is level 46 or more, or a Plane of Sky quest needs it.
//   4. mid      level 30 to 45, or a quest that states no level.
//   5. low      under level 30, or 20+ levels under the character: DELETE suggested.
//   6. outOfEra every quest that needs it is out of era on this server (not out yet, or a release left out):
//               DELETE suggested, unless you are saving it for that expansion.
//   7. unknown  tagged QUEST ITEM but no quest in the app's data needs it: DELETE suggested, check first.
// The score inside a tier: an item the epic (or the plan's quest) needs itself first, then the level, then how many
// quests need it.
//
// A QUEST COUNTS AS WHAT IT LEADS TO (owner, 2026-12-16: "did you check to see if any of the lower level quests were
// tied to any epic or high level quest as a sub/pre quest?"). A quest that is another's prerequisite (`prereqQuests`),
// or whose reward is the only way to get an item another quest needs (the graph's sub-quest rule, questTemplate.ts
// `rewardQuestOf`), leads to it, at any depth. Its items rank as the most important quest it leads to when that one
// matters more: the Monk sash quests' items rank Epic, a level 20 quest feeding a level 55 one ranks High. Its own era
// still decides "out of era": a step you cannot do now is no step toward anything.

import { HELD_STORAGES, HELD_STORAGE_LABEL, type HeldStorage, type StorageSnapshots } from '../outputs/storageSnapshots'

export type QuestItemTier = 'epic' | 'plan' | 'high' | 'mid' | 'low' | 'outOfEra' | 'unknown'

/** One quest that needs the item, as the caller resolved it from the catalog. */
export interface QuestItemUse {
  page: string
  name: string
  minLevel?: number
  epic: boolean
  /** a Plane of Sky quest (no catalog level: Sky is the endgame of the era, ranked high) */
  sky?: boolean
  /** out of era on this server (`questOutOfEra`) */
  outOfEra: boolean
  /** "Dec 8" when it opens with a dated expansion, else "Out of era" (questLockLabel) */
  lock?: string
  inPlan: boolean
  /** the most important quest this one leads to (it is that quest's prerequisite, or its reward is an item that
   *  quest needs, at any depth): ranked as that quest when it matters more (The Lost Circle → Monk Epic Quest) */
  leadsTo?: QuestItemUse
  /** set by `effectiveUse`: this use ranks as its `leadsTo` */
  lifted?: true
}

export interface QuestItemWhere {
  storage: HeldStorage
  label: string
  count: number
}

export interface QuestItemRow {
  key: string
  name: string
  total: number
  where: QuestItemWhere[]
  uses: QuestItemUse[]
  tier: QuestItemTier
  score: number
  /** the highest level among the in-era quests that need it */
  level?: number
  /** the row suggests the item can be destroyed */
  canDelete: boolean
  /** why, in the player's words */
  reason: string
  /** NO TRADE / LORE: once destroyed it cannot be bought or traded back */
  noTrade: boolean
}

/** What the caller knows of one held item name (the item marks and the quest pack's flags). */
export interface QuestItemMarks {
  /** the item page carries the QUEST ITEM tag (the pack's `flags`: Quest, Quest Item) */
  tagged?: boolean
  /** the item data ties it to a quest in any way (ItemMarks.quest: the tag OR a related-quest link) */
  quest: boolean
  /** NO DROP / NO TRADE / LORE: no commodity, and once destroyed it cannot be bought or traded back */
  noTrade: boolean
}

export const HIGH_LEVEL = 46
export const LOW_LEVEL = 30
/** a quest this many levels under the character is one it has outgrown */
export const OUTLEVELED_BY = 20

export const TIER_LABEL: Record<QuestItemTier, string> = {
  epic: 'Epic',
  plan: 'In your plan',
  high: 'High level',
  mid: 'Mid level',
  low: 'Low level',
  outOfEra: 'Out of era',
  unknown: 'No known quest'
}

const TIER_ORDER: readonly QuestItemTier[] = ['epic', 'plan', 'high', 'mid', 'low', 'outOfEra', 'unknown']

/** Each item's copies by storage, under the caller's counting key, with the first spelling seen as its name. */
export function heldByStorage(s: StorageSnapshots | undefined, fold: (name: string) => string): Map<string, { name: string; where: QuestItemWhere[] }> {
  const out = new Map<string, { name: string; where: QuestItemWhere[] }>()
  if (s === undefined) return out
  for (const storage of HELD_STORAGES) {
    const snap = s[storage]
    if (snap === undefined) continue
    for (const [name, n] of Object.entries(snap.counts)) {
      if (n <= 0) continue
      const key = fold(name)
      const row = out.get(key) ?? { name: name.replace(/ \+\d+$/, ''), where: [] }
      const same = row.where.find((w) => w.storage === storage)
      if (same) same.count += n
      else row.where.push({ storage, label: HELD_STORAGE_LABEL[storage], count: n })
      out.set(key, row)
    }
  }
  return out
}

/** above any level score (levels stay under 1,000 x 10) */
const DIRECT_BONUS = 100_000

const levelOf = (u: QuestItemUse): number | undefined => (u.sky === true ? HIGH_LEVEL : u.minLevel)

/** The use as it ranks: lifted to the quest it leads to when that one matters more (its own era kept). */
export function effectiveUse(u: QuestItemUse): QuestItemUse {
  const top = u.leadsTo
  if (top === undefined || weight(top) <= weight(u)) return u
  const lvl = Math.max(levelOf(u) ?? 0, top.outOfEra ? 0 : (levelOf(top) ?? 0))
  return { ...u, lifted: true, epic: u.epic || top.epic, inPlan: u.inPlan || top.inPlan, ...(top.sky === true ? { sky: true } : {}), ...(lvl > 0 ? { minLevel: lvl } : {}) }
}

function plural(n: number, one: string): string {
  return `${String(n)} ${one}${n === 1 ? '' : 's'}`
}

/** "The Lost Circle (leads to Monk Epic Quest)" when it is ranked as what it leads to. */
function useLabel(u: QuestItemUse): string {
  return u.lifted === true && u.leadsTo !== undefined ? `${u.name} (leads to ${u.leadsTo.name})` : u.name
}

function questList(uses: readonly QuestItemUse[]): string {
  const names = uses.slice(0, 2).map(useLabel)
  return names.join(', ') + (uses.length > 2 ? ` and ${plural(uses.length - 2, 'more quest')}` : '')
}

type Rank = Pick<QuestItemRow, 'tier' | 'score' | 'level' | 'canDelete' | 'reason'>

const UNKNOWN_TAGGED = 'Tagged as a quest item, but no quest in the app’s data needs it. Probably safe to destroy: check its item page first.'

/** The reasons that settle the rank before levels: an epic, the plan, no quest at all, every quest out of era. */
function settledRank(uses: readonly QuestItemUse[], inEra: readonly QuestItemUse[], marks: QuestItemMarks, base: Pick<Rank, 'score' | 'level'>): Rank | null {
  const epics = uses.filter((u) => u.epic)
  if (epics.length > 0) return { tier: 'epic', ...base, canDelete: false, reason: `Keep: ${questList(epics)} needs it.` }
  const planned = uses.filter((u) => u.inPlan)
  if (planned.length > 0) return { tier: 'plan', ...base, canDelete: false, reason: `Keep: ${questList(planned)} is in your plan.` }
  if (uses.length === 0) return { tier: 'unknown', score: 0, canDelete: true, reason: marks.quest ? UNKNOWN_TAGGED : 'No quest in the app’s data needs it.' }
  if (inEra.length > 0) return null
  const lock = uses.find((u) => u.lock !== undefined && u.lock !== 'Out of era')?.lock
  const when = lock === undefined ? 'is out of era on this server' : `opens with its expansion on ${lock}`
  return { tier: 'outOfEra', score: base.score, canDelete: true, reason: `Every quest that needs it ${when} (${questList(uses)}). Safe to destroy unless you are saving it for then.` }
}

/** The rank by the highest in-era quest level, the Plane of Sky and the character's own level. */
function levelRank(inEra: readonly QuestItemUse[], base: { score: number; level?: number }, charLevel?: number): Rank {
  const { level } = base
  const list = questList(inEra)
  const sky = inEra.some((u) => u.sky === true)
  if (sky || (level !== undefined && level >= HIGH_LEVEL)) {
    return { tier: 'high', ...base, canDelete: false, reason: `Keep: ${sky ? 'a Plane of Sky quest' : `a level ${String(level)} quest`} needs it (${list}).` }
  }
  if (level === undefined) return { tier: 'mid', ...base, canDelete: false, reason: `A quest with no stated level needs it (${list}).` }
  const under = charLevel === undefined ? 0 : charLevel - level
  if (level < LOW_LEVEL || under >= OUTLEVELED_BY) {
    const why = under >= OUTLEVELED_BY ? `a level ${String(level)} quest, ${String(under)} levels under you` : `only a level ${String(level)} quest`
    return { tier: 'low', ...base, canDelete: true, reason: `Low value: ${why} needs it (${list}). Safe to destroy unless you mean to do it.` }
  }
  return { tier: 'mid', ...base, canDelete: false, reason: `A level ${String(level)} quest needs it (${list}).` }
}

/** The tier, the deletion advice and the words for one item. */
export function rankQuestItem(own: readonly QuestItemUse[], marks: QuestItemMarks, charLevel?: number): Rank {
  const uses = own.map(effectiveUse)
  const inEra = uses.filter((u) => !u.outOfEra)
  const levels = inEra.map(levelOf).filter((l): l is number => l !== undefined)
  const level = levels.length === 0 ? undefined : Math.max(...levels)
  // an item the epic or the plan needs ITSELF sorts above one a quest leading there needs (owner, 2026-12-16: "Direct
  // epic items first"); the epics state no level, so without it their own pieces sorted last in the Epic tier
  const direct = own.some((u) => u.epic || u.inPlan) ? DIRECT_BONUS : 0
  const base = { score: direct + (level ?? 0) * 10 + Math.min(uses.length, 9), ...(level === undefined ? {} : { level }) }
  return settledRank(uses, inEra, marks, base) ?? levelRank(inEra, base, charLevel)
}

function weight(u: QuestItemUse): number {
  return (u.epic ? 2000 : 0) + (u.inPlan ? 1000 : 0) + (u.outOfEra ? 0 : 500) + (levelOf(u) ?? 0)
}
const byWeight = (a: QuestItemUse, b: QuestItemUse): number => weight(effectiveUse(b)) - weight(effectiveUse(a)) || a.name.localeCompare(b.name)

/** Is the held item a quest item (the header's WHICH ITEMS)? */
export function isQuestItem(uses: readonly QuestItemUse[], marks: QuestItemMarks): boolean {
  if (marks.tagged === true) return true
  if (uses.some((u) => u.epic || u.sky === true || u.inPlan)) return true
  return marks.noTrade && (uses.length > 0 || marks.quest)
}

export interface QuestItemCleanupInput {
  held: ReadonlyMap<string, { name: string; where: QuestItemWhere[] }>
  /** the quests that need an item, by counting key (empty when none) */
  usesOf: (key: string) => QuestItemUse[]
  /** the item marks by counting key, for the names the item data knows */
  marksOf: (key: string) => QuestItemMarks | undefined
  charLevel?: number
  /** the name to show for a counting key (the export's own spelling is folded away), when the data knows one */
  nameOf?: (key: string) => string | undefined
}

/** Every held quest item, ranked: tier order, then score, then name. */
export function questItemCleanup(i: QuestItemCleanupInput): QuestItemRow[] {
  const rows: QuestItemRow[] = []
  for (const [key, h] of i.held) {
    // the quests that matter most first: epics, the plan, then by level (the row and its reason name them in order)
    const uses = [...i.usesOf(key)].sort(byWeight)
    const marks = i.marksOf(key) ?? { quest: false, noTrade: false }
    if (!isQuestItem(uses, marks)) continue
    const total = h.where.reduce((s, w) => s + w.count, 0)
    const where = [...h.where].sort((a, b) => b.count - a.count)
    rows.push({ key, name: i.nameOf?.(key) ?? h.name, total, where, uses, ...rankQuestItem(uses, marks, i.charLevel), noTrade: marks.noTrade })
  }
  return rows.sort((a, b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier) || b.score - a.score || a.name.localeCompare(b.name))
}

// ---- a live drop (owner, 2026-12-16: "let me know when a quest item drops if they are for an epic or high level
// quest or if they should/could be deleted") ---------------------------------------------------------------------

/** One looted quest item, ranked as the tab ranks it, in the words of an Event log line. */
export interface QuestItemDropNote {
  tier: QuestItemTier
  canDelete: boolean
  /** the line: "Epic: Gnoll Fang - keep", "Low level: Bat Wing - can destroy" */
  short: string
  /** what it is for, shown after "for": "Ranger Epic Quest", "Bat Wing Soup (level 5) and 1 more"; '' for none */
  quest: string
  /** the full reason, the tab's own words, for the alert's history */
  text: string
  /** an epic's quest page, for the line's link */
  page?: string
}

/** "Bat Wing Soup (level 5)", "The Lost Circle (leads to Monk Epic Quest)", "X (opens Dec 8)". */
function dropQuestName(u: QuestItemUse): string {
  if (u.lifted === true && u.leadsTo !== undefined) return `${u.name} (leads to ${u.leadsTo.name})`
  if (u.outOfEra) return `${u.name} (${u.lock ?? 'Out of era'})`
  if (u.sky === true) return `${u.name} (Plane of Sky)`
  const lvl = levelOf(u)
  return u.epic || lvl === undefined ? u.name : `${u.name} (level ${String(lvl)})`
}

/** The note for one looted item, or null when it is not a quest item (a plain good a quest happens to name). */
export function questItemDropNote(name: string, own: readonly QuestItemUse[], marks: QuestItemMarks, charLevel?: number): QuestItemDropNote | null {
  const uses = [...own].sort(byWeight)
  if (!isQuestItem(uses, marks)) return null
  const r = rankQuestItem(uses, marks, charLevel)
  const top = uses[0] === undefined ? undefined : effectiveUse(uses[0])
  const more = uses.length > 1 ? ` and ${plural(uses.length - 1, 'more quest')}` : ''
  const epicPage = top?.epic === true ? (top.lifted === true && top.leadsTo !== undefined ? top.leadsTo.page : top.page) : undefined
  return {
    tier: r.tier,
    canDelete: r.canDelete,
    short: `${TIER_LABEL[r.tier]}: ${name} - ${r.canDelete ? 'can destroy' : 'keep'}`,
    quest: top === undefined ? '' : dropQuestName(top) + more,
    text: `${name}: ${r.reason}`,
    ...(epicPage === undefined ? {} : { page: epicPage })
  }
}

/** "Bank 2 · Dragon's Hoard 1". */
export function questItemWhereLine(where: readonly QuestItemWhere[]): string {
  return where.map((w) => `${w.label} ${String(w.count)}`).join(' · ')
}

export interface QuestItemSummary {
  total: number
  canDelete: number
  byTier: Record<QuestItemTier, number>
}

export function questItemSummary(rows: readonly QuestItemRow[]): QuestItemSummary {
  const byTier = Object.fromEntries(TIER_ORDER.map((t) => [t, 0])) as Record<QuestItemTier, number>
  for (const r of rows) byTier[r.tier] += 1
  return { total: rows.length, canDelete: rows.filter((r) => r.canDelete).length, byTier }
}

/** The rows a filter keeps: every row, the ones to keep, or the deletion suggestions. */
export function questItemsShown(rows: readonly QuestItemRow[], show: 'all' | 'keep' | 'delete', storage: HeldStorage | 'any' = 'any'): QuestItemRow[] {
  return rows.filter((r) => (show === 'all' || (show === 'delete') === r.canDelete) && (storage === 'any' || r.where.some((w) => w.storage === storage)))
}

export { TIER_ORDER as QUEST_ITEM_TIERS }

/** What the uses index reads: the quest catalog and pack, the Sky quests, the plan, and the era answers. */
export interface QuestItemUsesInput {
  quests: readonly { page: string; name: string; minLevel?: number; eraTag?: string; startZone?: string }[]
  /** the hydrated pack's items (`usedBy` filled), keyed by the quest's words */
  items: Readonly<Record<string, { usedBy?: string[]; page?: string; sources?: readonly { kind: string; from?: string }[] }>>
  /** the quests a quest needs first (`QuestDetail.prereqQuests`) */
  prereqs: (page: string) => readonly string[] | undefined
  isEpic: (page: string) => boolean
  outOfEra: (page: string) => boolean
  lock: (page: string) => string
  plan: readonly string[]
  sky: readonly { name: string; items: readonly { name: string }[] }[]
  fold: (name: string) => string
}

/** The quests that need each item, by counting key: the pack's `usedBy` (under the quest's words and the item's page
 *  name both) and the Plane of Sky quests' item lists. */
export function questItemUsesIndex(i: QuestItemUsesInput): Map<string, QuestItemUse[]> {
  const byPage = new Map(i.quests.map((q) => [q.page, q]))
  const plan = new Set(i.plan)
  const own = (page: string): QuestItemUse | undefined => {
    const q = byPage.get(page)
    if (q === undefined) return undefined
    return { page, name: q.name, ...(q.minLevel === undefined ? {} : { minLevel: q.minLevel }), epic: i.isEpic(page), outOfEra: i.outOfEra(page), lock: i.lock(page), inPlan: plan.has(page) }
  }
  const leadsTo = questLeadsTo(i, own)
  const out = new Map<string, QuestItemUse[]>()
  const add = (key: string, u: QuestItemUse): void => {
    const list = out.get(key) ?? []
    if (!list.some((x) => x.page === u.page)) list.push(u)
    out.set(key, list)
  }
  for (const [name, info] of Object.entries(i.items)) {
    const keys = new Set([i.fold(name), ...(info.page === undefined ? [] : [i.fold(info.page)])])
    for (const page of info.usedBy ?? []) {
      const base = own(page)
      if (base === undefined) continue
      const top = leadsTo(page)
      const use = top === undefined ? base : { ...base, leadsTo: top }
      for (const k of keys) add(k, use)
    }
  }
  for (const q of i.sky) {
    for (const it of q.items) add(i.fold(it.name), { page: q.name, name: q.name, epic: false, sky: true, outOfEra: false, inPlan: false })
  }
  return out
}

/** Which quests each quest leads to: its prerequisite of, and the quests needing an item only its reward gives. */
function feedsOf(i: QuestItemUsesInput): Map<string, Set<string>> {
  const feeds = new Map<string, Set<string>>()
  const link = (from: string, to: string): void => {
    if (from === to) return
    const set = feeds.get(from) ?? new Set<string>()
    set.add(to)
    feeds.set(from, set)
  }
  for (const q of i.quests) for (const p of i.prereqs(q.page) ?? []) link(p, q.page)
  for (const info of Object.values(i.items)) {
    const src = info.sources ?? []
    // the item's only way in is a quest's reward (a second kind of source makes it no sub-quest: questItemKinds)
    if (src.length === 0 || !src.every((s) => s.kind === 'questReward')) continue
    const givers = src.flatMap((x) => (x.from === undefined ? [] : [x.from]))
    for (const to of info.usedBy ?? []) givers.forEach((from) => link(from, to))
  }
  return feeds
}

/** The most important quest each quest leads to, at any depth (cycles stop), when it matters more than the quest. */
function questLeadsTo(i: QuestItemUsesInput, own: (page: string) => QuestItemUse | undefined): (page: string) => QuestItemUse | undefined {
  const feeds = feedsOf(i)
  const memo = new Map<string, QuestItemUse | null>()
  const best = (page: string, seen: Set<string>): QuestItemUse | null => {
    const hit = memo.get(page)
    if (hit !== undefined) return hit
    let top: QuestItemUse | null = null
    for (const to of feeds.get(page) ?? []) {
      if (seen.has(to)) continue
      const next = new Set(seen).add(to)
      for (const c of [own(to), best(to, next)]) if (c != null && (top === null || weight(c) > weight(top))) top = c
    }
    // kept for every page: a cycle can only shorten what a page reaches, never invent a quest it does not lead to
    memo.set(page, top)
    return top
  }
  return (page) => {
    const self = own(page)
    const top = best(page, new Set([page]))
    return top !== null && self !== undefined && weight(top) > weight(self) ? top : undefined
  }
}
