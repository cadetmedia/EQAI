// Epic tracker — main-process side. Reads the EQ logs (history once, then live), keeps a small
// evidence record per character on disk, resolves every epic with engine.js and tells the overlay
// when a tracked epic moves forward (what was just done, and what to do next).
//
// No Electron imports here: main.js passes in the storage folder and the callbacks, so this file
// can be driven from plain node for tests.
const fs = require('fs');
const path = require('path');
const engine = require('./engine');
const { EPICS, SOURCE } = require('./data');

const INDEX = engine.buildIndex(EPICS);
const STATE_VERSION = 1;
const CHUNK = 1 << 20; // 1 MiB reads
// Cheap pre-filter: a line must contain one of these before the regexes run.
const HINT = /looted|been given|scrounged|fashioned|offered|trade|slain/;

let storeDir = null;
let logDir = null;
let onState = () => {};
let onProgress = () => {};

const chars = new Map();   // charId -> state (see blankState)
let activeId = null;        // the character the UI shows
let pinnedId = null;        // set when the user picks a character by hand
let scanning = null;        // { done, total } bytes while the history scan runs
const queues = new Map();   // file -> promise chain, so reads of one file never overlap
let invTimer = null;
let emitTimer = null;

function blankState(character, server) {
  return {
    v: STATE_VERSION,
    character,
    server,
    offsets: {},             // file basename -> byte offset already read
    evidence: engine.emptyEvidence(),
    inventoryFile: null,
    inventoryMtime: 0,
    manual: {},              // stepKey -> true | false
    tracked: [],             // epic ids the player follows (overlay notifications)
    notified: {},            // stepKey -> 1 once announced (or seeded as baseline)
    baselined: false,
    lastSeen: 0,
  };
}

function charIdOf(character, server) {
  return `${character}_${server}`.toLowerCase();
}

function parseLogName(file) {
  const m = /^eqlog_(.+?)_(.+)\.txt$/i.exec(path.basename(file));
  return m ? { character: m[1], server: m[2] } : null;
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

function statePath(id) {
  return path.join(storeDir, `${id.replace(/[^a-z0-9_.-]/gi, '_')}.json`);
}

function loadChar(character, server) {
  const id = charIdOf(character, server);
  if (chars.has(id)) return chars.get(id);
  let st = blankState(character, server);
  if (storeDir) {
    try {
      const raw = JSON.parse(fs.readFileSync(statePath(id), 'utf8'));
      if (raw && raw.v === STATE_VERSION) {
        st = { ...st, ...raw, evidence: { ...engine.emptyEvidence(), ...raw.evidence } };
      }
    } catch { /* first time */ }
  }
  chars.set(id, st);
  return st;
}

const saveTimers = new Map();
function saveChar(id, now = false) {
  if (!storeDir) return;
  const write = () => {
    saveTimers.delete(id);
    const st = chars.get(id);
    if (!st) return;
    try {
      fs.mkdirSync(storeDir, { recursive: true });
      const file = statePath(id);
      const tmp = `${file}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(st));
      fs.renameSync(tmp, file);
    } catch { /* disk trouble: keep running from memory */ }
  };
  clearTimeout(saveTimers.get(id));
  if (now) write();
  else saveTimers.set(id, setTimeout(write, 1500));
}

function listSavedChars() {
  if (!storeDir) return;
  let files = [];
  try { files = fs.readdirSync(storeDir); } catch { return; }
  for (const f of files) {
    if (!f.endsWith('.json')) continue;
    try {
      const raw = JSON.parse(fs.readFileSync(path.join(storeDir, f), 'utf8'));
      if (raw && raw.character && raw.server) loadChar(raw.character, raw.server);
    } catch { /* skip */ }
  }
}

// ---------------------------------------------------------------------------
// Reading logs
// ---------------------------------------------------------------------------

function enqueue(file, fn) {
  const prev = queues.get(file) || Promise.resolve();
  const next = prev.then(fn, fn);
  queues.set(file, next.catch(() => {}));
  return next;
}

/** Read everything after the saved offset. Returns true when evidence changed. */
async function readFrom(file, st, progress) {
  let size;
  try { size = fs.statSync(file).size; } catch { return false; }
  const base = path.basename(file);
  let off = st.offsets[base] || 0;
  if (size < off) off = 0;       // the log was cleared or rotated
  if (size === off) return false;

  let changed = false;
  let fd;
  try { fd = fs.openSync(file, 'r'); } catch { return false; }
  try {
    let rest = '';
    while (off < size) {
      const len = Math.min(CHUNK, size - off);
      const buf = Buffer.alloc(len);
      const n = fs.readSync(fd, buf, 0, len, off);
      if (n <= 0) break;
      const text = rest + buf.toString('utf8', 0, n);
      const lines = text.split('\n');
      rest = lines.pop();        // a partial last line waits for the next read
      for (const raw of lines) {
        if (!HINT.test(raw)) continue;
        const ev = engine.parseLine(raw.replace(/\r$/, ''));
        if (ev && engine.applyEvent(ev, st.evidence, INDEX)) {
          changed = true;
          if (ev.type === 'trade') autoTrack(st, ev.npc);
        }
      }
      off += n;
      if (progress) progress(n);
      // Let the event loop breathe during a long history scan.
      if (progress) await new Promise((r) => setImmediate(r));
    }
    // Stop before the partial line so it is read whole next time.
    st.offsets[base] = off - Buffer.byteLength(rest, 'utf8');
  } finally {
    fs.closeSync(fd);
  }
  st.lastSeen = Date.now();
  return changed;
}

/** A completed trade with an epic NPC starts following that epic. */
function autoTrack(st, npc) {
  for (const e of EPICS) {
    if (st.tracked.includes(e.id)) continue;
    const hit = e.stages.some((s) => s.steps.some((x) => x.k === 'give' && x.npc && engine.nameMatches(npc, x.npc)));
    if (hit) st.tracked.push(e.id);
  }
}

function logFiles() {
  if (!logDir) return [];
  try {
    return fs.readdirSync(logDir)
      .filter((f) => /^eqlog_.*\.txt$/i.test(f))
      .map((f) => path.join(logDir, f));
  } catch { return []; }
}

/** Pick the character whose log was written most recently. */
function pickActive() {
  if (pinnedId && chars.has(pinnedId)) return pinnedId;
  let best = null;
  let bestT = -1;
  for (const f of logFiles()) {
    const who = parseLogName(f);
    if (!who) continue;
    let t = 0;
    try { t = fs.statSync(f).mtimeMs; } catch { continue; }
    if (t > bestT) { bestT = t; best = charIdOf(who.character, who.server); }
  }
  if (!best && chars.size) best = [...chars.keys()][0];
  return best;
}

async function scanHistory() {
  const files = logFiles();
  let total = 0;
  const jobs = [];
  for (const f of files) {
    const who = parseLogName(f);
    if (!who) continue;
    const st = loadChar(who.character, who.server);
    let size = 0;
    try { size = fs.statSync(f).size; } catch { continue; }
    const off = st.offsets[path.basename(f)] || 0;
    total += Math.max(0, size - (size < off ? 0 : off));
    jobs.push({ f, st });
  }
  scanning = { done: 0, total };
  activeId = pickActive();
  emitState();
  for (const { f, st } of jobs) {
    await enqueue(f, () => readFrom(f, st, (n) => {
      scanning.done += n;
      scheduleEmit();
    }));
    checkInventory(st);
    // History never pops notifications: everything already done is the baseline.
    seedBaseline(st);
    saveChar(charIdOf(st.character, st.server), true);
  }
  scanning = null;
  activeId = pickActive();
  emitState();
}

function seedBaseline(st) {
  for (const e of EPICS) {
    const r = engine.resolveEpic(e, st.evidence, st.manual);
    for (const s of r.steps) if (s.status === 'done') st.notified[s.key] = 1;
  }
  st.baselined = true;
}

// ---------------------------------------------------------------------------
// Inventory export:  <Character>_<server>-Inventory.txt, next to the Logs folder
// ---------------------------------------------------------------------------

function inventoryPathFor(st) {
  if (st.inventoryFile) return st.inventoryFile;
  if (!logDir) return null;
  return path.join(path.dirname(logDir), `${st.character}_${st.server}-Inventory.txt`);
}

function checkInventory(st) {
  const file = inventoryPathFor(st);
  if (!file) return false;
  let mtime = 0;
  try { mtime = fs.statSync(file).mtimeMs; } catch { return false; }
  if (mtime === st.inventoryMtime) return false;
  return loadInventory(st, file, mtime);
}

function loadInventory(st, file, mtime) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch { return false; }
  const all = engine.parseInventory(text);
  const kept = {};
  for (const [k, n] of Object.entries(all)) if (INDEX.items.has(k)) kept[k] = n;
  st.evidence.inventory = kept;
  st.evidence.inventoryAt = mtime || Date.now();
  st.inventoryMtime = mtime || Date.now();
  st.inventoryFile = file;
  return true;
}

// ---------------------------------------------------------------------------
// Live updates and notifications
// ---------------------------------------------------------------------------

/** Called by the log reader whenever an eqlog file grows. */
function onFileChanged(file) {
  if (!logDir || scanning) return; // the history scan will pick it up
  const who = parseLogName(file);
  if (!who) return;
  const st = loadChar(who.character, who.server);
  const id = charIdOf(who.character, who.server);
  enqueue(file, async () => {
    const changed = await readFrom(file, st);
    if (!pinnedId) activeId = id;
    if (changed) {
      announce(st);
      saveChar(id);
      scheduleEmit();
    } else {
      saveChar(id);
    }
  });
  // The player may have just typed /outputfile inventory.
  clearTimeout(invTimer);
  invTimer = setTimeout(() => {
    if (checkInventory(st)) { announce(st); saveChar(id); scheduleEmit(); }
  }, 2000);
}

/** Tell the overlay about steps that became done on tracked epics. */
function announce(st) {
  if (!st.baselined) { seedBaseline(st); return; }
  for (const e of EPICS) {
    const r = engine.resolveEpic(e, st.evidence, st.manual);
    const fresh = r.steps.filter((s) => s.status === 'done' && !st.notified[s.key]);
    if (!fresh.length) continue;
    for (const s of fresh) st.notified[s.key] = 1;
    if (!st.tracked.includes(e.id)) continue;
    onProgress(progressPayload(e, r, fresh, st));
  }
}

function describeStep(epic, stageId, index, r) {
  const stage = epic.stages.find((s) => s.id === stageId);
  const step = stage && stage.steps[index];
  if (!step) return null;
  const res = r && r.steps.find((s) => s.stageId === stageId && s.index === index);
  return {
    key: `${epic.id}/${stageId}/${index}`,
    stage: stage.name,
    ...step,
    gets: res ? res.gets : [],
    gives: res ? res.gives : [],
  };
}

function progressPayload(epic, r, fresh, st) {
  const stagesDone = r.stages.filter((s) => s.done && fresh.some((f) => f.stageId === s.id));
  return {
    character: st.character,
    epicId: epic.id,
    className: epic.className,
    epicName: epic.name,
    done: fresh.map((f) => describeStep(epic, f.stageId, f.index, r)).filter(Boolean).map((d) => ({ key: d.key, t: d.t, stage: d.stage })),
    stagesDone: stagesDone.map((s) => s.name),
    complete: r.complete,
    progress: r.progress,
    next: r.next ? describeStep(epic, r.next.stageId, r.next.index, r) : null,
  };
}

// ---------------------------------------------------------------------------
// State for the windows
// ---------------------------------------------------------------------------

function scheduleEmit() {
  if (emitTimer) return;
  emitTimer = setTimeout(() => { emitTimer = null; emitState(); }, 250);
}

function emitState() {
  try { onState(getState()); } catch { /* window gone */ }
}

function getState() {
  const id = activeId || pickActive();
  const st = id ? chars.get(id) : null;
  const epics = {};
  if (st) for (const e of EPICS) epics[e.id] = engine.resolveEpic(e, st.evidence, st.manual);
  return {
    dir: logDir,
    scanning: scanning ? { pct: scanning.total ? Math.round((scanning.done / scanning.total) * 100) : 100 } : null,
    characters: [...chars.values()].map((c) => ({ id: charIdOf(c.character, c.server), character: c.character, server: c.server })),
    active: st ? {
      id,
      character: st.character,
      server: st.server,
      tracked: st.tracked,
      manual: st.manual,
      inventoryAt: st.evidence.inventoryAt || 0,
      inventoryFile: inventoryPathFor(st),
      trades: st.evidence.trades.length,
    } : null,
    epics,
  };
}

/** The next step of every tracked epic, for the overlay strip. */
function getNextSteps() {
  const id = activeId || pickActive();
  const st = id ? chars.get(id) : null;
  if (!st) return [];
  const out = [];
  for (const eid of st.tracked) {
    const e = EPICS.find((x) => x.id === eid);
    if (!e) continue;
    const r = engine.resolveEpic(e, st.evidence, st.manual);
    out.push({
      epicId: e.id,
      className: e.className,
      epicName: e.name,
      weapons: e.weapons,
      complete: r.complete,
      progress: r.progress,
      next: r.next ? describeStep(e, r.next.stageId, r.next.index, r) : null,
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Actions from the Epics window
// ---------------------------------------------------------------------------

function active() {
  const id = activeId || pickActive();
  return id ? { id, st: chars.get(id) } : null;
}

/** After a hand edit: nothing the player ticked is announced back to them. */
function afterManualChange(a) {
  for (const e of EPICS) {
    const r = engine.resolveEpic(e, a.st.evidence, a.st.manual);
    for (const s of r.steps) if (s.status === 'done') a.st.notified[s.key] = 1;
  }
  saveChar(a.id);
  emitState();
  return getState();
}

/** Tick (true), untick (false) or clear (null) a step by hand. */
function setManual(key, value) {
  const a = active();
  if (!a || !engine.stepByKey(EPICS, key)) return getState();
  if (value === null || value === undefined) delete a.st.manual[key];
  else a.st.manual[key] = !!value;
  return afterManualChange(a);
}

/** Tick every required step of a stage (value true), or clear the stage's ticks (false). */
function setStage(epicId, stageId, value) {
  const e = EPICS.find((x) => x.id === epicId);
  const stage = e && e.stages.find((s) => s.id === stageId);
  const a = active();
  if (!stage || !a) return getState();
  stage.steps.forEach((s, i) => {
    const key = `${epicId}/${stageId}/${i}`;
    // Optional side steps inside a required stage stay unticked.
    if (!value) delete a.st.manual[key];
    else if (!s.opt || stage.opt) a.st.manual[key] = true;
  });
  return afterManualChange(a);
}

function setTracked(epicId, on) {
  const a = active();
  if (!a || !EPICS.some((e) => e.id === epicId)) return getState();
  const list = a.st.tracked.filter((x) => x !== epicId);
  if (on) list.push(epicId);
  a.st.tracked = list;
  saveChar(a.id);
  emitState();
  return getState();
}

function selectCharacter(id) {
  if (id && chars.has(id)) { pinnedId = id; activeId = id; }
  else { pinnedId = null; activeId = pickActive(); }
  emitState();
  return getState();
}

function importInventory(file) {
  const a = active();
  if (!a) return { ok: false, error: 'No character yet: turn on /log in game first.' };
  if (!loadInventory(a.st, file, (() => { try { return fs.statSync(file).mtimeMs; } catch { return Date.now(); } })())) {
    return { ok: false, error: 'Could not read that file.' };
  }
  announce(a.st);
  saveChar(a.id);
  emitState();
  return { ok: true };
}

/** Forget everything for the active character and read its logs again from the start. */
async function rescan() {
  const a = active();
  if (!a) return getState();
  const keep = { tracked: a.st.tracked, manual: a.st.manual, inventoryFile: a.st.inventoryFile };
  const fresh = { ...blankState(a.st.character, a.st.server), ...keep };
  chars.set(a.id, fresh);
  saveChar(a.id, true);
  await scanHistory();
  return getState();
}

/** Clear manual ticks and tracking for the active character (log evidence stays). */
function resetManual() {
  const a = active();
  if (!a) return getState();
  a.st.manual = {};
  saveChar(a.id);
  emitState();
  return getState();
}

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

/**
 * opts: { storeDir, logDir, onState(state), onProgress(payload) }
 */
function start(opts) {
  storeDir = opts.storeDir || storeDir;
  onState = opts.onState || onState;
  onProgress = opts.onProgress || onProgress;
  logDir = null;
  try { if (opts.logDir && fs.statSync(opts.logDir).isDirectory()) logDir = opts.logDir; } catch { /* missing */ }
  listSavedChars();
  if (!logDir) { activeId = pickActive(); emitState(); return Promise.resolve(); }
  return scanHistory().catch(() => { scanning = null; emitState(); });
}

function stop() {
  for (const id of chars.keys()) saveChar(id, true);
  clearTimeout(invTimer);
}

function getData() {
  return { epics: EPICS, source: SOURCE };
}

module.exports = {
  start,
  stop,
  onFileChanged,
  getState,
  getData,
  getNextSteps,
  setManual,
  setStage,
  setTracked,
  selectCharacter,
  importInventory,
  rescan,
  resetManual,
};
