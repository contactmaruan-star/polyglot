import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../renderer/js/logic.js';
import { defaultState } from '../renderer/js/data.js';

const S = (...d) => new Set(d);
test('streak counts consecutive days, forgives one miss, breaks on two', () => {
  assert.equal(L.streak(S('2026-03-08', '2026-03-09', '2026-03-10'), '2026-03-10'), 3);
  assert.equal(L.streak(S('2026-03-08', '2026-03-09'), '2026-03-10'), 2, 'today in progress is not a miss');
  assert.equal(L.streak(S('2026-03-07', '2026-03-09'), '2026-03-10'), 2, 'one missed day is forgiven');
  assert.equal(L.streak(S('2026-03-05', '2026-03-06'), '2026-03-10'), 0, 'two missed days break it');
  assert.equal(L.streak(S(), '2026-03-10'), 0);
});
test('bestStreak', () => {
  assert.equal(L.bestStreak(S('2026-01-01', '2026-01-02', '2026-01-04', '2026-02-01')), 3);
});
test('date helpers survive month/DST boundaries', () => {
  assert.equal(L.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(L.addDays('2026-03-08', 1), '2026-03-09');
  assert.equal(L.weekStart('2026-03-11'), '2026-03-09');
  assert.equal(L.daysBetween('2026-01-01', '2026-12-31'), 364);
});
test('dayStats completion and productive day', () => {
  const s = defaultState('2026-03-10');
  s.settings.waterGoal = 2;
  s.tasks.push({ id: 'a', title: 'x', day: '2026-03-10', done: true, doneDay: '2026-03-10' }, { id: 'b', title: 'y', day: '2026-03-10', done: false });
  s.days['2026-03-10'] = { water: 2, mission: { text: 'm', done: true } };
  const st = L.dayStats(s, '2026-03-10');
  assert.equal(st.tasksTotal, 2); assert.equal(st.tasksDone, 1);
  assert.equal(st.habitsDone, 1); // hydration is derived from water
  assert.equal(st.done, 3); assert.equal(st.total, 2 + 1 + s.habits.length);
  assert.ok(L.isProductive(s, '2026-03-10'));
  assert.ok(!L.isProductive(s, '2026-03-09'));
});
test('focus time counts actual seconds only', () => {
  const s = defaultState('2026-03-10');
  s.sessions.push({ id: 1, day: '2026-03-10', actualSec: 600 }, { id: 2, day: '2026-03-10', actualSec: 300 });
  assert.equal(L.focusSeconds(s, '2026-03-10'), 900);
});
test('carried-over tasks show on today only', () => {
  const s = defaultState('2026-03-10'); const today = L.dayKey();
  s.tasks.push({ id: 'o', title: 'old', day: '2000-01-01', done: false }, { id: 'p', title: 'old done', day: '2000-01-01', done: true });
  assert.deepEqual(L.tasksFor(s, today).map(t => t.id), ['o']);
  assert.deepEqual(L.tasksFor(s, '2000-01-02').map(t => t.id), []);
});
