(() => {
'use strict';
const KEY = 'polyglot-v1';
const LOCAL_ONLY = ['apiKey', 'model', 'syncToken', 'gistId']; // never synced
const defaults = { lang: 'es', rate: 0.9, level: 'A1', apiKey: '', model: 'claude-haiku-5-5',
  streak: 0, lastDay: null, langs: {}, syncToken: '', gistId: '', syncedAt: 0, modified: 0 };
let state = { ...defaults };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { state.modified = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
const P = () => PACKS[state.lang] || PACKS.es;
const L = () => (state.langs[state.lang] ||= { xp: 0, done: {}, srs: {} });
const DAY = 864e5;
const dayStr = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const today = () => dayStr(new Date());
const streakNow = () => (state.lastDay === today() || state.lastDay === dayStr(new Date(Date.now() - DAY))) ? state.streak : 0;
function touchStreak() {
  if (state.lastDay === today()) return;
  state.streak = state.lastDay === dayStr(new Date(Date.now() - DAY)) ? state.streak + 1 : 1;
  state.lastDay = today();
}

// ---------- DOM helper ----------
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for (const c of kids.flat()) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(c)); }
  return e;
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿¡?!.,;:'’"]/g, ' ').replace(/\s+/g, ' ').trim();
function sim(a, b) {
  a = norm(a); b = norm(b); if (a === b) return 1;
  const m = a.length, n = b.length; if (!m || !n) return 0;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur; }
  return 1 - prev[n] / Math.max(m, n);
}

// ---------- Voice ----------
const Voice = {
  voices: [],
  init() { if (!window.speechSynthesis) return; const l = () => this.voices = speechSynthesis.getVoices(); l(); speechSynthesis.onvoiceschanged = l; },
  pick(lang) {
    const pre = lang.slice(0, 2).toLowerCase();
    const c = this.voices.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(pre));
    const good = v => /premium|enhanced|natural|siri/i.test(v.name);
    return c.find(v => v.lang.toLowerCase() === lang.toLowerCase() && good(v)) || c.find(good) ||
      c.find(v => v.lang.toLowerCase() === lang.toLowerCase()) || c[0];
  },
  async pair(item, gap = 1400) { // English first, a pause to think/repeat, then the target language
    await this.speak(item[1], false, 'en-US'); await new Promise(r => setTimeout(r, gap)); return this.speak(item[0]);
  },
  speak(text, slow, lang) {
    return new Promise(res => {
      if (!window.speechSynthesis) return res();
      speechSynthesis.cancel(); lang = lang || P().speech;
      const u = new SpeechSynthesisUtterance(text); u.lang = lang;
      const v = this.pick(lang); if (v) u.voice = v;
      u.rate = slow ? 0.6 : state.rate; u.onend = u.onerror = () => res();
      speechSynthesis.speak(u);
    });
  },
  supported: () => !!(window.SpeechRecognition || window.webkitSpeechRecognition),
  listen(lang) {
    return new Promise((res, rej) => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return rej(new Error('unsupported'));
      const r = new SR(); r.lang = lang; r.interimResults = false; r.maxAlternatives = 5; let got = false;
      r.onresult = e => { got = true; res([...e.results[0]].map(a => a.transcript)); };
      r.onerror = e => rej(new Error(e.error));
      r.onend = () => { if (!got) rej(new Error('no-speech')); };
      try { r.start(); } catch (e) { rej(e); }
    });
  },
};

// ---------- SRS ----------
const INTERVALS = [0, 1, 2, 4, 8, 16, 32];
function srsUpdate(item, ok) {
  const s = (L().srs[item[0]] ||= { box: 0, due: 0, e: item[1] });
  s.box = ok ? Math.min(s.box + 1, 6) : 0;
  s.due = Date.now() + INTERVALS[s.box] * DAY; s.u = Date.now();
}
const allItems = () => P().units.flatMap(u => u.lessons.flatMap(l => l.items));
function dueItems() {
  const st = L().srs; const map = new Map(allItems().map(i => [i[0], i]));
  const keys = Object.keys(st).filter(k => map.has(k));
  let due = keys.filter(k => st[k].due <= Date.now()).sort((a, b) => st[a].due - st[b].due);
  return { due: due.map(k => map.get(k)), known: keys.length, all: keys.map(k => map.get(k)) };
}

// ---------- Navigation ----------
const app = document.getElementById('app');
let tab = 'learn';
function show(node) { app.replaceChildren(node); window.scrollTo(0, 0); }
function renderChrome() {
  const top = document.getElementById('top');
  const sel = h('select', { class: 'chip', onchange: e => { state.lang = e.target.value; save(); go(tab); } },
    Object.values(PACKS).map(p => h('option', { value: p.code, ...(p.code === state.lang ? { selected: '' } : {}) }, `${p.flag} ${p.name}`)));
  top.replaceChildren(h('span', { class: 'logo' }, '🦜 Polyglot'), sel,
    h('span', { class: 'chip' }, `🔥 ${streakNow()}`), h('span', { class: 'chip' }, `⚡ ${L().xp}`));
  const tabs = [['learn', '🏠', 'Learn'], ['review', '🔁', 'Review'], ['talk', '🎙️', 'Talk'], ['settings', '⚙️', 'Settings']];
  document.getElementById('tabs').replaceChildren(...tabs.map(([k, i, n]) =>
    h('button', { class: tab === k ? 'on' : '', onclick: () => go(k) }, h('span', { class: 'i' }, i), n)));
}
function go(t) {
  tab = t; speechSynthesis && speechSynthesis.cancel(); renderChrome();
  show({ learn: viewHome, review: viewReview, talk: viewTalk, settings: viewSettings }[t]());
}
function fullscreen(node) { document.getElementById('tabs').style.display = 'none'; show(node); }
function exitSession() { document.getElementById('tabs').style.display = ''; document.querySelectorAll('.feedback').forEach(f => f.remove()); go(tab); }

// ---------- Home ----------
function viewHome() {
  const pack = P(), st = L(); const root = h('div');
  const total = pack.units.reduce((n, u) => n + u.lessons.length, 0), done = Object.keys(st.done).length;
  root.append(h('div', { class: 'card' },
    h('h3', {}, `${pack.flag} ${pack.name}: road to fluency`),
    h('p', { class: 'muted' }, 'A1 → A2 → B1 → B2 → C1 → C2. Content available so far: A1.'),
    h('div', { class: 'road' }, h('div', { class: 'bar' }, h('i', { style: `width:${done / total * 100}%` })), `${done}/${total}`)));
  pack.units.forEach((u, ui) => {
    root.append(h('div', { class: 'unit-head' }, h('h2', {}, `Unit ${ui + 1} · ${u.title} (${u.level})`), h('p', {}, u.desc)));
    root.append(h('div', { class: 'path' }, u.lessons.map(l => {
      const s = st.done[l.id] || 0;
      return h('button', { class: 'node' + (s ? ' done' : ''), onclick: () => lessonIntro(l) },
        h('span', { class: 'ico' }, l.icon), h('span', { class: 'ttl' }, l.title), h('span', { class: 'stars' }, '★'.repeat(s) + '☆'.repeat(3 - s)));
    })));
  });
  return root;
}
let playToken = 0;
function lessonIntro(l) {
  const root = h('div', {}, h('div', { class: 'session-top' }, h('button', { class: 'x', onclick: exitSession }, '✕'), h('h2', {}, `${l.icon} ${l.title}`)),
    h('p', { class: 'muted' }, `Each phrase is spoken in English first, then in ${P().name}. Tap 🔊 to hear one, or play them all and repeat out loud after the pause.`),
    h('div', { class: 'row', style: 'margin-bottom:14px' },
      h('button', { class: 'btn alt', onclick: async e => {
        const b = e.target; if (b.dataset.on) { b.dataset.on = ''; b.textContent = '▶ Play all'; playToken++; speechSynthesis.cancel(); return; }
        const my = ++playToken; b.dataset.on = '1'; b.textContent = '⏹ Stop';
        for (const i of l.items) { if (my !== playToken) return; await Voice.pair(i, 2200); await new Promise(r => setTimeout(r, 1200)); }
        if (my === playToken) { b.dataset.on = ''; b.textContent = '▶ Play all'; }
      } }, '▶ Play all')),
    h('div', { class: 'card' }, l.items.map(i => h('div', { class: 'vocab' },
      h('button', { class: 'say', onclick: () => { playToken++; Voice.pair(i); } }, '🔊'),
      h('div', {}, h('div', { class: 'e', style: 'font-size:15px;color:var(--ink)' }, '🇬🇧 ' + i[1]), h('div', { class: 't' }, `${P().flag} ${i[0]}`))))),
    h('button', { class: 'btn', onclick: () => { playToken++; speechSynthesis.cancel(); runSession(l.items, r => finishLesson(l, r)); } }, 'Start'));
  fullscreen(root);
}

// ---------- Exercise session ----------
function buildQueue(items) {
  const first = [], second = [];
  items.forEach((it, i) => {
    first.push({ type: Math.random() < 0.5 ? 'listen' : 'read', item: it });
    second.push({ type: ['build', 'type', 'speak'][i % 3], item: it });
  });
  return [...shuffle(first), ...shuffle(second)];
}
function distractors(item, field, n = 3) {
  const seen = new Set([item[field]]); const out = [];
  for (const c of shuffle(allItems())) { if (!seen.has(c[field])) { seen.add(c[field]); out.push(c[field]); if (out.length === n) break; } }
  return out;
}
function runSession(items, onDone) {
  const queue = buildQueue(items); const total = queue.length; let finished = 0, mistakes = 0, correct = 0;
  const root = h('div'); const prog = h('i', { style: 'width:0%' });
  const body = h('div');
  root.append(h('div', { class: 'session-top' }, h('button', { class: 'x', onclick: exitSession }, '✕'), h('div', { class: 'bar' }, prog)), body);
  fullscreen(root);
  function next() {
    document.querySelectorAll('.feedback').forEach(f => f.remove());
    prog.style.width = `${finished / total * 100}%`;
    if (!queue.length) return onDone({ total, mistakes, correct });
    const ex = queue.shift();
    const answer = (ok, skipped) => {
      if (!skipped) { srsUpdate(ex.item, ok); }
      if (ok) { correct++; if (!skipped || true) finished++; } else { mistakes++; queue.push({ type: 'read', item: ex.item }); }
      const fb = h('div', { class: 'feedback ' + (ok ? 'ok' : 'no') }, h('div', {},
        h('div', { class: 'msg' }, ok ? (skipped ? 'Skipped' : 'Correct!') : 'Not quite', h('small', {}, `${ex.item[0]} — ${ex.item[1]}`)),
        h('button', { class: 'btn' + (ok ? '' : ' bad'), onclick: next }, 'Continue')));
      document.body.append(fb);
      if (ex.type === 'listen' || ex.type === 'type') Voice.speak(ex.item[1], false, 'en-US').then(() => Voice.speak(ex.item[0]));
      else Voice.pair(ex.item, 700);
    };
    body.replaceChildren(EX[ex.type](ex.item, answer));
  }
  next();
}
const EX = {
  listen(item, answer) {
    Voice.speak(item[0]);
    return choice('What do you hear?', null, item[1], distractors(item, 1), answer, item[0]);
  },
  read(item, answer) {
    if (Math.random() < 0.5) return choice('Pick the meaning', item[0], item[1], distractors(item, 1), answer, item[0]);
    return choice('How do you say…', item[1], item[0], distractors(item, 0), answer);
  },
  build(item, answer) {
    const words = item[0].split(' ');
    if (words.length < 2) return choice('How do you say…', item[1], item[0], distractors(item, 0), answer);
    const extra = shuffle([...new Set(shuffle(allItems()).flatMap(i => i[0].split(' ')).filter(w => !words.includes(w)))]).slice(0, 3);
    const tiles = shuffle([...words, ...extra]); const line = h('div', { class: 'answer-line' }); const bank = h('div', { class: 'bank' });
    const chosen = [];
    const check = h('button', { class: 'btn', disabled: '', onclick: () => {
      bank.querySelectorAll('button').forEach(b => b.disabled = true); check.remove();
      answer(norm(chosen.map(c => c.w).join(' ')) === norm(item[0]));
    } }, 'Check');
    tiles.forEach(w => {
      const b = h('button', { class: 'tile', onclick: () => {
        const c = { w, el: h('button', { class: 'tile', onclick: () => { line.removeChild(c.el); chosen.splice(chosen.indexOf(c), 1); b.classList.remove('used'); sync(); } }, w) };
        chosen.push(c); line.append(c.el); b.classList.add('used'); sync();
      } }, w); bank.append(b);
    });
    const sync = () => { if (chosen.length) check.removeAttribute('disabled'); else check.setAttribute('disabled', ''); };
    return h('div', {}, h('div', { class: 'prompt' }, 'Translate this sentence'), h('div', { class: 'target' }, item[1]), line, bank, h('div', { class: 'row' }, check));
  },
  type(item, answer) {
    Voice.speak(item[0]);
    const inp = h('input', { class: 'txt', placeholder: `Type in ${P().name}`, autocapitalize: 'off', autocorrect: 'off' });
    const go1 = () => { inp.disabled = true; answer(norm(inp.value) === norm(item[0])); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && inp.value.trim()) go1(); });
    setTimeout(() => inp.focus(), 50);
    return h('div', {}, h('div', { class: 'prompt' }, 'Type what you hear'),
      h('div', { class: 'row' }, h('button', { class: 'say big', onclick: () => Voice.speak(item[0]) }, '🔊'),
        h('button', { class: 'say', onclick: () => Voice.speak(item[0], true) }, '🐢')),
      h('div', { style: 'margin:18px 0' }, inp), h('button', { class: 'btn', onclick: () => inp.value.trim() && go1() }, 'Check'));
  },
  speak(item, answer) {
    const status = h('p', { class: 'muted' }, Voice.supported() ? 'Tap the mic and say it' : 'Speech recognition is not available here. Say it out loud, then self-check.');
    const mic = h('button', { class: 'say big mic' }, '🎤');
    const skip = h('button', { class: 'link', onclick: () => answer(true, true) }, "Can't speak now");
    mic.onclick = async () => {
      if (!Voice.supported()) { mic.disabled = true; return answer(true); }
      mic.classList.add('rec'); status.textContent = 'Listening…';
      try {
        const alts = await Voice.listen(P().speech);
        const best = Math.max(...alts.map(a => sim(a, item[0])));
        mic.classList.remove('rec'); mic.disabled = true; skip.remove();
        status.textContent = `Heard: “${alts[0]}”`; answer(best >= 0.8);
      } catch (e) {
        mic.classList.remove('rec');
        status.textContent = e.message === 'not-allowed' ? 'Microphone blocked — allow it in the browser/site settings.' : 'Didn’t catch that — try again.';
      }
    };
    return h('div', {}, h('div', { class: 'prompt' }, 'Say this out loud'),
      h('div', { class: 'target' }, h('button', { class: 'say', onclick: () => Voice.speak(item[0]) }, '🔊'), item[0]),
      h('div', { class: 'sub' }, item[1]), mic, status, skip);
  },
};
function choice(prompt, shown, correct, wrongs, answer, speakText) {
  const opts = shuffle([correct, ...wrongs]); const box = h('div', { class: 'opts' });
  opts.forEach(o => {
    const b = h('button', { class: 'opt', onclick: () => {
      box.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.textContent === correct) x.classList.add('ok'); });
      if (o !== correct) b.classList.add('no'); answer(o === correct);
    } }, o); box.append(b);
  });
  return h('div', {}, h('div', { class: 'prompt' }, prompt),
    shown ? h('div', { class: 'target' }, speakText ? h('button', { class: 'say', onclick: () => Voice.speak(speakText) }, '🔊') : null, shown)
      : h('div', { class: 'row', style: 'margin:14px 0' }, h('button', { class: 'say big', onclick: () => Voice.speak(speakText) }, '🔊'), h('button', { class: 'say', onclick: () => Voice.speak(speakText, true) }, '🐢')),
    box);
}
function finishLesson(l, r) {
  const acc = (r.total - r.mistakes) / (r.total + r.mistakes - 0) || 0;
  const stars = r.mistakes === 0 ? 3 : r.mistakes <= 3 ? 2 : 1;
  const xp = 10 + r.correct;
  if (l) { const st = L(); st.done[l.id] = Math.max(st.done[l.id] || 0, stars); }
  L().xp += xp; touchStreak(); save(); autoSync();
  fullscreen(h('div', { class: 'finish' }, h('div', { class: 'stars' }, l ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '✓'),
    h('h1', {}, l ? 'Lesson complete!' : 'Review complete!'),
    h('div', { class: 'stats' }, h('div', { class: 'card' }, h('b', {}, `+${xp}`), 'XP'), h('div', { class: 'card' }, h('b', {}, r.mistakes), 'Mistakes'), h('div', { class: 'card' }, h('b', {}, `🔥 ${streakNow()}`), 'Streak')),
    h('button', { class: 'btn', onclick: exitSession }, 'Continue')));
}

// ---------- Review ----------
function viewReview() {
  const { due, known, all } = dueItems(); const root = h('div');
  root.append(h('h2', {}, 'Review'), h('p', { class: 'muted' }, 'Words you have practiced come back at growing intervals so they stick.'));
  if (!known) return root.append(h('div', { class: 'empty' }, 'Finish a lesson first — your words will show up here.')), root;
  const pool = due.length ? due : shuffle(all);
  root.append(h('div', { class: 'card' }, h('h3', {}, due.length ? `${due.length} due now` : 'Nothing due — extra practice'), h('p', { class: 'muted' }, `${known} words learned`),
    h('button', { class: 'btn', onclick: () => runSession(pool.slice(0, 8), r => finishLesson(null, r)) }, 'Start review')));
  return root;
}

// ---------- Talk ----------
function viewTalk() {
  const root = h('div'); root.append(h('h2', {}, 'Talk'));
  root.append(h('div', { class: 'card' }, h('h3', {}, '🤖 AI conversation tutor'),
    h('p', { class: 'muted' }, 'Free-form voice chat that adapts to your level and corrects you. Needs your Anthropic API key in Settings.'),
    h('button', { class: 'btn', onclick: startTutor }, 'Start chatting')));
  root.append(h('h3', {}, 'Guided role-plays'));
  (P().dialogues || []).forEach(d => root.append(h('div', { class: 'card row' }, h('b', { style: 'flex:1' }, d.title), h('button', { class: 'btn alt', onclick: () => startDialogue(d) }, 'Play'))));
  return root;
}
function startDialogue(d) {
  let i = 0; const chat = h('div', { class: 'chat' }); const ctl = h('div');
  fullscreen(h('div', {}, h('div', { class: 'session-top' }, h('button', { class: 'x', onclick: exitSession }, '✕'), h('h2', {}, d.title)), chat, ctl));
  const bubble = (t, e, me) => { chat.append(h('div', { class: 'bubble' + (me ? ' me' : '') }, t, h('span', { class: 'tr' }, e))); window.scrollTo(0, document.body.scrollHeight); };
  async function step() {
    if (i >= d.turns.length) { ctl.replaceChildren(h('button', { class: 'btn', onclick: () => { L().xp += 15; touchStreak(); save(); autoSync(); exitSession(); } }, 'Finish (+15 XP)')); return; }
    const t = d.turns[i++];
    if (t.who === 'npc') { ctl.replaceChildren(); bubble(t.t, t.e); await Voice.speak(t.t); return step(); }
    const status = h('p', { class: 'muted' }, 'Say your line');
    const mic = h('button', { class: 'say big mic' }, '🎤');
    const pass = () => { bubble(t.t, t.e, true); step(); };
    mic.onclick = async () => {
      if (!Voice.supported()) return pass();
      mic.classList.add('rec'); status.textContent = 'Listening…';
      try { const alts = await Voice.listen(P().speech); mic.classList.remove('rec');
        if (Math.max(...alts.map(a => sim(a, t.t))) >= 0.75) pass(); else status.textContent = `Heard “${alts[0]}” — try again.`;
      } catch (e) { mic.classList.remove('rec'); status.textContent = 'Didn’t catch that — try again.'; }
    };
    ctl.replaceChildren(h('div', { class: 'card' }, h('div', { class: 'target' }, h('button', { class: 'say', onclick: () => Voice.speak(t.t) }, '🔊'), t.t), h('div', { class: 'sub' }, t.e)), mic, status, h('button', { class: 'link', onclick: pass }, 'Skip'));
  }
  step();
}

// ---------- AI tutor ----------
function startTutor() {
  if (!state.apiKey) { alert('Add your Anthropic API key in Settings first.'); return go('settings'); }
  const pack = P(); const history = []; const chat = h('div', { class: 'chat' });
  const inp = h('input', { placeholder: `Write or speak in ${pack.name}…`, autocapitalize: 'off' });
  const mic = h('button', { class: 'say mic' }, '🎤'); const sendB = h('button', { class: 'say' }, '➤');
  fullscreen(h('div', {}, h('div', { class: 'session-top' }, h('button', { class: 'x', onclick: exitSession }, '✕'), h('h2', {}, `Chat in ${pack.name} (${state.level})`)), chat, h('div', { class: 'composer' }, mic, inp, sendB)));
  const sys = `You are a warm, patient ${pack.name} conversation tutor for an English-speaking learner at CEFR level ${state.level}. Keep each reply to 1-3 short sentences in ${pack.name}, using vocabulary and grammar appropriate for ${state.level}. Always end with a simple question to keep the conversation going. Respond ONLY with JSON: {"reply":"<in ${pack.name}>","english":"<English translation>","correction":"<if the learner's last message had mistakes, a brief friendly correction in English including the corrected sentence; otherwise empty string>"}`;
  async function turn(userText, hidden) {
    if (!hidden) chat.append(h('div', { class: 'bubble me' }, userText));
    history.push({ role: 'user', content: userText });
    const wait = h('div', { class: 'bubble muted' }, '…'); chat.append(wait);
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': state.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: state.model, max_tokens: 500, system: sys, messages: history }) });
      const data = await r.json(); if (data.error) throw new Error(data.error.message);
      const text = data.content[0].text; history.push({ role: 'assistant', content: text });
      let j; try { j = JSON.parse(text.match(/\{[\s\S]*\}/)[0]); } catch (e) { j = { reply: text, english: '', correction: '' }; }
      wait.remove();
      chat.append(h('div', { class: 'bubble' }, j.reply, j.english && h('span', { class: 'tr' }, j.english), j.correction && h('span', { class: 'fix' }, '✏️ ' + j.correction)));
      window.scrollTo(0, document.body.scrollHeight); Voice.speak(j.reply);
    } catch (e) { wait.textContent = 'Error: ' + e.message; }
  }
  const send = () => { const v = inp.value.trim(); if (!v) return; inp.value = ''; turn(v); };
  sendB.onclick = send; inp.addEventListener('keydown', e => e.key === 'Enter' && send());
  mic.onclick = async () => {
    mic.classList.add('rec');
    try { const a = await Voice.listen(pack.speech); mic.classList.remove('rec'); turn(a[0]); } catch (e) { mic.classList.remove('rec'); alert('Could not use the microphone: ' + e.message); }
  };
  turn('(Please start the conversation with a friendly greeting and a first question.)', true);
  L().xp += 10; touchStreak(); save();
}

// ---------- Sync (private GitHub Gist) ----------
const GIST_FILE = 'polyglot.json', GIST_DESC = 'polyglot-sync';
const gh = (path, opts = {}) => fetch('https://api.github.com' + path, { ...opts, headers: { Authorization: 'Bearer ' + state.syncToken, Accept: 'application/vnd.github+json', 'content-type': 'application/json' } }).then(async r => { if (!r.ok) throw new Error(`GitHub ${r.status}`); return r.json(); });
const payload = () => { const o = { ...state }; LOCAL_ONLY.forEach(k => delete o[k]); delete o.syncedAt; return o; };
function merge(remote) {
  if (!remote) return;
  for (const [code, r] of Object.entries(remote.langs || {})) {
    const l = (state.langs[code] ||= { xp: 0, done: {}, srs: {} });
    l.xp = Math.max(l.xp, r.xp || 0);
    for (const [k, v] of Object.entries(r.done || {})) l.done[k] = Math.max(l.done[k] || 0, v);
    for (const [k, v] of Object.entries(r.srs || {})) if (!l.srs[k] || (v.u || 0) > (l.srs[k].u || 0)) l.srs[k] = v;
  }
  if ((remote.lastDay && remote.lastDay !== state.lastDay) ? new Date(remote.lastDay) > new Date(state.lastDay || 0) : false) { state.streak = remote.streak; state.lastDay = remote.lastDay; }
  else if (remote.lastDay === state.lastDay) state.streak = Math.max(state.streak, remote.streak || 0);
  if ((remote.modified || 0) > state.modified) { state.rate = remote.rate ?? state.rate; state.level = remote.level ?? state.level; }
}
let syncing = false;
async function syncNow() {
  if (!state.syncToken || syncing) return 'off'; syncing = true;
  try {
    if (!state.gistId) {
      const list = await gh('/gists?per_page=100'); const g = list.find(x => x.description === GIST_DESC && x.files[GIST_FILE]);
      if (g) state.gistId = g.id;
    }
    if (state.gistId) {
      const g = await gh('/gists/' + state.gistId);
      const f = g.files[GIST_FILE]; merge(f ? JSON.parse(f.content) : null);
      await gh('/gists/' + state.gistId, { method: 'PATCH', body: JSON.stringify({ files: { [GIST_FILE]: { content: JSON.stringify(payload()) } } }) });
    } else {
      const g = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: GIST_DESC, public: false, files: { [GIST_FILE]: { content: JSON.stringify(payload()) } } }) });
      state.gistId = g.id;
    }
    state.syncedAt = Date.now(); save(); return 'ok';
  } finally { syncing = false; }
}
const autoSync = () => { syncNow().then(() => renderChrome()).catch(() => {}); };

// ---------- Settings ----------
function viewSettings() {
  const root = h('div'); root.append(h('h2', {}, 'Settings'));
  const v = Voice.pick(P().speech);
  root.append(h('div', { class: 'card' }, h('h3', {}, 'Voice'),
    h('p', { class: v ? 'muted' : '', style: v ? '' : 'color:var(--red)' }, v ? `${P().name} voice: ${v.name}. Tip: install a Premium/Enhanced voice in your system settings for more natural speech.` : `No ${P().name} voice found on this device. Install one in system settings (Accessibility → Spoken Content).`),
    h('button', { class: 'btn alt', onclick: () => Voice.speak(P().units[0].lessons[0].items[0][0]) }, 'Test voice'),
    h('label', { class: 'f' }, 'Speech speed'), h('input', { type: 'range', min: '0.5', max: '1.2', step: '0.05', value: state.rate, onchange: e => { state.rate = +e.target.value; save(); } })));
  root.append(h('div', { class: 'card' }, h('h3', {}, 'Learning'),
    h('label', { class: 'f' }, 'Your level (used by the AI tutor)'),
    h('select', { onchange: e => { state.level = e.target.value; save(); } }, ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(l => h('option', { value: l, ...(l === state.level ? { selected: '' } : {}) }, l))),
    h('label', { class: 'f' }, 'Anthropic API key (for the AI tutor)'),
    h('input', { type: 'password', value: state.apiKey, placeholder: 'sk-ant-…', onchange: e => { state.apiKey = e.target.value.trim(); save(); } }),
    h('label', { class: 'f' }, 'Tutor model'), h('input', { value: state.model, onchange: e => { state.model = e.target.value.trim(); save(); } })));
  const msg = h('p', { class: 'muted' }, state.syncedAt ? `Last synced ${new Date(state.syncedAt).toLocaleString()}` : 'Not synced yet.');
  root.append(h('div', { class: 'card' }, h('h3', {}, '🔄 Sync between iPhone and Mac'),
    h('p', { class: 'muted' }, 'Progress is saved in a private GitHub Gist in your own account. Use the same token on every device. Create a token at github.com/settings/tokens with only the “gist” permission. The token and API key stay on each device and are never uploaded.'),
    h('label', { class: 'f' }, 'GitHub token'),
    h('input', { type: 'password', value: state.syncToken, placeholder: 'ghp_…', onchange: e => { state.syncToken = e.target.value.trim(); state.gistId = ''; save(); } }),
    msg, h('button', { class: 'btn', onclick: async () => { msg.textContent = 'Syncing…'; try { await syncNow(); msg.textContent = 'Synced ✓'; renderChrome(); } catch (e) { msg.textContent = 'Sync failed: ' + e.message; } } }, 'Sync now')));
  root.append(h('div', { class: 'card' }, h('h3', {}, 'Danger zone'),
    h('button', { class: 'btn bad', onclick: () => { if (confirm(`Reset all ${P().name} progress on this device?`)) { delete state.langs[state.lang]; save(); go('settings'); } } }, 'Reset this language')));
  return root;
}

Voice.init();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
go('learn');
autoSync();
document.addEventListener('visibilitychange', () => { if (!document.hidden) autoSync(); });
})();
