// Renderer logic for the overlay panel. Talks to main only through window.api.
const messagesEl = document.getElementById('messages');
const inputEl = document.getElementById('input');
const pendingThumb = document.getElementById('pending-thumb');
const thumbImg = document.getElementById('thumb');

let pendingImage = null; // data URL of a captured region waiting to be sent

// Conversation memory: prior turns sent with each question so follow-ups keep
// context. Capped to keep token use reasonable. Reset by the Clear button.
let history = [];
const MAX_HISTORY = 12;

// Active answer bubbles keyed by request id (receives ai:delta chunks).
const streams = new Map();
let reqCounter = 0;
// The model returns ONLY this when it can't answer within the allowed sources;
// we hold the display until we know the stream isn't just this marker.
const SENTINEL = 'NO_ANSWER_IN_SCOPE';

function addMessage(role, text, imageDataUrl) {
  const el = document.createElement('div');
  el.className = `msg ${role}`;
  if (imageDataUrl) {
    const img = document.createElement('img');
    img.src = imageDataUrl;
    el.appendChild(img);
  }
  if (text) {
    const span = document.createElement('span');
    span.textContent = text;
    el.appendChild(span);
  }
  messagesEl.appendChild(el);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return el;
}

// --- Minimal, safe markdown -> HTML (escapes first, then adds our own tags) ---
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
// URL char class excludes whitespace, quotes and angle brackets so a URL can't
// break out of the data-url attribute. The title shows the real destination so a
// link labelled one thing but pointing elsewhere is visible on hover.
function mdLink(text, url) {
  return `<a href="#" data-url="${url}" title="${url}">${text}</a>`;
}
function inlineMd(s) {
  s = s.replace(/`([^`]+)`/g, (_m, c) => `<code>${c}</code>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)"'<>]+)\)/g, (_m, t, u) => mdLink(t, u));
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s)"'<>]+)/g, (_m, pre, u) => `${pre}${mdLink(u, u)}`);
  return s;
}
function renderMarkdown(text) {
  const lines = escapeHtml(text || '').split('\n');
  let html = '';
  let inUl = false;
  let inOl = false;
  let inCode = false;
  let codeBuf = [];
  const closeLists = () => {
    if (inUl) { html += '</ul>'; inUl = false; }
    if (inOl) { html += '</ol>'; inOl = false; }
  };
  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      if (inCode) { html += `<pre><code>${codeBuf.join('\n')}</code></pre>`; codeBuf = []; inCode = false; }
      else { closeLists(); inCode = true; }
      continue;
    }
    if (inCode) { codeBuf.push(line); continue; }
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) { closeLists(); html += `<div class="md-h">${inlineMd(h[2])}</div>`; continue; }
    const ul = line.match(/^\s*[-*]\s+(.*)$/);
    if (ul) { if (!inUl) { closeLists(); html += '<ul>'; inUl = true; } html += `<li>${inlineMd(ul[1])}</li>`; continue; }
    const ol = line.match(/^\s*\d+\.\s+(.*)$/);
    if (ol) { if (!inOl) { closeLists(); html += '<ol>'; inOl = true; } html += `<li>${inlineMd(ol[1])}</li>`; continue; }
    if (line.trim() === '') { closeLists(); html += '<div class="md-gap"></div>'; continue; }
    closeLists();
    html += `<div>${inlineMd(line)}</div>`;
  }
  if (inCode) html += `<pre><code>${codeBuf.join('\n')}</code></pre>`;
  closeLists();
  return html;
}

// Cited/markdown links open in the real browser.
messagesEl.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-url]');
  if (a) { e.preventDefault(); window.api.openExternal(a.dataset.url); }
});

function setPendingImage(dataUrl) {
  pendingImage = dataUrl;
  if (dataUrl) {
    thumbImg.src = dataUrl;
    pendingThumb.classList.remove('hidden');
  } else {
    pendingThumb.classList.add('hidden');
  }
}

async function send(presetText, opts = {}) {
  const text = (presetText != null ? presetText : inputEl.value).trim();
  if (!text && !pendingImage) return;

  // Make sure an account is linked before spending a (their) API call.
  if (!connected) {
    await checkConnection();
    if (!connected) {
      showConnectPrompt();
      return;
    }
  }

  const scope = opts.scope || 'trusted';
  // Escalation re-asks the same question wider — don't re-add the user bubble.
  if (!opts.noUserBubble) addMessage('user', text, pendingImage);
  const imageToSend = opts.noUserBubble ? null : pendingImage;
  if (presetText == null && !opts.noUserBubble) {
    inputEl.value = '';
    inputEl.style.height = 'auto';
  }
  if (!opts.noUserBubble) setPendingImage(null);

  // Create the answer bubble; streamed tokens land in `body` as they arrive.
  // Each request has its own id so concurrent streams never cross wires.
  const reqId = ++reqCounter;
  const el = document.createElement('div');
  el.className = 'msg ai';
  const body = document.createElement('div');
  body.className = 'answer';
  body.textContent = scope === 'trusted' ? 'Searching your trusted EverQuest Legends sources…'
    : scope === 'close' ? 'Searching Project 1999 (classic EQ)…' : 'Searching the wider web…';
  el.appendChild(body);
  messagesEl.appendChild(el);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  streams.set(reqId, { body, buf: '', committed: false });

  const res = await window.api.ask({ text, imageDataUrl: imageToSend, history, reqId, scope, forceFresh: !!opts.forceFresh });
  streams.delete(reqId);

  if (!res.ok) {
    el.className = 'msg error';
    el.textContent = `⚠ ${res.error}`;
    return;
  }
  if (res.notFound) {
    renderNotFound(el, text, res);
    return;
  }
  finishAnswer(el, body, res);
  if (res.cached) addCachedBadge(el, text);
  history.push({ role: 'user', text: text || '[sent a screenshot]' });
  history.push({ role: 'assistant', text: res.answer || '' });
  if (history.length > MAX_HISTORY) history = history.slice(-MAX_HISTORY);
}

// "Not found in scope" card with an optional button to search the next tier.
function renderNotFound(el, text, res) {
  el.className = 'msg ai notfound';
  el.innerHTML = '';
  const p = document.createElement('div');
  p.textContent = res.scope === 'close'
    ? 'No answer found in your trusted or close (classic-EQ) sources.'
    : 'No answer found in your trusted EverQuest Legends sources.';
  el.appendChild(p);
  const sub = document.createElement('div');
  sub.className = 'nf-sub';
  if (res.escalateTo === 'close') sub.textContent = 'Project 1999 (classic EQ) may have it, but Legends could differ.';
  else if (res.escalateTo === 'outside') sub.textContent = 'Want me to search the wider web? Results would be unconfirmed for Legends.';
  else sub.textContent = 'No wider sources are configured to search.';
  el.appendChild(sub);
  if (res.escalateTo) {
    const btn = document.createElement('button');
    btn.textContent = res.escalateTo === 'close' ? '🔍 Search Project 1999 (close)' : '🌐 Search the wider web (outside)';
    btn.style.marginTop = '8px';
    btn.addEventListener('click', () => { btn.disabled = true; send(text, { scope: res.escalateTo, noUserBubble: true, forceFresh: true }); });
    el.appendChild(btn);
  }
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

// Cached-answer badge with a one-tap refresh that re-asks the AI fresh.
function addCachedBadge(el, text) {
  const row = document.createElement('div');
  row.className = 'cached-badge';
  row.appendChild(document.createTextNode('⚡ Instant answer from local cache · '));
  const refresh = document.createElement('a');
  refresh.href = '#';
  refresh.textContent = 'ask fresh';
  refresh.addEventListener('click', (e) => { e.preventDefault(); send(text, { forceFresh: true }); });
  row.appendChild(refresh);
  el.appendChild(row);
}

// Finalize a streamed answer: authoritative text, source-trust banner, citations.
function finishAnswer(el, body, res) {
  // Prefer the authoritative final text (rendered as markdown); otherwise keep
  // whatever streamed in as plain text.
  if (res.answer) body.innerHTML = renderMarkdown(res.answer);
  else if (body.dataset.started !== '1') body.textContent = '(empty response)';

  const banner = document.createElement('div');
  if (!res.searched || !res.citations.length) {
    banner.className = 'srcbanner warn';
    banner.textContent = '⚠ No sources cited — this may be general knowledge, not verified for EverQuest Legends.';
  } else if (res.usedOutside) {
    banner.className = 'srcbanner warn';
    banner.textContent = '⚠ Used an OUTSIDE source (not EQ Legends, not a close classic-EQ source) — see flagged links below.';
  } else if (res.usedClose) {
    banner.className = 'srcbanner close';
    banner.textContent = '≈ Includes a CLOSE classic-EQ source (e.g. Project 1999) — usually right, but Legends may differ on drops/spawns.';
  } else {
    banner.className = 'srcbanner ok';
    banner.textContent = '✓ Answered from your trusted EverQuest Legends sources.';
  }
  el.insertBefore(banner, body);

  if (res.citations && res.citations.length) {
    const srcWrap = document.createElement('div');
    srcWrap.className = 'sources';
    const head = document.createElement('div');
    head.className = 'sources-head';
    head.textContent = 'Sources';
    srcWrap.appendChild(head);

    for (const c of res.citations) {
      const row = document.createElement('div');
      row.className = 'source-row';
      const tier = c.tier || (c.trusted ? 'trusted' : 'outside');
      const tag = document.createElement('span');
      tag.className = 'tag ' + tier;
      tag.textContent = tier;
      const link = document.createElement('a');
      link.href = '#'; // never a real navigable href
      link.className = 'source-link';
      link.textContent = c.title || c.host || c.url;
      link.title = c.url;
      link.addEventListener('click', (e) => {
        e.preventDefault();
        window.api.openExternal(c.url);
      });
      row.appendChild(tag);
      row.appendChild(link);
      srcWrap.appendChild(row);
    }
    el.appendChild(srcWrap);
  }

  // Copy-answer button.
  const copyBtn = document.createElement('button');
  copyBtn.className = 'copy-btn';
  copyBtn.textContent = '⧉ Copy';
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(res.answer || '');
      copyBtn.textContent = '✓ Copied';
      setTimeout(() => { copyBtn.textContent = '⧉ Copy'; }, 1500);
    } catch { /* ignore */ }
  });
  el.appendChild(copyBtn);

  messagesEl.scrollTop = messagesEl.scrollHeight;
}

// Streamed tokens are routed to the bubble for their request id. While the
// buffered text could still be the "not found" sentinel, keep the placeholder
// so NO_ANSWER_IN_SCOPE never flashes on screen.
window.api.onAiDelta(({ id, chunk }) => {
  const s = streams.get(id);
  if (!s) return;
  s.buf += chunk;
  if (!s.committed) {
    const t = s.buf.trimStart();
    if (t === '' || SENTINEL.startsWith(t)) return; // still possibly the sentinel — hold
    s.committed = true;
  }
  s.body.textContent = s.buf;
  messagesEl.scrollTop = messagesEl.scrollHeight;
});

// Live EQ-log context strip (zone / character), updated as the log changes.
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

// --- Epic tracker ---------------------------------------------------------------
// The strip under the log bar shows the next step of each tracked epic; when the log shows a step
// finished, a card lists what was done and what to do next (where, who, what to bring).
const epicbar = document.getElementById('epicbar');
const asList = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const bare = (spec) => String(spec).split('|')[0].trim();

function el(tag, cls, ...kids) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  for (const k of kids.flat()) if (k != null && k !== false) n.append(k);
  return n;
}
function where(step) {
  return [step.zone, step.loc ? `loc ${step.loc}` : null].filter(Boolean).join(' · ');
}

function renderEpicBar(list) {
  const rows = (list || []).filter((x) => x.next || x.complete);
  epicbar.textContent = '';
  if (!rows.length) { epicbar.classList.add('hidden'); return; }
  for (const x of rows.slice(0, 3)) {
    epicbar.append(el('div', 'eb-row',
      el('span', 'eb-cls', `⚔ ${x.className}`),
      el('span', 'eb-pct', x.complete ? 'done' : `${x.progress.pct}%`),
      el('span', 'eb-what', x.complete ? 'Epic complete!' : x.next.t),
      x.next && x.next.zone ? el('span', 'eb-where', `· ${x.next.zone}`) : null));
  }
  epicbar.dataset.epic = rows[0].epicId;
  epicbar.classList.remove('hidden');
}
epicbar.addEventListener('click', () => window.api.openEpics(epicbar.dataset.epic || null));
window.api.onEpicNext(renderEpicBar);
window.api.getEpicNext().then(renderEpicBar).catch(() => {});

function epicQuestion(p) {
  const n = p.next;
  const who = asList(n.mob).concat(asList(n.npc));
  return `I'm on the ${p.className} epic in EverQuest Legends ("${n.stage}"). My next step: ${n.t}.` +
    (n.zone ? ` Zone: ${n.zone}.` : '') +
    (who.length ? ` Where exactly is ${who.join(' / ')}, how do I get there, and any tips?` : ' Any tips?');
}

window.api.onEpicProgress((p) => {
  const card = el('div', 'msg epic');
  const head = p.complete
    ? `⚔ ${p.className} epic complete! Grats!`
    : p.stagesDone.length
      ? `⚔ ${p.className} epic: section done (${p.stagesDone.join(', ')})`
      : `⚔ ${p.className} epic: step done`;
  card.append(el('div', 'ep-head', head));
  const done = el('ul', 'ep-done');
  for (const d of p.done.slice(0, 4)) done.append(el('li', null, `✓ ${d.t}`));
  if (p.done.length > 4) done.append(el('li', null, `…and ${p.done.length - 4} more`));
  card.append(done);

  const n = p.next;
  if (n) {
    card.append(el('div', 'ep-next-label', `Next · ${n.stage} · ${p.progress.pct}%`));
    card.append(el('div', 'ep-next', n.t));
    const w = where(n);
    if (w) card.append(el('div', 'ep-line', '📍 ', el('b', null, w)));
    const who = asList(n.npc).map((x) => `🗣 ${x}`).concat(asList(n.mob).map((x) => `⚔ ${x}${n.lvl ? ` (L${n.lvl})` : ''}`));
    if (who.length) card.append(el('div', 'ep-line', who.join('   ')));
    const bring = (n.gives || []).map((g) => `${g.have ? '✓' : '✗'} ${g.label}`);
    if (bring.length) card.append(el('div', 'ep-line', 'Bring: ', el('b', null, bring.join(', '))));
    const gets = asList(n.get).map(bare);
    if (gets.length) card.append(el('div', 'ep-line', 'You get: ', el('b', null, gets.join(', '))));
    if (n.say) card.append(el('div', 'ep-say', `Say: ${n.say}`));
    if (n.warn) card.append(el('div', 'ep-warn', `⚠ ${n.warn}`));
    if (n.note) card.append(el('div', 'ep-line', n.note));
  }
  const acts = el('div', 'ep-acts');
  const open = el('button', null, 'Open Epics');
  open.addEventListener('click', () => window.api.openEpics(p.epicId));
  acts.append(open);
  if (n) {
    const ask = el('button', null, '💬 Ask EQAI');
    ask.addEventListener('click', () => send(epicQuestion(p)));
    acts.append(ask);
  }
  card.append(acts);
  messagesEl.appendChild(card);
  messagesEl.scrollTop = messagesEl.scrollHeight;
});

// "Ask EQAI" from the Epics window lands here and is sent like a typed question.
window.api.onOverlayAsk((text) => send(text));

// Surface a failed hotkey registration instead of silently ignoring it.
window.api.onHotkeyFailed((accel) => {
  addMessage('error', `⚠ Couldn't register the capture hotkey "${accel}" — it may be in use by another app. Pick a different one in ⚙ Settings.`);
});

async function capture() {
  const dataUrl = await window.api.startCapture();
  if (dataUrl) {
    setPendingImage(dataUrl);
    inputEl.focus();
    if (!inputEl.value) inputEl.placeholder = 'Ask about this capture… (or just Send)';
  }
}

// --- Wiring ------------------------------------------------------------------
document.getElementById('btn-send').addEventListener('click', () => send());
document.getElementById('btn-capture').addEventListener('click', capture);
document.getElementById('btn-settings').addEventListener('click', () => window.api.openSettings());
document.getElementById('btn-epics').addEventListener('click', () => window.api.openEpics());
document.getElementById('btn-clear').addEventListener('click', () => {
  messagesEl.innerHTML = '';
  setPendingImage(null);
  history = []; // forget the conversation
});

// Quick-prompt chips: one tap sends a common question (using any pending capture).
document.querySelectorAll('#quickbar .chip').forEach((chip) => {
  chip.addEventListener('click', () => send(chip.dataset.prompt));
});
document.getElementById('thumb-remove').addEventListener('click', () => setPendingImage(null));

// Transparency slider: fades the panel background (text stays readable).
// Remembered per-machine via localStorage.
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

document.getElementById('btn-opacity').addEventListener('click', () => {
  opacityPop.classList.toggle('hidden');
});
opacityRange.addEventListener('input', () => {
  applyPanelAlpha(Number(opacityRange.value));
  try { localStorage.setItem('panelOpacity', opacityRange.value); } catch { /* ignore */ }
});

// Click-through: when active, mouse events pass to the game. Main owns the state
// and also exposes a global hotkey (Ctrl+Shift+X) so it can never trap the user.
const ctBtn = document.getElementById('btn-clickthrough');
ctBtn.addEventListener('click', () => window.api.toggleClickThrough());
ctBtn.title = 'Toggle click-through (Ctrl+Shift+X to undo if the panel stops responding)';
window.api.onClickThroughState((on) => ctBtn.classList.toggle('active', !!on));

// Enter sends; Shift+Enter makes a newline. Auto-grow the textarea.
inputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    send();
  }
});
inputEl.addEventListener('input', () => {
  inputEl.style.height = 'auto';
  inputEl.style.height = Math.min(inputEl.scrollHeight, 120) + 'px';
});

// Visible resize grip: drag the bottom-right corner to resize the frameless
// window. Uses screen coordinates + pointer capture so it keeps tracking even if
// the cursor briefly leaves the window.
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
  if (pending) {
    window.api.resizeTo(pending.w, pending.h);
    pending = null;
  }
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

// Captures triggered by the global hotkey land here.
window.api.onCaptureResult((dataUrl) => {
  setPendingImage(dataUrl);
  inputEl.focus();
});

// --- Account connection state -----------------------------------------------
let connected = false;

async function checkConnection() {
  try {
    const s = await window.api.getConnected();
    connected = Boolean(s && s.connected);
  } catch {
    connected = false;
  }
  return connected;
}

function showConnectPrompt() {
  const el = document.createElement('div');
  el.className = 'msg ai';
  const p = document.createElement('div');
  p.textContent =
    'Welcome to EQAI! To start, connect your own AI account — your key stays on this ' +
    'PC and all usage is billed to your account. Click below, pick a provider, paste a ' +
    'key, then hit "Test connection".';
  el.appendChild(p);
  const btn = document.createElement('button');
  btn.textContent = '⚙ Connect your AI account';
  btn.style.marginTop = '8px';
  btn.addEventListener('click', () => window.api.openSettings());
  el.appendChild(btn);
  messagesEl.appendChild(el);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function showReady() {
  addMessage('ai', 'EQAI is ready, traveler. Ask a question about EverQuest Legends, or hit 📷 (Ctrl+Shift+A) to capture part of the screen and ask about it. Every answer is searched from your trusted sources and cited.');
}

// Show an "update available" banner with a Download button.
function showUpdateBanner(res) {
  const el = document.createElement('div');
  el.className = 'msg ai update';
  const p = document.createElement('div');
  const strong = document.createElement('b');
  strong.textContent = '⬆ Update available: ';
  const latest = document.createTextNode(String(res.latestLabel || ''));
  const have = document.createElement('span');
  have.style.color = 'var(--amber-dim)';
  have.textContent = ` (you have ${res.currentLabel || ''})`;
  p.appendChild(strong);
  p.appendChild(latest);
  p.appendChild(have);
  el.appendChild(p);
  if (res.notes) {
    const n = document.createElement('div');
    n.style.cssText = 'margin-top:4px;color:var(--amber-dim);font-size:12px;';
    n.textContent = res.notes;
    el.appendChild(n);
  }
  if (res.url) {
    const btn = document.createElement('button');
    btn.textContent = '⬇ Download update';
    btn.addEventListener('click', () => window.api.openExternal(res.url));
    el.appendChild(btn);
  }
  messagesEl.appendChild(el);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

async function autoCheckUpdate() {
  try {
    const res = await window.api.checkUpdate();
    if (res && res.updateAvailable) showUpdateBanner(res);
  } catch {
    /* silent on launch — the manual button in Settings reports errors */
  }
}

// A single reusable banner for the installed build's silent-update progress.
let updBannerEl = null;
function updBanner() {
  if (!updBannerEl || updBannerEl.parentNode !== messagesEl) {
    updBannerEl = document.createElement('div');
    updBannerEl.className = 'msg ai update';
    messagesEl.appendChild(updBannerEl);
  }
  updBannerEl.innerHTML = '';
  return updBannerEl;
}

function handleUpdateEvent(ev) {
  if (!ev) return;
  if (ev.state === 'downloading') {
    const el = updBanner();
    const p = document.createElement('div');
    p.textContent = `⬇ Downloading update${ev.label ? ' ' + ev.label : ''}…`;
    el.appendChild(p);
  } else if (ev.state === 'ready') {
    const el = updBanner();
    const p = document.createElement('div');
    const b = document.createElement('b');
    b.textContent = `✅ Update ready${ev.label ? ': ' + ev.label : ''}`;
    p.appendChild(b);
    p.appendChild(document.createTextNode(' — restart to apply.'));
    el.appendChild(p);
    const btn = document.createElement('button');
    btn.textContent = '↻ Restart & install';
    btn.addEventListener('click', () => window.api.installUpdate());
    el.appendChild(btn);
  }
  // 'none' / 'error' are surfaced by the manual check in Settings, not here.
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

(async () => {
  let autoUpdate = false;
  try {
    const v = await window.api.getVersion();
    document.getElementById('version').textContent = v.label;
    autoUpdate = !!v.autoUpdate;
  } catch { /* ignore */ }

  await checkConnection();
  if (connected) showReady();
  else showConnectPrompt();

  if (autoUpdate) {
    // Installed build: electron-updater downloads in the background and emits
    // events; we just listen and prompt to restart when it's ready.
    window.api.onUpdateEvent(handleUpdateEvent);
  } else {
    // Portable / dev: lightweight latest.json check with a download link.
    autoCheckUpdate();
  }
})();

// After connecting in Settings, returning focus to the overlay refreshes state.
window.addEventListener('focus', async () => {
  if (connected) return;
  const was = connected;
  await checkConnection();
  if (connected && !was) {
    messagesEl.innerHTML = '';
    showReady();
  }
});
