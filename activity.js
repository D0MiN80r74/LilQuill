import {TYPES, RANKS, TIME_MILESTONES, dayKey, milestoneDates, monthCalendar, totals} from './model.js?v=17';
import {icon} from './icons.js?v=4';
import {escape, words, minutes, leaves} from './format.js?v=15';

export const flowers = {Writing:'Wild rose', Editing:'Cornflower', Planning:'Calendula', Research:'Violet'};
const measure = (type, n) => type === 'Writing' ? words(n) : minutes(n);
const sessions = n => `${n} ${n === 1 ? 'session' : 'sessions'}`;

export function stamp(type, named = false) {
  const name = flowers[type];
  const file = name === 'Wild rose' ? 'rose' : name.toLowerCase();
  return `<img class="stamp" src="./assets/${file}-stamp.svg" alt="${named ? name : ''}">`;
}

// Each session earns a flower. When space is tight, show every kind of
// activity first. Opening the day reveals the complete, uncapped collection.
export function dayButton(day, weekly = false) {
  const {key, date, entries} = day;
  const today = dayKey();
  const types = entries.map(l => l.type);
  const unique = [...new Set(types)];
  const display = [...unique];
  for (let i = 0; i < types.length && display.length < 4; i++) {
    if (types.indexOf(types[i]) !== i) display.push(types[i]);
  }
  const label = date.toLocaleDateString('en-GB', {weekday:weekly ? 'short' : 'long', day:'numeric', month:'long', year:'numeric'});
  const details = unique.map(type => type + ', ' + measure(type, day[type]));
  const summary = [label, sessions(entries.length), ...details].join(' · ');
  const number = weekly ? date.toLocaleDateString('en-GB', {weekday:'short'}) : date.getDate();
  return `<button type="button" data-action="day" data-day="${key}" title="${summary}"
    class="day ${entries.length ? 'worked' : ''} ${key === today ? 'today' : ''}"
    aria-label="${summary}" ${key === today ? 'aria-current="date"' : ''} ${key > today ? 'disabled' : ''}>
    ${number}<span class="bouquet size-${display.length}">${display.map(type => stamp(type)).join('')}</span>
  </button>`;
}

export function monthView(s, month, days = monthCalendar(s.logs, month)) {
  const entries = days.flatMap(day => day.entries);
  const data = totals(entries);
  const active = days.filter(day => day.sessions).length;
  const today = dayKey().slice(0, 7);
  const start = days[0].date;
  const title = start.toLocaleDateString('en-GB', {month:'long', year:'numeric'});
  const offset = (start.getDay() + 6) % 7;
  return `<div class="row">
    <h2 aria-live="polite">${title}</h2>
    <div class="month-controls">
      ${month !== today ? '<button class="link" data-action="month" data-index="0">Today</button>' : ''}
      <button class="icon" data-action="month" data-index="-1" aria-label="Previous month" ${month === '0001-01' ? 'disabled' : ''}>${icon('right',17)}</button>
      <button class="icon" data-action="month" data-index="1" aria-label="Next month" ${month >= today ? 'disabled' : ''}>${icon('right',17)}</button>
    </div></div>
    <p class="month-caption">${active ? `${active} active ${active === 1 ? 'day' : 'days'} · ${sessions(entries.length)}` : 'Each session adds a flower to your calendar.'}</p>
    <div class="month-grid">
      ${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => `<small>${d}</small>`).join('')}
      ${offset ? `<div style="grid-column:span ${offset}"></div>` : ''}
      ${days.map(day => dayButton(day)).join('')}
    </div>
    <dl class="flower-key">${TYPES.map(type =>
      `<div><dt>${stamp(type)}${type}</dt><dd>${measure(type, data[type])}</dd></div>`).join('')}
    </dl>`;
}

export function dailyRecord(s, day) {
  const projects = new Map([...s.projects.map(p => [p.id, p.title]), ...s.books.map(b => [b.projectId, b.title])]);
  const totalsLine = TYPES.filter(type => day[type])
    .map(type => type === 'Writing' ? words(day[type]) : minutes(day[type]) + ' ' + type.toLowerCase());
  return `<p class="day-summary">${totalsLine.join(' · ') || 'No sessions recorded for this day.'}</p>
    <ul class="day-entries">${day.entries.slice().reverse().map(l => `<li>
      ${stamp(l.type, true)}
      <div><strong>${l.type} · ${measure(l.type, l.n)}</strong>
        <small>${escape(projects.get(l.projectId) || 'Archived project')} · +${leaves(l.reward)}</small>
        ${l.writingMinutes ? `<small>Writing time · ${minutes(l.writingMinutes)}</small>` : ''}
        ${l.completedStep ? `<p class="finished-preview">${icon('check',15)}${escape(l.completedStep.text)}</p>` : ''}
        ${l.note ? `<p class="note">${escape(l.note)}</p>` : ''}
      </div>
    </li>`).join('')}</ul>
    <button type="button" class="link" data-action="log" data-day="${day.key}">${icon('plus', 17)}Log a session for this day</button>`;
}

function marks(type) {
  return type === 'Writing' ? RANKS : TIME_MILESTONES.map(n => [n, minutes(n)]);
}

function milestoneHint(type, amount, next, visitors) {
  if (!next) return 'All milestones reached';
  const [target, name] = next;
  const remaining = measure(type, target - amount);
  if (type === 'Writing') return remaining + ' to ' + name;
  if (!amount) return 'First milestone at ' + name;
  const visitor = visitors.find(v => v.metric === type && v.at === target && v.kind !== 'secret');
  return visitor ? remaining + ' until ' + visitor.name + ' arrives' : 'Next milestone at ' + name;
}

export function activityCollection(all, visitors) {
  return `<section class="activity-collection"><h2>Activity milestones</h2>
    <p>Every session leaves a flower in your <a href="#journal">journal</a>. These totals span all manuscripts.</p>
    ${TYPES.map((type, index) => {
      const n = all[type];
      const next = marks(type).find(([mark]) => mark > n);
      return `<button data-action="milestones" data-index="${index}">
        ${stamp(type)}
        <span class="track">
          <span class="row"><strong>${type}</strong>${measure(type, n)}</span>
          <span class="rail" aria-hidden="true"><span style="width:${next ? n*100/next[0] : 100}%"></span></span>
          <small>${flowers[type]} · ${milestoneHint(type, n, next, visitors)}</small>
        </span>
        ${icon('right', 16)}
      </button>`;
    }).join('')}
  </section>`;
}

export function milestoneRecord(s, type) {
  const entries = s.logs.filter(l => l.type === type);
  const amount = totals(entries)[type];
  const milestones = marks(type);
  const earned = milestones.filter(([n]) => n <= amount);
  const dates = milestoneDates(entries, earned.map(([n]) => n));
  const upcoming = milestones[earned.length];
  const next = upcoming && measure(type, upcoming[0]);
  return `<div class="flower-heading">${stamp(type)}
    <div><h3>${flowers[type]}</h3>
      <p>${measure(type, amount)} · ${sessions(entries.length)}</p>
    </div>
    </div>
    ${upcoming ? `<div class="next-mark"><p>Next milestone · ${type === 'Writing' ? upcoming[1] + ' · ' : ''}${next}</p>
      <progress value="${amount}" max="${upcoming[0]}" aria-label="Next ${type.toLowerCase()} milestone"
        aria-valuetext="${measure(type, amount)} of ${next}"></progress></div>` : '<p>All milestones reached.</p>'}
    <ul class="ranks">${earned.reverse().map(([n, name]) => {
      const day = dates.get(n);
      const label = type === 'Writing' ? name + ' · ' + words(n) : name;
      const date = day && new Date(day + 'T12:00:00').toLocaleDateString('en-GB', {dateStyle:'medium'});
      return `<li class="earned">${icon('check', 17)} ${label}
        <span>${date ? `<button class="link" data-action="day" data-day="${day}">${date} ${icon('right',14)}</button>` : 'Reached'}</span>
      </li>`;
    }).join('')}</ul>
    ${!earned.length && entries.length ? '<p>Your first flower is in the journal.</p>' : ''}
    ${type === 'Writing' && upcoming ? `<details class="future-ranks"><summary>Word milestones</summary>
      <ul class="ranks">${milestones.slice(earned.length).map(([n, name]) =>
        `<li>${icon('leaf', 17)} ${name}<span>${words(n)}</span></li>`).join('')}</ul></details>` : ''}`;
}
