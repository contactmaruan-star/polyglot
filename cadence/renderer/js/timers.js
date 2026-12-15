// Focus session engine. Tracks *actual* focused time: only the milliseconds the timer was running
// count, never wall-clock time with the app open. The active session persists across relaunches.
import { state, mutate, save, emit, uid, today } from './store.js';
import { sound, systemNotify } from './sound.js';
import { dayKey } from './logic.js';

const ls = new Set();
export const onTick = fn => (ls.add(fn), () => ls.delete(fn));

export const elapsedMs = a => a ? a.acc + (a.since ? Date.now() - a.since : 0) : 0;
export const remainingSec = a => a ? Math.max(0, a.plannedMin * 60 - elapsedMs(a) / 1000) : 0;
export const isRunning = () => !!(state.active && state.active.since);

export function start({ minutes, kind, taskId }) {
  if (state.active) return;
  const t = state.tasks.find(x => x.id === taskId);
  state.active = { id: uid(), kind, plannedMin: minutes, taskId: taskId || null, taskTitle: t?.title || '', startedAt: Date.now(), since: Date.now(), acc: 0 };
  save(); emit(); sound.tick();
}
export function pause() { const a = state.active; if (!a?.since) return; a.acc += Date.now() - a.since; a.since = null; save(); emit(); }
export function resume() { const a = state.active; if (!a || a.since) return; a.since = Date.now(); save(); emit(); }

/** Finish: completed=true when the timer reached zero, false when ended early. */
export function finish(completed) {
  const a = state.active; if (!a) return null;
  const sec = Math.round(elapsedMs(a) / 1000);
  const rec = { id: a.id, day: dayKey(new Date(a.startedAt)), start: a.startedAt, end: Date.now(),
    plannedMin: a.plannedMin, actualSec: completed ? Math.max(sec, a.plannedMin * 60) : sec, taskId: a.taskId, taskTitle: a.taskTitle, kind: a.kind, completed };
  lastBreak = completed ? breakFor(a.kind) : null; // before mutate(), which re-renders
  mutate(s => { s.active = null; if (rec.actualSec >= 60) s.sessions.push(rec); }); // under a minute isn't a session
  return rec;
}
export function discard() { mutate(s => { s.active = null; }); }

// ---- breaks: suggested after a completed session, long break every 4th ----
export let lastBreak = null;
export const clearBreak = () => { lastBreak = null; };
function breakFor(kind) {
  const doneToday = state.sessions.filter(s => s.day === today() && s.completed).length + 1;
  const long = kind === 'deep' || doneToday % 4 === 0;
  return { min: long ? state.settings.longBreakMin : state.settings.breakMin, long, until: null };
}
export const startBreak = () => { if (lastBreak) { lastBreak.until = Date.now() + lastBreak.min * 60000; ls.forEach(f => f()); } };

setInterval(() => {
  const a = state.active;
  if (a?.since && remainingSec(a) <= 0) {
    const rec = finish(true);
    sound.done(); systemNotify('Focus session complete', `${Math.round(rec.actualSec / 60)} minutes focused${rec.taskTitle ? ' on ' + rec.taskTitle : ''}. Take a short break.`);
  }
  if (lastBreak?.until && Date.now() >= lastBreak.until) {
    lastBreak = null; sound.step(); systemNotify('Break over', 'Ready when you are.'); emit();
  }
  ls.forEach(f => f());
}, 500);
