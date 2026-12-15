// Tiny DOM toolkit + icons. No framework, no inline styles (CSP-friendly).
export function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') e.value = v;
    else if (k === 'checked' || k === 'disabled' || k === 'selected') e[k] = !!v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(c)); }
  return e;
}
const P = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  reset: 'M4 12a8 8 0 1 0 3-6.2M4 4v5h5',
  focus: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11',
  laptop: 'M5 6h14v10H5zM3 19h18',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .3-1.5-1.5.3-2-3-1-1 2h-2l-1-2-3 1 .3 2L6 7.3 4 7l-1 3 2 1v2l-2 1 1 3 2-.3L7.5 18l-.3 2 3 1 1-2h2l1 2 3-1-.3-2L18 16.7l2 .3 1-3-2-1z',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M18 6L6 18',
  play: 'M8 5v14l11-7z',
  pause: 'M8 5v14M16 5v14',
  drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  flame: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z',
  up: 'M12 19V6M6 11l6-6 6 6', down: 'M12 5v13M6 13l6 6 6-6',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  open: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  moon: 'M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z',
};
export function icon(name, size = 18) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.7');
  s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', P[name] || ''); s.append(p);
  return s;
}
export const svg = (tag, attrs = {}, ...kids) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  kids.flat().forEach(k => k && e.append(k)); return e;
};
export const btn = (label, onclick, cls = '', ico) => h('button', { class: 'btn ' + cls, onclick, type: 'button' }, ico && icon(ico, 15), label);
export const iconBtn = (ico, title, onclick, cls = '') => h('button', { class: 'ibtn ' + cls, title, 'aria-label': title, onclick, type: 'button' }, icon(ico, 16));
export const check = (on, onclick, label) => h('button', { class: 'check' + (on ? ' on' : ''), role: 'checkbox', 'aria-checked': String(!!on), 'aria-label': label || 'toggle', onclick, type: 'button' }, on && icon('check', 13));
export const card = (cls, ...kids) => h('section', { class: 'card ' + cls }, ...kids);
export const bar = (value, cls = '') => { const i = h('i'); i.style.width = Math.min(100, Math.max(0, value)) + '%'; return h('div', { class: 'bar ' + cls }, i); };

/** Single-line input that commits on Enter. */
export function addInput(placeholder, onSubmit, extra) {
  const i = h('input', { class: 'input', placeholder, 'aria-label': placeholder });
  const go = () => { const v = i.value.trim(); if (v) { onSubmit(v); i.value = ''; } };
  i.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  return h('div', { class: 'addrow' }, i, extra, h('button', { class: 'ibtn', title: 'Add', 'aria-label': 'Add', type: 'button', onclick: go }, icon('plus', 16)));
}
export function pageHead(title, sub, ...actions) {
  return h('header', { class: 'phead' }, h('div', {}, h('h1', {}, title), sub && h('p', { class: 'sub' }, sub)), h('div', { class: 'pactions' }, ...actions));
}
export function tabs(items, cur, onPick) {
  return h('div', { class: 'seg', role: 'tablist' }, items.map(([id, label]) =>
    h('button', { class: id === cur ? 'on' : '', role: 'tab', 'aria-selected': String(id === cur), type: 'button', onclick: () => onPick(id) }, label)));
}
export function confirmBox(title, body, okLabel, onOk, danger = true) {
  const d = h('dialog', { class: 'modal' },
    h('h3', {}, title), h('p', { class: 'muted' }, body),
    h('div', { class: 'row end' },
      btn('Cancel', () => d.close(), 'ghost'),
      btn(okLabel, () => { d.close(); onOk(); }, danger ? 'danger' : 'primary')));
  d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal(); return d;
}
export function emptyState(title, text) { return h('div', { class: 'empty' }, h('strong', {}, title), h('span', {}, text)); }

/** Ring progress (0-1) with centre content. */
export function ring(frac, size, inner, stroke = 8) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const el = h('div', { class: 'ring', style: { width: size + 'px', height: size + 'px' } });
  const track = svg('circle', { cx: size / 2, cy: size / 2, r, class: 'ring-track', 'stroke-width': stroke, fill: 'none' });
  const val = svg('circle', { cx: size / 2, cy: size / 2, r, class: 'ring-val', 'stroke-width': stroke, fill: 'none',
    'stroke-dasharray': c, 'stroke-dashoffset': c * (1 - Math.min(1, Math.max(0, frac))), 'stroke-linecap': 'round', transform: `rotate(-90 ${size / 2} ${size / 2})` });
  el.append(svg('svg', { width: size, height: size }, track, val), h('div', { class: 'ring-in' }, inner));
  el.update = f => val.setAttribute('stroke-dashoffset', c * (1 - Math.min(1, Math.max(0, f))));
  return el;
}
