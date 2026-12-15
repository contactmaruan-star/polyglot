// The only bridge between the sandboxed UI and the system. Every call is a narrow, named capability.
const { contextBridge, ipcRenderer } = require('electron');
const call = (ch, ...a) => ipcRenderer.invoke(ch, ...a);
contextBridge.exposeInMainWorld('cadence', {
  platform: process.platform,
  storeLoad: () => call('store:load'),
  storeSave: t => call('store:save', t),
  storeSaveSync: t => ipcRenderer.sendSync('store:saveSync', t),
  dataPath: () => call('store:path'),
  exportData: t => call('data:export', t),
  importData: () => call('data:import'),
  setTheme: t => call('theme:set', t),
  metrics: () => call('sys:metrics'),
  battery: () => call('sys:battery'),
  sysInfo: () => call('sys:info'),
  scanDownloads: () => call('fs:scanDownloads'),
  trashDownloads: names => call('fs:trashDownloads', names),
  scanDesktop: () => call('fs:scanDesktop'),
  listApps: () => call('fs:listApps'),
  loginItems: () => call('sys:loginItems'),
  reveal: (kind, name) => call('fs:reveal', kind, name),
  openSettings: pane => call('sys:openSettings', pane),
  launch: sc => call('launch', sc),
  pickPath: kind => call('pick:path', kind),
  onCommand: fn => ipcRenderer.on('command', (_e, c) => fn(c)),
});
