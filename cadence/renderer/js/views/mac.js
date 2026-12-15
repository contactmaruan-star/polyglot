import { state, mutate, notify } from '../store.js';
import { h, btn, check, card, bar, icon, emptyState } from '../ui.js';
import { MAINT_ITEMS } from '../data.js';

const api = window.cadence || null;
const S = { metrics: null, battery: undefined, info: null, dl: null, dlSel: new Set(), dlAge: 30, desk: null, apps: null, appQ: '', login: null, busy: false, err: {} };
const gb = b => (b / 1e9 >= 100 ? Math.round(b / 1e9) : (b / 1e9).toFixed(1)) + ' GB';
const size = b => b == null ? 'folder' : b > 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b > 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
const ago = ts => { const d = Math.floor((Date.now() - ts) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago'; };

export default function mac(ctx) {
  let ticks = 0, inflight = false;
  const poll = async () => { if (!api || inflight) return; inflight = true;
    try { S.metrics = await api.metrics(); paintMetrics(); } catch (e) {} inflight = false; };
  if (api) {
    if (!S.info) api.sysInfo().then(i => { S.info = i; ctx.rerender(); });
    if (S.battery === undefined) api.battery().then(b => { S.battery = b; paintMetrics(); });
    poll(); ctx.onTick(() => { if (++ticks % 6 === 0) poll(); });
  }
  const perf = card('', h('div', { class: 'row sp' }, h('h2', {}, 'Performance'), S.info && h('span', { class: 'small muted' }, `${S.info.model.replace(/\(R\)|\(TM\)/g, '')} · macOS ${S.info.version}`)), h('div', { id: 'perf' }));
  function paintMetrics() { const el = document.getElementById('perf'); if (el) el.replaceChildren(perfBody()); }
  setTimeout(paintMetrics, 0);
  return h('div', { class: 'page' },
    h('header', { class: 'phead' }, h('div', {}, h('h1', {}, 'Mac Maintenance'), h('p', { class: 'sub' }, 'A checklist and honest readouts. Nothing is cleaned unless you confirm it.'))),
    h('div', { class: 'stack' }, perf, !api && h('div', { class: 'note' }, 'You’re viewing Cadence in a browser. Live metrics, folder scans and launching apps need the macOS app. The checklists below still work.'),
      h('div', { class: 'grid g2' }, softwareCard(ctx), h('div', { class: 'stack' }, physicalCard(ctx), safetyCard()))));
}

function perfBody() {
  const m = S.metrics; if (!m) return h('p', { class: 'muted' }, api ? 'Reading system…' : 'Available in the desktop app.');
  const meter = (label, val, text, cls, sub) => h('div', {}, h('div', { class: 'row sp' }, h('span', { class: 'label' }, label), h('span', { class: 'small muted num' }, sub || '')), h('div', { class: 'big' }, text), bar(val, 'sticky-gap ' + (cls || '')));
  const memPct = Math.round(m.mem.used / m.mem.total * 100), diskUsed = m.disk ? Math.round((1 - m.disk.free / m.disk.total) * 100) : 0, b = S.battery;
  const pr = m.mem.pressure;
  return h('div', { class: 'grid g4' },
    meter('CPU', m.cpu, m.cpu + '%', m.cpu > 85 ? 'wn' : '', `${m.cores} cores`),
    meter('Memory', memPct, gb(m.mem.used), pr?.level === 'high' ? 'dg' : pr?.level === 'elevated' ? 'wn' : '', `of ${gb(m.mem.total)}${pr ? ' · pressure ' + pr.level : ''}`),
    m.disk ? meter('SSD available', diskUsed, gb(m.disk.free), diskUsed > 90 ? 'dg' : diskUsed > 80 ? 'wn' : '', `of ${gb(m.disk.total)}`) : h('div', {}, h('div', { class: 'label' }, 'SSD'), h('p', { class: 'muted' }, 'Unavailable')),
    b ? meter('Battery health', b.health || 0, b.health ? b.health + '%' : '—', b.health && b.health < 80 ? 'wn' : 'ok', `${b.cycles ?? '?'} cycles`) :
      h('div', {}, h('div', { class: 'label' }, 'Battery'), h('p', { class: 'muted' }, S.battery === null ? 'macOS didn’t expose battery data.' : 'Reading…')));
}

// ---- checklist rows ----
function maintRow(it, ctx, ...tools) {
  const last = state.maint[it.id], due = !last || (Date.now() - last) / 864e5 >= it.every;
  return h('div', { class: 'list-sep' }, h('div', { class: 'item' }, check(!!last && !due, () => mutate(s => { s.maint[it.id] = Date.now(); }), `Mark ${it.text} done`),
    h('div', { class: 'txt' }, it.text, h('div', { class: 'small muted' }, last ? `Last done ${ago(last)}` : 'Never marked')),
    due ? h('span', { class: 'tag wn' }, last ? 'Due' : 'Not yet') : h('span', { class: 'tag' }, `in ${Math.ceil(it.every - (Date.now() - last) / 864e5)} d`)), ...tools.filter(Boolean));
}
const errNote = k => S.err[k] && h('p', { class: 'small', style: { color: 'var(--danger)', padding: '4px 4px 10px' } }, S.err[k]);
const run = async (ctx, k, fn) => { S.err[k] = ''; S.busy = true; try { const r = await fn(); if (!r.ok) S.err[k] = r.error; return r; } catch (e) { S.err[k] = e.message; return { ok: false }; } finally { S.busy = false; ctx.rerender(); } };

function softwareCard(ctx) {
  const items = Object.fromEntries(MAINT_ITEMS.map(i => [i.id, i]));
  return card('', h('h2', {}, 'Software'),
    maintRow(items.dl, ctx, downloadsTool(ctx)),
    maintRow(items.desk, ctx, api && h('div', { class: 'row', style: { padding: '0 4px 10px' } }, btn('Count Desktop items', () => run(ctx, 'desk', async () => { const r = await api.scanDesktop(); if (r.ok) S.desk = r.value; return r; }), 'sm'),
      S.desk && h('span', { class: 'small muted' }, `${S.desk.length} items on your Desktop${S.desk.length > 25 ? ', a good time to tidy.' : '.'}`), S.desk && btn('Show Desktop', () => api.reveal('desktop', S.desk[0]?.name || ''), 'ghost sm')), errNote('desk')),
    maintRow(items.login, ctx, api && h('div', { class: 'row wrap', style: { padding: '0 4px 10px' } }, btn('Read login items', () => run(ctx, 'login', async () => { const r = await api.loginItems(); if (r.ok) S.login = r.value; return r; }), 'sm'),
      btn('Open Login Items settings', () => api.openSettings('login'), 'ghost sm'), S.login && h('span', { class: 'small muted' }, S.login.length ? S.login.join(', ') : 'No login items found.')), errNote('login')),
    maintRow(items.apps, ctx, appsTool(ctx)),
    maintRow(items.upd, ctx, api && h('div', { class: 'row', style: { padding: '0 4px 10px' } }, h('span', { class: 'small muted' }, S.info ? `Running macOS ${S.info.version} (${S.info.build})` : ''), btn('Open Software Update', () => api.openSettings('updates'), 'sm'))),
    maintRow(items.ext, ctx, h('p', { class: 'small muted', style: { padding: '0 4px 10px' } }, 'Open your browser’s extensions page and remove anything you don’t recognise or no longer use.')));
}

function downloadsTool(ctx) {
  if (!api) return null;
  const old = S.dl?.filter(f => (Date.now() - f.mtime) / 864e5 >= S.dlAge).sort((a, b) => (b.size ?? 0) - (a.size ?? 0)) || [];
  const total = old.filter(f => S.dlSel.has(f.name)).reduce((a, f) => a + (f.size || 0), 0);
  const ageSel = h('select', { 'aria-label': 'Older than', onchange: () => { S.dlAge = +ageSel.value; S.dlSel.clear(); ctx.rerender(); } }, [7, 14, 30, 90, 180].map(n => h('option', { value: n, selected: n === S.dlAge }, `older than ${n} days`)));
  return h('div', { style: { padding: '0 4px 12px' } }, h('div', { class: 'row wrap' }, btn(S.dl ? 'Rescan Downloads' : 'Scan Downloads', () => run(ctx, 'dl', async () => { const r = await api.scanDownloads(); if (r.ok) { S.dl = r.value; S.dlSel.clear(); } return r; }), 'sm'), S.dl && ageSel,
    S.dl && h('span', { class: 'small muted' }, `${S.dl.length} items total`)), errNote('dl'),
    S.dl && (old.length ? h('div', {}, h('div', { class: 'scroll-y sticky-gap', style: { maxHeight: '240px' } }, old.slice(0, 80).map(f => h('div', { class: 'item' }, check(S.dlSel.has(f.name), () => { S.dlSel.has(f.name) ? S.dlSel.delete(f.name) : S.dlSel.add(f.name); ctx.rerender(); }, f.name),
        h('span', { class: 'txt' }, f.name), h('span', { class: 'small muted num' }, size(f.size)), h('span', { class: 'small muted' }, ago(f.mtime))))),
      h('div', { class: 'row sp sticky-gap' }, h('span', { class: 'small muted' }, `${S.dlSel.size} selected${total ? ' · ' + size(total) : ''}`),
        btn('Move selected to Trash…', () => run(ctx, 'dl', async () => { const r = await api.trashDownloads([...S.dlSel]); if (r.ok && !r.value.cancelled) {
            notify('info', `Moved ${r.value.trashed} item${r.value.trashed === 1 ? '' : 's'} to the Trash.${r.value.failed.length ? ` ${r.value.failed.length} couldn’t be moved.` : ''}`);
            const s2 = await api.scanDownloads(); if (s2.ok) S.dl = s2.value; S.dlSel.clear(); } return r; }), 'sm danger'))) : h('p', { class: 'small muted sticky-gap' }, 'Nothing that old. Downloads is in good shape.')));
}

function appsTool(ctx) {
  if (!api) return null;
  const list = (S.apps || []).filter(a => a.toLowerCase().includes(S.appQ.toLowerCase()));
  const q = h('input', { class: 'input', placeholder: 'Filter applications…', value: S.appQ, 'data-k': 'appq', 'aria-label': 'Filter applications' });
  q.addEventListener('input', () => { S.appQ = q.value; ctx.rerender(); });
  return h('div', { style: { padding: '0 4px 12px' } }, h('div', { class: 'row' }, btn(S.apps ? 'Rescan' : 'List applications', () => run(ctx, 'apps', async () => { const r = await api.listApps(); if (r.ok) S.apps = r.value; return r; }), 'sm'),
    S.apps && h('span', { class: 'small muted' }, `${S.apps.length} apps. Reveal one in Finder to remove it yourself.`)), errNote('apps'),
    S.apps && h('div', { class: 'sticky-gap' }, q, h('div', { class: 'scroll-y', style: { maxHeight: '200px' } }, list.map(a => h('div', { class: 'item' }, h('span', { class: 'txt' }, a), btn('Reveal', () => api.reveal('apps', a), 'ghost sm'))))));
}

function physicalCard(ctx) {
  return card('', h('h2', {}, 'Physical care'), MAINT_ITEMS.filter(i => i.group === 'physical').map(i => maintRow(i, ctx)),
    h('p', { class: 'small muted sticky-gap' }, 'Power off before cleaning. Use a slightly damp microfibre cloth, never spray liquid onto the Mac.'));
}
function safetyCard() {
  return card('flat', h('h3', {}, 'What Cadence will and won’t do'), h('ul', { class: 'small muted', style: { margin: '8px 0 0', paddingLeft: '18px' } },
    h('li', {}, 'Reads storage, memory, CPU and battery through standard macOS interfaces.'),
    h('li', {}, 'Scans Downloads or Desktop only when you press a button. macOS may ask for permission.'),
    h('li', {}, 'Moves files to the Trash only in Downloads, only the ones you tick, only after a confirmation dialog. Nothing is permanently deleted.'),
    h('li', {}, 'Never touches system files, caches or other apps’ data.')));
}
