export const intakeGuide = {
  driveStatus:
    "The shared Google Drive folder requires Google sign-in. This cloud agent cannot read it directly. Upload key exports into the repo (or make a public/anyone-with-link mirror of selected folders) to unlock manuscript-aware regen.",
  driveUrl:
    "https://drive.google.com/drive/folders/1n-qs33OhjlytqqPyoQMluXfhJ7b_EUpX",
  preferUploadHere: [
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
