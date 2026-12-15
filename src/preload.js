// Secure bridge between the renderer windows and the main process.
// The renderer never gets Node — only these named channels.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Overlay
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (next) => ipcRenderer.invoke('settings:set', next),
  openSettings: () => ipcRenderer.send('overlay:open-settings'),
  toggleClickThrough: () => ipcRenderer.send('overlay:toggle-clickthrough'),
  // While locked (click-through), hovering the header takes the mouse back so the pin can be pressed.
  captureMouse: (on) => ipcRenderer.send('overlay:capture', !!on),
  onClickThroughState: (cb) => ipcRenderer.on('clickthrough:state', (_e, on) => cb(on)),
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
  onEpicState: (cb) => ipcRenderer.on('epics:state', (_e, s) => cb(s)),
  onEpicNext: (cb) => ipcRenderer.on('epics:next', (_e, n) => cb(n)),
  onEpicProgress: (cb) => ipcRenderer.on('epics:progress', (_e, p) => cb(p)),
  onEpicFocus: (cb) => ipcRenderer.on('epics:focus', (_e, id) => cb(id)),
});
