import { state, today } from '../store.js';
import { h, card, tabs, svg, emptyState } from '../ui.js';
import { lastNDays, addDays, dayStats, isProductive, fmtMin, parseDay, weekStart, pct, productiveDays, streak, bestStreak, habitStats } from '../logic.js';

let range = 30;
const W = 520, H = 120;
const lab = (x, y, t, anchor = 'middle') => { const e = svg('text', { x, y, 'text-anchor': anchor }); e.textContent = t; return e; };

function bars(vals, labels, fmt, every = 1) {
  const max = Math.max(...vals, 1), bw = W / vals.length, pad = Math.min(6, bw * .2);
  return svg('svg', { class: 'chart', viewBox: `0 0 ${W} ${H + 18}`, role: 'img' },
    [0, .5, 1].map(f => svg('line', { x1: 0, x2: W, y1: H - f * H, y2: H - f * H, class: 'grid-l' })),
    vals.map((v, i) => { const e = svg('rect', { x: i * bw + pad / 2, y: H - v / max * H, width: Math.max(1, bw - pad), height: Math.max(v ? 2 : 1, v / max * H), rx: Math.min(4, bw / 3), class: 'bar-r' + (v ? '' : ' dim') });
      const t = svg('title'); t.textContent = `${labels[i]}: ${fmt(v)}`; e.append(t); return e; }),
    labels.map((l, i) => i % every === 0 ? lab(i * bw + bw / 2, H + 13, l) : null), lab(0, -4, fmt(max), 'start'));
}
function line(vals, labels) {
  const n = vals.length, x = i => n === 1 ? W / 2 : i / (n - 1) * W, y = v => H - v / 100 * H;
  const pts = vals.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  return svg('svg', { class: 'chart', viewBox: `0 0 ${W} ${H + 18}`, role: 'img' }, [0, 50, 100].map(f => svg('line', { x1: 0, x2: W, y1: y(f), y2: y(f), class: 'grid-l' })),
    svg('polygon', { class: 'ar', points: `0,${H} ${pts} ${W},${H}` }), svg('polyline', { class: 'ln', points: pts }),
    [0, Math.floor((n - 1) / 2), n - 1].map(i => lab(x(i), H + 13, labels[i], i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle')), lab(W, -4, '100%', 'end'));
}
const dlabel = d => { const p = parseDay(d); return `${p.getMonth() + 1}/${p.getDate()}`; };

export default function analytics(ctx) {
  const days = lastNDays(range), prev = lastNDays(range, addDays(days[0], -1)), t = today();
  const S = days.map(d => dayStats(state, d)), P = prev.map(d => dayStats(state, d));
  const sum = (a, k) => a.reduce((x, s) => x + s[k], 0);
  const focusH = sum(S, 'focusMin') / 60, prevH = sum(P, 'focusMin') / 60, prod = days.filter(d => isProductive(state, d)).length, prevProd = prev.filter(d => isProductive(state, d)).length;
  const delta = (a, b, unit = '') => b === 0 && a === 0 ? '' : b === 0 ? 'new this period' : `${a >= b ? '↑' : '↓'} ${Math.abs(Math.round((a - b) * 10) / 10)}${unit} vs previous ${range} days`;
  const doneIdeas = state.ideas.filter(i => i.status === 'done' && i.doneDay >= days[0]).length;
  const habitsDone = sum(S, 'habitsDone'), tasksDone = state.tasks.filter(x => x.done && x.doneDay >= days[0]).length;
  const empty = !state.sessions.length && !state.tasks.length && !Object.keys(state.habitLog).length && !state.resets.length;

  // weekly consistency = share of days in each week with real execution
  const weeks = [...new Set(days.map(weekStart))].map(ws => { const ds = Array.from({ length: 7 }, (_, i) => addDays(ws, i)).filter(d => d <= t && d >= days[0]); return { ws, v: pct(ds.filter(d => isProductive(state, d)).length, ds.length) }; });
  // weekday pattern: average focus minutes by weekday over the period
  const wd = Array.from({ length: 7 }, () => ({ m: 0, n: 0 })); S.forEach(s => { const i = (parseDay(s.day).getDay() + 6) % 7; wd[i].m += s.focusMin; wd[i].n++; });
  const avg = wd.map(x => x.n ? x.m / x.n : 0), best = avg.indexOf(Math.max(...avg)), names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const stat = (l, v, sub) => h('div', { class: 'card stat' }, h('div', { class: 'label' }, l), h('div', { class: 'big' }, v), h('div', { class: 'small muted' }, sub || ''));
  return h('div', { class: 'page' },
    h('header', { class: 'phead' }, h('div', {}, h('h1', {}, 'Analytics'), h('p', { class: 'sub' }, 'Execution and improvement. Not vanity numbers.')), h('div', { class: 'pactions' }, tabs([[7, '7 days'], [30, '30 days'], [90, '90 days']], range, r => { range = r; ctx.rerender(); }))),
    empty && h('div', { class: 'note' }, 'Charts fill in as you focus, complete tasks and check off habits. Start with one focus session today.'),
    h('div', { class: 'stack' },
      h('div', { class: 'grid g4' }, stat('Focused hours', focusH.toFixed(1), delta(+focusH.toFixed(1), +prevH.toFixed(1), 'h')), stat('Productive days', `${prod}/${range}`, delta(prod, prevProd)),
        stat('Streak', streak(productiveDays(state), t) + ' d', `Best ever ${bestStreak(productiveDays(state))} d`), stat('Tasks completed', tasksDone, `${habitsDone} habit check-ins`)),
      h('div', { class: 'grid g2' }, card('', h('h2', {}, 'Focused minutes per day'), bars(S.map(s => Math.round(s.focusMin)), days.map(dlabel), v => v + ' min', range > 30 ? 14 : range > 7 ? 5 : 1)),
        card('', h('h2', {}, 'Daily completion'), line(S.map(s => s.completion), days.map(dlabel)), h('p', { class: 'small muted sticky-gap' }, 'Priorities, mission and habits completed each day.'))),
      h('div', { class: 'grid g2' }, card('', h('h2', {}, 'Weekly consistency'), bars(weeks.map(w => w.v), weeks.map(w => dlabel(w.ws)), v => v + '%'), h('p', { class: 'small muted sticky-gap' }, 'Share of days each week with real execution.')),
        card('', h('h2', {}, 'Most productive days'), bars(avg.map(Math.round), names, v => v + ' min'), h('p', { class: 'small muted sticky-gap' }, Math.max(...avg) > 0 ? `${names[best]} is your strongest day, averaging ${fmtMin(avg[best])} of focus.` : 'Your pattern appears after a few focus sessions.'))),
      h('div', { class: 'grid g3' }, stat('Reset sessions', sum(S, 'resets'), 'completed'), stat('Creative outputs', sum(S, 'outputs'), `${doneIdeas} experiment${doneIdeas === 1 ? '' : 's'} completed`), stat('Avg. completion', Math.round(sum(S, 'completion') / S.length) + '%', 'across the period')),
      card('', h('h2', {}, 'Habit consistency'), h('div', { class: 'grid g2' }, state.habits.filter(x => !x.archived).map(x => { const s = habitStats(state, x, range);
        return h('div', {}, h('div', { class: 'row sp small' }, h('span', {}, x.name), h('span', { class: 'muted num' }, `${s.rate}% · streak ${s.streak}`)), h('div', { class: 'bar' + (s.rate >= 70 ? ' ok' : '') }, (() => { const i = h('i'); i.style.width = s.rate + '%'; return i; })())); })))));
}
