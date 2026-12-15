import { state, mutate, uid, today } from '../store.js';
import { h, icon, btn, iconBtn, check, card, tabs, bar, addInput, confirmBox, emptyState } from '../ui.js';
import { AUTO_HINT } from '../data.js';
import { activeHabits, habitDone, habitStats, dayKey, parseDay, addDays, weekStart, dayStats, pct } from '../logic.js';
import { toggleHabit } from './shared.js';

let tab = 'day', weekOff = 0, monthOff = 0;

export default function habits(ctx) {
  return h('div', { class: 'page' },
    h('header', { class: 'phead' }, h('div', {}, h('h1', {}, 'Habits'), h('p', { class: 'sub' }, 'Showing up beats being perfect. A missed day is just a day.')),
      h('div', { class: 'pactions' }, tabs([['day', 'Today'], ['week', 'Week'], ['month', 'Month']], tab, t => { tab = t; ctx.rerender(); }))),
    tab === 'day' ? dayTab(ctx) : tab === 'week' ? weekTab(ctx) : monthTab(ctx));
}

const manualOn = (id, day) => (state.habitLog[day] || []).includes(id);
function addHabitRow() { return addInput('Add a custom habit…', v => mutate(s => s.habits.push({ id: uid(), name: v, created: today() }))); }

function dayTab(ctx) {
  const day = today(), list = activeHabits(state, day), done = list.filter(x => habitDone(state, x, day)).length;
  return h('div', { class: 'grid g-main' },
    card('', h('div', { class: 'row sp' }, h('h2', {}, 'Today'), h('span', { class: 'small muted num' }, `${done} of ${list.length}`)), bar(pct(done, list.length), 'sticky-gap'),
      h('div', { class: 'sticky-gap' }, list.map(x => { const on = habitDone(state, x, day), st = habitStats(state, x), derived = on && !manualOn(x.id, day) && x.auto;
        return h('div', { class: 'item' + (on ? ' done' : '') }, check(on, () => derived ? null : toggleHabit(x.id, day), x.name),
          h('div', { class: 'txt' }, x.name, x.auto && h('div', { class: 'small muted' }, derived ? 'Done automatically' : AUTO_HINT[x.auto])),
          h('span', { class: 'tag' + (st.streak >= 3 ? ' ac' : '') }, `${st.streak} d`), h('span', { class: 'small muted num', title: 'Last 30 days' }, st.rate + '%'),
          iconBtn('x', 'Archive habit', () => confirmBox('Archive this habit?', 'It disappears from your lists, but its history stays in your data.', 'Archive', () => mutate(() => { x.archived = true; }), false))); })),
      addHabitRow()),
    card('', h('h2', {}, 'Consistency · 30 days'), h('div', { class: 'stack' }, list.map(x => { const st = habitStats(state, x);
      return h('div', {}, h('div', { class: 'row sp small' }, h('span', {}, x.name), h('span', { class: 'muted num' }, `${st.done}/${st.possible} · best streak ${st.best}`)), bar(st.rate, st.rate >= 70 ? 'ok' : '')); }))));
}

function weekTab(ctx) {
  const start = addDays(weekStart(today()), weekOff * 7), days = Array.from({ length: 7 }, (_, i) => addDays(start, i)), t = today();
  const list = state.habits.filter(x => !x.archived);
  const lbl = d => parseDay(d).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2) + ' ' + parseDay(d).getDate();
  return card('', h('div', { class: 'row sp' }, h('h2', {}, `${parseDay(days[0]).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${parseDay(days[6]).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`),
    h('div', { class: 'row' }, btn('‹', () => { weekOff--; ctx.rerender(); }, 'ghost sm'), btn('This week', () => { weekOff = 0; ctx.rerender(); }, 'ghost sm'), btn('›', () => { weekOff++; ctx.rerender(); }, 'ghost sm'))),
    h('div', { class: 'wgrid sticky-gap' }, h('span'), days.map(d => h('span', { class: 'hd', style: d === t ? { color: 'var(--ink)', fontWeight: 600 } : {} }, lbl(d))), h('span', { class: 'hd' }, 'Week'),
      list.flatMap(x => { const n = days.filter(d => d <= t && d >= x.created && habitDone(state, x, d)).length;
        return [h('span', {}, x.name), ...days.map(d => { const on = habitDone(state, x, d), fut = d > t, derived = on && !manualOn(x.id, d) && x.auto;
          return h('button', { class: 'dot' + (on ? ' on' : '') + (fut ? ' fut' : '') + (derived ? ' auto' : ''), disabled: fut, title: derived ? 'Completed automatically' : '', 'aria-label': `${x.name} ${d}`, 'aria-pressed': String(on), onclick: () => !derived && toggleHabit(x.id, d) }, on && icon('check', 12)); }),
          h('span', { class: 'small muted num', style: { textAlign: 'center' } }, `${n}/7`)]; })));
}

function monthTab(ctx) {
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + monthOff);
  const y = base.getFullYear(), m = base.getMonth(), first = new Date(y, m, 1), len = new Date(y, m + 1, 0).getDate(), lead = (first.getDay() + 6) % 7, t = today();
  const keys = Array.from({ length: len }, (_, i) => dayKey(new Date(y, m, i + 1)));
  const cells = [...Array(lead).fill(null), ...keys];
  const lvl = d => { const s = dayStats(state, d); if (!s.habitsTotal) return ''; const p = s.habitsDone / s.habitsTotal; return p === 0 ? '' : p < .4 ? ' l1' : p < .75 ? ' l2' : ' l3'; };
  const list = state.habits.filter(x => !x.archived);
  return h('div', { class: 'grid g-main' },
    card('', h('div', { class: 'row sp' }, h('h2', {}, first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })),
      h('div', { class: 'row' }, btn('‹', () => { monthOff--; ctx.rerender(); }, 'ghost sm'), btn('Today', () => { monthOff = 0; ctx.rerender(); }, 'ghost sm'), btn('›', () => { monthOff++; ctx.rerender(); }, 'ghost sm'))),
      h('div', { class: 'heat sticky-gap' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => h('div', { class: 'small muted', style: { textAlign: 'center' } }, d)),
        cells.map(d => d ? h('div', { class: 'hcell' + lvl(d) + (d === t ? ' today' : '') + (d > t ? ' future' : ''), title: d }, +d.slice(8)) : h('div')))),
    card('', h('h2', {}, 'This month'), h('div', { class: 'stack' }, list.map(x => { const ds = keys.filter(d => d <= t && d >= x.created), n = ds.filter(d => habitDone(state, x, d)).length;
      return h('div', {}, h('div', { class: 'row sp small' }, h('span', {}, x.name), h('span', { class: 'muted num' }, `${n}/${ds.length}`)), bar(pct(n, ds.length), pct(n, ds.length) >= 70 ? 'ok' : '')); }))));
}
