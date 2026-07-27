#!/usr/bin/env python3
"""Build the codex as one self-contained HTML page, sized for a phone.

    python3 tools/build-mobile-codex.py                    # standalone document
    python3 tools/build-mobile-codex.py --fragment out.html  # body-only, for hosting

Everything -- CSS, JavaScript, the island map -- is inlined, so the page works
with no network at all: save it to Files on an iPhone and it opens offline.

Scope is the *reference* material: world codex, series bible, craft notes,
Snowflake and Hero's Journey, chapter map, production notes. The novel itself
belongs in the EPUB (`tools/build-epub.py`), where a real reader handles paging,
bookmarks, and full-text search far better than a web page can.

Derived output. Rebuild it, don't edit it.
"""

import base64
import json
import re
import sys
from io import BytesIO
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import mdlite  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
BOOK = 'books/book-01-stone-of-matter'

# Explicit order: this is a reading sequence, not a directory listing.
SECTIONS = [
    ('Start here', 'compass', [
        'README.md',
    ]),
    ('World codex', 'globe', [
        'shared/world-codex/README.md',
        'shared/world-codex/glossary.md',
        'shared/world-codex/cosmology/creation-and-the-celestial-tier.md',
        'shared/world-codex/cosmology/the-morningstar-and-outer-darkness.md',
        'shared/world-codex/magic-system/creation-stones.md',
        'shared/world-codex/magic-system/understandings-and-the-segmented-mind.md',
        'shared/world-codex/characters/README.md',
        'shared/world-codex/characters/ammon-arcanum.md',
        'shared/world-codex/locations/cephas-island.md',
        'shared/world-codex/factions-and-orders/the-leviticum.md',
        'shared/world-codex/culture-and-daily-life/calendar-and-equilibria.md',
        'shared/world-codex/timeline/master-chronology.md',
    ]),
    ('Series bible', 'thread', [
        'shared/series-bible/series-arc.md',
        'shared/series-bible/naming-conventions.md',
        'shared/series-bible/continuity-rules.md',
        'shared/series-bible/open-threads.md',
    ]),
    ('Craft — Tolkien & Rothfuss', 'quill', [
        'shared/craft-influences/README.md',
        'shared/craft-influences/tolkien.md',
        'shared/craft-influences/rothfuss.md',
        'shared/craft-influences/applied-craft-guide.md',
    ]),
    ('Snowflake — Book 1', 'flake', [
        f'{BOOK}/story-design/snowflake/README.md',
        f'{BOOK}/story-design/snowflake/step-01-one-sentence-summary.md',
        f'{BOOK}/story-design/snowflake/step-02-one-paragraph-summary.md',
        f'{BOOK}/story-design/snowflake/step-03-character-summaries.md',
        f'{BOOK}/story-design/snowflake/step-04-one-page-synopsis.md',
        f'{BOOK}/story-design/snowflake/step-05-character-synopses.md',
        f'{BOOK}/story-design/snowflake/step-06-four-page-synopsis.md',
        f'{BOOK}/story-design/snowflake/step-07-character-bibles.md',
        f'{BOOK}/story-design/snowflake/step-08-scene-list.md',
        f'{BOOK}/story-design/snowflake/step-09-scene-briefs.md',
        f'{BOOK}/story-design/snowflake/step-10-draft.md',
    ]),
    ("Hero's Journey", 'path', [
        f'{BOOK}/story-design/heros-journey/journey-x-snowflake-map.md',
    ]),
    ('Production', 'tools', [
        f'{BOOK}/scrivener/README.md',
        f'{BOOK}/adaptations/screenplay-8-episodes/README.md',
        'tools/README.md',
    ]),
    ('Templates — Books 2–3', 'blank', [
        'shared/method-templates/snowflake/TEMPLATE.md',
        'shared/method-templates/heros-journey/TEMPLATE.md',
    ]),
]

MAP_IMG = f'{BOOK}/metadata/source-images/image3.png'
MAP_HOST = 'shared/world-codex/locations/cephas-island.md'


def doc_id(path):
    return mdlite.slug(path.replace('.md', '').replace('/', '-'))


def embed_map(max_w=900):
    from PIL import Image
    src = ROOT / MAP_IMG
    if not src.exists():
        return ''
    im = Image.open(src)
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        flat = Image.new('RGB', im.size, (255, 255, 255))
        flat.paste(im, mask=im.split()[-1])
        im = flat
    else:
        im = im.convert('RGB')
    im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    buf = BytesIO()
    im.save(buf, 'JPEG', quality=80, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode('ascii')
    return ('<figure class="plate"><img alt="Map of Cephas Island" '
            'src="data:image/jpeg;base64,%s"/>'
            '<figcaption>Cephas Island — north to the compass rose. '
            'Guardian Isle lies off the southern reef.</figcaption></figure>' % b64)


def chapter_map(manifest):
    """The manifest as a table -- the thing you actually reach for on a phone."""
    # Back matter also lives in this list, with no Part -- exclude it, as the
    # EPUB builder does, so the per-Part shares add up to 100%.
    ch = [c for c in manifest['chapters'] if c['folder'].startswith('Part-')]
    back = [c for c in manifest['chapters'] if not c['folder'].startswith('Part-')]
    rows = ['| # | Chapter | Part | Words | Scenes |', '|---|---|---|---|---|']
    for c in ch:
        name = c['name'].title()
        if c.get('subtitle'):
            name += ' — ' + c['subtitle'].title()
        rows.append('| %s | %s | %s | %s | %d |'
                    % (c['num'] or '—', name, c['part'],
                       format(c['words'], ','), c['scenes']))
    scenes = sum(c['scenes'] for c in ch)
    parts = {}
    for c in ch:
        p = parts.setdefault(c['part'], {'t': c['part_title'].title(), 'w': 0, 's': 0, 'c': 0})
        p['w'] += c['words']; p['s'] += c['scenes']; p['c'] += 1
    body_words = sum(c['words'] for c in ch)
    prows = ['| Part | Title | Chapters | Words | Scenes | Share |', '|---|---|---|---|---|---|']
    for k, v in parts.items():
        prows.append('| %s | %s | %d | %s | %d | %.0f%% |'
                     % (k, v['t'], v['c'], format(v['w'], ','), v['s'],
                        100 * v['w'] / body_words))
    return '\n'.join([
        '# Chapter map',
        '',
        'Generated from `%s/metadata/chapter-manifest.json`. '
        'These are the numbers to quote — never remembered ones.' % BOOK,
        '',
        '## By Part', '', *prows, '',
        'Shares are of the **%s** words of chapter text. The published total of '
        '**%s** adds %d words of back matter (%s).'
        % (format(body_words, ','), format(manifest['total_words'], ','),
           sum(c['words'] for c in back),
           ', '.join(c['name'].title() for c in back)),
        '',
        '## Every chapter', '', *rows, '',
        '**%s words · %d chapters · %d scenes.**'
        % (format(body_words, ','), len(ch), scenes),
    ])


def crosslink(html, paths_by_id):
    """Turn `path/to/doc.md` code spans into taps that go to that doc."""
    by_path = {p: i for i, p in paths_by_id.items()}
    basenames = {}
    for i, p in paths_by_id.items():
        basenames.setdefault(Path(p).name, []).append(i)
    unique = {n: v[0] for n, v in basenames.items() if len(v) == 1}

    def repl(m):
        ref = m.group(1).strip()
        if not ref.endswith('.md'):
            return m.group(0)
        clean = re.sub(r'^(\.\./)+', '', ref).lstrip('/')
        target = by_path.get(clean)
        if not target:
            target = next((i for p, i in by_path.items() if p.endswith('/' + clean)), None)
        if not target:
            target = unique.get(Path(clean).name)
        if not target:
            return m.group(0)
        return '<a class="xref" href="#%s"><code>%s</code></a>' % (target, m.group(1))

    return re.sub(r'<code>([^<]+)</code>', repl, html)


def build_docs():
    manifest = json.loads((ROOT / BOOK / 'metadata' / 'chapter-manifest.json').read_text('utf-8'))
    map_html = embed_map()
    sections, paths_by_id = [], {}

    for name, icon, paths in SECTIONS:
        docs = []
        for p in paths:
            f = ROOT / p
            if not f.exists():
                print('  ! missing, skipped: %s' % p, file=sys.stderr)
                continue
            md = f.read_text('utf-8')
            title = mdlite.first_heading(md) or Path(p).stem.replace('-', ' ').title()
            ident = doc_id(p)
            paths_by_id[ident] = p
            body = mdlite.render(md, heading_ids=True, heading_shift=1)
            if p == MAP_HOST and map_html:
                body = body.replace('</h2>', '</h2>' + map_html, 1)
            docs.append({'id': ident, 'title': title, 'body': body, 'path': p})
        sections.append({'name': name, 'icon': icon, 'docs': docs})

    # The chapter map is generated, so it has no file on disk.
    cm = chapter_map(manifest)
    sections.insert(5, {'name': 'Chapter map', 'icon': 'list', 'docs': [{
        'id': 'chapter-map', 'title': 'Chapter map',
        'body': mdlite.render(cm, heading_ids=True, heading_shift=1),
        'path': BOOK + '/metadata/chapter-manifest.json'}]})

    for s in sections:
        for d in s['docs']:
            d['body'] = crosslink(d['body'], paths_by_id)

    return sections, manifest


CSS = """
:root{
  --bg:#fbfaf7; --panel:#fff; --ink:#1b1a18; --soft:#5d5952; --faint:#8b857c;
  --line:#e4e0d7; --accent:#7a5c2e; --accent-soft:#f0e7d6; --mark:#ffe9a8;
  --radius:14px;
  --tap:44px;
}
@media (prefers-color-scheme:dark){
  :root{ --bg:#14140f; --panel:#1c1c17; --ink:#ece8df; --soft:#b0aa9d; --faint:#877f72;
         --line:#2e2d25; --accent:#d3b072; --accent-soft:#2a2519; --mark:#5c4a17; }
}
:root[data-theme="light"]{
  --bg:#fbfaf7; --panel:#fff; --ink:#1b1a18; --soft:#5d5952; --faint:#8b857c;
  --line:#e4e0d7; --accent:#7a5c2e; --accent-soft:#f0e7d6; --mark:#ffe9a8;
}
:root[data-theme="dark"]{
  --bg:#14140f; --panel:#1c1c17; --ink:#ece8df; --soft:#b0aa9d; --faint:#877f72;
  --line:#2e2d25; --accent:#d3b072; --accent-soft:#2a2519; --mark:#5c4a17;
}

*{box-sizing:border-box}
body{
  margin:0; background:var(--bg); color:var(--ink);
  font:17px/1.62 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif;
  -webkit-text-size-adjust:100%;
  overflow-wrap:break-word;
}

/* --- top bar --- */
.bar{
  position:sticky; top:0; z-index:30;
  background:color-mix(in srgb, var(--bg) 88%, transparent);
  -webkit-backdrop-filter:saturate(180%) blur(14px);
  backdrop-filter:saturate(180%) blur(14px);
  border-bottom:1px solid var(--line);
  padding:calc(env(safe-area-inset-top) + 8px) 12px 8px;
}
.bar-row{display:flex; gap:8px; align-items:center; max-width:820px; margin:0 auto}
.btn{
  flex:0 0 auto; min-width:var(--tap); height:var(--tap);
  display:grid; place-items:center;
  border:1px solid var(--line); border-radius:11px;
  background:var(--panel); color:var(--ink);
  font-size:17px; cursor:pointer; padding:0 12px;
}
.btn:active{background:var(--accent-soft)}
#q{
  flex:1 1 auto; height:var(--tap); min-width:0;
  border:1px solid var(--line); border-radius:11px; background:var(--panel);
  color:var(--ink); padding:0 14px; font-size:17px; /* 17px: iOS won't zoom */
  -webkit-appearance:none; appearance:none;
}
#q::placeholder{color:var(--faint)}
#q:focus{outline:2px solid var(--accent); outline-offset:-1px}

/* --- drawer --- */
.scrim{position:fixed; inset:0; background:rgba(0,0,0,.4); opacity:0;
       pointer-events:none; transition:opacity .22s; z-index:40}
.scrim.on{opacity:1; pointer-events:auto}
nav.drawer{
  position:fixed; z-index:50; top:0; bottom:0; left:0; width:min(84vw,340px);
  background:var(--panel); border-right:1px solid var(--line);
  transform:translateX(-102%); transition:transform .24s cubic-bezier(.3,.7,.3,1);
  overflow-y:auto; -webkit-overflow-scrolling:touch;
  padding:calc(env(safe-area-inset-top) + 14px) 12px calc(env(safe-area-inset-bottom) + 24px);
}
nav.drawer.on{transform:none; box-shadow:0 0 40px rgba(0,0,0,.28)}
nav h2{font-size:11px; letter-spacing:.13em; text-transform:uppercase;
       color:var(--faint); margin:20px 8px 6px}
nav a{display:block; padding:11px 10px; min-height:var(--tap);
      color:var(--ink); text-decoration:none; border-radius:9px; font-size:15.5px}
nav a:active{background:var(--accent-soft)}
.brand{font-weight:600; padding:0 8px 6px; font-size:19px}
.brand small{display:block; font-weight:400; color:var(--faint); font-size:13px}

/* --- content --- */
main{max-width:820px; margin:0 auto;
     padding:20px 18px calc(env(safe-area-inset-bottom) + 80px)}
.hero{border:1px solid var(--line); background:var(--panel);
      border-radius:var(--radius); padding:16px 16px 4px; margin-bottom:22px}
.hero h1{margin:0 0 2px; font-size:23px; letter-spacing:-.01em}
.hero p{margin:0 0 12px; color:var(--soft); font-size:15px}
.stats{display:flex; flex-wrap:wrap; gap:8px; margin:0 0 14px; padding:0; list-style:none}
.stats li{background:var(--accent-soft); border-radius:9px; padding:7px 11px;
          font-size:13px; color:var(--ink); font-variant-numeric:tabular-nums}
.stats b{font-size:15px}

section.doc{scroll-margin-top:78px; padding:0 0 8px; margin:0 0 30px;
            border-bottom:1px solid var(--line)}
section.doc:last-child{border-bottom:0}
.eyebrow{font-size:11px; letter-spacing:.13em; text-transform:uppercase;
         color:var(--accent); margin:0 0 2px}
h1,h2,h3,h4{line-height:1.25; letter-spacing:-.01em}
section.doc h1{font-size:25px; margin:6px 0 14px}
section.doc h2{font-size:20px; margin:26px 0 8px; scroll-margin-top:78px}
section.doc h3{font-size:16.5px; margin:20px 0 6px; color:var(--soft);
               text-transform:none; scroll-margin-top:78px}
p{margin:0 0 13px}
strong{font-weight:640}
a{color:var(--accent)}
.xref{text-decoration:none; border-bottom:1px dashed var(--accent)}
code{font:0.86em/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;
     background:var(--accent-soft); padding:.12em .38em; border-radius:5px}
pre{background:var(--panel); border:1px solid var(--line); border-radius:11px;
    padding:13px; overflow-x:auto; -webkit-overflow-scrolling:touch; font-size:13px}
pre code{background:none; padding:0}
blockquote{margin:0 0 13px; padding:2px 0 2px 14px;
           border-left:3px solid var(--accent); color:var(--soft)}
blockquote p:last-child{margin-bottom:0}
ul,ol{margin:0 0 13px; padding-left:1.3em}
li{margin:0 0 6px}
hr{border:0; border-top:1px solid var(--line); margin:22px 0}
hr.scene-break{text-align:center; border:0}
hr.scene-break:after{content:"* * *"; letter-spacing:.4em; color:var(--faint)}

/* tables scroll themselves; the page never scrolls sideways */
.table-wrap{overflow-x:auto; -webkit-overflow-scrolling:touch;
            border:1px solid var(--line); border-radius:11px; margin:0 0 15px}
table{border-collapse:collapse; width:100%; font-size:14.5px}
th,td{text-align:left; padding:9px 12px; border-bottom:1px solid var(--line);
      vertical-align:top}
th{background:var(--accent-soft); font-size:12.5px; letter-spacing:.03em;
   white-space:nowrap; position:sticky; top:0}
tr:last-child td{border-bottom:0}
td:nth-child(n+3){font-variant-numeric:tabular-nums}

.plate{margin:0 0 16px}
.plate img{width:100%; height:auto; border-radius:11px; border:1px solid var(--line);
           display:block}
.plate figcaption{color:var(--faint); font-size:13px; margin-top:7px; text-align:center}

mark{background:var(--mark); color:inherit; border-radius:3px; padding:0 .1em}
.hidden{display:none !important}
.nores{color:var(--soft); padding:26px 4px; text-align:center}
.count{color:var(--faint); font-size:13.5px; margin:0 0 18px}

.top{position:fixed; right:16px; bottom:calc(env(safe-area-inset-bottom) + 16px);
     z-index:20; width:46px; height:46px; border-radius:50%; border:1px solid var(--line);
     background:var(--panel); color:var(--ink); font-size:18px; cursor:pointer;
     opacity:0; pointer-events:none; transition:opacity .2s;
     box-shadow:0 4px 16px rgba(0,0,0,.14)}
.top.on{opacity:1; pointer-events:auto}
"""

JS = r"""
(function(){
  var $=function(s,r){return (r||document).querySelector(s)};
  var $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};

  var drawer=$('#drawer'), scrim=$('#scrim');
  function setDrawer(on){
    drawer.classList.toggle('on',on); scrim.classList.toggle('on',on);
    drawer.setAttribute('aria-hidden',String(!on));
  }
  $('#menu').addEventListener('click',function(){setDrawer(!drawer.classList.contains('on'))});
  scrim.addEventListener('click',function(){setDrawer(false)});
  $$('#drawer a').forEach(function(a){a.addEventListener('click',function(){setDrawer(false)})});

  // theme toggle: follow the system until the reader overrides it
  var tb=$('#theme');
  try{ var saved=localStorage.getItem('lol-theme');
       if(saved) document.documentElement.setAttribute('data-theme',saved); }catch(e){}
  tb.addEventListener('click',function(){
    var cur=document.documentElement.getAttribute('data-theme');
    if(!cur){ cur = matchMedia('(prefers-color-scheme:dark)').matches ? 'dark':'light'; }
    var next = cur==='dark' ? 'light':'dark';
    document.documentElement.setAttribute('data-theme',next);
    try{ localStorage.setItem('lol-theme',next); }catch(e){}
  });

  // --- search -------------------------------------------------------------
  var docs=$$('section.doc').map(function(el){
    return {el:el, id:el.id, title:el.getAttribute('data-title')||'',
            text:(el.textContent||'').toLowerCase()};
  });
  var q=$('#q'), count=$('#count'), nores=$('#nores'), hero=$('#hero');

  function clearMarks(el){
    $$('mark',el).forEach(function(m){
      var t=document.createTextNode(m.textContent);
      m.parentNode.replaceChild(t,m); });
    el.normalize();
  }
  function mark(el,term){
    var walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null),
        nodes=[],n;
    while((n=walker.nextNode())) nodes.push(n);
    var lower=term.toLowerCase(), hits=0;
    nodes.forEach(function(node){
      if(hits>400) return;
      var s=node.nodeValue, l=s.toLowerCase(), i=l.indexOf(lower);
      if(i<0 || !node.parentNode || node.parentNode.nodeName==='SCRIPT') return;
      var frag=document.createDocumentFragment(), pos=0;
      while(i>=0 && hits<=400){
        frag.appendChild(document.createTextNode(s.slice(pos,i)));
        var m=document.createElement('mark');
        m.textContent=s.slice(i,i+term.length);
        frag.appendChild(m); hits++;
        pos=i+term.length; i=l.indexOf(lower,pos);
      }
      frag.appendChild(document.createTextNode(s.slice(pos)));
      node.parentNode.replaceChild(frag,node);
    });
  }

  var timer;
  function run(){
    var term=q.value.trim();
    docs.forEach(function(d){ clearMarks(d.el); });
    if(term.length<2){
      docs.forEach(function(d){ d.el.classList.remove('hidden'); });
      count.textContent=''; nores.classList.add('hidden');
      hero.classList.remove('hidden');
      return;
    }
    var needle=term.toLowerCase(), hit=0;
    docs.forEach(function(d){
      var on = d.text.indexOf(needle)>=0;
      d.el.classList.toggle('hidden',!on);
      if(on){ hit++; mark(d.el,term); }
    });
    hero.classList.add('hidden');
    count.textContent = hit ? (hit+' document'+(hit===1?'':'s')+' match “'+term+'”') : '';
    nores.classList.toggle('hidden',hit>0);
    if(!hit) $('#nores-term').textContent=term;
  }
  q.addEventListener('input',function(){clearTimeout(timer); timer=setTimeout(run,140)});
  q.addEventListener('search',run);

  // --- back to top --------------------------------------------------------
  var top=$('#top');
  addEventListener('scroll',function(){ top.classList.toggle('on',scrollY>800) },{passive:true});
  top.addEventListener('click',function(){ scrollTo({top:0,behavior:'smooth'}) });
})();
"""


def render(sections, manifest, fragment=False):
    # Chapters only: the manifest also lists back matter, which is neither a
    # chapter nor a scene.
    chapters = [c for c in manifest['chapters'] if c['folder'].startswith('Part-')]
    scenes = sum(c['scenes'] for c in chapters)
    nav, body = [], []

    nav.append('<div class="brand">Legend of Litiguh'
               '<small>Master codex · Book I, <em>Stone of Matter</em></small></div>')
    for s in sections:
        nav.append('<h2>%s</h2>' % mdlite.esc(s['name']))
        for d in s['docs']:
            nav.append('<a href="#%s">%s</a>' % (d['id'], mdlite.esc(d['title'])))

    body.append(
        '<div class="hero" id="hero">'
        '<h1>Legend of Litiguh — Master Codex</h1>'
        '<p>World, series design, and craft notes. Book I, <em>Stone of Matter</em>, '
        'is fully ingested; Books 2–3 inherit this codex.</p>'
        '<ul class="stats">'
        '<li><b>%s</b> words</li><li><b>%d</b> chapters</li><li><b>%d</b> scenes</li>'
        '<li><b>%d</b> documents</li></ul>'
        '<p style="font-size:14px;color:var(--faint)">The novel itself reads best in '
        '<code>Stone-of-Matter.epub</code> — Apple Books handles paging and full-text '
        'search. This page is the reference layer.</p>'
        '</div>'
        % (format(manifest['total_words'], ','), len(chapters), scenes,
           sum(len(s['docs']) for s in sections)))

    body.append('<p class="count" id="count"></p>')
    body.append('<div class="nores hidden" id="nores">No document contains '
                '“<span id="nores-term"></span>”.</div>')

    for s in sections:
        for d in s['docs']:
            body.append(
                '<section class="doc" id="%s" data-title="%s">'
                '<p class="eyebrow">%s</p>%s'
                '<p class="count" style="margin-top:18px">Source: <code>%s</code></p>'
                '</section>'
                % (d['id'], mdlite.esc(d['title']), mdlite.esc(s['name']),
                   d['body'], mdlite.esc(d['path'])))

    shell = """<div class="bar"><div class="bar-row">
<button class="btn" id="menu" aria-label="Contents">☰</button>
<input id="q" type="search" inputmode="search" autocapitalize="off" autocorrect="off"
       spellcheck="false" placeholder="Search the codex…" aria-label="Search the codex"/>
<button class="btn" id="theme" aria-label="Toggle light or dark">◐</button>
</div></div>
<div class="scrim" id="scrim"></div>
<nav class="drawer" id="drawer" aria-hidden="true">{nav}</nav>
<main>{body}</main>
<button class="top" id="top" aria-label="Back to top">↑</button>
<style>{css}</style>
<script>{js}</script>""".format(nav='\n'.join(nav), body='\n'.join(body), css=CSS, js=JS)

    if fragment:
        return '<title>Legend of Litiguh — Master Codex</title>\n' + shell

    return """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>
<meta name="apple-mobile-web-app-capable" content="yes"/>
<meta name="apple-mobile-web-app-title" content="LoL Codex"/>
<meta name="apple-mobile-web-app-status-bar-style" content="default"/>
<meta name="theme-color" content="#fbfaf7" media="(prefers-color-scheme: light)"/>
<meta name="theme-color" content="#14140f" media="(prefers-color-scheme: dark)"/>
<meta name="description" content="Legend of Litiguh master codex — world, series design, and craft notes."/>
<title>Legend of Litiguh — Master Codex</title>
</head>
<body>
{shell}
</body>
</html>
""".format(shell=shell)


if __name__ == '__main__':
    frag = '--fragment' in sys.argv
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out = Path(args[0]) if args else ROOT / 'dist' / 'LoL-Codex-Mobile.html'

    sections, manifest = build_docs()
    html = render(sections, manifest, fragment=frag)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, 'utf-8')
    print('%s  %.0f KB  %d sections  %d documents%s'
          % (out, len(html.encode('utf-8')) / 1024, len(sections),
             sum(len(s['docs']) for s in sections), '  (fragment)' if frag else ''))
