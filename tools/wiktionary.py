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


def usable(word):
    return (re.fullmatch("[a-z]+(?:[' -][a-z]+)*", word) and len(word) <= 50
            and word.count(' ') <= 3)


def valid(row):
    return not SKIP.intersection(row.get('tags', []))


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
            for sense in [*senses, item]:
                for link in sense.get('synonyms', []):
                    other = link['word']
                    if ('source' in link or not valid(link) or not usable(other)
                            or ('translation' in link and 'sense' not in link)
                            or word == other or len(other) == 1):
                        continue
                    # An explicit sense label is safer than the extractor's automatic
                    # assignment to one of several definitions.
                    gloss = link.get('sense') or (sense.get('glosses') or [''])[-1]
                    gloss = ' '.join(gloss.split()).rstrip('.')
                    if (not 3 <= len(gloss) <= 165 or re.match(
                            r'(alternative |misspelling |plural |obsolete |abbreviation |'
                            r'initialism |past participle |see |synonym of |short for |'
                            r'archaic:|obsolete:|dated:|offensive:|slang:|vulgar:|rare:)', gloss, re.I)
                            or any(c in gloss for c in '{}[]<>|')):
                        continue
                    if other not in groups[gloss]:
                        groups[gloss].append(other)
            yield word, pos, forms, groups, conjugation


def build(rows):
    # WordNet stays independent. Use its index to avoid duplicate suggestions
    # and form links that would point to a missing part of speech.
    parts = defaultdict(set)
    known = defaultdict(set)
    for file in sorted(Path('assets/words').glob('*.json')):
        for word, senses in json.loads(file.read_text())['words'].items():
            for pos, _, same, *_ in senses:
                parts[word].add(pos)
                known[word, pos].update(same)
    # The writer groups are also valid lookup targets. Ship verb tables only
    # for those groups, keeping the optional tense download small.
    writer_verbs = set()
    for line in Path('writer-words.js').read_text().splitlines():
        if re.match(r'^[avnr]\*?\|', line):
            pos, _, group = line.split('|')
            members = group.split(',')
            for word in members:
                if len(pos) == 1 or word == members[0]:
                    parts[word].add(pos[0])
                if pos[0] == 'v':
                    writer_verbs.add(word)
    words = defaultdict(list)
    forms = defaultdict(list)
    reverse = defaultdict(list)
    verbs = {}
    pos_index = {word: set(tags) for word, tags in parts.items()}
    # Only accept alternatives attested with this part of speech. Keep a small
    # index of inflections to match a writer's verb tense without guessing.
    pending = []
    for word, pos, variants, groups, conjugation in rows:
        pos_index.setdefault(word, set()).add(pos)
        if groups:
            pending.append((word, pos, groups))
        if conjugation:
            verbs.setdefault(word, conjugation)
        for variant in variants:
            if (word, pos) not in forms[variant]:
                forms[variant].append((word, pos))
    for word, pos, groups in pending:
        for meaning, synonyms in groups.items():
            alternatives = [w for w in synonyms if pos in pos_index.get(w, ()) and w not in known[word, pos]]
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
    result = {letter: {'words': {}, 'forms': {}} for letter in ascii_lowercase}
    for word, entries in sorted(words.items()):
        result[word[0]]['words'][word] = entries
    for form, links in sorted(forms.items()):
        links = [(word, pos) for word, pos in links if pos in parts.get(word, ())]
        if links:
            result[form[0]]['forms'][form] = links
    result['verbs'] = {'verbs': {w: v for w, v in sorted(verbs.items()) if w in writer_verbs}}
    for letter, section in result.items():
        section['attribution'] = 'English Wiktionary contributors via Kaikki.org · adapted under CC BY-SA 4.0 · see LICENSE.txt'
        (OUT / f'{letter}.json').write_text(json.dumps(section, separators=(',', ':')) + '\n')
    print(len(parts), 'headwords,', sum(len(s.get('forms', {})) for s in result.values()), 'inflected forms')


if __name__ == '__main__':
    build(extract(sys.argv[1]))
