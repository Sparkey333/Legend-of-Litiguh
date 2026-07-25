# World Codex — Legend of Litiguh

The single source of truth for the world. Every book in the series reads from these files;
none of them should re-state world facts locally. If Book 2 needs a rule about voids, it
cites `magic-system/creation-stones.md` — it does not restate it.

## Contents

| Folder | Holds |
|---|---|
| `cosmology/` | The making of Proelum, the celestial tier, the Great Fire, the Greater War |
| `magic-system/` | Creation Stones, understandings, the segmented mind, voids, the cost of power |
| `characters/` | Cast dossiers, grouped by tier |
| `locations/` | Horizon Islands, Cephas Island geography, the Leviticum, the Trial sites |
| `factions-and-orders/` | Litiguh, Levitians, Guardians, Sector Guard, the dark host |
| `culture-and-daily-life/` | The week, schooling, Equilibria, food, custom |
| `timeline/` | Master chronology from Creation to the end of Book 1 |
| `glossary.md` | Every proper noun, one line each |

## How this was built

Entities were mined mechanically from the finished Book 1 text
(`tools/entities.py` → `books/book-01-stone-of-matter/metadata/entity-index.json`),
then each entry was written up against the passages where it actually appears. Counts in
the dossiers are real occurrence counts from that index.

## Status key

Each entry carries a status so you can tell established canon from inference:

- **CANON** — stated on the page in Book 1.
- **IMPLIED** — strongly supported by the text but never stated outright.
- **OPEN** — a deliberate gap. These are the hooks Books 2 and 3 have to answer, and
  they are listed in `../series-bible/open-threads.md`.
