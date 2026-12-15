// Pure logic: dates, streaks, per-day statistics. No DOM, no storage — unit tested.

const pad = n => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDay = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 864e5);
export const weekStart = k => { const d = parseDay(k); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayKey(d); }; // Monday
export const lastNDays = (n, end = dayKey()) => Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));

/** Current streak over a Set of active day keys.
 *  Forgiving by design: one missed day never breaks it; two consecutive misses do.
 *  Today not being done yet is never counted against you. */
export function streak(active, today = dayKey(), grace = 1) {
  let count = 0, gap = 0, d = today;
  if (!active.has(d)) d = addDays(d, -1) , gap = 0; // today still in progress
  for (let i = 0; i < 4000; i++, d = addDays(d, -1)) {
    if (active.has(d)) { count++; gap = 0; }
    else if (++gap > grace) break;
  }
  return count;
}
export function bestStreak(active, grace = 1) {
  const days = [...active].sort(); let best = 0, cur = 0, prev = null;
  for (const d of days) {
    cur = prev && daysBetween(prev, d) <= grace + 1 ? cur + 1 : 1;
    best = Math.max(best, cur); prev = d;
  }
  return best;
}

export const pct = (done, total) => total ? Math.round(done / total * 100) : 0;
export const fmtMin = m => m < 60 ? `${Math.round(m)}m` : `${Math.floor(m / 60)}h${Math.round(m % 60) ? ' ' + Math.round(m % 60) + 'm' : ''}`;
export const fmtClock = s => { s = Math.max(0, Math.round(s)); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };

// ---- Derived per-day facts -------------------------------------------------
export const focusSeconds = (state, day) => state.sessions.filter(s => s.day === day).reduce((a, s) => a + s.actualSec, 0);
export const outputsOn = (state, day) => state.outputs.filter(o => o.day === day);

/** Tasks that belong on a day's list: assigned to it, or carried over from an earlier day and still open. */
export function tasksFor(state, day) {
  return state.tasks.filter(t => t.day && (t.day === day || (t.day < day && !t.done && day === dayKey())));
}
/** Tasks that count toward a (possibly past) day's completion: assigned that day. */
const assignedOn = (state, day) => state.tasks.filter(t => t.day === day || (t.doneDay === day && t.day !== day));

export function habitDone(state, h, day) {
  if ((state.habitLog[day] || []).includes(h.id)) return true;
  switch (h.auto) {
    case 'reset': return state.resets.some(r => r.day === day && r.completed);
    case 'water': return (state.days[day]?.water || 0) >= state.settings.waterGoal;
    case 'focus': return focusSeconds(state, day) >= 25 * 60;
    case 'creative': return outputsOn(state, day).length > 0;
    case 'reflection': return reflectionFilled(state.days[day]?.reflection);
    default: return false;
  }
}
export const activeHabits = (state, day) => state.habits.filter(h => !h.archived && h.created <= day);
export const reflectionFilled = r => !!r && ['did', 'distracted', 'learned', 'improve', 'tomorrow'].some(k => (r[k] || '').trim());

/** Everything the dashboard/analytics need about one day. */
export function dayStats(state, day) {
  const d = state.days[day] || {};
  const tasks = assignedOn(state, day);
  const tasksDone = tasks.filter(t => t.done).length;
  const habits = activeHabits(state, day);
  const habitsDone = habits.filter(h => habitDone(state, h, day)).length;
  const mission = d.mission?.text?.trim() ? 1 : 0, missionDone = mission && d.mission.done ? 1 : 0;
  const total = tasks.length + mission + habits.length;
  const done = tasksDone + missionDone + habitsDone;
  return {
    day, focusMin: focusSeconds(state, day) / 60, sessions: state.sessions.filter(s => s.day === day).length,
    tasksTotal: tasks.length, tasksDone, habitsTotal: habits.length, habitsDone,
    completion: pct(done, total), total, done,
    resets: state.resets.filter(r => r.day === day && r.completed).length,
    outputs: outputsOn(state, day).length, water: d.water || 0,
  };
}
/** A "productive day" is one with real execution — not merely opening the app. */
export function isProductive(state, day) {
  const s = dayStats(state, day);
  return s.focusMin >= 25 || s.tasksDone >= 1 || (s.habitsTotal > 0 && s.habitsDone / s.habitsTotal >= 0.5) || s.outputs > 0;
}
export const productiveDays = state => {
  const set = new Set();
  const seen = new Set([...state.sessions.map(s => s.day), ...state.tasks.map(t => t.doneDay).filter(Boolean),
    ...state.outputs.map(o => o.day), ...Object.keys(state.habitLog), ...Object.keys(state.days), ...state.resets.map(r => r.day)]);
  for (const d of seen) if (isProductive(state, d)) set.add(d);
  return set;
};
export const creativeDays = state => new Set(state.outputs.map(o => o.day));

export function habitStats(state, h, days = 30, end = dayKey()) {
  const range = lastNDays(days, end).filter(d => d >= h.created);
  const done = range.filter(d => habitDone(state, h, d)).length;
  const set = new Set(Object.keys(state.habitLog).concat(range).filter(d => habitDone(state, h, d)));
  return { done, possible: range.length, rate: pct(done, range.length), streak: streak(set, end), best: bestStreak(set) };
}
