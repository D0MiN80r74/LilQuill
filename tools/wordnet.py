"""Build local thesaurus files with Python 3 from WordNet 3.1's dict/ directory.

Run from the repository root with python3 tools/wordnet.py /path/to/dict.
WordNet 3.1 Copyright 2011 by Princeton University. All rights reserved.
See assets/words/LICENSE.txt, also included in each generated section.
"""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path
from string import ascii_lowercase

source = Path(sys.argv[1])
destination = Path('assets/words')
destination.mkdir(exist_ok=True, parents=True)
parts = {'adj': 'a', 'adv': 'r', 'verb': 'v', 'noun': 'n'}
synsets = {}
index = defaultdict(list)
exceptions = defaultdict(list)
with (source / 'data.adj').open() as file:
    license_text = '\n'.join(re.sub(r'^\s*\d+ ', '', next(file)).rstrip() for _ in range(29))
(destination / 'LICENSE.txt').write_text(license_text + '\n')


def clean(term):
    return re.sub(r'\((?:ip|a|p)\)$', '', term).replace('_', ' ')


def usable(term):
    return re.fullmatch("[a-z][a-z '-]{0,49}", term) and term.count(' ') <= 3


for suffix, part in parts.items():
    for line in (source / ('data.' + suffix)).read_text().splitlines():
        if line.startswith(' '):
            continue
        fields, _, gloss = line.partition(' | ')
        tokens = fields.split()
        end = 4 + 2 * int(tokens[3], 16)
        terms = [clean(word) for word in tokens[4:end:2]]
        # Keep the definition, omitting example quotations.
        definition = gloss.split('; "')[0].strip().rstrip(';')
        pointers = []
        for i in range(end + 1, end + 1 + 4 * int(tokens[end]), 4):
            symbol, offset, pos, pair = tokens[i:i+4]
            if symbol in ('&', '!', '~') and pos == part:
                pointers.append((symbol, offset, int(pair[:2], 16), int(pair[2:], 16)))
        synsets[part, tokens[0]] = (terms, definition, pointers)

    # The index orders senses by frequency. Keep this order within each part.
    for line in (source / ('index.' + suffix)).read_text().splitlines():
        if not line.startswith(' '):
            fields = line.split()
            term = clean(fields[0])
            if usable(term):
                count, tagged = int(fields[2]), int(fields[5 + int(fields[3])])
                for i, offset in enumerate(fields[-count:]):
                    index[term].append((part, offset, i < tagged))

    for line in (source / (suffix + '.exc')).read_text().splitlines():
        form, *roots = map(clean, line.split())
        if usable(form):
            exceptions[form].extend(root for root in roots if root != form)


def alternatives(term, part, offset, common):
    terms, definition, links = synsets[part, offset]
    if term not in terms:
        return
    synonyms = [t for t in terms if t != term and usable(t)]
    nearby, opposites = [], []
    for symbol, target, start, stop in links:
        if start and terms[start - 1] != term:
            continue
        targets = synsets[part, target][0]
        if stop:
            targets = [targets[stop - 1]]
        if symbol == '~':
            # Hyponyms are more specific, never presented as exact substitutes.
            if part == 'n' and not common:
                continue
            targets = targets[:1]
        bucket = opposites if symbol == '!' else nearby
        for word in targets:
            if word != term and word not in synonyms and word not in bucket and usable(word):
                bucket.append(word)
    if synonyms or nearby or opposites:
        return [part, definition, synonyms, nearby[:12], opposites]


sections = {letter: {} for letter in ascii_lowercase}
for term in sorted(index):
    entries = []
    for part, offset, common in sorted(index[term], key=lambda row: not row[2]):
        entry = alternatives(term, part, offset, common)
        if entry:
            entries.append(entry)
    if entries:
        sections[term[0]][term] = entries

for letter, data in sections.items():
    forms = {}
    for form, roots in exceptions.items():
        if form.startswith(letter):
            matches = [r for r in dict.fromkeys(roots) if r[0] in sections and r in sections[r[0]]]
            if matches:
                forms[form] = matches
    output = {'license': license_text, 'forms': forms, 'words': data}
    (destination / (letter + '.json')).write_text(json.dumps(output, separators=(',', ':')) + '\n')

print(sum(map(len, sections.values())), 'searchable entries')
