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
| `/connections` | BYOK + Google OAuth profile (setup URL per key) |
| `/intake` | Drive vs repo upload guidance |
| `/downloads/*.dmg` | macOS Studio installer (after `npm run build:mac-dmg`) |

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open **http://localhost:3000/connections** — every provider lists a working console URL and manual steps (Hermes-style profile).

## Connections / BYOK

`.env.example` documents:

- **Google Drive** OAuth (+ optional Prism folder ID)
- **Higgsfield** (assets)
- **OpenAI / Anthropic / Gemini / OpenRouter** (BYOK LLMs)
- **Vercel AI Gateway** (OIDC or team BYOK)
- **Firecrawl** (Amazon listing ingest)
- **Amazon KDP** ASINs/URLs (manual)

## Google Drive → local / repo

Folder: [Litiguh Drive](https://drive.google.com/drive/folders/1n-qs33OhjlytqqPyoQMluXfhJ7b_EUpX)

1. Enable Drive API + create OAuth client ([credentials](https://console.cloud.google.com/apis/credentials))
2. Set `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` in `.env.local`
3. Visit `/connections` → **Connect Google Drive** → paste `GOOGLE_REFRESH_TOKEN`
4. When ready, set `GOOGLE_DRIVE_PRISM_FOLDER_ID` to your Prism subtree
5. Sync:

```bash
npm run sync:drive          # prefers Prism if set
npm run sync:drive -- --root
```

Files land in `content/drive-mirror/` (gitignored bulk). Curate into `content/manuscripts/`, `content/feedback/`, and `public/art/` before committing.

Without credentials, public `gdown` returns **401** on this private folder — OAuth/SA is required.

## macOS desktop app

```bash
npm run build:mac-dmg
```

Produces Electron `.app` bundles + `.dmg` / `.zip` in:

- `Downloads/` (project folder)
- `public/downloads/` (landing page: `/downloads/Legend-of-Litiguh-Studio-macOS.dmg`)
- Cursor artifacts under `/opt/cursor/artifacts/litiguh-dmg/`

Apple Silicon default DMG; Intel = `…-x64.dmg`. Unsigned — Right-click → Open on first launch.

Cloud agents cannot write your Mac `~/Downloads`; copy from the project `Downloads/` folder or the site link.

## Stack

Next.js (App Router) · Electron (macOS DMG) · Tailwind · Framer Motion · React Three Fiber · Google APIs · Higgsfield

## Author

B. L. Barkey — *Legend of Litiguh*
