# Repo guide

Master codex for the **Legend of Litiguh** series. Book 1 (*Stone of Matter*) is fully
ingested. Book 2 (*Stone of Water*) is **published but not ingested** — its manuscript is in
the local archive, not this repo. Book 3 is scaffolded.

**Book 1 is a published product, not a draft.** ISBN 9781093422160, 2019, with a Kindle
edition, an ACX audiobook, reviews, and an award. The purpose of the app is revising it and
republishing it — see `shared/publishing/` for editions, rights, and the revision brief.

## Ground rules

1. **The manuscript is derived, never hand-edited.** Everything in
   `books/*/manuscript/` comes from `tools/extract.py` reading the source `.docx`. To change
   the manuscript, change the source or the extractor, then re-run. Never edit the Markdown
   in place — the next run will silently overwrite it.

2. **World facts live in exactly one place: `shared/world-codex/`.** Books cite it; they do
   not restate it. A fact that appears in two files will drift.

3. **Story-design docs are analysis, not manuscript.** The Snowflake steps for Book 1 were
   reconstructed backwards from the finished novel. They describe what the book does.

4. **Every number in prose should be checked against the data**, not remembered.
   `books/*/metadata/chapter-manifest.json` and `entity-index.json` are the sources of
   truth for counts.

5. **Mark inference.** The codex uses **CANON** / **IMPLIED** / **OPEN**. Keep it up.

## Regenerating

```bash
pip install python-docx pypdf
python3 tools/extract.py books/book-01-stone-of-matter/metadata/StoneOfMatter_Paperback_SOURCE.docx books/book-01-stone-of-matter/manuscript
mv books/book-01-stone-of-matter/manuscript/_manifest.json books/book-01-stone-of-matter/metadata/chapter-manifest.json
mv books/book-01-stone-of-matter/manuscript/_front-matter.md books/book-01-stone-of-matter/manuscript/00-Front-Matter.md
python3 tools/entities.py books/book-01-stone-of-matter/manuscript && mv entities.json books/book-01-stone-of-matter/metadata/entity-index.json
python3 tools/scenelist.py books/book-01-stone-of-matter
```

## App data

The app reads generated JSON, never the manuscript directly. Regenerate after any change to
the source or the codex:

```bash
python3 tools/build-atlas.py books/book-01-stone-of-matter app/src/data/atlas.json
python3 tools/build-screenplay.py books/book-01-stone-of-matter app/src/data/screenplay.json
python3 tools/build-distillation.py books/book-01-stone-of-matter app/src/data/distillation.json
python3 tools/build-memory-index.py books/book-01-stone-of-matter app/src/data/memory.json
python3 tools/check-links.py
```

`atlas.json` is the Cephas Island gazetteer with mention counts and quoted prose per place.
`screenplay.json` is the 8-episode adaptation parsed into scenes, cues, and locations — the
PDFs stay authoritative, the extracted text is for searching and diffing only.

`distillation.json` is the state of both ladders, parsed out of each step's own
`**Status:**` marker — to change a status, edit the step, never the JSON.

`memory.json` is the cross-medium retrieval index and the PROPOSED novel-to-screenplay
scene conform. Alignment is lexical evidence with a score and a confidence per pair; nothing
in it is canon until a human marks it CONFIRMED.

**`shared/CANON-AUTHORITY.md` answers the only question that matters when two documents
disagree: which one is right.** Read it before editing any world fact.

```bash
python3 tools/check-canon.py       # numbers in prose vs the manuscript index
python3 tools/check-links.py       # every citation resolves
python3 tools/build-workbook.py    # dist/LoL-Master-Reference.xlsx
python3 tools/build-obsidian.py    # dist/obsidian-vault/
```

`check-canon.py` is the guard for the repo's central rule. It exits non-zero when codex prose
states a count the manuscript does not support.

The workbook and the Obsidian vault are both **views with no authority**. Edits made in
either are lost on the next run.

`tools/check-links.py` verifies every cross-reference in the codex resolves. Run it before
committing codex changes; it exits non-zero on a dead reference. A path that `.gitignore`
deliberately excludes is not counted — documenting where an untracked file goes is the
opposite of a dead link.

## The app card

```bash
python3 tools/build-app-card.py       # dist/LoL-App-Card.html + .json
```

Where the project stands, on one page: the shipping ladder (build → sign → notarize →
staple → release), the credential ledger, feature parity across the six surfaces, and what is
still outstanding with who can clear it. `/app-card` is the skill that runs it and downloads
the result.

Same split as everything else. `app-card/<slug>.json` is **policy** — human decisions, edited
by hand. Counts, ladder tallies, guard verdicts and git state are **derived** at build time
and never written there. **No credential value may be stored in the tracked card**; it records
presence and where to go get it, and the builder exits non-zero rather than render a secret.
Real values go in `app-card/local.json`, which is gitignored.

`app/src/data/mediums.json` is hand-maintained: it is the conversion contract between
novel, screenplay, manga, anime, and game. It is policy, not derived data.

See `tools/README.md` for what the extractor keys on and the four non-obvious decisions it
makes.

## Mobile editions

```bash
python3 tools/build-epub.py books/book-01-stone-of-matter dist/Stone-of-Matter.epub
python3 tools/build-mobile-codex.py
```

`Stone-of-Matter.epub` is the novel for Apple Books; `LoL-Codex-Mobile.html` is the
reference layer as one offline page. Both are derived — same rule as the manuscript, never
hand-edit them. They share `tools/mdlite.py`.

## Rebuilding the distributable

```bash
bash tools/build-codex-zip.sh
```

Produces `dist/master-codex-LoL-1-SoM.zip`, rebuilding both mobile editions first and
carrying them in the bundle under `mobile/`.
