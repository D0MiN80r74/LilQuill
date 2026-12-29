// Draw the four journal stamps. Run node tools/flowers.mjs to rebuild the SVGs.
import {writeFileSync} from 'node:fs';

const leaf = `<g id="leaf">
  <path fill="#8c995f" stroke="#425638" d="M0 0Q4-8 3-17L5-16Q5-23 16-26L15-27Q20-30 34-31Q29-27 27-21L29-22Q26-12 17-10L19-9Q5-6 0 0Z"/>
  <path fill="#4f693e" d="M0 0Q3-4 12-12Q21-18 34-31Q25-17 17-10L19-9Q5-6 0 0"/>
  <path fill="none" stroke="#ded694" stroke-width=".75" d="M2-2Q24-19 31-29M12-11l-2-8M17-15l-1-8M21-19l1-6M10-8l7-3M18-15l6-2"/>
</g>`;
const foliage = `<g stroke-width=".65">
  <path fill="none" stroke="#4c623d" stroke-width="2.5" d="M61 54Q64 83 47 117"/>
  <path fill="none" stroke="#9da271" d="M61 57Q64 83 48 117"/>
  <use href="#leaf" transform="translate(61 70) rotate(132) scale(1.32 1.21)"/>
  <use href="#leaf" transform="translate(52 105) rotate(12) scale(1.35 1)"/>
  <use href="#leaf" transform="translate(58 90) scale(-1.13 1.06) rotate(19)"/>
  <use href="#leaf" transform="translate(37 43) scale(-.91 .96) rotate(-8)"/>
  <use href="#leaf" transform="translate(73 56) rotate(-3) scale(1.26 1.03)"/>
</g>`;

const petals = {
  rose: `<path stroke="#974c4e" d="M0 5C-10 1-27-19-24-33C-22-42-13-47-5-46Q0-42 3-46C12-51 27-38 25-29Q21-11 0 5Z"/>
    <path fill="#fff6d8" opacity=".56" d="M0-2C-11-6-22-30-19-40Q-13-47-5-45Q3-39 7-46Q16-46 21-35Q9-30 0-2"/>
    <path fill="#b4324a" opacity=".63" d="M-18-28Q-8-16-4-12L-8-23L-2-14L0-34L2-15L10-27L6-14L17-24L4-2L-3-2Z"/>
    <path fill="none" stroke="#ae3845" opacity=".48" d="M2-5Q0-14 10-39M-4-10Q-13-24-14-37M-1-12L-6-40M4-8Q14-20 19-32"/>`,
  cornflower: `<path stroke="#374780" d="M-2 1Q-1-13-8-25L-15-34L-10-33L-11-42L-6-38L-5-48L0-42L5-50L6-39L11-43L8-34L15-37L10-28Q3-18 2 2Z"/>
    <path fill="#b6caf4" d="M-10-39L-6-35L-5-47L0-41L5-48L2-25L-2-34L-3-25Z"/>
    <path fill="#37469c" d="M-8-30Q-1-18 0-36L4-23L10-33L3-17L2-1H-2Z"/>
    <path fill="none" stroke="#344581" d="M-3-19L-6-34M2-14Q1-23 5-39M0-25L-3-40"/>`,
  calendula: `<path stroke="#ae5921" d="M-2 0C-6-15-12-41-4-46Q0-44 3-48C12-44 7-20 2 0Z"/>
    <path fill="#ffe484" d="M-4-45Q1-42 3-47Q6-45 6-36L1-23L1-37L-2-26Z"/>
    <path fill="#ce551b" opacity=".68" d="M-2-1L-6-31L-1-20L2-28L2-18L6-26L2-1Z"/>
    <path fill="none" stroke="#a94418" d="M2-9L4-39M-1-16L-3-40"/>`,
  violet: `<path stroke="#583b77" d="M0 4C-13-5-39-26-19-41Q-9-50 0-46C11-50 29-42 24-25Q21-12 0 4Z"/>
    <path fill="#e1b8e4" opacity=".65" d="M-1-3Q-28-27-17-42Q-9-47 0-45C11-50 26-37 23-29Q9-27-1-3Z"/>
    <path fill="#50316e" d="M0 1C-10-10-20-23-13-25L-6-22L-4-31L1-26L9-32C24-24 14-14 0 1Z"/>
    <path fill="#f4efd6" d="M0 0Q-13-17-9-17Q-5-14-3-15L0-21L3-12L9-17Q11-11 0 0"/>
    <path fill="none" stroke="#573472" stroke-width="1.2" d="M0-5L1-20M0-5L-7-17M3-8L8-18"/>`
};

function ring(count, angle, size, colors) {
  return Array.from({length:count}, (_, i) => {
    const turn = angle + i * 360 / count + [2,-1,3,-2,0][i%5];
    const length = (size * [1,.96,1.04,.92][i%4]).toFixed(2);
    return `<use href="#petal" fill="${colors[i%colors.length]}" transform="rotate(${turn.toFixed(1)}) scale(${size} ${length})"/>`;
  }).join('\n');
}

function seeds(count, radius, color) {
  return Array.from({length:count}, (_, i) =>
    `<circle transform="rotate(${(i*360/count).toFixed(1)})" cy="-${radius - i%3/2}" r="${1.5+i%2/2}" fill="${color}"/>`
  ).join('');
}

const stamps = {
  rose: ring(5, -22, 1, ['#d87880','#d36d78','#f09a9f','#f2a098','#e58587']) +
    ring(5, 6, .69, ['#f08c98','#f4aaa4','#d27783']),
  cornflower: ring(11, 6, 1, ['#5c74b3','#668dde','#4970b9']) +
    ring(10, 19, .72, ['#4766ab','#456cb3','#738bb9']),
  calendula: ring(19, 2, 1, ['#e78722','#e99323','#f4b026']) +
    ring(15, 9, .78, ['#ec9b28','#e47d19','#ffb720']) +
    ring(10, 4, .54, ['#db731a','#f5a20d']),
  violet: ring(5, 32, 1, ['#754b92','#9773bc','#8e64ae','#ab80cb','#734398'])
};

for (const [name, flower] of Object.entries(stamps)) {
  const blue = name === 'cornflower';
  const heart = name === 'violet' ? '<circle r="5" fill="#f5b834" stroke="#75451a"/>' :
    `<g stroke-width=".6" stroke="${blue ? '#30275a' : '#843f1a'}">
      <circle r="12" fill="${blue ? '#272956' : '#773827'}"/>
      ${seeds(21, 13, blue ? '#6659a5' : '#e8a629')}
      ${seeds(16, 9, blue ? '#dbc7e3' : '#ffce59')}
      ${seeds(9, 5, blue ? '#59448c' : '#b4601f')}
    </g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke-linejoin="round">
  <defs>${leaf}<g id="petal" stroke-width=".65">${petals[name]}</g></defs>
  ${foliage}
  <g transform="translate(60 54) rotate(-9)">${flower}${heart}</g>
</svg>\n`;
  writeFileSync(`assets/${name}-stamp.svg`, svg);
}
