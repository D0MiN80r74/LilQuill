import {gardenPage, journalCover} from './garden.js?v=20';
import {art, landscape} from './landscape.js?v=20';
import {thisWeek, nextStepButton, writingStats, paceNote} from './planning.js?v=20';
import {monthView} from './activity.js?v=20';
import {STAGES, TIMED_TYPES, TYPES, activeLogs, weekReport, current, dayKey, monthCalendar, progress, sessionDay, totals} from './model.js?v=20';
import {icon, divider} from './icons.js?v=18';
import {escape, num, words, minutes, percent} from './format.js?v=15';

export const action = (key, label, symbol, size = 18) =>
  `<button class="icon" type="button" data-action="${key}" title="${label}" aria-label="${label}">${icon(symbol, size)}</button>`;
const logButton = `<button class="primary" data-action="log">${icon('plus')}Log session</button>`;
const dateLabel = day => new Date(day + 'T12:00:00').toLocaleDateString('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric'
});

const historyPage = 20;
const emptyJournal = `<div class="empty">
  <img src="./assets/notebook.webp" alt="">
  <div><h3>A fresh page awaits.</h3><p>Your sessions will appear here as you log them.</p></div>
</div>`;

function sessionHistory(s) {
  const options = [...s.projects.map(p => [p.id,p.title]), ...s.books.map(b => [b.projectId,b.title+' · Finished'])];
  return `<div class="row"><h2>Session history</h2>
    <button class="plain" id="find" aria-expanded="false" aria-controls="filters">${icon('research',17)}Find sessions</button>
    </div>
    <form id="filters" role="search" aria-label="Session history" hidden>
      <div>
        <input type="search" name="query" aria-label="Search notes, steps and titles" placeholder="Search notes, steps and titles" autocomplete="off">
        ${options.length > 1 ? `<select name="manuscript" aria-label="Filter by manuscript"><option value="">All manuscripts</option>
          ${options.map(([id,title]) => `<option value="${escape(id)}">${escape(title)}</option>`).join('')}</select>` : ''}
        <select name="activity" aria-label="Filter by activity"><option value="">All activities</option>
          ${TYPES.map(type=>`<option>${type}</option>`).join('')}</select>
        <button class="plain" type="button">Clear filters</button>
      </div>
      <p role="status"></p>
    </form>
    <ul class="sessions"></ul>
    <button class="link" id="more-sessions" hidden>Show more sessions ${icon('down',16)}</button>`;
}

// Keep the original log index for opening entries, including backdated
// sessions. Within a day the last session entered comes first.
function sessionOrder(logs) {
  return logs.map((log,index) => ({log, index, key:sessionDay(log) ?? ''}))
    .sort((a,b) => b.key.localeCompare(a.key) || b.index - a.index);
}

function projectTitles(s) {
  return new Map([...s.projects.map(p => [p.id,p.title]), ...s.books.map(b => [b.projectId,b.title])]);
}

function sessionRows(s, entries, titles, recent = false) {
  const today = dayKey();
  return entries.map(({log, index, key}) => {
    const date = key === today ? 'Today' : key ? dateLabel(key) : log.date;
    const amount = log.type === 'Writing' ? words(log.n) : minutes(log.n);
    const same = log.projectId === s.activeId && (recent || titles.size === 1);
    return `<li><button data-action="session" data-index="${index}">
      <span class="symbol ${log.type.toLowerCase()}">${icon(log.type.toLowerCase())}</span>
      <span class="session-name">${log.type}<small>${escape(date)}${same ? '' : ' · ' + escape(titles.get(log.projectId) || 'Archived project')}</small>
        ${log.completedStep ? `<span class="finished-preview">${icon('check',14)}${escape(log.completedStep.text)}</span>` : ''}
        ${log.note ? `<span class="note-preview">${escape(log.note)}</span>` : ''}
      </span>
      <span class="amount">${amount}</span>${icon('right', 15)}
    </button></li>`;
  }).join('');
}

function recordStats(data) {
  return stats([
    ['Words', num(data.Writing)], ['Sessions', num(data.sessions)], ['Editing', minutes(data.Editing)],
    ['Planning', minutes(data.Planning)], ['Research', minutes(data.Research)], ['Best word count', num(data.best)]
  ]) + writingStats(data);
}

export function bindJournal(main, s, all) {
  const form = main.querySelector('#filters');
  const period = main.querySelector('#period');
  period.onchange = () => {
    const panel = main.querySelector('[data-period]');
    const data = {
      all: () => all,
      week: () => weekReport(s).data,
      project: () => totals(activeLogs(s)),
      today: () => weekReport(s).days.find(day => day.key === dayKey()),
      month: () => totals(monthCalendar(s.logs, dayKey().slice(0,7)).flatMap(day => day.entries))
    };
    panel.dataset.period = period.value;
    panel.innerHTML = recordStats(data[period.value]());
  };

  const toggle = main.querySelector('#find');
  const list = main.querySelector('.history .sessions');
  const more = main.querySelector('#more-sessions');
  const entries = sessionOrder(s.logs);
  const titles = projectTitles(s);
  let matches = entries;
  function showBatch(advance) {
    const start = list.childElementCount;
    list.insertAdjacentHTML('beforeend', sessionRows(s, matches.slice(start, start + historyPage), titles));
    more.hidden = list.childElementCount >= matches.length;
    if (advance) list.children[start].querySelector('button').focus();
  }
  showBatch(false);
  more.onclick = () => showBatch(true);

  const fold = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
  const filter = () => {
    const {query, manuscript, activity} = form.elements;
    const terms = fold(query.value).trim().split(/\s+/).filter(Boolean);
    matches = entries.filter(entry => {
      const {log} = entry;
      if (manuscript?.value && log.projectId !== manuscript.value) return false;
      if (activity.value && log.type !== activity.value) return false;
      if (!terms.length) return true;
      entry.text ??= fold([log.note, log.completedStep?.text, titles.get(log.projectId)].join(' '));
      return terms.every(term => entry.text.includes(term));
    });
    list.replaceChildren();
    showBatch(false);
    const data = totals(matches.map(entry => entry.log));
    const amounts = TYPES.filter(type => data[type]).map(type =>
      type === 'Writing' ? words(data[type]) : minutes(data[type])+' '+type.toLowerCase());
    form.querySelector('[role=status]').textContent = data.sessions
      ? [data.sessions+(data.sessions === 1 ? ' session' : ' sessions'), ...amounts].join(' · ')
      : 'No sessions found. Try a different word or clear the filters.';
  };
  form.oninput = filter;
  form.onsubmit = event => event.preventDefault();
  form.querySelector('button').onclick = () => { form.reset(); filter(); };
  toggle.onclick = () => {
    form.hidden = !form.hidden;
    toggle.setAttribute('aria-expanded',String(!form.hidden));
    if (form.hidden) form.reset();
    filter();
    if (!form.hidden) form.elements.query.focus();
  };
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
      `<span><span>${icon(type.toLowerCase(), 15)}${type}</span>
        <strong>${minutes(logged)}${target ? ` <span class="time-target">of ${minutes(target)}</span>` : ''}
        ${target && logged >= target ? icon('check', 15) + '<span class="sr">Goal met</span>' : ''}</strong>
        ${target ? `<span class="time-line" aria-hidden="true"><i style="width:${Math.min(100,100*logged/target)}%"></i></span>` : ''}
      </span>`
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
    ${paceNote(current(s),data.Writing)}
    <div class="row goal-section"><h3>Time logged</h3><strong>${minutes(data.minutes + data.writingMinutes)}</strong></div>
    ${writingStats(data)}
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
    <p>Leave an activity blank to track time without a target.</p>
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

function home(s, {stage, print}) {
  const data = totals(activeLogs(s));
  const {wordPercent, time} = progress(current(s), data);
  const plant = STAGES[stage];
  return `<section class="hero">
    <div class="manuscript">
      <button class="eyebrow" data-action="projects">${icon('book', 17)}Current manuscript ${icon('down', 14)}</button>
      <div class="title"><h1>${escape(s.title)}</h1>${action('edit', 'Edit manuscript', 'edit', 19)}</div>
      <button class="row count" data-action="goal" title="View manuscript progress">
        <span><strong>${num(data.Writing)}</strong> of ${words(s.goal)}</span>
        <span class="goal-label"><span class="percent">${escape(percent(wordPercent))}</span>Word goal ${icon('info', 15)}</span>
        <span class="sr">View manuscript progress</span>
      </button>
      <div class="meter">${wordBar(data.Writing, s.goal)}</div>
      ${timeSummary(time)}
      ${paceNote(current(s),data.Writing)}
      <div class="session-actions">${logButton}${nextStepButton(s)}</div>
    </div>
    <a class="plate ${plant.image}" href="#garden">
      ${print.sessions || s.gardenKit ? landscape(print) : `<img src="./assets/${plant.image}.webp" alt="">
      <span class="figure">Fig. ${stage + 1} <span>—</span> Wild rose</span>`}
      <span class="sr"> · ${plant.name}. View garden</span>
    </a>
  </section>
  ${divider}
  <div class="spread">
    ${thisWeek(s)}
    ${s.logs.length ? `<section>
      <div class="row"><h2>Recent sessions</h2>${s.logs.length > 3 ? `<a class="link" href="#journal">View all ${icon('arrow', 17)}</a>` : ''}</div>
      <ul class="sessions">${sessionRows(s, sessionOrder(s.logs).slice(0,3), projectTitles(s), true)}</ul>
    </section>` : ''}
  </div>`;
}

function stats(data) {
  return `<dl class="stats">${data.map(([label, value]) =>
    `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}

function journal(s, {all}, monthKey = dayKey().slice(0,7)) {
  const logs = activeLogs(s);
  const project = totals(logs);
  const goal = progress(current(s), project);
  const writingDays = new Set(logs.filter(l => l.type === 'Writing').map(l => sessionDay(l) ?? l.date));
  const pace = writingDays.size ? Math.round(project.Writing / writingDays.size) : 0;
  return `<div class="page-title"><div class="journal-title">
    ${s.gardenKit?.choices.cover ? `<button data-action="cover" aria-label="View journal cover">${journalCover(s.gardenKit.choices.cover)}</button>` : ''}
    <h1>Journal</h1></div>${logButton}</div>
    <div class="timeline">
      <section class="month" aria-label="Activity calendar">
        ${monthView(s, monthKey)}
      </section>
      <div class="journal-aside">
        <section class="current">
          <div><button class="eyebrow" data-action="projects">Current manuscript ${icon('down', 14)}</button>
            <h2>${escape(s.title)}</h2>
            <button class="link journal-progress" data-action="goal"><span>${num(project.Writing)} / ${words(s.goal)}</span>
              <span>${escape(percent(goal.wordPercent))} of word goal ${icon('info', 16)}</span></button>
            ${pace ? `<p>${words(pace)} per writing day</p>` : ''}</div>
          <div class="actions"><button class="plain" data-action="edit">Edit manuscript</button>
            ${logs.length || current(s).timer ? '<button class="secondary" data-action="finish">Finish manuscript</button>' : ''}</div>
        </section>
        ${all.sessions ? `<section class="record">
          <div class="row"><h2>Writing record</h2><select id="period" aria-label="Statistics period">
            <option value="all">All time</option><option value="month">This month</option><option value="week">This week</option><option value="today">Today</option><option value="project">This project</option></select></div>
          <div data-period="all">${recordStats(all)}</div>
          <button class="link review-record" data-action="reviewWeek">Weekly review ${icon('arrow',16)}</button>
        </section>` : emptyJournal}
      </div>
    </div>
    ${all.sessions ? `<section class="history">${sessionHistory(s)}</section>` : ''}`;
}

export const covers = {'#394e40': 'Forest', '#874a3d': 'Russet', '#3e5069': 'Indigo', '#704454': 'Plum', '#816330': 'Ochre'};
export function cover(book) {
  const color = /^#[a-f0-9]{6}$/i.test(book.color) ? book.color : '#394e40';
  return `<span class="book" style="--cloth:${color}">
    <span class="foil"><span class="book-title">${escape(book.title)}</span>
    <img src="${art(({indigo:'cornflower', claret:'cherry'})[book.endpaper?.choices.cover] || 'poppy')}" alt=""><span class="author">${escape(book.author)}</span></span>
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

export const views = {home, journal, garden: gardenPage, library,
  thesaurus: () => '<div><h1>Thesaurus</h1><p role="status">Loading…</p></div>'};
export {stats, dateLabel};
