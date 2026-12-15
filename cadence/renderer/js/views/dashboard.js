import { state, mutate, today, dayData, uid } from '../store.js';
import { h, icon, btn, iconBtn, check, card, bar, addInput, ring, emptyState } from '../ui.js';
import { nav } from '../nav.js';
import { ENVS } from '../data.js';
import { dayStats, tasksFor, streak, productiveDays, activeHabits, habitDone, fmtMin, addDays, reflectionFilled, creativeDays } from '../logic.js';
import { addTask, taskRow, toggleHabit, setWater, challengeFor, toggleChallenge, greeting, dateLong, logOutput } from './shared.js';
import { isRunning } from '../timers.js';

export default function dashboard() {
  const day = today(), d = dayData(day), st = dayStats(state, day);
  const open = tasksFor(state, day).filter(t => !t.done), all = tasksFor(state, day);
  const next = open[0];
  const strk = streak(productiveDays(state), day);
  const yRefl = state.days[addDays(day, -1)]?.reflection;
  const carriedMission = !d.mission?.text && yRefl?.tomorrow?.trim();

  // ---- header ----
  const head = h('header', { class: 'phead' }, h('div', {}, h('p', { class: 'label' }, dateLong()), h('h1', {}, greeting())),
    h('div', { class: 'pactions' }, !state.profile.name && nameField()));

  // ---- mission ----
  const missionCard = h('section', { class: 'card mission' }, h('div', { class: 'label' }, 'Main mission'));
  if (d.mission?.text) {
    missionCard.append(h('div', { class: 'mtext' + (d.mission.done ? ' done' : '') }, d.mission.text),
      h('div', { class: 'row' },
        btn(d.mission.done ? 'Completed' : 'Mark complete', () => mutate(() => { d.mission.done = !d.mission.done; }), '', 'check'),
        !d.mission.done ? btn('Start focus', () => nav.go('focus', { taskId: next?.id }), 'ghost', 'play') : null,
        btn('Change', () => mutate(() => { d.mission = { text: '', done: false }; }), 'ghost')));
  } else {
    const inp = h('input', { placeholder: 'What single outcome would make today a win?', 'aria-label': 'Main mission', 'data-k': 'mission' });
    const set = v => mutate(() => { dayData(day).mission = { text: v.trim(), done: false }; });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && inp.value.trim()) set(inp.value); });
    missionCard.append(h('div', { class: 'mtext' }, inp));
    if (carriedMission) missionCard.append(h('div', { class: 'suggest' }, 'From last night’s reflection: ', h('button', { onclick: () => set(yRefl.tomorrow) }, `“${yRefl.tomorrow.trim()}”`)));
  }

  // ---- priorities ----
  const envSel = h('select', { 'aria-label': 'Workspace', title: 'Workspace' }, h('option', { value: '' }, 'No workspace'), ENVS.map(e => h('option', { value: e.id }, e.name)));
  const quick = addInput('Add a priority for today…  ⌘N', v => addTask(v, envSel.value, day), envSel);
  quick.firstChild.id = 'quick-task'; quick.firstChild.dataset.k = 'quick-task';
  const prio = card('', h('div', { class: 'row sp' }, h('h2', {}, 'Priorities'), h('span', { class: 'small muted' }, `${st.tasksDone} of ${st.tasksTotal} done`)),
    all.length ? h('div', {}, all.map(t => taskRow(t))) : emptyState('Nothing planned yet', 'Pick up to three things that move the mission forward.'),
    all.filter(t => !t.done).length > 3 && h('p', { class: 'small muted' }, 'More than three open priorities is a wish list. Consider moving some to the backlog.'),
    quick);

  // ---- stat tiles ----
  const tile = (label, big, sub, extra) => h('div', { class: 'card stat' }, h('div', { class: 'label' }, label), h('div', { class: 'big' }, big), h('div', { class: 'small muted' }, sub), extra);
  const goal = state.settings.waterGoal, water = d.water || 0;
  const tiles = h('div', { class: 'grid g4' },
    tile('Streak', `${strk} ${strk === 1 ? 'day' : 'days'}`, strk ? 'One rest day never breaks it.' : 'Do one meaningful thing today.'),
    tile('Focused today', fmtMin(st.focusMin), `${st.sessions} session${st.sessions === 1 ? '' : 's'}`),
    h('div', { class: 'card stat row' }, ring(st.completion / 100, 74, h('strong', { class: 'num' }, st.completion + '%'), 7),
      h('div', {}, h('div', { class: 'label' }, 'Completion'), h('div', { class: 'small muted' }, `${st.done} of ${st.total} items`))),
    h('div', { class: 'card stat' }, h('div', { class: 'row sp' }, h('div', { class: 'label' }, 'Hydration'), h('span', { class: 'small muted num' }, `${water}/${goal}`)),
      h('div', { class: 'drops sticky-gap' }, Array.from({ length: Math.max(goal, water) }, (_, i) =>
        h('button', { class: 'drop' + (i < water ? ' on' : ''), 'aria-label': `Glass ${i + 1}`, onclick: () => setWater(i + 1 === water ? i : i + 1) }, icon('drop', 13))))));

  // ---- habits ----
  const hs = activeHabits(state, day);
  const habitsCard = card('', h('div', { class: 'row sp' }, h('h2', {}, 'Habits'), btn('All habits', () => nav.go('habits'), 'ghost sm')),
    hs.map(hb => { const on = habitDone(state, hb, day);
      return h('div', { class: 'item' + (on ? ' done' : '') }, check(on, () => hb.auto && on && !(state.habitLog[day] || []).includes(hb.id) ? null : toggleHabit(hb.id, day), hb.name), h('span', { class: 'txt' }, hb.name)); }));

  // ---- creative ----
  const ch = challengeFor(day), outs = state.outputs.filter(o => o.day === day);
  const quickOut = addInput('Log something you made…', v => logOutput(v));
  const creativeCard = card('', h('div', { class: 'row sp' }, h('h2', {}, 'Creative challenge'), btn('Lab', () => nav.go('creative'), 'ghost sm')),
    h('div', { class: 'item' + (ch.done ? ' done' : '') }, check(ch.done, () => toggleChallenge(day), 'Complete challenge'), h('span', { class: 'txt' }, ch.text)),
    h('p', { class: 'small muted sticky-gap' }, outs.length ? `${outs.length} creative output${outs.length > 1 ? 's' : ''} today · ${creativeDays(state).size} creative day${creativeDays(state).size === 1 ? '' : 's'} total` : 'No creative output logged yet today.'), quickOut);

  // ---- reflection / reset / what to do next ----
  const refl = reflectionFilled(d.reflection);
  const nextCard = card('flat', h('div', { class: 'label' }, 'Next best action'),
    h('div', { class: 'row sp sticky-gap' }, h('div', {}, h('h2', {}, next ? next.title : 'Choose your first priority'), h('p', { class: 'small muted' }, next ? 'Start a focus block on it. 25 minutes is enough to begin.' : 'Add a task, then start a focus block.')),
      next ? btn(isRunning() ? 'Resume focus' : 'Start 25 min', () => nav.go('focus', { taskId: next.id }), 'primary', 'play') : null));
  const resetsToday = st.resets;
  const side = h('div', { class: 'stack' },
    nextCard,
    card('', h('h2', {}, 'Reset'), h('p', { class: 'muted' }, resetsToday ? 'Today’s reset is done. Use a mini reset after a real break.' : 'Seven minutes to start the day clear.'),
      h('div', { class: 'row sticky-gap' }, btn(resetsToday ? 'Mini reset' : 'Begin reset', () => nav.go('reset', { mini: !!resetsToday }), resetsToday ? '' : 'primary', 'reset'))),
    creativeCard,
    card('', h('h2', {}, 'Reflection'), h('p', { class: 'muted' }, refl ? 'Saved for today. Nice.' : 'Close the day in two minutes.'),
      h('div', { class: 'row sticky-gap' }, btn(refl ? 'Review' : 'Reflect', () => nav.go('reflection'), refl ? '' : 'primary', 'book'))),
    yRefl?.improve?.trim() && card('flat', h('div', { class: 'label' }, 'You wanted to improve'), h('p', { class: 'sticky-gap' }, yRefl.improve)));

  return h('div', { class: 'page' }, head,
    h('div', { class: 'stack' }, tiles, h('div', { class: 'grid g-main' }, h('div', { class: 'stack' }, missionCard, prio, habitsCard), side)));
}

function nameField() {
  const i = h('input', { class: 'input', placeholder: 'Your name', 'aria-label': 'Your name' });
  const go = () => i.value.trim() && mutate(s => { s.profile.name = i.value.trim(); });
  i.addEventListener('keydown', e => e.key === 'Enter' && go());
  return h('div', { class: 'row' }, i, btn('Save', go, 'sm'));
}
