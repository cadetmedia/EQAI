// Secure bridge between the renderer windows and the main process.
// The renderer never gets Node or the API key — only these named channels.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Overlay
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (next) => ipcRenderer.invoke('settings:set', next),
  getConnected: () => ipcRenderer.invoke('app:connected'),
  ask: (payload) => ipcRenderer.invoke('ai:ask', payload),
  onAiDelta: (cb) => ipcRenderer.on('ai:delta', (_e, ev) => cb(ev)),
  testConnection: (payload) => ipcRenderer.invoke('ai:test', payload),
  listModels: (payload) => ipcRenderer.invoke('ai:models', payload),
  startCapture: () => ipcRenderer.invoke('capture:start'),
  onCaptureResult: (cb) =>
    ipcRenderer.on('capture:result', (_e, dataUrl) => cb(dataUrl)),
  openSettings: () => ipcRenderer.send('overlay:open-settings'),
  toggleClickThrough: () => ipcRenderer.send('overlay:toggle-clickthrough'),
  onClickThroughState: (cb) => ipcRenderer.on('clickthrough:state', (_e, on) => cb(on)),
  onHotkeyFailed: (cb) => ipcRenderer.on('hotkey:failed', (_e, accel) => cb(accel)),
  resizeTo: (w, h) => ipcRenderer.send('overlay:resize', { w, h }),
  openExternal: (url) => ipcRenderer.send('open-external', url),
  getVersion: () => ipcRenderer.invoke('app:version'),
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  getLogContext: () => ipcRenderer.invoke('log:get'),
  onLogContext: (cb) => ipcRenderer.on('log:context', (_e, c) => cb(c)),
  pickFolder: () => ipcRenderer.invoke('dialog:pick-folder'),
  installUpdate: () => ipcRenderer.send('update:install'),
  onUpdateEvent: (cb) => ipcRenderer.on('update:event', (_e, ev) => cb(ev)),

  // Epic tracker
  openEpics: (epicId) => ipcRenderer.send('overlay:open-epics', epicId),
  getEpicData: () => ipcRenderer.invoke('epics:data'),
  getEpicState: () => ipcRenderer.invoke('epics:state'),
  getEpicNext: () => ipcRenderer.invoke('epics:next'),
  setEpicStep: (key, value) => ipcRenderer.invoke('epics:set-step', { key, value }),
  setEpicStage: (epicId, stageId, value) => ipcRenderer.invoke('epics:set-stage', { epicId, stageId, value }),
  trackEpic: (epicId, on) => ipcRenderer.invoke('epics:track', { epicId, on }),
  selectEpicCharacter: (id) => ipcRenderer.invoke('epics:select-character', id),
  rescanEpics: () => ipcRenderer.invoke('epics:rescan'),
  resetEpicTicks: () => ipcRenderer.invoke('epics:reset-manual'),
  importInventory: () => ipcRenderer.invoke('epics:import-inventory'),
  askAboutEpic: (text) => ipcRenderer.send('epics:ask', text),
  onEpicState: (cb) => ipcRenderer.on('epics:state', (_e, s) => cb(s)),
  onEpicNext: (cb) => ipcRenderer.on('epics:next', (_e, n) => cb(n)),
  onEpicProgress: (cb) => ipcRenderer.on('epics:progress', (_e, p) => cb(p)),
  onEpicFocus: (cb) => ipcRenderer.on('epics:focus', (_e, id) => cb(id)),
  onOverlayAsk: (cb) => ipcRenderer.on('overlay:ask', (_e, text) => cb(text)),

  // Selector window
  getSelectorImage: () => ipcRenderer.invoke('selector:image'),
  submitSelection: (rect) => ipcRenderer.send('selector:done', rect),
});
