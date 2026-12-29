import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {families} from '../writer-words.js';
import {guide} from '../word-guide.js';
import {lookup, normalize} from '../lexicon.js';
import {phraseGroups, phraseHints, phraseKeys} from '../phrases.js';

const json = async file => JSON.parse(await readFile(file, 'utf8'));
const requests = [];
let unavailable;
globalThis.fetch = async url => {
  requests.push(url);
  const path = url.split('?')[0];
  return {ok: path !== unavailable, json: () => json(path)};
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
  let links = 0, similar = 0;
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
    for (const [word, entries] of Object.entries(extra.near)) {
      assert.equal(word[0],letter);
      for (const [pos, meaning, same] of entries) {
        assert.ok(meaning && same.length && !same.includes(word),word);
        assert.equal(new Set(same).size,same.length,word);
        similar += same.length;
        endpoints.push([word,pos], ...same.map(other => [other,pos]));
      }
    }
    for (const [form, roots] of Object.entries(extra.forms)) {
      assert.equal(form[0],letter);
      for (const [root] of roots) assert.notEqual(root,form);
      forms.push(...roots);
    }
  }
  for (const [term,pos] of [...forms,...endpoints]) assert.ok(index.get(term)?.has(pos),term+' '+pos);
  assert.ok(index.size >= 145000 && links >= 133000 && forms.length >= 109000 && similar >= 4500);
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
  assert.ok(requests.every(url=>/^\.\/assets\/(?:words\/[a-z]\.json|wiktionary\/(?:[a-z]|verbs)\.json\?v=10)$/.test(url)));
});

test('a failed supplementary request allows the original source and a retry', async () => {
  unavailable = './assets/wiktionary/z.json';
  const result = await lookup('zeal');
  assert.ok(result.partial && result.senses.some(s=>s.kind==='wordnet'));
  unavailable = undefined;
  assert.equal((await lookup('zeal')).partial,false);
});

test('phrasebook covers its listed examples and keeps meanings separate', async () => {
  const {verbs} = await json('assets/wiktionary/verbs.json');
  assert.ok(Object.keys(verbs).length >= 12000);
  const keys = new Set(phraseKeys(verbs));
  const examples = new Set();
  const alternatives = new Set();
  for (const key of keys) {
    assert.equal(normalize(key),key);
    const groups = phraseGroups(key,verbs);
    assert.ok(groups.length,key);
    for (const group of groups) {
      assert.ok(group.same.length >= 2 && !group.same.includes(key), key);
      assert.ok(group.same.every(w=>group.notes[w] && normalize(w) === w), key);
      for (const choice of group.same) alternatives.add(choice);
      assert.match(group.example,/\[[^\]]+\]/,key);
      examples.add(group.example);
    }
  }
  assert.ok(examples.size >= 132 && keys.size >= 1000);
  // Use the real lookup path for every phrase and every clickable choice.
  // Alphabetical order lets the local cache reuse each dictionary section.
  for (const word of [...new Set([...keys,...alternatives])].sort()) {
    const result = await lookup(word);
    assert.ok(result.term, word);
    if (keys.has(word)) assert.equal(result.senses[0].kind,'phrase',word);
  }
  assert.deepEqual(phraseHints('walked','walk'), ['walked slowly','walked quickly','walked quietly']);
  const both = (await lookup('a little bit')).senses.filter(s=>s.kind==='phrase');
  assert.deepEqual(both.map(s=>s.pos),['n','r']);
  assert.ok(!both[0].same.includes('slightly'));
});

test('phrase lookups match verb form, intensity and word order, with spelling hints', async () => {
  for (const [q, choice] of [
    ['say quietly','whisper'], ['said quietly','whispered'], ['says softly','whispers'],
    ['quietly said','whispered'], ['saying quietly','whispering'], ['spoken softly','murmured'],
    ['walked slowly','trudged'], ['looked for','tracked down'], ['to walk quickly','stride'],
    ['made a decision','chose'], ['took place','happened'], ['really tired','exhausted'],
    ['very angry','seething'], ['very slowly','gradually'], ['the smell of rain','petrichor']
  ]) {
    const s = (await lookup(q)).senses[0];
    assert.equal(s.kind,'phrase',q);
    assert.ok(s.same.includes(choice) && s.notes[choice],q);
  }
  assert.ok((await lookup('said quielty')).suggestions.includes('said quietly'));
  assert.ok((await lookup('very tir')).suggestions.includes('very tired'));
  assert.ok(!(await lookup('made a decision')).senses.some(s=>s.same.includes('chose up')));
});

test('dictionary verbs use attested endings outside the writer groups', async () => {
  for (const [word, choice] of [
    ['scurried','scampered'],['clung','stuck'],['guided','led'],['spoken','uttered'],
    ['learnt','discovered'],['travelling','journeying'],['recognised','noticed'],
    ['knelt','genuflected'],['danced','twirled']
  ]) {
    const {senses} = await lookup(word);
    assert.ok(senses.some(s=>s.shape && s.same.includes(choice)),word);
    assert.ok(!senses.some(s=>s.same.includes('sticked') || s.same.includes('leaded')),word);
  }
  assert.equal((await lookup('had')).term,'have');
  assert.ok((await lookup('scurried')).senses.some(s=>s.kind==='wordnet' && s.shape==='past'));
});

test('additional near matches remain distinct from direct synonyms', async () => {
  const {senses} = await lookup('big');
  assert.ok(senses.some(s=>s.kind==='similar' && s.same.includes('gargantuan') && !s.same.includes('crucial')));
  for (const [word, unrelated] of [['happy','freak'],['quiet','frosty']]) {
    assert.ok(!(await lookup(word)).senses.some(s=>s.same.includes(unrelated)),word);
  }
});
