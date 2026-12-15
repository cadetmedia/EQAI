// Epic Quests window. Static walkthroughs come from main (epics:data); progress (what the log,
// the inventory export and your own ticks show) arrives as epics:state and is re-rendered live.
const listEl = document.getElementById('epic-list');
const detailEl = document.getElementById('detail');
const whoEl = document.getElementById('who');
const scanEl = document.getElementById('scan');
const invEl = document.getElementById('inv');
const charWrap = document.getElementById('charpick-wrap');
const charSel = document.getElementById('charpick');

let DATA = { epics: [], source: null };
let STATE = null;
let selected = null;
let filter = 'all';
const tabByEpic = new Map();      // epicId -> 'steps' | 'items' | 'targets'
const openStages = new Map();     // epicId -> Set(stageId) the player opened or closed by hand

const WIKI = 'https://eqlwiki.com/index.php?title=';
const KIND_LABEL = {
  talk: 'Talk', give: 'Hand in', kill: 'Kill', loot: 'Loot', forage: 'Forage', combine: 'Combine',
  buy: 'Buy', ground: 'Pick up', spawn: 'Spawn', other: 'Do',
};

// ---------------------------------------------------------------------------
// Small DOM helper: text is always set with textContent, never parsed as HTML.
// ---------------------------------------------------------------------------
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
      else if (k === 'checked') el.checked = !!v;
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.appendChild(typeof kid === 'string' || typeof kid === 'number' ? document.createTextNode(String(kid)) : kid);
  }
  return el;
}
const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const specLabel = (s) => String(s).split('|')[0].trim();

// ---------------------------------------------------------------------------
// Lookups
// ---------------------------------------------------------------------------
function epicById(id) { return DATA.epics.find((e) => e.id === id); }
function resOf(id) { return STATE && STATE.epics ? STATE.epics[id] : null; }
function isTracked(id) { return !!(STATE && STATE.active && STATE.active.tracked.includes(id)); }
function stepRes(r, stageId, index) {
  return r ? r.steps.find((s) => s.stageId === stageId && s.index === index) : null;
}
function nextOf(epic, r) {
  if (!r || !r.next) return null;
  const stage = epic.stages.find((s) => s.id === r.next.stageId);
  return stage ? { stage, step: stage.steps[r.next.index], index: r.next.index, res: stepRes(r, stage.id, r.next.index) } : null;
}

// ---------------------------------------------------------------------------
// Left list
// ---------------------------------------------------------------------------
function renderList() {
  listEl.textContent = '';
  for (const e of DATA.epics) {
    const r = resOf(e.id);
    const pct = r ? r.progress.pct : 0;
    if (filter === 'tracked' && !isTracked(e.id)) continue;
    if (filter === 'started' && !(r && (r.started || r.complete))) continue;
    const star = h('button', {
      class: `star${isTracked(e.id) ? ' on' : ''}`,
      title: isTracked(e.id) ? 'Stop following this epic in the overlay' : 'Follow this epic: the overlay shows its next step and tells you when you finish one',
      'aria-label': isTracked(e.id) ? `Untrack ${e.className}` : `Track ${e.className}`,
      on: { click: (ev) => { ev.stopPropagation(); track(e.id, !isTracked(e.id)); } },
    }, isTracked(e.id) ? '★' : '☆');
    const row = h('button', {
      class: `epic-row${selected === e.id ? ' on' : ''}`,
      on: { click: () => select(e.id) },
    },
      star,
      h('span', { class: 'cls' }, e.className),
      h('span', { class: 'pct' }, r && r.complete ? '✓ done' : `${pct}%`),
      h('span', {}),
      h('span', { class: 'wpn' }, e.weapons.join(' / ')),
      h('span', {}),
      bar(pct, r && r.complete));
    listEl.appendChild(h('li', {}, row));
  }
  if (!listEl.children.length) {
    listEl.appendChild(h('li', { class: 'empty' }, filter === 'tracked' ? 'Star an epic to track it.' : 'Nothing started yet.'));
  }
}

function bar(pct, full, extra = '') {
  return h('div', { class: `bar${full ? ' full' : ''}${extra ? ` ${extra}` : ''}` }, h('span', { style: `width:${Math.max(0, Math.min(100, pct))}%` }));
}

// ---------------------------------------------------------------------------
// Right side
// ---------------------------------------------------------------------------
function renderDetail() {
  const scroll = detailEl.scrollTop;
  detailEl.textContent = '';
  const e = epicById(selected);
  if (!e) { detailEl.appendChild(h('div', { class: 'empty' }, 'Pick an epic on the left.')); return; }
  const r = resOf(e.id);

  // Header
  detailEl.appendChild(h('div', { class: 'head' },
    h('div', {},
      h('h1', {}, `${e.className} — ${e.weapons.join(' / ')}`),
      h('div', { class: 'meta' },
        'Starts with ', h('b', {}, e.giver), ' in ', h('b', {}, e.startZone),
        e.level ? ` · level ${e.level}` : '')),
    h('div', { class: 'head-actions' },
      h('button', {
        class: isTracked(e.id) ? 'primary' : '',
        title: 'Tracked epics show their next step in the overlay and pop a card when you finish a step',
        on: { click: () => track(e.id, !isTracked(e.id)) },
      }, isTracked(e.id) ? '★ Tracking' : '☆ Track'),
      e.wiki ? h('button', { class: 'ghost', title: 'Open the wiki page', on: { click: () => window.api.openExternal(WIKI + encodeURIComponent(e.wiki)) } }, 'Wiki ↗') : null)));

  if (r) {
    detailEl.appendChild(bar(r.progress.pct, r.complete, 'big-bar'));
    detailEl.appendChild(h('div', { class: 'big-count' },
      `${r.progress.done} of ${r.progress.total} required steps done · ${r.stages.filter((s) => s.done && !s.opt).length} of ${r.stages.filter((s) => !s.opt).length} sections`));
  }

  // Next step
  detailEl.appendChild(nextCard(e, r));

  // Notes
  if (e.notes && e.notes.length) {
    detailEl.appendChild(h('div', { class: 'notes' },
      h('ul', {}, e.notes.map((n) => h('li', { class: /cons? indifferent|eaten|lose|deleted|do not|don't/i.test(n) ? 'warn' : '' }, n)))));
  }

  // Tabs
  const tab = tabByEpic.get(e.id) || 'steps';
  const counts = tabCounts(e, r);
  const tabs = h('div', { class: 'tabs', role: 'tablist' },
    [['steps', 'Walkthrough', counts.steps], ['items', 'Items needed', counts.items], ['targets', 'Mob targets', counts.targets]].map(([id, label, n]) =>
      h('button', {
        class: `tab${tab === id ? ' on' : ''}`,
        role: 'tab',
        'aria-selected': tab === id ? 'true' : 'false',
        on: { click: () => { tabByEpic.set(e.id, id); renderDetail(); } },
      }, label, n ? h('span', { class: 'n' }, n) : null)));
  detailEl.appendChild(tabs);

  if (tab === 'items') detailEl.appendChild(itemsView(e, r));
  else if (tab === 'targets') detailEl.appendChild(targetsView(e, r));
  else detailEl.appendChild(stagesView(e, r));

  detailEl.scrollTop = scroll;
}

function tabCounts(e, r) {
  const items = collectItems(e, r);
  const targets = collectTargets(e, r);
  return {
    steps: '',
    items: items.length ? `${items.filter((i) => i.have).length}/${items.length}` : '',
    targets: targets.length ? `${targets.filter((t) => !t.done).length} left` : '',
  };
}

// --- Next step card ----------------------------------------------------------
function nextCard(e, r) {
  if (r && r.complete) {
    return h('div', { class: 'next complete' },
      h('div', { class: 'label' }, 'Complete'),
      h('div', { class: 'what' }, `You have ${e.weapons.join(' / ')}. Grats!`));
  }
  const n = nextOf(e, r);
  if (!n) return h('div', {});
  const s = n.step;
  return h('div', { class: 'next' },
    h('div', { class: 'label' }, r && r.started ? 'Next step' : 'First step'),
    h('div', { class: 'what' }, s.t),
    h('div', { class: 'stage-name' }, n.stage.name),
    stepChips(s, n.res),
    stepExtras(s),
    h('div', { class: 'acts' },
      h('button', { class: 'primary', on: { click: () => setStep(`${e.id}/${n.stage.id}/${n.index}`, true) } }, '✓ Mark done'),
      h('button', { on: { click: () => askAbout(e, n.stage, s) } }, '💬 Ask EQAI about this step')));
}

function stepChips(s, res) {
  const chips = [];
  if (s.zone) chips.push(h('span', { class: 'chip zone' }, h('span', { class: 'k' }, '📍'), s.zone));
  if (s.loc) chips.push(h('span', { class: 'chip zone' }, h('span', { class: 'k' }, 'loc'), s.loc));
  for (const npc of list(s.npc)) chips.push(h('span', { class: 'chip npc' }, h('span', { class: 'k' }, '🗣'), npc));
  for (const mob of list(s.mob)) chips.push(h('span', { class: 'chip mob' }, h('span', { class: 'k' }, '⚔'), mob, s.lvl ? h('span', { class: 'k' }, `L${s.lvl}`) : null));
  const gives = res ? res.gives : list(s.give).map((g) => ({ label: specLabel(g), have: false }));
  gives.forEach((g, i) => chips.push(itemChip(list(s.give)[i], g, 'give')));
  const gets = res ? res.gets : list(s.get).map((g) => ({ label: specLabel(g), have: false }));
  gets.forEach((g, i) => chips.push(itemChip(list(s.get)[i], g, 'get')));
  return chips.length ? h('div', { class: 'chips' }, chips) : null;
}

function itemChip(spec, info, role) {
  const m = /^(\d[\d,]*)x?\s+/i.exec(String(spec || ''));
  const count = m ? `${m[1]}× ` : '';
  const label = role === 'give' ? 'hand in' : 'get';
  const have = info && info.have;
  return h('span', {
    class: `chip item ${have ? 'have' : 'need'}${role === 'give' ? ' give' : ''}`,
    title: have ? (info.held ? `In your inventory (${info.held})` : 'Seen in your log') : 'Not seen yet',
  }, h('span', { class: 'k' }, label), `${have ? '✓ ' : ''}${count}${info ? info.label : specLabel(spec)}`);
}

function stepExtras(s) {
  return [
    s.say ? h('div', { class: 'say' }, s.say) : null,
    s.warn ? h('div', { class: 'warn-line' }, s.warn) : null,
    s.note ? h('div', { class: 'note-line' }, s.note) : null,
  ];
}

// --- Walkthrough --------------------------------------------------------------
function stagesView(e, r) {
  const wrap = h('div', {});
  const nextStage = r && r.next ? r.next.stageId : null;
  const manual = STATE && STATE.active ? STATE.active.manual : {};
  e.stages.forEach((stage) => {
    const sr = r ? r.stages.find((x) => x.id === stage.id) : null;
    const remembered = openStages.get(e.id);
    const isOpen = remembered && remembered.has(`open:${stage.id}`) ? true
      : remembered && remembered.has(`closed:${stage.id}`) ? false
      : stage.id === nextStage;
    const det = h('details', {
      class: `stage${sr && sr.done ? ' done' : ''}${stage.id === nextStage ? ' current' : ''}`,
      open: isOpen,
    });
    det.addEventListener('toggle', () => {
      const set = openStages.get(e.id) || new Set();
      set.delete(`open:${stage.id}`); set.delete(`closed:${stage.id}`);
      set.add(`${det.open ? 'open' : 'closed'}:${stage.id}`);
      openStages.set(e.id, set);
    });
    const pct = sr && sr.total ? Math.round((sr.doneCount / sr.total) * 100) : 0;
    det.appendChild(h('summary', {},
      h('span', { class: 'sname' }, sr && sr.done ? '✓ ' : '', stage.name, stage.opt ? h('span', { class: 'opt' }, 'optional') : null),
      sr && sr.total ? bar(pct, sr.done, 'sbar') : null,
      h('span', { class: 'scount' }, sr ? `${sr.doneCount}/${sr.total}` : ''),
      h('button', {
        class: 'ghost stage-btn',
        title: sr && sr.done ? 'Clear your ticks in this section' : 'Tick every step in this section',
        on: { click: (ev) => { ev.preventDefault(); ev.stopPropagation(); setStage(e.id, stage.id, !(sr && sr.done)); } },
      }, sr && sr.done ? 'Undo' : 'Mark section done')));

    const ul = h('ul', { class: 'steps' });
    stage.steps.forEach((s, i) => {
      const key = `${e.id}/${stage.id}/${i}`;
      const res = stepRes(r, stage.id, i);
      const done = res && res.status === 'done';
      const isNext = r && r.next && r.next.stageId === stage.id && r.next.index === i;
      const cb = h('input', {
        type: 'checkbox',
        checked: done,
        'aria-label': s.t,
        title: done ? 'Untick (mark as not done)' : 'Tick (mark as done)',
        on: { change: () => setStep(key, cb.checked, done, res) },
      });
      const why = res && res.why && done
        ? h('div', { class: `why ${res.how === 'manual' ? 'manual' : res.how === 'implied' ? 'implied' : ''}` }, res.why)
        : manual[key] === false ? h('div', { class: 'why manual' }, 'Unticked by you') : null;
      ul.appendChild(h('li', { class: `step${done ? ' done' : ''}${isNext ? ' is-next' : ''}` },
        cb,
        h('div', {},
          h('div', { class: 't' }, h('span', { class: 'kind' }, KIND_LABEL[s.k] || s.k), s.t, s.opt && !stage.opt ? h('span', { class: 'optflag' }, '(optional)') : null),
          stepChips(s, res),
          stepExtras(s),
          why)));
    });
    det.appendChild(ul);
    wrap.appendChild(det);
  });
  return wrap;
}

// --- Items needed ----------------------------------------------------------------
function collectItems(e, r) {
  const out = [];
  e.stages.forEach((stage) => stage.steps.forEach((s, i) => {
    const res = stepRes(r, stage.id, i);
    list(s.get).forEach((spec, j) => {
      const info = res ? res.gets[j] : null;
      out.push({
        spec,
        label: specLabel(spec).replace(/^\d[\d,]*x?\s+/i, ''),
        count: (/^(\d[\d,]*)x?\s+/i.exec(spec) || [])[1] || '',
        have: !!(info && info.have) || (res && res.status === 'done'),
        held: info ? info.held : 0,
        stage, step: s, optional: !!(s.opt || stage.opt),
      });
    });
  }));
  return out;
}

function itemsView(e, r) {
  const items = collectItems(e, r);
  if (!items.length) return h('div', { class: 'empty' }, 'No items listed for this epic.');
  const rows = items.map((it) => h('tr', { class: it.have ? 'have' : '' },
    h('td', {}, it.have ? h('span', { class: 'tick' }, '✓') : h('span', { class: 'cross' }, '·')),
    h('td', { class: 'name' }, it.count ? `${it.count}× ` : '', it.label, it.optional ? h('span', { class: 'optflag' }, ' (optional)') : null),
    h('td', {}, howToGet(it.step)),
    h('td', {}, it.step.zone || ''),
    h('td', { class: 'muted' }, it.stage.name)));
  return h('div', {},
    h('p', { class: 'hint' }, '✓ means the log, your inventory export or a later step shows you got it. Load an inventory export (footer) to count items you already hold.'),
    h('table', { class: 'grid' },
      h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Item'), h('th', {}, 'How'), h('th', {}, 'Zone'), h('th', {}, 'Section'))),
      h('tbody', {}, rows)));
}

function howToGet(s) {
  const mobs = list(s.mob);
  if (mobs.length) return `${s.k === 'kill' ? 'Drops from' : 'From'} ${mobs.join(' / ')}${s.lvl ? ` (L${s.lvl})` : ''}`;
  const npcs = list(s.npc);
  if (npcs.length) return `${s.k === 'give' ? 'Reward from' : s.k === 'buy' ? 'Buy from' : 'From'} ${npcs.join(' / ')}`;
  return KIND_LABEL[s.k] || '';
}

// --- Mob targets (grouped by zone) ------------------------------------------------
function collectTargets(e, r) {
  const out = [];
  e.stages.forEach((stage) => stage.steps.forEach((s, i) => {
    if (!list(s.mob).length) return;
    const res = stepRes(r, stage.id, i);
    out.push({ stage, step: s, done: !!(res && res.status === 'done'), kills: res ? res.kills : 0 });
  }));
  return out;
}

function targetsView(e, r) {
  const targets = collectTargets(e, r);
  if (!targets.length) return h('div', { class: 'empty' }, 'This epic has no named mobs to hunt.');
  const byZone = new Map();
  for (const t of targets) {
    const z = t.step.zone || 'Unknown zone';
    if (!byZone.has(z)) byZone.set(z, []);
    byZone.get(z).push(t);
  }
  // Zones with work left first.
  const zones = [...byZone.entries()].sort((a, b) => (a[1].every((t) => t.done) ? 1 : 0) - (b[1].every((t) => t.done) ? 1 : 0));
  const wrap = h('div', {}, h('p', { class: 'hint' }, 'Mobs this epic needs, by zone. Faded ones are done.'));
  for (const [zone, ts] of zones) {
    wrap.appendChild(h('div', { class: 'zone-head' }, zone, h('span', { class: 'n' }, `${ts.filter((t) => !t.done).length} left`)));
    for (const t of ts) {
      const drops = list(t.step.get).map(specLabel);
      wrap.appendChild(h('div', { class: `target${t.done ? ' done' : ''}` },
        h('span', { class: 'mobname' }, t.done ? '✓ ' : '', list(t.step.mob).join(' / ')),
        t.step.lvl ? h('span', { class: 'lvl' }, `L${t.step.lvl}`) : null,
        h('span', { class: 'drop' }, drops.length ? ['drops ', h('b', {}, drops.join(', '))] : t.step.t),
        t.step.loc ? h('span', { class: 'lvl' }, `loc ${t.step.loc}`) : null));
    }
  }
  return wrap;
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
async function setStep(key, value, wasDone, res) {
  // Unticking something the log proved: store an explicit "not done"; unticking your own tick: clear it.
  let v = value;
  if (!value && wasDone && res && res.how === 'manual') v = null;
  if (value && res && res.how === 'manual-off') v = null;
  STATE = await window.api.setEpicStep(key, v);
  render();
}
async function setStage(epicId, stageId, value) {
  STATE = await window.api.setEpicStage(epicId, stageId, value);
  render();
}
async function track(epicId, on) {
  STATE = await window.api.trackEpic(epicId, on);
  render();
}
function select(id) {
  selected = id;
  history.replaceState(null, '', `#${id}`);
  detailEl.scrollTop = 0;
  render();
}
function askAbout(e, stage, s) {
  const bits = [`I'm on the ${e.className} epic (${e.weapons.join(' / ')}) in EverQuest Legends, section "${stage.name}".`, `My next step: ${s.t}.`];
  if (s.zone) bits.push(`Zone: ${s.zone}.`);
  const who = list(s.mob).concat(list(s.npc));
  bits.push(who.length ? `Where exactly is ${who.join(' / ')}, how do I get there, and any tips for this step?` : 'Any tips for this step?');
  window.api.askAboutEpic(bits.join(' '));
}

// ---------------------------------------------------------------------------
// Header + footer
// ---------------------------------------------------------------------------
function renderChrome() {
  const a = STATE && STATE.active;
  whoEl.textContent = a ? `${a.character} · ${a.server}` : (STATE && STATE.dir ? 'Waiting for a character log…' : 'Log folder not found: set it in ⚙ Settings and turn on /log in game');
  const chars = (STATE && STATE.characters) || [];
  charWrap.classList.toggle('hidden', chars.length < 2);
  const cur = a ? a.id : '';
  charSel.textContent = '';
  for (const c of chars) charSel.appendChild(h('option', { value: c.id, selected: c.id === cur }, `${c.character} (${c.server})`));

  if (STATE && STATE.scanning) {
    scanEl.textContent = `Reading your logs… ${STATE.scanning.pct}%`;
    scanEl.classList.remove('hidden');
  } else scanEl.classList.add('hidden');

  if (a && a.inventoryAt) {
    invEl.textContent = `Inventory export: ${new Date(a.inventoryAt).toLocaleString()}`;
  } else {
    invEl.textContent = 'Tip: type /outputfile inventory in game so items you already hold count too.';
  }
}

function render() {
  renderChrome();
  renderList();
  renderDetail();
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------
document.querySelectorAll('.seg').forEach((b) => b.addEventListener('click', () => {
  filter = b.dataset.filter;
  document.querySelectorAll('.seg').forEach((x) => x.classList.toggle('on', x === b));
  renderList();
}));
charSel.addEventListener('change', async () => {
  STATE = await window.api.selectEpicCharacter(charSel.value);
  render();
});
document.getElementById('btn-inv').addEventListener('click', async () => {
  const res = await window.api.importInventory();
  if (res && !res.ok && !res.canceled) invEl.textContent = res.error || 'Could not load that file.';
});
document.getElementById('btn-rescan').addEventListener('click', async () => {
  scanEl.textContent = 'Reading your logs…';
  scanEl.classList.remove('hidden');
  STATE = await window.api.rescanEpics();
  render();
});
document.getElementById('btn-reset').addEventListener('click', async () => {
  if (!confirm('Clear every step you ticked or unticked by hand for this character? What your log shows stays.')) return;
  STATE = await window.api.resetEpicTicks();
  render();
});
document.getElementById('foot').addEventListener('click', (ev) => {
  const a = ev.target.closest('a[data-url]');
  if (a) { ev.preventDefault(); window.api.openExternal(a.dataset.url); }
});
window.api.onEpicState((s) => { STATE = s; render(); });
window.api.onEpicFocus((id) => { if (epicById(id)) select(id); });

(async () => {
  DATA = await window.api.getEpicData();
  STATE = await window.api.getEpicState();
  const fromHash = decodeURIComponent(location.hash.slice(1));
  const tracked = STATE && STATE.active ? STATE.active.tracked : [];
  selected = (epicById(fromHash) && fromHash) || tracked[0] || (DATA.epics[0] && DATA.epics[0].id);
  render();
})();
