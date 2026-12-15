// Overlay panel, in the EverQuest Companion overlays' style: one row per tracked epic (status,
// class, weapon, then the next step and what it needs), a toast-style card when the log shows a
// step done, update notices, and the bg / text-size footer. Talks to main only through window.api.
const $ = (id) => document.getElementById(id);
const rowsEl = $('rows');
const noticesEl = $('notices');
const MAX_NOTICES = 3;

const CLASS_ABBR = {
  Bard: 'BRD', Beastlord: 'BST', Berserker: 'BER', Cleric: 'CLR', Druid: 'DRU', Enchanter: 'ENC',
  Magician: 'MAG', Monk: 'MNK', Necromancer: 'NEC', Paladin: 'PAL', Ranger: 'RNG', Rogue: 'ROG',
  'Shadow Knight': 'SHD', Shaman: 'SHM', Warrior: 'WAR', Wizard: 'WIZ',
};
const asList = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const bare = (spec) => String(spec).split('|')[0].trim();
const isLocked = () => document.body.classList.contains('locked');

/** Build an element; text is always added as text, never parsed as HTML. */
function el(tag, cls, ...kids) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  for (const k of kids.flat()) if (k != null && k !== false && k !== '') n.append(k);
  return n;
}
function onClick(node, fn) { node.addEventListener('click', fn); return node; }

// ---------------------------------------------------------------------------
// Rows: one per tracked epic
// ---------------------------------------------------------------------------
function chipsFor(n) {
  const chips = [];
  const where = [n.zone, n.loc ? `loc ${n.loc}` : null].filter(Boolean).join(' · ');
  if (where) chips.push(el('span', 'chip place', where));
  for (const npc of asList(n.npc)) chips.push(el('span', 'chip place', `→ ${npc}`));
  for (const mob of asList(n.mob)) chips.push(el('span', 'chip place', `⚔ ${mob}${n.lvl ? ` L${n.lvl}` : ''}`));
  for (const g of n.gives || []) chips.push(el('span', `chip${g.have ? ' held' : ''}`, `${g.have ? '✓ ' : ''}${g.count > 1 ? `${g.count}× ` : ''}${g.label}`));
  for (const spec of asList(n.get)) chips.push(el('span', 'chip get', `+ ${bare(spec)}`));
  return chips;
}

function renderRows(list) {
  rowsEl.textContent = '';
  const rows = list || [];
  const done = rows.filter((x) => x.complete).length;
  $('tail').textContent = rows.length ? `${done}/${rows.length}` : '';
  if (!rows.length) {
    rowsEl.append(el('div', 'empty',
      'No tracked epic. ',
      onClick(el('span', 'link', 'Open Epic Quests'), () => { if (!isLocked()) window.api.openEpics(); }),
      ' and star (☆) your class epic: its next step shows here, and a card pops up when your log shows a step done.'));
    return;
  }
  for (const x of rows) {
    const row = el('div', `row${x.complete ? ' done' : ''}`,
      el('span', 'status', x.complete ? 'DONE' : `${x.progress.done}/${x.progress.total}`),
      el('span', 'cls', CLASS_ABBR[x.className] || x.className),
      el('span', 'weapon', (x.weapons || [x.epicName]).join(' / ')),
      x.complete ? null : el('span', 'pct', `${x.progress.pct}%`));
    if (!x.complete && x.next) {
      const n = x.next;
      row.append(...[
        el('div', 'line stage', n.stage),
        el('div', 'line step', n.t),
        el('div', 'line chips', chipsFor(n)),
        n.say ? el('div', 'line say', `Say: ${n.say}`) : null,
        n.warn ? el('div', 'line warn', `⚠ ${n.warn}`) : null,
      ].filter(Boolean));
    }
    row.setAttribute('role', 'button');
    row.setAttribute('aria-label', `Open the ${x.className} epic`);
    onClick(row, () => { if (!isLocked()) window.api.openEpics(x.epicId); });
    rowsEl.append(row);
  }
}
window.api.onEpicNext(renderRows);
window.api.getEpicNext().then(renderRows).catch(() => renderRows([]));

// ---------------------------------------------------------------------------
// Notices (toast cards)
// ---------------------------------------------------------------------------
function notice(kind, tag, ...body) {
  const card = el('div', `notice ${kind}`);
  const close = onClick(el('button', 'n-close', '✕'), () => card.remove());
  close.setAttribute('aria-label', 'Dismiss');
  card.append(el('div', 'n-head', el('span', 'n-tag', tag), close), ...body.filter(Boolean));
  return card;
}
function pushNotice(card) {
  noticesEl.prepend(card);
  const all = noticesEl.querySelectorAll('.notice.done');
  for (let i = MAX_NOTICES; i < all.length; i++) all[i].remove();
  $('content').scrollTop = 0;
}

window.api.onEpicProgress((p) => {
  const tag = p.complete
    ? `${p.className} epic complete`
    : p.stagesDone.length ? `${p.className} · section done` : `${p.className} · step done`;
  const done = el('ul', 'n-done');
  for (const d of p.done.slice(0, 3)) done.append(el('li', null, d.t));
  if (p.done.length > 3) done.append(el('li', null, `and ${p.done.length - 3} more`));
  const next = p.complete ? el('div', 'n-next', el('b', null, 'Grats!'))
    : p.next ? el('div', 'n-next', 'Next: ', el('b', null, p.next.t), p.next.zone ? ` · ${p.next.zone}` : '') : null;
  pushNotice(notice('done', tag, done, next, onClick(el('button', 'n-btn', 'Open'), () => window.api.openEpics(p.epicId))));
});

// ---------------------------------------------------------------------------
// Character and zone, from the log
// ---------------------------------------------------------------------------
function renderContext(c) {
  const line = $('context');
  if (!c || !c.connected || (!c.character && !c.zone)) { line.classList.add('hidden'); return; }
  line.textContent = [c.character && `${c.character}${c.level ? ` · L${c.level}` : ''}`, c.zone].filter(Boolean).join(' · ');
  line.classList.remove('hidden');
}
window.api.onLogContext(renderContext);
window.api.getLogContext().then(renderContext).catch(() => {});

// ---------------------------------------------------------------------------
// Header controls: open epics, settings, lock
// ---------------------------------------------------------------------------
onClick($('btn-epics'), () => window.api.openEpics());
onClick($('btn-settings'), () => window.api.openSettings());
onClick($('btn-lock'), () => window.api.toggleClickThrough());
window.api.onClickThroughState((on) => {
  document.body.classList.toggle('locked', !!on);
  const pin = $('btn-lock');
  pin.textContent = on ? '🔓' : '📌';
  pin.setAttribute('aria-label', on ? 'Unlock (interactive)' : 'Lock (click-through)');
  pin.classList.toggle('on', !!on);
  if (!on) document.body.classList.remove('hovering');
});
// Locked, the window ignores clicks but still sees the pointer: over the header it takes the
// mouse back so the unlock pin can be pressed (Ctrl+Shift+X works from anywhere too).
const head = $('head');
head.addEventListener('mouseenter', () => {
  if (!isLocked()) return;
  document.body.classList.add('hovering');
  window.api.captureMouse(true);
});
head.addEventListener('mouseleave', () => {
  if (!isLocked()) return;
  document.body.classList.remove('hovering');
  window.api.captureMouse(false);
});

// ---------------------------------------------------------------------------
// Footer: background opacity and text size, remembered on this PC
// ---------------------------------------------------------------------------
const TEXT_MIN = 0.8;
const TEXT_MAX = 1.6;
const TEXT_STEP = 0.1;
function load(key, fallback) {
  try { const v = Number(localStorage.getItem(key)); return Number.isFinite(v) && v > 0 ? v : fallback; } catch { return fallback; }
}
function save(key, v) { try { localStorage.setItem(key, String(v)); } catch { /* ignore */ } }

let bgAlpha = load('overlayBg', 0.85);
let textScale = load('overlayTextScale', 1);
function applyLook() {
  bgAlpha = Math.min(1, Math.max(0.1, bgAlpha));
  textScale = Math.round(Math.min(TEXT_MAX, Math.max(TEXT_MIN, textScale)) * 10) / 10;
  document.documentElement.style.setProperty('--bg-alpha', String(bgAlpha));
  document.documentElement.style.setProperty('--text-scale', String(textScale));
  $('bg').value = String(bgAlpha);
  $('text-down').disabled = textScale <= TEXT_MIN;
  $('text-up').disabled = textScale >= TEXT_MAX;
  const pct = `${Math.round(textScale * 100)}%`;
  $('text-down').setAttribute('aria-label', `Smaller text (${pct})`);
  $('text-up').setAttribute('aria-label', `Larger text (${pct})`);
}
$('bg').addEventListener('input', () => { bgAlpha = Number($('bg').value); applyLook(); save('overlayBg', bgAlpha); });
onClick($('text-down'), () => { textScale -= TEXT_STEP; applyLook(); save('overlayTextScale', textScale); });
onClick($('text-up'), () => { textScale += TEXT_STEP; applyLook(); save('overlayTextScale', textScale); });
applyLook();

// ---------------------------------------------------------------------------
// Resize grip: the window is frameless, so the corner drags its size.
// ---------------------------------------------------------------------------
const grip = $('resize-grip');
let resizing = false;
let start = null;
let pending = null;
let rafId = 0;
function applyResize() {
  rafId = 0;
  if (pending) { window.api.resizeTo(pending.w, pending.h); pending = null; }
}
grip.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  resizing = true;
  start = { x: e.screenX, y: e.screenY, w: window.innerWidth, h: window.innerHeight };
  grip.setPointerCapture(e.pointerId);
});
grip.addEventListener('pointermove', (e) => {
  if (!resizing) return;
  pending = { w: start.w + (e.screenX - start.x), h: start.h + (e.screenY - start.y) };
  if (!rafId) rafId = requestAnimationFrame(applyResize);
});
grip.addEventListener('pointerup', (e) => {
  resizing = false;
  try { grip.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
});

// ---------------------------------------------------------------------------
// Updates
// ---------------------------------------------------------------------------
// Portable / dev build: "update available" with a Download button.
function showUpdateAvailable(res) {
  const body = el('div', 'n-body', el('b', null, String(res.latestLabel || '')), ` is out (you have ${res.currentLabel || ''}).`,
    res.notes ? el('div', null, res.notes) : null);
  const card = notice('update', 'Update available', body,
    res.url ? onClick(el('button', 'n-btn', 'Download'), () => window.api.openExternal(res.url)) : null);
  noticesEl.prepend(card);
}

// Installed build: one reusable card for the silent download.
let updCard = null;
function handleUpdateEvent(ev) {
  if (!ev || (ev.state !== 'downloading' && ev.state !== 'ready')) return; // errors show in Settings
  if (updCard) updCard.remove();
  updCard = ev.state === 'downloading'
    ? notice('update', 'Updating', el('div', 'n-body', `Downloading${ev.label ? ` ${ev.label}` : ''}…`))
    : notice('update', 'Update ready', el('div', 'n-body', el('b', null, ev.label || 'A new version'), ' is ready. Restart to apply.'),
      onClick(el('button', 'n-btn', 'Restart & install'), () => window.api.installUpdate()));
  noticesEl.prepend(updCard);
}

(async () => {
  let autoUpdate = false;
  try { autoUpdate = !!(await window.api.getVersion()).autoUpdate; } catch { /* ignore */ }
  if (autoUpdate) {
    window.api.onUpdateEvent(handleUpdateEvent);
  } else {
    try {
      const res = await window.api.checkUpdate();
      if (res && res.updateAvailable) showUpdateAvailable(res);
    } catch { /* silent on launch: the button in Settings reports errors */ }
  }
})();
