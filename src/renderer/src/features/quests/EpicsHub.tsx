// quests/EpicsHub.tsx — THE EPICS TAB's landing page (owner, 2026-12-15: "a new tab on the sidebar ... like
// they have to Sky and when go into that you will be taken to the page with all the quest tracking options").
//
// Drawn the way the Plane of Sky tab draws its quests (posky/QuestAccordion.tsx): one row per epic that says how
// far along it is at a glance, opened to the next steps (what, where, the loc to copy) and every item still to
// get with who drops it and in which zone. "Open tracker" opens the epic's full quest page in this tab, the
// Quests tab's own page with its graph, ticks, plan and side panel; Back returns here.
//
// THE CARDS COME FROM THE EPIC'S OWN GRAPH (shared/quests/questEpics.ts), built exactly as its quest page builds
// it, over the same progress and log evidence: what this row says and what the page says cannot disagree.
//
// A STEP DONE SINCE THE LAST LOOK (owner: "When someone completes a section the app should then tell the user
// what the next step is, where it is"): the hub keeps each epic's steps-done count from the last visit
// (machine-local, `eq.epics.seen`); an epic that moved on since says so at the top, with its next step and
// where, and its row is marked until the next visit.

import { type JSX, type MouseEvent, useEffect, useMemo, useState } from 'react'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  LinearProgress,
  Link,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Typography
} from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import type { ClassAbbr } from '@shared/classCombo'
import { buildQuestGraph } from '@shared/quests/questGraph'
import { questCountKey } from '@shared/quests/questEvidence'
import { readQuestGraphState } from '@shared/quests/questGraphView'
import { epicCard, epicHubView, epicProgressLine, epicQuests, type EpicCard, type EpicStillRow } from '@shared/quests/questEpics'
import type { QuestNextTile } from '@shared/quests/questNext'
import type { QuestTabData } from './questData'
import type { QuestLinks } from './questPlaces'
import type { QuestTabProgress } from './questProgressSeam'
import { questViewPrefsNow } from './questViewPrefs'

const SEEN_KEY = 'eq.epics.seen'
const SHOW_KEY = 'eq.epics.show'

type Show = 'mine' | 'all'

function readSeen(): Record<string, number> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}')
    return v !== null && typeof v === 'object' ? (v as Record<string, number>) : {}
  } catch {
    return {}
  }
}

function writeSeen(seen: Record<string, number>): void {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen))
  } catch {
    // Storage can be unavailable; the marks then last the session only.
  }
}

const NO_PLAN: ReadonlySet<string> = new Set()

/** One card per epic, each over its own graph (the quest page's build, `useRouteGraph`'s arguments). */
function useEpicCards(data: QuestTabData, prog: QuestTabProgress): EpicCard[] {
  const { progress, evidence } = prog
  return useMemo(() => {
    const combine = questViewPrefsNow().combineYields
    const open = readQuestGraphState({}).open
    return epicQuests(data.quests, data.details).map((q) => {
      const graph = buildQuestGraph({
        quests: [q],
        catalog: (p) => data.byPage.get(p),
        details: data.details,
        items: data.items,
        npcs: data.npcs,
        open,
        inPlan: NO_PLAN,
        progress,
        evidence,
        options: { countKey: questCountKey, combineYields: combine }
      })
      return epicCard(q, graph, data)
    })
  }, [data, progress, evidence])
}

const stop = (e: MouseEvent): void => e.stopPropagation()

function NameLink({ children, onClick, testid }: { children: string; onClick: () => void; testid?: string }): JSX.Element {
  return (
    <Link
      component="button"
      variant="body2"
      underline="hover"
      onClick={(e: MouseEvent) => {
        stop(e)
        onClick()
      }}
      sx={{ textAlign: 'left', verticalAlign: 'baseline' }}
      {...(testid === undefined ? {} : { 'data-testid': testid })}
    >
      {children}
    </Link>
  )
}

function NextTile({ t, links, first }: { t: QuestNextTile; links: QuestLinks; first: boolean }): JSX.Element {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }} data-testid="epic-next">
      <Chip size="small" label={first ? `Next · ${t.label}` : t.label} color={first ? 'primary' : 'default'} variant={first ? 'filled' : 'outlined'} sx={{ flexShrink: 0 }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2">{t.text}</Typography>
        {t.where !== '' && (
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {t.at === undefined ? t.where : (
              <>
                <NameLink onClick={() => links.onOpenZone(t.at?.zone ?? '')}>{t.at.zone}</NameLink> ({t.at.loc.y}, {t.at.loc.x})
              </>
            )}
          </Typography>
        )}
        {t.fetch !== undefined && t.fetch !== '' && (
          <Typography variant="caption" sx={{ color: 'warning.main', display: 'block' }}>
            {t.fetch}
          </Typography>
        )}
        {t.say !== undefined && t.say.lines.length > 0 && (
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
            Say: {t.say.lines.map((l) => `“${l}”`).join(', then ')}
          </Typography>
        )}
      </Box>
    </Stack>
  )
}

function StillTable({ rows, links }: { rows: readonly EpicStillRow[]; links: QuestLinks }): JSX.Element {
  return (
    <Table size="small" data-testid="epic-still">
      <TableHead>
        <TableRow>
          <TableCell>Still to get</TableCell>
          <TableCell align="right">Have</TableCell>
          <TableCell>Drops from / how</TableCell>
          <TableCell>Zone</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.key}>
            <TableCell>
              <NameLink onClick={() => links.onOpenItem(r.item)}>{r.item}</NameLink>
            </TableCell>
            <TableCell align="right" sx={{ whiteSpace: 'nowrap', color: r.have > 0 ? 'success.main' : 'text.secondary' }}>
              {r.have} / {r.need}
            </TableCell>
            <TableCell>{r.npc !== undefined ? <>Kill · <NameLink onClick={() => links.onOpenNpc(r.npc ?? '')}>{r.npc}</NameLink></> : r.source}</TableCell>
            <TableCell>{r.zone === undefined ? '' : <NameLink onClick={() => links.onOpenZone(r.zone ?? '')}>{r.zone}</NameLink>}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

interface RowProps {
  c: EpicCard
  moved: number
  planned: boolean
  planBusy: boolean
  links: QuestLinks
  onTogglePlan: () => void
}

function EpicSummary({ c, moved }: { c: EpicCard; moved: number }): JSX.Element {
  const pct = c.done || c.stepsTotal === 0 ? (c.done ? 100 : 0) : Math.round((100 * c.stepsDone) / c.stepsTotal)
  const first = c.next[0]
  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'center', width: '100%', minWidth: 0, pr: 1 }}>
      <Box sx={{ width: 230, flexShrink: 0, minWidth: 0 }}>
        <Typography variant="subtitle2" noWrap>
          {c.name}
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }} noWrap component="div">
          {[c.classes.join(', '), c.rewards.join(', ')].filter((s) => s !== '').join(' · ')}
        </Typography>
      </Box>
      <Box sx={{ width: 150, flexShrink: 0 }}>
        <LinearProgress variant="determinate" value={pct} color={c.done ? 'success' : 'primary'} sx={{ height: 6, borderRadius: 3 }} />
        <Typography variant="caption" sx={{ color: c.done ? 'success.main' : 'text.secondary' }}>
          {epicProgressLine(c)}
        </Typography>
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>{first !== undefined && <NextLine t={first} />}</Box>
      {moved > 0 && <Chip size="small" color="success" label={`+${String(moved)} done`} data-testid="epic-moved" />}
      {c.still.length > 0 && <Chip size="small" variant="outlined" label={`${String(c.still.length)} to get`} />}
    </Stack>
  )
}

function NextLine({ t }: { t: QuestNextTile }): JSX.Element {
  return (
    <Typography variant="body2" noWrap title={t.where === '' ? t.text : `${t.text} - ${t.where}`}>
      <Box component="span" sx={{ color: 'primary.main' }}>
        Next:
      </Box>{' '}
      {t.text}
      {t.where !== '' && (
        <Box component="span" sx={{ color: 'text.secondary' }}>
          {' '}
          · {t.where}
        </Box>
      )}
    </Typography>
  )
}

function EpicRow({ c, moved, planned, planBusy, links, onTogglePlan }: RowProps): JSX.Element {
  return (
    <Accordion disableGutters slotProps={{ transition: { unmountOnExit: true } }} data-testid={`epic-row-${c.page}`}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <EpicSummary c={c} moved={moved} />
      </AccordionSummary>
      <AccordionDetails>
        <Stack spacing={2}>
          {c.done ? (
            <Alert severity="success">Every step is done. Enjoy the {c.rewards[0] ?? 'reward'}!</Alert>
          ) : (
            <Stack spacing={1}>
              {c.next.map((t, i) => (
                <NextTile key={t.key} t={t} links={links} first={i === 0} />
              ))}
            </Stack>
          )}
          {c.still.length > 0 && <StillTable rows={c.still} links={links} />}
          <Stack direction="row" spacing={1}>
            <Button size="small" variant="contained" onClick={() => links.onOpenQuest(c.page)} data-testid="epic-open">
              Open tracker
            </Button>
            <Button size="small" variant="outlined" disabled={planBusy} onClick={onTogglePlan} data-testid="epic-plan">
              {planned ? 'Remove from plan' : 'Add to plan'}
            </Button>
            {links.onOpenGuide !== undefined && (
              <Button size="small" color="inherit" onClick={() => links.onOpenGuide?.(c.page)}>
                Wiki guide
              </Button>
            )}
          </Stack>
        </Stack>
      </AccordionDetails>
    </Accordion>
  )
}

function readShow(): Show {
  try {
    return localStorage.getItem(SHOW_KEY) === 'all' ? 'all' : 'mine'
  } catch {
    return 'mine'
  }
}

export interface EpicsHubProps {
  data: QuestTabData
  prog: QuestTabProgress
  links: QuestLinks
  myClasses: readonly ClassAbbr[]
}

export function EpicsHub({ data, prog, links, myClasses }: EpicsHubProps): JSX.Element {
  const cards = useEpicCards(data, prog)
  const [seen] = useState(readSeen)
  const [show, setShow] = useState<Show>(readShow)
  // what the next visit compares against: written once progress is known (never the loading zeros)
  useEffect(() => {
    if (prog.loading) return
    writeSeen(Object.fromEntries(cards.map((c) => [c.page, c.stepsDone])))
  }, [cards, prog.loading])
  const mine = useMemo(() => new Set<string>(myClasses), [myClasses])
  const mineKnown = myClasses.length > 0
  const view = useMemo(() => epicHubView(cards, { mine, onlyMine: show === 'mine', seen, loading: prog.loading }), [cards, show, mine, seen, prog.loading])
  const { main, side, moved, movedBy } = view
  const plan = prog.progress.plan
  const row = (c: EpicCard): JSX.Element => (
    <EpicRow
      key={c.page}
      c={c}
      moved={movedBy[c.page] ?? 0}
      planned={plan.includes(c.page)}
      planBusy={prog.loading}
      links={links}
      onTogglePlan={() => {
        if (prog.loading) return
        if (plan.includes(c.page)) prog.removeFromPlan(c.page)
        else prog.addToPlan(c.page)
      }}
    />
  )
  return (
    <Stack spacing={2} data-testid="epics-hub">
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography variant="h5">Epics</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', flex: 1, minWidth: 240 }}>
          Every class epic, tracked from your log and inventory: how far along you are, what to do next and where, and what is still to get with
          who drops it. Open one for its full step-by-step tracker.
        </Typography>
        {mineKnown && (
          <ToggleButtonGroup
            size="small"
            exclusive
            value={show}
            onChange={(_e, v: Show | null) => {
              if (v === null) return
              setShow(v)
              try {
                localStorage.setItem(SHOW_KEY, v)
              } catch {
                // the choice lasts the session only
              }
            }}
          >
            <ToggleButton value="mine" data-testid="epics-mine">
              My classes
            </ToggleButton>
            <ToggleButton value="all" data-testid="epics-all">
              All epics
            </ToggleButton>
          </ToggleButtonGroup>
        )}
      </Stack>
      {moved.map(({ card: c, by }) => (
        <Alert key={c.page} severity="success" data-testid="epics-moved" action={<Button size="small" color="inherit" onClick={() => links.onOpenQuest(c.page)}>Open</Button>}>
          <strong>{c.name}</strong>: {by} step{by === 1 ? '' : 's'} done since you last looked.{' '}
          {c.done ? 'The epic is complete!' : c.next[0] === undefined ? '' : `Next: ${c.next[0].text}${c.next[0].where === '' ? '' : ` - ${c.next[0].where}`}`}
        </Alert>
      ))}
      {cards.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          The quest data holds no epic quests.
        </Typography>
      )}
      {main.length > 0 && (
        <Box>
          <Typography variant="overline" sx={{ color: 'text.secondary' }}>
            Class epics
          </Typography>
          {main.map(row)}
        </Box>
      )}
      {side.length > 0 && (
        <Box>
          <Typography variant="overline" sx={{ color: 'text.secondary' }}>
            Epic pieces and related quests
          </Typography>
          {side.map(row)}
        </Box>
      )}
    </Stack>
  )
}

/** The hub's name in the tab's trail and on its "← Epics" button. */
export const EPICS_HUB_LABEL = 'Epics'

