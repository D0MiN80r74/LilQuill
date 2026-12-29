// Hand-drawn 24-unit stroke icons. Labels live on the controls.
const line = {
  research: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
  thesaurus: 'M11 19H4Q2 19 2 17V5Q2 3 4 3H18V8M6 3V16M2 17Q2 15 4 15H9M19 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 17l4 4',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5M12 7v.5',
  bookmark: 'M5 3H19V21L12 16L5 21Z',
  copy: 'M9 8H21V21H9ZM5 16H3V3H15V4',
  home: 'M3 10 12 2.8 21 10V20Q21 21 20 21H15V14H9V21H4Q3 21 3 20Z',
  journal: 'M12 6Q7 3 2 4.5V19Q7 17.5 12 20Q17 17.5 22 19V4.5Q17 3 12 6V20',
  garden: 'M12 21Q13 12 6 10M12 16C2 17 2 9 2 7Q11.5 6 12 16ZM12 14Q12 10 17 7M13 11C12 3 19 3 22 2Q22 12 13 11Z',
  library: 'M3 3H7V21H3ZM10 4V21M13 5 17 4 22 20 18 21Z',
  leaf: 'M4 17C1 8 11 6 20 3Q22 21 7.5 19M3 21Q6 15 14.5 10',
  settings: 'M9.6 2.5H14.4L15.1 5.1 16.7 6 19.3 5.4 21.7 9.5 19.9 11.4V13L21.6 15 19.1 19 16.6 18.3 15 19.1 14.4 21.5H9.6L9 19 7.4 18.2 4.9 18.9 2.5 14.9 4.1 13V11L2.5 9.2 4.9 5.1 7.4 5.9 9 5.1ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  edit: 'M4 16.2 16.9 3.3Q18.2 2 19.5 3.3L21 4.8Q22.2 6 20.9 7.3L8 20.2 2.8 21.4ZM14.5 5.7 18.5 9.7',
  plus: 'M12 4V20M4 12H20',
  arrow: 'M3 12H21M14 5 21 12 14 19',
  right: 'M9 5 16 12 9 19',
  down: 'M5 9 12 16 19 9',
  close: 'M5 5 19 19M5 19 19 5',
  check: 'M3 12 9 18 21 5',
  writing: 'M3 21 17 7M7 17C3 9 16 3 21 2Q21 9 18 12L14 13 16.5 14Q12 19 7 17Z',
  editing: 'M3 21H21M4 15 16.5 2.5 21 7 8.5 19H4ZM14 5 18.5 9.5',
  planning: 'M9 17C9 13 5 13 5 8.8A7 7 0 1 1 19 8.8C19 13 15 13 15 17ZM10 21H14',
  download: 'M12 2V16M6 10 12 16 18 10M3 16V21H21V16',
  upload: 'M12 16V2M6 8 12 2 18 8M3 16V21H21V16',
  lock: 'M5 10H19V21H5ZM8 10V7A4 4 0 1 1 16 7V10M12 14V17',
  calendar: 'M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21',
  book: 'M6 3H20V21H6C3 21 3 17 6 17H20M4 19V5Q4 3 6 3M8 3V17'
};

export function icon(name, size = 20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${line[name]}"/></svg>`;
}

export const divider = `<div class="divider" aria-hidden="true">
  <svg width="68" height="26" viewBox="-34 -13 68 26" fill="currentColor">
    <path id="sprig" d="M-1 2Q-16 4-26-3Q-13 3-1 1M-8 2Q-8-4-16-7Q-15 0-8 2M-16 1Q-23 0-29 6Q-20 7-16 1M-21-1Q-25-8-33-7Q-30-1-21-1M-5 3Q-10 3-15 9Q-6 9-5 3"/>
    <use href="#sprig" transform="scale(-1 1)"/><path d="M0 2Q-4-4 0-10Q4-4 0 2"/>
  </svg>
</div>`;
