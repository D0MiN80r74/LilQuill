"""Build a separate CC BY-SA 4.0 English supplement from Kaikki's JSONL.gz.

python3 tools/wiktionary.py /path/to/kaikki.org-dictionary-English.jsonl.gz
See assets/wiktionary/LICENSE.txt for attribution, snapshot and data changes.
"""
import gzip
import json
import re
import sys
from collections import defaultdict
from pathlib import Path
from string import ascii_lowercase

OUT = Path('assets/wiktionary')
PARTS = {'adj': 'a', 'adv': 'r', 'noun': 'n', 'verb': 'v'}
SKIP = set('obsolete archaic dated nonstandard misspelling rare historical dialectal slang '
           'offensive derogatory vulgar slur pejorative error-unknown-tag abbreviation '
           'initialism acronym form-of alt-of euphemistic uncommon sometimes-offensive '
           'proscribed eye-dialect humorous jocular'.split())
INFLECTIONS = {'v': {'past', 'participle', 'third-person'}, 'n': {'plural'},
               'a': {'comparative', 'superlative'}, 'r': {'comparative', 'superlative'}}
# Different senses can have different past forms. Prefer the usual narrative
# reading when the dictionary lists a specialist one first (e.g. plating
# with lead). Leave genuinely ambiguous past forms for the writer to choose.
PREFERRED_PAST = {'bear': 'bore', 'lead': 'led', 'stick': 'stuck', 'spit': 'spat',
                  'list': 'listed', 'set': 'set', 'shed': 'shed', 'reset': 'reset'}
AMBIGUOUS_PAST = {'lie', 'ring', 'wind', 'can', 'may', 'will', 'must', 'cleave'}
# Small editorial corrections for the pinned dump. Some inflection tables
# transpose columns. The shortened entry for speak omits its participle.
CORRECTIONS = {
    'speak': {'pp': 'spoken'},
    'choose up': {'s': 'chooses up', 'ing': 'choosing up'},
    'fatten up': {'ing': 'fattening up', 'past': 'fattened up', 'pp': 'fattened up'},
    'go supernova': {'ing': 'going supernova', 'past': 'went supernova'},
    "lift someone's spirits": {'s': "lifts someone's spirits", 'ing': "lifting someone's spirits"},
    'mike up': {'ing': 'miking up'},
}
# Over-broad source links for specialised or euphemistic uses.
EXCLUDED = {('dance', 'do the deed'), ('make a decision', 'choose up')}


def usable(word):
    return (re.fullmatch("[a-z]+(?:[' -][a-z]+)*", word) and len(word) <= 50
            and word.count(' ') <= 3)


def valid(row):
    return not SKIP.intersection(row.get('tags', []))


def clean_gloss(text):
    text = ' '.join(text.split()).rstrip('.')
    if (3 <= len(text) <= 165 and not re.match(
            r'(alternative |misspelling |plural |obsolete |abbreviation |'
            r'initialism |past participle |see |synonym of |short for |'
            r'archaic:|obsolete:|dated:|offensive:|slang:|vulgar:|rare:)', text, re.I)
            and not any(c in text for c in '{}[]<>|')):
        return text


def extract(path):
    """Keep explicit, labelled senses. Ignore loose thesaurus lists and guessed links."""
    with gzip.open(path) as data:
        for line in data:
            item = json.loads(line)
            word, pos = item['word'], PARTS.get(item['pos'])
            if not pos or item['lang_code'] != 'en' or not usable(word):
                continue
            senses = [s for s in item['senses'] if valid(s)]
            if not senses:
                continue
            forms = []
            conjugation = {}
            for f in item.get('forms', []):
                tags = set(f.get('tags', []))
                if 'inflection-template' in tags or 'table-tags' in tags:
                    break
                form = f['form']
                if (valid(f) and INFLECTIONS[pos] & tags and usable(form) and form != word
                        and form not in forms and form.count(' ') == word.count(' ')):
                    forms.append(form)
                if pos == 'v' and valid(f) and usable(form) and INFLECTIONS[pos] & tags:
                    shape = ('ing' if 'present' in tags and 'participle' in tags else
                             's' if 'third-person' in tags else
                             'pp' if 'participle' in tags else 'past')
                    conjugation.setdefault(shape, form)
            groups = defaultdict(list)
            # Links in a thesaurus page are candidates for a specific sense
            # only. The builder checks the reference in both directions.
            references = defaultdict(list)
            equivalents = []
            single = clean_gloss((senses[0].get('glosses') or [''])[-1]) if len(senses) == 1 else None
            for sense in [*senses, item]:
                for link in sense.get('synonyms', []):
                    other = link['word']
                    if (not valid(link) or not usable(other)
                            or ('translation' in link and 'sense' not in link)
                            or word == other or len(other) == 1):
                        continue
                    # An explicit sense label is safer than the extractor's automatic
                    # assignment to one of several definitions.
                    text = link.get('sense') or (sense.get('glosses') or [''])[-1]
                    if 'synonym-of' in link.get('tags', []) and 'source' not in link:
                        equivalents.append((other, clean_gloss(link.get('extra', ''))))
                        continue
                    gloss = clean_gloss(text)
                    if not gloss:
                        continue
                    source = link.get('source')
                    if source:
                        if (sense is not item and source.startswith('Thesaurus:')
                                and not link.get('tags') and not link.get('topics')):
                            references[source, gloss].append(other)
                    elif other not in groups[gloss]:
                        groups[gloss].append(other)
            yield (word, pos, forms, groups, conjugation, single, equivalents,
                   [(source, gloss, terms) for (source, gloss), terms in references.items()])


def build(rows):
    # WordNet stays independent. Use its index to avoid duplicate suggestions
    # and form links that would point to a missing part of speech.
    parts = defaultdict(set)
    known = defaultdict(set)
    neighbors = defaultdict(set)
    for file in sorted(Path('assets/words').glob('*.json')):
        for word, senses in json.loads(file.read_text())['words'].items():
            for pos, _, same, related, _ in senses:
                neighbors[word, pos].update([word, *same, *related])
                parts[word].add(pos)
                known[word, pos].update(same)
    # The writer groups are also valid lookup targets.
    verb_targets = set()
    for line in Path('writer-words.js').read_text().splitlines():
        if re.match(r'^[avnrp]\*?\|', line):
            pos, _, group = line.split('|')
            members = group.split(',')
            for word in members:
                if len(pos) == 1 or word == members[0]:
                    parts[word].add(pos[0])
                if pos[0] == 'v':
                    verb_targets.add(word)
    words = defaultdict(list)
    forms = defaultdict(list)
    reverse = defaultdict(list)
    verbs = {}
    pos_index = {word: set(tags) for word, tags in parts.items()}
    # Only accept alternatives attested with this part of speech. Keep a small
    # index of inflections to match a writer's verb tense without guessing.
    pending = []
    single_gloss = {}
    equivalents = []
    references = defaultdict(dict)
    for word, pos, variants, groups, conjugation, single, explicit, refs in rows:
        # Homographs with separate etymologies are ambiguous too.
        single_gloss[word, pos] = None if (word, pos) in single_gloss else single
        for target, gloss in explicit:
            equivalents.append((word, pos, target, gloss))
        for source, gloss, terms in refs:
            references[pos, source].setdefault(word, (gloss, set()))[1].update(terms)
        pos_index.setdefault(word, set()).add(pos)
        if groups:
            pending.append((word, pos, groups))
        if conjugation:
            conjugation.update(CORRECTIONS.get(word, {}))
            if word == 'speak' and 'spoken' not in variants:
                variants.append('spoken')
            if not any(part.endswith('ing') for part in conjugation.get('ing', '').split()):
                conjugation.pop('ing', None)
            if word in AMBIGUOUS_PAST:
                conjugation = {k: v for k, v in conjugation.items() if k not in ('past', 'pp')}
            if word in PREFERRED_PAST and conjugation.get('past') == PREFERRED_PAST[word]:
                verbs[word] = conjugation
            else:
                verbs.setdefault(word, conjugation)
        for variant in variants:
            if variant == 'had' and word == 'got':
                continue  # Use the ordinary past of have.
            if (word, pos) not in forms[variant]:
                forms[variant].append((word, pos))
    # The dictionary conjugates hunt but lists no separate table for
    # the editorial entry "hunt for". Keep its particle after the verb.
    verbs['hunt for'] = {tag: form + ' for' for tag, form in verbs['hunt'].items()}
    for variant in set(verbs['hunt for'].values()):
        if ('hunt for', 'v') not in forms[variant]:
            forms[variant].append(('hunt for', 'v'))
    # Use an explicit equivalence only with a usable definition. Never pick
    # one arbitrarily when the target has multiple meanings.
    for word, pos, target, gloss in equivalents:
        meaning = gloss or single_gloss.get((target, pos))
        if meaning:
            pending.append((word, pos, {meaning: [target]}))
    for word, pos, groups in pending:
        for meaning, synonyms in groups.items():
            if meaning.startswith('Used other than figuratively or idiomatically'):
                continue
            alternatives = [w for w in synonyms if pos in pos_index.get(w, ())
                            and w not in known[word, pos] and (word, w) not in EXCLUDED]
            if not alternatives:
                continue
            words[word].append((pos, meaning, alternatives))
            parts[word].add(pos)
            known[word, pos].update(alternatives)
            # If the other endpoint has no entry, offer the original word in
            # this sense. Never infer a link between two of its alternatives.
            for other in alternatives:
                reverse[other, pos].append((pos, meaning, [word]))
    for (word, pos), entries in reverse.items():
        if pos not in parts[word]:
            words[word].extend(entries)
            parts[word].add(pos)
    result = {letter: {'words': {}, 'forms': {}, 'near': {}} for letter in ascii_lowercase}
    # Keep these possible near synonyms separate from direct equivalents.
    # Require both entries to name each other in the same source, under
    # the same part of speech, with a definition at each end. Require
    # independent support in WordNet as well, via a shared lexical neighbor.
    # An overlap alone can never introduce a new synonym.
    for (pos, source), entries in sorted(references.items()):
        for word, (meaning, terms) in sorted(entries.items()):
            if pos not in parts.get(word, ()):
                continue
            peers = [other for other in sorted(terms) if other in entries
                     and word in entries[other][1] and pos in parts.get(other, ())
                     and other not in known[word, pos]
                     and not neighbors[word, pos].isdisjoint(neighbors[other, pos])]
            if peers:
                result[word[0]]['near'].setdefault(word, []).append((pos, meaning, peers))
                known[word, pos].update(peers)
    for word, entries in sorted(words.items()):
        result[word[0]]['words'][word] = entries
    for form, links in sorted(forms.items()):
        links = [(word, pos) for word, pos in links if pos in parts.get(word, ())]
        if links:
            result[form[0]]['forms'][form] = links
    # Only ship tables usable in a search or in its alternatives.
    for (word, pos), targets in known.items():
        if pos == 'v':
            verb_targets.add(word)
            verb_targets.update(targets)
    patterns = Path('phrases.js').read_text().split('const actions = `', 1)[1].split('`;', 1)[0]
    for line in patterns.strip().splitlines():
        triggers, _, choices, _ = line.split('|')
        for word in triggers.split(',') + [c.split('=')[0] for c in choices.split(',')]:
            verb_targets.update([word, word.split()[0]])
    result['verbs'] = {'verbs': {w: v for w, v in sorted(verbs.items()) if w in verb_targets and v}}
    for letter, section in result.items():
        section['attribution'] = 'English Wiktionary contributors via Kaikki.org · adapted under CC BY-SA 4.0 · see LICENSE.txt'
        (OUT / f'{letter}.json').write_text(json.dumps(section, separators=(',', ':')) + '\n')
    print(len(parts), 'headwords,', sum(len(s.get('forms', {})) for s in result.values()), 'inflected forms')


if __name__ == '__main__':
    build(extract(sys.argv[1]))
