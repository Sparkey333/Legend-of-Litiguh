# *Stone of Matter* — Screenplay, 8 Episodes

A television adaptation of Book 1, commissioned via Fiverr. Eight episodes, **289 pages**,
**62,252 words**.

| Episode | Title as delivered | Pages | Words |
|---|---|---|---|
| 1 | Pilot — Prologue → Dinner | 45 | 9,461 |
| 2 | Darkness · Legend of Litiguh · Movie Night | 36 | 8,367 |
| 3 | Leviticum · Lumena | 43 | 9,439 |
| 4 | Double Date · Whirlpool | 27 | 5,245 |
| 5 | *(untitled)* | 34 | 7,778 |
| 6 | *(untitled)* | 34 | 7,363 |
| 7 | *(untitled)* | 35 | 7,137 |
| 8 | Tunnel · The Three · End | 35 | 7,462 |

`*.pdf` are the delivered files, unmodified. `text/Ep-0N.txt` are machine-extracted plain
text for searching and diffing against the manuscript — extraction is lossy on formatting;
**the PDFs are authoritative**.

---

## Mapping to the novel

> **Superseded.** The table below was inferred from filenames and settings, and the
> scene-level conform in `app/src/data/memory.json` shows it is wrong for Episodes 3–8 —
> Episodes 5–7 by roughly eight chapters. The corrected coverage is in
> `../../story-design/screenplay-ladder/README.md`. The table is kept here as the record of
> what was believed before the conform was run.

| Ep | Opens on | Covers | Confidence |
|---|---|---|---|
| 1 | `EXT: PROELUM - DAY` → `EXT: SUN - DAY` | Prologue, Ch. I–II (the celestial Preludes), into Ch. III–V. Ends `INT: DELKAI HOME - NIGHT` | **Anchored** — matches the novel's opening exactly |
| 2 | — | Darkness thread; the Legend of Litiguh told; Movie Night. Part I mid-section, Ch. VI–XII | Inferred from title |
| 3 | — | Ch. XIV *The Leviticum*; Lumena (Ch. XVI *Gardens* region) | **Anchored** by title |
| 4 | — | Ch. XVII *Circles of Life* (the double date) and Ch. XIX *Emerald Whirlpool* | **Anchored** — Ch. XVII is explicitly the double-date chapter |
| 5 | `INT. CUBE - DAY`, `INT: BOZOLF'S CLASS`, `EXT: CUBE ARENA` | Leviticum daily life and Equilibria. Ch. XV–XVIII | **Anchored** by setting |
| 6 | `INT. DELKAI HOME - NIGHT`, `EXT: DREAM`, `EXT: GARDENS` | Dream sequences and the Gardens. Ch. XVI, XX–XXI | **Anchored** by setting |
| 7 | `EXT: OUTER DARKNESS - NIGHT` … `EXT: GUARDIAN ISLE` | The dark tier surfaces; Guardian Isle. Part III, Ch. XXII–XXVIII | **Anchored** by setting |
| 8 | `INT. CHAMBER - DAY`, `EXT: CEPHAS` … `EXT: HIGH FOREST - DAY` | Tunnel, The Three, and the season end. Part IV | **Anchored** by title and closing slug |

### Observations

**Eight episodes for 194,674 words is roughly 24,000 novel-words per episode** — about
two and a half chapters each. That is a fast conform, and it implies substantial compression
of Part I, which is 27% of the book.

**Episode 4 is the outlier at 27 pages** against a 35-page mean. Worth checking whether that
is a delivery gap or a deliberately short episode.

**Episodes 5–7 arrived untitled.** Titles should be assigned from the chapters they cover
before this is circulated — the naming in 1–4 and 8 is useful and its absence in the middle
is conspicuous.

---

## Using this with the story design

The screenplay is a **compression of the four-page synopsis level of detail**. When the
adaptation and the novel disagree about the intended shape of a beat, the reference is:

- `../../story-design/snowflake/step-04-one-page-synopsis.md` — the intended arc
- `../../story-design/snowflake/step-08-scene-list.md` — the novel's actual 96 scenes,
  with word counts, for judging what a given episode had to cut
- `../../story-design/heros-journey/journey-x-snowflake-map.md` — which Campbell stage a
  given episode is carrying

`shared/series-bible/continuity-rules.md` applies to adaptations too. In particular: **the
celestial tier cannot rescue anyone**, and the Morningstar works by temptation, never by
siege. Both are easy to break when compressing for screen.
