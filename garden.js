import {STAGES, discoverySource, endpaper} from './model.js?v=15';
import {CATALOG, SPECIES, VISITORS, itemFor, goalFlower} from './cultivation.js?v=15';
import {art, landscape} from './landscape.js?v=15';
import {activityCollection} from './activity.js?v=15';
import {icon, divider} from './icons.js?v=4';
import {escape, leaves, minutes, num, words} from './format.js?v=15';

const gardenLink = '<a href="#garden" class="link"><span class="back">' + icon('arrow',17) + '</span> Garden</a>';
const plateNo = i => ['I','II','III','IV','V','VI','VII','VIII','IX'][i];
const specimenImage = (key, alt = '') => `<img class="botanical ${key}" src="${art(key)}" alt="${alt}">`;
const visitorsLink = (v, caption) => `<button class="next-visitor" data-action="visitor" data-index="${VISITORS.findIndex(item => item.image === v.image)}">
  <span class="next-text"><small class="kicker">${caption}</small><strong>${v.name}</strong>
    <span>${v.earned ? 'View discovery' : toGo(v)}</span>
    ${v.earned ? '' : `<span class="rail"><span style="width:${100*v.value/v.at}%"></span></span>`}
  </span>
  ${specimenImage(v.image)}${icon('right',16)}
</button>`;

function toGo(v) {
  if (v.metric === 'books') return v.at === 1 ? 'Finish a manuscript' : v.value + ' of ' + v.at + ' books';
  if (v.metric === 'sessions') return v.at === 1 ? 'Log your first session' : v.value + ' of ' + v.at + ' sessions';
  if (v.metric === 'Writing') return num(v.value) + ' of ' + words(v.at);
  return minutes(v.value) + ' of ' + minutes(v.at) + ' ' + v.metric.toLowerCase();
}

function historyLink(s, item) {
  const source = discoverySource(s, item);
  if (!source) return '';
  const when = source.day ? new Date(source.day + 'T12:00:00').toLocaleDateString('en-GB', {dateStyle:'long'}) : source.date;
  const book = source.bookIndex !== undefined;
  return `<p class="source-line">${escape(source.title)} · ${escape(when)}</p>
    <button type="button" class="link" data-action="${book ? 'book' : 'session'}" data-index="${book ? source.bookIndex : source.logIndex}">
      View ${book ? 'book' : 'journal entry'} ${icon('arrow', 16)}</button>`;
}

export function gardenPage(s, data) {
  const {print, visitors, next} = data;
  const collected = visitors.filter(v => v.earned);
  const feature = next ?? collected.find(v => print.visiting.includes(v.image));
  return `<div class="page-title garden-heading"><h1>Garden</h1>
    <a class="link" href="#garden/herbarium">Herbarium ${icon('arrow',19)}</a></div>
    <div class="garden-layout">
      <div class="living-garden">${landscape(print)}</div>
      <div class="garden-actions">
        ${visitorsLink(feature, next ? 'Next visitor' : 'Visiting now')}
        <a class="garden-row" href="#garden/visitors">Visitors <small>${collected.length} of ${visitors.length}</small>${icon('right',17)}</a>
        <button class="garden-row" data-action="flowers" data-index="0">Goal flowers
          <small>${print.goals ? num(print.goals) + ' earned' : 'How to grow'}</small>${icon('right',17)}</button>
        <details class="garden-row"><summary>Activity milestones ${icon('right',17)}</summary>
          ${activityCollection(data.all, visitors)}
        </details>
        <a class="garden-row shop-link" href="#garden/cabinet">Seed cabinet ${icon('right',17)}</a>
      </div>
    </div>`;
}

export function flowerRecord(s, offset) {
  const count = s.goalFlowers.length;
  const end = count - offset;
  const start = Math.max(0, end - 6);
  const next = goalFlower(s.goalFlowers);
  function achievement({type, target, week, projectId}, i) {
    const plant = goalFlower(s.goalFlowers, start + i);
    const label = type === 'Writing' ? words(target) : type === 'Days' ?
      target + (target === 1 ? ' active day' : ' active days') : minutes(target) + ' ' + type.toLowerCase();
    const source = week ? 'Week of ' + new Date(week + 'T12:00:00').toLocaleDateString('en-GB', {dateStyle:'medium'})
      : (s.projects.find(p => p.id === projectId) ?? s.books.find(b => b.projectId === projectId)).title;
    return `<li>${specimenImage(plant.image)}
      <div><strong>${plant.name}</strong><span>${label} · ${escape(source)}</span></div></li>`;
  }
  const turn = (label, index) => `<button type="button" class="link" data-action="flowers" data-index="${index}">${label}</button>`;
  return `<p>Each weekly or manuscript goal brings a bloom. Twenty species take turns in the garden.</p>
    <ul class="flower-record">
      ${!offset ? `<li class="upcoming">${specimenImage(next.image)}<div><span class="kicker">Next flower</span><strong>${next.name}</strong></div></li>` : ''}
      ${s.goalFlowers.slice(start,end).map(achievement).reverse().join('')}
    </ul>
    ${count > 6 ? `<div class="row">
      ${start ? turn('Earlier', offset+6) : '<span></span>'}
      <small>${start+1}–${end} of ${num(count)}</small>
      ${offset ? turn('Newer',offset-6) : '<span></span>'}
    </div>` : ''}`;
}

export function visitorsPage(s, {visitors, print}) {
  const now = v => print.visiting.includes(v.image);
  const undiscovered = visitors.filter(v => !v.earned && v.kind !== 'secret')
    .sort((a,b) => b.value / b.at - a.value / a.at);
  const hidden = visitors.filter(v => !v.earned && v.kind === 'secret').length;
  function group(title, items) {
    if (!items.length) return '';
    return `<section class="visitor-group"><h2>${title}</h2>
      <div class="visitor-grid">${items.map(v =>
        `<button data-action="visitor" data-index="${visitors.indexOf(v)}" class="${v.earned ? 'found' : 'sketch'}" aria-haspopup="dialog">
          ${specimenImage(v.image)}${v.name}
        </button>`).join('')}</div></section>`;
  }
  return `<div class="page-title garden-heading"><h1>Visitors</h1>${gardenLink}</div>
    <p>Visitors take turns after each session. Every discovery stays here.</p>
    ${group('In your garden', visitors.filter(now))}
    ${group('Past visitors', visitors.filter(v => v.earned && !now(v)))}
    ${group('Still to meet', undiscovered)}
    ${hidden ? `<p class="surprises">${hidden === 1 ? 'One surprise visitor remains' : 'Two surprise visitors remain'} hidden.</p>` : ''}`;
}

export function visitorRecord(s, v) {
  return `<div class="visitor-record ${v.earned ? '' : 'sketch'}">${specimenImage(v.image)}
    <h3>${v.earned ? 'Discovered' : 'How to invite this visitor'}</h3>
    <p>${v.earned ? v.need : toGo(v)}</p>
    ${v.kind === 'evening' ? '<p>Look for this visitor in the evening theme.</p>' : ''}
    ${v.earned ? historyLink(s,v) : ''}
    </div>`;
}

function roseStudies({stage, growth}) {
  const upcoming = STAGES[stage+1];
  return `<details class="garden-row"><summary>Wild rose studies ${icon('right',17)}</summary>
          <p>${upcoming ? num(upcoming.at - growth) + ' growth points to ' + upcoming.name + '. Each word earns one point and each minute of editing, planning or research earns ten.' : 'Your wild rose has reached maturity.'}</p>
          <div class="plates">${STAGES.map((p,i) => `<button data-action="stage" data-index="${i}" ${i > stage ? 'disabled' : ''}>
            <img alt="" src="${art(p.image)}"><span>${p.name}</span><small>${i > stage ? num(p.at) + ' growth points' : i === stage ? 'Current stage' : 'Collected'}</small>
          </button>`).join('')}</div>
        </details>`;
}

export function herbarium(s, data, slug) {
  const {specimens} = data;
  const i = Math.max(0, specimens.findIndex(p => p.image === slug));
  const p = specimens[i];
  const turn = (delta, label) => `<a class="icon" aria-label="${label} specimen"
    href="#garden/herbarium/${specimens[(i+delta+specimens.length)%specimens.length].image}">${icon('right',22)}</a>`;
  return `<div class="page-title garden-heading"><h1>Herbarium</h1>${gardenLink}</div>
    <article class="herbarium">
      <div class="press ${p.earned ? 'found' : 'sketch'}">
        <small class="kicker">Plate ${plateNo(i)}</small>
        ${turn(-1,'Previous')}${specimenImage(p.image,p.name)}${turn(1,'Next')}
      </div>
      <div class="plate-label">
        <h2>${p.name}</h2><i>${p.latin}</i>
        ${divider}
        <section class="acquisition"><h3 class="kicker">${p.earned ? 'How you earned it' : 'How to collect'}</h3>
          <p>${p.need}</p>
          ${p.earned ? historyLink(s, p) : ''}
        </section>
        <div class="plant-index" aria-label="Specimens">${specimens.map((q,j) =>
          `<a class="specimen ${q.earned ? 'found' : 'sketch'}" href="#garden/herbarium/${q.image}"
            aria-label="${q.name}, ${q.earned ? 'collected' : 'uncollected'}" ${i === j ? 'aria-current="page"' : ''}>
            ${specimenImage(q.image)}</a>`).join('')}</div>
        <p class="plate-count">${specimens.filter(q=>q.earned).length} of ${SPECIES.length} collected</p>
      </div>
    </article>
    ${roseStudies(data)}`;
}

const categories = {seed:'Rare seeds',cover:'Covers'};
const designs = {indigo:['#384a6b','cornflower'], claret:['#6c3849','cherry']};

export function journalCover(id, title = 'Writing journal') {
  const [color, flower] = designs[id];
  return `<span class="book special-cover" style="--cloth:${color}"><span class="foil">
    <span class="book-title">${escape(title)}</span>${specimenImage(flower)}
    <span class="author">LilQuill</span></span></span>`;
}

export function cabinet(s, data, requested) {
  const group = Object.hasOwn(categories, requested) ? requested : 'seed';
  return `<div class="page-title garden-heading"><h1>Seed cabinet</h1>${gardenLink}</div>
    <div class="shop-tabs">${Object.entries(categories).map(([id,name]) =>
      `<a href="#garden/cabinet/${id}" ${id===group ? 'aria-current="page"' : ''}>${name}</a>`).join('')}</div>
    <div class="catalog ${group}">${CATALOG.map((item,i) => {
      if (item.group !== group) return '';
      const owned = s.gardenKit?.owned.includes(item.id);
      const used = data.print.choices[group] === item.id;
      return `<button data-action="inspect" data-index="${i}" aria-haspopup="dialog">
        ${sample(item)}
        <strong>${item.name}</strong>
        <small>${used ? icon('check', 16)+'In use' : owned ? 'Yours' : icon('leaf', 15)+leaves(item.cost)}</small>
      </button>`;
    }).join('')}</div>
    <p class="leaf-note">${icon('leaf', 17)} Earn leaves with each session and 100 per book. Switch freely between items you own.</p>`;
}

// Give each illustration the whole plate. The dialog shows it in context.
function sample(item) {
  if (item.group === 'cover') return journalCover(item.id);
  return specimenImage(item.id);
}

function compare(item, {print, balance}, used, cost) {
  if (item.group === 'cover') return `${journalCover(item.id)}<p>${item.description}</p><p>${cost}</p>`;
  const choices = {...print.choices};
  if (used) delete choices[item.group];
  else choices[item.group] = item.id;
  const options = [
    {name:'Current', scene:print, selected:used},
    {name:used ? 'Without' : 'Preview', scene:{...print, choices}, selected:!used}
  ];
  function study({scene, selected}) {
    const other = itemFor(scene.choices[item.group])?.name ?? 'No rare seed';
    const caption = selected ? item.description : other;
    return `<div aria-hidden="${!selected}">${landscape(scene)}
      <p>${caption}</p><p>${selected || used ? cost : 'Your balance is ' + leaves(balance) + '.'}</p></div>`;
  }
  return `<div class="comparison" role="group" aria-label="Compare gardens">
      ${options.map(o => `<button type="button" aria-pressed="${o.selected}">${o.name}</button>`).join('')}
    </div>
    <div class="studies" aria-live="polite">${options.map(study).join('')}</div>`;
}

export function itemRecord(s, data, i) {
  const item = CATALOG[i];
  const owned = s.gardenKit?.owned.includes(item.id);
  const used = data.print.choices[item.group] === item.id;
  const price = item.cost;
  const label = used ? 'Put away' : owned ? (item.group === 'cover' ? 'Use in journal' : 'Use in garden') : data.balance >= price ? 'Get for ' + leaves(price) : '';
  const cost = owned ? 'Yours to keep.' : label ? `You’ll have ${leaves(data.balance-price)} left.` :
    `Collect ${num(price-data.balance)} more ${price-data.balance === 1 ? 'leaf' : 'leaves'} to unlock this.`;
  return {label, used, body:`<div class="item-record">${compare(item,data,used,cost)}</div>`};
}

export function bookGarden(s, index) {
  const book = s.books[index];
  const print = endpaper(s,index);
  return `<div class="endpaper" data-theme="${print.night ? 'evening':'paper'}">
    ${landscape(print)}
    <h3>${escape(book.title)}</h3>
    <p>${book.endpaper ? 'Garden at completion' : 'From this book’s records'} · ${escape(book.date)}</p>
    </div>
    <button type="button" class="link" data-action="book" data-index="${index}">Back to book ${icon('arrow',16)}</button>`;
}
