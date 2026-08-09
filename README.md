# Legend of Litiguh

A local-first story studio built around one idea: **the Snowflake Method and its
reverse are the same ladder, walked in opposite directions.**

- **Downward — construct.** Randy Ingermanson's ten rungs, from a single
  sentence to a finished draft. Every rung measures its own completeness, so
  progress is derived from your work rather than declared by a checkbox.
- **Upward — distil.** *Fractal Distillation* (the backwards snowflake) takes a
  finished manuscript apart: cut it at its own seams, recover the scene
  mechanics and the cast, fold scenes into chapters, chapters into movements,
  movements into five sentences, and five sentences into one line.

The payoff is the comparison at the summit. The logline you set out to write and
the logline your manuscript actually supports are rarely the same sentence.
Where they differ you have found either a drift to fix or a discovery to keep —
and the diagnostics tell you which parts of the book are carrying which.

Then the **Forge** does the third thing: take a distilled book and deliberately
break one of its load-bearing choices — swap the lens, invert the arc, re-genre,
break the chronology — to produce an alternate novel as an independent project.

---

## Running it

No build step, no dependencies, no account, no server.

```bash
npm start           # http://127.0.0.1:4173
```

`npm start` is a ~60-line static file server (`tools/serve.js`) using only Node
built-ins. You can also open `index.html` directly, though some browsers block
ES modules over `file://`; serving is the reliable path.

Requires Node 18+ — only for the server and the tests. The app itself is plain
ES modules, CSS and inline SVG running in the browser.

### Checks

```bash
npm test            # 114 unit tests, node:test, zero dependencies
npm run smoke       # 36 end-to-end checks in headless Chromium, over CDP
npm run shots       # screenshots every view in both themes → ./screenshots
```

`npm run smoke` drives real Chromium through the DevTools Protocol using Node's
built-in `WebSocket` — no Playwright install. It walks the whole product
(ingest → cast → POV → spine → logline → fork), and fails on any console error,
uncaught exception, horizontal overflow, or unnamed control.

---

## Where your work lives

Everything is kept in this browser's `localStorage`. Nothing is uploaded and
there is no account. That also means **clearing site data deletes your
projects** — export a JSON project file from the Library to back up or move
between machines. If the browser refuses to persist (private mode, blocked
storage), the app says so in a banner and keeps working in memory for the
session.

Exports: story bible (Markdown), story bible with manuscript, scene list (CSV),
structure report (Markdown), and a round-trippable project file (JSON).

---

## The two ladders

| ↓ Snowflake | ↑ Fractal Distillation |
|---|---|
| 1 One-sentence summary | 8 Logline |
| 2 One-paragraph summary (setup + 3 disasters + ending) | 7 Five-sentence spine |
| 3 Character summaries | 6 One-page synopsis |
| 4 One-page synopsis | 5 Four-page synopsis |
| 5 Character synopses | 4 Chapter roll-up |
| 6 Four-page synopsis | 3 Cast extraction |
| 7 Character bibles | 2 Scene mechanics |
| 8 Scene list | 1 Ingest |
| 9 Scene expansions | |
| 10 First draft | |

See [`docs/snowflake-method.md`](docs/snowflake-method.md) and
[`docs/fractal-distillation.md`](docs/fractal-distillation.md) for what each rung
asks for and how the app measures it.

## What is mechanical and what is yours

The distillation is deterministic — no model, no network call. It only asserts
what the text actually supports:

**Derived automatically:** chapter/scene boundaries, word counts, sentence and
paragraph counts, dialogue density, recurring proper nouns ranked by how many
scenes they appear in, opening and closing lines, a machine-cut précis per
scene, chapter and movement roll-ups grouped by *word count* rather than scene
count, and a suggested POV per scene with a confidence share.

**Left to you:** the goal, the conflict, the turn, and the value charge of each
scene. The app will not guess what a scene is *about* — it flags scenes that
never turn and asks you to name the change, which is the actual work.

## Diagnostics

Reading from the scene list, in either direction:

- **Value curve** — cumulative charge across the book; flat scenes leave it level
- **Disaster placement** — the three biggest downward swings against the 25/50/75% marks, measured by cumulative word count
- **Pacing** — scene length in order, coloured by which way each scene turns
- **POV balance** — share of scenes and words per point of view
- Findings for flat scenes, monotone runs, oversized scenes, orphan POVs, competing value axes, and length against target — each naming a concrete fix

## Keyboard

| | |
|---|---|
| <kbd>⌘K</kbd> / <kbd>Ctrl+K</kbd> or <kbd>/</kbd> | Command palette — any view, scene, character or export |
| <kbd>⌘Z</kbd> / <kbd>⇧⌘Z</kbd> | Undo / redo |
| <kbd>⌘S</kbd> | Force a save |
| <kbd>Esc</kbd> | Close a dialog |

---

## Layout

```
index.html
src/
  core/       util, model + migrations, storage, store (undo/autosave), exporters
  methods/    snowflake, distill, analysis, altnovel   ← all the domain logic, no DOM
  ui/         dom (hyperscript), router, shell, charts, feedback, live, views/
  styles/     tokens (both themes), base, app
tools/        serve.js, smoke.js, shots.js
tests/        node:test suites over src/core and src/methods
docs/         the two methods, written out
```

`src/methods/` and `src/core/` are DOM-free and imported directly by the tests.
Views never mutate a project: they call `store.update(recipe)`, which clones,
applies, normalises, stamps, pushes undo history, and schedules a save.

Text fields commit with `{ silent: true }` and then `pingLive()`, so typing
never triggers a re-render that would eat the caret — only the derived widgets
(counters, ladders, charts) refresh.

## Licence

Apache 2.0 — see [LICENSE](LICENSE).

The Snowflake Method is Randy Ingermanson's. This is an independent
implementation of the technique; it is not affiliated with or endorsed by him.
