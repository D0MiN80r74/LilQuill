import {icon} from './icons.js?v=4';
import {escape} from './format.js';
import {guide} from './word-guide.js';

const parts = {n: 'Noun', a: 'Adjective', v: 'Verb', r: 'Adverb'};
const sections = new Map();
let lastSearch;
let recent = [];

export function normalize(query) {
  return query.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[’‘]/g, "'").replace(/[–—]/g, '-').replace(/\s+/g, ' ')
    .replace(/^[“"']+|[”"'.?!,;:]+$/g, '');
}

async function section(letter) {
  if (sections.has(letter)) return sections.get(letter);
  // Requests contain a letter only. The query and saved list stay in the browser.
  const response = await fetch(`./assets/words/${letter}.json`);
  if (!response.ok) throw Error('Dictionary unavailable');
  const data = await response.json();
  if (sections.size >= 4) sections.delete(sections.keys().next().value);
  sections.set(letter, data);
  return data;
}

function roots(word) {
  const candidates = [];
  const endings = [
    [/ies$/, 'y'], [/ied$/, 'y'], [/s$/, ''], [/es$/, ''],
    [/ing$|ed$/, ''], [/ing$|ed$/, 'e'], [/(.)\1(?:ing|ed)$/, '$1'],
    [/er$|est$/, ''], [/er$|est$/, 'e']
  ];
  for (const [ending, replacement] of endings) {
    const root = word.replace(ending, replacement);
    if (root !== word && root.length > 1) candidates.push(root);
  }
  return candidates;
}

// One missing, extra or changed letter, or a transposed pair.
function closeMatch(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.slice(i + Number(a.length > b.length)) === b.slice(i + Number(b.length > a.length));
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i+1] && a[i+1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

export async function lookup(query) {
  const word = normalize(query);
  if (!/^[a-z][a-z '-]{0,49}$/.test(word)) return {word, suggestions: []};
  const data = await section(word[0]);
  const exact = Object.hasOwn(data.words, word) || Object.hasOwn(guide, word);
  const irregular = Object.hasOwn(data.forms, word) ? data.forms[word] : [];
  const base = irregular[0] ?? roots(word).find(w => Object.hasOwn(data.words, w));
  const term = exact ? word : base;
  if (term) {
    const entry = term[0] === word[0] ? data : await section(term[0]);
    return {word, term, senses: entry.words[term] ?? [], base: exact ? base : null};
  }
  const matches = [], prefixes = [];
  for (const candidate of Object.keys(data.words)) {
    if (word.length >= 3 && closeMatch(candidate, word)) matches.push(candidate);
    if (candidate.startsWith(word)) prefixes.push(candidate);
  }
  prefixes.sort((a, b) => a.length - b.length);
  return {word, suggestions: [...new Set([...matches, ...prefixes])].slice(0, 6)};
}

const jump = word => `<button type="button" class="jump" data-lookup="${escape(word)}">${escape(word)}</button>`;

function bookmark(word, saved) {
  const label = escape(word);
  const chosen = saved.includes(word);
  const save = chosen ? 'Remove from saved words' : 'Save';
  return `<button class="icon" type="button" data-save="${label}" aria-label="${save} ${label}" title="${save} ${label}" aria-pressed="${chosen}">${icon('bookmark', 17)}</button>`;
}

function choice(word, saved, gloss = '') {
  const label = escape(word);
  return `<li class="choice">
    <button class="word" type="button" data-lookup="${label}" title="Explore ${label}">
      <span>${label}</span>${gloss ? `<small>${escape(gloss)}</small>` : ''}
    </button>
    <button class="icon" type="button" data-copy="${label}" aria-label="Copy ${label}" title="Copy ${label}">${icon('copy', 17)}</button>
    ${bookmark(word, saved)}
  </li>`;
}

function shelf(saved) {
  return `<section class="shelf">
    <h2 tabindex="-1">Saved words</h2>${saved.length ?
      `<ul>${saved.map(w => choice(w, saved)).join('')}</ul>` :
      `<img src="./assets/notebook.webp" alt=""><p>Use the bookmark beside a word to keep it here for later.</p>`}
    ${recent.length ? `<h3>Recent searches</h3><div class="suggestions">${recent.map(jump).join('')}</div>` : ''}
    <small>English · <a href="./assets/words/LICENSE.txt" target="_blank" rel="noopener">WordNet 3.1</a></small>
  </section>`;
}

function start() {
  return `<div class="discover"><h2>Explore a word</h2><ul>${Object.keys(guide).slice(0, 6).map(word =>
    `<li><button type="button" data-lookup="${word}"><span>${word}</span>
    <small>${guide[word][1]}</small>${icon('arrow', 17)}</button></li>`).join('')}</ul></div>`;
}

function results(entry, saved, filter = '') {
  if (!entry) return start();
  const {word, term, senses, base, suggestions} = entry;
  if (!term) return `<h2>No match for “${escape(word)}”</h2>
    ${suggestions.length ? `<p>Did you mean</p><div class="suggestions">${suggestions.map(jump).join('')}</div>` :
      '<p>Try a different spelling, a shorter phrase or the base form of an English word.</p>'}`;
  const featured = Object.hasOwn(guide, term) ? guide[term] : null;
  const options = [...new Set([featured?.[0], ...senses.map(s => s[0])].filter(Boolean))];
  const visible = pos => !filter || pos === filter;
  const meanings = senses.filter(([pos]) => visible(pos));
  const preview = featured && visible(featured[0]) ? 1 : 2;
  const sense = ([pos, meaning, same, related, opposite]) => {
    const group = (label, terms) => terms.length ? `<h4>${label}</h4>
      <ul class="choices">${terms.map(w => choice(w, saved)).join('')}</ul>` : '';
    return `<section class="sense"><small>${parts[pos]}</small><h3>${escape(meaning)}</h3>
      ${group('Synonyms', same)}${group(pos === 'a' ? 'Similar words' : 'More specific words', related)}
      ${opposite.length ? `<div class="related">Opposite ${opposite.map(jump).join('')}</div>` : ''}
    </section>`;
  };
  return `<div class="row result-title"><div class="headword"><h2>${escape(term)}</h2>${bookmark(term, saved)}</div>
    ${options.length > 1 ? `<select aria-label="Part of speech"><option value="">All meanings</option>
      ${options.map(pos => `<option value="${pos}" ${filter === pos ? 'selected' : ''}>${parts[pos]}</option>`).join('')}</select>` : ''}
    </div>
    ${word !== term ? `<p>Showing the base form of “${escape(word)}”.</p>` : ''}
    ${base ? `<div class="related">See also ${jump(base)}</div>` : ''}
    ${featured && visible(featured[0]) ? `<section class="sense">
      <small>${parts[featured[0]]} · Writer’s guide</small><h3>${featured[1]}</h3>
      <ul class="choices">${Object.entries(featured[2]).map(([w, note]) => choice(w, saved, note)).join('')}</ul>
    </section>` : ''}
    ${meanings.slice(0, preview).map(sense).join('')}
    ${meanings.length > preview ? `<details><summary>More meanings of “${escape(term)}” (${meanings.length - preview})</summary>
      ${meanings.slice(preview).map(sense).join('')}</details>` : ''}`;
}

export function thesaurus(s) {
  const saved = s.savedWords ?? [];
  return `<div class="lexicon">
    <div class="page-title"><div class="row"><h1>Thesaurus</h1>
      <button type="button" class="link jump-shelf" ${saved.length ? '' : 'hidden'}>${icon('bookmark', 16)}Saved</button>
      </div>
      <form class="lookup" role="search">
        <input type="search" maxlength="50" placeholder="Search a word or phrase" aria-label="Search the thesaurus" autocomplete="off" required value="${escape(lastSearch?.word)}">
        <button class="primary" aria-label="Search">${icon('research', 21)}<span>Search</span></button>
      </form>
    </div>
    <div class="dictionary"><section class="matches" aria-label="Word results">
      <div class="sr" role="status"></div>
      <div class="entries">${results(lastSearch, saved)}</div>
    </section>
    <aside>${shelf(saved)}</aside></div>
  </div>`;
}

export function bindThesaurus(main, saved, save, notify) {
  const root = main.querySelector('.lexicon');
  const input = root.querySelector('input');
  const entries = root.querySelector('.entries');
  const status = root.querySelector('[role=status]');
  const aside = root.querySelector('aside');
  const shortcut = root.querySelector('.jump-shelf');
  shortcut.onclick = () => {
    aside.querySelector('h2').focus();
    aside.scrollIntoView({block: 'start'});
  };
  let request = 0;
  let timer;

  async function search(value, submitted) {
    clearTimeout(timer);
    if (!root.isConnected) return;
    const id = ++request;
    input.value = value;
    const query = normalize(value);
    if (!query) {
      lastSearch = null;
      entries.innerHTML = start();
      status.textContent = '';
      return;
    }
    if (submitted) {
      input.blur();
      window.scrollTo(0, 0);
      entries.innerHTML = '<p>Looking up your word…</p>';
    }
    try {
      const result = await lookup(query);
      if (!root.isConnected || id !== request) return;
      lastSearch = result;
      if (submitted && result.term) {
        recent = [query, ...recent.filter(w => w !== query)].slice(0, 5);
        aside.innerHTML = shelf(saved);
      }
      entries.innerHTML = results(result, saved);
      status.textContent = result.term ? `Results for ${result.term}` : 'No match. Check the spelling.';
    } catch {
      if (id === request) {
        entries.innerHTML = '<h2>Couldn’t load this section</h2><p>Check your connection and search again.</p>';
        status.textContent = 'Dictionary unavailable. Try again.';
      }
    }
  }

  root.querySelector('form').onsubmit = event => {
    event.preventDefault();
    search(input.value, true);
  };
  input.oninput = () => {
    request++;
    clearTimeout(timer);
    if (!input.value.trim()) search('', false);
    else timer = setTimeout(() => search(input.value, false), 350);
  };
  entries.onchange = event => {
    if (event.target.matches('select')) {
      entries.innerHTML = results(lastSearch, saved, event.target.value);
      entries.querySelector('select').focus({preventScroll: true});
    }
  };
  root.onclick = async event => {
    const button = event.target.closest('button');
    if (!button) return;
    const {lookup: term, copy, save: word} = button.dataset;
    if (term) search(term, true);
    if (copy) {
      try {
        await navigator.clipboard.writeText(copy);
        notify(`Copied “${copy}”`);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(button.parentElement.querySelector('.word span'));
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        notify('Word selected. Use your device’s Copy command.');
      }
    }
    if (word) {
      const remove = saved.includes(word);
      const next = remove ? saved.filter(w => w !== word) : [word, ...saved];
      if (!save(next)) return;
      saved = next;
      const fromAside = aside.contains(button);
      const buttons = [...entries.querySelectorAll('[data-save]')];
      const index = buttons.indexOf(button);
      for (const item of buttons) {
        if (item.dataset.save === word) item.outerHTML = bookmark(word, saved);
      }
      shortcut.hidden = !saved.length;
      aside.innerHTML = shelf(saved);
      const target = fromAside ? aside.querySelector('[data-save]') : entries.querySelectorAll('[data-save]')[index];
      (target || input).focus({preventScroll: true});
      notify(remove ? `Removed “${word}”` : `Saved “${word}”`);
    }
  };
}
