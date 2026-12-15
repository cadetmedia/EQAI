// Epic tracker engine — pure (no Electron, no fs), so it can be tested with plain node.
//
// Three jobs:
//   1. parseLine():  turn one EQ log line into an event (loot, NPC hand-out, forage, combine,
//                    trade offer / complete / cancel, kill).
//   2. Evidence:     fold those events into a small per-character record of what the log has
//                    shown: items you obtained, trades you completed with which NPC, mobs killed.
//                    Only names that appear in the epic data are kept, so the record stays small.
//   3. resolveEpic(): decide, for every step of an epic, whether it is done and why, then work
//                    out progress per stage and the NEXT step to show the player.
//
// How a step counts as done (strongest first):
//   manual   the player ticked or unticked it (always wins)
//   auto     the log or the inventory export shows it: the item it gives you was obtained, the
//            trade it describes was completed with that NPC, or the mob it names was killed
//   implied  a later step used what this step produces (item flow), the stage's last step is done,
//            or the epic's reward is held
//
// EQ Legends log lines this reads (from real logs):
//   --You have looted a Sphinx Claw +1 from Sister of the Spire's corpse.--
//   You looted a Wind Rune Neza from a blade storm's corpse and stored it in your currency
//   You have been given: Encoded Missive                       (an NPC hands you a quest item)
//   You have scrounged up a Rat Meat.                          (forage)
//   You have fashioned the items together to create something new: Silver Jasper Ring.
//   You offered 1 Dark Reaver +4 to Lord Grimrot.               (trade window)
//   You complete the trade with Lord Grimrot.
//   You have slain Lord Nagafen! / Lord Nagafen has been slain by Malkil!

const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

// ---------------------------------------------------------------------------
// Names
// ---------------------------------------------------------------------------

/** Normalize an item/NPC/mob name: lowercase, ` == ', no "+N" upgrade suffix, no leading article. */
function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[`’‘]/g, "'")
    .replace(/\s+\+\d+$/, '')
    .replace(/[.!]+$/, '')
    .replace(/^(a|an|the)\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parse an item spec from the data: "Item", "2x Item", "1000 Platinum", "A|B" (either name).
 * Returns { count, keys, label }.
 */
function parseSpec(spec) {
  let s = String(spec).trim();
  let count = 1;
  const m = /^(\d[\d,]*)x?\s+(.+)$/i.exec(s);
  if (m) {
    count = Number(m[1].replace(/,/g, '')) || 1;
    s = m[2];
  }
  const names = s.split('|').map((x) => x.trim()).filter(Boolean);
  return { count, keys: names.map(norm), label: names[0] || s };
}

function asList(v) {
  if (v == null) return [];
  return Array.isArray(v) ? v.filter((x) => x != null) : [v];
}

/** Does a name from the log match one of the names in the data? */
function nameMatches(logName, wanted) {
  const a = norm(logName);
  for (const w of asList(wanted)) {
    const b = norm(w);
    if (!b) continue;
    if (a === b) return true;
    // "Jeb Lumsed" vs "a sarnak imitator" are both listed; containment only for longer names so
    // that "spirit" never matches "a lesser spirit".
    if (b.length >= 8 && a.includes(b)) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Log lines
// ---------------------------------------------------------------------------

function parseTs(stamp) {
  // "Sat Aug 01 21:57:48 2026"
  const m = /^\w{3} (\w{3}) +(\d{1,2}) (\d{2}):(\d{2}):(\d{2}) (\d{4})$/.exec(stamp);
  if (!m || MONTHS[m[1]] === undefined) return 0;
  return new Date(Number(m[6]), MONTHS[m[1]], Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])).getTime();
}

/** Split "N Item" / "a Item" / "Item" into { count, item }. */
function countAndItem(text) {
  const t = text.trim();
  let m = /^(\d[\d,]*)\s+(.+)$/.exec(t);
  if (m) return { count: Number(m[1].replace(/,/g, '')) || 1, item: m[2] };
  m = /^(?:a|an|some)\s+(.+)$/i.exec(t);
  if (m) return { count: 1, item: m[1] };
  return { count: 1, item: t };
}

/**
 * One log line → an event, or null when the line is not one we care about.
 * Event: { type, ts, item?, count?, npc?, mob? }
 */
function parseLine(line) {
  const lm = /^\[([^\]]+)\]\s*(.*)$/.exec(line);
  if (!lm) return null;
  const ts = parseTs(lm[1]);
  const msg = lm[2].trim();
  if (!msg) return null;
  let m;

  // --You have looted 2 Bone Chips from a skeleton's corpse.--
  if ((m = /^--\s*You have looted (.+?) from (.+?)'s corpse\.?\s*--$/.exec(msg)) ||
      (m = /^--\s*You have looted (.+?)\.?\s*--$/.exec(msg))) {
    const ci = countAndItem(m[1]);
    return { type: 'acquire', via: 'loot', ts, item: ci.item, count: ci.count, from: m[2] || null };
  }
  // You looted a Wind Rune Neza from a blade storm's corpse and stored it in your currency
  // (the "and sold it" variant is auto-vendored: never held, so ignored)
  if ((m = /^You looted (.+?) from (.+?)'s corpse and stored it/.exec(msg))) {
    const ci = countAndItem(m[1]);
    return { type: 'acquire', via: 'loot', ts, item: ci.item, count: ci.count, from: m[2] };
  }
  // You have been given: Encoded Missive
  if ((m = /^You have been given:\s*(.+?)\.?$/.exec(msg))) {
    const ci = countAndItem(m[1]);
    return { type: 'acquire', via: 'given', ts, item: ci.item, count: ci.count };
  }
  // You have scrounged up a Rat Meat.
  if ((m = /^You have scrounged up (.+?)\.$/.exec(msg))) {
    const ci = countAndItem(m[1]);
    return { type: 'acquire', via: 'forage', ts, item: ci.item, count: ci.count };
  }
  // You have fashioned the items together to create something new: X.
  if ((m = /^You have fashioned the items together to create something new:\s*(.+?)\.?$/.exec(msg))) {
    return { type: 'acquire', via: 'combine', ts, item: m[1], count: 1 };
  }
  // You offered 1 Dark Reaver +4 to Lord Grimrot.
  if ((m = /^You offered (.+?) to (.+?)\.$/.exec(msg))) {
    const ci = countAndItem(m[1]);
    return { type: 'offer', ts, item: ci.item, count: ci.count, npc: m[2] };
  }
  // You complete the trade with Lord Grimrot.
  if ((m = /^You complete the trade with (.+?)\.$/.exec(msg))) {
    return { type: 'trade', ts, npc: m[1] };
  }
  if (/cancel(?:l)?ed the trade/i.test(msg) || /^Trade cancelled/i.test(msg)) {
    return { type: 'cancel', ts };
  }
  // You have slain Lord Nagafen!
  if ((m = /^You have slain (.+?)!$/.exec(msg))) {
    return { type: 'kill', ts, mob: m[1] };
  }
  // Lord Nagafen has been slain by Malkil!
  if ((m = /^(.+?) has been slain by (.+?)!$/.exec(msg))) {
    return { type: 'kill', ts, mob: m[1] };
  }
  return null;
}

// ---------------------------------------------------------------------------
// What names matter (built once from the data)
// ---------------------------------------------------------------------------

function buildIndex(epics) {
  const items = new Set();
  const npcs = new Set();
  const mobs = new Set();
  const addItems = (list) => { for (const spec of asList(list)) for (const k of parseSpec(spec).keys) items.add(k); };
  for (const e of epics) {
    addItems(e.reward);
    for (const st of e.stages) {
      for (const s of st.steps) {
        addItems(s.get);
        addItems(s.give);
        for (const n of asList(s.npc)) npcs.add(norm(n));
        for (const n of asList(s.mob)) mobs.add(norm(n));
      }
    }
  }
  return { items, npcs, mobs };
}

function isRelevantNpc(index, npc) {
  const a = norm(npc);
  if (index.npcs.has(a)) return true;
  for (const b of index.npcs) if (b.length >= 8 && a.includes(b)) return true;
  return false;
}
function isRelevantMob(index, mob) {
  const a = norm(mob);
  if (index.mobs.has(a)) return true;
  for (const b of index.mobs) if (b.length >= 8 && a.includes(b)) return true;
  return false;
}

// ---------------------------------------------------------------------------
// Evidence: what the log (and the inventory export) has shown for one character
// ---------------------------------------------------------------------------

function emptyEvidence() {
  return {
    acquired: {},   // itemKey -> { n, first, last, via }
    trades: [],     // { ts, npc, items: { itemKey: count } }   completed trades only
    kills: {},      // mobKey  -> { n, first, last, name }
    inventory: {},  // itemKey -> count, from the last /outputfile inventory
    inventoryAt: 0,
    pending: null,  // the open trade: { npc, items }
  };
}

const MAX_TRADES = 2000;

/**
 * Fold one event into the evidence. Returns true when something relevant changed.
 * Only items, NPCs and mobs named in the epic data are recorded.
 */
function applyEvent(ev, evidence, index) {
  if (!ev) return false;
  switch (ev.type) {
    case 'acquire': {
      const k = norm(ev.item);
      if (!index.items.has(k)) return false;
      const a = evidence.acquired[k] || (evidence.acquired[k] = { n: 0, first: ev.ts, last: ev.ts, via: ev.via });
      a.n += ev.count || 1;
      a.last = ev.ts;
      a.via = ev.via;
      return true;
    }
    case 'offer': {
      const npc = ev.npc;
      // An offer to a different NPC means the earlier trade window was abandoned.
      if (!evidence.pending || norm(evidence.pending.npc) !== norm(npc)) evidence.pending = { npc, items: {} };
      const k = norm(ev.item);
      evidence.pending.items[k] = (evidence.pending.items[k] || 0) + (ev.count || 1);
      return false;
    }
    case 'cancel':
      evidence.pending = null;
      return false;
    case 'trade': {
      const open = evidence.pending;
      evidence.pending = null;
      if (!open || norm(open.npc) !== norm(ev.npc)) return false;
      const relevant = isRelevantNpc(index, ev.npc) || Object.keys(open.items).some((k) => index.items.has(k));
      if (!relevant) return false;
      evidence.trades.push({ ts: ev.ts, npc: ev.npc, items: open.items });
      if (evidence.trades.length > MAX_TRADES) evidence.trades.splice(0, evidence.trades.length - MAX_TRADES);
      return true;
    }
    case 'kill': {
      if (!isRelevantMob(index, ev.mob)) return false;
      const k = norm(ev.mob);
      const r = evidence.kills[k] || (evidence.kills[k] = { n: 0, first: ev.ts, last: ev.ts, name: ev.mob });
      r.n += 1;
      r.last = ev.ts;
      return true;
    }
    default:
      return false;
  }
}

/**
 * Parse an `/outputfile inventory` export (tab separated: Location, Name, ID, Count, Slots).
 * Returns { itemKey: count } for every named item, all storages summed.
 */
function parseInventory(text) {
  const out = {};
  for (const raw of String(text || '').split(/\r?\n/)) {
    const cols = raw.split('\t');
    if (cols.length < 2) continue;
    const name = (cols[1] || '').trim();
    if (!name || name === 'Empty' || name === 'Name') continue;
    const count = Math.max(1, Number(cols[3]) || 1);
    const k = norm(name);
    out[k] = (out[k] || 0) + count;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Resolving an epic
// ---------------------------------------------------------------------------

/** How many of an item the evidence vouches you have ever had (alternatives summed). */
function everHad(evidence, keys) {
  let total = 0;
  for (const k of keys) {
    const acq = evidence.acquired[k] ? evidence.acquired[k].n : 0;
    let given = 0;
    for (const t of evidence.trades) given += t.items[k] || 0;
    const inv = evidence.inventory[k] || 0;
    total += Math.max(acq, given, inv);
  }
  return total;
}
function heldNow(evidence, keys) {
  let total = 0;
  for (const k of keys) total += evidence.inventory[k] || 0;
  return total;
}

function stepKey(epic, stage, i) {
  return `${epic.id}/${stage.id}/${i}`;
}

function fmtDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** Find a completed trade that matches a give step: same NPC, every listed item handed over. */
function matchTrade(step, gives, evidence) {
  if (!gives.length || !step.npc) return null;
  for (let i = evidence.trades.length - 1; i >= 0; i--) {
    const t = evidence.trades[i];
    if (!nameMatches(t.npc, step.npc)) continue;
    const ok = gives.every((g) => g.keys.reduce((s, k) => s + (t.items[k] || 0), 0) >= g.count);
    if (ok) return t;
  }
  return null;
}

/**
 * Resolve one epic against the evidence and the player's manual ticks.
 * manual: { [stepKey]: true | false }
 */
function resolveEpic(epic, evidence, manual = {}) {
  const flat = [];          // every step, in order, with its stage
  const cumulative = {};    // itemKey-set label -> running count needed (for repeated gets)

  epic.stages.forEach((stage, si) => {
    stage.steps.forEach((step, i) => {
      const key = stepKey(epic, stage, i);
      const gets = asList(step.get).map(parseSpec);
      const gives = asList(step.give).map(parseSpec);
      // Repeated items (the Cleric's two Ornate Sea Shells, five Enchanters Sacks): the Nth step that
      // gets an item needs the item obtained N times.
      const getNeeds = gets.map((g) => {
        const id = g.keys.join('|');
        cumulative[id] = (cumulative[id] || 0) + g.count;
        return cumulative[id];
      });
      flat.push({ key, si, i, stage, step, gets, gives, getNeeds, optional: !!(step.opt || stage.opt) });
    });
  });

  // --- base status: manual, then auto ---
  const res = flat.map((f) => {
    const { step, gets, gives, getNeeds } = f;
    const getInfo = gets.map((g, j) => {
      const had = everHad(evidence, g.keys);
      return { label: g.label, count: g.count, have: Math.min(had, getNeeds[j]) >= getNeeds[j], held: heldNow(evidence, g.keys) };
    });
    const giveInfo = gives.map((g) => {
      const had = everHad(evidence, g.keys);
      return { label: g.label, count: g.count, have: had >= g.count, held: heldNow(evidence, g.keys) };
    });
    let kills = 0;
    for (const m of asList(step.mob)) {
      for (const [k, r] of Object.entries(evidence.kills)) if (nameMatches(r.name || k, m)) kills += r.n;
    }

    let auto = false;
    let why = '';
    const trade = step.k === 'give' ? matchTrade(step, gives, evidence) : null;
    if (trade) {
      auto = true;
      why = `Trade with ${trade.npc} seen in your log (${fmtDate(trade.ts)})`;
    } else if (gets.length && getInfo.every((g) => g.have)) {
      auto = true;
      const first = gets[0].keys.map((k) => evidence.acquired[k]).find(Boolean);
      if (first) {
        const verb = { loot: 'looted', given: 'was handed', forage: 'foraged', combine: 'made' }[first.via] || 'got';
        why = `You ${verb} ${gets[0].label}${first.last ? ` (${fmtDate(first.last)})` : ''}`;
      } else if (gets.some((g) => heldNow(evidence, g.keys) > 0)) {
        why = 'In your inventory export';
      } else {
        why = `${gets[0].label} was handed in later`;
      }
    } else if (!gets.length && step.k === 'kill' && kills > 0) {
      auto = true;
      why = `${asList(step.mob)[0]} slain (seen in your log)`;
    }

    const m = manual[f.key];
    let status = 'todo';
    let how = null;
    if (m === true) { status = 'done'; how = 'manual'; why = 'Marked done by you'; }
    else if (m === false) { status = 'todo'; how = 'manual-off'; }
    else if (auto) { status = 'done'; how = 'auto'; }
    return { ...f, status, how, why, getInfo, giveInfo, kills };
  });

  const canImply = (r) => r.status !== 'done' && r.how !== 'manual-off';
  const imply = (r, why) => { r.status = 'done'; r.how = 'implied'; r.why = why; };

  // --- epic reward held: everything is done ---
  const rewardSpecs = asList(epic.reward).map(parseSpec);
  const rewardHeld = rewardSpecs.some((g) => everHad(evidence, g.keys) > 0);
  if (rewardHeld) for (const r of res) if (canImply(r)) imply(r, 'You have the epic reward');

  // --- item flow and stage completion, to a fixpoint ---
  let changed = true;
  let guard = 0;
  while (changed && guard++ < 20) {
    changed = false;
    // A done step that handed item X over means every earlier step that produced X is done.
    for (let j = res.length - 1; j >= 0; j--) {
      const rj = res[j];
      if (rj.status !== 'done') continue;
      const used = new Set();
      for (const g of rj.gives) for (const k of g.keys) used.add(k);
      if (!used.size) continue;
      for (let i = j - 1; i >= 0; i--) {
        const ri = res[i];
        if (!canImply(ri)) continue;
        if (ri.gets.some((g) => g.keys.some((k) => used.has(k)))) {
          imply(ri, `Used later: “${rj.step.t}”`);
          changed = true;
        }
      }
    }
    // A stage whose last required step is done is done, and so is everything before it in the stage
    // and in earlier required stages that later steps depended on (handled by the item flow above).
    for (let si = 0; si < epic.stages.length; si++) {
      const steps = res.filter((r) => r.si === si);
      const required = steps.filter((r) => !r.optional);
      const last = required[required.length - 1];
      if (last && last.status === 'done') {
        for (const r of required) if (canImply(r)) { imply(r, 'This stage is finished'); changed = true; }
      }
    }
  }

  // --- stages, progress, next step ---
  const stages = epic.stages.map((stage, si) => {
    const steps = res.filter((r) => r.si === si);
    const required = steps.filter((r) => !r.optional);
    const done = required.filter((r) => r.status === 'done').length;
    const itemNeed = [];
    for (const r of steps) for (const g of r.getInfo) itemNeed.push(g);
    return {
      id: stage.id,
      name: stage.name,
      opt: !!stage.opt,
      done: required.length ? done === required.length : steps.every((r) => r.status === 'done'),
      doneCount: done,
      total: required.length,
      items: { have: itemNeed.filter((g) => g.have).length, need: itemNeed.length },
    };
  });

  const required = res.filter((r) => !r.optional);
  const doneCount = required.filter((r) => r.status === 'done').length;
  const nextRes = required.find((r) => r.status !== 'done') || null;
  const complete = rewardHeld || (required.length > 0 && doneCount === required.length);

  return {
    id: epic.id,
    steps: res.map((r) => ({
      key: r.key,
      stageId: r.stage.id,
      index: r.i,
      status: r.status,
      how: r.how,
      why: r.why,
      optional: r.optional,
      gets: r.getInfo,
      gives: r.giveInfo,
      kills: r.kills,
    })),
    stages,
    progress: { done: doneCount, total: required.length, pct: required.length ? Math.round((doneCount / required.length) * 100) : 0 },
    complete,
    started: res.some((r) => r.status === 'done' && !r.optional),
    next: complete || !nextRes ? null : { key: nextRes.key, stageId: nextRes.stage.id, index: nextRes.i },
  };
}

/** The step object (from the data) and its stage, for a step key. */
function stepByKey(epics, key) {
  const [eid, sid, idx] = String(key).split('/');
  const epic = epics.find((e) => e.id === eid);
  if (!epic) return null;
  const stage = epic.stages.find((s) => s.id === sid);
  if (!stage) return null;
  const step = stage.steps[Number(idx)];
  return step ? { epic, stage, step } : null;
}

module.exports = {
  norm,
  parseSpec,
  nameMatches,
  parseLine,
  parseTs,
  buildIndex,
  emptyEvidence,
  applyEvent,
  parseInventory,
  resolveEpic,
  stepByKey,
  stepKey,
};
