# The Screenplay Ladder — *Stone of Matter*, 8 episodes

The novel's Snowflake was reconstructed backwards from a finished book. This is the same
move for the screen: the delivered eight episodes already exist, so the ladder is distilled
out of them rather than designed ahead of them.

**Source.** `../../adaptations/screenplay-8-episodes/` — 8 PDFs, **289 pages, 62,252 words**,
verified page-by-page against the delivered files. The PDFs are authoritative. Structure is
extracted by `tools/build-screenplay.py` into `app/src/data/screenplay.json`.

**Measured.** 100 scenes, 66 speaking characters, 53 distinct locations.

| Ep | Scenes | Dialogue | Transitions | Pages | Words |
|---:|---:|---:|---:|---:|---:|
| 1 | 15 | 66% | 10 | 45 | 9,461 |
| 2 | 15 | 63% | 9 | 36 | 8,367 |
| 3 | 13 | 86% | 11 | 43 | 9,439 |
| 4 | 10 | 71% | 10 | 27 | 5,245 |
| 5 | 9 | 75% | 8 | 34 | 7,778 |
| 6 | 11 | 71% | 10 | 34 | 7,363 |
| 7 | 15 | 66% | 10 | 35 | 7,137 |
| 8 | 12 | 78% | 9 | 35 | 7,462 |

---

## The ladder

### Tier 1 — Series
Shared with the novel. `../snowflake/step-01-one-sentence-summary.md` holds the judged
one-sentence summary; the screen version does not get its own, because a series that means
something different from its book has already failed.

**Status: COMPLETE by reference.**

### Tier 2 — Season
One season, eight episodes, covering the whole of Book 1. That ratio is the defining
constraint: **194,674 novel words into 62,252 screenplay words is a 3.1:1 compression**, or
roughly 24,000 novel-words per episode — about two and a half chapters each.

**Status: DESCRIBED, not designed.** What exists is the shape that was delivered. What does
not exist is a stated season arc — where the act-outs fall, which episode is the midpoint,
what each episode's turn is.

**Next iteration.** Write the eight-line season arc: one sentence per episode naming its
turn. Until that exists, nothing below this tier can be judged, only measured.

### Tier 3 — Episode
Eight episodes. Four carry descriptive titles, four do not.

| Ep | Title | Covers (conformed) |
|---:|---|---|
| 1 | Pilot — Prologue → Dinner | Prologue, Ch. I–VII |
| 2 | Darkness · Legend of Litiguh · Movie Night | Ch. VIII–XII |
| 3 | Leviticum · Lumena | Ch. XIII–XVI |
| 4 | Double Date · Whirlpool | Ch. XVII–XXII |
| 5 | *(none)* | Ch. XXIII–XXIV |
| 6 | *(none)* | Ch. XXVI–XXIX |
| 7 | *(none)* | Ch. XXX–XXXIII |
| 8 | Tunnel · The Three · End | Ch. XXXIV–XXXVI |

Coverage is from the scene-level conform, not from titles or settings. See *The season runs
strictly in chapter order* below for how much the old setting-based map was off by.

**Correction to an earlier reading.** The adaptation README called Episodes 5–7 "untitled"
and treated that as conspicuous. Checked against the PDFs, **no episode has a title page** —
every one opens directly on `Fade In:`. The titles for 1–4 and 8 come from their *filenames*,
not from the documents. So this is a naming gap in the delivery folder, not a gap in the
scripts, and the middle episodes are no less finished than the rest.

**Status: DELIVERED, and conformed at scene level — PROPOSED, awaiting human confirmation.**

**Next iteration.** Name 5, 6 and 7 from the chapters they actually cover: Ch. XXIII–XXIV,
XXVI–XXIX and XXX–XXXIII respectively. Then confirm or reject the 27 weak and 19 unmatched
scene pairs in `app/src/data/memory.json`, which is where the remaining uncertainty lives.

### Tier 4 — Act
**Status: ABSENT.** No act breaks are marked in the delivery. For television this is a real
gap, not a stylistic choice: act-outs are where the commercial breaks and the tension resets
go, and a script without them cannot be scheduled.

**Next iteration.** Derive candidate act-outs from the transition counts — 8 to 11 per
episode, which is roughly consistent — and propose breaks at the scenes where location and
tension both change. Then confirm against the intended shape in
`../snowflake/step-06-four-page-synopsis.md`.

### Tier 5 — Sequence
**Status: ABSENT.** Not marked, and lower priority than acts.

### Tier 6 — Scene
100 scenes, each with a heading, and this is the tier the whole conversion system pivots on.
The novel has 96. That near-identity is what makes novel ↔ screen conversion tractable; see
`app/src/data/mediums.json`.

Most-used locations: Leviticum (11 scenes), Delkai Home (7), High Forest (5), Guardian Isle
(4), Mirror Lake (4), Temple (4), Outer Darkness (3).

**Status: COMPLETE and extracted.**

**Next iteration.** Done in first pass by `tools/build-memory-index.py`: 54 strong, 27 weak,
19 unmatched, all PROPOSED. The remaining job is human confirmation of the weak and unmatched
pairs, and marking confirmed rows so they stop being re-proposed.

### Tier 7 — Shot
**Status: NOT ATTEMPTED, and correctly so.** Shot breakdown is a directorial document, not a
writer's. It belongs after a conform, not before.

---

## What the numbers say about the adaptation

**It is dialogue-heavy, and increasingly so under pressure.** 63–86% of lines are dialogue.
Episode 3 is the outlier at 86% — it carries the Leviticum and Lumena, which in the novel are
among the most interior stretches of Part II. That is exactly where novel-to-screen
conversion fails in the predicted way: interiority with nowhere to go becomes people
explaining themselves aloud. Episode 3 is the first place to look when testing whether the
adaptation preserved Ammon's self-deception or dissolved it into dialogue.

**Episode 4 is short.** 27 pages against a 35-page mean, and 10 scenes against 12.5. Whether
that is deliberate or a delivery gap is still open.

**The season runs strictly in chapter order — and the old episode map was wrong.**

`tools/build-memory-index.py` aligns all 100 screen scenes against all 96 novel scenes on
shared proper nouns, and produces 54 strong pairs. Aggregated by episode, the coverage is
monotonic with no overlap and no reordering:

| Ep | Episode map claimed | Conform shows |
|---:|---|---|
| 1 | Prologue, Ch. I–V | **Ch. 0–7** |
| 2 | Ch. VI–XII | **Ch. 8–12** |
| 3 | Ch. XIV, XVI | **Ch. 13–16** |
| 4 | Ch. XVII, XIX | **Ch. 17–22** |
| 5 | Ch. XV–XVIII | **Ch. 23–24** |
| 6 | Ch. XVI, XX–XXI | **Ch. 26–29** |
| 7 | Ch. XXII–XXVIII | **Ch. 30–33** |
| 8 | Part IV | **Ch. 34–36** |

The map was inferred from episode titles and recurring settings, and settings mislead badly
here: the Leviticum appears in 11 scenes spread across the whole season, so "anchored by
setting" anchored Episodes 5–7 roughly 8 chapters too early. Every episode in fact picks up
where the previous one stopped.

This also retracts a claim made when this file was first written — that Part II is
interleaved, with Ch. XVIII arriving after Ch. XIX on screen. That followed from the old map
and is not what the text shows. There is no interleaving.

**Two real gaps the conform exposes.** Ch. XXV *Glowfish* falls between Episode 5 (ends 24)
and Episode 6 (starts 26) with no strong pair. And Ch. XXXVII *A New Path* and the Epilogue
sit past Episode 8's last strong pair at Ch. XXXVI — so the season may end before the novel
does. Both are worth checking against the PDFs directly.

> Checked separately: the word *starfish* appears in Episodes 4 and 8, but both are
> incidental — a nickname (*"Let's go, starfish!"*) and a simile. Neither is Ch. XVIII
> content, and Ch. XVIII belongs to Episode 5's neighbourhood under either map.

**Part I gets 2 episodes for 27% of the book.** Episodes 1–2 cover the Prologue through
Ch. XII. Part I exists to make the reader love Cephas before Part III puts a window into it,
and two episodes is a fast conform of a 52,525-word movement. This is the compression most
likely to cost the ending its weight.
