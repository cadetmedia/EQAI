// quests/questItemRankData.ts — what the Quest Items tab and the live drop note (QuestItemWatcher) rank an item
// with, built one way for both so a drop's line and the tab's row always agree: the quests that need each item
// (questItemUsesIndex over the window's quest data, the plan and the era) and each item's shown name and QUEST ITEM
// tag. Each is built once per quest data (and plan) and kept, because the watcher asks on every looted quest item.

import { questOutOfEra } from '@shared/questEra'
import { eraNow } from '@shared/eraScope'
import { isEpicQuest, questLockLabel } from '@shared/quests/questBrowse'
import { questCountKey } from '@shared/quests/questEvidence'
import { questItemUsesIndex, type QuestItemUse } from '@shared/quests/questItemCleanup'
import { getPoskyData } from '../../data'
import type { QuestTabData } from './questData'

export interface QuestItemNames {
  /** the data's own spelling of each item, by counting key */
  nameOf: Map<string, string>
  /** the counting keys whose item page carries the QUEST ITEM tag */
  tagged: Set<string>
}

const TAG = /^quest( item)?$/i

const namesCache = new WeakMap<QuestTabData, QuestItemNames>()

/** The data's own spelling of each item and whether its page carries the QUEST ITEM tag, by counting key: the quest
 *  pack (its real name where it has one) and the Plane of Sky lists. */
export function questItemNamesFor(data: QuestTabData): QuestItemNames {
  const kept = namesCache.get(data)
  if (kept !== undefined) return kept
  const nameOf = new Map<string, string>()
  const tagged = new Set<string>()
  for (const q of getPoskyData().quests) for (const it of q.items) nameOf.set(questCountKey(it.name), it.name)
  for (const [name, info] of Object.entries(data.items)) {
    const shown = info.realName === true && info.page !== undefined ? info.page : name
    for (const k of [questCountKey(name), ...(info.page === undefined ? [] : [questCountKey(info.page)])]) {
      if (!nameOf.has(k)) nameOf.set(k, shown)
      if (info.flags?.some((f) => TAG.test(f.trim())) === true) tagged.add(k)
    }
  }
  const out = { nameOf, tagged }
  namesCache.set(data, out)
  return out
}

const usesCache = new WeakMap<QuestTabData, { plan: string; uses: Map<string, QuestItemUse[]> }>()

/** The quests that need each item, by counting key, for this data and plan. */
export function questItemUsesFor(data: QuestTabData, plan: readonly string[]): Map<string, QuestItemUse[]> {
  const planKey = plan.join('\n')
  const kept = usesCache.get(data)
  if (kept?.plan === planKey) return kept.uses
  const now = eraNow()
  const epic = (p: string): boolean => {
    const q = data.byPage.get(p)
    return q !== undefined && isEpicQuest(q, data.details[p])
  }
  const uses = questItemUsesIndex({
    quests: data.quests,
    items: data.items,
    prereqs: (p) => data.details[p]?.prereqQuests,
    isEpic: epic,
    outOfEra: (p) => {
      const q = data.byPage.get(p)
      return q !== undefined && !epic(p) && questOutOfEra(q)
    },
    lock: (p) => questLockLabel(data.byPage.get(p)?.eraTag, now),
    plan,
    sky: getPoskyData().quests,
    fold: questCountKey
  })
  usesCache.set(data, { plan: planKey, uses })
  return uses
}
