#!/usr/bin/env python3
"""Generate the Fractal Forge app's data from the repository.

    python3 tools/build-app-data.py

Writes into `app/src/data/`:

    book.json       book, Parts, chapters -- from the chapter manifest
    codex.json      the world codex and series bible, as rendered HTML
    snowflake.json  the Snowflake steps, with variants and the recommended one

The app is the *view*; this repository is the source of truth. Nothing in
`app/src/data/` is hand-edited -- rerun this instead.

Why this exists: the imported Lovable build carried its own copy of the
manuscript data, and it had drifted (wrong author, a synopsis describing a quest
the novel does not contain, and a five-act pentagram imposed over the novel's
four Parts). Deriving the data removes the second copy that drifted.
"""

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import mdlite  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
BOOK = ROOT / 'books/book-01-stone-of-matter'
OUT = ROOT / 'app/src/data'

# The imported build shipped five elemental "acts" and put only the Epilogue in
# the fifth. The novel has four Parts plus a celestial frame -- the Prologue, the
# four Interlude chapters, and the Epilogue -- which is what Spirit actually is.
# This keeps all five pieces of act art and stops the structure being a lie.
ELEMENTS = {
    'I':   {'element': 'earth',  'tag': 'The Ordinary World'},
    'II':  {'element': 'air',    'tag': 'The Ascent'},
    'III': {'element': 'water',  'tag': 'The Descent'},
    'IV':  {'element': 'fire',   'tag': 'The Trial'},
}
SPIRIT = {'element': 'spirit', 'tag': 'The Watchers'}

# Chapters that step out to the celestial tier. Three of the four open a Part.
INTERLUDES = {6, 13, 22, 29}


def build_book():
    man = json.loads((BOOK / 'metadata/chapter-manifest.json').read_text('utf-8'))
    chapters = [c for c in man['chapters'] if c['folder'].startswith('Part-')]
    back = [c for c in man['chapters'] if not c['folder'].startswith('Part-')]

    parts, by_part = [], {}
    for c in chapters:
        p = by_part.get(c['part'])
        if p is None:
            p = by_part[c['part']] = {
                'roman': c['part'],
                'title': mdlite.titlecase(c['part_title']),
                'folder': c['folder'],
                'words': 0,
                'scenes': 0,
                'chapters': [],
                **ELEMENTS.get(c['part'], SPIRIT),
            }
            parts.append(p)
        celestial = c['num'] in INTERLUDES or c['kind'] in ('prologue', 'epilogue')
        p['chapters'].append({
            'num': c['num'],
            'kind': c['kind'],
            'name': mdlite.titlecase(c['name']),
            'subtitle': mdlite.titlecase(c.get('subtitle') or ''),
            'epigraph': c.get('epigraph') or '',
            'words': c['words'],
            'scenes': c['scenes'],
            'file': f"{c['folder']}/{c['file']}",
            'celestial': celestial,
            'element': 'spirit' if celestial else p['element'],
        })
        p['words'] += c['words']
        p['scenes'] += c['scenes']

    body_words = sum(c['words'] for c in chapters)
    for p in parts:
        p['share'] = round(100 * p['words'] / body_words, 1)

    return {
        'slug': 'stone-of-matter',
        'title': 'Stone of Matter',
        'subtitle': 'Legend of Litiguh, Book I',
        'series': 'Legend of Litiguh',
        'author': 'B. L. Barkey',
        'published': '2019, Wolf Den Publishing',
        'isbn': '9781093422160',
        # Deliberately not the imported build's line. That one described a quest
        # to gather seven Stones, which is not this book.
        'logline': (
            'A boy raised to want power is given it, and the thing that ruins him '
            'is not the darkness outside but how gladly he reaches for it.'
        ),
        'totals': {
            'words': man['total_words'],
            'body_words': body_words,
            'chapters': len(chapters),
            'scenes': sum(c['scenes'] for c in chapters),
            'parts': len(parts),
            'back_matter_words': sum(c['words'] for c in back),
        },
        'elements': {
            'spirit': {'name': 'Spirit', 'tag': 'The Watchers',      'hue': 'oklch(0.72 0.14 75)'},
            'air':    {'name': 'Air',    'tag': 'The Ascent',        'hue': 'oklch(0.78 0.10 220)'},
            'water':  {'name': 'Water',  'tag': 'The Descent',       'hue': 'oklch(0.62 0.14 235)'},
            'fire':   {'name': 'Fire',   'tag': 'The Trial',         'hue': 'oklch(0.62 0.22 30)'},
            'earth':  {'name': 'Earth',  'tag': 'The Ordinary World', 'hue': 'oklch(0.55 0.10 130)'},
        },
        'parts': parts,
    }


CODEX_SECTIONS = [
    ('World codex', 'shared/world-codex'),
    ('Series bible', 'shared/series-bible'),
    ('Craft influences', 'shared/craft-influences'),
]


def build_codex():
    out = []
    for name, rel in CODEX_SECTIONS:
        docs = []
        for f in sorted((ROOT / rel).rglob('*.md')):
            md = f.read_text('utf-8')
            docs.append({
                'id': mdlite.slug(str(f.relative_to(ROOT)).replace('.md', '')),
                'title': mdlite.first_heading(md) or mdlite.titlecase(f.stem.replace('-', ' ')),
                'path': str(f.relative_to(ROOT)),
                'html': mdlite.render(md, heading_ids=True, heading_shift=1),
            })
        out.append({'name': name, 'docs': docs})
    return out


# Step 8 is generated by scenelist.py and step 10 is the finished novel, so
# neither is a candidate for variant generation.
STEP_TITLES = {
    'step-01': 'One-sentence summary',
    'step-02': 'One-paragraph summary',
    'step-03': 'Character summaries',
    'step-04': 'One-page synopsis',
    'step-05': 'Character synopses',
    'step-06': 'Four-page synopsis',
    'step-07': 'Character bibles',
    'step-08': 'Scene list',
    'step-09': 'Scene briefs',
    'step-10': 'The draft',
}


def build_snowflake():
    """Merge the committed step files with any judged variants on disk."""
    variants_dir = BOOK / 'story-design/snowflake/variants'
    steps = []
    for f in sorted((BOOK / 'story-design/snowflake').glob('step-*.md')):
        key = f.name[:7]
        md = f.read_text('utf-8')
        entry = {
            'key': key,
            'n': int(key.split('-')[1]),
            'title': STEP_TITLES.get(key, mdlite.first_heading(md)),
            'path': str(f.relative_to(ROOT)),
            'html': mdlite.render(md, heading_ids=True, heading_shift=1),
            'variants': [],
            'judged': None,
        }
        vf = variants_dir / f'{key}.json'
        if vf.exists():
            v = json.loads(vf.read_text('utf-8'))
            entry['variants'] = [{
                'lens': x['lens'],
                'label': x['label'],
                'rationale': x.get('rationale', ''),
                'html': mdlite.render(x['content'], heading_shift=2),
            } for x in v.get('variants', [])]
            verdict = v.get('verdict') or {}
            if verdict:
                entry['judged'] = {
                    'best_lens': verdict.get('best_lens'),
                    'why': verdict.get('why'),
                    'scores': verdict.get('scores', []),
                    'recommended_html': mdlite.render(verdict.get('recommended', ''),
                                                      heading_shift=2),
                }
        steps.append(entry)
    return steps


def sql_str(s):
    return "'" + (s or '').replace("'", "''") + "'"


def build_seed(b):
    """A corrective migration, not an edit to the applied one.

    The imported build's seed named the wrong author, described a quest the novel
    does not contain, and split the book into five elemental acts with only the
    Epilogue in the fifth. This replaces the seeded tree with the real structure.
    Idempotent: it clears this book's cells and re-inserts them.
    """
    slug = sql_str(b['slug'])
    bid = f"(SELECT id FROM public.books WHERE slug={slug})"
    L = [
        '-- Re-seed Stone of Matter from the repository.',
        '-- Generated by tools/build-app-data.py -- do not hand-edit.',
        '',
        'UPDATE public.books SET',
        f"  title = {sql_str(b['title'])},",
        f"  subtitle = {sql_str(b['subtitle'])},",
        f"  author = {sql_str(b['author'])},",
        f"  synopsis = {sql_str(b['logline'])},",
        '  updated_at = now()',
        f'WHERE slug = {slug};',
        '',
        f'DELETE FROM public.cells WHERE book_id = {bid};',
        '',
        'INSERT INTO public.cells (book_id, tier, parent_id, ord, title, logline, anchors) VALUES',
        f"  ({bid}, 'book', NULL, 0, {sql_str(b['title'])}, {sql_str(b['logline'])},",
        "   '{\"palette\":[\"abyssal navy\",\"bioluminescent teal\",\"compass gold\",\"stone grey\"],"
        "\"motifs\":[\"the seven Stones\",\"the segmented mind\",\"light against outer darkness\"],"
        "\"camera\":\"cinematic anamorphic, mythic scale\","
        "\"tone\":\"mythopoeic YA fantasy, corruption plot\"}'::jsonb);",
        '',
    ]

    # Parts are ordered by their position in the manifest, which is reading order.
    part_ord = {p['roman']: i + 1 for i, p in enumerate(b['parts'])}

    for p in b['parts']:
        el = b['elements'][p['element']]
        title = f"Part {p['roman']} — {p['title']}"
        logline = f"{el['name']} · {el['tag']}. {p['chapters'][0]['name']} to {p['chapters'][-1]['name']}."
        anchors = json.dumps({'element': p['element'], 'roman': p['roman'],
                              'words': p['words'], 'scenes': p['scenes'],
                              'share_pct': p['share']})
        L.append(
            'INSERT INTO public.cells (book_id, tier, parent_id, ord, title, logline, anchors) VALUES '
            f"({bid}, 'act', (SELECT id FROM public.cells WHERE tier='book' AND book_id={bid}), "
            f"{part_ord[p['roman']]}, "
            f"{sql_str(title)}, {sql_str(logline)}, {sql_str(anchors)}::jsonb);")
    L.append('')

    for p in b['parts']:
        parent = (f"(SELECT id FROM public.cells WHERE tier='act' AND ord={part_ord[p['roman']]} "
                  f"AND book_id={bid})")
        for i, c in enumerate(p['chapters']):
            title = c['name'] + (f" — {c['subtitle']}" if c['subtitle'] else '')
            anchors = json.dumps({'words': c['words'], 'scenes': c['scenes'],
                                  'element': c['element'], 'celestial': c['celestial'],
                                  'file': c['file'], 'epigraph': c['epigraph']})
            L.append(
                'INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES '
                f"({bid}, 'chapter', {parent}, {i}, {sql_str(title)}, {sql_str(anchors)}::jsonb);")
    L.append('')
    return '\n'.join(L)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    book = build_book()
    payloads = {
        'book.json': book,
        'codex.json': build_codex(),
        'snowflake.json': build_snowflake(),
    }

    seed = ROOT / 'app/supabase/migrations/20260731000000_reseed_from_repo.sql'
    seed.parent.mkdir(parents=True, exist_ok=True)
    seed.write_text(build_seed(book), 'utf-8')
    print('%-16s %7.0f KB' % (seed.name, seed.stat().st_size / 1024))
    # The imported build's own copies; the app now reads the derived files.
    for stale in ('manuscript.json', 'manuscript-meta.json'):
        p = OUT / stale
        if p.exists():
            p.unlink()

    for name, data in payloads.items():
        path = OUT / name
        path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n', 'utf-8')
        print('%-16s %7.0f KB' % (name, path.stat().st_size / 1024))

    b = payloads['book.json']
    print('  %s words, %d chapters, %d scenes, %d Parts'
          % (format(b['totals']['body_words'], ','), b['totals']['chapters'],
             b['totals']['scenes'], b['totals']['parts']))
    print('  %d codex docs, %d snowflake steps (%d with judged variants)'
          % (sum(len(s['docs']) for s in payloads['codex.json']),
             len(payloads['snowflake.json']),
             sum(1 for s in payloads['snowflake.json'] if s['judged'])))


if __name__ == '__main__':
    main()
