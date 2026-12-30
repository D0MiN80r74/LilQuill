import {icon} from './icons.js?v=18';
import {escape} from './format.js?v=15';
import {guide} from './word-guide.js?v=8';
import {lookup, normalize, parts} from './lexicon.js?v=10';

let lastSearch;
let reading = {};
let recent = [];
const trail = [];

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

function shelf(saved, filter = '') {
  return `<section class="shelf">
    <h2 tabindex="-1">Saved words</h2>${saved.length ?
      `${saved.length >= 6 || filter ? `<input type="search" aria-label="Filter saved words" placeholder="Filter saved words"
        autocomplete="off" value="${escape(filter)}"><p class="filter-status" role="status"></p>` : ''}
      <ul>${saved.map(w => choice(w, saved)).join('')}</ul>` :
      `<img src="./assets/notebook.webp" alt=""><p>Use the bookmark beside a word to keep it here for later.</p>`}
    ${recent.length ? `<h3>Recent searches</h3><div class="suggestions">${recent.map(jump).join('')}</div>` : ''}
    <small>English · <a href="./assets/words/LICENSE.txt" target="_blank" rel="noopener">WordNet 3.1</a> · <a href="./assets/wiktionary/LICENSE.txt" target="_blank" rel="noopener">Wiktionary</a></small>
  </section>`;
}

function start() {
  const samples = ['said quietly','walked slowly','very tired','smell of rain'];
  return `<div class="phrase-samples"><h2>Try a phrase</h2>
    <div>${samples.map(word => `<button type="button" data-lookup="${word}">${word}${icon('arrow', 16)}</button>`).join('')}</div></div>
    <div class="discover"><h2>Explore a word</h2><ul>${Object.keys(guide).slice(0, 6).map(word =>
    `<li><button type="button" data-lookup="${word}"><span>${word}</span>
    <small>${guide[word][1]}</small>${icon('arrow', 17)}</button></li>`).join('')}</ul></div>`;
}

function results(entry, saved, {filter = '', selected = '', expanded = false} = {}) {
  if (!entry) return start();
  const {word, term, senses, bases, suggestions, hints} = entry;
  const back = trail.length ? `<button type="button" class="link" data-return>${icon('arrow', 16)}Back to “${escape(trail.at(-1).entry.word)}”</button>` : '';
  const warning = entry.partial ? '<p role="status">Some dictionary entries couldn’t load. Search again to retry.</p>' : '';
  if (!term) {
    const individual = word.includes(' ') ? [...new Set(word.split(' '))].filter(w =>
      /^[a-z][a-z'-]+$/.test(w) && !/^(the|and|to|of|in|an|for|on|at|very|with)$/.test(w)) : [];
    const links = suggestions.length ? suggestions : individual;
    return `${back}${warning}<h2>No match for “${escape(word)}”</h2>
      ${links.length ? `<p>${suggestions.length ? 'Did you mean' : 'Explore individual words'}</p>
        <div class="suggestions">${links.map(jump).join('')}</div>` :
        '<p>Try a different spelling, a shorter phrase or the base form of an English word.</p>'}`;
  }

  const options = [...new Set(senses.map(s => s.pos))];
  const meanings = senses.filter(s => !filter || s.pos === filter);
  const active = selected === '' ? meanings : [meanings[Number(selected)]];
  const preview = 3;
  const count = new Set(meanings.flatMap(s => [...s.same,...s.base])).size;
  const overview = count > 1 ? count + ' alternatives · ' : '';
  const shapes = {s:'Third person singular', ing:'Present participle', past:'Past tense', pp:'Past participle'};
  const sense = ({term: head, pos, meaning, kind, same, base, related, opposite, notes, shape, example}) => {
    const group = (label, terms) => terms.length ? `${label ? `<h4>${label}</h4>` : ''}
      <ul class="choices">${terms.map(w => choice(w, saved, notes?.[w])).join('')}</ul>` : '';
    const category = {near:'Near synonyms', guide:'Writer’s guide', inflected:shapes[shape],
      phrase:shapes[shape] || 'Phrasebook', similar:'Wiktionary', wordnet:'WordNet', wiktionary:'Wiktionary'}[kind];
    const label = kind === 'similar' ? 'Similar words' : ['wordnet','wiktionary'].includes(kind) ? 'Synonyms' : '';
    const name = label && shape ? label+' · '+shapes[shape] : label;
    return `<section class="sense" data-kind="${kind}"><small>${parts[pos]} · ${escape(category)}${head !== term ? ' · '+escape(head) : ''}</small>
      <h3>${escape(meaning)}</h3>
      ${example ? `<p class="example">${escape(example).replace(/\[([^\]]+)\]/g,'<strong>$1</strong>')}</p>` : ''}
      ${group(name, same)}${group('Base form', base)}
      ${group(pos === 'a' ? 'Similar words' : 'More specific words', related)}
      ${opposite.length ? `<div class="related">Opposite ${opposite.map(jump).join('')}</div>` : ''}
    </section>`;
  };
  return `${back}<div class="row result-title"><div class="headword"><h2>${escape(term)}</h2>${bookmark(term, saved)}</div>
    ${options.length > 1 ? `<select class="part" aria-label="Part of speech"><option value="">All types</option>
      ${options.map(pos => `<option value="${pos}" ${filter === pos ? 'selected' : ''}>${parts[pos]}</option>`).join('')}</select>` : ''}
    </div>
    ${warning}
    ${word !== term ? `<p class="root-note">Showing results for “${escape(word)}” under “${escape(term)}”.</p>` : ''}
    ${bases.length || hints.length ? `<div class="related">See also ${[...bases,...hints].map(jump).join('')}</div>` : ''}
    ${meanings.length > 1 ? `<select class="meaning" aria-label="Choose a meaning">
      <option value="">${overview}Browse ${meanings.length} groups</option>
      ${meanings.map((s,i) => `<option value="${i}" ${String(i) === selected ? 'selected' : ''}>${parts[s.pos]} · ${escape(s.meaning)}</option>`).join('')}
    </select>` : ''}
    ${active.slice(0, preview).map(sense).join('')}
    ${active.length > preview ? `<details ${expanded ? 'open' : ''}><summary>More groups for “${escape(term)}” (${active.length - preview})</summary>
      ${active.slice(preview).map(sense).join('')}</details>` : ''}`;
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
      <div class="entries">${results(lastSearch, saved, reading)}</div>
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
  function filterShelf() {
    const field = aside.querySelector('input');
    if (!field) return;
    const query = normalize(field.value);
    let count = 0;
    for (const row of aside.querySelectorAll('li')) {
      row.hidden = !normalize(row.querySelector('[data-lookup]').dataset.lookup).includes(query);
      if (!row.hidden) count++;
    }
    aside.querySelector('.filter-status').textContent = !query ? '' :
      count ? `${count} of ${saved.length} saved` : 'No saved words match.';
  }
  function refreshShelf() {
    aside.innerHTML = shelf(saved, aside.querySelector('input')?.value);
    filterShelf();
  }
  aside.oninput = filterShelf;
  entries.addEventListener('toggle', event => {
    if (entries.contains(event.target) && root.isConnected) reading.expanded = event.target.open;
  }, true);
  shortcut.onclick = () => {
    aside.querySelector('h2').focus();
    aside.scrollIntoView({block: 'start'});
  };
  let request = 0;
  let timer;

  async function search(value, submitted, from) {
    clearTimeout(timer);
    if (!root.isConnected) return;
    const id = ++request;
    if (lastSearch && from && entries.contains(from)) {
      trail.push({
        entry:lastSearch, reading, scroll:window.scrollY,
        index:[...entries.querySelectorAll('[data-lookup]')].indexOf(from)
      });
      if (trail.length > 10) trail.shift();
    } else trail.length = 0;
    input.value = value;
    const query = normalize(value);
    if (!query) {
      lastSearch = null;
      reading = {};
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
      reading = {};
      if (submitted && result.term) {
        recent = [query, ...recent.filter(w => w !== query)].slice(0, 5);
        refreshShelf();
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
      const picking = event.target.matches('.meaning');
      const pos = entries.querySelector('.part')?.value ?? '';
      reading = {filter:pos, selected:picking ? event.target.value : ''};
      entries.innerHTML = results(lastSearch, saved, reading);
      entries.querySelector(picking ? '.meaning' : '.part').focus({preventScroll: true});
      status.textContent = entries.querySelector('.sense h3')?.textContent || '';
    }
  };
  root.onclick = async event => {
    const button = event.target.closest('button');
    if (!button) return;
    const {lookup: term, copy, save: word} = button.dataset;
    if (term) search(term, true, button);
    if (button.hasAttribute('data-return')) {
      clearTimeout(timer);
      request++;
      const {entry, reading:previous, scroll, index} = trail.pop();
      lastSearch = entry;
      reading = previous;
      input.value = entry.word;
      entries.innerHTML = results(entry, saved, reading);
      entries.querySelectorAll('[data-lookup]')[index]?.focus({preventScroll:true});
      window.scrollTo(0, scroll);
      status.textContent = `Back to ${entry.word}`;
    }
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
      refreshShelf();
      const target = fromAside ? aside.querySelector('li:not([hidden]) [data-save]') ?? aside.querySelector('input')
        : entries.querySelectorAll('[data-save]')[index];
      (target || input).focus({preventScroll: true});
      notify(remove ? `Removed “${word}”` : `Saved “${word}”`);
    }
  };
}
