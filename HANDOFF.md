# Handoff — Legend of Litiguh

Everything a new repo, a new collaborator, or a new agent needs to pick this up without
re-deriving it. Written at the end of a working session; **17 commits** on
`claude/litiguh-manuscript-org-1nr8t7`.

---

## 1. What this is

A master codex for the **Legend of Litiguh** series, and the workbench for revising and
republishing it. Book 1, *Stone of Matter*, is fully ingested: 194,424 body words, 39
chapters, 96 scenes.

**Two corrections to what this file used to say.** *Stone of Water* is not "scaffolded,
awaiting source material" — it has been **published since 2019** (ISBN 9781677875108, Kindle
B082XK76QB); its manuscript simply lives in the local archive rather than here. And the
**CIPA EVVY Book Award claim is unsubstantiated** — the documented award is a Wishing Shelf
Red Ribbon. See `shared/publishing/rights.json`; the EVVY is still printed in six places
including the app's home page and must be produced or struck.

It is not a folder of notes. It is a **derivation pipeline** with guards:

```
source .docx ──► extractors ──► metadata JSON ──► codex prose ──► app / workbook / vault
                                    ▲                  │
                                    └──── guards ──────┘
                                    (numbers must agree)
```

The single organising rule: **facts live in exactly one place, and everything downstream is
generated.** Read `shared/CANON-AUTHORITY.md` before editing any world fact — it is the
seven-row ladder that says which file wins when two disagree.

---

## 2. State, counted

| Area | Count |
|---|---|
| Books | 88 files — manuscript, metadata, adaptations, story design |
| Shared codex | 27 files — world, cosmology, characters, series bible |
| Tools | 17 Python + 2 shell |
| App routes | 9 live |
| Generated data | 12 JSON files |

**The novel.** 4 Parts, 39 chapters, 96 scenes, 194,424 body words.
**The screenplay.** 8 episodes, 289 pages, 62,252 words — verified page-by-page against the
delivered PDFs. 100 scenes, 66 speaking characters, 53 locations.
**The conform.** 54 strong / 27 weak / 19 unmatched novel↔screen scene pairs, all **PROPOSED**.

### Snowflake ladder — 5 complete, 5 partial

| Step | State |
|---|---|
| 1, 2, 4, 8, 10 | Complete |
| 3 | 7 of the load-bearing cast |
| 5 | **2 of 7** character synopses |
| 6 | Drafted; 2 open items remain |
| 7 | Router; 4 of ~8 dossiers now exist |
| 9 | **6 briefs of 96** scenes |

### Screenplay ladder — 2 complete, 2 partial, 2 open, 1 deferred

Scene tier complete and extracted. **Act and sequence tiers are ABSENT** — for television
that is a real gap, since act-outs are what make a script schedulable.

---

## 3. The guards — run these before committing

```bash
python3 tools/check-canon.py    # numbers in prose vs the manuscript index
python3 tools/check-links.py    # every citation resolves
```

`check-canon` passes. `check-links` reports **7 dead references, all in vendored content** —
the TanStack starter's README and the Studio's own notes. Nothing in the codex is broken.

Everything else regenerates:

```bash
python3 tools/build-atlas.py books/book-01-stone-of-matter app/src/data/atlas.json
python3 tools/build-screenplay.py books/book-01-stone-of-matter app/src/data/screenplay.json
python3 tools/build-memory-index.py books/book-01-stone-of-matter app/src/data/memory.json
python3 tools/build-worlds.py
python3 tools/build-distillation.py books/book-01-stone-of-matter app/src/data/distillation.json
python3 tools/build-workbook.py    # dist/LoL-Master-Reference.xlsx
python3 tools/build-obsidian.py    # dist/obsidian-vault/ (gitignored)
```

---

## 4. What this session corrected

Institutional memory. **Every one of these was caught by a program or by reading the literal
prose — none by careful recollection.** That is the argument for the guards.

| Was believed | Is true | Caught by |
|---|---|---|
| Novel has 41 chapters | **39** | `check-canon.py` |
| Lumena is a place on Cephas | **Jonah's little sister** | grep of the prose |
| Venetia is a place, then "the world itself" | **Conqueror's lover, the Prison of Voids** | grep — corrected twice |
| Monoruin is island geography | **A separate landmass** Cephas drifted from | grep |
| Eps 5–7 cover Ch. XV–XXVIII | **Ch. XXIII–XXXIII** — the old map was ~8 chapters early | scene conform |
| The season interleaves Part II | **Strictly in chapter order.** My own claim, retracted | scene conform |
| Mikael's fate unknown | **Alive.** Separation, not death — Ammon leaves | prose, Ch. XXXV + closing |
| Tauri scaffold ready to build | Failed on a **non-RGBA icon** | `cargo check` |
| `/manuscript` worked | **500 on every request** — Supabase leftover | route test |

Three relative-path citation errors were also mine. **Convention going forward: cite from the
repo root, not with `../../`.**

### Canon discovered

- **The Prison.** A Creation Stone is not carried — it is housed in a person, and that person
  is that Stone's Prison. *She will be a part of the Stone of Voids forever.* This is the
  cosmology stating the book's own thesis: power is not wielded without being inhabited by it.
- **Jinn** is the Morningstar's name.
- **Maison is inhabited** — *the spirit inside Maison, and the person he looked on the
  outside, were not the same being* — and he is inside the circle. The thesis in one character.

---

## 5. Open, ranked

1. **Confirm the conform.** 27 weak + 19 unmatched scene pairs in `app/src/data/memory.json`.
   Everything else is derived or verified; this is the only place something is asserted but
   unchecked. Mark confirmed rows so they stop being re-proposed.
2. **Snowflake step 9** — classify all 96 scenes proactive/reactive. Worth more than six more
   long briefs, because pacing problems show up in the alternation.
3. **Snowflake step 5** — Mikael's own telling first. He is the price of the ending and no
   document tells the book from his side.
4. **Dossiers** — `lyon.md`, `bastion.md`, `sadie.md`. Shape: `shared/world-codex/characters/ammon-arcanum.md`.
5. **Screenplay act breaks** — absent, and needed before the script is schedulable.
6. **Two conform gaps** — Ch. XXV *Glowfish* has no strong pair; Ch. XXXVII and the Epilogue
   sit past Ep 8's last match, so the season may end before the novel does.
7. **Series bible** — Book II is *Stone of Water*, Book III *Stone of Dominion*. Everything
   Books 2–3 inherit rests on that being right.

### Known broken

- **`app/src/routes/cell.$id.tsx` returns 500.** Unlinked orphan from the abandoned Supabase
  layer, same cause as the old `/manuscript`. Not in the nav, so not user-visible. Either
  rebuild it on local data the way `/manuscript` was, or delete it — a product call, left
  deliberately un-made.

---

## 6. Blocked, and why

**The macOS `.dmg` cannot be built in a Linux container.** Tauri shells out to `hdiutil` and
`codesign`, which are macOS-only. There is no flag or cross-compile.

**Solved, not worked around:** `.github/workflows/build-macos.yml` builds it on a
`macos-latest` runner. Every push to the branch produces a universal `.dmg` as a workflow
artifact (90 days); a `v*` tag attaches it to a Release for a permanent link. Locally, on a
Mac:

```bash
cd app && npm install && npm install -D @tauri-apps/cli && npx tauri build
```

**The `.dmg` is unsigned until an Apple Developer ID exists.** The workflow reads six
secrets and signs, notarizes, staples, and *verifies* (`codesign --verify --deep --strict`
plus `spctl --assess`) when `APPLE_CERTIFICATE` is present; with no secrets it takes a
separate build path that sets no `APPLE_*` variables at all and ships an unsigned `.dmg`
with a warning. Obtaining the certificate is the one step that cannot be automated —
`docs/CODE-SIGNING.md` is the five-step guide.

Note for anyone editing that workflow: the two build steps look redundant and are not.
Tauri decides to sign by checking whether `APPLE_CERTIFICATE` is *set*, not whether it holds
anything, so a single step with `APPLE_CERTIFICATE: ${{ secrets.APPLE_CERTIFICATE }}` and no
secret configured defines it as an empty string and the bundle dies in `security import`.
That regression happened once already.

**Generated media could not be committed.** The session environment's network policy returns
403 on the Higgsfield CDN. 13 clips and 3 UI assets exist and are recorded with URLs and
durable job IDs in `app/src/data/footage.json` and `ui-assets.json` — download and drop them
at each entry's `install_to` path. The seven-stone app icon is flagged **unverified**: image
models miscount, and nobody has looked at it.

**Lovable never synced to GitHub.** `origin/main` is still a single initial commit.

---

## 7. Repo layout

```
books/book-01-stone-of-matter/
  manuscript/            39 chapters as Markdown — DERIVED, never hand-edit
  metadata/              the .docx source, chapter manifest, entity index  ← truth
  adaptations/           8 screenplay PDFs (authoritative) + extracted text
  story-design/
    snowflake/           the 10 steps, each with a status and a next iteration
    screenplay-ladder/   the same treatment for the screen
shared/
  CANON-AUTHORITY.md     ← read this first
  world-codex/           world facts. Marked CANON / IMPLIED / OPEN
  series-bible/          rules binding every book and medium
tools/                   extractors, builders, and the two guards
app/                     TanStack Start app, 9 routes, + src-tauri desktop shell
studio/                  vendored Next.js production app (Electron, Drive OAuth)
dist/                    generated views — workbook, EPUB, mobile codex
```

Two desktop builds exist on purpose: `app/src-tauri` is the offline codex, `studio/` keeps
its Electron shell because it needs network and OAuth.

---

## 8. Branch and PR

Branch `claude/litiguh-manuscript-org-1nr8t7`, 17 commits, tracked by **draft PR #2**.
**PR #1** is the Cursor Studio branch, whose content is vendored into this one at `studio/` —
close it rather than merge both.

`origin/main` has never been merged into. Merging PR #2 is what makes this the mainline.

### Handing off to a new repo

```bash
git clone --branch claude/litiguh-manuscript-org-1nr8t7 <old> && cd <clone>
git remote set-url origin <new-repo>
git push -u origin HEAD:main
python3 tools/check-canon.py && python3 tools/check-links.py    # prove it arrived intact
```

History is worth carrying: the commit messages record *why* each correction was made, which
is the part that cannot be re-derived from the files.

---

## 9. If you read one thing

`shared/CANON-AUTHORITY.md`. Every mistake in the table above came from a fact living in two
places, or from a number being remembered instead of counted.
