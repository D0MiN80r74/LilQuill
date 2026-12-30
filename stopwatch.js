import {elapsed} from './model.js?v=17';
import {escape} from './format.js?v=15';
import {stamp} from './activity.js?v=18';
import {icon} from './icons.js?v=18';

export function clockText(timer) {
  const seconds = Math.floor(elapsed(timer) / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, '0')).join(':');
}

let interval;
export function displayTimer(project) {
  const slot = document.querySelector('#timing');
  const timer = project.timer;
  clearInterval(interval);
  slot.replaceChildren();
  if (!timer) return;
  const paused = timer.startedAt === null;
  slot.innerHTML = `<button type="button" class="link" data-action="timer">
    ${icon(timer.type.toLowerCase(),17)} ${timer.type} timer${paused ? ' paused' : ''}
    <span data-clock>${clockText(timer)}</span> ${icon('right',15)}</button>`;
  if (paused || document.hidden) return;
  interval = setInterval(() => {
    const text = clockText(timer);
    for (const el of document.querySelectorAll('[data-clock]')) el.textContent = text;
  }, 1000);
}

export function timerView(project) {
  const timer = project.timer;
  const paused = timer.startedAt === null;
  return `<div class="stopwatch">
    <p>${escape(project.title)}</p>
    ${stamp(timer.type)}
    <div role="timer" data-clock>${clockText(timer)}</div>
    <p>${paused ? 'Paused' : 'Timing continues if you close this window.'}</p>
    <button type="button" class="secondary" data-action="toggleTimer">${paused ? 'Resume' : 'Pause'} timer</button>
    <button type="button" class="primary" data-action="reviewTimer">Review session</button>
    <button type="button" class="link" data-action="discardTimer">Discard timer</button>
  </div>`;
}
