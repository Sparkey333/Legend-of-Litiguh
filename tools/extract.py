#!/usr/bin/env python3
"""Extract Stone of Matter manuscript into per-chapter Markdown for Scrivener import."""
import docx, re, os, json, sys

SRC = sys.argv[1]
OUT = sys.argv[2]

ROMAN = {'I':1,'II':2,'III':3,'IV':4,'V':5,'VI':6,'VII':7,'VIII':8,'IX':9,'X':10,
         'XI':11,'XII':12,'XIII':13,'XIV':14,'XV':15,'XVI':16,'XVII':17,'XVIII':18,
         'XIX':19,'XX':20,'XXI':21,'XXII':22,'XXIII':23,'XXIV':24,'XXV':25,'XXVI':26,
         'XXVII':27,'XXVIII':28,'XXIX':29,'XXX':30,'XXXI':31,'XXXII':32,'XXXIII':33,
         'XXXIV':34,'XXXV':35,'XXXVI':36,'XXXVII':37}

BODY_STYLES = {'CSP - Chapter Body Text', 'Normal'}

d = docx.Document(SRC)
ps = d.paragraphs


def _wrap(t, mark):
    """Wrap a run's text in `mark`, keeping surrounding whitespace outside the
    markers so the emphasis actually renders in Markdown."""
    core = t.strip()
    if not core:
        return t
    lead = t[:len(t) - len(t.lstrip())]
    trail = t[len(t.rstrip()):]
    return f"{lead}{mark}{core}{mark}{trail}"


def _tidy(s):
    """Merge emphasis spans that a single logical phrase got split across.

    Word processors chop a run wherever a spell-check or revision mark landed,
    so one italic phrase can arrive as several runs and come back out as
    `*a* *b*`. Rejoin those. The lookarounds exclude `*` so a genuine
    `**bold** *italic*` boundary is never welded together.
    """
    for pat in (r'(?<=[^\s*])\*\*\*(\s+)\*\*\*(?=[^\s*])',
                r'(?<=[^\s*])\*\*(\s+)\*\*(?=[^\s*])',
                r'(?<=[^\s*])\*(\s+)\*(?=[^\s*])'):
        prev = None
        while prev != s:
            prev = s
            s = re.sub(pat, r'\1', s)
    return s


def runs_to_md(p):
    """Convert a paragraph's runs into Markdown, preserving italic/bold.

    Long passages (dreams, telepathy, quoted scripture) are set entirely in
    italic in the source, with individual words dropped back to roman for
    contrast. Markdown has no "un-italic", so for those paragraphs the whole
    block is italicised and the roman words are bolded -- they still read as
    emphasised against their surroundings, which is the author's intent.
    """
    runs = [r for r in p.runs if r.text]
    if not runs:
        return ''

    total = sum(len(r.text) for r in runs)
    ital = sum(len(r.text) for r in runs if r.italic)

    if total and ital / total >= 0.6:
        inner = ''.join(_wrap(r.text, '**') if not r.italic else r.text
                        for r in runs)
        return _tidy(_wrap(inner, '*'))

    out = []
    for r in runs:
        t = r.text
        if r.italic and r.bold:
            t = _wrap(t, '***')
        elif r.italic:
            t = _wrap(t, '*')
        elif r.bold:
            t = _wrap(t, '**')
        out.append(t)
    return _tidy(''.join(out))


# --- locate structural anchors -------------------------------------------------
headings = [(i, ps[i].text.strip()) for i in range(len(ps))
            if ps[i].style.name == 'Heading 1' and ps[i].text.strip()]

# The author's closing "REVIEW" note sits after the Epilogue but carries no Heading 1,
# so it would otherwise be swallowed into the Epilogue's prose. Promote it to a boundary.
for i in range(len(ps)):
    if ps[i].text.strip() == 'REVIEW' and ps[i].style.name != 'Heading 1':
        headings.append((i, 'REVIEW'))
        break
headings.sort()

PARTS = [
    (152,  'I',   'THE WIND CAVES'),
    (1629, 'II',  'LEVITICUM'),
    (3060, 'III', 'DARK WINDOWS'),
    (4235, 'IV',  'TRIALS OF GUARDIANS'),
]

def part_for(idx):
    cur = PARTS[0]
    for p in PARTS:
        if p[0] <= idx:
            cur = p
    return cur

# --- build chapter records -----------------------------------------------------
chapters = []
front_end = headings[0][0]

for k, (start, name) in enumerate(headings):
    end = headings[k + 1][0] if k + 1 < len(headings) else len(ps)
    if name in ('Acknowledgements', 'About the Author', 'REVIEW'):
        kind = 'back'
    elif name == 'PROLOGUE':
        kind = 'prologue'
    elif name == 'EPILOGUE':
        kind = 'epilogue'
    else:
        kind = 'chapter'

    subtitle = ''
    epigraph = ''
    body_start = start + 1
    # scan the header zone for subtitle (CSP - Chapter Title, or centered Normal)
    j = start + 1
    seen_text = 0
    while j < min(start + 14, end):
        p = ps[j]
        t = p.text.strip()
        st = p.style.name
        if t:
            centered = p.alignment is not None and int(p.alignment) == 1
            if not subtitle and (st == 'CSP - Chapter Title' or (st == 'Normal' and centered)):
                subtitle = t
                body_start = j + 1
            elif st.startswith('Para') and not epigraph:
                epigraph = t
                body_start = j + 1
            else:
                break
        j += 1

    chapters.append(dict(kind=kind, name=name, subtitle=subtitle, epigraph=epigraph,
                         start=start, body_start=body_start, end=end))

# --- render body ---------------------------------------------------------------
def _next_body_text(start, end):
    """Text of the next non-empty body paragraph at or after `start`."""
    for j in range(start, end):
        p = ps[j]
        if p.style.name not in BODY_STYLES and not p.style.name.startswith('Para'):
            continue
        t = p.text.strip()
        if t:
            return t
    return ''


def render_body(ch):
    """Return list of blocks: ('scene', roman) or ('p', text)."""
    blocks = []
    pending_dropcap = None
    for i in range(ch['body_start'], ch['end']):
        p = ps[i]
        if p.style.name not in BODY_STYLES and not p.style.name.startswith('Para'):
            continue
        raw = p.text.strip()
        md = runs_to_md(p).strip()
        if not raw:
            continue
        # Part divider lines live between chapters but guard anyway
        if re.match(r'^(END OF )?PART [IVX]+$', raw, re.I):
            continue
        if raw in ('THE WIND CAVES', 'LEVITICUM', 'DARK WINDOWS', 'TRIALS OF GUARDIANS') \
           and p.alignment is not None and int(p.alignment) == 1:
            continue
        # A lone capital letter is ambiguous: it is either a drop cap or, for "I",
        # a Roman-numeral section marker. Disambiguate by what follows -- a drop cap
        # is continued by the rest of its word, so the next paragraph starts lowercase.
        is_dropcap = (len(raw) == 1 and raw.isalpha() and raw.isupper()
                      and _next_body_text(i + 1, ch['end'])[:1].islower())
        # scene-break roman numeral on its own line
        if raw in ROMAN and len(raw) <= 6 and not is_dropcap:
            blocks.append(('scene', raw))
            pending_dropcap = None
            continue
        # drop cap: a lone capital letter paragraph
        if len(raw) == 1 and raw.isalpha() and raw.isupper():
            pending_dropcap = raw
            continue
        if pending_dropcap:
            md = pending_dropcap + md
            pending_dropcap = None
        blocks.append(('p', md))
    if pending_dropcap:
        blocks.append(('p', pending_dropcap))
    return blocks


def slugify(s):
    s = re.sub(r'[^\w\s-]', '', s).strip()
    s = re.sub(r'[\s_]+', '-', s)
    return s.title() if s else ''


os.makedirs(OUT, exist_ok=True)
manifest = []
total_words = 0

# front matter
fm_lines = []
for i in range(0, front_end):
    p = ps[i]
    t = runs_to_md(p).strip()
    if t:
        fm_lines.append(t)

for ch in chapters:
    blocks = render_body(ch)
    text_words = sum(len(b[1].split()) for b in blocks if b[0] == 'p')
    total_words += text_words

    if ch['kind'] == 'chapter':
        num = ROMAN[ch['name'].replace('CHAPTER ', '')]
        part = part_for(ch['start'])
        seq = f"{num:02d}"
        title = ch['subtitle'].title() if ch['subtitle'] else ch['name'].title()
        fname = f"{seq}-Chapter-{ch['name'].replace('CHAPTER ','')}-{slugify(ch['subtitle'])}.md"
        folder = f"Part-{part[1]}-{slugify(part[2])}"
    elif ch['kind'] == 'prologue':
        num, part = 0, PARTS[0]
        title = 'Prologue'
        fname = '00-Prologue.md'
        folder = f"Part-{part[1]}-{slugify(part[2])}"
    elif ch['kind'] == 'epilogue':
        num, part = 38, PARTS[3]
        title = 'Epilogue'
        fname = '38-Epilogue.md'
        folder = f"Part-{part[1]}-{slugify(part[2])}"
    else:
        num, part = 99, None
        title = ch['name']
        fname = f"{slugify(ch['name'])}.md"
        folder = 'Back-Matter'

    dest = os.path.join(OUT, folder)
    os.makedirs(dest, exist_ok=True)

    scenes = sum(1 for b in blocks if b[0] == 'scene') + 1
    lines = [f"# {title}", ""]
    if ch['kind'] == 'chapter':
        lines = [f"# {ch['name']}", ""]
        if ch['subtitle']:
            lines += [f"## {ch['subtitle'].title()}", ""]
    if ch['epigraph']:
        lines += [f"*{ch['epigraph']}*", ""]

    for kind, val in blocks:
        if kind == 'scene':
            lines += ["", "* * *", ""]
        else:
            lines += [val, ""]

    body_md = "\n".join(lines).rstrip() + "\n"
    body_md = re.sub(r'\n{3,}', '\n\n', body_md)

    with open(os.path.join(dest, fname), 'w') as f:
        f.write(body_md)

    manifest.append(dict(num=num, kind=ch['kind'], name=ch['name'],
                         subtitle=ch['subtitle'], epigraph=ch['epigraph'],
                         part=part[1] if part else None,
                         part_title=part[2] if part else None,
                         folder=folder, file=fname, words=text_words, scenes=scenes))

with open(os.path.join(OUT, '_manifest.json'), 'w') as f:
    json.dump(dict(total_words=total_words, chapters=manifest), f, indent=2)

with open(os.path.join(OUT, '_front-matter.md'), 'w') as f:
    f.write("\n\n".join(fm_lines))

print(f"TOTAL WORDS: {total_words:,}")
print(f"FILES: {len(manifest)}")
for m in manifest:
    print(f"  {m['folder']}/{m['file']}  {m['words']:>6,}w  {m['scenes']} scenes")
