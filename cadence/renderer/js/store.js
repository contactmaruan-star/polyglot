// Single source of truth. Local-first: the Electron main process writes one JSON file in the
// user's app-data folder (atomic write + backup). In a plain browser it falls back to localStorage.
import { defaultState, migrate } from './data.js';
import { dayKey } from './logic.js';

const bridge = window.cadence || null;
const LS = 'cadence-state-v1';
export let state = defaultState();
export let loadNote = null;           // set if recovery from a backup / corrupt file happened
const subs = new Set();

export async function load() {
  try {
    if (bridge) {
      const r = await bridge.storeLoad();
      if (r.data) state = migrate(JSON.parse(r.data));
      loadNote = r.note || null;
    } else {
      const t = localStorage.getItem(LS);
      if (t) state = migrate(JSON.parse(t));
    }
  } catch (e) { loadNote = 'Saved data could not be read, starting fresh. The old file was kept.'; console.error(e); }
  return state;
}

let timer = null, dirty = false;
export function save() {
  dirty = true; clearTimeout(timer);
  timer = setTimeout(flush, 250);
}
export async function flush() {
  if (!dirty) return; dirty = false; clearTimeout(timer);
  const text = JSON.stringify(state);
  try { bridge ? await bridge.storeSave(text) : localStorage.setItem(LS, text); }
  catch (e) { dirty = true; notify('error', 'Could not save your data: ' + (e.message || e)); }
}
addEventListener('beforeunload', () => { // synchronous flush so nothing is lost on quit
  if (!dirty) return; const text = JSON.stringify(state);
  try { bridge ? bridge.storeSaveSync(text) : localStorage.setItem(LS, text); } catch (e) {}
});
addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

export function replaceState(next) { state = migrate(next); dirty = true; flush(); emit(); }
export const subscribe = fn => (subs.add(fn), () => subs.delete(fn));
export const emit = () => subs.forEach(f => f());
/** Apply a change, persist it, re-render. */
export function mutate(fn) { fn(state); save(); emit(); }

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
export const today = () => dayKey();
export const dayData = (day = today()) => (state.days[day] ||= {});

// ---- toasts (store-level so any module can raise one) ----
export function notify(kind, text) { document.dispatchEvent(new CustomEvent('toast', { detail: { kind, text } })); }
