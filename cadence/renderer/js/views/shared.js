import { state, mutate, uid, today, dayData } from '../store.js';
import { h, check, iconBtn, icon } from '../ui.js';
import { envName } from '../data.js';
import { nav } from '../nav.js';
import { CHALLENGES } from '../data.js';
import { dayKey, parseDay } from '../logic.js';

export const addTask = (title, env = '', day = today()) =>
  mutate(s => s.tasks.push({ id: uid(), title, env, day, done: false, created: Date.now() }));
export const toggleTask = id => mutate(s => {
  const t = s.tasks.find(x => x.id === id); if (!t) return;
  t.done = !t.done; t.doneDay = t.done ? today() : null;
});
export const removeTask = id => mutate(s => { s.tasks = s.tasks.filter(t => t.id !== id); });
export const setTaskDay = (id, day) => mutate(s => { const t = s.tasks.find(x => x.id === id); if (t) t.day = day; });

export function taskRow(t, { focusBtn = true, envTag = true, extra } = {}) {
  const late = t.day && t.day < today() && !t.done;
  return h('div', { class: 'item' + (t.done ? ' done' : '') },
    check(t.done, () => toggleTask(t.id), `Complete ${t.title}`),
    h('span', { class: 'txt' }, t.title),
    late && h('span', { class: 'tag wn' }, 'carried over'),
    envTag && t.env && h('span', { class: 'tag' }, envName(t.env)),
    extra,
    focusBtn && !t.done && iconBtn('play', 'Focus on this', () => nav.go('focus', { taskId: t.id })),
    iconBtn('x', 'Remove task', () => removeTask(t.id)));
}

export const toggleHabit = (id, day = today()) => mutate(s => {
  const l = (s.habitLog[day] ||= []); const i = l.indexOf(id);
  i >= 0 ? l.splice(i, 1) : l.push(id);
});
export const setWater = n => mutate(s => { dayData().water = Math.max(0, n); });

/** One log of creative output per source so toggling a challenge/idea never double counts. */
export const logOutput = (text, kind = 'note', ref = null, day = today()) =>
  mutate(s => { s.outputs.push({ id: uid(), day, text, kind, ref }); });
export const unlogOutput = ref => mutate(s => { s.outputs = s.outputs.filter(o => o.ref !== ref); });

// Daily challenge: deterministic per day (so it is stable), replaceable, or your own.
export function challengeFor(day = today()) {
  const c = state.challenges[day];
  if (c) return { ...c, day };
  const d = parseDay(day), n = Math.floor(d.getTime() / 864e5) + d.getFullYear();
  return { text: CHALLENGES[((n % CHALLENGES.length) + CHALLENGES.length) % CHALLENGES.length], done: false, custom: false, day };
}
export function setChallenge(patch, day = today()) {
  mutate(s => { const cur = s.challenges[day] || { text: challengeFor(day).text, done: false }; s.challenges[day] = { ...cur, ...patch }; });
}
export function shuffleChallenge(day = today()) {
  const cur = challengeFor(day).text; let next = cur;
  while (next === cur) next = CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)];
  setChallenge({ text: next, custom: false }, day);
}
export function toggleChallenge(day = today()) {
  const c = challengeFor(day), ref = 'ch-' + day;
  setChallenge({ done: !c.done }, day);
  if (!c.done) logOutput(c.text, 'challenge', ref, day); else unlogOutput(ref);
}
export const greeting = () => {
  const hr = new Date().getHours(), n = state.profile.name;
  return (hr < 5 ? 'Still up' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening') + (n ? ', ' + n : '');
};
export const dateLong = () => new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
export const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); };
