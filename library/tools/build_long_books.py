"""Turn plain-text classics into page files for the library.

Usage: python3 build_long_books.py <folder of Project Gutenberg .txt files> <output folder>

The input files are named by their Project Gutenberg number (11.txt and so on).
Only the story text between the START and END markers is used. Each book becomes
long/<id>.js, which sets LONG_BOOKS[id] = { chapters: [[title, first page]], pages: [...] }.
"""
import json
import re
import sys

WORDS_PER_PAGE = 130

ROMAN = r'[IVXLC]+'
# The Marvelous Land of Oz has chapter titles with no numbers, so they are listed here.
LAND_OF_OZ = '^(' + '|'.join(re.escape(t) for t in [
    'Tip Manufactures a Pumpkinhead', 'The Marvelous Powder of Life', 'The Flight of the Fugitives',
    'Tip Makes an Experiment in Magic', 'The Awakening of the Saw-horse', 'Jack Pumpkinhead’s Ride to the Emerald City',
    'His Majesty the Scarecrow', 'Gen. Jinjur’s Army of Revolt', 'The Scarecrow Plans an escape',
    'The Journey to the Tin Woodman', 'A Nickel-Plated Emperor', 'Mr. H. M. Woggle-Bug, T. E.',
    'A Highly Magnified History', 'Old Mombi indulges in Witchcraft', 'The Prisoners of the Queen',
    'The Scarecrow Takes Time to Think', 'The Astonishing Flight of the Gump', 'In the Jackdaw’s Nest',
    'Dr. Nikidik’s Famous Wishing Pills', 'The Scarecrow Appeals to Glinda the Good', 'The Tin-Woodman Plucks a Rose',
    'The Transformation of Old Mombi', 'Princess Ozma of Oz', 'The Riches of Content']) + ')$'

BOOKS = [
    # id, file number, chapter heading pattern, paragraphs to drop, text to stop at
    ('alice', 11, rf'^CHAPTER {ROMAN}\.\n', r'^THE END$', None),
    ('oz', 55, rf'^Chapter {ROMAN}\n', None, None),
    ('willows', 289, rf'^{ROMAN}\.\n[A-Z“]', None, None),
    ('blackbeauty', 271, r'^\d\d [A-Z][^\n]{0,70}$', r'^Part [IVX]+$', None),
    ('treasure', 120, rf'^{ROMAN}\n\S', r'^PART [A-Z]+--', None),
    ('sherlock', 1661, rf'^{ROMAN}\. [A-Z][A-Z ’\-]+$', None, None),
    ('threemen', 308, rf'^CHAPTER {ROMAN}\.$', None, 'Footnotes.'),
    ('lookingglass', 12, rf'^CHAPTER {ROMAN}\.\n', r'^THE END$', None),
    ('landofoz', 54, LAND_OF_OZ, r'^The End$', None),
    ('dragons', 23661, rf'^{ROMAN}\. [A-Z][^\n]*[^\d\n]$', r'^\*( +\*)+$', "Transcriber's Notes:"),
    ('goblin', 708, r'^CHAPTER \d+$', None, None),
    ('railway', 1874, rf'^Chapter {ROMAN}\. [^\n]+$', None, None),
    ('anne', 45, rf'^CHAPTER {ROMAN}\. [^\n]+$', None, None),
    ('heidi', 1448, rf'^CHAPTER {ROMAN}\. [^\n]+$', None, None),
    ('pinocchio', 500, r'^CHAPTER \d+$', None, None),
    ('eightydays', 103, rf'^CHAPTER {ROMAN}\.\n', None, None),
    ('littleprincess', 146, r'^\d+$', None, 'End of Project Gutenberg'),
    ('persuasion', 105, rf'^CHAPTER {ROMAN}\.$', r'^Finis$', None),
    ('janeeyre', 1260, rf'^CHAPTER {ROMAN}(—[A-Z]+)?$', None, None),
    ('greatexpectations', 1400, rf'^Chapter {ROMAN}\.$', None, None),
    ('timemachine', 35, rf'^{ROMAN}\.\n\S', None, None),
    ('warofworlds', 36, rf'^{ROMAN}\.\n[A-Z]', r'^BOOK (ONE|TWO)\n', None),
    ('hound', 2852, r'^Chapter \d+\.\n', r'^THE END$', None),
    ('robinhood', 964, r'^(How |Robin Hood|Little John|The |Will |King |Epilogue)[^\n]{0,60}[^\n.!?”",;:)\-]?\n$',
     None, 'End of Project Gutenberg'),
]

# For these books the chapter headings are worked out by find_headings() below.
AUTO_BOOKS = [
    ('ozma', 486), ('dorothywizard', 420), ('emeraldcity', 517), ('curdie', 709), ('northwind', 225),
    ('littlewomen', 514), ('avonlea', 47), ('anneisland', 51), ('pollyanna', 1450), ('rebecca', 498),
    ('leagues', 164), ('centreearth', 18857), ('kidnapped', 421), ('andersen', 1597),
    ('bluefairy', 503), ('christmascarol', 46), ('callwild', 215),
    ('katy', 8994), ('hansbrinker', 764), ('peppers', 2770), ('enchantedcastle', 3536), ('lightprincess', 697),
    ('sense', 161), ('emma', 158), ('wuthering', 768), ('twocities', 98), ('invisibleman', 5230),
    ('returnsherlock', 108), ('bummel', 2183), ('pride', 42671),
]

# Ways a chapter heading can look, most trusted first. Each is tried on one short paragraph.
HEADING_SHAPES = [
    r'^(CHAPTER|Chapter|STAVE|Stave) +([IVXLC]+|\d+|[A-Z][A-Za-z\-]+)\b[^\n]*\n([^\n]+\n?)?$',
    rf'^{ROMAN}\.?\n([^\n]+\n?)?$',
    rf'^{ROMAN}\. +[^\n]{{1,90}}\n$',
    r'^\d+\. +[^\n]{1,90}\n$',
    r'^[A-Z][A-Z0-9 ,’\'\-:;!?.“”"&]{3,80}\n$',
]
# Last resort: a short line with no full stop, like "Robin Hood and the Tinker".
TITLE_SHAPE = r'^[A-Z][^\n]{2,70}[^\n.!?”"’,;:)\-]\n$'
AUTO_STOP = r'(?i)^(THE END|The End|FINIS|Finis|End of (the )?Project Gutenberg|Transcriber[’\']s Notes?|FOOTNOTES?:?$|Footnotes?:?$)'


def looks_like(shape, par):
    return len(par) < 160 and re.search(shape, par if par.endswith('\n') or '\n' in par else par + '\n')


def find_headings(pars):
    """Pick the heading shape this book uses and where the story starts.

    A contents page lists headings one after another, so a real heading is one
    with at least three paragraphs of story before the next heading."""
    best = (2, None, 0)
    for shape in HEADING_SHAPES + [TITLE_SHAPE]:
        if shape == TITLE_SHAPE and best[1]:
            break   # a trusted shape already fits this book
        hits = [i for i, p in enumerate(pars) if looks_like(shape, p) and (shape != TITLE_SHAPE or len(p.split()) <= 9)]
        real = [h for n, h in enumerate(hits) if (hits[n + 1] if n + 1 < len(hits) else len(pars)) - h > 3]
        # a later, less trusted shape has to fit much better to win
        if len(real) > (best[0] * 1.5 + 5 if best[1] else best[0]):
            best = (len(real), shape, real[0])
    return best[1], best[2]



def clean(par):
    par = re.sub(r'\[(Illustration|Picture)[^\]]*\]', '', par)
    par = re.sub(r'\{\d+\}', '', par)
    par = re.sub(r'_([^_\n]+)_', r'\1', par)
    lines = [ln.strip() for ln in par.split('\n') if ln.strip()]
    if not lines:
        return ''
    # short lines mean a poem or a sign: keep its line breaks
    verse = len(lines) > 1 and max(len(ln) for ln in lines[:-1]) < 58
    text = ('\n' if verse else ' ').join(lines)
    return re.sub(r'[ \t]+', ' ', text).strip()


def split_long(par):
    """Break a very long paragraph into page-sized pieces at sentence ends."""
    if len(par.split()) <= WORDS_PER_PAGE * 1.6:
        return [par]
    if '\n' in par:   # a long poem: keep its lines, a page's worth at a time
        lines = par.split('\n')
        return ['\n'.join(lines[i:i + 24]) for i in range(0, len(lines), 24)]
    pieces, cur = [], ''
    for sentence in re.split(r'(?<=[.!?”])\s+(?=[A-Z“])', par):
        if cur and len((cur + ' ' + sentence).split()) > WORDS_PER_PAGE:
            pieces.append(cur)
            cur = sentence
        else:
            cur = (cur + ' ' + sentence).strip()
    if cur:
        pieces.append(cur)
    # no sentence ends at all (a run-on rhyme): cut by counting words instead
    out = []
    for piece in pieces:
        words = piece.split()
        if len(words) > 300:
            out += [' '.join(words[i:i + WORDS_PER_PAGE]) for i in range(0, len(words), WORDS_PER_PAGE)]
        else:
            out.append(piece)
    return out


def build(src_dir, number, heading, drop, stop):
    text = open(f'{src_dir}/{number}.txt', encoding='utf-8-sig').read().replace('\r', '')
    text = text[text.index('\n', text.index('*** START OF')) + 1:text.index('*** END OF')]
    pars = [p.strip('\n') for p in re.split(r'\n\s*\n', text) if p.strip()]
    pars = [re.sub(r'^[ \t]+', '', p, flags=re.M) for p in pars]
    auto = False
    if heading is None:
        heading, first = find_headings(pars)
        auto = True
        stop_at = lambda raw: re.search(AUTO_STOP, raw.strip())
        is_heading = (lambda raw: looks_like(heading, raw)) if heading else (lambda raw: False)
    else:
        stop_at = lambda raw: stop and raw.strip().startswith(stop)
        is_heading = lambda raw: re.search(heading, raw + '\n' if '\n' not in raw else raw)
        first = next(i for i, p in enumerate(pars) if is_heading(p))
    chapters, pages, cur, words = [], [], [], 0
    numbered = None

    def flush():
        nonlocal cur, words
        if cur:
            pages.append('\n\n'.join(cur))
        cur, words = [], 0

    for raw in pars[first:]:
        if stop_at(raw) and not numbered:
            break
        if drop and re.search(drop, raw):
            continue
        if is_heading(raw):
            flush()
            title = ' '.join(ln.strip() for ln in raw.split('\n') if ln.strip())
            chapters.append([title, len(pages)])
            cur, words = [title], 0
            # a bare number: the chapter's name is the short line that follows it
            numbered = re.fullmatch(r'(?:CHAPTER |Chapter )?(\d+|[IVXLC]+)\.?' if auto else r'(?:CHAPTER )?(\d+)', title)
            continue
        par = clean(raw)
        if not par:
            continue
        if numbered:
            if len(par) < 90 and '\n' not in par and (not auto or par[0] not in '“"‘\''):
                chapters[-1][0] = cur[0] = f'Chapter {numbered.group(1)}: {par}'
                numbered = None
                continue
            chapters[-1][0] = cur[0] = f'Chapter {numbered.group(1)}'
            numbered = None
        for piece in split_long(par):
            n = len(piece.split())
            if words and words + n > WORDS_PER_PAGE:
                flush()
            cur.append(piece)
            words += n
    flush()
    return chapters, pages


def main():
    src_dir, out_dir = sys.argv[1], sys.argv[2]
    for book_id, number, heading, drop, stop in BOOKS + [(b, n, None, None, None) for b, n in AUTO_BOOKS]:
        chapters, pages = build(src_dir, number, heading, drop, stop)
        with open(f'{out_dir}/{book_id}.js', 'w', encoding='utf-8') as f:
            f.write(f'LONG_BOOKS[{json.dumps(book_id)}] = {{\n  chapters: {json.dumps(chapters, ensure_ascii=False)},\n  pages: [\n')
            f.write(',\n'.join('    ' + json.dumps(p, ensure_ascii=False) for p in pages))
            f.write('\n  ]\n};\n')
        sizes = [len(p.split()) for p in pages]
        print(book_id, len(pages), 'pages,', len(chapters), 'chapters, longest page', max(sizes), 'words')


main()
