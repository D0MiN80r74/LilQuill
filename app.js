import {
  KEY, TYPES, TIMED_TYPES, STAGES, activeLogs, current, dayKey, finish, garden, newProject, persist,
  weekReport, weekStart, weekMilestones, collectGoals,
  monthCalendar, pauseTimer, progress, readJournal, rewardFor, selectGardenItem, selectProject, sessionDay, timeMilestone, totals, validDay
} from './model.js?v=15';
import {views, bindThesaurus, bindHistory, action, covers, cover, dateLabel, stats, projectProgress, timeGoalFields} from './views.js?v=15';
import {dayOptions, planFields, reflectionFields, reviewPanel, sessionStep, stepFields} from './planning.js?v=15';
import {escape, num, leaves, minutes, words, percent} from './format.js?v=15';
import {icon} from './icons.js?v=4';
import {dailyRecord, flowers, milestoneRecord, monthView, stamp as flowerStamp} from './activity.js?v=15';
import {clockText, displayTimer, timerView} from './stopwatch.js?v=15';
import {art} from './landscape.js?v=15';
import {CATALOG, goalFlower} from './cultivation.js?v=15';
import {herbarium, cabinet, visitorsPage, visitorRecord, flowerRecord, itemRecord, bookGarden, journalCover} from './garden.js?v=15';

const $ = selector => document.querySelector(selector);
const main = $('main');
const dialog = $('dialog');
const notice = $('#notice');
let state, raw, page, noticeTimer, renderedDay, selectedMonth;
const palettes = ['Sage', 'Sand', 'White', 'Blue', 'Honey', 'Lilac'];

function paletteOf(value) {
  return palettes.find(name => name.toLowerCase() === value)?.toLowerCase() ?? 'sage';
}

function applyAppearance({palette, night}) {
  const root = document.documentElement;
  root.dataset.palette = paletteOf(palette);
  root.dataset.theme = night ? 'evening' : 'paper';
  $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--paper').trim();
}

const backupControls = `<p>Progress is stored only in this browser. Keep a copy before changing devices or clearing site data.</p>
  <div class="backup"><button type="button" class="link" data-action="export">${icon('download',17)}Export backup</button>
  <button type="button" class="link" data-action="import">${icon('upload',17)}Restore backup</button>
  <input type="file" accept=".json,application/json" id="import" hidden></div>`;

function render() {
  if (!state) return;
  const [key, section, which] = location.hash.slice(1).split('/');
  page = Object.hasOwn(views, key) ? key : 'home';
  renderedDay = dayKey();
  applyAppearance(state);
  $('nav').innerHTML = Object.keys(views).map(k =>
    `<a href="#${k}" ${page === k ? 'aria-current="page"' : ''}>${icon(k, 19)}${k[0].toUpperCase() + k.slice(1)}</a>`).join('');
  const growth = garden(state);
  $('.utilities').innerHTML = `<a class="balance" href="#garden/cabinet" aria-label="${leaves(growth.balance)}, open seed cabinet">
    ${icon('leaf', 19)}${leaves(growth.balance)}</a>${action('settings', 'Settings', 'settings', 22)}`;
  const sections = {herbarium, cabinet, visitors:visitorsPage};
  const subview = page === 'garden' && Object.hasOwn(sections, section) && sections[section];
  main.innerHTML = subview ? subview(state, growth, which) : views[page](state, growth, selectedMonth);
  displayTimer(current(state));
  if (page === 'journal') bindHistory(main, state);
  if (page === 'thesaurus') bindThesaurus(main, state.savedWords ?? [], savedWords =>
    save({...state, savedWords}), notify);
  document.title = (main.querySelector('h1')?.textContent || page) + ' · LilQuill';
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
  if (typeof message === 'string') notice.textContent = message;
  else {
    const {type, headline, detail, discovery} = message;
    const illustration = discovery
      ? `<img class="arrival" alt="" src="${art(discovery.image)}">`
      : flowerStamp(type, true);
    notice.innerHTML = `<div class="imprint">${illustration}
      <div><strong>${escape(headline)}</strong><small>${escape(detail)}</small></div>
      ${action('dismiss', 'Dismiss celebration', 'close', 17)}</div>`;
  }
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
  if (page === 'journal' && message?.day) selectedMonth = message.day.slice(0, 7);
  const previous = document.activeElement;
  dialog.close();
  render();
  if (!previous.isConnected) main.focus({preventScroll: true});
  if (message) notify(message);
  return true;
}

function modal(title, body, onSubmit, submit = 'Save changes') {
  if (dialog.querySelector('.preferences')) applyAppearance(state);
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

function showTimer() {
  const project = current(state);
  modal(project.timer.type + ' timer', timerView(project));
}

function startTimer() {
  const form = new FormData($('dialog form'));
  const type = form.get('type');
  if (current(state).timer || !TYPES.includes(type) || form.get('amount') || form.get('date') !== dayKey()
    || form.get('writingMinutes') || form.get('done') || form.get('step')?.trim()) return;
  const next = structuredClone(state);
  current(next).timer = {type, day:dayKey(), startedAt:Date.now(), elapsedMs:0, note:form.get('note')};
  if (commit(next)) showTimer();
}

function toggleTimer(review = false) {
  const next = structuredClone(state);
  const timer = current(next).timer;
  if (review || timer.startedAt !== null) pauseTimer(timer);
  else timer.startedAt = Date.now();
  if (!commit(next)) return;
  if (review) logSession(timer.day, timer);
  else showTimer();
}

function discardTimer() {
  modal('Discard timer?', `<p>This clears the ${current(state).timer.type.toLowerCase()} timer and its unsaved note. Your recorded sessions will stay in the journal.</p>
    <button type="button" class="plain" data-action="timer">Keep timer</button>`,
  () => {
    const next = structuredClone(state);
    delete current(next).timer;
    commit(next, 'Timer discarded.');
  }, 'Discard timer');
}

function logSession(initialDate = dayKey(), timer) {
  const project = current(state);
  const initialType = timer?.type ?? (initialDate === dayKey() ? project.nextStep?.type : null) ?? 'Writing';
  const choices = `<fieldset class="types"><legend class="sr">Activity</legend>${TYPES.map(type =>
      `<label><input type="radio" name="type" value="${type}" ${type === initialType ? 'checked' : ''}>
        <span>${icon(type.toLowerCase(), 17)}${type}</span></label>`).join('')}</fieldset>`;
  modal(timer ? 'Review session' : 'Log session', `<p class="subtitle">${escape(state.title)}</p>
    ${timer ? `<p>Timer paused at ${clockText(timer)}. Choose the activity that best fits the work you did.</p>
      <label>Activity for this session<select name="type">${TYPES.map(type =>
        `<option ${type === initialType ? 'selected' : ''}>${type}</option>`).join('')}</select></label>` : choices}
    <div class="amount-label"><label id="unit" for="amount">Words written</label>
      <button type="button" class="link" hidden data-action="startTimer">Start timer</button>
    </div>
    <input name="amount" id="amount" type="number" min="1" max="100000" step="1" inputmode="numeric" required autofocus>
    <div class="session-meta">
      <label>Session date<input name="date" type="date" required max="${dayKey()}" value="${initialDate}"></label>
      <label class="writing-time">Minutes <small>(optional)</small><input name="writingMinutes" type="number" step="1" min="1" max="1440" inputmode="numeric"></label>
    </div>
    <label>Note <small>(optional)</small><textarea name="note" rows="2" maxlength="1000">${escape(timer?.note)}</textarea></label>
    ${sessionStep(project,initialType)}`,
  ({type, amount, date, note, writingMinutes, done, step, stepType, stepDay}) => {
    const n = Number(amount);
    const writing = type === 'Writing';
    if (!TYPES.includes(type) || !Number.isInteger(n) || n < 1 || n > (writing ? 100000 : 1440)) {
      return error('Please enter a whole number within the session limit.');
    }
    if (!validDay(date) || date > dayKey()) return error('Choose today or a past date.');
    const before = garden(state);
    const next = structuredClone(state);
    if (timer) delete current(next).timer;
    const stamp = date === dayKey() ? new Date() : new Date(date + 'T12:00:00');
    const reward = rewardFor(type, n);
    const entry = {n, type, reward, projectId: state.activeId, date: stamp.toLocaleDateString(),
      stamp: stamp.getTime(), day: date, note: note.trim()};
    if (writing && writingMinutes) {
      entry.writingMinutes = Number(writingMinutes);
      if (!Number.isInteger(entry.writingMinutes) || entry.writingMinutes < 1 || entry.writingMinutes > 1440)
        return error('Enter 1 to 1,440 whole minutes or leave the duration blank.');
    }
    if (done && project.nextStep) {
      entry.completedStep = project.nextStep;
      delete current(next).nextStep;
    }
    if (!current(next).nextStep && (step.trim() || stepDay)) {
      if (!step.trim()) return error('Add a next step for that date or clear the date.');
      if (stepDay && !validDay(stepDay)) return error('Choose a valid date for your next step.');
      current(next).nextStep = makeStep(stepType, step, stepDay);
    }
    next.logs.push(entry);
    const first = state.goalFlowers.length;
    const blooms = collectGoals(next, date);
    const after = garden(next);
    const grown = after.stage > before.stage;
    const flower = after.specimens.find((p, i) => p.earned && !before.specimens[i].earned);
    const arrivals = after.visitors.filter((v, i) => v.earned && !before.visitors[i].earned);
    const visitor = arrivals.filter(v => v.metric === type).sort((a,b) => b.at - a.at)[0] ?? arrivals.at(-1);
    const visitorNotice = arrivals.length > 2 ? arrivals.length + ' visitors discovered'
      : arrivals.map(v => v.name).join(' and ') + ' discovered';
    const data = totals(activeLogs(next));
    const target = writing ? state.goal : current(next).timeGoals?.[type];
    const reached = target && data[type] - n < target && data[type] >= target;
    const milestone = !writing && timeMilestone(before.all[type], after.all[type]);
    const weekly = weekMilestones(weekReport(next,date),entry);
    const headline = (reached && (writing ? 'Word goal reached!' : type + ' time goal reached!'))
      || (weekly.activity && `Weekly ${type.toLowerCase()} goal reached!`)
      || (milestone && `${type} milestone · ${minutes(milestone)}`)
      || (before.rank !== after.rank && after.rank)
      || (weekly.days && 'Weekly day goal reached!')
      || (entry.completedStep && 'One step finished')
      || (grown && `Wild rose · ${STAGES[after.stage].name}`)
      || (flower && `${flower.name} collected`)
      || `A ${flowers[type].toLowerCase()} for ${type.toLowerCase()}`;
    const credited = writing ? words(n) : minutes(n);
    let summary;
    if (writing) {
      const {wordPercent} = progress(current(next), data);
      summary = percent(wordPercent) + ' of word goal';
    } else if (target) {
      summary = `${minutes(data[type])} of ${minutes(target)}`;
    } else if (milestone) {
      summary = minutes(after.all[type]) + ' all time';
    } else {
      summary = minutes(data[type]) + ' on this draft';
    }
    const detail = [credited + (writing ? '' : ' ' + type.toLowerCase()), summary, '+' + leaves(reward),
      entry.completedStep && headline !== 'One step finished' && 'Step finished',
      reached && weekly.activity && 'Weekly goal met',
      blooms && (blooms === 1 ? goalFlower(next.goalFlowers, first).name + ' in bloom' : blooms + ' goal flowers'),
      visitor && visitorNotice].filter(Boolean).join(' · ');
    const discovery = visitor ?? (blooms && goalFlower(next.goalFlowers, first));
    if (!commit(next, {type, day:date, headline, detail, discovery})) return;
    for (let i = first; i < first + blooms; i++) {
      $('.plate .goal-flower.' + goalFlower(next.goalFlowers, i).image)?.classList.add('opening');
    }
    document.querySelector(`[data-day="${date}"] .bouquet`)?.classList.add('new-flower');
    if (grown) $('.plate')?.classList.add('unfold');
    chime();
  }, 'Save session');
  const setUnit = type => {
    const writing = type === 'Writing';
    $('#unit').textContent = writing ? 'Words written' : 'Minutes spent ' +
      (type === 'Research' ? 'researching' : type.toLowerCase());
    $('#amount').max = writing ? 100000 : 1440;
    $('.writing-time').hidden = !writing;
    $('[name=writingMinutes]').disabled = !writing;
    if (!$('[name=step]').value.trim()) $('[name=stepType]').value = type;
    $('dialog textarea').placeholder = {
      Writing: 'Where did you leave off?', Editing: 'Which passage did you refine?',
      Planning: 'What did you decide?', Research: 'What did you discover?'
    }[type];
  };
  setUnit(initialType);
  const done = $('dialog [name=done]');
  if (done) done.onchange = () => {
    $('.session-step details').hidden = !done.checked;
  };
  if (timer) {
    const duration = $('[name=writingMinutes]');
    const amount = $('#amount');
    let typedWords = '';
    let time = timer.elapsedMs >= 60000 && timer.elapsedMs <= 86400000 ? Math.round(timer.elapsedMs / 60000) : '';
    if (initialType === 'Writing') duration.value = time;
    else amount.value = time;
    // Never reinterpret a number of words as minutes when changing activity.
    $('dialog [name=type]').onchange = event => {
      if (duration.disabled) time = amount.value;
      else {
        typedWords = amount.value;
        time = duration.value;
      }
      setUnit(event.target.value);
      duration.value = time;
      amount.value = duration.disabled ? time : typedWords;
    };
    return;
  }
  const updateStart = () => {
    const fields = new FormData($('dialog form'));
    const canStart = !project.timer && fields.get('date') === dayKey() && !fields.get('amount')
      && !fields.get('writingMinutes') && !fields.get('done') && !fields.get('step').trim();
    $('[data-action=startTimer]').hidden = !canStart;
  };
  $('dialog form').oninput = updateStart;
  updateStart();
  $('.types').onchange = event => {
    setUnit(event.target.value);
    $('#amount').value = '';
    updateStart();
    $('#amount').focus();
  };
}

function manuscripts() {
  modal('My manuscripts', `<div class="projects">${state.projects.map((p, i) => {
    const data = totals(state.logs.filter(l => l.projectId === p.id && !l.archived));
    return `<button type="button" data-action="switch" data-index="${i}">
      <span>${escape(p.title)}<small>${num(data.Writing)} / ${words(p.goal)} · ${escape(percent(progress(p, data).wordPercent))} of word goal</small>
        ${p.timer ? `<small>${p.timer.type} timer ${p.timer.startedAt === null ? 'paused' : 'running'}</small>` : ''}</span>
      ${icon(p.id === state.activeId ? 'check' : 'right')}</button>`;
  }).join('')}</div>
    <button type="button" class="primary" data-action="new">${icon('plus')}New manuscript</button>`);
}

function showGoal() {
  modal('Manuscript progress', projectProgress(state));
}

function editProject(create, goalsOnly = false) {
  const targets = create ? undefined : current(state).timeGoals;
  modal(goalsOnly ? 'Edit goals' : create ? 'New manuscript' : 'Edit manuscript', `
    ${goalsOnly ? `<p class="subtitle">${escape(state.title)}</p>` :
      `<label>Manuscript title<input name="title" required value="${create ? '' : escape(state.title)}" autofocus></label>`}
    <label>Word goal<input name="goal" type="number" min="1" step="1" max="9007199254740991" inputmode="numeric" required value="${create ? 80000 : state.goal}"></label>
    <label>Draft target date <small>(optional)</small><input name="draftBy" type="date" max="9999-12-31" value="${create ? '' : current(state).draftBy ?? ''}"></label>
    <p class="plan-hint">See a suggested writing pace. You can change the date any time.</p>
    ${timeGoalFields(targets, goalsOnly || !!targets)}
    ${create || goalsOnly ? '' : '<button type="button" class="link" data-action="finish">Finish manuscript ' + icon('arrow', 16) + '</button>'}`,
  form => {
    const next = structuredClone(state);
    const title = goalsOnly ? state.title : form.title.trim();
    const goal = Number(form.goal);
    if (!title) return error('Give this manuscript a title.');
    if (create) newProject(next, title, goal);
    else {
      Object.assign(current(next), {title, goal});
      selectProject(next, next.activeId);
    }
    if (form.draftBy) current(next).draftBy = form.draftBy;
    else delete current(next).draftBy;
    const timeGoals = {};
    for (const type of TIMED_TYPES) {
      const total = Number(form[type + 'Hours']) * 60 + Number(form[type + 'Minutes']);
      if (!Number.isSafeInteger(total) || total < 0) return error('Check the time goal for ' + type.toLowerCase() + '.');
      if (total) timeGoals[type] = total;
    }
    if (Object.keys(timeGoals).length) current(next).timeGoals = timeGoals;
    else delete current(next).timeGoals;
    collectGoals(next);
    if (!commit(next, create ? 'New manuscript started.' : 'Manuscript updated.')) return;
    if (create) location.hash = 'home';
    if (goalsOnly) showGoal();
  }, create ? 'Start manuscript' : 'Save changes');
}

function finishProject() {
  if (current(state).timer) {
    modal('Your session timer', `<p>Save or discard the timed session before adding this manuscript to your library.</p>
      <button type="button" class="primary" data-action="timer">Open timer</button>`);
    return;
  }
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
    <button class="link" type="button" data-action="endpaper" data-index="${index}">${icon('garden',17)} View garden endpapers</button>
    ${b.author ? `<p>by ${escape(b.author)}</p>` : ''}
    <p>Completed ${b.day ? dateLabel(b.day) : escape(b.date)}</p>
    ${b.dedication ? `<blockquote>${escape(b.dedication)}</blockquote>` : ''}
    ${stats([['Words', num(b.words)], ['Sessions', num(b.sessions)],
      ...(b.writingMinutes ? [['Writing time', minutes(b.writingMinutes)]] : []),
      ...(split ? [['Editing', minutes(b.editing)], ['Planning', minutes(b.planning)]] : [['Editing & planning', minutes(b.minutes)]]),
      ...(b.research ? [['Research', minutes(b.research)]] : [])])}
    ${b.nextStep ? `<p>Last bookmark · ${escape(b.nextStep.text)}</p>` : ''}
    <p class="reward">${icon('leaf', 16)} ${index === 0 ? 'California poppy · Nesting robin' : index === 2 ? 'Goldfinch' : 'Book finished'} · +100 leaves</p>
  </div>`);
}

function makeStep(type, text, day) {
  return {type, text:text.trim(), ...(day ? {plannedDay:day} : {})};
}

function editStep() {
  const step = current(state).nextStep;
  modal('Next step', `<p class="subtitle">${escape(state.title)}</p>
    ${stepFields(step)}
    <p class="plan-hint">Tick this off when you log a session. You can change the date anytime.</p>
    ${step ? '<button class="plain" type="button" data-action="clearStep">Clear step</button>' : ''}`,
  form => {
    const text = form.step.trim();
    if (!text) return error('Write a small step to come back to.');
    const next = structuredClone(state);
    if (form.stepDay && !validDay(form.stepDay)) return error('Choose a valid date for your next step.');
    current(next).nextStep = makeStep(form.stepType, text, form.stepDay);
    commit(next, 'Next step saved.');
  }, 'Save next step');
}

function clearStep() {
  const next = structuredClone(state);
  delete current(next).nextStep;
  commit(next,'Next step cleared.');
}

function showWeek(start = weekStart()) {
  modal('Weekly review', reviewPanel(state, weekReport(state,start)));
}

function updatePlan(start, changes) {
  const next = structuredClone(state);
  next.weeklyPlans ??= {};
  next.weeklyPlans[start] = {...next.weeklyPlans[start], ...changes};
  return next;
}

function planWeek(start = weekStart(), fromReview = false) {
  const upcoming = start > weekStart();
  const report = weekReport(state,start);
  const canCopy = upcoming && state.weeklyPlans?.[weekStart()]?.days !== undefined;
  modal(upcoming ? 'Plan next week' : 'Plan this week', planFields(report, canCopy), form => {
    const targets = {};
    for (const type of TYPES) if (form[type]) targets[type] = Number(form[type]);
    const next = updatePlan(start, {days:Number(form.weekly), targets, focus:form.focus.trim()});
    collectGoals(next, start);
    if (commit(next, fromReview ? null : 'Weekly plan saved.') && fromReview) showWeek(start);
  });
}

function copyGoals() {
  const report = weekReport(state);
  const fields = $('dialog form').elements;
  fields.weekly.value = report.targetDays;
  for (const type of TYPES) fields[type].value = report.targets[type] ?? '';
  $('dialog [role=status]').textContent = 'This week’s goals copied. Save changes to keep them.';
}

function reflect(start) {
  modal('A note to keep', reflectionFields(weekReport(state,start)), form => {
    if (commit(updatePlan(start, {reflection:form.reflection.trim()}))) showWeek(start);
  }, 'Save reflection');
}

function settings() {
  modal('Settings', `
    <div class="preferences">
      <fieldset><legend>Colour palette</legend>
        <div class="colours">${palettes.map(name => {
          const key = name.toLowerCase();
          return `<label><input type="radio" name="palette" value="${key}" ${key === paletteOf(state.palette) ? 'checked' : ''}>
            <span class="sample" data-palette="${key}"><i>${icon('check',14)}</i>${name}</span></label>`;
        }).join('')}</div>
      </fieldset>
      <label class="option">Evening theme<input type="checkbox" name="night" ${state.night ? 'checked' : ''}></label>
      <label class="option">Celebration chime<input type="checkbox" name="sound" ${state.sound ? 'checked' : ''}></label>
      <label class="weekly-default">Default days per week<select name="weekly">${dayOptions(state.weekly)}</select></label>
    </div>
    <details class="data-tools"><summary>Back up or restore journal</summary>${backupControls}</details>`, form => {
    const next = {...structuredClone(state), palette:paletteOf(form.palette), weekly:Number(form.weekly), night:!!form.night, sound:!!form.sound};
    collectGoals(next);
    commit(next, 'Preferences saved.');
  });
  // The preview is temporary, including on Escape and failed writes.
  const fields = $('dialog form').elements;
  $('.preferences').onchange = () => applyAppearance({palette:fields.palette.value, night:fields.night.checked});
  dialog.addEventListener('close', () => applyAppearance(state), {once:true});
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
    ${log.writingMinutes ? `<p>Writing time · ${minutes(log.writingMinutes)}</p>` : ''}
    ${log.completedStep ? `<p class="finished-preview">${icon('check',16)}${escape(log.completedStep.text)}</p>` : ''}
    ${log.note ? `<p class="note">${escape(log.note)}</p>` : ''}`);
}

function showPlant(p) {
  modal(p.name, `<img class="collected" src="./assets/${p.image}.webp" alt="${p.name}">
    <p>${p.need || 'Wild rose · Rosa canina'}</p>`);
}

function inspectItem(i) {
  const item = CATALOG[i];
  const {label, body, used} = itemRecord(state, garden(state), i);
  const confirm = () => {
    const next = structuredClone(state);
    selectGardenItem(next, item.id);
    const active = next.gardenKit.choices[item.group] === item.id;
    if (commit(next, item.name + (active ? ' selected.' : ' put away.'))) {
      document.querySelector(`[data-action=inspect][data-index="${i}"]`)?.focus({preventScroll:true});
    }
  };
  modal(item.name, body, label ? confirm : null, label);
  const buttons = dialog.querySelectorAll('.comparison button');
  const studies = dialog.querySelectorAll('.studies > div');
  const submit = dialog.querySelector('[type=submit]');
  buttons.forEach((button, index) => {
    button.onclick = () => {
      buttons.forEach((b, j) => {
        b.setAttribute('aria-pressed', String(j === index));
        studies[j].setAttribute('aria-hidden', String(j !== index));
      });
      // Only offer a purchase or switch while the new choice is visible.
      if (submit && !used) submit.disabled = index === 0;
    };
  });
}

function moveMonth(direction) {
  const first = new Date((selectedMonth ?? dayKey().slice(0, 7)) + '-01T12:00:00');
  first.setMonth(first.getMonth() + direction);
  selectedMonth = direction ? dayKey(first).slice(0, 7) : undefined;
  const panel = $('.month');
  panel.innerHTML = monthView(state, selectedMonth ?? dayKey().slice(0, 7));
  const control = panel.querySelector(`[data-index="${direction}"]:enabled`) || panel.querySelector('.today');
  control?.focus({preventScroll:true});
}

function showDay(key) {
  const day = monthCalendar(state.logs, key.slice(0, 7)).find(d => d.key === key);
  if (!day || key > dayKey()) return;
  modal(dateLabel(key), dailyRecord(state, day));
}

const actions = {
  timer: showTimer, startTimer, toggleTimer: () => toggleTimer(), reviewTimer: () => toggleTimer(true), discardTimer,
  dismiss: () => { notice.textContent = ''; },
  log: (_, button) => logSession(button.dataset.day),
  day: (_, button) => showDay(button.dataset.day), month: moveMonth,
  milestones: i => modal(TYPES[i] + ' milestones', milestoneRecord(state, TYPES[i])),
  goal: showGoal, goals: () => editProject(false, true),
  settings, copyGoals, nextStep: editStep, clearStep,
  weekly: (_, button) => planWeek(button.dataset.start || undefined, dialog.contains(button)),
  reviewWeek: (_, button) => showWeek(button.dataset.start),
  reflect: (_, button) => reflect(button.dataset.start),
  new: () => editProject(true), edit: () => editProject(false), projects: manuscripts,
  close: () => dialog.close(), finish: finishProject, book: i => showBook(i), session: showSession,
  stage: i => showPlant(STAGES[i]),
  flowers: i => modal('Goal flowers', flowerRecord(state, i)),
  visitor: i => {
    const v = garden(state).visitors[i];
    modal(v.name, visitorRecord(state,v));
  },
  inspect: inspectItem,
  endpaper: i => modal('Garden endpapers', bookGarden(state,i)),
  cover: () => modal('Journal cover', journalCover(state.gardenKit.choices.cover) +
    '<a class="link" href="#garden/cabinet/cover">Choose a cover ' + icon('arrow',16) + '</a>'),
  export: download, import: () => $('#import').click(),
  switch: i => {
    const next = structuredClone(state);
    selectProject(next, next.projects[i].id);
    if (commit(next)) location.hash = 'home';
  }
};

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (button && !button.disabled) actions[button.dataset.action](Number(button.dataset.index), button);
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
  selectedMonth = undefined;
  if (notice.querySelector('.imprint')) notice.textContent = '';
  render();
  main.focus({preventScroll: true});
  window.scrollTo(0, 0);
});
window.addEventListener('storage', event => {
  if (event.key === KEY || event.key === null) notify('Your journal changed in another tab. Reload to see the latest version.');
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && renderedDay !== dayKey() && !dialog.open) render();
  else if (state) displayTimer(current(state));
});
load();
