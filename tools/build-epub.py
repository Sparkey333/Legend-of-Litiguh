#!/usr/bin/env python3
"""Build a reflowable EPUB 3 of *Stone of Matter* from the derived Markdown.

    python3 tools/build-epub.py books/book-01-stone-of-matter dist/Stone-of-Matter.epub

Reflowable, not fixed-layout: the reader controls font, size, and theme, which is
the whole point on a phone. Apple Books, Kindle (via Send to Kindle), Kobo, and
Google Play Books all accept the result.

Like everything else here the output is derived -- rebuild it, don't edit it.
Builds are byte-reproducible: all archive timestamps are pinned, and
`dcterms:modified` honours SOURCE_DATE_EPOCH.
"""

import json
import os
import sys
import zipfile
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import mdlite  # noqa: E402

# A stable identity for the work: regenerating must not mint a new book.
BOOK_UUID = 'urn:uuid:6f3a1c58-0f4a-5d6b-9a2e-4c7b1e0d8a31'
TITLE = 'Stone of Matter'
SERIES = 'Legend of Litiguh'
AUTHOR = 'B. L. Barkey'
FILE_AS = 'Barkey, B. L.'
LANG = 'en-US'
ZIP_DATE = (2019, 1, 1, 0, 0, 0)   # pinned, for reproducible archives

CSS = """\
@namespace epub "http://www.idpf.org/2007/ops";

html, body { margin: 0; padding: 0; }
body {
  font-family: Georgia, "Iowan Old Style", "Times New Roman", serif;
  line-height: 1.5;
  text-align: justify;
  -webkit-hyphens: auto;
  hyphens: auto;
  widows: 2;
  orphans: 2;
  margin: 0 1em;
}

p { margin: 0; text-indent: 1.2em; }
/* No indent where a new movement starts. */
h1 + p, h2 + p, hr + p, .epigraph + p, p.first { text-indent: 0; }

h1 {
  font-size: 0.95em;
  font-weight: normal;
  letter-spacing: 0.22em;
  text-align: center;
  text-transform: uppercase;
  margin: 3em 0 0.2em;
  page-break-before: always;
  break-before: page;
}
h2 {
  font-size: 1.6em;
  font-weight: normal;
  text-align: center;
  line-height: 1.2;
  margin: 0 0 1.4em;
}
.epigraph {
  text-align: center;
  font-style: italic;
  text-indent: 0;
  margin: -0.8em 0 1.6em;
  font-size: 0.95em;
}

hr.scene-break {
  border: 0;
  text-align: center;
  margin: 1.4em 0;
  page-break-inside: avoid;
}
hr.scene-break:after {
  content: "* * *";
  letter-spacing: 0.5em;
  font-size: 0.9em;
}

/* Part divider pages */
.part { text-align: center; page-break-before: always; break-before: page; }
.part .num {
  display: block;
  font-size: 1em;
  letter-spacing: 0.35em;
  text-transform: uppercase;
  margin: 6em 0 0.6em;
}
.part .name {
  display: block;
  font-size: 2em;
  line-height: 1.2;
}
.part .rule { border: 0; border-top: 1px solid currentColor; width: 25%;
              margin: 1.6em auto 0; opacity: 0.5; }

/* Whole-page images: cover and map */
.plate { margin: 0; padding: 0; text-align: center; page-break-after: always; }
.plate img { max-width: 100%; max-height: 100%; }

/* Front and back matter set centred and unindented */
.matter p { text-indent: 0; text-align: center; margin: 0 0 1em; }
.matter { font-size: 0.95em; }

nav[epub|type~="toc"] ol { list-style: none; padding-left: 0; }
nav[epub|type~="toc"] ol ol { padding-left: 1.2em; }
nav[epub|type~="toc"] li { margin: 0.35em 0; }
nav[epub|type~="toc"] a { text-decoration: none; }
"""

XHTML = """<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" \
xml:lang="{lang}" lang="{lang}">
<head>
<meta charset="utf-8"/>
<title>{title}</title>
<link rel="stylesheet" type="text/css" href="../style.css"/>
</head>
<body epub:type="{etype}">
{body}
</body>
</html>
"""


def page(title, body, etype='bodymatter'):
    return XHTML.format(lang=LANG, title=mdlite.esc(title), etype=etype, body=body)


# --- images -----------------------------------------------------------------

def _flatten(im, bg=(255, 255, 255)):
    from PIL import Image
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        flat = Image.new('RGB', im.size, bg)
        flat.paste(im, mask=im.split()[-1])
        return flat
    return im.convert('RGB')


def make_cover(src, w=1600, h=2560):
    """Set the title artwork on a correctly proportioned cover canvas.

    The source is a print title page at ~1:2.2; storefronts and the Books
    library want ~1:1.6, so pad rather than crop.
    """
    from PIL import Image
    art = _flatten(Image.open(src))
    art.thumbnail((int(w * 0.78), int(h * 0.86)), Image.LANCZOS)
    canvas = Image.new('RGB', (w, h), (255, 255, 255))
    canvas.paste(art, ((w - art.width) // 2, (h - art.height) // 2))
    buf = BytesIO()
    canvas.save(buf, 'JPEG', quality=88, optimize=True)
    return buf.getvalue()


def make_plate(src, max_w=1400):
    """Downscale an interior illustration to something a phone should carry."""
    from PIL import Image
    im = _flatten(Image.open(src))
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    buf = BytesIO()
    im.save(buf, 'JPEG', quality=84, optimize=True)
    return buf.getvalue()


# --- build ------------------------------------------------------------------

def build(book_dir, out_path):
    book = Path(book_dir)
    ms = book / 'manuscript'
    manifest = json.loads((book / 'metadata' / 'chapter-manifest.json').read_text('utf-8'))
    chapters = [c for c in manifest['chapters'] if c['folder'].startswith('Part-')]

    files = []      # (id, href, media_type, properties)
    spine = []      # idrefs in reading order
    toc = []        # (level, label, href)
    docs = {}       # href -> bytes

    def add_doc(ident, name, title, body, etype='bodymatter', in_toc=None, level=1):
        href = 'text/%s.xhtml' % name
        docs[href] = page(title, body, etype).encode('utf-8')
        files.append((ident, href, 'application/xhtml+xml', None))
        spine.append(ident)
        if in_toc:
            toc.append((level, in_toc, href))
        return href

    # 1. Cover
    imgs = book / 'metadata' / 'source-images'
    cover_jpg = make_cover(imgs / 'image1.png')
    files.append(('cover-img', 'images/cover.jpg', 'image/jpeg', 'cover-image'))
    add_doc('cover', 'cover', 'Cover',
            '<div class="plate"><img src="../images/cover.jpg" alt="%s"/></div>'
            % mdlite.esc('%s — %s, Book I' % (TITLE, SERIES)),
            etype='cover')

    # 2. Front matter
    fm = (ms / '00-Front-Matter.md').read_text('utf-8')
    add_doc('frontmatter', 'front-matter', 'Title Page',
            '<div class="matter">%s</div>' % mdlite.render(fm),
            etype='frontmatter', in_toc='Title Page')

    # 3. Map plate
    map_src = imgs / 'image3.png'
    if map_src.exists():
        files.append(('map-img', 'images/map.jpg', 'image/jpeg', None))
        add_doc('map', 'map', 'Cephas Island',
                '<div class="plate"><img src="../images/map.jpg" alt="Map of Cephas Island"/></div>',
                etype='frontmatter', in_toc='Map — Cephas Island')

    # 4. Navigation document, placed before the body so Books opens on the cover
    #    but the TOC control is populated. (Added to files/spine later.)

    # 5. Parts and chapters
    seen_part = None
    for c in chapters:
        if c['part'] != seen_part:
            seen_part = c['part']
            label = 'Part %s — %s' % (c['part'], mdlite.titlecase(c['part_title']))
            add_doc('part-%s' % c['part'].lower(), 'part-%s' % c['part'].lower(),
                    label,
                    '<div class="part"><span class="num">Part %s</span>'
                    '<span class="name">%s</span><hr class="rule"/></div>'
                    % (mdlite.esc(c['part']), mdlite.esc(c['part_title'].title())),
                    in_toc=label, level=1)

        md = (ms / c['folder'] / c['file']).read_text('utf-8')
        body = mdlite.render(md)
        if c.get('epigraph'):
            body = body.replace('<p>', '<p class="epigraph">', 1)

        label = mdlite.titlecase(c['name'])
        if c.get('subtitle'):
            label += ' — ' + mdlite.titlecase(c['subtitle'])
        add_doc('ch%03d' % (c['num'] + 1), 'ch%03d' % (c['num'] + 1),
                label, body, in_toc=label, level=2)

    # 6. Back matter
    back = ms / 'Back-Matter'
    for name in ('Acknowledgements.md', 'About-The-Author.md', 'Review.md'):
        f = back / name
        if not f.exists():
            continue
        md = f.read_text('utf-8')
        title = mdlite.first_heading(md) or mdlite.titlecase(f.stem.replace('-', ' '))
        add_doc('bm-' + f.stem.lower(), 'bm-' + f.stem.lower(), title,
                '<div class="matter">%s</div>' % mdlite.render(md),
                etype='backmatter', in_toc=title, level=1)

    # --- navigation ---------------------------------------------------------
    # Two levels only (Part > Chapter). Build the tree, then render it, so the
    # <li> elements are always balanced -- nav.xhtml has to be well-formed XML.
    tree = []
    for level, label, href in toc:
        if level == 1 or not tree:
            tree.append({'label': label, 'href': href, 'kids': []})
        else:
            tree[-1]['kids'].append((label, href))

    def li(label, href, kids=()):
        inner = ''.join(li(l, h) for l, h in kids)
        if inner:
            inner = '<ol>%s</ol>' % inner
        return '<li><a href="%s">%s</a>%s</li>' % (href, mdlite.esc(label), inner)

    nav_body = ('<nav epub:type="toc" id="toc"><h1>Contents</h1><ol>%s</ol></nav>'
                % ''.join(li(n['label'], n['href'], n['kids']) for n in tree))

    docs['text/nav.xhtml'] = page('Contents', nav_body, 'frontmatter').encode('utf-8')
    files.insert(1, ('nav', 'text/nav.xhtml', 'application/xhtml+xml', 'nav'))
    spine.insert(1, 'nav')

    # NCX, for readers that still want one
    ncx = ['<?xml version="1.0" encoding="utf-8"?>',
           '<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">',
           '<head><meta name="dtb:uid" content="%s"/></head>' % BOOK_UUID,
           '<docTitle><text>%s</text></docTitle>' % mdlite.esc(TITLE),
           '<navMap>']
    for i, (_lvl, label, href) in enumerate(toc, 1):
        ncx.append('<navPoint id="np%d" playOrder="%d"><navLabel><text>%s</text>'
                   '</navLabel><content src="%s"/></navPoint>'
                   % (i, i, mdlite.esc(label), href))
    ncx.append('</navMap></ncx>')

    # --- package ------------------------------------------------------------
    stamp = int(os.environ.get('SOURCE_DATE_EPOCH', 0)) or None
    modified = (datetime.fromtimestamp(stamp, timezone.utc) if stamp
                else datetime.now(timezone.utc)).strftime('%Y-%m-%dT%H:%M:%SZ')
    words = manifest['total_words']

    opf = ['<?xml version="1.0" encoding="utf-8"?>',
           '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" '
           'unique-identifier="bookid" xml:lang="%s">' % LANG,
           '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">',
           '<dc:identifier id="bookid">%s</dc:identifier>' % BOOK_UUID,
           '<dc:title id="t">%s</dc:title>' % mdlite.esc(TITLE),
           '<meta refines="#t" property="title-type">main</meta>',
           '<dc:creator id="a">%s</dc:creator>' % mdlite.esc(AUTHOR),
           '<meta refines="#a" property="file-as">%s</meta>' % mdlite.esc(FILE_AS),
           '<meta refines="#a" property="role" scheme="marc:relators">aut</meta>',
           '<dc:language>%s</dc:language>' % LANG,
           '<dc:publisher>Wolf Den Publishing</dc:publisher>',
           '<dc:date>2019-01-01</dc:date>',
           '<dc:description>%s</dc:description>' % mdlite.esc(
               'Book I of the %s. %s words.' % (SERIES, format(words, ','))),
           '<meta property="dcterms:modified">%s</meta>' % modified,
           '<meta property="belongs-to-collection" id="series">%s</meta>' % mdlite.esc(SERIES),
           '<meta refines="#series" property="collection-type">series</meta>',
           '<meta refines="#series" property="group-position">1</meta>',
           '<meta name="cover" content="cover-img"/>',
           '</metadata>', '<manifest>',
           '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',
           '<item id="css" href="style.css" media-type="text/css"/>']
    for ident, href, mtype, props in files:
        p = ' properties="%s"' % props if props else ''
        opf.append('<item id="%s" href="%s" media-type="%s"%s/>' % (ident, href, mtype, p))
    opf.append('</manifest>')
    opf.append('<spine toc="ncx">')
    for ident in spine:
        linear = 'no' if ident in ('cover', 'nav') else 'yes'
        opf.append('<itemref idref="%s" linear="%s"/>' % (ident, linear))
    opf.append('</spine></package>')

    container = ('<?xml version="1.0" encoding="utf-8"?>\n'
                 '<container version="1.0" '
                 'xmlns="urn:oasis:names:tc:opendocument:xmlns:container">'
                 '<rootfiles><rootfile full-path="OEBPS/content.opf" '
                 'media-type="application/oebps-package+xml"/></rootfiles></container>')

    # --- write --------------------------------------------------------------
    out = Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)

    def entry(zf, name, data, store=False):
        info = zipfile.ZipInfo(name, date_time=ZIP_DATE)
        info.external_attr = 0o644 << 16
        info.compress_type = zipfile.ZIP_STORED if store else zipfile.ZIP_DEFLATED
        zf.writestr(info, data)

    with zipfile.ZipFile(out, 'w') as zf:
        # mimetype must be first and uncompressed
        entry(zf, 'mimetype', b'application/epub+zip', store=True)
        entry(zf, 'META-INF/container.xml', container.encode('utf-8'))
        entry(zf, 'OEBPS/content.opf', '\n'.join(opf).encode('utf-8'))
        entry(zf, 'OEBPS/toc.ncx', '\n'.join(ncx).encode('utf-8'))
        entry(zf, 'OEBPS/style.css', CSS.encode('utf-8'))
        entry(zf, 'OEBPS/images/cover.jpg', cover_jpg, store=True)
        if map_src.exists():
            entry(zf, 'OEBPS/images/map.jpg', make_plate(map_src), store=True)
        for href, data in docs.items():
            entry(zf, 'OEBPS/' + href, data)

    kb = out.stat().st_size / 1024
    print('%s  %.1f MB  %d documents  %d TOC entries  %s words'
          % (out, kb / 1024, len(docs), len(toc), format(words, ',')))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    build(sys.argv[1], sys.argv[2])
