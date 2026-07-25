# Importing *Stone of Matter* into Scrivener

The manuscript is already in the shape Scrivener wants: **one Markdown file per chapter**,
in **four Part folders**, named so they sort correctly.

```
manuscript/
  00-Front-Matter.md
  Part-I-The-Wind-Caves/      00-Prologue.md … 12-Chapter-XII-Sleepwalker.md
  Part-II-Leviticum/          13-… 21-…
  Part-III-Dark-Windows/      22-… 28-…
  Part-IV-Trials-Of-Guardians/ 29-… 38-Epilogue.md
  Back-Matter/                Acknowledgements.md, About-The-Author.md, Review.md
```

---

## Method 1 — Import the folder structure (recommended)

This preserves the Parts as folders in the Binder.

1. **File → New Project → Fiction → Novel with Parts.** Name it `Stone of Matter`.
2. Delete the placeholder `Chapter One` / `Part One` documents Scrivener creates in `Draft`.
3. **File → Import → Files…**
4. Select the four `Part-*` folders **and** `00-Front-Matter.md` and the `Back-Matter`
   folder. Import them into `Draft` (or `Manuscript`).
5. Scrivener creates one folder per Part and one document per chapter, in filename order.

**Order matters.** Import the Parts one at a time, I → II → III → IV, if your Scrivener
version does not preserve alphabetical folder order on multi-select.

## Method 2 — Import and Split

If you would rather have one document per chapter without the Part folders, concatenate
first and let Scrivener split on the headings:

```bash
cd books/book-01-stone-of-matter/manuscript
cat Part-*/*.md > /tmp/stone-of-matter-full.md
```

Then **File → Import → Import and Split…**, and set the split marker to `#`.

## Method 3 — Scene-level granularity

The manuscript marks the author's own scene breaks with `* * *` on its own line — 96 scenes
across 39 chapters. To get one Scrivener document per scene, use **Documents → Split → at
Selection** on each break, or split on `* * *` with Import and Split.

Recommended only if you plan to reorder scenes. For reading and revision, chapter-level is
easier to navigate.

---

## After import

### Set the Section Types

Scrivener compiles based on Section Type, so set these once:

| Binder item | Section Type |
|---|---|
| `Part-*` folders | **Part** |
| Chapter documents | **Chapter** |
| `00-Prologue`, `38-Epilogue` | **Chapter** (or a custom *Front/Back Section*) |
| `00-Front-Matter`, `Back-Matter/*` | **Front Matter** / **Back Matter** — and move these *outside* `Draft` |

### Titles

Each file opens with an `H1` chapter number and an `H2` subtitle:

```markdown
# CHAPTER XVII

## Circles Of Life

*Threesday*
```

If you prefer Scrivener's own title handling, strip the `#` lines on import (**Import and
Split** does this when it uses the heading as the document title) and let the compile format
generate chapter headings from document titles instead. Keep the `H2` subtitle — it is the
author's, and it is not reproducible from the document name alone.

### Metadata worth adding

`../metadata/chapter-manifest.json` carries per-chapter `words`, `scenes`, `part`, and
`subtitle`. Useful as Scrivener custom metadata columns for tracking revision against the
published proportions. `../story-design/snowflake/step-08-scene-list.md` has the same at scene
level, including a POV heuristic.

### Target

Set the Draft target to **194,674 words** to compile against the published length.

---

## What the Markdown contains

| Convention | Meaning |
|---|---|
| `# CHAPTER XVII` | Chapter number, from the source `Heading 1` |
| `## Circles Of Life` | Chapter subtitle, from the source `CSP - Chapter Title` |
| `*Threesday*` | Chapter epigraph — day-stamp or era-stamp |
| `* * *` | The author's Roman-numeral scene break |
| `*text*` | Italic, as in the source |
| `**text**` | **See below** |

### The one thing to know about `**bold**`

The source sets long dream, telepathic, and scriptural passages **entirely in italic**, then
drops individual words back to roman for contrast — 554 such paragraphs, 107 with roman
inserts.

Markdown has no way to *un*-italicise inside an italic span. So those paragraphs are
rendered as whole-paragraph italic with the contrast words in **bold**:

> *"Morning entered a realm that **your** father fears. **My** father dared to conquer the
> darkness."*

The emphasis reads correctly — bold-italic against italic — but if you are producing a print
edition, search for `**` inside italic paragraphs and restore those words to roman. There
are 107 such paragraphs; `tools/README.md` explains how to list them.

Ordinary bold in normal-weight paragraphs is rare and is genuine source bold.

---

## Compiling back out

For a manuscript submission format, compile to **Manuscript (Courier)** with:

- Part folders → page break before, title as `PART I` + subtitle
- Chapter documents → page break before, title as `CHAPTER XVII` + subtitle
- Scene breaks (`* * *`) → centred `#` or blank line, per the target's house style

The source paperback used drop caps on the first letter of each chapter. Those are a layout
effect, not text — the extraction rejoined them into ordinary words (see `tools/README.md`),
so re-apply drop caps at the compile or typesetting stage rather than expecting them in the
text.
