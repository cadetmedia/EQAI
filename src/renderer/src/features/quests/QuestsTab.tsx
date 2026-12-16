// quests/QuestsTab.tsx — the Quests tab, lazily loaded: nothing on any other view. The view check
// lives here for App.tsx's SpellDrill reason (one branch per view sits at a complexity ceiling).

import { type JSX, Suspense } from 'react'
import { lazyView } from '../../lazyTab'
import { CircularProgress } from '@mui/material'
import type { View } from '../../appViews'
import type { AppRouting } from '../../appRouting'

const LazyQuestsView = lazyView(() => import('./QuestsView'))

/** Takes the router whole: its doors out (Mobs, Maps, Loot, Tradeskills) and its link in (`openQuestPage`).
 *  The EPICS and QUEST ITEMS tabs are the same view opened on their hub (EpicsHub.tsx, QuestItemsHub.tsx), each
 *  with its own trail and route: a link from another tab (`openQuestPage`) still lands on the Quests tab. */
export function QuestsTab({ view, viewKey, routing }: { view: View; viewKey: string; routing: AppRouting }): JSX.Element | null {
  if (view !== 'quests' && view !== 'epics' && view !== 'questitems') return null
  const hub = view !== 'quests'
  return (
    <Suspense fallback={<CircularProgress size={20} />}>
      <LazyQuestsView
        key={view + ':' + viewKey}
        scope={view}
        nav={routing.nav}
        {...(hub ? {} : { focusPage: routing.questPage, focusNonce: routing.questPageNonce, onFocusConsumed: routing.clearQuestPageFocus })}
        onOpenMob={routing.openMob}
        onOpenMapZone={routing.openMapZone}
        onOpenMapAt={routing.openMapAt}
        onOpenLoot={routing.openLoot}
        onOpenTradeskills={routing.openTradeskills}
        onOpenWorldMap={routing.openWorldMap}
      />
    </Suspense>
  )
}
