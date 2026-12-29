import {
  KEY, TYPES, STAGES, DEFAULT_RATE, activeLogs, current, dayKey, finish, garden, newProject, persist,
  progress, readJournal, rewardFor, selectProject, sessionDay, totals, validDay
} from './model.js?v=4';
import {views, action, covers, cover, dateLabel, stats} from './views.js?v=4';
import {escape, num, leaves, minutes, words, percent} from './format.js';
import {icon} from './icons.js?v=4';
import {bindThesaurus} from './thesaurus.js';

const $ = selector => document.querySelector(selector);
const main = $('main');
const dialog = $('dialog');
const notice = $('#notice');
let state, raw, page, noticeTimer, renderedDay;

const backupControls = `<p>Progress is stored only in this browser. Keep a copy before changing devices or clearing site data.</p>
  <div class="backup"><button type="button" class="link" data-action="export">${icon('download',17)}Export backup</button>
  <button type="button" class="link" data-action="import">${icon('upload',17)}Restore backup</button>
  <input type="file" accept=".json,application/json" id="import" hidden></div>`;

function render() {
  if (!state) return;
  const key = location.hash.slice(1);
  page = Object.hasOwn(views, key) ? key : 'home';
  renderedDay = dayKey();
  document.documentElement.dataset.theme = state.night ? 'evening' : 'paper';
  $('meta[name="theme-color"]').content = state.night ? '#202923' : '#faf8f1';
  $('nav').innerHTML = Object.keys(views).map(k =>
    `<a href="#${k}" ${page === k ? 'aria-current="page"' : ''}>${icon(k, 19)}${k[0].toUpperCase() + k.slice(1)}</a>`).join('');
  const growth = garden(state);
  $('.utilities').innerHTML = `<a class="balance" href="#garden" aria-label="${leaves(growth.balance)}, view garden">
    ${icon('leaf', 19)}${leaves(growth.balance)}</a>${action('settings', 'Settings', 'settings', 22)}`;
  main.innerHTML = views[page](state, growth);
  if (page === 'thesaurus') bindThesaurus(main, state.savedWords ?? [], savedWords =>
    save({...state, savedWords}), notify);
  document.title = `${page[0].toUpperCase() + page.slice(1)} · LilQuill`;
}

function load() {
  try {
    raw = localStorage.getItem(KEY);
    state = readJournal(raw);
  } catch {
    main.innerHTML = `<section class="recovery"><h1>Journal unavailable</h1>
      <p>LilQuill couldn’t read your journal. Nothing has been overwritten.</p>
      ${typeof raw === 'string' ? backupControls : '<p>Enable browser storage, then reload to try again.</p>'}
      <p role="alert"></p></section>`;
    return;
  }
  render();
}

function notify(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = setTimeout(() => notice.textContent = '', 6000);
}

function error(message) {
  const alert = dialog.open ? $('dialog [role=alert]') : $('main [role=alert]');
  if (!alert) return notify(message);
  alert.textContent = message;
  alert.scrollIntoView({block: 'nearest'});
}

function save(next, restore = false) {
  try {
    raw = persist(localStorage, raw, next, restore);
  } catch (e) {
    error(e.message.startsWith('Your journal changed') ? e.message :
      'Couldn’t save. Your previous journal is unchanged. Check browser storage and available space.');
    return false;
  }
  state = next;
  return true;
}

function commit(next, message, restore = false) {
  if (!save(next, restore)) return false;
  const previous = document.activeElement;
  dialog.close();
  render();
  if (!previous.isConnected) main.focus({preventScroll: true});
  if (message) notify(message);
  return true;
}

function modal(title, body, onSubmit, submit = 'Save changes') {
  notice.textContent = '';
  dialog.innerHTML = `<div class="row"><h2 id="dialog-title">${escape(title)}</h2>${action('close', 'Close', 'close', 22)}</div>
    <form>${body}<div role="alert"></div>
      ${onSubmit ? `<button class="primary" type="submit">${submit}</button>` : ''}
    </form>`;
  $('dialog form').onsubmit = event => {
    event.preventDefault();
    if (onSubmit) onSubmit(Object.fromEntries(new FormData(event.target)));
  };
  dialog.showModal();
  dialog.scrollTop = 0;
  ($('dialog [autofocus]') || $('dialog button')).focus({preventScroll: true});
}

function chime() {
  if (!state.sound || !window.AudioContext) return;
  try {
    const audio = new AudioContext();
    [523, 659, 784].forEach((hz, i) => {
      const sound = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + i * 0.12;
      sound.frequency.value = hz;
      gain.gain.setValueAtTime(0.055, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      sound.connect(gain).connect(audio.destination);
      sound.start(start);
      sound.stop(start + 0.36);
    });
    setTimeout(() => audio.close(), 1000);
  } catch { /* Audio support is optional. */ }
}

function logSession() {
  modal('Log session', `<p class="subtitle">${escape(state.title)}</p>
    <fieldset class="types"><legend class="sr">Activity</legend>${TYPES.map(type =>
      `<label><input type="radio" name="type" value="${type}" ${type === 'Writing' ? 'checked' : ''}>
        <span>${icon(type.toLowerCase(), 17)}${type}</span></label>`).join('')}</fieldset>
    <label><span id="unit">Words written</span><input name="amount" id="amount" type="number" min="1" max="100000" step="1" inputmode="numeric" required autofocus></label>
    <label>Session date<input name="date" type="date" required max="${dayKey()}" value="${dayKey()}"></label>
    <label>Note <small>(optional)</small><textarea name="note" rows="2" maxlength="1000" placeholder="Where did you leave off?"></textarea></label>`,
  ({type, amount, date, note}) => {
    const n = Number(amount);
    const writing = type === 'Writing';
    if (!TYPES.includes(type) || !Number.isInteger(n) || n < 1 || n > (writing ? 100000 : 1440)) {
      return error('Please enter a whole number within the session limit.');
    }
    if (!validDay(date) || date > dayKey()) return error('Choose today or a past date.');
    const before = garden(state);
    const next = structuredClone(state);
    const stamp = date === dayKey() ? new Date() : new Date(date + 'T12:00:00');
    const reward = rewardFor(type, n);
    next.logs.push({n, type, reward, projectId: state.activeId, date: stamp.toLocaleDateString(),
      stamp: stamp.getTime(), day: date, note: note.trim()});
    const after = garden(next);
    const grown = after.stage > before.stage;
    const flower = after.specimens.find((p, i) => p.earned && !before.specimens[i].earned);
    const data = totals(activeLogs(next));
    const {points, rate} = progress(current(next), data);
    const delta = writing ? n : n * rate;
    const reached = points - delta < state.goal && points >= state.goal;
    const wordGoal = writing && data.Writing - n < state.goal && data.Writing >= state.goal;
    const messages = [
      wordGoal ? 'Word goal reached!' : reached && 'Project goal reached!',
      grown && `Wild rose · ${STAGES[after.stage].name}`,
      flower && `${flower.name} collected`, before.rank !== after.rank && after.rank
    ].filter(Boolean);
    const gain = delta ? ' · +' + percent(100 * delta / state.goal) + ' of goal' : '';
    const summary = `${writing ? words(n) : minutes(n) + ' ' + type.toLowerCase()}${gain} · +${leaves(reward)}`;
    if (!commit(next, [messages.join(' · ') || 'Session saved', summary].join(' — '))) return;
    if (grown) $('.plate')?.classList.add('unfold');
    chime();
  }, 'Save session');
  $('.types').onchange = event => {
    const writing = event.target.value === 'Writing';
    $('#unit').textContent = writing ? 'Words written' : 'Minutes spent ' +
      (event.target.value === 'Research' ? 'researching' : event.target.value.toLowerCase());
    $('#amount').max = writing ? 100000 : 1440;
    $('#amount').value = '';
    $('#amount').focus();
  };
}

function manuscripts() {
  modal('My manuscripts', `<div class="projects">${state.projects.map((p, i) => {
    const data = totals(state.logs.filter(l => l.projectId === p.id && !l.archived));
    return `<button type="button" data-action="switch" data-index="${i}">
      <span>${escape(p.title)}<small>${num(data.Writing)} / ${words(p.goal)} · ${escape(percent(progress(p, data).percent))} of goal</small></span>
      ${icon(p.id === state.activeId ? 'check' : 'right')}</button>`;
  }).join('')}</div>
    <button type="button" class="primary" data-action="new">${icon('plus')}New manuscript</button>`);
}

function showGoal() {
  const data = totals(activeLogs(state));
  const {rate, points, percent: pct} = progress(current(state), data);
  modal('Goal breakdown', `
    <p>${escape(state.title)}</p>
    <h3>${escape(percent(pct))} of your goal</h3>
    <p>${num(points)} of ${num(state.goal)} points</p>
    <dl class="breakdown">${TYPES.map(type => {
      const writing = type === 'Writing';
      const amount = data[type];
      return `<div class="row"><dt>${icon(type.toLowerCase(), 17)}${type}</dt>
        <dd>${writing ? words(amount) : minutes(amount)} · ${escape(percent(amount * (writing ? 1 : rate) * 100 / state.goal))}</dd></div>`;
    }).join('')}</dl>
    <p>Each word earns one point. ${rate ? `Each minute of editing, planning or research earns ${rate} ${rate === 1 ? 'point' : 'points'}. Your word count stays separate.` :
      'Only words count towards this goal. Time still grows your garden.'}</p>
    <button class="link" type="button" data-action="edit">Adjust goal ${icon('arrow', 16)}</button>`);
}

function editProject(create) {
  modal(create ? 'New manuscript' : 'Edit manuscript', `
    <label>Manuscript title<input name="title" required value="${create ? '' : escape(state.title)}" autofocus></label>
    <label>Word goal<input name="goal" type="number" min="1" step="1" max="9007199254740991" inputmode="numeric" required value="${create ? 80000 : state.goal}"></label>
    <label>Goal points per minute<input name="rate" type="number" min="0" max="100" step="1" inputmode="numeric" required aria-describedby="rate-help" value="${create ? DEFAULT_RATE : current(state).rate ?? DEFAULT_RATE}"></label>
    <p id="rate-help">One word earns one point. Set how much each minute of editing, planning or research adds to the bar for this manuscript, including past sessions. Choose 0 for words only.</p>
    ${create ? '' : '<button type="button" class="link" data-action="finish">Finish manuscript ' + icon('arrow', 16) + '</button>'}`,
  ({title, goal, rate}) => {
    const next = structuredClone(state);
    title = title.trim();
    if (!title) return error('Give this manuscript a title.');
    if (create) newProject(next, title, Number(goal), Number(rate));
    else {
      Object.assign(current(next), {title, goal: Number(goal), rate: Number(rate)});
      selectProject(next, next.activeId);
    }
    if (commit(next, create ? 'New manuscript started.' : 'Manuscript updated.') && create) location.hash = 'home';
  }, create ? 'Start manuscript' : 'Save changes');
}

function finishProject() {
  const data = activeLogs(state);
  if (!data.length) {
    modal('Finish manuscript', `<p>Log a session for “${escape(state.title)}” before adding it to your library.</p>
      <button class="primary" type="button" data-action="log">Log session</button>`);
    return;
  }
  modal('Finish manuscript', `<p>This will archive all ${data.length} sessions for “${escape(state.title)}” and add the book to your library.</p>
    <label>Book title<input name="title" required value="${escape(state.title)}"></label>
    <label>Author <small>(optional)</small><input name="author" maxlength="120"></label>
    <fieldset class="swatches"><legend>Cover colour</legend>${Object.entries(covers).map(([color, name], i) =>
      `<label title="${name}"><input type="radio" name="color" value="${color}" aria-label="${name}" ${i ? '' : 'checked'}><span style="background:${color}">${icon('check')}</span></label>`).join('')}</fieldset>
    <label>Dedication <small>(optional)</small><textarea name="dedication" rows="2" maxlength="300"></textarea></label>`,
  details => {
    if (!details.title.trim()) return error('Give your book a title.');
    const next = structuredClone(state);
    finish(next, {...details, title: details.title.trim()});
    if (!commit(next)) return;
    chime();
    history.pushState(null, '', '#library');
    render();
    window.scrollTo(0, 0);
    showBook(next.books.length - 1, true);
  }, 'Add to library');
}

function showBook(index, fresh = false) {
  const b = state.books[index];
  const split = Number.isSafeInteger(b.editing) && Number.isSafeInteger(b.planning);
  modal(fresh ? 'A book of your own' : 'Book details', `<div class="book-details ${fresh ? 'unfold' : ''}">
    ${cover(b)}<h3>${escape(b.title)}</h3>
    ${b.author ? `<p>by ${escape(b.author)}</p>` : ''}
    <p>Completed ${b.day ? dateLabel(b.day) : escape(b.date)}</p>
    ${b.dedication ? `<blockquote>${escape(b.dedication)}</blockquote>` : ''}
    ${stats([['Words', num(b.words)], ['Sessions', num(b.sessions)],
      ...(split ? [['Editing', minutes(b.editing)], ['Planning', minutes(b.planning)]] : [['Editing & planning', minutes(b.minutes)]]),
      ...(b.research ? [['Research', minutes(b.research)]] : [])])}
    <p class="reward">${icon('leaf', 16)} California poppy · +100 leaves</p>
  </div>`);
}

function settings(weeklyOnly) {
  modal(weeklyOnly ? 'Weekly goal' : 'Settings', `
    <label>Days per week<select name="weekly">${[1,2,3,4,5,6,7].map(n =>
      `<option ${n === state.weekly ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <p>Each day you write, edit, plan or research counts once, Monday to Sunday. Rest days won’t affect your garden.</p>
    ${weeklyOnly ? '' : `<label class="option"><input type="checkbox" name="night" ${state.night ? 'checked' : ''}>Evening theme</label>
      <label class="option"><input type="checkbox" name="sound" ${state.sound ? 'checked' : ''}>Celebration chime</label>
      <h3>Journal data</h3>${backupControls}`}`, form => {
    const next = {...state, weekly: Number(form.weekly)};
    if (!weeklyOnly) Object.assign(next, {night: !!form.night, sound: !!form.sound});
    commit(next, 'Preferences saved.');
  });
}

function download() {
  const data = state ? JSON.stringify(state, null, 2) : raw;
  const url = URL.createObjectURL(new Blob([data], {type: 'application/json'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = `LilQuill-${dayKey()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function restore(file) {
  if (!file) return;
  let next;
  try {
    next = readJournal(await file.text());
  } catch {
    error('This isn’t a valid LilQuill backup. Your journal is unchanged.');
    return;
  }
  modal('Restore journal?', `<p>This backup contains ${next.projects.length} active manuscripts, ${next.logs.length} sessions and ${next.books.length} books.</p>
    <p>Restoring replaces the journal on this device. Export a copy first if you want to keep both.</p>
    <button type="button" class="plain" data-action="close">Cancel</button>`,
  () => commit(next, 'Journal restored.', true), 'Replace journal');
}

function showSession(index) {
  const log = state.logs[index];
  const name = log.archived
    ? state.books.find(p => p.projectId === log.projectId)?.title
    : state.projects.find(p => p.id === log.projectId)?.title;
  const day = sessionDay(log);
  modal(log.type, `<p>${escape(name || 'Archived project')} · ${day ? dateLabel(day) : escape(log.date)}</p>
    <h3>${log.type === 'Writing' ? words(log.n) : minutes(log.n)} · +${leaves(log.reward)}</h3>
    ${log.note ? `<p class="note">${escape(log.note)}</p>` : ''}`);
}

function showPlant(p) {
  modal(p.name, `<img class="collected" src="./assets/${p.image}.webp" alt="${p.name}">
    <p>${p.need || 'Wild rose · Rosa canina'}</p>`);
}

const actions = {
  log: logSession, goal: showGoal, settings: () => settings(false), weekly: () => settings(true),
  new: () => editProject(true), edit: () => editProject(false), projects: manuscripts,
  close: () => dialog.close(), finish: finishProject, book: i => showBook(i), session: showSession,
  stage: i => showPlant(STAGES[i]), specimen: i => showPlant(garden(state).specimens[i]),
  export: download, import: () => $('#import').click(),
  switch: i => {
    const next = structuredClone(state);
    selectProject(next, next.projects[i].id);
    if (commit(next)) location.hash = 'home';
  }
};

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (button && !button.disabled) actions[button.dataset.action](Number(button.dataset.index));
});
document.addEventListener('change', ({target}) => {
  if (target.id === 'period') {
    for (const panel of document.querySelectorAll('[data-period]')) panel.hidden = panel.dataset.period !== target.value;
  }
  if (target.id === 'import') {
    restore(target.files[0]);
    target.value = '';
  }
});
window.addEventListener('hashchange', () => {
  dialog.close();
  render();
  main.focus({preventScroll: true});
  window.scrollTo(0, 0);
});
window.addEventListener('storage', event => {
  if (event.key === KEY || event.key === null) notify('Your journal changed in another tab. Reload to see the latest version.');
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && renderedDay !== dayKey() && !dialog.open) render();
});
load();
