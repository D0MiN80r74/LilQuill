import {discoveries, itemFor} from './cultivation.js?v=7';
import {escape} from './format.js';

export function art(key) {
  const folder = ['rose','hips','bloom','butterfly','lavender','poppy','forget'].includes(key) ? '' : 'garden/';
  return `./assets/${folder}${key}.webp`;
}

// Coordinates are percentages of one botanical plate. A footprint shared
// by the shorter plants keeps independent combinations rooted on the moss.
function layer(key, left, bottom, width, height, tilt = 0, extra = '') {
  return `<img alt="" class="piece ${key} ${extra}" src="${art(key)}"
    style="left:${left}%;bottom:${bottom}%;width:${width}%;height:${height}%;rotate:${tilt}deg">`;
}

function horizon(setting) {
  if (!setting) return '';
  const hills = '<path d="M0 79 10 72 15 73 27 65 34 67 49 58 63 67 71 65 78 61 95 74 100 74V82H0Z"/>';
  const shore = `<path d="M0 73 7 70 17 71 23 74 32 76 40 76 52 78 69 75 82 72 94 71 100 69V79H0Z"/>
    <path d="M0 81h100M4 83h42m6 0h43M8 85h80M16 87h56" stroke="currentColor" stroke-width=".3"/>`;
  const trees = Array.from({length:20}, (_, i) => {
    const size = .5 + (i*7 % 9) / 10;
    return `<path transform="translate(${2+i*5} 85) scale(${size})" d="M0-30L-3-21L-1-22L-5-14L-2-15L-6-7L-1-9L-.3 0H.3L1-9L6-7L2-15L5-14L1-22L3-21Z"/>`;
  }).join('');
  return `<svg class="horizon" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
    <g opacity=".45">${hills}</g>${setting === 'water' ? shore : trees}</svg>`;
}

export function plantNames(p) {
  return ['Wild rose', p.Editing && 'Cornflower', p.Planning && 'Calendula', p.Research && 'Violet',
    p.Research >= 600 && 'Maidenhair fern', p.books && 'California poppy',
    p.Writing >= 100000 && 'Cherry', itemFor(p.choices.seed)?.name].filter(Boolean);
}

export function landscape(p) {
  const {Writing:w, Editing:e, Planning:plan, Research:r, books, choices} = p;
  const {visitors} = discoveries(p);
  const here = visitors.filter(v => v.earned && (v.kind !== 'evening' || p.night));
  const has = key => here.some(v => v.image === key);
  const pieces = [];
  const put = (...args) => pieces.push(layer(...args));
  const mixed = !!(e || plan || r || books || choices.seed);
  const mature = w >= 10000;
  const size = (n, goal) => Math.min(1, Math.sqrt(n / goal));

  pieces.push(horizon(choices.setting));
  if (w >= 100000) put('cherry', 51, 62, 49, 39, 0);
  if (plan || e >= 180 || w >= 1000) put('oats', 5, 14, 30, plan ? 49 : 36, -9);
  if (plan >= 60 || choices.setting === 'water') put('oats', 62, 15, 34, 54, 11, 'mirror');
  if (r >= 600) put('fern', 63, 12, 37, 45, 7, 'mirror');
  if (mature) {
    // Continue the woody branch down to the root behind the understory.
    pieces.push(`<svg class="cane" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <g transform="translate(${mixed ? 45 : 57} 69)">
        <path d="M-.85 0 Q-2 4 -6 8.5 Q-9 12 -9.6 19 H-6.8 Q-7 13 -4.6 9.3 Q0 4 .8 0Z" fill="#795135"/>
        <path d="M-.45 .4 Q-1 3 -5.5 9 Q-8 12 -8.7 18 M-6 10 Q-1 6 3 7" fill="none" stroke="#bc9463" stroke-width=".38"/>
        <path d="M3 7 Q5 3 10 6 Q7.5 9.5 3 7 M.6 7 Q1 3.5 6 2 Q5 6 1 7" fill="#79813b"/>
        <path d="M3 7 9 6.1 M.9 7 5.3 2.9" stroke="#bdb572" stroke-width=".22"/>
      </g>
    </svg>`);
    put('dogrose', mixed ? 3 : 15, 29, 53, 62);
  } else {
    const h = (mixed ? 67 : 81) + size(w, 10000) * (mixed ? 15 : 4);
    if (w >= 5000) put('butterfly', mixed ? 15 : 31, 12, h * .51, h, -6);
    else put('rose', mixed ? 18 : 37, 12, h * .44, h, -12);
  }
  if (w >= 25000) put('hips', 13, 13, 27, 57, -17);
  if (e) {
    const q = size(e, 2400);
    const width = 28 + 21*q;
    put('cornflower', 69 - width/2, 14, width, 39 + 32*q, 5);
    if (e >= 3000) put('cornflower', 39, 12, 23, 39, -10, 'mirror');
  }
  if (plan) {
    const q = size(plan, 900);
    put('calendula', e ? 36 : 50, 12, 25 + 10*q, 31 + 17*q, -4);
    if (plan >= 1800) put('calendula', 68, 13, 19, 24, 8, 'mirror');
  }
  if (w >= 5000 || e >= 300 || r >= 600 || choices.setting === 'woodland') put('fern', 5, 10, 31, 32, -9);
  put('moss', 0, 0, 100, 31);
  if (r) {
    const q = size(r, 600);
    put('violet', 26, 8, 22 + 11*q, 20 + 10*q, -4);
    if (r >= 1200 && !choices.seed) put('violet', 6, 10, 18, 18, -6, 'mirror');
  }
  if (books) put('poppy', 60, 10, 26, 30, 8);
  if (choices.seed) put(choices.seed, 9, 9, 25, 29, -5);

  if (has('bee')) put('bee', mature ? (has('hummingbird') ? 8 : 34) : (mixed ? 45 : 64), mature ? 83 : 68, 10, 10, 6, 'hovering');
  if (has('blue')) put('blue', 61, 78, 15, 15, 16, 'hovering');
  if (has('ladybird')) put('ladybird', 49, 18, 5, 5, -15);
  if (has('robin')) put('robin', 79, 11, 20, 20);
  if (has('goldfinch')) put('goldfinch', 2, 31, 17, 18);
  if (has('hummingbird')) put('hummingbird', 37, 75, 22, 22, 0, 'hovering');
  if (has('honeybee')) {
    put('honeybee', 12, 54, 8, 8, -13);
    put('honeybee', 78, 50, 7, 7, 8, 'mirror');
    put('honeybee', 87, 61, 6, 6, 18);
  }
  if (has('moth')) put('moth', 80, 68, 14, 14, 18, 'hovering');
  if (has('firefly')) {
    for (const [x,y] of [[9,40],[57,49],[89,33]]) put('firefly', x, y, 4.3, 4.3, 0, 'flicker');
  }
  const description = [...plantNames(p), ...here.map(v => v.name)].join(', ');
  return `<span class="landscape ${choices.palette ?? ''}" aria-label="${escape(description)}" role="img">${pieces.join('')}</span>`;
}
