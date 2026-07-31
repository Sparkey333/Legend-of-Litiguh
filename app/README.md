# Fractal Forge — the Legend of Litiguh app

The web surface for the repository one level up. Imported from a Lovable build
(TanStack Start + React + Tailwind + Supabase) and rewired so that **this app is the
view and the repository is the source of truth**.

```bash
cp .env.example .env      # fill in from your Supabase project
npm install
npm run dev
```

Still a Lovable project — see `AGENTS.md` before rewriting pushed history.

## Routes

| Route | What it is |
|---|---|
| `/` | Landing — the four Parts, the seven fractal tiers |
| `/snowflake` | The Snowflake Method worked end to end, with judged alternates |
| `/manuscript` | The fractal tree, read from Supabase |
| `/dashboard` | Release studio |
| `/cell/$id` | A single cell and its children |

## Data is generated, not authored

Everything in `src/data/` comes from the repository:

```bash
python3 ../tools/build-app-data.py
```

That writes `book.json`, `codex.json`, and `snowflake.json` from the chapter manifest,
the world codex, and the Snowflake step files, and regenerates
`supabase/migrations/20260731000000_reseed_from_repo.sql`. Never hand-edit those —
rerun this instead. Same rule as the manuscript.

### What the import got wrong

The imported build carried its own copy of the manuscript data, and it had drifted:

- the author was "Charles Barkey"; the book is by **B. L. Barkey**
- the synopsis described five friends questing to gather seven Stones. That is not this
  book — Book 1 is Ammon's corruption plot, and Gwendolyn dies in Chapter II defending
  the Stone of Matter
- five elemental acts were imposed over the novel's **four Parts**, leaving only the
  Epilogue in the fifth
- `first_line` actually held chapter *subtitles*
- chapter word counts disagreed with the extractor's by a few words each

Deriving the data removes the second copy that drifted.

### The elements, remapped honestly

All five act paintings are kept. Earth / Air / Water / Fire are Parts I–IV, and
**Spirit is the celestial frame** — the Prologue, the four Interlude chapters, and the
Epilogue. Three of the four Interludes open a Part, so this is a real feature of the
book rather than a fifth act invented to fill out a pentagram.

The corrective migration is additive. It does not edit the already-applied one; it
updates the book row and re-seeds this book's cells.

## Missing assets

`src/assets/*.asset.json` are pointers to Lovable's CDN, and the images themselves were
**not** in the exported zip — the cover, the five act paintings, `litiguh-map.png`, the
sigil, the banner, and the EVVY badge all 404 locally. Export them from Lovable into
`public/`, or re-point the loaders at
`books/book-01-stone-of-matter/metadata/source-images/`, which holds the real island map.

Everything else runs: `npm run build` is clean and both `/` and `/snowflake` serve.
