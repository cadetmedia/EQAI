// Main process: creates the overlay and Epic Quests windows, reads the EQ log, runs the epic
// tracker and handles updates.
const {
  app,
  BrowserWindow,
  ipcMain,
  globalShortcut,
  screen,
  shell,
  Menu,
  dialog,
} = require('electron');
const path = require('path');

// Standard clipboard shortcuts (Ctrl+C/V/X/A) only work when an Edit menu with
// those roles exists. Our windows are frameless / menu-hidden, so register a
// minimal app menu for the accelerators and a right-click Paste menu for inputs.
function enableClipboard(win) {
  win.webContents.on('context-menu', (_e, params) => {
    if (!params.isEditable && !params.selectionText) return;
    const items = [];
    if (params.isEditable) {
      items.push({ role: 'cut' }, { role: 'copy' }, { role: 'paste' });
      items.push({ type: 'separator' }, { role: 'selectAll' });
    } else if (params.selectionText) {
      items.push({ role: 'copy' });
    }
    Menu.buildFromTemplate(items).popup({ window: win });
  });
}

// Security: never let a window navigate away from our bundled pages or spawn a
// new Electron window. External links are handed to the system browser instead.
function hardenWindow(win) {
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) {
      e.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });
  win.webContents.on('will-attach-webview', (e) => e.preventDefault());
}

// Click-through state (shared by the 👆 button and a global toggle hotkey).
let clickThrough = false;
function setClickThrough(on) {
  clickThrough = !!on;
  if (overlayWin && !overlayWin.isDestroyed()) {
    overlayWin.setIgnoreMouseEvents(clickThrough, { forward: true });
    overlayWin.webContents.send('clickthrough:state', clickThrough);
  }
}

// Start/refresh the EQ log reader from settings (auto-discovers when unset).
function startLogReader() {
  const dir = loadSettings().eqLogDir || logReader.autodiscoverDir();
  logReader.start(dir, (c) => {
    if (overlayWin && !overlayWin.isDestroyed()) overlayWin.webContents.send('log:context', c);
  });
  startEpicTracker(dir);
}

// --- Epic tracker --------------------------------------------------------------
// Reads the same logs (all history once, then live) and works out each epic's progress.
let unhookEpicLogs = null;
function sendTo(win, channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}
function startEpicTracker(dir) {
  if (!unhookEpicLogs) unhookEpicLogs = logReader.onFileChange((file) => epicTracker.onFileChanged(file));
  epicTracker.start({
    storeDir: path.join(app.getPath('userData'), 'epics'),
    logDir: dir,
    onState: (state) => {
      sendTo(epicsWin, 'epics:state', state);
      sendTo(overlayWin, 'epics:next', epicTracker.getNextSteps());
    },
    // A tracked epic moved forward: the overlay shows what was done and what comes next.
    onProgress: (p) => sendTo(overlayWin, 'epics:progress', p),
  });
}

const { loadSettings, saveSettings } = require('./settings-store');
const { friendlyLabel, compareVersions } = require('./version');
const logReader = require('./log-reader');
const epicTracker = require('./epics/tracker');
const { autoUpdater } = require('electron-updater');

// Silent auto-update only applies to the INSTALLED build. The portable exe can't
// replace itself, and dev runs aren't packaged, so those fall back to the
// lightweight latest.json check + a "download" link.
const IS_PORTABLE = !!process.env.PORTABLE_EXECUTABLE_DIR;
const CAN_AUTO_UPDATE = app.isPackaged && !IS_PORTABLE;

let overlayWin = null;
let settingsWin = null;
let epicsWin = null;

// Use remembered bounds only if they still fall on a visible display.
function savedOverlayBounds() {
  const b = loadSettings().windowBounds;
  if (!b || typeof b.width !== 'number' || typeof b.height !== 'number') return null;
  const onScreen = screen.getAllDisplays().some((d) => {
    const w = d.workArea;
    return b.x + 40 >= w.x && b.y + 20 >= w.y &&
      b.x + 40 <= w.x + w.width && b.y + 20 <= w.y + w.height;
  });
  return {
    width: Math.max(240, b.width),
    height: Math.max(140, b.height),
    ...(onScreen && typeof b.x === 'number' ? { x: b.x, y: b.y } : {}),
  };
}

let saveBoundsTimer = null;
function persistOverlayBounds() {
  clearTimeout(saveBoundsTimer);
  saveBoundsTimer = setTimeout(() => {
    if (overlayWin && !overlayWin.isDestroyed()) {
      saveSettings({ windowBounds: overlayWin.getBounds() });
    }
  }, 500);
}

// --- Overlay window ----------------------------------------------------------
function createOverlay() {
  const saved = savedOverlayBounds();
  overlayWin = new BrowserWindow({
    width: 380,
    height: 420,
    minWidth: 240,
    minHeight: 140,
    x: 40,
    y: 40,
    ...saved, // remembered size/position, when valid
    frame: false, // no title bar; we draw our own
    transparent: true, // let the rounded corners / translucency show through
    resizable: true, // drag any edge to resize
    alwaysOnTop: true, // float above the game
    skipTaskbar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Keep it above full-screen-ish windows too.
  overlayWin.setAlwaysOnTop(true, 'screen-saver');
  overlayWin.loadFile(path.join(__dirname, 'overlay.html'));
  enableClipboard(overlayWin);
  hardenWindow(overlayWin);

  // Remember where the user puts it / sizes it.
  overlayWin.on('moved', persistOverlayBounds);
  overlayWin.on('resize', persistOverlayBounds);
}

// --- Settings window ---------------------------------------------------------
function openSettings() {
  if (settingsWin) {
    settingsWin.focus();
    return;
  }
  settingsWin = new BrowserWindow({
    width: 460,
    height: 420,
    title: 'EQAI — Settings',
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  settingsWin.setMenuBarVisibility(false);
  settingsWin.loadFile(path.join(__dirname, 'settings.html'));
  enableClipboard(settingsWin);
  hardenWindow(settingsWin);
  settingsWin.on('closed', () => {
    settingsWin = null;
  });
}

// --- Epics window ------------------------------------------------------------
function openEpics(focusEpicId) {
  if (epicsWin && !epicsWin.isDestroyed()) {
    if (epicsWin.isMinimized()) epicsWin.restore();
    epicsWin.show();
    epicsWin.focus();
    if (focusEpicId) epicsWin.webContents.send('epics:focus', focusEpicId);
    return;
  }
  const b = loadSettings().epicsBounds;
  const onScreen = b && typeof b.x === 'number' && screen.getAllDisplays().some((d) => {
    const w = d.workArea;
    return b.x + 40 >= w.x && b.y + 20 >= w.y && b.x + 40 <= w.x + w.width && b.y + 20 <= w.y + w.height;
  });
  epicsWin = new BrowserWindow({
    width: b && b.width ? Math.max(640, b.width) : 980,
    height: b && b.height ? Math.max(420, b.height) : 720,
    ...(onScreen ? { x: b.x, y: b.y } : {}),
    minWidth: 640,
    minHeight: 420,
    title: 'EQAI — Epic Quests',
    backgroundColor: '#0b0b0d',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  epicsWin.setMenuBarVisibility(false);
  epicsWin.loadFile(path.join(__dirname, 'epics.html'), focusEpicId ? { hash: focusEpicId } : undefined);
  enableClipboard(epicsWin);
  hardenWindow(epicsWin);
  let t = null;
  const remember = () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (epicsWin && !epicsWin.isDestroyed()) saveSettings({ epicsBounds: epicsWin.getBounds() });
    }, 500);
  };
  epicsWin.on('moved', remember);
  epicsWin.on('resize', remember);
  epicsWin.on('closed', () => { epicsWin = null; });
}

// --- IPC ---------------------------------------------------------------------
ipcMain.handle('settings:get', () => loadSettings());

ipcMain.handle('settings:set', (_e, next) => {
  const current = loadSettings();
  const saved = saveSettings(next || {});
  if (next && next.eqLogDir !== undefined && next.eqLogDir !== current.eqLogDir) startLogReader();
  return saved;
});

ipcMain.handle('log:get', () => logReader.getContext());

ipcMain.handle('dialog:pick-folder', async () => {
  const res = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  return res.canceled || !res.filePaths.length ? null : res.filePaths[0];
});

// Epic tracker
ipcMain.handle('epics:data', () => epicTracker.getData());
ipcMain.handle('epics:state', () => epicTracker.getState());
ipcMain.handle('epics:next', () => epicTracker.getNextSteps());
ipcMain.handle('epics:set-step', (_e, { key, value }) => epicTracker.setManual(String(key), value === null ? null : !!value));
ipcMain.handle('epics:set-stage', (_e, { epicId, stageId, value }) => epicTracker.setStage(String(epicId), String(stageId), !!value));
ipcMain.handle('epics:track', (_e, { epicId, on }) => epicTracker.setTracked(String(epicId), !!on));
ipcMain.handle('epics:select-character', (_e, id) => epicTracker.selectCharacter(id ? String(id) : null));
ipcMain.handle('epics:rescan', () => epicTracker.rescan());
ipcMain.handle('epics:reset-manual', () => epicTracker.resetManual());
ipcMain.handle('epics:import-inventory', async () => {
  const res = await dialog.showOpenDialog(epicsWin || undefined, {
    title: 'Choose your inventory export (/outputfile inventory)',
    properties: ['openFile'],
    filters: [{ name: 'Inventory export', extensions: ['txt'] }],
  });
  if (res.canceled || !res.filePaths.length) return { ok: false, canceled: true };
  return epicTracker.importInventory(res.filePaths[0]);
});
ipcMain.on('overlay:open-epics', (_e, epicId) => openEpics(typeof epicId === 'string' ? epicId : null));

// Current app version + friendly label + which update mode is in effect.
ipcMain.handle('app:version', () => {
  const version = app.getVersion();
  return { version, label: friendlyLabel(version), autoUpdate: CAN_AUTO_UPDATE, portable: IS_PORTABLE };
});

// Portable / dev fallback: read latest.json and compare versions ourselves.
async function checkLatestJson() {
  const current = app.getVersion();
  const base = { current, currentLabel: friendlyLabel(current), mode: 'manual' };
  const url = loadSettings().updateFeedUrl;
  if (!url) return { ...base, error: 'No update server is configured.' };
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(t);
    if (!res.ok) return { ...base, error: `Update check failed (${res.status}).` };
    const feed = await res.json();
    if (!feed || !feed.version) return { ...base, error: 'Update server returned no version.' };
    const updateAvailable = compareVersions(feed.version, current) > 0;
    return {
      ...base,
      latest: feed.version,
      latestLabel: feed.label || friendlyLabel(feed.version),
      updateAvailable,
      url: feed.url || '',
      notes: feed.notes || '',
    };
  } catch {
    return { ...base, error: 'Could not reach the update server.' };
  }
}

// Manual "Check for updates". Installed build hands off to electron-updater
// (which downloads silently and emits events); everything else uses latest.json.
ipcMain.handle('update:check', async () => {
  const current = app.getVersion();
  if (CAN_AUTO_UPDATE) {
    try {
      autoUpdater.checkForUpdates();
    } catch (err) {
      sendUpdateEvent({ state: 'error', error: err.message || String(err) });
    }
    return { mode: 'auto', current, currentLabel: friendlyLabel(current) };
  }
  return checkLatestJson();
});

// Installed build: apply the downloaded update now. (true, true) = silent
// install (no wizard/UAC thanks to the per-user one-click installer) then relaunch.
ipcMain.on('update:install', () => {
  if (CAN_AUTO_UPDATE) autoUpdater.quitAndInstall(true, true);
});

function sendUpdateEvent(ev) {
  if (overlayWin && !overlayWin.isDestroyed()) {
    overlayWin.webContents.send('update:event', ev);
  }
}

// Wire electron-updater for the installed build: download silently, then prompt
// the user to restart to apply.
function setupAutoUpdater() {
  if (!CAN_AUTO_UPDATE) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', (info) => {
    sendUpdateEvent({ state: 'downloading', version: info.version, label: friendlyLabel(info.version) });
  });
  autoUpdater.on('update-not-available', () => {
    sendUpdateEvent({ state: 'none' });
  });
  autoUpdater.on('update-downloaded', (info) => {
    sendUpdateEvent({ state: 'ready', version: info.version, label: friendlyLabel(info.version) });
  });
  autoUpdater.on('error', (err) => {
    sendUpdateEvent({ state: 'error', error: (err && err.message) || String(err) });
  });

  // Check shortly after launch (give the overlay time to attach its listener).
  setTimeout(() => autoUpdater.checkForUpdates().catch(() => {}), 3000);
}

// Open cited source links in the user's real browser, not inside the overlay.
ipcMain.on('open-external', (_e, url) => {
  if (typeof url === 'string' && /^https?:\/\//i.test(url)) shell.openExternal(url);
});

ipcMain.on('overlay:open-settings', () => openSettings());
ipcMain.on('overlay:toggle-clickthrough', () => setClickThrough(!clickThrough));
// A locked overlay forwards mouse moves; hovering its header asks for clicks back until the
// pointer leaves, so the unlock pin can be pressed without the global hotkey.
ipcMain.on('overlay:capture', (_e, on) => {
  if (!clickThrough || !overlayWin || overlayWin.isDestroyed()) return;
  overlayWin.setIgnoreMouseEvents(!on, { forward: true });
});

// Resize driven by the in-UI corner grip. Clamp to the window's minimums.
ipcMain.on('overlay:resize', (_e, { w, h }) => {
  if (!overlayWin) return;
  overlayWin.setSize(Math.max(240, Math.round(w)), Math.max(140, Math.round(h)));
});

// --- Lifecycle ---------------------------------------------------------------
// Single-instance lock: a second launch just focuses the existing overlay.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (overlayWin && !overlayWin.isDestroyed()) {
      if (overlayWin.isMinimized()) overlayWin.restore();
      overlayWin.show();
      overlayWin.focus();
    }
  });

  app.whenReady().then(() => {
    // A minimal menu with edit roles registers the Ctrl+C/V/X/A accelerators.
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'editMenu' }]));

    createOverlay();
    setupAutoUpdater();
    startLogReader();

    // Toggle click-through from anywhere, so it can never trap the user.
    globalShortcut.register('CommandOrControl+Shift+X', () => setClickThrough(!clickThrough));

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createOverlay();
    });
  });

  app.on('will-quit', () => { globalShortcut.unregisterAll(); logReader.stop(); epicTracker.stop(); });
  app.on('window-all-closed', () => app.quit());
}
