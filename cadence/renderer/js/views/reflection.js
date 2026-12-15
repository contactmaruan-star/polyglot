import { state, mutate, save, today, dayData } from '../store.js';
import { h, btn, card, emptyState } from '../ui.js';
import { reflectionFilled, addDays, parseDay } from '../logic.js';

const QS = [['did', 'What did I accomplish today?'], ['distracted', 'What distracted me?'], ['learned', 'What did I learn?'], ['improve', 'What should I improve tomorrow?'], ['tomorrow', 'What is tomorrow’s main mission?']];
let day = null, q = '';

export default function reflection(ctx) {
  day ||= today();
  const d = state.days[day] ||= {}, r = d.reflection ||= { did: '', distracted: '', learned: '', improve: '', tomorrow: '' };
  const label = day === today() ? 'Today' : parseDay(day).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const status = h('span', { class: 'small muted' }, reflectionFilled(r) ? 'Saved' : '');
  const form = card('', h('div', { class: 'row sp' }, h('h2', {}, label), h('div', { class: 'row' }, status, btn('‹', () => { day = addDays(day, -1); ctx.rerender(); }, 'ghost sm'),
      day !== today() && btn('Today', () => { day = today(); ctx.rerender(); }, 'ghost sm'), day < today() && btn('›', () => { day = addDays(day, 1); ctx.rerender(); }, 'ghost sm'))),
    QS.map(([k, label]) => { const t = h('textarea', { 'aria-label': label, id: 'r-' + k, value: r[k] || '' }); t.value = r[k] || '';
      t.addEventListener('input', () => { r[k] = t.value; status.textContent = 'Saving…'; save(); clearTimeout(t._t); t._t = setTimeout(() => { status.textContent = reflectionFilled(r) ? 'Saved' : ''; }, 600); }); // autosave without re-rendering (keeps your cursor)
      return h('div', {}, h('label', { class: 'refl-q', for: 'r-' + k }, label), t); }),
    h('div', { class: 'row sp sticky-gap' }, h('span', { class: 'small muted' }, 'Tomorrow’s mission appears on your dashboard in the morning.'),
      btn('Done for today', () => { save(); import('../nav.js').then(m => m.nav.go('dashboard')); }, 'primary')));
  return h('div', { class: 'page' }, h('header', { class: 'phead' }, h('div', {}, h('h1', {}, 'Reflection'), h('p', { class: 'sub' }, 'Two quiet minutes to close the day.'))),
    h('div', { class: 'grid g-main' }, form, history(ctx)));
}

function history(ctx) {
  const inp = h('input', { class: 'input', placeholder: 'Search reflections…', value: q, 'aria-label': 'Search reflections', 'data-k': 'rq' });
  inp.addEventListener('input', () => { q = inp.value; ctx.rerender(); });
  const needle = q.trim().toLowerCase();
  const rows = Object.entries(state.days).filter(([, d]) => reflectionFilled(d.reflection)).sort((a, b) => b[0].localeCompare(a[0]))
    .map(([k, d]) => ({ k, r: d.reflection, hit: QS.filter(([f]) => (d.reflection[f] || '').toLowerCase().includes(needle)) }))
    .filter(x => !needle || x.hit.length);
  const mark = text => { if (!needle) return text; const i = text.toLowerCase().indexOf(needle); if (i < 0) return text;
    return [text.slice(Math.max(0, i - 30), i), h('mark', {}, text.slice(i, i + needle.length)), text.slice(i + needle.length, i + needle.length + 60)]; };
  return card('', h('h2', {}, 'Past reflections'), inp, h('div', { class: 'scroll-y sticky-gap' }, rows.length ? rows.map(({ k, r, hit }) =>
    h('button', { class: 'item', style: { width: '100%', background: 'none', border: 0, borderBottom: '1px solid var(--line)', textAlign: 'left', cursor: 'pointer' }, onclick: () => { day = k; ctx.rerender(); } },
      h('div', { class: 'txt' }, h('strong', {}, parseDay(k).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })),
        h('div', { class: 'small muted' }, needle ? mark(r[hit[0][0]]) : (r.did || r.learned || r.improve || '').slice(0, 90))))) : emptyState(needle ? 'No matches' : 'No reflections yet', needle ? 'Try a different word.' : 'Tonight is a good time to start.')));
}
