const { app, BrowserWindow, ipcMain, Menu, shell, dialog, nativeTheme } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os');
const { execFile } = require('child_process');

const isMac = process.platform === 'darwin';
let win;
const dataFile = () => path.join(app.getPath('userData'), 'cadence-data.json');
const run = (cmd, args, timeout = 4000) => new Promise((res, rej) =>
  execFile(cmd, args, { timeout, maxBuffer: 4 << 20 }, (e, out) => (e ? rej(e) : res(out))));

// ---------- persistence: atomic write + rolling backup ----------
function writeAtomic(text) {
  const f = dataFile(), tmp = f + '.tmp';
  fs.mkdirSync(path.dirname(f), { recursive: true });
  JSON.parse(text);                                   // never persist something we couldn't read back
  fs.writeFileSync(tmp, text);
  if (fs.existsSync(f)) fs.copyFileSync(f, f + '.bak');
  fs.renameSync(tmp, f);
}
ipcMain.handle('store:load', () => {
  const f = dataFile();
  for (const [file, note] of [[f, null], [f + '.bak', 'Your main data file was unreadable, so the latest backup was restored.']]) {
    try { if (fs.existsSync(file)) { const data = fs.readFileSync(file, 'utf8'); JSON.parse(data); return { data, note }; } } catch (e) {
      try { fs.renameSync(file, `${file}.corrupt-${Date.now()}`); } catch (_) {}
    }
  }
  return { data: null, note: null };
});
ipcMain.handle('store:save', (_e, text) => { writeAtomic(String(text)); return true; });
ipcMain.on('store:saveSync', (e, text) => { try { writeAtomic(String(text)); e.returnValue = true; } catch (err) { e.returnValue = false; } });
ipcMain.handle('store:path', () => dataFile());
ipcMain.handle('data:export', async (_e, text) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: `cadence-backup-${new Date().toISOString().slice(0, 10)}.json`, filters: [{ name: 'JSON', extensions: ['json'] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, text); return r.filePath;
});
ipcMain.handle('data:import', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const text = fs.readFileSync(r.filePaths[0], 'utf8'); JSON.parse(text); return text;
});
ipcMain.handle('theme:set', (_e, t) => { nativeTheme.themeSource = ['light', 'dark', 'system'].includes(t) ? t : 'light'; return true; });

// ---------- read-only system information ----------
let lastCpu = os.cpus();
function cpuUsage() {
  const now = os.cpus(); let idle = 0, total = 0;
  now.forEach((c, i) => { const p = lastCpu[i]?.times || c.times;
    for (const k of Object.keys(c.times)) { const d = c.times[k] - (p[k] || 0); total += d; if (k === 'idle') idle += d; } });
  lastCpu = now; return total ? Math.round((1 - idle / total) * 100) : 0;
}
async function memory() {
  const total = os.totalmem(); let used = total - os.freemem(), pressure = null;
  if (isMac) {
    try {
      const vm = await run('vm_stat', []); const ps = +(/page size of (\d+)/.exec(vm) || [0, 16384])[1];
      const g = k => +(new RegExp(k + ':\\s+(\\d+)').exec(vm) || [0, 0])[1] * ps;
      used = g('Pages active') + g('Pages wired down') + g('Pages occupied by compressor');
    } catch (e) {}
    try { const p = await run('memory_pressure', ['-Q']); const m = /free percentage:\s*(\d+)%/.exec(p);
      if (m) pressure = { freePct: +m[1], level: +m[1] > 40 ? 'normal' : +m[1] > 20 ? 'elevated' : 'high' }; } catch (e) {}
  }
  return { total, used: Math.min(used, total), pressure };
}
ipcMain.handle('sys:metrics', async () => {
  let disk = null; try { const s = fs.statfsSync('/'); disk = { total: s.blocks * s.bsize, free: s.bavail * s.bsize }; } catch (e) {}
  return { cpu: cpuUsage(), cores: os.cpus().length, load: os.loadavg()[0], mem: await memory(), disk, uptime: os.uptime() };
});
ipcMain.handle('sys:info', async () => {
  let version = os.release(), build = '';
  if (isMac) try { version = (await run('sw_vers', ['-productVersion'])).trim(); build = (await run('sw_vers', ['-buildVersion'])).trim(); } catch (e) {}
  return { model: os.cpus()[0]?.model || '', version, build, host: os.hostname(), platform: process.platform };
});
ipcMain.handle('sys:battery', async () => {
  if (!isMac) return null;
  try {
    const out = await run('ioreg', ['-rn', 'AppleSmartBattery', '-w0']);
    if (!out.trim()) return null;
    const n = k => { const m = new RegExp('"' + k + '"\\s*=\\s*(-?\\d+)').exec(out); return m ? +m[1] : null; };
    const yes = k => new RegExp('"' + k + '"\\s*=\\s*Yes').test(out);
    const design = n('DesignCapacity'), max = n('NominalChargeCapacity') ?? n('AppleRawMaxCapacity'); // same basis as System Settings' "Maximum Capacity"
    return { cycles: n('CycleCount'), design, max, health: design && max ? Math.round(max / design * 100) : null,
      percent: n('CurrentCapacity'), charging: yes('IsCharging'), plugged: yes('ExternalConnected') };
  } catch (e) { return null; }
});

// ---------- user-initiated file scans (macOS may ask permission for these folders) ----------
const home = os.homedir(), DL = path.join(home, 'Downloads'), DESK = path.join(home, 'Desktop');
function scan(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).filter(d => !d.name.startsWith('.')).map(d => {
    try { const st = fs.lstatSync(path.join(dir, d.name)); return { name: d.name, dir: d.isDirectory(), size: d.isDirectory() ? null : st.size, mtime: st.mtimeMs }; } catch (e) { return null; }
  }).filter(Boolean).slice(0, 2000);
}
const guard = fn => async (...a) => { try { return { ok: true, value: await fn(...a) }; } catch (e) { return { ok: false, error: e.code === 'EPERM' || e.code === 'EACCES' ? 'macOS blocked access. Allow Cadence under System Settings → Privacy & Security → Files and Folders.' : e.message }; } };
ipcMain.handle('fs:scanDownloads', guard(() => scan(DL)));
ipcMain.handle('fs:scanDesktop', guard(() => scan(DESK)));
ipcMain.handle('fs:listApps', guard(() => fs.readdirSync('/Applications').filter(n => n.endsWith('.app')).map(n => n.slice(0, -4)).sort()));
ipcMain.handle('fs:reveal', guard((_e, kind, name) => {
  const base = { downloads: DL, desktop: DESK, apps: '/Applications' }[kind]; if (!base) throw new Error('Unknown location');
  const p = path.join(base, path.basename(name) + (kind === 'apps' ? '.app' : '')); shell.showItemInFolder(p); return true;
}));
// Only ever moves to the Trash (recoverable), only inside ~/Downloads, only after a native confirmation.
ipcMain.handle('fs:trashDownloads', guard(async (_e, names) => {
  if (!Array.isArray(names) || !names.length) return { trashed: 0, failed: [] };
  const clean = [...new Set(names.map(n => path.basename(String(n))))];
  const r = await dialog.showMessageBox(win, { type: 'warning', buttons: ['Cancel', 'Move to Trash'], defaultId: 0, cancelId: 0,
    message: `Move ${clean.length} item${clean.length > 1 ? 's' : ''} from Downloads to the Trash?`,
    detail: clean.slice(0, 12).join('\n') + (clean.length > 12 ? `\n…and ${clean.length - 12} more` : '') + '\n\nNothing is permanently deleted. You can restore items from the Trash.' });
  if (r.response !== 1) return { trashed: 0, failed: [], cancelled: true };
  let trashed = 0; const failed = [];
  for (const n of clean) { try { await shell.trashItem(path.join(DL, n)); trashed++; } catch (e) { failed.push(n); } }
  return { trashed, failed };
}));
ipcMain.handle('sys:loginItems', guard(async () => {
  const out = await run('osascript', ['-e', 'tell application "System Events" to get the name of every login item'], 8000);
  return out.trim() ? out.trim().split(/,\s*/) : [];
}));
const PANES = { updates: 'x-apple.systempreferences:com.apple.Software-Update-Settings.extension', login: 'x-apple.systempreferences:com.apple.LoginItems-Settings.extension',
  storage: 'x-apple.systempreferences:com.apple.settings.Storage', battery: 'x-apple.systempreferences:com.apple.Battery-Settings.extension' };
ipcMain.handle('sys:openSettings', (_e, pane) => PANES[pane] ? shell.openExternal(PANES[pane]).then(() => true) : false);

// ---------- workspace shortcuts ----------
function findApp(name) {
  const want = name.toLowerCase().replace(/\.app$/, '');
  for (const root of ['/Applications', path.join(home, 'Applications'), '/System/Applications']) {
    let top; try { top = fs.readdirSync(root, { withFileTypes: true }); } catch (e) { continue; }
    for (const d of top) { // exact, then versioned ("Adobe Premiere Pro 2025")
      if (d.name.toLowerCase().startsWith(want) && d.name.endsWith('.app')) return path.join(root, d.name);
      if (d.isDirectory() && !d.name.endsWith('.app') && d.name.toLowerCase().startsWith(want)) {
        try { const inner = fs.readdirSync(path.join(root, d.name)).find(n => n.endsWith('.app') && n.toLowerCase().startsWith(want)); if (inner) return path.join(root, d.name, inner); } catch (e) {}
      }
    }
  }
  return null;
}
ipcMain.handle('launch', guard(async (_e, sc) => {
  if (!sc || typeof sc.target !== 'string' || !sc.target.trim()) throw new Error('Nothing to open');
  if (sc.type === 'url') { const u = new URL(/^[a-z]+:/i.test(sc.target) ? sc.target : 'https://' + sc.target);
    if (!['http:', 'https:'].includes(u.protocol)) throw new Error('Only http(s) links can be opened'); await shell.openExternal(u.href); return true; }
  if (sc.type === 'folder') { const e = await shell.openPath(sc.target.replace(/^~/, home)); if (e) throw new Error(e); return true; }
  if (sc.type === 'app') { const p = sc.target.startsWith('/') ? sc.target : findApp(sc.target);
    if (!p) throw new Error(`Couldn't find an app named “${sc.target}” in Applications`); const e = await shell.openPath(p); if (e) throw new Error(e); return true; }
  throw new Error('Unknown shortcut type');
}));
ipcMain.handle('pick:path', async (_e, kind) => {
  const r = await dialog.showOpenDialog(win, { properties: kind === 'app' ? ['openFile'] : ['openDirectory'], defaultPath: kind === 'app' ? '/Applications' : home });
  return r.canceled ? null : r.filePaths[0];
});

// ---------- window + menu ----------
function createWindow() {
  win = new BrowserWindow({ width: 1200, height: 800, minWidth: 940, minHeight: 620, show: false,
    titleBarStyle: isMac ? 'hiddenInset' : 'default', trafficLightPosition: { x: 18, y: 18 },
    vibrancy: isMac ? 'sidebar' : undefined, visualEffectState: 'followWindow', backgroundColor: isMac ? '#00000000' : '#ffffff',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
}
const send = c => () => win?.webContents.send('command', c);
const go = (label, id, n) => ({ label, accelerator: `CmdOrCtrl+${n}`, click: send('nav:' + id) });
function buildMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { label: 'File', submenu: [
      { label: 'New Task', accelerator: 'CmdOrCtrl+N', click: send('new-task') },
      { label: 'Capture Idea', accelerator: 'CmdOrCtrl+Shift+I', click: send('new-idea') },
      { label: 'Start / Pause Focus', accelerator: 'CmdOrCtrl+Shift+P', click: send('toggle-focus') },
      { type: 'separator' }, isMac ? { role: 'close' } : { role: 'quit' }] },
    { role: 'editMenu' },
    { label: 'Go', submenu: [go('Today', 'dashboard', 1), go('Reset', 'reset', 2), go('Focus', 'focus', 3), go('Creative Lab', 'creative', 4),
      go('Habits', 'habits', 5), go('Reflection', 'reflection', 6), go('Mac Maintenance', 'mac', 7), go('Workspaces', 'workspaces', 8), go('Analytics', 'analytics', 9), go('Settings', 'settings', 0)] },
    { role: 'viewMenu' }, { role: 'windowMenu' },
  ]));
}
app.whenReady().then(() => { buildMenu(); createWindow(); app.on('activate', () => BrowserWindow.getAllWindows().length || createWindow()); });
app.on('window-all-closed', () => { if (!isMac) app.quit(); });
