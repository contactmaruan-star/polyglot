import { state, mutate, uid, notify, replaceState, flush } from '../store.js';
import { h, btn, iconBtn, card, tabs, confirmBox } from '../ui.js';
import { DEFAULT_RESET_STEPS, defaultState } from '../data.js';

const api = window.cadence || null;
const row = (label, ctl, hint) => h('div', { class: 'row sp', style: { padding: '9px 0' } }, h('div', {}, h('div', {}, label), hint && h('div', { class: 'small muted' }, hint)), ctl);
const num = (val, min, max, set) => { const i = h('input', { class: 'input', type: 'number', min, max, value: val, style: { width: '76px' }, 'aria-label': 'value' });
  i.addEventListener('change', () => { const v = Math.min(max, Math.max(min, +i.value || min)); mutate(() => set(v)); }); return i; };
const toggle = (on, set, label) => h('button', { class: 'seg', role: 'switch', 'aria-checked': String(on), 'aria-label': label, onclick: () => mutate(() => set(!on)) }, h('span', { class: on ? 'on' : '' }, 'On'), h('span', { class: on ? '' : 'on', style: {} }, 'Off'));

export default function settings(ctx) {
  const st = state.settings;
  const name = h('input', { class: 'input', value: state.profile.name, placeholder: 'Your name', style: { width: '180px' }, 'aria-label': 'Name' });
  name.addEventListener('change', () => mutate(s => { s.profile.name = name.value.trim(); }));
  const steps = st.resetSteps;
  const mv = (i, d) => mutate(() => { const j = i + d; if (j < 0 || j >= steps.length) return; [steps[i], steps[j]] = [steps[j], steps[i]]; });
  const stepRows = steps.map((s, i) => { const t = h('input', { class: 'input', value: s.text, 'aria-label': `Step ${i + 1}` }); t.addEventListener('change', () => mutate(() => { s.text = t.value.trim() || s.text; }));
    return h('div', { class: 'row', style: { padding: '4px 0' } }, h('span', { class: 'small muted', style: { width: '18px' } }, i + 1), t, s.kind === 'task' ? h('span', { class: 'tag' }, 'task picker') : s.kind === 'focus' ? h('span', { class: 'tag' }, 'starts focus') : null,
      num(s.minutes, 0, 30, v => { s.minutes = v; }), h('span', { class: 'small muted' }, 'min'), iconBtn('up', 'Move up', () => mv(i, -1)), iconBtn('down', 'Move down', () => mv(i, 1)),
      iconBtn('x', 'Remove step', () => mutate(() => steps.splice(i, 1)))); });
  const newStep = h('input', { class: 'input', placeholder: 'Add a step…', 'aria-label': 'New step' });
  newStep.addEventListener('keydown', e => { if (e.key === 'Enter' && newStep.value.trim()) mutate(() => steps.push({ id: uid(), text: newStep.value.trim(), minutes: 1 })); });
  const path = h('code', { class: 'small muted' }, api ? '…' : 'Browser storage (this device only)'); api?.dataPath().then(p => { path.textContent = p; });

  return h('div', { class: 'page' }, h('header', { class: 'phead' }, h('div', {}, h('h1', {}, 'Settings'))),
    h('div', { class: 'grid g2' }, h('div', { class: 'stack' },
      card('', h('h2', {}, 'General'), row('Name', name), row('Appearance', tabs([['light', 'Light'], ['dark', 'Dark'], ['system', 'System']], st.theme, t => mutate(() => { st.theme = t; }))),
        row('Sound feedback', toggle(st.sound, v => { st.sound = v; }, 'Sound feedback'), 'Soft tones for steps and finished sessions'), row('Notifications', toggle(st.notify, v => { st.notify = v; }, 'Notifications'), 'When a focus session or break ends'),
        row('Water goal', num(st.waterGoal, 1, 20, v => { st.waterGoal = v; }), 'glasses per day')),
      card('', h('h2', {}, 'Timers'), row('Pomodoro', num(st.pomodoro, 5, 90, v => { st.pomodoro = v; }), 'minutes'), row('Deep work', num(st.deep, 20, 180, v => { st.deep = v; }), 'minutes'),
        row('Break', num(st.breakMin, 1, 30, v => { st.breakMin = v; }), 'minutes'), row('Long break', num(st.longBreakMin, 5, 60, v => { st.longBreakMin = v; }), 'every 4th session or after deep work')),
      card('', h('h2', {}, 'Keyboard shortcuts'), h('dl', { class: 'kv' }, ...[['⌘1 – ⌘9, ⌘0', 'Jump between sections'], ['⌘N', 'New priority'], ['⇧⌘I', 'Capture an idea'], ['⇧⌘P', 'Start / pause focus']].flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])))),
      h('div', { class: 'stack' },
        card('', h('h2', {}, 'Reset routine'), h('p', { class: 'small muted' }, 'Your steps and suggested minutes. The countdown is the sum of the minutes.'), h('div', { class: 'sticky-gap' }, stepRows, newStep),
          h('div', { class: 'row end sticky-gap' }, btn('Restore defaults', () => mutate(() => { st.resetSteps = DEFAULT_RESET_STEPS.map(s => ({ ...s })); }), 'ghost sm'))),
        card('', h('h2', {}, 'Your data'), h('p', { class: 'small muted' }, 'Everything is stored locally on this Mac. Nothing is uploaded.'), h('div', { class: 'sticky-gap' }, path),
          h('div', { class: 'row wrap sticky-gap' }, btn('Export backup', async () => { const text = JSON.stringify(state, null, 2);
              if (api) { const p = await api.exportData(text); p && notify('info', 'Backup saved.'); } else { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: 'cadence-backup.json' }); a.click(); } }, 'sm'),
            btn('Import backup…', async () => { try { let text; if (api) text = await api.importData(); else text = await new Promise(r => { const f = h('input', { type: 'file', accept: '.json' }); f.onchange = () => f.files[0].text().then(r); f.click(); });
                if (!text) return; const data = JSON.parse(text); if (!data || typeof data !== 'object' || !Array.isArray(data.tasks)) throw new Error('This doesn’t look like a Cadence backup.');
                confirmBox('Replace current data?', 'Importing replaces everything in Cadence with the backup. Export first if you want to keep what’s here.', 'Replace', () => { replaceState(data); notify('info', 'Backup imported.'); }); } catch (e) { notify('error', 'Import failed: ' + e.message); } }, 'sm'),
            btn('Erase everything…', () => confirmBox('Erase all data?', 'This permanently deletes every task, habit, session and reflection stored in Cadence. Export a backup first if unsure.', 'Erase everything', () => { replaceState(defaultState()); notify('info', 'All data erased.'); }), 'sm danger'))))));
}
