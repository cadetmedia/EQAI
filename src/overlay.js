// Overlay panel: the next step of every tracked epic, a card when the log shows a step finished,
// the live zone/character strip, and update banners. Talks to main only through window.api.
const noticesEl = document.getElementById('notices');
const trackedEl = document.getElementById('tracked');
const MAX_NOTICES = 4;

const asList = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const bare = (spec) => String(spec).split('|')[0].trim();

/** Build an element; text is always added as text, never parsed as HTML. */
function el(tag, cls, ...kids) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  for (const k of kids.flat()) if (k != null && k !== false) n.append(k);
  return n;
}
function button(label, onClick, cls) {
  const b = el('button', cls || null, label);
  b.addEventListener('click', onClick);
  return b;
}

// ---------------------------------------------------------------------------
// Step details shared by the tracked cards and the "step done" cards
// ---------------------------------------------------------------------------
function stepDetails(n) {
  const out = [];
  const where = [n.zone, n.loc ? `loc ${n.loc}` : null].filter(Boolean).join(' · ');
  if (where) out.push(el('div', 'ep-line', '📍 ', el('b', null, where)));
  const who = asList(n.npc).map((x) => `🗣 ${x}`)
    .concat(asList(n.mob).map((x) => `⚔ ${x}${n.lvl ? ` (L${n.lvl})` : ''}`));
  if (who.length) out.push(el('div', 'ep-line', who.join('   ')));
  const bring = (n.gives || []).map((g) => `${g.have ? '✓' : '✗'} ${g.label}`);
  if (bring.length) out.push(el('div', 'ep-line', 'Bring: ', el('b', null, bring.join(', '))));
  const gets = asList(n.get).map(bare);
  if (gets.length) out.push(el('div', 'ep-line', 'You get: ', el('b', null, gets.join(', '))));
  if (n.say) out.push(el('div', 'ep-say', `Say: ${n.say}`));
  if (n.warn) out.push(el('div', 'ep-warn', `⚠ ${n.warn}`));
  if (n.note) out.push(el('div', 'ep-line', n.note));
  return out;
}

// ---------------------------------------------------------------------------
// Tracked epics: always-visible next step
// ---------------------------------------------------------------------------
function renderTracked(list) {
  trackedEl.textContent = '';
  const rows = list || [];
  if (!rows.length) {
    trackedEl.append(el('div', 'empty',
      el('div', 'empty-title', 'No epic tracked yet'),
      el('div', null, 'Open Epic Quests and star (☆) your class epic. Its next step shows here, and a card pops up each time your log shows a step done.'),
      button('⚔ Open Epic Quests', () => window.api.openEpics(), 'primary')));
    return;
  }
  for (const x of rows) {
    const card = el('div', `track${x.complete ? ' complete' : ''}`);
    const head = el('div', 'tr-head',
      el('span', 'tr-cls', `⚔ ${x.className}`),
      el('span', 'tr-pct', x.complete ? 'complete' : `${x.progress.done}/${x.progress.total} · ${x.progress.pct}%`));
    const bar = el('div', 'tr-bar', el('span'));
    bar.firstChild.style.width = `${x.progress.pct}%`;
    card.append(head, bar);
    if (x.complete) {
      card.append(el('div', 'tr-next', 'Epic complete. Grats!'));
    } else if (x.next) {
      card.append(el('div', 'tr-stage', x.next.stage), el('div', 'tr-next', x.next.t), ...stepDetails(x.next));
    }
    card.addEventListener('click', (e) => { if (!e.target.closest('button')) window.api.openEpics(x.epicId); });
    card.title = 'Open this epic';
    trackedEl.append(card);
  }
}
window.api.onEpicNext(renderTracked);
window.api.getEpicNext().then(renderTracked).catch(() => renderTracked([]));

// ---------------------------------------------------------------------------
// "Step done" cards
// ---------------------------------------------------------------------------
function addNotice(card) {
  noticesEl.prepend(card);
  while (noticesEl.querySelectorAll('.notice.epic').length > MAX_NOTICES) {
    const all = noticesEl.querySelectorAll('.notice.epic');
    all[all.length - 1].remove();
  }
  document.getElementById('main').scrollTop = 0;
}
function dismissible(card) {
  const x = button('✕', () => card.remove(), 'close');
  x.title = 'Dismiss';
  card.append(x);
  return card;
}

window.api.onEpicProgress((p) => {
  const card = el('div', 'notice epic');
  const head = p.complete
    ? `${p.className} epic complete! Grats!`
    : p.stagesDone.length
      ? `${p.className}: section done (${p.stagesDone.join(', ')})`
      : `${p.className}: step done`;
  card.append(el('div', 'ep-head', `✓ ${head}`));
  const done = el('ul', 'ep-done');
  for (const d of p.done.slice(0, 4)) done.append(el('li', null, d.t));
  if (p.done.length > 4) done.append(el('li', null, `…and ${p.done.length - 4} more`));
  card.append(done);
  // The full details of the next step are on the epic's card below; one line is enough here.
  if (p.next) card.append(el('div', 'ep-next', el('span', 'ep-next-label', 'Next: '), p.next.t, p.next.zone ? el('span', 'muted', ` · ${p.next.zone}`) : null));
  card.append(el('div', 'ep-acts', button('Open Epics', () => window.api.openEpics(p.epicId))));
  addNotice(dismissible(card));
});

// ---------------------------------------------------------------------------
// Live EQ-log context strip (zone / character)
// ---------------------------------------------------------------------------
const logbar = document.getElementById('logbar');
function renderLog(c) {
  if (!c || !c.connected) { logbar.classList.add('hidden'); return; }
  const bits = [];
  if (c.zone) bits.push(`📍 ${c.zone}`);
  if (c.character) bits.push(`🧙 ${c.character}${c.level ? ` · L${c.level}` : ''}`);
  logbar.textContent = bits.length ? bits.join('    ') : '📜 Log connected';
  logbar.classList.remove('hidden');
}
window.api.onLogContext(renderLog);
window.api.getLogContext().then(renderLog).catch(() => {});

// ---------------------------------------------------------------------------
// Title bar buttons
// ---------------------------------------------------------------------------
document.getElementById('btn-epics').addEventListener('click', () => window.api.openEpics());
document.getElementById('btn-settings').addEventListener('click', () => window.api.openSettings());

// Transparency slider: fades the panel background (text stays readable). Remembered per machine.
const opacityPop = document.getElementById('opacity-pop');
const opacityRange = document.getElementById('opacity-range');
function applyPanelAlpha(pct) {
  const alpha = Math.max(15, Math.min(100, pct)) / 100;
  document.documentElement.style.setProperty('--panel-alpha', String(alpha));
}
try {
  const saved = localStorage.getItem('panelOpacity');
  if (saved) { opacityRange.value = saved; applyPanelAlpha(Number(saved)); }
} catch { /* ignore */ }
document.getElementById('btn-opacity').addEventListener('click', () => opacityPop.classList.toggle('hidden'));
opacityRange.addEventListener('input', () => {
  applyPanelAlpha(Number(opacityRange.value));
  try { localStorage.setItem('panelOpacity', opacityRange.value); } catch { /* ignore */ }
});

// Click-through: mouse events pass to the game. Main owns the state and also has a global
// hotkey (Ctrl+Shift+X) so it can never trap the user.
const ctBtn = document.getElementById('btn-clickthrough');
ctBtn.addEventListener('click', () => window.api.toggleClickThrough());
ctBtn.title = 'Toggle click-through (Ctrl+Shift+X to undo if the panel stops responding)';
window.api.onClickThroughState((on) => ctBtn.classList.toggle('active', !!on));

// Resize grip: drag the bottom-right corner of the frameless window. Screen coordinates and
// pointer capture keep it tracking even if the cursor leaves the window.
const grip = document.getElementById('resize-grip');
let resizing = false;
let startX = 0;
let startY = 0;
let startW = 0;
let startH = 0;
let pending = null;
let rafId = 0;
function applyResize() {
  rafId = 0;
  if (pending) { window.api.resizeTo(pending.w, pending.h); pending = null; }
}
grip.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  resizing = true;
  startX = e.screenX;
  startY = e.screenY;
  startW = window.innerWidth;
  startH = window.innerHeight;
  grip.setPointerCapture(e.pointerId);
  document.body.style.userSelect = 'none';
});
grip.addEventListener('pointermove', (e) => {
  if (!resizing) return;
  pending = { w: startW + (e.screenX - startX), h: startH + (e.screenY - startY) };
  if (!rafId) rafId = requestAnimationFrame(applyResize);
});
grip.addEventListener('pointerup', (e) => {
  resizing = false;
  try { grip.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
  document.body.style.userSelect = '';
});

// ---------------------------------------------------------------------------
// Updates
// ---------------------------------------------------------------------------
// Portable / dev build: "update available" with a Download button.
function showUpdateBanner(res) {
  const card = el('div', 'notice update',
    el('div', null, el('b', null, '⬆ Update available: '), String(res.latestLabel || ''),
      el('span', 'muted', ` (you have ${res.currentLabel || ''})`)));
  if (res.notes) card.append(el('div', 'muted small', res.notes));
  if (res.url) card.append(button('⬇ Download update', () => window.api.openExternal(res.url)));
  noticesEl.prepend(dismissible(card));
}

// Installed build: one reusable banner for the silent download.
let updBannerEl = null;
function handleUpdateEvent(ev) {
  if (!ev || (ev.state !== 'downloading' && ev.state !== 'ready')) return; // errors show in Settings
  if (!updBannerEl || !updBannerEl.isConnected) {
    updBannerEl = el('div', 'notice update');
    noticesEl.prepend(updBannerEl);
  }
  updBannerEl.textContent = '';
  if (ev.state === 'downloading') {
    updBannerEl.append(el('div', null, `⬇ Downloading update${ev.label ? ` ${ev.label}` : ''}…`));
  } else {
    updBannerEl.append(
      el('div', null, el('b', null, `✅ Update ready${ev.label ? `: ${ev.label}` : ''}`), ' — restart to apply.'),
      button('↻ Restart & install', () => window.api.installUpdate()));
  }
}

(async () => {
  let autoUpdate = false;
  try {
    const v = await window.api.getVersion();
    document.getElementById('version').textContent = v.label;
    autoUpdate = !!v.autoUpdate;
  } catch { /* ignore */ }
  if (autoUpdate) {
    window.api.onUpdateEvent(handleUpdateEvent);
  } else {
    try {
      const res = await window.api.checkUpdate();
      if (res && res.updateAvailable) showUpdateBanner(res);
    } catch { /* silent on launch: the button in Settings reports errors */ }
  }
})();
