import { state, mutate, uid, today, notify } from '../store.js';
import { h, icon, btn, iconBtn, check, card, tabs, emptyState, addInput, confirmBox } from '../ui.js';
import { creativeDays, streak, bestStreak, lastNDays, addDays, weekStart } from '../logic.js';
import { challengeFor, setChallenge, shuffleChallenge, toggleChallenge, logOutput } from './shared.js';

let tab = 'challenge', filterTag = '', q = '';
const STATUS = [['concept', 'Concept'], ['developing', 'Developing'], ['production', 'In production'], ['done', 'Completed']];
const KINDS = [['reference', 'Visual reference'], ['ad', 'Advertisement'], ['technique', 'Editing technique'], ['cinema', 'Cinematography'], ['note', 'Note']];

export default function creative(ctx) {
  const cd = creativeDays(state), cur = streak(cd, today());
  return h('div', { class: 'page' },
    h('header', { class: 'phead' }, h('div', {}, h('h1', {}, 'Creative Lab'), h('p', { class: 'sub' }, 'Make something small every day. Consistency beats perfection.')),
      h('div', { class: 'pactions' }, h('span', { class: 'tag ac' }, `${cur}-day creative streak`), tabs([['challenge', 'Today'], ['vault', 'Vault'], ['ideas', 'Ideas']], tab, t => { tab = t; ctx.rerender(); }))),
    tab === 'challenge' ? challengeTab(ctx) : tab === 'vault' ? vaultTab(ctx) : ideasTab(ctx));
}

// ---------------- Daily challenge + streak ----------------
function challengeTab(ctx) {
  const day = today(), c = challengeFor(day);
  const mine = h('input', { class: 'input', placeholder: 'Write your own challenge…', 'aria-label': 'Your own challenge' });
  mine.addEventListener('keydown', e => { if (e.key === 'Enter' && mine.value.trim()) setChallenge({ text: mine.value.trim(), custom: true, done: false }); });
  const outs = state.outputs.filter(o => o.day === day);
  return h('div', { class: 'stack' }, h('div', { class: 'grid g-main' },
    h('div', { class: 'stack' },
      card('', h('div', { class: 'label' }, c.custom ? 'Your challenge' : 'Today’s challenge'),
        h('div', { class: 'row sticky-gap' }, check(c.done, () => toggleChallenge(day), 'Complete challenge'), h('h2', { class: 'grow' }, c.text)),
        h('div', { class: 'row sticky-gap' }, btn(c.done ? 'Completed' : 'Mark complete', () => toggleChallenge(day), c.done ? '' : 'primary', 'check'),
          !c.done && btn('Different one', () => shuffleChallenge(day), 'ghost')), h('div', { class: 'sticky-gap' }, mine)),
      card('', h('h2', {}, 'Output today'), outs.length ? outs.map(o => h('div', { class: 'item' }, h('span', { class: 'txt' }, o.text), h('span', { class: 'tag' }, o.kind),
        iconBtn('x', 'Remove', () => mutate(s => { s.outputs = s.outputs.filter(x => x.id !== o.id); if (o.kind === 'challenge' && state.challenges[day]) state.challenges[day].done = false; })))) : emptyState('Nothing logged yet', 'Anything you made counts: a cut, a sketch, a sound, a concept.'),
        addInput('Log something you made…', v => logOutput(v)))),
    streakCard()));
}
function streakCard() {
  const cd = creativeDays(state), t = today(), start = addDays(weekStart(t), -7 * 9);
  const cells = Array.from({ length: 70 }, (_, i) => addDays(start, i));
  const cnt = d => state.outputs.filter(o => o.day === d).length;
  return card('', h('h2', {}, 'Creative streak'),
    h('div', { class: 'grid g2' }, h('div', {}, h('div', { class: 'label' }, 'Current'), h('div', { class: 'big' }, streak(cd, t) + ' d')), h('div', {}, h('div', { class: 'label' }, 'Best'), h('div', { class: 'big' }, bestStreak(cd) + ' d'))),
    h('div', { class: 'heat sticky-gap', role: 'img', 'aria-label': 'Creative output, last 10 weeks' }, cells.map(d => { const n = cnt(d);
      return h('div', { class: 'hcell' + (n ? (n > 2 ? ' l3' : n > 1 ? ' l2' : ' l1') : '') + (d === t ? ' today' : '') + (d > t ? ' future' : ''), title: `${d}: ${n} output${n === 1 ? '' : 's'}` }); })),
    h('p', { class: 'small muted sticky-gap' }, `${cd.size} creative day${cd.size === 1 ? '' : 's'} in total. One missed day never resets your streak.`));
}

// ---------------- Inspiration vault ----------------
function vaultTab(ctx) {
  const tags = [...new Set(state.vault.flatMap(v => v.tags))].sort();
  const items = state.vault.filter(v => (!filterTag || v.tags.includes(filterTag)) && (!q || (v.title + ' ' + v.note + ' ' + v.tags.join(' ')).toLowerCase().includes(q.toLowerCase()))).reverse();
  const search = h('input', { class: 'input', placeholder: 'Search the vault…', value: q, 'aria-label': 'Search vault', 'data-k': 'vq', style: { maxWidth: '260px' } });
  search.addEventListener('input', () => { q = search.value; ctx.rerender(); });
  return h('div', { class: 'stack' },
    h('div', { class: 'row sp wrap' }, h('div', { class: 'row wrap' }, search, tags.length ? h('div', { class: 'row wrap' }, [['', 'All'], ...tags.map(t => [t, '#' + t])].map(([t, l]) =>
      h('button', { class: 'tag' + (filterTag === t ? ' ac' : ''), onclick: () => { filterTag = t; ctx.rerender(); } }, l))) : null), btn('Save to vault', () => vaultModal(), 'primary', 'plus')),
    items.length ? h('div', { class: 'vault' }, items.map(v => h('article', { class: 'vcard' },
      h('div', { class: 'row sp' }, h('span', { class: 'tag ac' }, KINDS.find(k => k[0] === v.kind)?.[1] || 'Note'), h('div', { class: 'row' },
        v.url && iconBtn('open', 'Open', () => open(v.url)), iconBtn('x', 'Delete', () => confirmBox('Delete from vault?', `“${v.title}” will be removed.`, 'Delete', () => mutate(s => { s.vault = s.vault.filter(x => x.id !== v.id); }))))),
      h('h3', {}, v.title), v.note && h('div', { class: 'note-t' }, v.note), h('div', { class: 'row wrap' }, v.tags.map(t => h('span', { class: 'tag' }, '#' + t)))))) :
      card('', emptyState(state.vault.length ? 'No matches' : 'Your vault is empty', 'Save references, ads, techniques and shots worth studying, with a note on why they work.')));
}
async function open(url) {
  if (window.cadence) { const r = await window.cadence.launch({ type: /^(\/|~)/.test(url) ? 'folder' : 'url', target: url }); if (!r.ok) notify('error', r.error); }
  else if (/^https?:/i.test(url)) window.open(url, '_blank', 'noopener');
  else notify('info', 'Local files open in the desktop app.');
}
function vaultModal() {
  const f = { title: h('input', { class: 'input', 'aria-label': 'Title' }), kind: h('select', { 'aria-label': 'Type' }, KINDS.map(([v, l]) => h('option', { value: v }, l))),
    url: h('input', { class: 'input', placeholder: 'https://… or a file path (optional)', 'aria-label': 'Link' }), note: h('textarea', { placeholder: 'Why does this work? What would you steal?', 'aria-label': 'Note' }),
    tags: h('input', { class: 'input', placeholder: 'transitions, sound, lighting', 'aria-label': 'Tags' }) };
  const d = h('dialog', { class: 'modal' }, h('h3', {}, 'Save to vault'),
    h('label', {}, 'Title'), f.title, h('label', {}, 'Type'), f.kind, h('label', {}, 'Link or file'), f.url, h('label', {}, 'Notes'), f.note, h('label', {}, 'Tags (comma separated)'), f.tags,
    h('div', { class: 'row end sticky-gap' }, btn('Cancel', () => d.close(), 'ghost'), btn('Save', () => {
      if (!f.title.value.trim()) return f.title.focus();
      mutate(s => s.vault.push({ id: uid(), title: f.title.value.trim(), kind: f.kind.value, url: f.url.value.trim(), note: f.note.value.trim(),
        tags: [...new Set(f.tags.value.split(',').map(t => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean))], created: Date.now() })); d.close(); }, 'primary')));
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); f.title.focus();
}

// ---------------- Ideas: concept → execution ----------------
export function ideaModal() {
  const t = h('input', { class: 'input', placeholder: 'The idea in a line', 'aria-label': 'Idea' }), desc = h('textarea', { placeholder: 'Description (optional)', 'aria-label': 'Description' }),
    refs = h('input', { class: 'input', placeholder: 'Reference links or notes (optional)', 'aria-label': 'References' });
  const save = () => { if (!t.value.trim()) return t.focus(); mutate(s => s.ideas.push({ id: uid(), title: t.value.trim(), desc: desc.value.trim(), refs: refs.value.trim(), status: 'concept', created: Date.now() })); d.close(); notify('info', 'Idea captured.'); };
  const d = h('dialog', { class: 'modal' }, h('h3', {}, 'Capture an idea'), h('label', {}, 'Idea'), t, h('label', {}, 'Description'), desc, h('label', {}, 'References'), refs,
    h('div', { class: 'row end sticky-gap' }, btn('Cancel', () => d.close(), 'ghost'), btn('Capture', save, 'primary')));
  t.addEventListener('keydown', e => e.key === 'Enter' && save());
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); t.focus();
}
function moveIdea(id, dir) {
  mutate(s => { const i = s.ideas.find(x => x.id === id), idx = STATUS.findIndex(x => x[0] === i.status), n = STATUS[idx + dir]; if (!n) return;
    const wasDone = i.status === 'done'; i.status = n[0];
    if (i.status === 'done') { i.doneDay = today(); s.outputs.push({ id: uid(), day: today(), text: `Completed experiment: ${i.title}`, kind: 'experiment', ref: 'idea-' + id }); }
    else if (wasDone) { i.doneDay = null; s.outputs = s.outputs.filter(o => o.ref !== 'idea-' + id); } });
}
function ideasTab() {
  return h('div', { class: 'stack' }, h('div', { class: 'row sp' }, h('p', { class: 'muted' }, 'Move ideas right as they become real. Completing one counts as creative output.'), btn('Capture idea', ideaModal, 'primary', 'plus')),
    h('div', { class: 'cols' }, STATUS.map(([id, label]) => { const list = state.ideas.filter(i => i.status === id);
      return h('div', { class: 'col' }, h('span', { class: 'label' }, `${label} · ${list.length}`), list.map(i => h('div', { class: 'idea' }, h('h3', {}, i.title), i.desc && h('p', { class: 'small muted' }, i.desc), i.refs && h('p', { class: 'small' }, i.refs),
        h('div', { class: 'row end' }, STATUS[STATUS.findIndex(x => x[0] === id) - 1] && iconBtn('arrow', 'Move back', () => moveIdea(i.id, -1), 'flip'), STATUS[STATUS.findIndex(x => x[0] === id) + 1] && iconBtn('arrow', 'Move forward', () => moveIdea(i.id, 1)),
          iconBtn('x', 'Delete idea', () => mutate(s => { s.ideas = s.ideas.filter(x => x.id !== i.id); s.outputs = s.outputs.filter(o => o.ref !== 'idea-' + i.id); })))))); })));
}
