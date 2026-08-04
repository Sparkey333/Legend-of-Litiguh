# Canon authority

**The one question this file answers: if two documents disagree, which one is right?**

Consistency does not come from being careful. It comes from every fact having exactly one
home, and from drift being detectable by a program rather than by memory. This is the map of
those homes.

Run `python3 tools/check-canon.py` before committing anything that states a number about the
story. It exits non-zero on drift.

---

## The authority ladder

Higher wins. When a lower row contradicts a higher one, the lower row is wrong — fix it
there, never by editing upward.

| # | Authority | What it owns | Changed by |
|---|---|---|---|
| 1 | `books/*/metadata/*_SOURCE.docx` | **The novel itself.** Every word of prose. | The author, in Word |
| 2 | `books/*/metadata/chapter-manifest.json`<br>`books/*/metadata/entity-index.json` | Counts: chapters, words, scenes, mentions, chapter spread | Re-running the extractors |
| 3 | `books/*/adaptations/**/*.pdf` | The screenplay, exactly as delivered | The delivery. Never edited |
| 4 | `shared/world-codex/` | **World facts.** Who people are, what places are, how the magic works, what is CANON / IMPLIED / OPEN | A human, citing rows 1–3 |
| 5 | `shared/series-bible/continuity-rules.md` | Rules that bind every book and every medium | A human |
| 6 | `books/*/story-design/` | Analysis of what the book does — Snowflake, ladders | A human |
| 7 | `app/src/data/*.json` | Everything the app reads | **Generated only.** Never hand-edited |

Row 7 has no authority at all. If the app shows something wrong, the bug is upstream.

---

## Where each kind of fact lives

| Fact | Home | Not here |
|---|---|---|
| Who a character *is* — name, kin, abilities, permanent traits | `shared/world-codex/characters/<name>.md` | Not in a book folder. Books 2–3 need the same dossier |
| What a character *wants in Book 1* — ambition, goal, conflict, epiphany | `books/book-01…/story-design/snowflake/step-03-character-summaries.md` | Not in the world codex. This is per-book |
| A character's own telling of the book | `…/snowflake/step-05-character-synopses.md` | — |
| How often a name appears, and where | `entity-index.json` only | Never retyped into prose without `check-canon.py` proving it |
| A place | `shared/world-codex/locations/<place>.md` | — |
| Place mention counts and quoted prose | Generated into `app/src/data/atlas.json` by `tools/build-atlas.py` | — |
| Cosmology — the Stones, the celestial tier, the Outer Darkness | `shared/world-codex/cosmology/` | — |
| The seven Creation Stones, in order | Cosmology, and mirrored in `app/src/data/ui-assets.json` for art checking | — |
| Arc shape — what happens and why, per Part | `…/snowflake/step-04-one-page-synopsis.md`, expanded in `step-06` | — |
| Scene inventory | `…/snowflake/step-08-scene-list.md` | — |
| Screenplay structure | Generated into `app/src/data/screenplay.json` from the PDFs | The PDFs stay authoritative |
| Which novel scene a screen scene came from | `app/src/data/memory.json`, all rows **PROPOSED** | Nothing here is canon until a human confirms it |
| What a medium may add, drop, or must preserve | `app/src/data/mediums.json` | Hand-maintained policy, not derived |

---

## The rules that bind every medium

These live in full at `series-bible/continuity-rules.md`. Two are load-bearing enough to
restate, because compression breaks them first:

1. **The celestial tier observes and cannot intervene.** A voice-over that explains is
   intervention wearing a different coat.
2. **The Morningstar works by temptation from within, never by siege.** Battles are cheaper
   to stage than seduction, so every adaptation drifts toward siege.

---

## Marking inference

Every fact in the world codex carries one:

- **CANON** — stated in the prose. Quote it.
- **IMPLIED** — follows from the prose but is never stated. Say what it follows from.
- **OPEN** — unknown, and deliberately so. Do not resolve it to be tidy.

An unmarked fact is a bug.

---

## What the guards actually catch

| Guard | Catches | Run |
|---|---|---|
| `tools/check-canon.py` | Numbers in codex prose that contradict the manuscript index | Before committing codex changes |
| `tools/check-links.py` | Citations that resolve nowhere — the failure mode of "cite, don't duplicate" | Same |
| `tools/build-distillation.py` | Steps claiming a status their own file does not support | After editing a step |

Real drift these have already caught: three files claiming the novel has 41 chapters when it
has 39; a citation pointing one directory too shallow; Lumena filed as a place when the prose
makes her Jonah's sister; and an episode map placing Episodes 5–7 about eight chapters early.

None of those were caught by reading carefully. All four were caught by a program.
