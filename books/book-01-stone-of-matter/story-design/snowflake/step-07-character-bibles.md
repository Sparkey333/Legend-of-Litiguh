# Snowflake Step 7 — Character Bibles

In a single-novel Snowflake, Step 7 is where full character dossiers live. In a series, that
is the wrong home for them: Books 2 and 3 need the same dossiers, and a copy in Book 1's
folder becomes stale the moment Book 2 develops anyone.

**The character bibles for this series live in `shared/world-codex/characters/`.**

| Character | Dossier |
|---|---|
| Ammon Arcanum | `shared/world-codex/characters/ammon-arcanum.md` |
| Full cast roster, tiered, with occurrence counts | `shared/world-codex/characters/README.md` |
| Gwendolyn, Torin | `shared/world-codex/cosmology/creation-and-the-celestial-tier.md` |
| The Morningstar, the dark host | `shared/world-codex/cosmology/the-morningstar-and-outer-darkness.md` |
| Lyon and the Levitians | `shared/world-codex/factions-and-orders/the-leviticum.md` |

The compressed, book-specific version of each character — ambition, goal, conflict,
epiphany — is **Step 3**, which stays here because those fields are answered *per book*.

## Rule

- **Per-book facts** (what a character wants in *this* novel) → Step 3, here.
- **Permanent facts** (who they are, what they can do, who they are related to) →
  `shared/world-codex/`.

Never duplicate. Cite.

---

## Status & refinement

**Status: BY DESIGN A ROUTER — but its targets are mostly missing.**

The routing decision is right and should not be undone: permanent character facts belong in
`shared/world-codex/characters/` so Books 2 and 3 read the same dossier, and per-book facts
stay in Step 3. Never duplicate, cite.

**The gap is the targets.** `shared/world-codex/characters/` currently holds only
`README.md` (the tiered roster, with real counts) and `ammon-arcanum.md`. Every other
dossier this file points to does not exist yet.

**Next iteration.** Write `mikael-arcanum.md` and `maison.md` in `shared/world-codex/characters/`,
following the shape of `ammon-arcanum.md`. Then `lyon.md`. Mark each fact CANON / IMPLIED /
OPEN as that file does. This step is complete when its table has no dead links.
