# Legend of Litiguh

Official studio + landing site for **B. L. Barkey**’s epic fantasy series *Legend of Litiguh*—starting with *Stone of Matter* and *Stone of Water*, expanding Book 3 (*Stone of Fire*), and mapping the nine-book / three-trilogy arc.

## What’s in the app

| Route | Purpose |
| --- | --- |
| `/` | Litiguh-themed landing |
| `/books/stone-of-matter` · `/books/stone-of-water` | Book desks (blurbs, KDP meta, formats, revision goals) |
| `/series` | Nine-book arc + world pillars |
| `/studio` | Book 3 act/chapter expansion + regen priorities |
| `/feedback` | Review corpus → revision directives |
| `/adaptations` | Prose ↔ audio ↔ screenplay ↔ film/TV ↔ manga/anime ↔ 3D/VR notes |
| `/explore` | Three.js scene prototypes of best set pieces |
| `/assets` | Higgsfield AI generate/tweak panel |
| `/intake` | Drive vs repo upload guidance |

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Optional: set `HIGGSFIELD_API_KEY` (`KEY_ID:KEY_SECRET`) for live asset generation.

## Google Drive

Folder: [Litiguh Drive](https://drive.google.com/drive/folders/1n-qs33OhjlytqqPyoQMluXfhJ7b_EUpX)

This environment cannot sign into Google Drive. **Upload manuscripts, covers, chapter art, screenplay, KDP screenshots, and review exports into `content/` and `public/art/`** (see `/intake`). Keep huge audiobook masters on Drive if needed; a chapter timestamp index in-repo is enough to start.

## Stack

Next.js (App Router) · Tailwind · Framer Motion · React Three Fiber · Higgsfield API route

## Author

B. L. Barkey — *Legend of Litiguh*
