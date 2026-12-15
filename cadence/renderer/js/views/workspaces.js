import { state, mutate, uid, notify, today } from '../store.js';
import { h, btn, iconBtn, card, tabs, icon, emptyState, addInput } from '../ui.js';
import { ENVS } from '../data.js';
import { addTask, taskRow, setTaskDay } from './shared.js';

let env = 'production';
const api = window.cadence || null;

async function launch(sc) {
  if (!api) { if (sc.type === 'url') return window.open(/^https?:/i.test(sc.target) ? sc.target : 'https://' + sc.target, '_blank', 'noopener'); return notify('info', 'Opening apps and folders needs the macOS app.'); }
  const r = await api.launch(sc); if (!r.ok) notify('error', r.error);
}

export default function workspaces(ctx) {
  const e = ENVS.find(x => x.id === env), tasks = state.tasks.filter(t => t.env === env && !t.done);
  const todayList = tasks.filter(t => t.day && t.day <= today()), backlog = tasks.filter(t => !t.day || t.day > today());
  const done = state.tasks.filter(t => t.env === env && t.done).length;
  const mine = state.shortcuts.filter(s => s.env === env);
  return h('div', { class: 'page' },
    h('header', { class: 'phead' }, h('div', {}, h('h1', {}, e.name), h('p', { class: 'sub' }, e.blurb)), h('div', { class: 'pactions' }, tabs(ENVS.map(x => [x.id, x.name]), env, id => { env = id; ctx.rerender(); }))),
    h('div', { class: 'grid g-main' },
      h('div', { class: 'stack' },
        card('', h('div', { class: 'row sp' }, h('h2', {}, 'Today'), h('span', { class: 'small muted' }, `${done} completed here all-time`)),
          todayList.length ? todayList.map(t => taskRow(t)) : emptyState('Nothing for today in ' + e.name, 'Pull something from the backlog, or add it below.'),
          addInput(`Add a task to ${e.name} for today…`, v => addTask(v, env, today()))),
        card('', h('h2', {}, 'Backlog'), backlog.length ? backlog.map(t => taskRow(t, { focusBtn: false, envTag: false, extra: btn('Move to today', () => setTaskDay(t.id, today()), 'ghost sm') })) : emptyState('Backlog is clear', 'Park ideas and future tasks here so today stays light.'),
          addInput('Add to backlog…', v => addTask(v, env, null)))),
      card('', h('div', { class: 'row sp' }, h('h2', {}, 'Shortcuts'), btn('Add', () => shortcutModal(), 'ghost sm', 'plus')),
        mine.length ? h('div', { class: 'stack' }, mine.map(s => h('div', { class: 'row' }, h('button', { class: 'btn grow', style: { justifyContent: 'flex-start' }, onclick: () => launch(s), title: s.target }, icon(s.type === 'url' ? 'open' : s.type === 'folder' ? 'layers' : 'play', 15), s.name,
          h('span', { class: 'small muted', style: { marginLeft: 'auto' } }, s.type)), iconBtn('x', 'Remove shortcut', () => mutate(st => { st.shortcuts = st.shortcuts.filter(x => x.id !== s.id); }))))) : emptyState('No shortcuts yet', 'Add the apps, folders and links this workspace needs.'),
        !api && h('p', { class: 'small muted sticky-gap' }, 'Apps and folders open from the macOS app. Links open here.'))));
}

function shortcutModal() {
  const name = h('input', { class: 'input', 'aria-label': 'Name', placeholder: 'e.g. DaVinci Resolve' }), type = h('select', { 'aria-label': 'Type' }, [['app', 'Application'], ['folder', 'Folder'], ['url', 'Link']].map(([v, l]) => h('option', { value: v }, l)));
  const target = h('input', { class: 'input', 'aria-label': 'Target', placeholder: 'App name, folder path or URL' });
  const hint = h('p', { class: 'small muted' }, 'Use the app’s name; Cadence finds it in Applications, including versioned names like “Adobe Premiere Pro 2025”.');
  const upd = () => { hint.textContent = type.value === 'app' ? 'Use the app’s name; Cadence finds it in Applications, including versioned names like “Adobe Premiere Pro 2025”.' : type.value === 'folder' ? 'A folder path such as ~/Movies/Projects.' : 'A web address.'; };
  type.addEventListener('change', upd);
  const browse = api && h('button', { class: 'btn sm', type: 'button', onclick: async () => { if (type.value === 'url') return; const p = await api.pickPath(type.value); if (p) { target.value = p; if (!name.value) name.value = p.split('/').pop().replace(/\.app$/, ''); } } }, 'Browse…');
  const d = h('dialog', { class: 'modal' }, h('h3', {}, 'Add shortcut'), h('label', {}, 'Type'), type, h('label', {}, 'Target'), h('div', { class: 'row' }, target, browse), hint, h('label', {}, 'Label'), name,
    h('div', { class: 'row end sticky-gap' }, btn('Cancel', () => d.close(), 'ghost'), btn('Add', () => { if (!target.value.trim()) return target.focus();
      mutate(s => s.shortcuts.push({ id: uid(), env, name: name.value.trim() || target.value.trim(), type: type.value, target: target.value.trim() })); d.close(); }, 'primary')));
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); target.focus();
}
