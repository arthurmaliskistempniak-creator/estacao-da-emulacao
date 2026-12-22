const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gamehub', {
  getLibrary: () => ipcRenderer.invoke('get-library'),
  getCover: (id, variant) => ipcRenderer.invoke('get-cover', id, variant),
  launch: (id) => ipcRenderer.invoke('launch', id),
  patchSave: (patch) => ipcRenderer.invoke('patch-save', patch),
  openEmulator: (id) => ipcRenderer.invoke('open-emulator', id),
  revealEmulator: (id) => ipcRenderer.send('reveal-emulator', id),
  listStickers: () => ipcRenderer.invoke('list-stickers'),
  openStickers: () => ipcRenderer.send('open-stickers'),
  quit: () => ipcRenderer.send('quit'),
  toggleFullscreen: () => ipcRenderer.send('toggle-fullscreen'),
  setFullscreen: (on) => ipcRenderer.send('set-fullscreen', !!on),
  pickFolder: (opts) => ipcRenderer.invoke('pick-folder', opts),
  pickFile: (opts) => ipcRenderer.invoke('pick-file', opts),
  listDrives: () => ipcRenderer.invoke('list-drives'),
  onboardingInfo: () => ipcRenderer.invoke('onboarding-info'),
  onboardingPreview: (p) => ipcRenderer.invoke('onboarding-preview', p),
  onboardingSave: (p) => ipcRenderer.invoke('onboarding-save', p),
  openConfig: () => ipcRenderer.send('open-config'),
  onEmulatorExit: (cb) => ipcRenderer.on('emulator-exit', (_e, data) => cb(data))
});
