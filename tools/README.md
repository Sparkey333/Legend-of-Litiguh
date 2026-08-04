# Tools

Every derived file in this repository is reproducible from the source `.docx`. Nothing is
hand-transcribed.

```bash
pip install python-docx pypdf

# 1. Manuscript -> per-chapter Markdown + manifest
python3 tools/extract.py \
  books/book-01-stone-of-matter/metadata/StoneOfMatter_Paperback_SOURCE.docx \
  books/book-01-stone-of-matter/manuscript

# 2. Entity index (proper nouns, counts, first appearance)
python3 tools/entities.py books/book-01-stone-of-matter/manuscript
mv entities.json books/book-01-stone-of-matter/metadata/entity-index.json

# 3. Snowflake Step 8 scene list
python3 tools/scenelist.py books/book-01-stone-of-matter

# 4. Mobile editions
python3 tools/build-epub.py books/book-01-stone-of-matter dist/Stone-of-Matter.epub
python3 tools/build-mobile-codex.py            # -> dist/LoL-Codex-Mobile.html
```

`extract.py` writes `_manifest.json` and `_front-matter.md` into the output directory; both
are relocated into `metadata/` and `books/book-01-stone-of-matter/manuscript/00-Front-Matter.md` respectively.

---

## `extract.py` — the decisions it makes

The source is a print-ready paperback file, and print files encode things structurally that
plain text does not. Four cases needed real handling.

### 1. Drop caps

The typesetter split each chapter's first letter into its own paragraph so it could be
styled as a drop cap:

```
"T"
"wo beings stood upon the perpetually burning star called Sun…"
```

These are rejoined. A naive extractor produces *"wo beings stood…"* for every chapter in the
book.

### 2. Drop caps that are also Roman numerals — the subtle one

The author marks scene breaks inside chapters with a bare Roman numeral on its own line
(`II`, `III`, `IV`). That collides with drop caps whose letter happens to be a Roman
character — `I`, `V`, `X`, `L`, `C`, `D`, `M`.

There are **eight** such single-letter paragraphs in the novel. Five are drop caps and three
are genuine scene markers:

| Para | Letter | Followed by | Verdict |
|---|---|---|---|
| 1051 | `V` | "He strummed the opening arrangement…" | scene marker |
| 1376 | `V` | "As the story ended…" | scene marker |
| 2326 | `I` | "t was expected of the younglings…" | **drop cap** — *It* |
| 2488 | `V` | "oices interrupted their reverie…" | **drop cap** — *Voices* |
| 3079 | `M` | "aster Lyon sat in his dimly-lit study…" | **drop cap** — *Master* |
| 3645 | `M` | "ikael and Bastion were waiting…" | **drop cap** — *Mikael* |
| 4253 | `L` | "yon left the Gathering…" | **drop cap** — *Lyon* |
| 5612 | `V` | "Ammon ate dinner with his family…" | scene marker |

**Disambiguation rule:** a drop cap is continued by the rest of its own word, so the next
body paragraph starts **lowercase**. A scene marker is followed by a new sentence, which
starts **uppercase**. The rule classifies all eight correctly.

Without it, five chapters open with *"t was expected"*, *"oices interrupted"*, *"aster Lyon
sat"*, *"ikael and Bastion"*, and *"yon left"* — and the scene count comes out at 98 instead
of the correct **96**.

### 3. Inverted italics

554 paragraphs are ≥60% italic — dreams, telepathy, scripture, remembered voices. 107 of
those contain words dropped back to **roman** for contrast:

```
run0 italic=True   "…Morning entered a realm that "
run1 italic=None   "your"
run2 italic=True   " father fears. "
run3 italic=None   "My"
run4 italic=True   " father dared to conquer the darkness…"
```

Treating italic runs as emphasis inverts the author's intent and produces broken Markdown
(`that* your *father`). Instead, a paragraph at or above 60% italic is wrapped whole in `*`,
and the roman runs inside are marked `**` — reading as bold-italic against italic, which
preserves the contrast Markdown cannot otherwise express.

To find these paragraphs for a print pass (matches most of them; the source count is 107):

```bash
grep -rn '^\*.*\*\*.*\*\*.*\*$' books/book-01-stone-of-matter/manuscript --include=*.md
```

### 4. Structure

- **Parts** are unmarked in the style sheet — they are centred `Normal` paragraphs
  (`PART I` / `THE WIND CAVES`) between chapters. Located by index and used as folder
  boundaries.
- **Chapter subtitles** appear in two different styles across the book
  (`CSP - Chapter Title` for most, centred `Normal` for Chapter XIV). Both are handled.
- **The closing `REVIEW` note** sits after the Epilogue with no `Heading 1`, so it would be
  swallowed into the Epilogue's prose. It is promoted to a boundary and routed to
  `books/book-01-stone-of-matter/manuscript/Back-Matter/Review.md`.

---

## Verification

Checks run against the output:

| Check | Result |
|---|---|
| Word count vs. source | 194,674 extracted; 195,290 raw in the `.docx`. The ~600-word delta is front matter, part-divider pages, and headings, all routed elsewhere |
| Author's own stated length | *"over 190,000 words"* (Acknowledgements) ✓ |
| Emphasis balance | 0 lines with an odd asterisk count, across 10,418 lines |
| Chapter count | 39 (Prologue + 37 + Epilogue) — matches the source table of contents exactly |
| Scene count | Manifest and `scenelist.py` independently agree at 96 |
| Mangled openings | 0 |

## `entities.py`

Mines capitalised tokens, masking sentence-initial words to reduce false positives, and
emits frequency, first appearance, and chapter spread. Feeds the world codex — every count
quoted in `shared/world-codex/` comes from here.

The stop-word list is tuned for this text; extend it rather than post-filtering.

## `mdlite.py`

A deliberately small Markdown→HTML converter shared by the two mobile builders. It
handles exactly the constructs this repository uses — surveyed, not guessed — and passes
anything else through as a paragraph rather than dropping it.

The one subtlety: code spans are swapped for placeholders *before* emphasis is applied.
Splitting on code spans first would strand each `**` without its partner, so a line like
``**see `foo.md` first**`` would silently lose its bold.

## `build-epub.py`

Manuscript → reflowable EPUB 3, for Apple Books and any other reader.

- **Reflowable, not fixed-layout.** The reader owns font, size, spacing, and night mode,
  which is the entire point on a phone.
- **Drop caps are re-applied by the reader, not baked in.** The extractor rejoined them
  into ordinary words; the EPUB stylesheet leaves them alone.
- **Scene breaks** render as a centred `* * *` via a CSS `:after`, so they survive a
  reflow that would break a hard-coded blank line.
- **Cover** is composited from `metadata/source-images/image1.png` onto a 1600×2560
  canvas — the source title page is ~1:2.2 and library grids want ~1:1.6, so it is padded
  rather than cropped. The island map ships as a full-page plate.
- **Reproducible.** Archive timestamps are pinned and the identifier is fixed, so
  rebuilding does not mint a new book. `dcterms:modified` honours `SOURCE_DATE_EPOCH`.

Verified against the source: all **39 chapters are byte-identical in prose** to their
Markdown, comparing with inline tags stripped and block tags treated as whitespace.

## `build-mobile-codex.py`

The reference layer → one self-contained HTML page, sized for a phone.

CSS, JavaScript, and the island map are all inlined, so the page works with no network
and passes a strict CSP. Client-side search covers all 39 documents; tables scroll inside
their own container so the page body never scrolls sideways; light and dark both ship,
following the system with a manual override.

`` `path/to/doc.md` `` code spans become in-page links wherever they resolve to a bundled
document — 56 of them currently.

Pass `--fragment` for a body-only build when the page is being hosted rather than saved.

The **novel is deliberately not included**: Apple Books does paging, bookmarks, and
full-text search over 194,674 words better than a web page can. Reference here, prose in
the EPUB.

## `scenelist.py`

Splits on `* * *`, counts words per scene, and assigns a POV by first named character. The
POV column is a **heuristic** — correct the large majority of the time, wrong when a scene
opens on someone other than its viewpoint character. It is labelled as such in the output.
