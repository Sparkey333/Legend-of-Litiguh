#!/usr/bin/env python3
"""Generate Snowflake Step 8 (scene list) from the extracted manuscript."""
import json, os, re, sys, glob

ROOT = sys.argv[1]
MAN = os.path.join(ROOT, 'metadata/chapter-manifest.json')
MS = os.path.join(ROOT, 'manuscript')
OUT = os.path.join(ROOT, 'story-design/snowflake/step-08-scene-list.md')

m = json.load(open(MAN))
chapters = [c for c in m['chapters'] if c['kind'] != 'back']

PART_TITLE = {'I': 'The Wind Caves', 'II': 'Leviticum',
              'III': 'Dark Windows', 'IV': 'Trials of Guardians'}

# Point-of-view detection: first named character in each scene.
NAMES = ['Ammon', 'Mikael', 'Gwendolyn', 'Gwen', 'Torin', 'Lyon', 'Bastion', 'Jonah',
         'Chalice', 'Maison', 'Sadie', 'Krystal', 'Tobias', 'Kokua', 'Naomi', 'Bozolf',
         'Kodin', 'Jaqlin', 'Celia', 'Liz', 'Nala', 'Matteo']


def scenes_of(path):
    txt = open(path).read()
    txt = re.sub(r'^#.*$', '', txt, flags=re.M)
    parts = re.split(r'^\* \* \*$', txt, flags=re.M)
    return [p.strip() for p in parts if p.strip()]


def pov_of(scene):
    best, bestpos = None, 10 ** 9
    for n in NAMES:
        mo = re.search(r'\b' + n + r'\b', scene)
        if mo and mo.start() < bestpos:
            best, bestpos = n, mo.start()
    return best or '—'


def opening(scene):
    first = re.sub(r'\s+', ' ', scene.split('\n')[0]).strip()
    first = re.sub(r'[*_]', '', first)
    return (first[:96] + '…') if len(first) > 96 else first


rows = []
sid = 0
for c in chapters:
    path = os.path.join(MS, c['folder'], c['file'])
    scs = scenes_of(path)
    for i, s in enumerate(scs, 1):
        sid += 1
        rows.append(dict(
            sid=sid, part=c['part'], chapter=c['name'],
            subtitle=c['subtitle'].title() if c['subtitle'] else '',
            n=i, of=len(scs), words=len(s.split()),
            pov=pov_of(s), opening=opening(s)))

lines = [
    "# Snowflake Step 8 — Scene List",
    "",
    "Every scene in *Stone of Matter*, generated directly from the manuscript by",
    "`tools/scenelist.py`. Scene boundaries are the Roman-numeral section breaks the author",
    "used inside chapters; a chapter with no internal break is one scene.",
    "",
    "**POV** is the first named character to appear in the scene — a mechanical heuristic, and",
    "right the large majority of the time. Verify before relying on it for a specific scene.",
    "",
    f"**{len(rows)} scenes · {sum(r['words'] for r in rows):,} words · "
    f"{len(chapters)} chapters · 4 parts**",
    "",
]

# summary tables
lines += ["## Scene weight by part", "",
          "| Part | Title | Scenes | Words | Mean scene |", "|---|---|---|---|---|"]
for p in ['I', 'II', 'III', 'IV']:
    rs = [r for r in rows if r['part'] == p]
    w = sum(r['words'] for r in rs)
    lines.append(f"| {p} | {PART_TITLE[p]} | {len(rs)} | {w:,} | {w // len(rs):,} |")
lines.append("")

longest = sorted(rows, key=lambda r: -r['words'])[:10]
lines += ["## The ten longest scenes", "",
          "Sustained single-scene stretches — the book's set pieces.", "",
          "| # | Chapter | Scene | Words | POV |", "|---|---|---|---|---|"]
for r in longest:
    lines.append(f"| {r['sid']} | {r['chapter']} *{r['subtitle']}* | "
                 f"{r['n']}/{r['of']} | {r['words']:,} | {r['pov']} |")
lines.append("")

povc = {}
for r in rows:
    povc[r['pov']] = povc.get(r['pov'], 0) + 1
lines += ["## Scenes by POV (heuristic)", "", "| Character | Scenes |", "|---|---|"]
for k, v in sorted(povc.items(), key=lambda kv: -kv[1]):
    lines.append(f"| {k} | {v} |")
lines.append("")

lines += ["---", "", "## Full scene list", ""]
cur = None
for r in rows:
    if r['part'] != cur:
        cur = r['part']
        lines += ["", f"### Part {cur} — {PART_TITLE[cur]}", "",
                  "| # | Chapter | Scene | Words | POV | Opens |",
                  "|---|---|---|---|---|---|"]
    title = f"{r['chapter']}" + (f" *{r['subtitle']}*" if r['subtitle'] else "")
    op = r['opening'].replace('|', '\\|')
    lines.append(f"| {r['sid']} | {title} | {r['n']}/{r['of']} | {r['words']:,} | "
                 f"{r['pov']} | {op} |")

open(OUT, 'w').write("\n".join(lines) + "\n")
print(f"wrote {OUT}: {len(rows)} scenes")
