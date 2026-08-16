# Legend of Litiguh — the workbench

The **software** for revising and republishing the **Legend of Litiguh** series by
B. L. Barkey: a derivation pipeline that turns a finished novel into structured data, and a
macOS app that runs the second-edition pass over it.

## This repo does not contain the book

*Stone of Matter* (ISBN 978-1-0934221-6-0, 2019) and *Stone of Water*
(ISBN 978-1-6778751-0-8) are published, all-rights-reserved works. The manuscripts, the
world codex, the screenplays and the publishing dossier live in a **private** companion
repo, `Sparkey333/Legend-of-Litiguh-Content`. Read [`NOTICE`](NOTICE) — it says exactly what
is licensed here and what is not, and records a licensing error that was corrected on
2026-08-11.

**A clone of this repo alone cannot build the app.** That is intended. With access to the
content repo:

```bash
git clone https://github.com/Sparkey333/Legend-of-Litiguh-Content.git ../Legend-of-Litiguh-Content
bash tools/link-content.sh          # symlinks books/ shared/ dist/ into place
python3 -m pip install -r tools/requirements.txt
python3 tools/build-app-data.py && python3 tools/build-manuscript.py
cd app && npm ci && npm run build
python3 ../tools/check-static-build.py .
```

Without it, `tools/` and `app/src/` are still readable, and
[`tools/check-static-build.py`](tools/check-static-build.py) is worth stealing if you ship a
TanStack Start app inside Tauri — see the comment at the top of `app/vite.config.ts` for the
failure it exists to catch.

---


> **New here?** Read [`HANDOFF.md`](HANDOFF.md) — current state, what is open,
> what is blocked, and how to continue. Then [`shared/CANON-AUTHORITY.md`](shared/CANON-AUTHORITY.md).

## Layout

```
shared/                     Everything that outlives a single book
  world-codex/              Cosmology, magic system, characters, locations, factions,
                            culture, timeline — the single source of truth
  series-bible/             Series arc, book slots, continuity rules, naming conventions
  craft-influences/         Tolkien and Rothfuss craft notes, applied to this world
  method-templates/         Blank Snowflake + Hero's Journey templates for Books 2-3

tools/                      The pipeline: extractors, builders, and two guards
app/                        The desktop app — TanStack Start in a Tauri 2 shell
  src/routes/republish.tsx  The point of the whole thing: revision passes,
                            editions, channel matrix, rights blockers
inbox/                      Drop zone for material not yet ingested

books/  shared/  dist/      NOT IN THIS REPO — symlinks into the private content
                            repo, created by tools/link-content.sh
```

### In the content repo

```
books/book-01-stone-of-matter/
  manuscript/               42 Markdown files, derived from the source .docx
  story-design/             Snowflake steps 1-10 and the Hero's Journey map
  adaptations/              The 8-episode television screenplay
  metadata/                 Source .docx, chapter manifest, entity index
shared/world-codex/         World facts, marked CANON / IMPLIED / OPEN
shared/publishing/          Editions, listings, rights, revision brief, channels
dist/                       EPUB, mobile codex, workbook, distributable bundle
```

## On a phone

Two files, because reading a novel and checking a fact are different jobs.

| File | For | How |
|---|---|---|
| `dist/Stone-of-Matter.epub` | Reading the novel | AirDrop or email it, tap **Copy to Books**. Reflowable, so font, size, and night mode are yours; Books does the bookmarks and full-text search |
| `dist/LoL-Codex-Mobile.html` | Checking a fact mid-draft | Save to Files, or open the hosted copy and **Add to Home Screen**. Search across all 39 reference documents, works with no signal |

Both are built from the same derived Markdown — see `tools/README.md`.

## Where to start

| You want to… | Go to |
|---|---|
| Import Book 1 into Scrivener | `books/book-01-stone-of-matter/scrivener/README.md` |
| Read the manuscript | `books/book-01-stone-of-matter/manuscript/` |
| Read it on a phone or e-reader | `dist/Stone-of-Matter.epub` |
| Carry the codex offline | `dist/LoL-Codex-Mobile.html` |
| Check a name, place, or rule | `shared/world-codex/` |
| See the story skeleton | `books/book-01-stone-of-matter/story-design/` |
| Plan Book 2 or 3 | `shared/series-bible/` + `shared/method-templates/` |
| Re-run the extraction | `tools/README.md` |

## Book 1 at a glance

| | |
|---|---|
| Title | *Stone of Matter* (Legend of Litiguh, Book 1) |
| Author | B. L. Barkey |
| Published | 2019, Wolf Den Publishing — ISBN 9781093422160 |
| Length | 194,674 words |
| Structure | Prologue + 37 chapters + Epilogue, across 4 Parts |
| Scene units | 96 (chapters subdivide with Roman-numeral section breaks) |
| POV | Third limited, primarily Ammon; Interlude chapters shift to the celestial tier |

### Parts

| Part | Title | Chapters | Words | Scenes |
|---|---|---|---|---|
| I | The Wind Caves | Prologue – XII | 52,525 | 29 |
| II | Leviticum | XIII – XXI | 48,802 | 22 |
| III | Dark Windows | XXII – XXVIII | 40,712 | 18 |
| IV | Trials of Guardians | XXIX – Epilogue | 52,385 | 27 |

---

## Provenance

Everything in `books/book-01-stone-of-matter/manuscript/` is derived mechanically from
`books/book-01-stone-of-matter/metadata/StoneOfMatter_Paperback_SOURCE.docx` by `tools/extract.py`. No prose was
rewritten, reordered, or edited. Word counts reconcile against the source to within the
~600 words of front matter, part-divider pages, and headings that the extractor
deliberately routes elsewhere.

The story-design and codex documents under `shared/` and `story-design/` are **analysis**
— written from the finished text, describing what the novel does. They are reference and
planning scaffolding, not part of the manuscript.
