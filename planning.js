import {TYPES, current, draftPace, weekReport, weekStart} from './model.js?v=15';
import {dayButton, stamp} from './activity.js?v=15';
import {escape, num, words, minutes} from './format.js?v=15';
import {icon} from './icons.js?v=4';

const measure = (type, value) => type === 'Writing' ? words(value) : minutes(value);
const pluralDays = n => n === 1 ? '1 day' : n + ' days';
const actionLink = (key, text, start = '') =>
  `<button class="plain" type="button" data-action="${key}" data-start="${start}">${text}</button>`;

function range({days}) {
  const from = days[0].date, to = days[6].date;
  const label = (date, year) => date.toLocaleDateString('en-GB', {
    day:'numeric', month:'short', year:year ? 'numeric' : undefined
  });
  return label(from, from.getFullYear() !== to.getFullYear())+' – '+label(to,true);
}

export function dayOptions(value) {
  return [0,1,2,3,4,5,6,7].map(n =>
    `<option value="${n}" ${n === value ? 'selected' : ''}>${n || 'No day goal'}</option>`).join('');
}

function weekLabel({active, targetDays, targets}) {
  if (!targetDays) return active || Object.keys(targets).length ? pluralDays(active) : 'Open week';
  return active > targetDays ? pluralDays(active)+' · '+targetDays+' planned' : active+' of '+pluralDays(targetDays);
}

function dayProgress(report) {
  const met = report.targetDays && report.active >= report.targetDays;
  return weekLabel(report) + (met ? ' '+icon('check',16)+'<span class="sr">Day goal met</span>' : '');
}

function weekRows({data, targets}, includeAll = false) {
  const types = TYPES.filter(type => includeAll || targets[type]);
  if (!types.length) return '';
  return `<ul class="weekly-list">${types.map(type => {
    const n = data[type], target = targets[type];
    const duration = target ? (type === 'Writing' ? num(n) : minutes(n))+' of '+measure(type,target) : measure(type,n);
    return `<li>${stamp(type)}<div>
      <div class="row"><span>${type}</span><strong>${duration}${target && n >= target ?
        ' '+icon('check',16)+'<span class="sr">Goal met</span>' : ''}</strong></div>
      ${target ? `<progress max="${target}" value="${Math.min(n,target)}" aria-label="Weekly ${type.toLowerCase()} goal"
        aria-valuetext="${duration}"></progress>` : ''}
    </div></li>`;
  }).join('')}</ul>`;
}

export function thisWeek(s) {
  const report = weekReport(s);
  const {days, plan, targets, data, start} = report;
  const summary = TYPES.filter(type => !targets[type] && data[type]).map(type =>
    type === 'Writing' ? words(data[type]) : minutes(data[type])+' '+type.toLowerCase());
  const caption = summary.length ? summary.map(item => `<span>${item}</span>`).join(' · ') :
    Object.keys(targets).length || plan.focus ? '' : 'Writing, editing, planning and research all count.';
  return `<section class="week">
    <div class="row"><h2>This week</h2>
      <span class="week-count">${dayProgress(report)}</span>
    </div>
    ${s.projects.length > 1 || s.books.length ? '<small>All manuscripts</small>' : ''}
    <ol class="days">${days.map(day => `<li>${dayButton(day, true)}</li>`).join('')}</ol>
    ${plan.focus ? `<p class="intention">${escape(plan.focus)}</p>` : ''}
    ${weekRows(report)}
    ${caption ? `<p class="week-note">${caption}</p>` : ''}
    <div class="row week-tools">
      ${actionLink('weekly',icon('calendar',16)+(plan.days === undefined ? 'Plan this week' : 'Edit week'))}
      ${actionLink('reviewWeek','Weekly review'+icon('arrow',16),start)}
    </div>
  </section>`;
}

export function planFields(report, canCopy) {
  const {plan, targetDays, targets, start} = report;
  return `<p class="range">${range(report)} · All manuscripts</p>
    <label>One thing to focus on <small>(optional)</small>
      <input name="focus" maxlength="180" placeholder="Find the ending for chapter three" value="${escape(plan.focus)}">
    </label>
    <div class="row plan-heading"><h3>Weekly goals</h3>
      ${canCopy ? actionLink('copyGoals','Use this week’s goals',start) : ''}</div>
    <p class="plan-hint">Pick any that feel useful. Blank goals stay open.</p>
    <div class="plan-fields">
      <label>Active days<select name="weekly">${dayOptions(targetDays)}</select></label>
      ${TYPES.map(type => `<label>${stamp(type)} ${type}
        <span><input type="number" inputmode="numeric" name="${type}" min="1" step="1"
          max="${type === 'Writing' ? Number.MAX_SAFE_INTEGER : 10080}" placeholder="—" value="${targets[type] ?? ''}">
          ${type === 'Writing' ? 'words' : 'min'}</span>
      </label>`).join('')}
    </div>
    <p class="plan-hint">Each active day counts once. These goals apply only to the dates above. Leave them open for a quieter week.</p>
    <div class="sr" role="status"></div>`;
}

export function paceNote(project, count) {
  const pace = draftPace(project, count);
  if (!pace) return '';
  const date = new Date(project.draftBy+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  if (pace.past) return `<p class="pace">Draft date · ${date}. Pick a new date whenever you’re ready.</p>`;
  if (pace.days === 1) return '<p class="pace">Your draft date is today. You can move it whenever you like.</p>';
  const amount = words(pace.perWeek);
  const rhythm = pace.days > 7 ? 'About '+amount+' per week' : amount+' over '+pluralDays(pace.days);
  return `<p class="pace">${rhythm} to reach your goal by ${date}.</p>`;
}

export function writingStats(data) {
  if (!data.writingMinutes) return '';
  const rate = Math.round(data.timedWords * 60 / data.writingMinutes);
  return `<p class="writing-pace">Writing time · ${minutes(data.writingMinutes)}<br>
    ${words(rate)} per hour in sessions with a duration</p>`;
}

export function reviewPanel(s, report) {
  const {start, plan, data, entries} = report;
  const today = weekStart(), next = weekStart(today,1);
  const finished = entries.filter(entry => entry.completedStep);
  const titles = new Map([...s.projects.map(p => [p.id,p.title]), ...s.books.map(b => [b.projectId,b.title])]);
  const nav = (n, label) => `<button class="icon" type="button" data-action="reviewWeek" aria-label="${label}"
    data-start="${weekStart(start,n)}" ${n === 1 && start >= next ? 'disabled' : ''}>${icon('right',17)}</button>`;
  return `<div class="week-review">
    <div class="row dates">
      ${nav(-1,'Previous week')}<strong>${range(report)}</strong>${nav(1,'Next week')}
    </div>
    <p class="week-headline">${start > today ? 'Next week' : dayProgress(report)+' · '+data.sessions+
      (data.sessions === 1 ? ' session' : ' sessions')} · All manuscripts</p>
    ${plan.focus ? `<p class="intention">${escape(plan.focus)}</p>` : ''}
    ${weekRows(report,true)}
    ${writingStats(data)}
    ${finished.length ? `<h3>Steps finished</h3><ul class="finished">${finished.map(log =>
      `<li>${icon('check',17)}<div>${escape(log.completedStep.text)}<small>${escape(titles.get(log.projectId))}</small></div></li>`
    ).join('')}</ul>` : ''}
    ${!data.sessions && start <= today ? '<p>There’s room here for a first session or a quiet week.</p>' : ''}
    ${plan.reflection ? `<h3>A note to keep</h3><p class="note">${escape(plan.reflection)}</p>` : ''}
    <div class="week-links">
      ${start <= today ? actionLink('reflect',icon('journal',16)+(plan.reflection ? 'Edit reflection' : 'Add reflection'),start) : ''}
      ${start >= today ? actionLink('weekly',icon('edit',16)+(plan.days !== undefined ? 'Edit plan' :
        start > today ? 'Plan next week' : 'Plan this week'),start) : ''}
      ${start === today ? actionLink('weekly',(s.weeklyPlans?.[next]?.days !== undefined ? 'Edit next week' : 'Plan next week')+icon('arrow',16),next) : ''}
      ${start !== today ? actionLink('reviewWeek','This week',today) : ''}
    </div></div>`;
}

export function reflectionFields(report) {
  return `<p>${range(report)} · All manuscripts</p>
    <label>What would you like to remember?
      <textarea rows="5" name="reflection" maxlength="1000" autofocus placeholder="A line I liked, a problem I solved, or something to try…">${escape(report.plan.reflection)}</textarea>
    </label>`;
}

export function nextStepButton(s) {
  const step = current(s).nextStep;
  const day = step?.plannedDay;
  const planned = day ? new Date(day+'T12:00:00').toLocaleDateString('en-GB',
    {day:'numeric', month:'short', year:day.slice(0,4) === String(new Date().getFullYear()) ? undefined : 'numeric'}) : '';
  return step ? `<button class="step-note" type="button" data-action="nextStep">
    ${icon('bookmark',18)}<span><small>Next step · ${step.type}${day ? ` · <time datetime="${day}">${planned}</time>` : ''}</small>${escape(step.text)}</span>${icon('edit',16)}</button>` :
    `<button class="plain add-step" type="button" data-action="nextStep">${icon('bookmark',16)}Set next step</button>`;
}

export function stepFields(step, type = 'Writing') {
  return `<label>Where will you pick up?<input name="step" maxlength="180" value="${escape(step?.text)}"
      placeholder="Check the ferry timetable"></label>
    <div class="session-meta step-fields">
      <label>Activity<select name="stepType">${TYPES.map(key =>
        `<option ${key === (step?.type ?? type) ? 'selected' : ''}>${key}</option>`).join('')}</select></label>
      <label>Pick up on <small>(optional)</small><input type="date" name="stepDay" max="9999-12-31" value="${step?.plannedDay ?? ''}"></label>
    </div>`;
}

export function sessionStep(project, type) {
  const step = project.nextStep;
  return `<div class="session-step">
    ${step ? `<label class="option"><input type="checkbox" name="done">
      <span>Step finished <em>${escape(step.text)}</em></span></label>` : ''}
    <details ${step ? 'hidden' : ''}><summary>Leave a next step <small>(optional)</small></summary>
      ${stepFields(null,type)}
    </details></div>`;
}
