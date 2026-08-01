export const intakeGuide = {
  driveStatus:
    "Connect Google via /connections (OAuth) or a service account, then sync into content/drive-mirror/. Without credentials the folder stays private—manual uploads still work. Set GOOGLE_DRIVE_PRISM_FOLDER_ID when you point us at Prism files.",
  driveUrl:
    "https://drive.google.com/drive/folders/1n-qs33OhjlytqqPyoQMluXfhJ7b_EUpX",
  connectionsPath: "/connections",
  syncCommand: "npm run sync:drive",
  preferUploadHere: [
    {
      path: "content/drive-mirror/",
      why: "Automatic Google sync target (gitignored bulk; curate from here)",
    },
    {
      path: "content/manuscripts/som/prose/",
      why: "SoM full manuscript (DOCX/MD/PDF) for shortening passes",
    },
    {
      path: "content/manuscripts/som/screenplay/",
      why: "SoM screenplay full manuscript for cross-medium notes",
    },
    {
      path: "content/manuscripts/som/audiobook/",
      why: "Audio samples, chapter timestamps, narrator notes (files can be large—LFS or external link list OK)",
    },
    {
      path: "content/manuscripts/sow/prose/",
      why: "SoW manuscript + drafts",
    },
    {
      path: "content/manuscripts/sof/",
      why: "Book 3 started pages + snowflake/act maps",
    },
    {
      path: "content/planning/snowflake/",
      why: "Grouped chapters, acts, grouped acts, triplet & series maps",
    },
    {
      path: "content/feedback/som/ & content/feedback/sow/",
      why: "KDP screenshots, Amazon listing shots, review CSV/exports",
    },
    {
      path: "public/art/covers/ & public/art/chapters/",
      why: "Covers and per-chapter images extracted from Word/Sheets",
    },
  ],
  driveIsFineFor: [
    "Raw working sprawl and historical versions",
    "Huge audiobook masters",
    "Reference-only spreadsheets you are still editing",
  ],
  uploadBenefits: [
    "Agents can quote, diff, and rewrite against real text",
    "Images theme the UI accurately (icons, heroes, Explore textures)",
    "Reviews become structured revision directives, not guesses",
    "Screenplay ↔ prose alignment can be automated chapter-by-chapter",
  ],
  howWeDownload: [
    "Preferred: OAuth at /connections → paste GOOGLE_REFRESH_TOKEN → Sync (or npm run sync:drive)",
    "Alt: service account JSON + share the Drive folder with the SA email",
    "Prism: set GOOGLE_DRIVE_PRISM_FOLDER_ID then Sync Prism (CLI prefers Prism when set)",
    "gdown only works if the folder is public; yours returned 401 without auth",
    "After sync, copy curated files into manuscripts/feedback/art paths for commits",
  ],
};

export const higgsfieldIntegration = {
  docs: "https://cloud.higgsfield.ai",
  mcp: "https://higgsfield.ai/mcp",
  npm: "@higgsfield/client",
  env: ["HIGGSFIELD_API_KEY"],
  uses: [
    "Generate missing chapter key art from manuscript cues",
    "Tweak existing Drive stills into UI-consistent crops",
    "Produce Explore scene skyboxes and Temple/beach variants",
    "Style-lock characters (Ammon, Mikael, Guardians) via reference uploads",
  ],
};
