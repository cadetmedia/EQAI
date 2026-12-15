// shared/quests/questEpics.ts — THE EPICS TAB's cards (owner, 2026-12-15: "a new section that acts just like
// the plane of sky quests ... each epic its own tracking ... and the mobs that drop what's needed. When someone
// completes a section the app should then tell the user what the next step is, where it is"). Pure.
//
// One card per epic quest page (`isEpicQuest`), from that epic's own graph (built by the caller exactly as the
// quest page builds it, so the card and the page agree): steps done of all, the Next tiles (questNext.ts), and
// what is still to get with its source and zone (questPlan.ts `questStillToGet`), a kill's mob named apart so
// the card can link it. The class epics (`<Class> Epic Quest`) come first, by class; the pages the wiki files
// under the epics that are not a class's weapon quest (Stanos' Head, The Lost Circle, the armour pages) after.

import type { QuestEntry } from '../types'
import type { QuestGraph } from './questGraphTypes'
import { isEpicQuest, questClassSet } from './questBrowse'
import { questNextSteps, type QuestNextTile } from './questNext'
import { questStillToGet } from './questPlan'
import { itemSourceLine } from './questText'
import type { QuestDetailIndex, QuestItemIndex, QuestNpcIndex } from './types'

export interface EpicStillRow {
  key: string
  item: string
  have: number
  need: number
  left: number
  /** "Dropped · a giant spider", "Buy · a merchant": how and from whom */
  source: string
  zone?: string
  /** the mob to kill for it, when the step is a kill */
  npc?: string
}

export interface EpicCard {
  page: string
  name: string
  classes: string[]
  /** a class's own weapon quest (`<Class> Epic Quest`), not a side page */
  main: boolean
  stepsDone: number
  stepsTotal: number
  /** the quest's own root is done */
  done: boolean
  next: QuestNextTile[]
  still: EpicStillRow[]
  rewards: string[]
}

const MAIN = /\bepic quest$/i

/** The epic pages in the catalog: the class epics by class, then the side pages by name. */
export function epicQuests(quests: readonly QuestEntry[], details: QuestDetailIndex): QuestEntry[] {
  const main = (q: QuestEntry): boolean => MAIN.test(q.name.trim())
  return quests
    .filter((q) => isEpicQuest(q, details[q.page]))
    .sort((a, b) => Number(main(b)) - Number(main(a)) || a.name.localeCompare(b.name))
}

/** The card for one epic over its own graph. */
export function epicCard(q: QuestEntry, g: QuestGraph, ctx: { items: QuestItemIndex; npcs: QuestNpcIndex }, maxNext = 3): EpicCard {
  const counted = g.nodes
  const open = (s: string): boolean => s === 'todo' || s === 'ready'
  const rootKey = g.questRoots[q.page]
  const root = rootKey === undefined ? undefined : g.byKey.get(rootKey)
  const stepsDone = counted.filter((n) => !open(n.state)).length
  const done = root !== undefined ? !open(root.state) : counted.length > 0 && stepsDone === counted.length
  const still = questStillToGet(g, [q.page], ctx.items).map((r): EpicStillRow => {
    const n = g.byKey.get(r.node)
    const kill = n?.kind === 'kill' && n.npc !== undefined
    return {
      key: r.key,
      item: r.item,
      have: r.have,
      need: r.need,
      left: r.left,
      source: n === undefined ? r.where : kill ? `Kill · ${n.npc ?? ''}` : itemSourceLine(n, ctx.items),
      ...(r.zone === undefined ? {} : { zone: r.zone }),
      ...(kill && n.npc !== undefined ? { npc: n.npc } : {})
    }
  })
  return {
    page: q.page,
    name: q.name,
    classes: q.classes ?? [],
    main: MAIN.test(q.name.trim()),
    stepsDone,
    stepsTotal: counted.length,
    done,
    next: done ? [] : questNextSteps(g, ctx, maxNext),
    still: done ? [] : still,
    rewards: (q.rewards ?? []).map((r) => r.name)
  }
}

/** The card's one-line progress, "12 / 35 steps" or "Done". */
export function epicProgressLine(c: Pick<EpicCard, 'done' | 'stepsDone' | 'stepsTotal'>): string {
  return c.done ? 'Done' : `${String(c.stepsDone)} / ${String(c.stepsTotal)} steps`
}

export interface EpicHubView {
  /** the class epics shown, in card order */
  main: EpicCard[]
  /** the side pages shown */
  side: EpicCard[]
  /** epics with steps done since the last look, all classes (a step done is news whatever the filter) */
  moved: { card: EpicCard; by: number }[]
  /** steps done since the last look, by page (0 when none or unknown) */
  movedBy: Record<string, number>
}

/**
 * What the hub draws: the cards for the character's classes (or all of them, theirs first; no class known reads as all), split
 * into class epics and side pages, and how far each moved since the `seen` counts of the last visit. While
 * progress is still loading nothing has moved: the zeros of an unread log are no news.
 */
export function epicHubView(
  cards: readonly EpicCard[],
  o: { mine: ReadonlySet<string>; onlyMine: boolean; seen: Readonly<Record<string, number>>; loading: boolean }
): EpicHubView {
  const isMine = (c: EpicCard): boolean => {
    if (o.mine.size === 0) return true
    const set = questClassSet(c.classes)
    return set === null || [...set].some((a) => o.mine.has(a))
  }
  // only mine, or all with mine first (plan F5.1: "the character's classes first")
  const shown = o.onlyMine ? cards.filter(isMine) : [...cards].sort((a, b) => Number(isMine(b)) - Number(isMine(a)))
  const movedBy: Record<string, number> = {}
  const moved: EpicHubView['moved'] = []
  for (const c of cards) {
    const before = o.seen[c.page]
    const by = before === undefined || o.loading ? 0 : Math.max(0, c.stepsDone - before)
    movedBy[c.page] = by
    if (by > 0) moved.push({ card: c, by })
  }
  return { main: shown.filter((c) => c.main), side: shown.filter((c) => !c.main), moved, movedBy }
}
