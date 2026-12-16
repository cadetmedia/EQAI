// quests/questDropNotes.ts — THE LIVE QUEST ITEM DROP NOTE (owner, 2026-12-16: "this will read the live log now and let
// me know when a quest item drops if they are for an epic or high level quest or if they should/could be deleted").
//
// QuestItemWatcher hands each fresh loot here that its plan and epic warnings did not speak about. When the item is a
// quest item (the Quest Items tab's own rule, shared/quests/questItemCleanup.ts `isQuestItem`), it is ranked exactly as
// the tab ranks it (the same quest lookups: questItemRankData.ts) and one Event log line is written:
//   Epic: Gnoll Fang - keep                for Ranger Epic Quest
//   High level: Blue Diamond - keep        for X (level 55)
//   Low level: Bat Wing - can destroy      for Bat Wing Soup (level 5)
// A keep line for an epic, high level or plan item also fires the "Quest item: keep" alert (its banner; silent unless
// the player gave it a sound). A can-destroy line is the Event log's only, in grey: worth reading, not worth a banner.
// The "Quest item: keep" alert's switch in the Alerts tab turns the notes off with the rest of the quest item warning.

import { questItemAlertFor, questItemLogEntry } from '@shared/quests/questItemLog'
import { questItemDropNote, type QuestItemDropNote, type QuestItemTier } from '@shared/quests/questItemCleanup'
import { questCountKey } from '@shared/quests/questEvidence'
import type { ItemMarks } from '@shared/itemKnowledge'
import { fetchItemMarks } from '../../lib/itemMarks'
import { currentDefs, fireAppSignal } from '../alerts/player'
import type { QuestTabData } from './questData'
import { questItemNamesFor, questItemUsesFor } from './questItemRankData'
import { writeQuestItemLine } from './questItemLogStore'

/** The tiers whose keep line also raises the banner. */
const LOUD: ReadonlySet<QuestItemTier> = new Set(['epic', 'plan', 'high'])

/** A can-destroy line's colour: muted, the feed's own secondary text. */
const DESTROY_COLOR = '#9e9e9e'

export interface DropContext {
  data: QuestTabData
  plan: readonly string[]
  charLevel?: number
  /** `name|server` the lines belong to */
  who: string | undefined
}

let seq = 0

function write(note: QuestItemDropNote, item: string, who: string | undefined): void {
  const alert = questItemAlertFor(currentDefs(), 'questItemKeep')
  if (alert === null) return
  const entry = questItemLogEntry({ signal: 'questItemKeep', short: note.short, quest: note.quest, ...(note.page === undefined ? {} : { page: note.page }) }, alert, Date.now(), seq++)
  writeQuestItemLine(note.canDelete ? { ...entry, color: DESTROY_COLOR } : entry, who)
  if (!note.canDelete && LOUD.has(note.tier)) fireAppSignal('questItemKeep', note.text, { item, quest: note.quest, have: '', need: '' })
}

/** Rank each looted item and write its line. The item marks (NO TRADE, the quest link) are asked of main first. */
export async function noteQuestDrops(items: readonly string[], ctx: DropContext): Promise<void> {
  if (items.length === 0 || questItemAlertFor(currentDefs(), 'questItemKeep') === null) return
  const { nameOf, tagged } = questItemNamesFor(ctx.data)
  const uses = questItemUsesFor(ctx.data, ctx.plan)
  const marks: Record<string, ItemMarks> = await fetchItemMarks([...items]).catch(() => ({}))
  for (const item of items) {
    const key = questCountKey(item)
    const m = marks[item] as ItemMarks | undefined
    const noTrade = m !== undefined && (m.noTrade || m.lore)
    const note = questItemDropNote(nameOf.get(key) ?? item, uses.get(key) ?? [], { tagged: tagged.has(key), quest: m?.quest ?? false, noTrade }, ctx.charLevel)
    if (note !== null) write(note, item, ctx.who)
  }
}
