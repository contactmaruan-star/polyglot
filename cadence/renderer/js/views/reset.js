import { state, mutate, uid, today, notify } from '../store.js';
import { h, icon, btn, iconBtn, check, card, ring, tabs, emptyState } from '../ui.js';
import { nav } from '../nav.js';
import { MINI_RESET } from '../data.js';
import { tasksFor, fmtClock, lastNDays, dayKey, pct } from '../logic.js';
import { sound } from '../sound.js';
import { addTask } from './shared.js';
import { svg } from '../ui.js';

// A reset run lives in memory: it is a 7-minute ritual, not something to resume tomorrow.
let run = null;
const startRun = mini => {
  const steps = mini ? MINI_RESET : state.settings.resetSteps;
  run = { mini, steps: steps.map(s => ({ ...s })), done: new Set(), startedAt: Date.now(), taskId: null };
};
const totalSec = () => run.steps.reduce((a, s) => a + (s.minutes || 0) * 60, 0);

function finishRun(handoff) {
  const r = run, n = r.steps.length, done = r.done.size;
  const rec = { id: uid(), day: today(), ts: Date.now(), mode: r.mini ? 'mini' : 'full', stepsDone: done, stepsTotal: n, completed: r.steps.every((st, i) => st.kind === 'focus' || r.done.has(i)),
    sec: Math.round((Date.now() - r.startedAt) / 1000) };
  mutate(s => { s.resets.push(rec); });
  run = null; sound.done();
  notify('info', rec.completed ? 'Reset complete. Clear head, clear desk.' : `Saved ${done} of ${n} steps. Any reset counts.`);
}

export default function reset(ctx) {
  if (ctx.params?.mini !== undefined && !run) { startRun(!!ctx.params.mini); ctx.params = {}; }
  const doneToday = state.resets.filter(r => r.day === today() && r.completed);
  return h('div', { class: 'page' },
    h('header', { class: 'phead' }, h('div', {}, h('h1', {}, 'Reset'), h('p', { class: 'sub' }, 'Recreate that just-showered feeling in about seven minutes.')),
      h('div', { class: 'pactions' })),
    run ? runView(ctx) : idleView(ctx, doneToday.length),
    statsView());
}

function idleView(ctx, doneCount) {
  const mins = Math.round(state.settings.resetSteps.reduce((a, s) => a + (s.minutes || 0), 0));
  return h('div', { class: 'stack' },
    card('', h('div', { class: 'row sp wrap' },
      h('div', {}, h('h2', {}, doneCount ? 'Today’s reset is done' : 'Start your reset'),
        h('p', { class: 'muted' }, doneCount ? 'You don’t need to repeat the whole ritual. If you feel foggy, a mini reset is enough.' : `${state.settings.resetSteps.length} steps · about ${mins} minutes`)),
      h('div', { class: 'row' }, btn('Mini reset · 2 min', () => { startRun(true); ctx.rerender(); }, doneCount ? 'primary' : ''),
        btn(doneCount ? 'Full reset again' : 'Begin full reset', () => { startRun(false); ctx.rerender(); }, doneCount ? '' : 'primary', 'reset')))),
    h('div', { class: 'note' }, 'Resets are for starting the day and for returning after a real break. They are not an hourly obligation. Between resets, water, a deep breath and a clear desk are plenty.'),
    card('', h('h2', {}, 'Your steps'), h('div', { class: 'steps' }, state.settings.resetSteps.map((s, i) =>
      h('div', { class: 'step' }, h('span', { class: 'n' }, i + 1), h('span', { class: 'txt' }, s.text), s.minutes ? h('span', { class: 'tag' }, s.minutes + ' min') : null))),
      h('p', { class: 'small muted sticky-gap' }, 'Edit steps in Settings.')));
}

function runView(ctx) {
  const r = run, total = totalSec();
  const clock = h('div', { class: 'timer-md num' }), rg = ring(0, 150, clock, 8), cap = h('div', { class: 'small muted' });
  const tick = () => {
    if (!run) return; const el = (Date.now() - run.startedAt) / 1000, left = Math.max(0, total - el);
    clock.textContent = fmtClock(left); rg.update(total ? el / total : 0);
    cap.textContent = left <= 0 ? 'Time’s up. Take what you need to finish, there’s no rush.' : `${r.done.size} of ${r.steps.length} steps done`;
  };
  tick(); ctx.onTick(tick);
  const open = tasksFor(state, today()).filter(t => !t.done);
  const curIdx = r.steps.findIndex((_, i) => !r.done.has(i));
  const toggle = i => { r.done.has(i) ? r.done.delete(i) : (r.done.add(i), sound.step()); ctx.rerender(); };
  const stepRow = (s, i) => {
    const on = r.done.has(i);
    const body = [h('span', { class: 'txt' }, s.text), s.minutes ? h('span', { class: 'tag' }, s.minutes + ' min') : null];
    if (s.kind === 'task' && !on) {
      const sel = h('select', { 'aria-label': 'Important task' },
        h('option', { value: '' }, open.length ? 'Pick a task…' : 'No open tasks'), open.map(t => h('option', { value: t.id, selected: r.taskId === t.id }, t.title)));
      const inp = h('input', { class: 'input', placeholder: 'or type a new one', style: { width: '170px' }, 'aria-label': 'New task' });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' && inp.value.trim()) { addTask(inp.value.trim()); r.taskId = state.tasks[state.tasks.length - 1].id; r.done.add(i); ctx.rerender(); } });
      sel.addEventListener('change', () => { r.taskId = sel.value; if (sel.value) { r.done.add(i); ctx.rerender(); } });
      body.push(sel, inp);
    }
    if (s.kind === 'focus') body.push(btn('Start focus', () => { finishRun(true); nav.go('focus', { taskId: r.taskId, autostart: true }); }, 'accent sm', 'play'));
    return h('div', { class: 'step' + (on ? ' done' : '') + (i === curIdx ? ' cur' : '') }, h('span', { class: 'n' }, i + 1), check(on, () => toggle(i), s.text), ...body);
  };
  return h('div', { class: 'stack' },
    card('', h('div', { class: 'row' }, rg, h('div', { class: 'grow' }, h('h2', {}, r.mini ? 'Mini reset' : 'Full reset'), cap),
      h('div', { class: 'row' }, btn('Finish', () => { finishRun(false); ctx.rerender(); }, 'primary'), btn('Cancel', () => { run = null; ctx.rerender(); }, 'ghost')))),
    card('', h('div', { class: 'steps' }, r.steps.map(stepRow))));
}

function statsView() {
  const days = lastNDays(14), rs = state.resets;
  const per = days.map(d => rs.filter(r => r.day === d && r.completed).length);
  const last7 = days.slice(-7), n7 = last7.reduce((a, d) => a + rs.filter(r => r.day === d && r.completed).length, 0);
  const comp = rs.filter(r => r.day >= days[0]);
  const rate = pct(comp.filter(r => r.completed).length, comp.length);
  const max = Math.max(1, ...per), W = 280, H = 56, bw = W / 14;
  const chart = svg('svg', { class: 'chart', viewBox: `0 0 ${W} ${H + 14}`, role: 'img', 'aria-label': 'Resets over the last 14 days' },
    per.map((v, i) => svg('rect', { x: i * bw + 2, y: H - (v / max) * H, width: bw - 4, height: Math.max(2, (v / max) * H), rx: 2, class: 'bar-r' + (v ? '' : ' dim') })),
    [0, 13].map(i => { const t = svg('text', { x: i * bw + (i ? bw : 0), y: H + 12, 'text-anchor': i ? 'end' : 'start' }); t.textContent = days[i].slice(5); return t; }));
  return h('div', { class: 'grid g2 sticky-gap' },
    card('', h('h2', {}, 'Reset statistics'),
      h('div', { class: 'grid g3' }, [['Today', state.resets.filter(r => r.day === today() && r.completed).length], ['Last 7 days', n7], ['Completion rate', comp.length ? rate + '%' : '—']].map(([l, v]) =>
        h('div', {}, h('div', { class: 'label' }, l), h('div', { class: 'big' }, String(v))))), h('div', { class: 'sticky-gap' }, chart)),
    card('', h('h2', {}, 'History'), rs.length ? h('div', { class: 'scroll-y' }, [...rs].reverse().slice(0, 12).map(r =>
      h('div', { class: 'item' }, h('span', { class: 'txt' }, new Date(r.ts).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })),
        h('span', { class: 'tag' + (r.completed ? ' ac' : '') }, `${r.mode} · ${r.stepsDone}/${r.stepsTotal}`), h('span', { class: 'small muted num' }, Math.round(r.sec / 60) + ' min')))) : emptyState('No resets yet', 'Your first one is seven minutes away.')));
}
