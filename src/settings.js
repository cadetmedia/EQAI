// Settings window logic: log folder, update server, and the manual update check.
const els = {
  eqlogdir: document.getElementById('eqlogdir'),
  feedurl: document.getElementById('feedurl'),
  ver: document.getElementById('ver'),
  updStatus: document.getElementById('upd-status'),
  status: document.getElementById('status'),
};

(async () => {
  const s = await window.api.getSettings();
  els.eqlogdir.value = s.eqLogDir || '';
  els.feedurl.value = s.updateFeedUrl || '';
  try {
    const v = await window.api.getVersion();
    els.ver.textContent = v.label;
  } catch { els.ver.textContent = '—'; }
})();

// Manual "Check for updates".
document.getElementById('check').addEventListener('click', async () => {
  els.updStatus.textContent = 'Checking…';
  const res = await window.api.checkUpdate();
  if (res.mode === 'auto') {
    els.updStatus.textContent = "Checking… you'll be prompted in the overlay to restart when an update is ready.";
  } else if (res.error) {
    els.updStatus.textContent = `⚠ ${res.error}`;
  } else if (res.updateAvailable) {
    els.updStatus.textContent = `⬆ ${res.latestLabel} available — `;
    if (res.url) {
      const dl = document.createElement('a');
      dl.href = '#';
      dl.textContent = 'Download';
      dl.addEventListener('click', (e) => { e.preventDefault(); window.api.openExternal(res.url); });
      els.updStatus.appendChild(dl);
    } else {
      els.updStatus.appendChild(document.createTextNode('see release page'));
    }
  } else {
    els.updStatus.textContent = "✓ You're on the latest version";
  }
});

// Browse for the EQ log folder.
document.getElementById('browse-log').addEventListener('click', async () => {
  const dir = await window.api.pickFolder();
  if (dir) els.eqlogdir.value = dir;
});

document.getElementById('save').addEventListener('click', async () => {
  await window.api.saveSettings({
    eqLogDir: els.eqlogdir.value.trim(),
    updateFeedUrl: els.feedurl.value.trim(),
  });
  els.status.textContent = 'Saved ✓';
  setTimeout(() => (els.status.textContent = ''), 2000);
});
