import {TYPES, dayKey, validDay, weekReport, weekStart} from './model.js?v=20';
import {escape, minutes, num, percent, words} from './format.js?v=15';
import {stamp} from './activity.js?v=20';
import {icon} from './icons.js?v=18';
import {sessionStep} from './planning.js?v=20';
import {clockText} from './stopwatch.js?v=20';

// Both the preview and the saved entry use the increase for this manuscript.
// No total or speculative reward is written into session history.
export function sessionAmount(type, amount, mode, previous) {
  const value = Number(amount);
  const writing = type === 'Writing';
  if (writing && mode !== undefined && mode !== 'added' && mode !== 'total') return null;
  const n = writing && mode === 'total' ? value - previous : value;
  if (!TYPES.includes(type) || !Number.isSafeInteger(value) || n < 1 ||
      n > (writing ? 100000 : 1440) || (writing && !Number.isSafeInteger(previous + n))) return null;
  return n;
}

export function sessionFields(project, initialType, initialDate, timer) {
  const method = timer?.wordMode ?? project.wordMode;
  const choices = `<fieldset class="types"><legend class="sr">Activity</legend>${TYPES.map(type =>
    `<label><input type="radio" name="type" value="${type}" ${type === initialType ? 'checked' : ''}>
      <span>${stamp(type)}${type}</span></label>`).join('')}</fieldset>`;
  return `<div class="session-entry">
    <p class="subtitle">${escape(project.title)}${timer ? ' · Paused at ' + clockText(timer) : ''}</p>
    ${timer ? `<label>Activity for this session<select name="type">${TYPES.map(type =>
      `<option ${type === initialType ? 'selected' : ''}>${type}</option>`).join('')}</select></label>` : choices}
    <div class="amount-label">
      <label id="unit" for="amount">Words added</label>
      <div class="word-method" hidden>
        <select aria-label="Word count method" name="wordMode">
          <option value="added">Words added</option>
          <option value="total" ${method === 'total' ? 'selected' : ''}>Manuscript total</option>
        </select>${icon('down',15)}
      </div>
      <button type="button" class="link" hidden data-action="startTimer">Start timer</button>
    </div>
    <input name="amount" id="amount" type="number" min="1" step="1" inputmode="numeric" required autofocus
      aria-describedby="session-preview">
    <p role="status" id="session-preview"></p>
    <div class="session-meta">
      <label>Session date<input name="date" type="date" required max="${dayKey()}" value="${initialDate}"></label>
      <label class="writing-time">Minutes <small>(optional)</small><input name="writingMinutes" type="number" step="1" min="1" max="1440" inputmode="numeric"></label>
    </div>
    <label class="session-note">Note <small>(optional)</small><textarea name="note" rows="1" maxlength="1000">${escape(timer?.note)}</textarea></label>
    ${sessionStep(project,initialType)}
  </div>`;
}

function preview(type, amount, mode, data, project, week) {
  const n = sessionAmount(type, amount, mode, data.Writing);
  const writing = type === 'Writing';
  const total = writing && mode === 'total';
  if (amount && n === null) {
    if (total && Number(amount) <= data.Writing) return `Enter a total above ${num(data.Writing)} to add words.`;
    return writing ? 'Add 1 to 100,000 whole words.' : 'Enter 1 to 1,440 whole minutes.';
  }
  const value = data[type] + (n ?? 0);
  if (writing) {
    if (total && !n) return `Current total · ${words(data.Writing)}`;
    const label = total ? '+' + words(n) + ' from ' + num(data.Writing) : num(value) + ' of ' + words(project.goal);
    return label + ' · ' + percent(100 * value / project.goal);
  }
  const goal = project.timeGoals?.[type];
  if (goal) return `${minutes(value)} of ${minutes(goal)} · ${percent(100 * value / goal)}`;
  if (week?.targets[type]) {
    const period = week.start === weekStart() ? 'this week' : 'that week';
    return `${minutes(week.data[type] + (n ?? 0))} of ${minutes(week.targets[type])} ${period}`;
  }
  return minutes(value) + ' on this draft';
}

export function bindSession(form, state, project, data, timer) {
  const {amount, wordMode, writingMinutes, note, date, step, stepType, stepDay, done} = form.elements;
  const start = form.querySelector('[data-action=startTimer]');
  const unit = form.querySelector('#unit');
  const hint = form.querySelector('#session-preview');
  const drafts = new Map();
  let type = form.elements.type.value;
  let mode = wordMode.value;
  let week, reportDay;
  const timerMinutes = timer && timer.elapsedMs >= 60000 && timer.elapsedMs <= 86400000
    ? Math.round(timer.elapsedMs / 60000) : '';
  if (type === 'Writing') writingMinutes.value = timerMinutes;
  else amount.value = timerMinutes;

  function refresh() {
    if (!timer) {
      start.hidden = !!(project.timer || date.value !== dayKey() || amount.value || writingMinutes.value ||
        done?.checked || step.value.trim() || stepDay.value || drafts.size);
    }
    if (reportDay !== date.value) {
      reportDay = date.value;
      week = state.weeklyPlans && validDay(reportDay) ? weekReport(state,reportDay) : null;
    }
    const line = preview(type,amount.value,mode,data,project,week);
    if (hint.textContent !== line) hint.textContent = line;
  }

  function configure() {
    const writing = type === 'Writing';
    const canChoose = writing && data.Writing > 0;
    wordMode.disabled = !canChoose;
    wordMode.parentElement.hidden = !canChoose;
    unit.hidden = canChoose;
    unit.textContent = writing ? 'Words added' : 'Minutes spent ' +
      (type === 'Research' ? 'researching' : type.toLowerCase());
    amount.setAttribute('aria-label',canChoose ? wordMode.selectedOptions[0].text : unit.textContent);
    const offset = canChoose && mode === 'total' ? data.Writing : 0;
    amount.min = offset + 1;
    amount.max = offset + (writing ? 100000 : 1440);
    writingMinutes.parentElement.hidden = !writing;
    writingMinutes.disabled = !writing;
    if (!step.value.trim() && !stepDay.value) stepType.value = type;
    note.placeholder = {
      Writing:'Where did you leave off?', Editing:'Which passage did you refine?',
      Planning:'What did you decide?', Research:'What did you discover?'
    }[type];
    refresh();
  }

  // Keep the user's input while they switch activity. Only a stopwatch
  // duration follows them between activities, never the word count.
  const key = () => type === 'Writing' ? mode : timer ? 'timed' : type;
  function changeUnit() {
    if (amount.value) drafts.set(key(),amount.value);
    else drafts.delete(key());
    if (timer && type === 'Writing') drafts.set('timed',writingMinutes.value);
    type = form.elements.type.value;
    mode = wordMode.value;
    if (timer && type === 'Writing') writingMinutes.value = drafts.get('timed') ?? '';
    amount.value = drafts.get(key()) ?? '';
    drafts.delete(key());
    configure();
  }
  form.querySelector(timer ? 'select[name=type]' : '.types').onchange = changeUnit;
  wordMode.onchange = changeUnit;
  const nextStep = form.querySelector('.session-step details');
  if (done) done.onchange = () => {
    nextStep.hidden = !done.checked;
    if (done.checked) nextStep.scrollIntoView({block:'nearest'});
  };
  nextStep.ontoggle = () => {
    if (nextStep.open && form.isConnected) nextStep.scrollIntoView({block:'nearest'});
  };
  form.oninput = refresh;
  amount.onpaste = event => {
    if (type !== 'Writing') return;
    const pasted = event.clipboardData?.getData('text').trim();
    if (!/^\d{1,3}([, \u00a0\u202f])\d{3}(?:\1\d{3})*$/.test(pasted)) return;
    event.preventDefault();
    amount.value = pasted.replace(/\D/g,'');
    refresh();
  };
  configure();
}
