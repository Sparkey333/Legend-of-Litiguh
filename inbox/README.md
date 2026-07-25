# Inbox

Drop zone for material not yet ingested.

## Outstanding

The original request referenced a local folder, **`__Legend of Litiguh`**, containing
additional apps, folders, and Snowflake-method working files. That folder was **not
reachable** from the session that built this repo — Claude Code ran in a remote container
with no access to a local filesystem, so only files attached directly to the conversation
could be ingested.

**What was ingested:**

- `StoneOfMatter_Barkeyc_Paperback.docx` — the full Book 1 manuscript
- `Stone_of_Matter__Screenplay_Fiverr.zip` — 8 screenplay episodes

**What is still outstanding** — anything else in that folder, in particular:

- Original Snowflake-method working documents (if they exist as separate files)
- Book 2 and Book 3 manuscripts or drafts
- Notes, maps, character sheets, art
- Any app exports (Scrivener projects, Plottr, World Anvil, Campfire, etc.)

## How to add them

1. Copy the files into this folder, preserving their original structure.
2. Commit them as-is first, so the raw source is in history before anything is derived.
3. Then route them:

| Material | Destination |
|---|---|
| Book 2/3 manuscripts | `books/book-0N-tbd/metadata/`, then run `tools/extract.py` |
| World-building notes | `shared/world-codex/` — reconcile against existing entries, don't duplicate |
| Original Snowflake docs | `books/book-01-stone-of-matter/story-design/snowflake/` — compare against the reconstructed steps and reconcile |
| Character art, maps | `books/book-0N-*/metadata/` or a new `shared/world-codex/visual/` |
| Scrivener projects | `books/book-0N-*/scrivener/` |

**Reconciling the original Snowflake documents matters most.** The steps in
`books/book-01-stone-of-matter/story-design/snowflake/` were reconstructed *backwards* from
the finished novel. If the author's original forward-built documents exist, the differences
between the two are genuinely interesting — they show what the book became versus what it
was planned to be.
