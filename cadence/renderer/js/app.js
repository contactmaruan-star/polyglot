import { load, state, subscribe, flush, notify, loadNote, today } from './store.js';
import { h, icon } from './ui.js';
import { nav } from './nav.js';
import { onTick, remainingSec, isRunning, pause, resume } from './timers.js';
import { fmtClock } from './logic.js';
import dashboard from './views/dashboard.js';
import reset from './views/reset.js';
import focus from './views/focus.js';
import creative, { ideaModal } from './views/creative.js';
import habits from './views/habits.js';
import reflection from './views/reflection.js';
import mac from './views/mac.js';
import workspaces from './views/workspaces.js';
import analytics from './views/analytics.js';
import settings from './views/settings.js';

const VIEWS = [
  ['dashboard', 'Today', 'home', dashboard], ['reset', 'Reset', 'reset', reset], ['focus', 'Focus', 'focus', focus],
  ['creative', 'Creative Lab', 'spark', creative], ['habits', 'Habits', 'check', habits], ['reflection', 'Reflection', 'book', reflection],
  ['mac', 'Mac Maintenance', 'laptop', mac], ['workspaces', 'Workspaces', 'layers', workspaces], ['analytics', 'Analytics', 'chart', analytics],
  ['settings', 'Settings', 'gear', settings],
];
const main = document.getElementById('main'), navEl = document.getElementById('nav'), pillEl = document.getElementById('pill');
let cleanups = [];

function applyTheme() {
  const t = state.settings.theme, dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  window.cadence?.setTheme(t);
}
function renderNav() {
  navEl.replaceChildren(...VIEWS.flatMap(([id, label, ico], i) => [
    i === 8 ? h('div', { class: 'navsep' }) : null,
    h('button', { class: 'navbtn' + (nav.view === id ? ' on' : ''), 'aria-current': nav.view === id ? 'page' : null, onclick: () => nav.go(id) },
      icon(ico, 17), label, h('kbd', {}, '⌘' + ((i + 1) % 10)))].filter(Boolean)));
}
function renderView() {
  cleanups.forEach(f => f()); cleanups = [];
  const ctx = { rerender: renderView, onTick: fn => { cleanups.push(onTick(fn)); }, params: nav.params };
  const keep = document.activeElement?.dataset?.k, pos = document.activeElement?.selectionStart, top = main.scrollTop;
  const el = VIEWS.find(v => v[0] === nav.view)[3](ctx);
  main.replaceChildren(el); main.scrollTop = top;
  if (keep) { const n = main.querySelector(`[data-k="${keep}"]`); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }
}
nav.go = (id, params = {}) => { nav.view = id; nav.params = params; main.scrollTop = 0; renderNav(); renderView(); };

// Sidebar pill: running focus session is visible from anywhere.
function renderPill() {
  const a = state.active;
  if (!a) { if (pillEl.firstChild) pillEl.replaceChildren(); return; }
  let b = pillEl.firstChild;
  if (!b) { b = h('button', { class: 'pill', onclick: () => nav.go('focus') }, h('div', { class: 'label' }, ''), h('div', { class: 't' }), h('div', { class: 'l' })); pillEl.append(b); }
  b.children[0].textContent = isRunning() ? 'Focusing' : 'Paused';
  b.children[1].textContent = fmtClock(remainingSec(a));
  b.children[2].textContent = a.taskTitle || (a.kind === 'deep' ? 'Deep work' : 'Focus session');
}
onTick(renderPill);

document.addEventListener('toast', e => {
  const t = h('div', { class: 'toast ' + e.detail.kind, role: 'status' }, e.detail.text);
  document.getElementById('toasts').append(t); setTimeout(() => t.remove(), e.detail.kind === 'error' ? 6000 : 2800);
});

// ---- keyboard: ⌘1…⌘0 navigate, ⌘N new task, ⇧⌘I idea, ⇧⌘P focus pause/resume ----
function command(c) {
  if (c.startsWith('nav:')) return nav.go(c.slice(4));
  if (c === 'new-task') { nav.go('dashboard'); setTimeout(() => document.getElementById('quick-task')?.focus(), 30); }
  if (c === 'new-idea') ideaModal();
  if (c === 'toggle-focus') { if (!state.active) nav.go('focus'); else isRunning() ? pause() : resume(); }
}
window.cadence?.onCommand(command);
if (!window.cadence) { // browser fallback (the desktop app uses native menu accelerators)
  document.documentElement.classList.add('web');
  addEventListener('keydown', e => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
    const idx = '1234567890'.indexOf(e.key);
    if (idx >= 0 && !e.shiftKey) { e.preventDefault(); command('nav:' + VIEWS[idx][0]); }
    else if (e.key.toLowerCase() === 'i' && e.shiftKey) { e.preventDefault(); command('new-idea'); }
    else if (e.key.toLowerCase() === 'p' && e.shiftKey) { e.preventDefault(); command('toggle-focus'); }
    else if (e.key.toLowerCase() === 'n' && !e.shiftKey) { e.preventDefault(); command('new-task'); }
  });
}
document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (a) e.preventDefault(); });

subscribe(() => { applyTheme(); renderView(); renderPill(); });
await load();
applyTheme(); renderNav(); renderView(); renderPill();
if (loadNote) notify('info', loadNote);
// Midnight rollover: re-render when the date changes while the app stays open.
let lastDay = today(); setInterval(() => { if (today() !== lastDay) { lastDay = today(); renderView(); } }, 30000);
addEventListener('blur', flush);
