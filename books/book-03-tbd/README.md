# Book 3 — Title TBD

**Status: scaffolded, awaiting source material.**

Nothing here is derived yet. Drop the manuscript in and the pipeline does the rest.

## To ingest

```bash
mkdir -p books/book-03-tbd/metadata
cp /path/to/manuscript.docx books/book-03-tbd/metadata/SOURCE.docx
python3 tools/extract.py books/book-03-tbd/metadata/SOURCE.docx books/book-03-tbd/manuscript
python3 tools/entities.py books/book-03-tbd/manuscript && mv entities.json books/book-03-tbd/metadata/entity-index.json
python3 tools/scenelist.py books/book-03-tbd
```

`extract.py` assumes the Book 1 `.docx` conventions (Heading 1 chapters, Roman-numeral
scene breaks, centred Part dividers). If this book was typeset differently, adjust the
anchors in the script — see `tools/README.md` for what it keys on.

## To design

1. Copy `shared/method-templates/snowflake/TEMPLATE.md` → `story-design/snowflake/`
2. Copy `shared/method-templates/heros-journey/TEMPLATE.md` → `story-design/heros-journey/`
3. Work Snowflake steps 1 → 10, checking each against the Hero's Journey map.

## Before outlining

- `shared/series-bible/open-threads.md` — pull **one Tier 1 thread as spine**, two Tier 2
  as subplots, two–three Tier 3 as texture.
- `shared/series-bible/continuity-rules.md` — the hard constraints.
- `shared/craft-influences/applied-craft-guide.md` — the pre-draft checklist.

## Inherits

The whole world. Do **not** restate anything from `shared/world-codex/` — cite it.
