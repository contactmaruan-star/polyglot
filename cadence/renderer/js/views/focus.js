import { state, today, notify } from '../store.js';
import { h, btn, card, ring, tabs, emptyState, svg, confirmBox } from '../ui.js';
import { nav } from '../nav.js';
import { tasksFor, fmtClock, fmtMin, lastNDays, focusSeconds } from '../logic.js';
import * as T from '../timers.js';
import { emit } from '../store.js';

let kind = 'pomodoro', custom = 30, taskId = '';

export default function focus(ctx) {
  const p = ctx.params || {};
  if (p.taskId !== undefined) taskId = p.taskId || '';
  if (p.autostart && !state.active) { ctx.params = {}; T.start({ minutes: state.settings.pomodoro, kind: 'pomodoro', taskId }); }
  return h('div', { class: 'page' },
    h('header', { class: 'phead' }, h('div', {}, h('h1', {}, 'Focus'), h('p', { class: 'sub' }, 'Only time with the timer running counts.'))),
    state.active ? activeView(ctx) : setupView(ctx),
    breakView(ctx), statsView());
}

function setupView(ctx) {
  const open = tasksFor(state, today()).filter(t => !t.done);
  const minutes = () => kind === 'pomodoro' ? state.settings.pomodoro : kind === 'deep' ? state.settings.deep : custom;
  const sel = h('select', { 'aria-label': 'Task', onchange: () => { taskId = sel.value; } }, h('option', { value: '' }, 'No specific task'),
    open.map(t => h('option', { value: t.id, selected: t.id === taskId }, t.title)));
  const num = h('input', { class: 'input', type: 'number', min: 1, max: 240, value: custom, 'aria-label': 'Custom minutes', style: { width: '80px' } });
  num.addEventListener('change', () => { custom = Math.min(240, Math.max(1, +num.value || 25)); ctx.rerender(); });
  return card('', h('div', { class: 'focus-stage' },
    tabs([['pomodoro', `Pomodoro · ${state.settings.pomodoro}`], ['deep', `Deep work · ${state.settings.deep}`], ['custom', 'Custom']], kind, k => { kind = k; ctx.rerender(); }),
    kind === 'custom' && h('div', { class: 'row' }, num, h('span', { class: 'muted' }, 'minutes')),
    h('div', { class: 'timer-xl num' }, fmtClock(minutes() * 60)),
    h('div', { class: 'row' }, h('span', { class: 'muted' }, 'Working on'), sel),
    btn('Start session', () => T.start({ minutes: minutes(), kind, taskId }), 'primary', 'play'),
    !open.length && h('p', { class: 'small muted' }, 'Tip: choose one task first. Focus works best with a clear target.')));
}

function activeView(ctx) {
  const a = state.active, clock = h('div', { class: 'timer-xl num' }), cap = h('div', { class: 'muted' });
  const rg = ring(0, 280, clock, 10);
  const upd = () => { const a2 = state.active; if (!a2) return;
    clock.textContent = fmtClock(T.remainingSec(a2)); rg.update(T.elapsedMs(a2) / (a2.plannedMin * 60000));
    cap.textContent = T.isRunning() ? 'Focusing' : 'Paused'; document.title = (T.isRunning() ? fmtClock(T.remainingSec(a2)) + ' · ' : '') + 'Cadence'; };
  upd(); ctx.onTick(upd);
  const end = () => { const sec = Math.round(T.elapsedMs(state.active) / 1000);
    const go = () => { T.finish(false); notify('info', sec >= 60 ? `Saved ${Math.round(sec / 60)} min of focus.` : 'Under a minute, not recorded.'); };
    sec >= 60 ? go() : confirmBox('End this session?', 'It ran for under a minute, so it won’t be recorded.', 'End session', go, false); };
  return card('', h('div', { class: 'focus-stage' }, h('div', { class: 'label' }, a.kind === 'deep' ? 'Deep work' : a.kind === 'pomodoro' ? 'Pomodoro' : 'Custom session'),
    rg, cap, a.taskTitle && h('h2', {}, a.taskTitle),
    h('div', { class: 'row' }, T.isRunning() ? btn('Pause', () => T.pause(), '', 'pause') : btn('Resume', () => T.resume(), 'primary', 'play'),
      btn('End early', end, 'ghost'))));
}

function breakView(ctx) {
  const b = T.lastBreak; if (!b || state.active) return null;
  if (b.until) {
    const c = h('div', { class: 'timer-md num' }); const upd = () => { c.textContent = fmtClock((b.until - Date.now()) / 1000); }; upd(); ctx.onTick(upd);
    return card('flat sticky-gap', h('div', { class: 'row sp' }, h('div', {}, h('h2', {}, 'On a break'), h('p', { class: 'muted' }, 'Look away from the screen. Move a little.')), c, btn('Skip', () => { T.clearBreak(); emit(); }, 'ghost')));
  }
  return card('flat sticky-gap', h('div', { class: 'row sp' }, h('div', {}, h('h2', {}, `Take a ${b.min}-minute ${b.long ? 'longer ' : ''}break`), h('p', { class: 'muted' }, 'Stand up, drink water, rest your eyes. You earned it.')),
    h('div', { class: 'row' }, btn('Start break', () => { T.startBreak(); emit(); }, 'primary'), btn('Skip', () => { T.clearBreak(); emit(); }, 'ghost'))));
}

function statsView() {
  const day = today(), ss = state.sessions.filter(s => s.day === day);
  const days = lastNDays(7), mins = days.map(d => focusSeconds(state, d) / 60), max = Math.max(60, ...mins), W = 300, H = 70, bw = W / 7;
  const chart = svg('svg', { class: 'chart', viewBox: `0 0 ${W} ${H + 16}`, role: 'img', 'aria-label': 'Focus minutes, last 7 days' },
    mins.map((m, i) => svg('rect', { x: i * bw + 8, y: H - (m / max) * H, width: bw - 16, height: Math.max(2, (m / max) * H), rx: 4, class: 'bar-r' + (m ? '' : ' dim') })),
    days.map((d, i) => { const t = svg('text', { x: i * bw + bw / 2, y: H + 13, 'text-anchor': 'middle' }); t.textContent = new Date(d + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2); return t; }));
  const longest = Math.max(0, ...ss.map(s => s.actualSec)) / 60;
  return h('div', { class: 'grid g2 sticky-gap' },
    card('', h('h2', {}, 'Today'), h('div', { class: 'grid g3' }, [['Focused', fmtMin(focusSeconds(state, day) / 60)], ['Sessions', ss.length], ['Longest', fmtMin(longest)]].map(([l, v]) =>
      h('div', {}, h('div', { class: 'label' }, l), h('div', { class: 'big' }, String(v))))), h('div', { class: 'sticky-gap' }, chart)),
    card('', h('h2', {}, 'History'), state.sessions.length ? h('div', { class: 'scroll-y' }, [...state.sessions].reverse().slice(0, 25).map(s =>
      h('div', { class: 'item' }, h('div', { class: 'txt' }, s.taskTitle || (s.kind === 'deep' ? 'Deep work' : 'Focus session'),
        h('div', { class: 'small muted' }, new Date(s.start).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))),
        !s.completed && h('span', { class: 'tag' }, 'ended early'), h('span', { class: 'num' }, fmtMin(s.actualSec / 60))))) : emptyState('No sessions yet', 'Start one above. Your first block is the hardest.')));
}
