import {RANKS, STAGES, TIMED_TYPES, TYPES, activeLogs, calendar, current, dayKey, progress, sessionDay, totals} from './model.js?v=5';
import {icon, divider} from './icons.js?v=4';
import {thesaurus} from './thesaurus.js';
import {escape, num, words, minutes, percent} from './format.js';

export const action = (key, label, symbol, size = 18) =>
  `<button class="icon" type="button" data-action="${key}" title="${label}" aria-label="${label}">${icon(symbol, size)}</button>`;
const logButton = `<button class="primary" data-action="log">${icon('plus')}Log session</button>`;
const dateLabel = day => new Date(day + 'T12:00:00').toLocaleDateString('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric'
});

function sessionList(s, limit) {
  const projects = new Map(s.projects.map(p => [p.id, p.title]));
  for (const b of s.books) projects.set(b.projectId, b.title);
  const logs = s.logs.map((l, i) => ({...l, index: i})).reverse()
    .sort((a, b) => (sessionDay(b) ?? '').localeCompare(sessionDay(a) ?? ''));
  if (!logs.length) return `<div class="empty">
    <img src="./assets/notebook.webp" alt="">
    <div><h3>A fresh page awaits.</h3><p>Your sessions will appear here as you log them.</p></div>
  </div>`;
  return `<ul class="sessions">${logs.slice(0, limit).map(log => {
    const key = sessionDay(log);
    const date = key === dayKey() ? 'Today' : key ? dateLabel(key) : log.date;
    const amount = log.type === 'Writing' ? words(log.n) : minutes(log.n);
    return `<li><button data-action="session" data-index="${log.index}">
      <span class="symbol ${log.type.toLowerCase()}">${icon(log.type.toLowerCase())}</span>
      <span class="session-name">${log.type}<small>${escape(date)}${limit && log.projectId === s.activeId ? '' : ' · ' + escape(projects.get(log.projectId) || 'Archived project')}</small></span>
      <span class="amount">${amount}</span>${icon('right', 15)}
    </button></li>`;
  }).join('')}</ul>`;
}

function thisWeek(s) {
  const days = calendar(s.logs);
  const done = days.filter(d => d.sessions).length;
  const sum = key => days.reduce((t, d) => t + d[key], 0);
  const summary = TYPES.filter(type => sum(type)).map(type =>
    type === 'Writing' ? words(sum(type)) : minutes(sum(type)) + ' ' + type.toLowerCase());
  return `<section class="week">
    <div class="row"><h2>This week</h2>
      <button class="link" data-action="weekly" aria-label="Weekly goal, ${done} of ${s.weekly} days">
        ${done} of ${s.weekly} days ${icon('edit', 15)}</button>
    </div>
    <ol class="days">${days.map(({date, key, sessions}) => {
      const today = key === dayKey();
      const label = date.toLocaleDateString('en-GB', {weekday: 'long', month: 'long', day: 'numeric'});
      return `<li class="${today ? 'today' : ''} ${sessions ? 'worked' : ''}" aria-label="${label}, ${sessions} sessions" title="${label} · ${sessions} sessions">
        ${date.toLocaleDateString('en-GB', {weekday: 'short'})}
        <span>${sessions ? icon('leaf', 20) : ''}</span>
      </li>`;
    }).join('')}</ol>
    <p class="week-note">${done ? summary.join(' · ') : 'Writing, editing, planning and research all count.'}</p>
  </section>`;
}

function wordBar(count, goal) {
  return `<progress aria-label="Word goal" aria-valuetext="${num(count)} of ${words(goal)}"
    value="${Math.min(count, goal)}" max="${goal}"></progress>`;
}

function timeSummary(time) {
  const tracked = time.filter(({logged, target}) => logged || target);
  if (!tracked.length) return '';
  return `<button class="time-summary" data-action="goal" title="View time logged">
    ${tracked.map(({type, logged, target}) =>
      `<span>${icon(type.toLowerCase(), 15)}${type} <strong>${minutes(logged)}${target ? ' / ' + minutes(target) : ''}</strong>
        ${target && logged >= target ? icon('check', 15) + '<span class="sr">Goal met</span>' : ''}</span>`
    ).join('')}
  </button>`;
}

export function projectProgress(s) {
  const logs = activeLogs(s);
  const data = totals(logs);
  const {wordPercent, time} = progress(current(s), data);
  const remaining = s.goal - data.Writing;
  return `<p class="subtitle">${escape(s.title)}</p>
    <div class="row goal-section"><h3>Word goal</h3><strong>${escape(percent(wordPercent))}</strong></div>
    ${wordBar(data.Writing, s.goal)}
    <p class="word-caption">${num(data.Writing)} of ${words(s.goal)} · ${remaining > 0 ? num(remaining) + ' to go' : 'Goal met'}</p>
    <div class="row goal-section"><h3>Time logged</h3><strong>${minutes(data.minutes)}</strong></div>
    <dl class="breakdown">${time.map(({type, logged, target}) => {
      const sessions = logs.filter(l => l.type === type).length;
      const duration = minutes(logged) + (target ? ' of ' + minutes(target) : '');
      const met = target && logged >= target;
      return `<div>
        <dt>${icon(type.toLowerCase(), 17)}${type}</dt>
        <dd>${duration}</dd>
        <dd class="session-total">${sessions} ${sessions === 1 ? 'session' : 'sessions'}${met ? ' · Goal met' : ''}</dd>
        ${target ? `<dd class="time-meter"><progress aria-label="${type} time goal" aria-valuetext="${duration}"
          value="${Math.min(logged, target)}" max="${target}"></progress></dd>` : ''}
      </div>`;
    }).join('')}</dl>
    <button class="link" type="button" data-action="goals">${icon('edit', 16)} Edit goals</button>`;
}

export function timeGoalFields(goals = {}, expanded = false) {
  return `<details class="time-settings" ${expanded ? 'open' : ''}>
    <summary>Time goals <small>(optional)</small></summary>
    <p>Set a target for each activity on this manuscript. Leave both boxes blank to track time without a target.</p>
    <div class="time-inputs">
      <span></span><small>Hours</small><small>Minutes</small>
      ${TIMED_TYPES.map(type => {
        const value = goals[type] ?? 0;
        return `<span>${type}</span>
          <input type="number" inputmode="numeric" min="0" step="1" aria-label="${type} hours" name="${type}Hours" placeholder="0" value="${Math.floor(value / 60) || ''}">
          <input type="number" inputmode="numeric" min="0" max="59" step="1" aria-label="${type} minutes" name="${type}Minutes" placeholder="0" value="${value % 60 || ''}">`;
      }).join('')}
    </div>
  </details>`;
}

function home(s, {stage}) {
  const data = totals(activeLogs(s));
  const {wordPercent, time} = progress(current(s), data);
  const plant = STAGES[stage];
  return `<section class="hero">
    <div class="manuscript">
      <button class="eyebrow" data-action="projects">${icon('book', 17)}Current manuscript ${icon('down', 14)}</button>
      <div class="title"><h1>${escape(s.title)}</h1>${action('edit', 'Edit manuscript', 'edit', 19)}</div>
      <div class="row count"><span><strong>${num(data.Writing)}</strong> <span class="slash">/</span> ${words(s.goal)}</span>
        <button class="percent" data-action="goal" aria-label="${escape(percent(wordPercent))} of word goal. View progress" title="View manuscript progress">${escape(percent(wordPercent))} ${icon('info', 16)}</button></div>
      <div class="meter">${wordBar(data.Writing, s.goal)}</div>
      ${timeSummary(time)}
      ${logButton}
    </div>
    <a class="plate ${plant.image}" href="#garden">
      <img src="./assets/${plant.image}.webp" alt="">
      <span class="figure">Fig. ${stage + 1} <span>—</span> Wild rose</span>
      <span class="sr"> · ${plant.name}. View garden</span>
    </a>
  </section>
  ${divider}
  <div class="spread">
    ${thisWeek(s)}
    <section>
      <div class="row"><h2>Recent sessions</h2><a class="link" href="#journal">View all ${icon('arrow', 17)}</a></div>
      ${sessionList(s, 3)}
    </section>
  </div>`;
}

function stats(data) {
  return `<dl class="stats">${data.map(([label, value]) =>
    `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}

function journal(s, {all}) {
  const logs = activeLogs(s);
  const project = totals(logs);
  const goal = progress(current(s), project);
  const writingDays = new Set(logs.filter(l => l.type === 'Writing').map(l => sessionDay(l) ?? l.date));
  const pace = writingDays.size ? Math.round(project.Writing / writingDays.size) : 0;
  const today = dayKey();
  const month = totals(s.logs.filter(l => sessionDay(l)?.slice(0, 7) === today.slice(0, 7)));
  const daily = totals(s.logs.filter(l => sessionDay(l) === today || (!sessionDay(l) && l.date === new Date().toLocaleDateString())));
  return `<div class="page-title"><h1>Journal</h1>${logButton}</div>
    <section class="current">
      <div><button class="eyebrow" data-action="projects">Current manuscript ${icon('down', 14)}</button>
        <h2>${escape(s.title)}</h2>
        <button class="link" data-action="goal">${escape(percent(goal.wordPercent))} of word goal ${icon('info', 16)}</button>
        <p>${num(project.Writing)} / ${words(s.goal)}${pace ? ' <span>' + words(pace) + ' per writing day</span>' : ''}</p></div>
      <div class="actions"><button class="plain" data-action="edit">Edit manuscript</button>
        <button class="secondary" data-action="finish">Finish manuscript</button></div>
    </section>
    <section class="record">
      <div class="row"><h2>Writing record</h2><select id="period" aria-label="Statistics period">
        <option value="all">All time</option><option value="month">This month</option><option value="today">Today</option><option value="project">This project</option></select></div>
      ${Object.entries({all, month, today: daily, project}).map(([period, data]) => `<div data-period="${period}" ${period === 'all' ? '' : 'hidden'}>${stats([
        ['Words', num(data.Writing)], ['Sessions', num(data.sessions)], ['Editing', minutes(data.Editing)],
        ['Planning', minutes(data.Planning)], ['Research', minutes(data.Research)], ['Best session', words(data.best)]
      ])}</div>`).join('')}
    </section>
    <section class="history"><h2>Session history</h2>${sessionList(s)}</section>`;
}

function gardenView(s, {all, stage, growth, rank, specimens}) {
  const next = STAGES[stage + 1];
  return `<div class="page-title"><h1>Garden</h1></div>
    <section class="growth">
      <h2>Wild rose</h2>
      <p>${next ? `${num(next.at - growth)} more growth points to ${next.name}. Your rose earns one point per word and ten per minute of editing, planning or research.` : 'Your rose has reached maturity. Revisit any stage below.'}</p>
      <div class="plates">${STAGES.map((p, i) =>
        `<button data-action="stage" data-index="${i}" ${i > stage ? 'disabled' : ''}>
          <img alt="" src="./assets/${p.image}.webp">
          <span>${p.name}</span><small>${i > stage ? icon('lock', 14) + ' ' + num(p.at) + ' growth points' : (i === stage ? 'Current stage' : 'Collected')}</small>
        </button>`).join('')}</div>
    </section>
    ${divider}
    <div class="spread garden">
      <section><h2>Pressed flowers</h2>${specimens.map((p, i) =>
        `<button class="specimen" data-action="specimen" data-index="${i}" ${p.earned ? '' : 'disabled'}>
          <img src="./assets/${p.image}.webp" alt="">
          <span>${p.name}<small>${p.need}</small></span>${icon(p.earned ? 'check' : 'lock', 16)}
        </button>`).join('')}</section>
      <section><h2>Word milestones</h2><p>${rank} · ${words(all.Writing)}</p>
        <ul class="ranks">${RANKS.map(([n, name]) => `<li class="${n <= all.Writing ? 'earned' : ''}">
          ${icon(n <= all.Writing ? 'check' : 'leaf', 17)} ${name}<span>${num(n)}</span></li>`).join('')}</ul>
      </section>
    </div>
    <p class="footnote">You earn leaves with every session and 100 for each finished book. Your garden keeps growing across all manuscripts.</p>`;
}

export const covers = {'#394e40': 'Forest', '#874a3d': 'Russet', '#3e5069': 'Indigo', '#704454': 'Plum', '#816330': 'Ochre'};
export function cover(book) {
  const color = /^#[a-f0-9]{6}$/i.test(book.color) ? book.color : '#394e40';
  return `<span class="book" style="--cloth:${color}">
    <span class="foil"><span class="book-title">${escape(book.title)}</span>
    <img src="./assets/poppy.webp" alt=""><span class="author">${escape(book.author)}</span></span>
  </span>`;
}

function library(s) {
  return `<div class="page-title"><h1>Library</h1><button class="secondary" data-action="finish">Finish manuscript</button></div>
    ${s.books.length ? `<div class="books">${s.books.map((b, i) => `<button data-action="book" data-index="${i}">${cover(b)}
      <strong>${escape(b.title)}</strong><small>${words(b.words)} · ${b.day ? dateLabel(b.day) : escape(b.date)}</small></button>`).reverse().join('')}</div>`
      : `<div class="shelf-empty"><img src="./assets/poppy.webp" alt="">
        <h2>Your first book belongs here.</h2><p>Finish a manuscript to bind it in a cover of your choice<br> and press a California poppy in your garden.</p>
        <button class="link" data-action="projects">My manuscripts ${icon('arrow', 17)}</button></div>`}`;
}

export const views = {home, journal, garden: gardenView, library, thesaurus};
export {stats, dateLabel};
