"""Build an intermediate bilingual index. Requires Janome 0.5.0 and five Tatoeba TSV exports."""

import bz2
import json
import re
import sys
import unicodedata
from pathlib import Path

from janome.tokenizer import Tokenizer

root = Path(sys.argv[1])


def lines(name):
    with bz2.open(root / (name + '.tsv.bz2'), 'rt', encoding='utf-8') as src:
        for line in src:
            yield line.rstrip('\n').split('\t')


pairs = [(a, b, None) for a, b in lines('jpn-rus_links')]
# A shared English sentence is weaker evidence. Keep its ID and prefer direct translations.
eng = {}
for a, e in lines('jpn-eng_links'):
    eng.setdefault(e, a)
for b, e in lines('rus-eng_links'):
    if e in eng:
        pairs.append((eng[e], b, int(e)))


def data(lang, column):
    wanted = {parts[column] for parts in pairs}
    return {
        i: (text, author)
        for i, _, text, author, *_ in lines(lang + '_sentences_detailed')
        if i in wanted and author not in ('', r'\N')
    }


ja, ru = data('jpn', 0), data('rus', 1)
heads = set(json.load(open('public/index.json'))['words'])
tokenizer = Tokenizer()
index = {}
seen = set()
unsafe = re.compile(
    '殺|自殺|死ね|性器|セックス|レイプ|痴漢|強姦|[<>]|убий|уби[тлй]|насил|секс|голая|порно|сдох|ненавижу|идиот|дурак|придур|бля[дт]|чёрт|трах[на]|педофил|дебил|суицид|покончить с собой|наркотик|блядь|хуй|хуя|еба[лнт]|пизд',
    re.I,
)
for a, b, pivot in pairs:
    if a not in ja or b not in ru or a in seen:
        continue
    text, author = ja[a]
    trans, translator = ru[b]
    if not (4 <= len(text) <= 35 and 3 <= len(trans) < 102 and re.search('[а-яёА-ЯЁ]', trans)):
        continue
    if unsafe.search(text + ' ' + trans) or text[-1] not in '。？！':
        continue
    seen.add(a)
    refs = [int(a), author, int(b), translator]
    if pivot:
        refs.append(pivot)
    words = list(tokenizer.tokenize(text))
    found = {}
    for i, token in enumerate(words):
        base = token.base_form
        if (
            base in heads
            and base != token.surface
            and token.part_of_speech.split(',')[0] in ('動詞', '形容詞')
        ):
            found[base] = ''
        spelling, kana = '', ''
        for k in words[i : i + 7]:
            spelling += unicodedata.normalize('NFKC', k.surface)
            kana += k.reading
            if spelling in heads and '*' not in kana:
                found[spelling] = kana
    for spelling, reading in found.items():
        index.setdefault(spelling, []).append([text, trans, refs, reading])
for k, examples in index.items():
    examples.sort(key=lambda e: (len(e[2]), k not in e[0], abs(len(e[0]) - 11), len(e[1]), e[2][0]))
    index[k] = examples[:12]
print(len(seen), 'pairs,', len(index), 'headwords')
with open(root / 'pairs.json', 'w') as out:
    json.dump(index, out, ensure_ascii=False)
