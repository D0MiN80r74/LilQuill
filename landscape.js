import {visibleVisitors, GOAL_FLOWERS, goalFlowerName, itemFor, planted, SEED_SLOTS} from './cultivation.js?v=17';
import {escape} from './format.js?v=15';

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

// Centre, baseline, width, height and lean. Keep the tall spires behind
// visitors and give the low clusters their own strip of ground.
const beds = {
  front:{
    daisy:[51,7,15,17,5], harebell:[83,9,15,21,9], strawberry:[22,8,16,17,-6],
    buttercup:[66,6,14,16,-5], clover:[37,5,14,16,-5], snowdrop:[10,10,12,18,-9]
  },
  back:{
    foxglove:[85,14,27,64,4], lace:[57,13,24,75,-3],
    primrose:[13,14,17,44,-4], delphinium:[19,14,23,70,-6]
  }
};

function border(goals, flowers, bed) {
  return GOAL_FLOWERS.slice(0,goals).map(({image}, i) => {
    if (!bed[image]) return '';
    const [centre, bottom, width, height, tilt] = bed[image];
    const rounds = Math.floor((goals - i - 1) / GOAL_FLOWERS.length);
    const scale = 1 + (bed === beds.front ? .32 : .14) * (1 - .6 ** rounds);
    return layer(flowers[i], centre - width*scale/2, bottom, width*scale, height*scale, tilt, 'goal-flower');
  }).join('');
}

export function plantNames(p) {
  return ['Wild rose', p.Editing && 'Cornflower', p.Planning && 'Calendula', p.Research && 'Violet',
    p.Research >= 600 && 'Maidenhair fern', p.books && 'California poppy',
    p.Writing >= 100000 && 'Cherry', ...planted(p.choices).map(id => itemFor(id).name)].filter(Boolean);
}

export function landscape(p) {
  const {Writing:w, Editing:e, Planning:plan, Research:r, books, choices, goals = 0} = p;
  const here = visibleVisitors(p);
  const flowers = p.version === 1 ? GOAL_FLOWERS.slice(0,goals).map(f => f.image) : p.flowers;
  const has = key => here.some(v => v.image === key);
  const pieces = [];
  const put = (...args) => pieces.push(layer(...args));
  const mixed = !!(e || plan || r || books || planted(choices).length);
  const mature = w >= 10000;
  const size = (n, goal) => Math.min(1, Math.sqrt(n / goal));

  if (w >= 100000) put('cherry', 51, 62, 49, 39, 0);
  if (plan || e >= 180 || w >= 1000) put('oats', 5, 14, 30, plan ? 49 : 36, -9);
  if (plan >= 60) put('oats', 62, 15, 34, 54, 11, 'mirror');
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
  if (w >= 5000 || e >= 300 || r >= 600) put('fern', 5, 10, 31, 32, -9);
  const base = pieces.length;
  if (r) {
    const q = size(r, 600);
    put('violet', 26, 8, 22 + 11*q, 20 + 10*q, -4);
    if (r >= 1200 && !choices.seed) put('violet', 6, 10, 18, 18, -6, 'mirror');
  }
  if (books) put('poppy', 60, 10, 26, 30, 8);
  // Leave the right-hand patch of moss for visiting birds and animals.
  // The first planting retains the position in early garden prints.
  const positions = [[9,9,25,29,-5], [31,11,23,32,3], [53,9,21,27,4]];
  const tall = p.version === 2 && goals >= 5;
  const flights = tall ? [[7,93,-21],[28,47,18],[84,85,-13]] :
    [[5,40,-21],[41,43,18],[66,36,-13]];
  SEED_SLOTS.forEach((key, i) => {
    const id = choices[key];
    if (!id) return;
    put(id, ...positions[i], 'planted-seed');
    if (p.companions?.includes(id)) {
      const [x,y,tilt] = flights[i];
      put(itemFor(id).companion.image, x,y,12,12,tilt,'hovering companion');
    }
  });

  // Once the tall central flowers arrive, leave the gaps above them for
  // flying visitors. Preserve the placement in earlier editions of books.
  const hover = (key, x, y, side, tilt) => {
    if (!has(key)) return;
    if (tall) {
      x = Math.round(65 - side / 2);
      y = Math.round(92 - side / 2);
    }
    put(key, x, y, side, side, tilt, 'hovering');
  };
  const beeX = mature ? (has('hummingbird') ? 8 : 34) : (mixed ? 45 : 64);
  if (has('bee')) put('bee', tall ? 29 : beeX, tall ? 89 : mature ? 83 : 68, 10, 10, 6, 'hovering');
  hover('blue', 61, 78, 15, 16);
  hover('moth', 80, 68, 14, 18);
  hover('dragonfly', 60, 76, 20, -14);
  hover('brimstone', 63, 78, 16, 16);
  hover('admiral', 63, 77, 17, 14);
  if (has('ladybird')) put('ladybird', 49, 18, 5, 5, -15);
  if (has('robin')) put('robin', tall ? 74 : 79, tall ? 16 : 11, 20, 20);
  if (has('goldfinch')) put('goldfinch', 2, 31, 17, 18);
  if (has('hummingbird')) put('hummingbird', tall ? 20 : 37, tall ? 83 : 75, 22, 22, 0, 'hovering');
  if (has('honeybee')) {
    put('honeybee', 12, 54, 8, 8, -13);
    put('honeybee', 78, 50, 7, 7, 8, 'mirror');
    put('honeybee', 87, 61, 6, 6, 18);
  }
  if (has('snail')) put('snail', 37, 12, 13, 13);
  if (has('wren')) put('wren', choices.seed ? 73 : 2, tall ? 18 : 14, 20, 20);
  if (has('mouse')) put('mouse', 75, tall ? 17 : 13, 20, 20);
  if (has('bluetit')) put('bluetit', 75, 13, 23, 23);
  if (has('hedgehog')) put('hedgehog', choices.seed ? 73 : 2, tall ? 16 : 12, 24, 24, 0, choices.seed ? 'mirror' : '');
  if (has('owl')) put('owl', 75, 14, 24, 26);
  if (has('firefly')) {
    for (const [x,y] of [[9,40],[57,49],[89,33]]) put('firefly', x, y, 4.3, 4.3, 0, 'flicker');
  }
  const description = [...plantNames(p), ...flowers.map(goalFlowerName),
    ...(p.companions ?? []).map(id => itemFor(id).companion.name),
    ...here.map(v => v.name)].join(', ');
  // The centre opens up at the edges as taller species arrive.
  const inset = `${goals >= 5 ? 7 : 0}% ${goals >= 2 ? 10 : 0}% 0 ${goals >= 7 ? 11 : 0}%`;
  return `<span class="landscape" aria-label="${escape(description)}" role="img">
    <span class="planting">
      ${border(goals, flowers, beds.back)}
      <span class="canopy" style="inset:${inset}">${pieces.slice(0,base).join('')}</span>
      ${layer('moss', 0, 0, 100, 31)}
      <span class="canopy" style="inset:${inset}">${pieces.slice(base).join('')}</span>
    </span>${border(goals, flowers, beds.front)}
  </span>`;
}
