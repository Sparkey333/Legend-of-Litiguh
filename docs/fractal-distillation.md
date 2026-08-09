# Fractal Distillation — the upward ladder

Also called the *backwards snowflake*. If a novel really is a paragraph
expanded, then any finished novel can be compressed back to that paragraph.
Fractal Distillation does exactly that: it climbs the
[Snowflake ladder](snowflake-method.md) upward, folding scenes into chapters,
chapters into movements, movements into five sentences, and five sentences into
one line.

The point is the comparison at the summit. **The logline you set out to write
and the logline your manuscript actually supports are rarely the same
sentence.** Where they differ, you have found either a drift to fix or a
discovery to keep. Deciding which is the work; the method just makes the gap
visible.

Everything below is mechanical and deterministic — no model, no network call.

---

## Stage 1 — Ingest

Load the manuscript and cut it at its own seams.

Detection order, applied automatically unless you override it:

1. **Chapter headings** — `Chapter Four`, `## Four`, `Part II`, numbered
   headings under 40 characters. Needs at least two to trigger.
2. **Scene-break glyphs** — lines of `***`, `---`, `• • •`, `<hr>`. Needs two.
3. **Blank-line groups** — two or more blank lines start a new scene.
4. **Fixed length** — cut every ~1,500 words at the nearest paragraph edge.

Segments under five words are dropped, which quietly disposes of front matter.
The heading line itself is consumed rather than kept in the scene body.

## Stage 2 — Scene mechanics

The rung-8 scene list, recovered.

**Read from the text:** word count, sentence count, mean sentence length,
paragraph count, opening line, closing line, dialogue density (share of
paragraphs that open with or contain quoted speech), and the proper nouns
present. Each scene gets a machine-cut précis stitched from its own opening and
closing sentences, and a `dialogue-heavy` or `narration-heavy` tag.

**Left to you:** goal, conflict, turn, and value charge. The app does not guess
what a scene is *about*. It will tell you which scenes never turn, and ask.

**Offered:** a suggested POV per scene, counted from which cast member is named
most often in it, with a confidence figure — that character's share of all the
cast names present. Below about 60% it is worth checking by hand. This matters
because POV is the field the rest of the app leans on hardest: colour coding,
balance charts, and several diagnostics all read from it.

## Stage 3 — Cast extraction

Recurring proper nouns become candidate characters.

Ranked by **how many scenes they appear in**, not by raw mentions — a name in
forty scenes is a character; a name mentioned forty times in one scene is
usually a place or a MacGuffin. The score is `scenes × 3 + √mentions`.

Sentence-initial capitals are the hard case: `Suddenly Marlow arrived.` and
`Doctor Vance arrived.` look identical to a regex. When a multi-word capitalised
run opens a sentence, both readings are offered as candidates and repetition
across the whole book settles which is real. A known-stopword list ("The",
"Perhaps", "Instead", …) catches the common single-word cases outright.

## Stage 4 — Chapter roll-up

Scenes fold into chapter summaries — the inverse of rung 9 → rung 8. If the
manuscript has no chapters, scenes are grouped in runs of five.

Scenes you have summarised contribute your words. Scenes you have not fall back
to the machine-cut précis, and the stage tells you how many of those there are.

## Stage 5 — Four-page synopsis

Chapters fold into four movements — **quartered by cumulative word count, not by
chapter count.** That distinction is the whole value of the stage: a book whose
"first quarter" swallows forty percent of the words has a pacing problem that
chapter-counting hides.

## Stage 6 — One-page synopsis

The same fold into five parts, matching the shape of rung 2.

## Stage 7 — Five-sentence spine

Setup, three disasters, ending.

The setup comes from the first scene and the ending from the last. The
**disasters are the scenes that enter positive and leave negative**, chosen for
proximity to the 25 / 50 / 75% marks — again measured at each scene's midpoint
in cumulative word count. If fewer than three are detected, the value charges
are not set yet, and the stage says so rather than inventing them.

## Stage 8 — Logline

One sentence, assembled from the protagonist's goal and the first and third
disasters. It reads like a template because it is one: the shape is the output,
the phrasing is yours.

The stage puts it side by side with whatever is in rung 1. That comparison is
the reason the method exists.

---

## Accepting proposals

Every stage from 4 upward offers its result as a proposal with an **Accept**
button that writes into the corresponding Snowflake rung. Nothing is written
without a click, and everything remains editable afterwards. Undo (<kbd>⌘Z</kbd>)
reverses an accept.

Once accepted, the project is a normal Snowflake project — the two directions
share one data model, which is why you can distil a manuscript, edit the
recovered spine, and carry on constructing downward from there.

---

## What comes next: the Forge

A distilled book is the best possible input for an **alternate novel**, because
you now have its skeleton rather than its prose. The Forge applies one
deliberate break and hands back an independent project:

| Operator | What it does |
|---|---|
| **Swap the lens** | Promotes another character to protagonist, demotes the old lead to antagonist, re-anchors every orphaned scene |
| **Invert the arc** | Flips every scene charge and negates each epiphany — growth becomes refusal |
| **Raise the ceiling** | Rewrites the three disasters one tier up: personal → communal → existential, and raises the target length |
| **Re-genre** | Remaps every scene onto a new controlling value and reframes the spine around it |
| **Break the chronology** | Reorders into in medias res, framed, reversed, or braided POV — tagging each scene with its original position in story time |
| **Compress to novella** | Keeps the protagonist thread, the disasters, the opening and the close; drops the rest and halves the target |
| **Displace** | Strips every place and time into the notes, leaving a setting-neutral skeleton to re-dress |

Forks are deterministic and seeded, so the same book and the same operator always
produce the same variant — you can reproduce and compare. The source project is
never mutated, and every id in the fork is minted fresh.
