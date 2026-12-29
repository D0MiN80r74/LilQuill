import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {families} from '../writer-words.js';
import {guide} from '../word-guide.js';
import {lookup, normalize} from '../lexicon.js';

const json = async file => JSON.parse(await readFile(file, 'utf8'));
const requests = [];
let unavailable;
globalThis.fetch = async url => {
  requests.push(url);
  return {ok: url !== unavailable, json: () => json(url)};
};

test('all new dictionary entries have attributed, typed alternatives and searchable roots', async () => {
  const index = new Map();
  const forms = [];
  const add = (term, pos) => {
    if (!index.has(term)) index.set(term,new Set());
    index.get(term).add(pos);
  };
  for (const [word, groups] of families) {
    for (const [pos, gloss, alternatives] of groups) {
      assert.ok(gloss && alternatives.length >= 2 && !alternatives.includes(word), word);
      assert.equal(new Set(alternatives).size, alternatives.length, word);
      add(word,pos);
    }
  }
  for (const [word,[pos]] of Object.entries(guide)) add(word,pos);
  let links = 0;
  const endpoints = [];
  for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
    const original = await json('assets/words/'+letter+'.json');
    const extra = await json('assets/wiktionary/'+letter+'.json');
    assert.match(extra.attribution,/CC BY-SA 4.0/);
    for (const [word, entries] of Object.entries(original.words)) {
      for (const [pos] of entries) add(word,pos);
    }
    for (const [word, entries] of Object.entries(extra.words)) {
      assert.equal(word[0],letter);
      for (const [pos, meaning, same] of entries) {
        assert.ok(['n','v','a','r'].includes(pos) && meaning && same.length, word);
        assert.ok(!same.includes(word),word);
        assert.equal(same.length,new Set(same).size,word);
        links += same.length;
        add(word,pos);
        for (const other of same) endpoints.push([other,pos]);
      }
    }
    for (const [form, roots] of Object.entries(extra.forms)) {
      assert.equal(form[0],letter);
      for (const [root] of roots) assert.notEqual(root,form);
      forms.push(...roots);
    }
  }
  for (const [term,pos] of [...forms,...endpoints]) assert.ok(index.get(term)?.has(pos),term+' '+pos);
  assert.ok(index.size >= 136000 && links >= 120000 && forms.length >= 100000);
});

test('editorial groups distinguish meanings, including directional choices', async () => {
  const tired = await lookup('tired');
  assert.ok(tired.senses.some(s => s.same.includes('exhausted') && !s.same.includes('stale')));
  assert.ok(tired.senses.some(s => s.same.includes('overused') && !s.same.includes('exhausted')));
  const look = (await lookup('look')).senses[0].same;
  assert.ok(look.includes('glance') && look.includes('stare'));
  for (const [a,b] of [['glance','stare'],['stare','glance']]) {
    assert.ok(!(await lookup(a)).senses.some(s=>s.same.includes(b)));
  }
  assert.ok((await lookup('better')).senses[0].same.includes('superior'));
  assert.ok((await lookup('wistful')).senses.some(s=>s.kind==='wiktionary' && s.same.includes('desirous')));
  assert.ok((await lookup('ephemeral')).senses.some(s=>s.same.includes('fleeting')));
});

test('inflected verbs retain tense and coexist with exact meanings', async () => {
  for (const [query, root, substitute] of [
    ['staring','stare','gazing'], ['walked','walk','strolled'], ['wrote','write','composed'],
    ['ran','run','sprinted'], ['cried','cry','wept'], ['crying','cry','sobbing'],
    ['whispers','whisper','murmurs'], ['saw','see','noticed'], ['looked','look','glanced']
  ]) {
    const entry = await lookup(query);
    assert.ok(entry.senses.some(s=>s.kind==='inflected' && s.term===root && s.same.includes(substitute)),query);
    for (const s of entry.senses) assert.ok(!s.same.includes(query));
  }
  const saw = await lookup('saw');
  assert.ok(saw.senses.some(s=>s.pos==='n' && s.term==='saw'));
  assert.ok(!(await lookup('staring')).bases.includes('star'));
  assert.ok((await lookup('happier')).senses.every(s=>s.pos==='a'));
  assert.ok((await lookup('recognised')).senses.some(s=>s.term==='recognise' && s.pos==='v'));
  assert.equal((await lookup('butter')).term,'butter');
});

test('phrases, spelling suggestions, punctuation and privacy', async () => {
  assert.equal(normalize('  “CAFÉ!”  '),'cafe');
  assert.equal((await lookup(' to  give   up! ')).term,'give up');
  assert.equal((await lookup('give-up')).term,'give up');
  assert.ok((await lookup('hapy')).suggestions.includes('happy'));
  assert.equal((await lookup('constructor')).term,'constructor');
  const before = requests.length;
  assert.ok(!(await lookup('../secret')).term);
  assert.equal(requests.length,before);
  assert.ok(requests.every(url=>/^\.\/assets\/(?:words\/[a-z]|wiktionary\/(?:[a-z]|verbs))\.json$/.test(url)));
});

test('a failed supplementary request allows the original source and a retry', async () => {
  unavailable = './assets/wiktionary/z.json';
  const result = await lookup('zeal');
  assert.ok(result.partial && result.senses.some(s=>s.kind==='wordnet'));
  unavailable = undefined;
  assert.equal((await lookup('zeal')).partial,false);
});
