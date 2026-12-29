import {families} from './writer-words.js?v=8';
import {guide} from './word-guide.js?v=8';

export const parts = {n:'Noun', a:'Adjective', v:'Verb', r:'Adverb'};
const sections = new Map();
const own = (object, key) => object && Object.hasOwn(object, key) ? object[key] : undefined;

export function normalize(query) {
  return query.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[’‘]/g, "'").replace(/[–—‑]/g, '-').replace(/\s+/g, ' ')
    .replace(/^[“"']+|[”"'.?!,;:]+$/g, '').trim();
}

// Only ever request a static initial or the shared tense table. Store pending
// loads as well so that typing several letters shares a single request.
function load(folder, key) {
  const url = `./assets/${folder}/${key}.json`;
  if (sections.has(url)) return sections.get(url);
  const request = fetch(url).then(response => {
    if (!response.ok) throw Error('Dictionary unavailable');
    return response.json();
  }).catch(() => {
    if (sections.get(url) === request) sections.delete(url);
    return null;
  });
  if (sections.size >= 9) sections.delete(sections.keys().next().value);
  sections.set(url, request);
  return request;
}

async function section(letter) {
  const [primary, extra] = await Promise.all([load('words',letter), load('wiktionary',letter)]);
  return {primary, extra, partial:!primary || !extra};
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

function suggestions(word, data) {
  const matches = [], prefixes = [];
  const terms = new Set([...families.keys(), ...Object.keys(guide),
    ...Object.keys(data.primary?.words ?? {}), ...Object.keys(data.extra?.words ?? {})]);
  for (const candidate of terms) {
    if (word.length >= 3 && closeMatch(candidate, word)) matches.push(candidate);
    else if (candidate.startsWith(word)) prefixes.push(candidate);
  }
  prefixes.sort((a, b) => a.length - b.length);
  return [...matches, ...prefixes].slice(0, 6);
}

const exists = (key, data) => families.has(key) || own(guide,key)
  || own(data.primary?.words,key) || own(data.extra?.words,key);

function meanings(term, data, allowed, verbs, shape) {
  const use = part => !allowed || allowed.has(part);
  const senses = [];
  const add = (pos, meaning, same, kind, related = [], opposite = [], notes) => {
    if (use(pos)) senses.push({term, pos, meaning, same, kind, related, opposite, notes});
  };
  for (const [pos, meaning, members, primary] of families.get(term) ?? []) {
    if (!use(pos)) continue;
    // Match the verb form only where the source actually attests it.
    const matched = shape && pos === 'v' ? members.map(w => own(verbs,w)?.[shape]).filter(Boolean) : [];
    const inflected = matched.length >= 2;
    add(pos, meaning, inflected ? matched : members, inflected ? 'inflected' : 'near');
    const group = senses.at(-1);
    group.primary = primary;
    if (inflected) {
      group.shape = shape;
      const notes = own(guide,term);
      if (notes?.[0] === 'v') {
        group.notes = Object.fromEntries(members.flatMap(w => {
          const note = own(notes[2],w);
          return note && own(verbs,w)?.[shape] ? [[verbs[w][shape],note]] : [];
        }));
      }
    }
  }
  const featured = own(guide,term);
  if (featured) {
    const [pos, meaning, notes] = featured;
    add(pos, meaning, Object.keys(notes), 'guide', [], [], notes);
  }
  // Keep each definition intact. A hyponym, an opposite and a synonym are
  // different relationships, even when a sense has only one of them.
  for (const [pos, meaning, same, related, opposite] of own(data.primary?.words,term) ?? []) {
    add(pos, meaning, same, 'wordnet', related, opposite);
  }
  for (const [pos, meaning, same] of own(data.extra?.words,term) ?? []) {
    add(pos, meaning, same, 'wiktionary');
  }
  return senses;
}

function rank(s, exact) {
  // Put common editorial senses first. A rich supplemental sense should
  // also be visible when WordNet provides only a related word or opposite.
  if (s.kind === 'inflected') return s.primary ? 0 : 1;
  const offset = exact && s.term !== exact ? 10 : 0;
  if (s.kind === 'near') return offset + (s.primary ? 0 : 2);
  if (s.kind === 'guide') return offset + 1;
  if (s.kind === 'wiktionary') return offset + (s.same.length >= 3 ? 5 : 8);
  if (s.same.length) return offset + 4;
  return offset + (s.related.length ? 6 : 9);
}

export async function lookup(query) {
  const word = normalize(query);
  if (!/^[a-z][a-z '-]{0,49}$/.test(word)) return {word, suggestions:[]};
  let key = word;
  let data = await section(key[0]);
  if (word.startsWith('to ') && /^[a-z]/.test(word.slice(3)) && !exists(word,data)) {
    key = word.slice(3);
    data = await section(key[0]);
  }
  if (!exists(key,data) && /[ -]/.test(key)) {
    const alternate = key.includes('-') ? key.replaceAll('-', ' ') : key.replaceAll(' ', '-');
    if (exists(alternate, data)) key = alternate;
  }
  const exact = exists(key,data) ? key : null;
  const forms = new Map();
  for (const [root, pos] of own(data.extra?.forms,key) ?? []) {
    if (!forms.has(root)) forms.set(root, new Set());
    forms.get(root).add(pos);
  }
  // Some British -ise spellings have their own headwords but no table.
  if (!forms.size && /is(?:ed|ing|es)$/.test(key)) {
    const root = key.replace(/is(?:ed|ing|es)$/, 'ise');
    if (exists(root,data)) forms.set(root,new Set(['v']));
  }
  if (!forms.size) {
    for (const root of own(data.primary?.forms,key) ?? []) {
      if (!exact || root === 'be') forms.set(root,root === 'be' ? new Set(['v']) : null);
    }
  }
  const senses = exact ? meanings(key,data) : [];
  const bases = [];
  let partial = data.partial;
  for (const [root, allowed] of forms) {
    if (root === key) continue;
    const other = root[0] === key[0] ? data : await section(root[0]);
    partial ||= other.partial;
    const verbs = allowed?.has('v') && families.has(root) ?
      (await load('wiktionary','verbs'))?.verbs : null;
    const shape = ['past','pp','ing','s'].find(tag => own(verbs,root)?.[tag] === key);
    const additions = meanings(root,other,allowed,verbs,shape);
    if (additions.length) {
      bases.push(root);
      // Comparatives with established senses (better, less) retain their own
      // alternatives. Offer the positive degree as a link, not a replacement.
      senses.push(...additions.filter(s => !exact || (s.pos !== 'a' && s.pos !== 'r')
        || !senses.some(otherSense => otherSense.term === exact && otherSense.pos === s.pos)));
    }
  }
  if (!senses.length) {
    if (!data.primary && !data.extra) throw Error('Dictionary unavailable');
    return {word, partial, suggestions:suggestions(word,data)};
  }
  const term = exact || bases[0];
  const seen = new Set();
  const ordered = [];
  for (const s of senses.sort((a,b) => rank(a,exact) - rank(b,exact))) {
    // Collapse repeated lists without merging words across senses.
    const clean = list => [...new Set(list)].filter(w => w !== word && w !== s.term);
    s.same = clean(s.same);
    s.related = clean(s.related);
    s.opposite = clean(s.opposite);
    if (!s.same.length && !s.related.length && !s.opposite.length) continue;
    const id = JSON.stringify([s.pos,s.term,s.meaning.toLowerCase(),s.same,s.related,s.opposite]);
    if (seen.has(id)) continue;
    seen.add(id);
    ordered.push(s);
  }
  if (!ordered.length) return {word, partial, suggestions:bases};
  // Keep the tone notes among the first visible groups for common searches.
  const guideIndex = ordered.findIndex(s => s.kind === 'guide' && s.term === term);
  if (guideIndex > 2) ordered.splice(2,0,...ordered.splice(guideIndex,1));
  return {word, term, partial, senses:ordered, bases:bases.filter(w=>w!==term)};
}
