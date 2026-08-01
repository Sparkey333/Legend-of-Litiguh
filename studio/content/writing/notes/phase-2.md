# Writing phase 2 — asset upgrades + continuing

## Completed this pass (0.3)
- Asset library expanded: primary + alts + upgrade plates (covers SoM/SoW/SoF)
- Character alts: Ammon, Mikael, Guardian
- Scene alts: beach, temple, titans, reef, antigrav, Hidden Hearth
- Stones: Matter, Water, Fire, Air, Spirit
- Multi-provider forge UI + `/api/assets/generate` (Higgsfield, OpenAI, fal, Replicate)
- Explore: Primary/Alternative plate toggle; Fire Hidden Hearth scene added
- Selections manifest with review candidates + provider queue slots
- SoF c01 ash-tide draft seed + snowflake desks

## Active goals
1. Import Prism manuscripts into `manuscripts/som|sow|sof` via Drive sync
2. SoM shorten pass using regen brief once prose lands
3. Add keys → `npm run assets:generate` (Higgsfield first, then OpenAI/fal/Replicate)
4. Lock winners in `content/assets/manifests/selections.json`
5. Screenplay/prose matrix for Cephas beach + Temple
6. Prefer upgrade plates (`*-upgrade.png`) after review where stronger than primaries

## Asset upgrade rule
- Keep primary stable for UI defaults
- Store alts beside primary (`*-alt*.png`, `*-upgrade.png`, `*-hf.png`, `*-oai.png`)
- Mark chosen winner in selections.json when ready
- Higgsfield leads cinematic; fal/Replicate for fast skyboxes; OpenAI for BYOK covers
