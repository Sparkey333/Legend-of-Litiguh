"""Minimal Markdown -> HTML, shared by the mobile builders.

Deliberately small. It handles exactly the constructs this repository's Markdown
actually uses -- surveyed, not guessed:

    headings (# ## ###)   tables (GFM)      bullet and ordered lists
    blockquotes           fenced code       horizontal rules
    `* * *` scene breaks  *em* **strong** ***both*** `code`

Output is XHTML-safe (void elements self-close), so the same function feeds both
the EPUB and the offline HTML page.

Anything unrecognised falls through as a paragraph rather than disappearing.
"""

import re

# --- inline -----------------------------------------------------------------

def esc(s):
    return (s.replace('&', '&amp;').replace('<', '&lt;')
             .replace('>', '&gt;').replace('"', '&quot;'))


_TRIPLE = re.compile(r'\*\*\*([^*]+)\*\*\*')
_STRONG = re.compile(r'\*\*([^*]+)\*\*')
_EM = re.compile(r'\*([^*]+)\*')
_CODE = re.compile(r'`([^`]+)`')


def _emph(s):
    # Order matters: *** before ** before *. After each pass the replaced span
    # contains no asterisk, so the next pattern cannot straddle it.
    s = _TRIPLE.sub(r'<strong><em>\1</em></strong>', s)
    s = _STRONG.sub(r'<strong>\1</strong>', s)
    s = _EM.sub(r'<em>\1</em>', s)
    return s


_SLOT = re.compile('\x00(\\d+)\x00')


def inline(s):
    """Escape, apply emphasis, and leave code spans literal.

    Code spans are swapped for placeholders *before* emphasis runs, so a span
    like ``**see `foo.md` first**`` still bolds -- splitting on the code span
    first would strand each `**` without its partner. The placeholder holds no
    asterisk, so an emphasis run passes straight over it.
    """
    codes = []

    def stash(m):
        codes.append(m.group(1))
        return '\x00%d\x00' % (len(codes) - 1)

    s = _emph(esc(_CODE.sub(stash, s)))
    return _SLOT.sub(lambda m: '<code>%s</code>' % esc(codes[int(m.group(1))]), s)


_ROMAN = re.compile(r'^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$')


def titlecase(s):
    """Title-case a heading without destroying Roman numerals.

    `str.title()` turns "CHAPTER XVII" into "Chapter Xvii". A token keeps its
    case when it was already all-caps in the source *and* parses as a Roman
    numeral -- both conditions, so an ordinary word that happens to be spelled
    from Roman characters is still title-cased normally.
    """
    out = []
    for tok in re.split(r'(\s+|—|–|-)', s):
        if not tok.strip():
            out.append(tok)
        elif tok.isupper() and _ROMAN.match(tok):
            out.append(tok)
        else:
            out.append(tok.title())
    return ''.join(out)


def slug(s):
    s = re.sub(r'<[^>]+>', '', s).lower()
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    return s or 'section'


# --- blocks -----------------------------------------------------------------

_H = re.compile(r'^(#{1,6})\s+(.*)$')
_HR = re.compile(r'^(-{3,}|\*{3,}|_{3,})$')
_SCENE = re.compile(r'^\*(\s+\*){2,}$')          # "* * *"
_UL = re.compile(r'^[-+]\s+(.*)$')
_OL = re.compile(r'^\d+\.\s+(.*)$')
_ROW = re.compile(r'^\|.*\|\s*$')
_DELIM = re.compile(r'^\|[\s:|-]+\|\s*$')


def _cells(line):
    return [c.strip() for c in line.strip().strip('|').split('|')]


def render(md, heading_ids=False, heading_shift=0, scene_class='scene-break'):
    """Convert Markdown text to an XHTML fragment.

    heading_ids   -- give every heading an id, for in-page anchors
    heading_shift -- add N to every heading level (1 turns `#` into <h2>)
    """
    lines = md.replace('\r\n', '\n').split('\n')
    out, i, n = [], 0, len(lines)

    while i < n:
        line = lines[i]
        raw = line.rstrip()

        if not raw.strip():
            i += 1
            continue

        # fenced code
        if raw.lstrip().startswith('```'):
            i += 1
            buf = []
            while i < n and not lines[i].lstrip().startswith('```'):
                buf.append(lines[i])
                i += 1
            i += 1
            out.append('<pre><code>%s</code></pre>' % esc('\n'.join(buf)))
            continue

        # scene break before hr, so "* * *" keeps its own class
        if _SCENE.match(raw.strip()):
            out.append('<hr class="%s"/>' % scene_class)
            i += 1
            continue

        if _HR.match(raw.strip()):
            out.append('<hr/>')
            i += 1
            continue

        m = _H.match(raw)
        if m:
            lvl = min(6, len(m.group(1)) + heading_shift)
            html = inline(m.group(2).strip())
            attr = ' id="%s"' % slug(m.group(2)) if heading_ids else ''
            out.append('<h%d%s>%s</h%d>' % (lvl, attr, html, lvl))
            i += 1
            continue

        # table: a pipe row followed by a delimiter row
        if _ROW.match(raw) and i + 1 < n and _DELIM.match(lines[i + 1].rstrip()):
            head = _cells(raw)
            i += 2
            body = []
            while i < n and _ROW.match(lines[i].rstrip()):
                body.append(_cells(lines[i].rstrip()))
                i += 1
            t = ['<div class="table-wrap"><table><thead><tr>']
            t += ['<th>%s</th>' % inline(c) for c in head]
            t.append('</tr></thead><tbody>')
            for row in body:
                t.append('<tr>' + ''.join('<td>%s</td>' % inline(c) for c in row) + '</tr>')
            t.append('</tbody></table></div>')
            out.append(''.join(t))
            continue

        # blockquote
        if raw.lstrip().startswith('>'):
            buf = []
            while i < n and lines[i].lstrip().startswith('>'):
                buf.append(re.sub(r'^\s*>\s?', '', lines[i]).rstrip())
                i += 1
            paras = [p.strip() for p in '\n'.join(buf).split('\n\n')]
            body = ''.join('<p>%s</p>' % inline(' '.join(p.split('\n')))
                           for p in paras if p)
            out.append('<blockquote>%s</blockquote>' % body)
            continue

        # lists
        for pat, tag in ((_UL, 'ul'), (_OL, 'ol')):
            m = pat.match(raw)
            if not m:
                continue
            items = []
            while i < n:
                mm = pat.match(lines[i].rstrip())
                if mm:
                    items.append(mm.group(1).strip())
                elif lines[i].startswith(('  ', '\t')) and lines[i].strip() and items:
                    items[-1] += ' ' + lines[i].strip()   # wrapped continuation
                else:
                    break
                i += 1
            out.append('<%s>%s</%s>' % (
                tag, ''.join('<li>%s</li>' % inline(it) for it in items), tag))
            break
        else:
            # paragraph: consume until a blank line or a line that starts a block
            buf = []
            while i < n and lines[i].strip():
                s = lines[i].rstrip()
                if buf and (_H.match(s) or _HR.match(s.strip()) or _ROW.match(s)
                            or _UL.match(s) or _OL.match(s)
                            or s.lstrip().startswith(('>', '```'))):
                    break
                buf.append(s.strip())
                i += 1
            out.append('<p>%s</p>' % inline(' '.join(buf)))
        continue

    return '\n'.join(out)


def first_heading(md):
    for line in md.split('\n'):
        m = _H.match(line.rstrip())
        if m:
            return re.sub(r'[*`]', '', m.group(2)).strip()
    return ''
