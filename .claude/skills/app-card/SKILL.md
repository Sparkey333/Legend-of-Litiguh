---
name: app-card
description: Build, update, and download the project's app card — a 3D status card plus a flat record covering current data, feature parity across surfaces, the shipping ladder (build → sign → notarize → staple → release), the credential ledger (Apple Developer Program, Team ID, the six signing secrets), and everything still outstanding with who can clear it. Use when the user invokes /app-card, or asks where a project stands, what is left to ship, or what credentials are still missing.
---

# App card

One page that answers *where does this thing stand*. A 3D card you can turn over, backed by
a flat record that prints, searches, and survives the card being a toy.

The card has two halves and they stay strictly apart:

| Half | Lives in | Who writes it |
|---|---|---|
| **Policy** | `app-card/<slug>.json` | a human — gate states, credential presence, parity, what is owed |
| **Derived** | read from the repo at build time | `tools/build-app-card.py` — counts, ladder tallies, guards, git |

That is the same rule the rest of this repo runs on, turned on the build itself. A number
stored in two places is a number that will disagree with itself, so counts are never typed
into the policy file.

## Running it

```bash
python3 tools/build-app-card.py                    # default project
python3 tools/build-app-card.py <slug>             # a specific one
python3 tools/build-app-card.py --out DIR --reveal  # merge app-card/local.json
```

Outputs `dist/LoL-App-Card.html` (self-contained, offline, no network) and
`dist/LoL-App-Card.json` (the composed snapshot).

## What to do when invoked

1. **Refresh the inputs the card reads**, so it reports the repo as it is now rather than as
   it was at the last build:

   ```bash
   python3 tools/build-atlas.py        books/book-01-stone-of-matter app/src/data/atlas.json
   python3 tools/build-screenplay.py   books/book-01-stone-of-matter app/src/data/screenplay.json
   python3 tools/build-memory-index.py books/book-01-stone-of-matter app/src/data/memory.json
   python3 tools/build-distillation.py books/book-01-stone-of-matter app/src/data/distillation.json
   ```

2. **Update the policy half** for anything that changed since the last run — a gate cleared,
   a credential obtained, an item finished. This is the only part that needs judgement; the
   rest is arithmetic. If a gate moved, say so in the commit message, because the card is a
   snapshot and the commit log is the history.

3. **Build it**: `python3 tools/build-app-card.py`. The builder prints the gate count, the
   credential count, and both guard verdicts. Read them — a card that ships while
   `check-canon` fails is exactly the drift the guards exist to catch.

4. **Commit** `app-card/`, `dist/LoL-App-Card.html`, and `dist/LoL-App-Card.json`, then push
   to the working branch.

5. **Download it to this device** with `SendUserFile`: the `.html` with `display: "render"`
   so it opens in the panel, the `.json` with `display: "attach"`. That last step is the
   point of the skill — the card is meant to end up on whatever machine asked for it.

## Credentials

**No credential value may be stored in `app-card/<slug>.json`.** It records that a secret
exists and where to go get it — never what it is. The builder scans for base64 blobs, private
keys, app-specific-password shapes, and email addresses in value-bearing fields and **exits
non-zero** rather than render one, because the tempting thing to do with a field called
`team_id` is put the team ID in it.

Real values, if you want them on your own copy, go in `app-card/local.json`, which is
gitignored. `--reveal` merges that file into a copy written **outside** the repo. The
committed card is always the redacted one.

The card tracks seven credentials because macOS distribution needs all seven: the Apple
Developer Program membership, the Team ID, the Developer ID **Application** certificate (not
"Apple Development", not "Mac App Distribution" — that is the usual first mistake), its
password, the signing identity string, the Apple ID, and an app-specific password for
notarization. `docs/CODE-SIGNING.md` is the walkthrough.

## Adding a project

Copy `app-card/legend-of-litiguh.json` to `app-card/<slug>.json` and edit the policy half.
Nothing else needs changing — the derived half discovers what it can and omits the rest, so a
project with no screenplay simply has no screenplay row. Then
`python3 tools/build-app-card.py <slug>`.

## Design notes, so a future edit does not undo them

- **The entrance and the tilt are on different elements.** Both want `transform`, and a CSS
  animation beats an inline style — put them on one element and the animation silently
  swallows the pointer tilt.
- **The rise plays once.** A card that bobs forever is a moving click target, and motion
  running past five seconds has to be pausable to be accessible. The only ongoing motion is
  motion the user is causing.
- **The flat record is not a fallback, it is the deliverable.** The card is the fun part; the
  tables are the part you can print, search, and paste into an email.
