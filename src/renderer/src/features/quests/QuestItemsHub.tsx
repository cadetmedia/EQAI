// quests/QuestItemsHub.tsx — THE QUEST ITEMS TAB (owner, 2026-12-16: "a tab that looks at every item marked with a
// quest tag in my possession (bank, bags, or dragons horde etc), tells you where it is ... and then ranks them on how
// important they are ... suggest that they can be deleted if low level or out of era ... Prompt people to DL a fresh
// export of their character so they have the most current data").
//
// The Quests view with `scope: 'questitems'` draws this in place of the quest list, so a quest's name opens its full
// page in this tab and "← Quest Items" comes back. The rank and the words are shared/quests/questItemCleanup.ts; this
// file joins the window's data to it: the per-storage counts of the inventory exports (storageSnapshots.ts), the item
// marks (the QUEST ITEM tag, NO TRADE), the quest pack, the Plane of Sky quests, the plan and the era.
//
// THE EXPORT PROMPT is always at the top: the list is only as current as the last `/outputfile inventory`, and a field
// export leaves out the windows that were shut (the Bank, the Dragon's Hoard, the Tradeskill Depot).

import { type JSX, useEffect, useMemo, useState } from 'react'
import {
  Alert,
  AlertTitle,
  Box,
  Chip,
  Link,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography
} from '@mui/material'
import type { CharacterSnap } from '@shared/characterTypes'
import type { ItemMarks } from '@shared/itemKnowledge'
import { HELD_STORAGES, HELD_STORAGE_LABEL, type HeldStorage } from '@shared/outputs/storageSnapshots'
import { INVENTORY_EXPORT_WINDOWS } from '@shared/outputs/heldExport'
import { questOutOfEra } from '@shared/questEra'
import { eraNow } from '@shared/eraScope'
import { isEpicQuest, questLockLabel } from '@shared/quests/questBrowse'
import { questCountKey } from '@shared/quests/questEvidence'
import {
  TIER_LABEL,
  heldByStorage,
  questItemCleanup,
  questItemSummary,
  questItemUsesIndex,
  questItemWhereLine,
  questItemsShown,
  type QuestItemRow,
  type QuestItemUse,
  type QuestItemTier
} from '@shared/quests/questItemCleanup'
import { getPoskyData } from '../../data'
import { fetchItemMarks } from '../../lib/itemMarks'
import { useModule } from '../../lib/useModule'
import { formatAge } from '../../lib/formatDate'
import { useOwnedProgress } from '../posky/ownedProgress'
import { rebaselineInstant } from '../inventory/countSource'
import type { QuestTabData } from './questData'
import type { QuestLinks } from './questPlaces'
import type { QuestTabProgress } from './questProgressSeam'

type Show = 'all' | 'keep' | 'delete'

/** an export older than this is called stale */
const STALE_MS = 12 * 60 * 60 * 1000

const TIER_COLOR: Record<QuestItemTier, 'secondary' | 'primary' | 'success' | 'default' | 'warning' | 'error' | 'info'> = {
  epic: 'secondary',
  plan: 'primary',
  high: 'success',
  mid: 'default',
  low: 'warning',
  outOfEra: 'error',
  unknown: 'info'
}

/** The item marks for the held names, fetched in one ask (lib/itemMarks.ts batches and caches). */
function useMarks(names: readonly string[]): Record<string, ItemMarks> | null {
  const [marks, setMarks] = useState<Record<string, ItemMarks> | null>(null)
  const ask = names.join('\n')
  useEffect(() => {
    let alive = true
    if (ask === '') {
      setMarks({})
      return
    }
    fetchItemMarks(ask.split('\n')).then(
      (m) => alive && setMarks(m),
      () => alive && setMarks({})
    )
    return () => {
      alive = false
    }
  }, [ask])
  return marks
}

interface Ranked {
  rows: QuestItemRow[]
  loading: boolean
  exportAt?: number
  hasExport: boolean
}

const TAG = /^quest( item)?$/i

/** The data's own spelling of each item and whether its page carries the QUEST ITEM tag, by counting key: the quest
 *  pack (its real name where it has one) and the Plane of Sky lists. */
function useItemNames(data: QuestTabData): { nameOf: Map<string, string>; tagged: Set<string> } {
  return useMemo(() => {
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
    return { nameOf, tagged }
  }, [data.items])
}

/** The quests that need each item (questItemUsesIndex over the window's data, the plan and the era). */
function useUses(data: QuestTabData, plan: readonly string[]): Map<string, QuestItemUse[]> {
  return useMemo(() => {
    const now = eraNow()
    const epic = (p: string): boolean => {
      const q = data.byPage.get(p)
      return q !== undefined && isEpicQuest(q, data.details[p])
    }
    return questItemUsesIndex({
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
  }, [data, plan])
}

function useRankedItems(data: QuestTabData, prog: QuestTabProgress): Ranked {
  const [owned] = useOwnedProgress()
  const storages = owned?.inventoryStorages
  const charLevel = useModule<CharacterSnap>('character')?.level?.level
  const held = useMemo(() => heldByStorage(storages, questCountKey), [storages])
  const { nameOf, tagged } = useItemNames(data)
  const names = useMemo(() => [...held.entries()].map(([k, h]) => nameOf.get(k) ?? h.name).sort(), [held, nameOf])
  const marks = useMarks(names)
  const uses = useUses(data, prog.progress.plan)
  const rows = useMemo(() => {
    if (marks === null) return []
    const byKey = new Map(Object.entries(marks).map(([n, m]) => [questCountKey(n), m]))
    return questItemCleanup({
      held,
      usesOf: (k) => uses.get(k) ?? [],
      marksOf: (k) => {
        const m = byKey.get(k)
        return { tagged: tagged.has(k), quest: m?.quest ?? false, noTrade: m === undefined ? false : m.noTrade || m.lore }
      },
      nameOf: (k) => nameOf.get(k),
      ...(charLevel === undefined ? {} : { charLevel })
    })
  }, [marks, held, uses, tagged, nameOf, charLevel])
  const exportAt = rebaselineInstant(owned?.inventorySource) ?? undefined
  return { rows, loading: marks === null, hasExport: storages !== undefined && held.size > 0, ...(exportAt === undefined ? {} : { exportAt }) }
}

function ExportPrompt({ at, has }: { at?: number; has: boolean }): JSX.Element {
  const age = at === undefined ? null : Date.now() - at
  const stale = age === null || age > STALE_MS
  return (
    <Alert severity={has && !stale ? 'info' : 'warning'} data-testid="quest-items-export" data-state={has ? (stale ? 'stale' : 'fresh') : 'none'}>
      <AlertTitle>{has ? (stale ? 'Your inventory export is out of date' : 'Keep your export fresh') : 'No inventory export yet'}</AlertTitle>
      This list is only as current as your last export. Open {INVENTORY_EXPORT_WINDOWS} in game, then type{' '}
      <Box component="code" sx={{ px: 0.5, borderRadius: 0.5, bgcolor: 'action.hover' }}>
        /outputfile inventory
      </Box>{' '}
      to save a fresh one; the app reads it within seconds.
      {at !== undefined && <> Last export: {formatAge(at)}.</>}
    </Alert>
  )
}

function UsesCell({ r, links }: { r: QuestItemRow; links: QuestLinks }): JSX.Element {
  const shown = r.uses.slice(0, 3)
  return (
    <>
      {shown.map((u, i) => (
        <span key={u.page}>
          {i > 0 && ', '}
          {u.sky === true ? (
            u.name
          ) : (
            <Link component="button" variant="body2" underline="hover" onClick={() => links.onOpenQuest(u.page)} sx={{ verticalAlign: 'baseline', textAlign: 'left' }}>
              {u.name}
            </Link>
          )}
          {u.minLevel !== undefined && (
            <Box component="span" sx={{ color: 'text.secondary' }}>
              {' '}
              (L{u.minLevel})
            </Box>
          )}
        </span>
      ))}
      {r.uses.length > shown.length && <Box component="span" sx={{ color: 'text.secondary' }}>{` +${String(r.uses.length - shown.length)} more`}</Box>}
      {r.uses.length === 0 && <Box component="span" sx={{ color: 'text.secondary' }}>None known</Box>}
    </>
  )
}

function ItemsTable({ rows, links }: { rows: readonly QuestItemRow[]; links: QuestLinks }): JSX.Element {
  return (
    <Table size="small" data-testid="quest-items-table">
      <TableHead>
        <TableRow>
          <TableCell>#</TableCell>
          <TableCell>Item</TableCell>
          <TableCell>Rank</TableCell>
          <TableCell>Where</TableCell>
          <TableCell>Needed by</TableCell>
          <TableCell>Advice</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((r, i) => (
          <TableRow key={r.key} data-testid="quest-items-row" data-tier={r.tier} data-delete={r.canDelete ? '1' : '0'}>
            <TableCell sx={{ color: 'text.secondary' }}>{i + 1}</TableCell>
            <TableCell>
              <Link component="button" variant="body2" underline="hover" onClick={() => links.onOpenItem(r.name)} sx={{ textAlign: 'left' }}>
                {r.name}
              </Link>
              {r.total > 1 && <Box component="span" sx={{ color: 'text.secondary' }}>{` ×${String(r.total)}`}</Box>}
              {r.noTrade && (
                <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>
                  No Trade / Lore: cannot be bought or traded back
                </Typography>
              )}
            </TableCell>
            <TableCell>
              <Chip size="small" color={TIER_COLOR[r.tier]} variant={r.tier === 'mid' ? 'outlined' : 'filled'} label={TIER_LABEL[r.tier]} />
            </TableCell>
            <TableCell sx={{ whiteSpace: 'nowrap' }}>{questItemWhereLine(r.where)}</TableCell>
            <TableCell>
              <UsesCell r={r} links={links} />
            </TableCell>
            <TableCell sx={{ color: r.canDelete ? 'warning.main' : 'text.primary', maxWidth: 380 }}>
              {r.canDelete && <strong>Can delete. </strong>}
              {r.reason}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export interface QuestItemsHubProps {
  data: QuestTabData
  prog: QuestTabProgress
  links: QuestLinks
}

export function QuestItemsHub({ data, prog, links }: QuestItemsHubProps): JSX.Element {
  const { rows, loading, exportAt, hasExport } = useRankedItems(data, prog)
  const [show, setShow] = useState<Show>('all')
  const [storage, setStorage] = useState<HeldStorage | 'any'>('any')
  const shown = useMemo(() => questItemsShown(rows, show, storage), [rows, show, storage])
  const sum = useMemo(() => questItemSummary(rows), [rows])
  return (
    <Stack spacing={2} data-testid="quest-items-hub">
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography variant="h5">Quest Items</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', flex: 1, minWidth: 240 }}>
          Every quest item you hold, where it is, and how much it matters: epics first, then your plan, then by the level of the
          quests that need it. Low-level and out-of-era leftovers are marked as safe to destroy.
        </Typography>
      </Stack>
      <ExportPrompt has={hasExport} {...(exportAt === undefined ? {} : { at: exportAt })} />
      {hasExport && !loading && (
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
          <Typography variant="body2" data-testid="quest-items-summary">
            {sum.total} quest items · {sum.byTier.epic} for epics · <Box component="span" sx={{ color: 'warning.main' }}>{sum.canDelete} you could delete</Box>
          </Typography>
          <Box sx={{ flex: 1 }} />
          <ToggleButtonGroup size="small" exclusive value={show} onChange={(_e, v: Show | null) => v !== null && setShow(v)}>
            <ToggleButton value="all" data-testid="quest-items-all">
              All
            </ToggleButton>
            <ToggleButton value="keep" data-testid="quest-items-keep">
              Keep
            </ToggleButton>
            <ToggleButton value="delete" data-testid="quest-items-delete">
              Can delete
            </ToggleButton>
          </ToggleButtonGroup>
          <TextField select size="small" label="Where" value={storage} onChange={(e) => setStorage(e.target.value as HeldStorage | 'any')} sx={{ minWidth: 180 }}>
            <MenuItem value="any">Anywhere</MenuItem>
            {HELD_STORAGES.map((s) => (
              <MenuItem key={s} value={s}>
                {HELD_STORAGE_LABEL[s]}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      )}
      {loading && hasExport && <Typography variant="body2">Reading your items…</Typography>}
      {hasExport && !loading && shown.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          No quest items here.
        </Typography>
      )}
      {shown.length > 0 && <ItemsTable rows={shown} links={links} />}
    </Stack>
  )
}

/** The hub's name in the tab's trail and on its "← Quest Items" button. */
export const QUEST_ITEMS_HUB_LABEL = 'Quest Items'
