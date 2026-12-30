import {adjustKit, companions, discoveries, gardenPrint, itemFor, nextAlternate, planted, validKit, validPrint} from './cultivation.js?v=20';

// The lq2 record is extended in place. Preserve unrecognised fields and purchase
// arrays so moving to the journal never spends (or refunds) historical leaves.
export const KEY = 'lq2';
export const BACKUP = 'lq2.before-journal';
export const TIMED_TYPES = ['Editing', 'Planning', 'Research'];
export const TYPES = ['Writing', ...TIMED_TYPES];
export const TIME_MILESTONES = [15, 30, 60, 120, 180, 300, 600, 900, 1200, 1500, 1800, 2400, 3000, 4500, 6000, 9000, 15000, 30000, 60000];
export const COST = {plant: 20, rug: 35, lamp: 45, shelf: 70, cat: 90, desk: 110, art: 55, curtain: 60};
export const RANKS = [
  [100, 'First Quill'], [1000, 'Ink Sprout'], [5000, 'Story Gardener'],
  [10000, 'Storyteller'], [25000, 'Worldbuilder'], [50000, 'Master Quill'],
  [100000, 'Literary Legend']
];
export const STAGES = [
  {name: 'First blossom', image: 'rose', at: 0},
  {name: 'In bloom', image: 'bloom', at: 1000},
  {name: 'Butterfly visitor', image: 'butterfly', at: 5000},
  {name: 'Rose hips', image: 'hips', at: 25000}
];

const integer = (n, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= min && n <= max;
const string = value => typeof value === 'string';
const nonempty = value => string(value) && !!value.trim();
const optional = (value, test) => value === undefined || test(value);

export function dayKey(d = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
}

export function validDay(day) {
  return string(day) && /^\d{4}-\d\d-\d\d$/.test(day)
    && dayKey(new Date(day + 'T12:00:00')) === day;
}

export function sessionDay(log) {
  if (log.day) return log.day;
  if (log.stamp !== undefined) return dayKey(new Date(log.stamp));
  // The earliest saves only have a locale-specific string. Avoid guessing
  // month/day order. Match a known day using the browser's locale instead.
  return validDay(log.date) ? log.date : null;
}

export function weekOf(now = new Date()) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  monday.setDate(monday.getDate() - (now.getDay() + 6) % 7);
  return Array.from({length: 7}, (_, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    return {key: dayKey(date), date};
  });
}

// Match the older local date strings only when our locale reproduces them.
// Group in one pass even when the journal contains years of sessions.
function populateDays(days, logs) {
  const byKey = new Map(days.map(day => [day.key, day]));
  const byLabel = new Map(days.map(day => [day.date.toLocaleDateString(), day]));
  for (const day of days) day.entries = [];
  for (const log of logs) {
    const key = sessionDay(log);
    const day = key ? byKey.get(key) : byLabel.get(log.date);
    if (day) day.entries.push(log);
  }
  for (const day of days) Object.assign(day, totals(day.entries));
  return days;
}

export function calendar(logs, now = new Date()) {
  return populateDays(weekOf(now), logs);
}

// Weeks use local calendar dates, even across clock changes and New Year.
export function weekStart(day = dayKey(), offset = 0) {
  const date = new Date(day + 'T12:00:00');
  date.setDate(date.getDate() - (date.getDay() + 6) % 7 + offset * 7);
  return dayKey(date);
}

export function weekReport(s, day = dayKey(), today = dayKey()) {
  const days = calendar(s.logs, new Date(day + 'T12:00:00'));
  const start = days[0].key;
  const plan = s.weeklyPlans?.[start] ?? {};
  const entries = days.flatMap(d => d.entries);
  return {
    days, start, plan, entries, data: totals(entries),
    active: days.filter(d => d.sessions).length,
    // A new default should never impose a target on a past week.
    targetDays: plan.days ?? (start < weekStart(today) ? 0 : s.weekly),
    targets: plan.targets ?? {}
  };
}

export function weekMilestones(report, entry) {
  const {days, active, targetDays, targets, data} = report;
  const target = targets[entry.type];
  return {
    activity: !!target && data[entry.type] >= target && data[entry.type] - entry.n < target,
    days: !!targetDays && active === targetDays &&
      days.some(d => d.key === entry.day && d.sessions === 1)
  };
}

// One flower per activity on a manuscript, and one per goal each week.
// Remember the target that was reached, even if the writer revises it.
function flowerKey(f) {
  return JSON.stringify([f.week, f.projectId, f.type]);
}

function validFlowers(s, active, books) {
  const seen = new Set();
  return Array.isArray(s.goalFlowers) && s.goalFlowers.every(f => {
    if (!f || !integer(f.target, 1) || !optional(f.alternate, value => typeof value === 'boolean')) return false;
    const key = flowerKey(f);
    if (seen.has(key)) return false;
    seen.add(key);
    if (f.week !== undefined) {
      return f.projectId === undefined && validDay(f.week) && weekStart(f.week) === f.week
        && (f.type === 'Days' ? f.target <= 7 : TYPES.includes(f.type));
    }
    return TYPES.includes(f.type) && (active.has(f.projectId) || books.has(f.projectId));
  });
}

export function collectGoals(s, day = dayKey()) {
  const backfill = s.goalFlowers === undefined;
  s.goalFlowers ??= [];
  const seen = new Set(s.goalFlowers.map(flowerKey));
  const start = s.goalFlowers.length;
  function check(scope, type, target, value) {
    if (!target || value < target) return;
    const flower = {...scope, type, target};
    const key = flowerKey(flower);
    if (seen.has(key)) return;
    if (nextAlternate(s.goalFlowers)) flower.alternate = true;
    s.goalFlowers.push(flower);
    seen.add(key);
  }

  // On first load, count only weeks with known targets and this week.
  // Use the same local dates and legacy labels as the weekly review.
  const currentWeek = weekStart();
  const weeks = backfill ? [...new Set([...Object.keys(s.weeklyPlans ?? {}), currentWeek])].sort() : [weekStart(day)];
  const calendars = weeks.map(week => weekOf(new Date(week + 'T12:00:00')));
  populateDays(calendars.flat(), s.logs);
  for (const days of calendars) {
    const week = days[0].key;
    const plan = s.weeklyPlans?.[week];
    const data = totals(days.flatMap(d => d.entries));
    for (const type of TYPES) check({week}, type, plan?.targets?.[type], data[type]);
    check({week}, 'Days', plan?.days ?? (week === currentWeek ? s.weekly : 0), days.filter(d => d.sessions).length);
  }
  const projects = backfill ? s.projects : [current(s)];
  const logs = new Map(projects.map(p => [p.id, []]));
  for (const entry of s.logs) if (!entry.archived) logs.get(entry.projectId)?.push(entry);
  for (const project of projects) {
    const data = totals(logs.get(project.id));
    for (const type of TYPES) {
      check({projectId:project.id}, type, type === 'Writing' ? project.goal : project.timeGoals?.[type], data[type]);
    }
  }
  return s.goalFlowers.length - start;
}

export function draftPace(project, count, today = dayKey()) {
  const remaining = project.goal - count;
  if (!project.draftBy || remaining <= 0) return null;
  // Use civil dates as day numbers. Include both today and the chosen date.
  const days = (Date.parse(project.draftBy) - Date.parse(today)) / 86400000 + 1;
  if (days <= 0) return {past:true};
  return {days, perWeek: days <= 7 ? remaining : Math.ceil(remaining / days * 7)};
}

export function monthCalendar(logs, month) {
  const first = new Date(month + '-01T12:00:00');
  const last = new Date(first);
  last.setMonth(first.getMonth() + 1, 0);
  const days = Array.from({length:last.getDate()}, (_, i) => {
    const date = new Date(first);
    date.setDate(i + 1);
    return {date, key:dayKey(date)};
  });
  return populateDays(days, logs);
}

export function timeMilestone(before, after) {
  return TIME_MILESTONES.findLast(n => before < n && after >= n);
}

// Backdated sessions can move a milestone earlier. Leave the date out if
// legacy date strings make the order uncertain.
export function milestoneDates(entries, thresholds) {
  const dates = new Map();
  const dated = entries.map(log => ({day:sessionDay(log), n:log.n}));
  if (dated.some(log => !log.day)) return dates;
  let total = 0, index = 0;
  for (const log of dated.sort((a, b) => a.day.localeCompare(b.day))) {
    total += log.n;
    while (index < thresholds.length && total >= thresholds[index]) {
      dates.set(thresholds[index++], log.day);
    }
  }
  return dates;
}

export function rewardFor(type, n) {
  return Math.max(1, Math.floor(n / (type === 'Writing' ? 20 : 2)));
}

// Count real elapsed time across background tabs and reloads. The interval
// in the UI only repaints the clock. A paused timer has no start timestamp.
export function elapsed(timer, now = Date.now()) {
  return timer.elapsedMs + (timer.startedAt === null ? 0 : Math.max(0, now - timer.startedAt));
}

export function pauseTimer(timer, now = Date.now()) {
  timer.elapsedMs = elapsed(timer, now);
  timer.startedAt = null;
}

export function totals(logs) {
  const result = {Writing: 0, Editing: 0, Planning: 0, Research: 0, sessions: logs.length, leaves: 0, best: 0,
    writingMinutes: 0, timedWords: 0};
  for (const log of logs) {
    result[log.type] += log.n;
    result.leaves += log.reward;
    if (log.type === 'Writing') result.best = Math.max(result.best, log.n);
    if (log.type === 'Writing' && log.writingMinutes) {
      result.writingMinutes += log.writingMinutes;
      result.timedWords += log.n;
    }
  }
  result.minutes = result.Editing + result.Planning + result.Research;
  return result;
}

function illustrate(s, all, friends, binding = false) {
  const print = gardenPrint(all, s.books.length, s.gardenKit?.choices, s.night, s.goalFlowers, s.logs.at(-1), binding);
  // Only live gardens and newly bound books use the seasonal illustrations.
  print.version = 3;
  const blooming = planted(print.choices);
  const present = friends.filter(c => !c.remaining && blooming.includes(c.id));
  if (present.length) print.companions = present.map(c => c.id);
  return print;
}

export function garden(s) {
  const all = totals(s.logs);
  const spent = Object.entries(COST).reduce((sum, [key, cost]) => sum + (s.owned.includes(key) ? cost : 0), 0);
  const gardenSpend = (s.gardenKit?.owned ?? []).reduce((sum, id) => sum + (itemFor(id)?.cost ?? 0), 0);
  const balance = 30 + all.leaves + 100 * s.books.length - spent - gardenSpend;
  const growth = all.Writing + 10 * all.minutes;
  const stage = STAGES.findLastIndex(item => item.at <= growth);
  const rank = RANKS.findLast(([n]) => n <= all.Writing)?.[1] || 'New writer';
  const friends = companions(s.gardenKit, all.sessions);
  const print = illustrate(s, all, friends);
  return {all, balance, growth, stage, rank, print, companions:friends, ...discoveries(print)};
}

export function selectGardenItem(s, id, replace) {
  adjustKit(s, id, garden(s).balance, replace);
}

export function endpaper(s, index) {
  const book = s.books[index];
  if (book.endpaper) return book.endpaper;
  // Older books can only be illustrated from their own surviving records.
  const data = totals(s.logs.filter(l => l.archived && l.projectId === book.projectId));
  data.Writing = book.words;
  data.sessions = book.sessions;
  for (const type of TIMED_TYPES) {
    const amount = book[type.toLowerCase()];
    if (integer(amount)) data[type] = amount;
  }
  return gardenPrint(data, 1);
}

export function discoverySource(s, item) {
  if (item.metric === 'books') {
    const book = s.books[item.at - 1];
    return book && {bookIndex:item.at - 1, title:book.title, day:book.day, date:book.date};
  }
  const entries = s.logs.map((log, index) => ({log, index, day:sessionDay(log)}))
    .filter(({log}) => item.metric === 'sessions'
      || (item.metric === 'minutes' ? log.type !== 'Writing' : log.type === item.metric));
  // Encounters and heirlooms follow save order, including backdated work.
  if (!['heirloom','encounter'].includes(item.kind) && entries.every(e => e.day))
    entries.sort((a,b) => a.day.localeCompare(b.day));
  let total = 0;
  for (const {log, index, day} of entries) {
    total += item.metric === 'sessions' ? 1 : log.n;
    if (total >= item.at) {
      const project = log.archived ? s.books.find(p => p.projectId === log.projectId)
        : s.projects.find(p => p.id === log.projectId);
      return {logIndex:index, title:project?.title ?? 'Archived project', day, date:log.date};
    }
  }
}

export function current(s) {
  return s.projects.find(p => p.id === s.activeId);
}

export function activeLogs(s) {
  return s.logs.filter(log => !log.archived && log.projectId === s.activeId);
}

// The word target measures draft length. Older saves can still contain a
// conversion rate, which is intentionally ignored. Time goals are in minutes.
export function progress(project, data) {
  return {
    wordPercent: 100 * data.Writing / project.goal,
    time: TIMED_TYPES.map(type => ({
      type, logged: data[type], target: project.timeGoals?.[type] ?? 0
    }))
  };
}

export function selectProject(s, id) {
  s.activeId = id;
  const {title, goal} = current(s);
  Object.assign(s, {title, goal});
}

export function newProject(s, title, goal) {
  const id = crypto.randomUUID();
  s.projects.push({id, title, goal});
  selectProject(s, id);
}

export function finish(s, details) {
  if (current(s).timer) throw Error('Save or discard the timer before finishing this manuscript.');
  const logs = activeLogs(s);
  if (!logs.length) throw Error('Record your first session before finishing this manuscript.');
  const stats = totals(logs);
  collectGoals(s);
  s.books.push({
    ...details, projectId: s.activeId, date: new Date().toLocaleDateString(),
    day: dayKey(), words: stats.Writing, sessions: stats.sessions,
    minutes: stats.minutes, editing: stats.Editing, planning: stats.Planning, research: stats.Research,
    ...(stats.writingMinutes ? {writingMinutes:stats.writingMinutes} : {}),
    ...(current(s).draftBy ? {draftBy:current(s).draftBy} : {}),
    ...(current(s).nextStep ? {nextStep:current(s).nextStep} : {})
  });
  s.books.at(-1).endpaper = illustrate(s, totals(s.logs), companions(s.gardenKit, s.logs.length), true);
  for (const log of logs) log.archived = true;
  s.projects = s.projects.filter(p => p.id !== s.activeId);
  if (s.projects.length) selectProject(s, s.projects[0].id);
  else newProject(s, 'My next story', s.goal);
}

function validLog(l) {
  return l && TYPES.includes(l.type) && integer(l.n, 1) && nonempty(l.date)
    && optional(l.stamp, n => integer(n, 0, 8640000000000000))
    && optional(l.day, validDay) && optional(l.note, string)
    && optional(l.writingMinutes, n => l.type === 'Writing' && integer(n, 1, 1440))
    && optional(l.completedStep, validStep)
    && optional(l.archived, x => typeof x === 'boolean') && optional(l.reward, integer);
}

function validBook(b) {
  return b && nonempty(b.title) && nonempty(b.date) && integer(b.words)
    && integer(b.sessions) && integer(b.minutes) && optional(b.day, validDay)
    && optional(b.dedication, string) && optional(b.author, string) && optional(b.research, integer)
    && optional(b.writingMinutes, integer) && optional(b.draftBy, validDay) && optional(b.nextStep, validStep)
    && optional(b.endpaper, validPrint)
    && optional(b.color, color => string(color) && /^#[0-9a-f]{6}$/i.test(color));
}

function validStep(step) {
  return step && TYPES.includes(step.type) && nonempty(step.text) && step.text.length <= 180
    && optional(step.plannedDay, validDay);
}

function validPlans(plans) {
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  return record(plans) && Object.entries(plans).every(([start, plan]) =>
    validDay(start) && start === weekStart(start) && record(plan)
    && optional(plan.days, n => integer(n, 0, 7))
    && optional(plan.focus, text => string(text) && text.length <= 180)
    && optional(plan.reflection, text => string(text) && text.length <= 1000)
    && optional(plan.targets, targets => record(targets) &&
      Object.entries(targets).every(([type,n]) => TYPES.includes(type) &&
        integer(n, 1, type === 'Writing' ? Number.MAX_SAFE_INTEGER : 10080))));
}

function validProject(p) {
  return p && nonempty(p.id) && nonempty(p.title) && integer(p.goal, 1)
    && optional(p.wordMode, mode => mode === 'total')
    && optional(p.draftBy, validDay) && optional(p.nextStep, validStep)
    && optional(p.timer, t => t && TYPES.includes(t.type) && validDay(t.day)
      && optional(t.wordMode, mode => t.type === 'Writing' && ['added','total'].includes(mode))
      && string(t.note) && t.note.length <= 1000 && integer(t.elapsedMs)
      && (t.startedAt === null || integer(t.startedAt, 0, 8640000000000000)))
    && optional(p.timeGoals, goals => goals && typeof goals === 'object' && !Array.isArray(goals)
      && Object.entries(goals).every(([type, n]) => TIMED_TYPES.includes(type) && integer(n, 1)));
}

export function readJournal(raw) {
  const s = raw === null ? {title: 'Untitled story', goal: 80000, logs: []} : JSON.parse(raw);
  if (!s || !nonempty(s.title) || !integer(s.goal, 1)
    || !Array.isArray(s.logs) || !s.logs.every(validLog)
    || !optional(s.books, a => Array.isArray(a) && a.every(validBook))
    || !optional(s.weekly, n => integer(n, 0, 7))
    || !optional(s.weeklyPlans, validPlans)
    || !optional(s.gardenKit, kit => validKit(kit, s.logs.length))
    || !optional(s.savedWords, a => Array.isArray(a) && a.every(w => nonempty(w) && w.length <= 80))
    || ![s.owned, s.placed].every(a => optional(a, list => Array.isArray(list) && list.every(string)))) {
    throw Error('Invalid journal');
  }
  s.books ??= [];
  s.weekly ??= 3;
  s.owned ??= [];
  s.placed ??= [];
  if (s.version === undefined && s.projects === undefined) {
    s.version = 3;
    s.projects = [{id: 'original', title: s.title, goal: s.goal}];
    s.activeId = 'original';
    // Older books stored counts and archived their sessions in insertion order.
    const archived = s.logs.filter(l => l.archived);
    const canLink = s.books.reduce((n, book) => n + book.sessions, 0) === archived.length;
    let cursor = 0;
    s.books.forEach((book, i) => {
      book.projectId = 'book-' + i;
      if (canLink) {
        for (let j = 0; j < book.sessions; j++) archived[cursor++].projectId = book.projectId;
      }
    });
    for (const log of s.logs) {
      if (!log.archived) log.projectId = s.activeId;
      log.reward ??= rewardFor(log.type, log.n);
    }
  }
  if (s.version !== 3 || !Array.isArray(s.projects) || !s.projects.every(validProject)
    || !current(s) || current(s).goal !== s.goal || current(s).title !== s.title) throw Error('Invalid projects');
  const active = new Set(s.projects.map(p => p.id));
  const books = new Set(s.books.map(b => b.projectId));
  if (active.size !== s.projects.length || books.size !== s.books.length
    || s.books.some(b => !nonempty(b.projectId) || active.has(b.projectId))
    || s.logs.some(l => !integer(l.reward) || (l.archived
      ? l.projectId !== undefined && !books.has(l.projectId)
      : !active.has(l.projectId)))) throw Error('Invalid session links');
  if (s.goalFlowers === undefined) collectGoals(s);
  if (!validFlowers(s, active, books)) throw Error('Invalid goal flowers');
  return s;
}

// Never replace a save that changed while a dialog was open. Keep the old
// bytes for recovery, and only publish the new state after storage succeeds.
export function persist(storage, raw, next, restore = false) {
  if (storage.getItem(KEY) !== raw) throw Error('Your journal changed in another tab. Reload before saving.');
  const json = JSON.stringify(next);
  readJournal(json);
  if (raw !== null && restore) storage.setItem('lq2.before-restore', raw);
  if (raw !== null && !restore && storage.getItem(BACKUP) === null && JSON.parse(raw).version === undefined) {
    storage.setItem(BACKUP, raw);
  }
  storage.setItem(KEY, json);
  return json;
}
