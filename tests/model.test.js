import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  BACKUP, KEY, activeLogs, calendar, dayKey, finish, garden, newProject,
  persist, readJournal, rewardFor, totals, validDay, weekOf
} from '../model.js';

const log = (n, type = 'Writing', extra = {}) =>
  ({type, n, reward: rewardFor(type, n), date: '1/2/2025', projectId: 'original', ...extra});
const old = {
  title: 'An open book', goal: 65000, night: true, weekly: 5, sound: true,
  owned: ['desk', 'cat'], placed: ['cat'], custom: {keep: 1},
  logs: [log(5000, 'Writing', {archived: true}), log(360), log(3, 'Planning')],
  books: [{title: 'The first', words: 5000, sessions: 1, minutes: 0, date: '1/1/2025'}]
};
const raw = JSON.stringify(old);

test('migration preserves the book, archived logs, purchases, extra fields and existing rewards', () => {
  const s = readJournal(raw);
  assert.equal(s.logs[0].projectId, s.books[0].projectId);
  assert.deepEqual(s.owned, old.owned);
  assert.deepEqual(s.placed, old.placed);
  assert.deepEqual(s.custom, old.custom);
  assert.equal(totals(activeLogs(s)).Writing, 360);
  assert.equal(garden(s).all.Writing, 5360);
  assert.equal(garden(s).balance, 30 + 100 + 250 + 18 + 1 - 200);
  assert.deepEqual(readJournal(JSON.stringify(s)), s);
});

test('initial saves need no books, timestamp or weekly settings', () => {
  const s = readJournal(JSON.stringify({title: 'Dawn', goal: 100, logs: [
    {n: 9, type: 'Planning', date: '20.11.2025', reward: 14}
  ]}));
  assert.equal(s.weekly, 3);
  assert.equal(s.logs[0].reward, 14);
  assert.equal(s.logs[0].date, '20.11.2025');
  assert.deepEqual(s.books, []);
});

test('read errors do not silently produce a blank journal', () => {
  for (const bad of ['null', '[]', '{', '{}', '', ...[
    {version: 80}, {logs: [{}]}, {logs: [log(-1)]}, {logs: [log(1.5)]},
    {weekly: 9}, {books: [{title:'missing fields'}]}, {placed:'desk'}
  ].map(v => JSON.stringify({...old, ...v}))]) assert.throws(() => readJournal(bad));
  const s = readJournal(raw);
  s.logs[1].projectId = 'wrong';
  assert.throws(() => readJournal(JSON.stringify(s)));
});

test('save is guarded against stale tabs and failed writes, with exact pre-migration and pre-restore copies', () => {
  const files = new Map([[KEY, raw]]);
  const storage = {getItem: key => files.get(key) ?? null, setItem: (k, v) => files.set(k, v)};
  const s = readJournal(raw);
  assert.throws(() => persist(storage, null, s), /another tab/);
  const failed = {...storage, setItem: () => { throw Error('Quota'); }};
  assert.throws(() => persist(failed, raw, s), /Quota/);
  assert.equal(files.get(KEY), raw);
  const first = persist(storage, raw, s);
  assert.equal(files.get(BACKUP), raw);
  persist(storage, first, readJournal(null), true);
  assert.equal(files.get('lq2.before-restore'), first);
  assert.equal(files.get(BACKUP), raw);
});

test('finish affects only the selected project and awards exactly 100 leaves', () => {
  const s = readJournal(raw);
  const before = garden(s);
  newProject(s, 'Second', 100);
  assert.throws(() => finish(s, {title: 'Empty'}));
  const id = s.activeId;
  s.logs.push(log(99, 'Writing', {projectId: id}), log(15, 'Editing', {projectId: id}), log(12, 'Planning', {projectId: id}));
  finish(s, {title: 'Second', author: 'A', color: '#135eff'});
  assert.equal(s.books[1].words, 99);
  assert.equal(s.books[1].minutes, 27);
  assert.equal(s.books[1].sessions, 3);
  assert.equal(totals(activeLogs(s)).Writing, 360);
  assert.equal(garden(s).all.Writing, before.all.Writing + 99);
  assert.equal(garden(s).balance, before.balance + 100 + 4 + 7 + 6);
  assert.deepEqual(readJournal(JSON.stringify(s)), s);
});

test('all activity grows the rose while ranks use writing only', () => {
  const s = readJournal(null);
  s.logs.push(log(990));
  assert.equal(garden(s).stage, 0);
  s.logs.push(log(1, 'Editing'));
  assert.equal(garden(s).stage, 1);
  assert.equal(garden(s).rank, 'First Quill');
  s.logs.push(log(400, 'Planning'));
  assert.equal(garden(s).stage, 2);
  assert.equal(garden(s).all.Writing, 990);
  assert.ok(garden(s).specimens[0].earned);
  s.logs.push(log(99500));
  assert.equal(garden(s).stage, 3);
  assert.equal(garden(s).rank, 'Literary Legend');
  assert.ok(garden(s).specimens[1].earned);
});

test('weekly goals use seven local calendar days, even across a year boundary', () => {
  const sunday = new Date(2026, 0, 4, 15);
  const week = weekOf(sunday);
  assert.equal(week[0].key, '2025-12-29');
  assert.equal(week.at(-1).key, dayKey(sunday));
  assert.equal(validDay('2025-02-29'), false);
  const days = calendar([
    log(2, 'Planning', {day:'2025-12-29'}),
    log(45, 'Editing', {date: week[0].date.toLocaleDateString()}),
    log(50, 'Writing', {stamp: sunday.getTime()}),
    log(40, 'Writing', {day:'2025-12-28'})
  ], sunday);
  assert.equal(days.filter(d => d.sessions).length, 2);
  assert.equal(days[0].minutes, 47);
  assert.equal(days[6].Writing, 50);
});
