/**
 * Clear regen / connections setup guide with working URLs.
 * Used by /setup, Connections UI, landing HTML, and Mac download flow.
 */

export type GuideLink = {
  label: string;
  href: string;
};

export type GuideStep = {
  n: number;
  title: string;
  detail: string;
  links?: GuideLink[];
  command?: string;
};

export type GuidePhase = {
  id: string;
  title: string;
  summary: string;
  steps: GuideStep[];
};

export const KEY_SITES: GuideLink[] = [
  { label: "Higgsfield Cloud", href: "https://cloud.higgsfield.ai" },
  { label: "Higgsfield MCP", href: "https://higgsfield.ai/mcp" },
  { label: "OpenAI API keys", href: "https://platform.openai.com/api-keys" },
  { label: "fal.ai keys", href: "https://fal.ai/dashboard/keys" },
  { label: "Replicate tokens", href: "https://replicate.com/account/api-tokens" },
  {
    label: "Google Drive API",
    href: "https://console.cloud.google.com/apis/library/drive.googleapis.com",
  },
  {
    label: "Google OAuth credentials",
    href: "https://console.cloud.google.com/apis/credentials",
  },
  {
    label: "Litiguh Drive folder",
    href: "https://drive.google.com/drive/folders/1n-qs33OhjlytqqPyoQMluXfhJ7b_EUpX",
  },
  {
    label: "Anthropic keys",
    href: "https://console.anthropic.com/settings/keys",
  },
  { label: "Google AI Studio", href: "https://aistudio.google.com/app/apikey" },
  { label: "OpenRouter keys", href: "https://openrouter.ai/keys" },
  {
    label: "Vercel AI Gateway BYOK",
    href: "https://vercel.com/docs/ai-gateway/byok",
  },
  {
    label: "Firecrawl API keys",
    href: "https://www.firecrawl.dev/app/api-keys",
  },
  { label: "Amazon KDP bookshelf", href: "https://kdp.amazon.com/en_US/bookshelf" },
];

export const DMG_PATHS = {
  default: "/downloads/Legend-of-Litiguh-Studio-macOS.dmg",
  arm64: "/downloads/Legend-of-Litiguh-Studio-macOS-arm64.dmg",
  x64: "/downloads/Legend-of-Litiguh-Studio-macOS-x64.dmg",
  filename: "Legend-of-Litiguh-Studio-macOS.dmg",
} as const;

export const setupPhases: GuidePhase[] = [
  {
    id: "env",
    title: "1. Create your local env file",
    summary: "Copy the example profile, then paste keys from the sites below.",
    steps: [
      {
        n: 1,
        title: "Copy the example env",
        detail:
          "In the project root, duplicate .env.example to .env.local. Never commit .env.local.",
        command: "cp .env.example .env.local",
      },
      {
        n: 2,
        title: "Open the Connections dashboard",
        detail:
          "After keys are pasted, /connections shows which providers are ready.",
        links: [{ label: "Open Connections in the app", href: "/connections" }],
      },
    ],
  },
  {
    id: "assets",
    title: "2. Asset providers (Higgsfield first)",
    summary:
      "Regen covers, Explore plates, and character alts. Higgsfield leads; others are BYOK alternatives.",
    steps: [
      {
        n: 1,
        title: "Create a Higgsfield key",
        detail:
          "Sign in, create KEY_ID:KEY_SECRET, set HIGGSFIELD_API_KEY in .env.local.",
        links: [
          { label: "https://cloud.higgsfield.ai", href: "https://cloud.higgsfield.ai" },
          { label: "MCP docs", href: "https://higgsfield.ai/mcp" },
        ],
      },
      {
        n: 2,
        title: "Optional — OpenAI Images",
        detail: "Same OPENAI_API_KEY powers cover alts and manuscript helpers.",
        links: [
          {
            label: "https://platform.openai.com/api-keys",
            href: "https://platform.openai.com/api-keys",
          },
        ],
      },
      {
        n: 3,
        title: "Optional — fal.ai skyboxes",
        detail: "Fast Flux/SDXL Explore environment plates. Set FAL_KEY.",
        links: [
          {
            label: "https://fal.ai/dashboard/keys",
            href: "https://fal.ai/dashboard/keys",
          },
        ],
      },
      {
        n: 4,
        title: "Optional — Replicate",
        detail: "Flux Schnell and model marketplace alts. Set REPLICATE_API_TOKEN.",
        links: [
          {
            label: "https://replicate.com/account/api-tokens",
            href: "https://replicate.com/account/api-tokens",
          },
        ],
      },
      {
        n: 5,
        title: "Run the asset forge",
        detail:
          "Live test in /assets/forge, then batch the queue. Lock winners in selections.json.",
        links: [
          { label: "Open live forge", href: "/assets/forge" },
          { label: "Asset library", href: "/assets" },
        ],
        command: "npm run assets:generate -- --provider=higgsfield",
      },
    ],
  },
  {
    id: "drive",
    title: "3. Google Drive + Prism manuscripts",
    summary: "Pull SoM/SoW/SoF manuscripts and planning desks into content/drive-mirror/.",
    steps: [
      {
        n: 1,
        title: "Enable the Drive API",
        detail: "Turn on Google Drive API for your Cloud project.",
        links: [
          {
            label: "Enable Drive API",
            href: "https://console.cloud.google.com/apis/library/drive.googleapis.com",
          },
        ],
      },
      {
        n: 2,
        title: "Create OAuth credentials",
        detail:
          "Create a Web application OAuth client. Add redirect URI exactly: http://localhost:3000/api/connections/google/callback",
        links: [
          {
            label: "Google credentials console",
            href: "https://console.cloud.google.com/apis/credentials",
          },
        ],
      },
      {
        n: 3,
        title: "Paste Client ID + Secret",
        detail:
          "Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local, then Connect from /connections.",
        links: [{ label: "Connect Google Drive", href: "/connections" }],
      },
      {
        n: 4,
        title: "Confirm the Litiguh folder",
        detail:
          "Default folder ID is already in .env.example. Add GOOGLE_DRIVE_PRISM_FOLDER_ID when Prism is ready.",
        links: [
          {
            label: "Open Litiguh Drive folder",
            href: "https://drive.google.com/drive/folders/1n-qs33OhjlytqqPyoQMluXfhJ7b_EUpX",
          },
        ],
      },
      {
        n: 5,
        title: "Sync into the repo",
        detail: "Use the Connections buttons or the CLI to mirror files.",
        command: "npm run sync:drive",
      },
    ],
  },
  {
    id: "llm",
    title: "4. Writing regen LLMs (optional)",
    summary: "BYOK models for shorten passes, Book 3 drafts, and cross-medium notes.",
    steps: [
      {
        n: 1,
        title: "OpenAI",
        detail: "Set OPENAI_API_KEY.",
        links: [
          {
            label: "https://platform.openai.com/api-keys",
            href: "https://platform.openai.com/api-keys",
          },
        ],
      },
      {
        n: 2,
        title: "Anthropic Claude",
        detail: "Set ANTHROPIC_API_KEY.",
        links: [
          {
            label: "https://console.anthropic.com/settings/keys",
            href: "https://console.anthropic.com/settings/keys",
          },
        ],
      },
      {
        n: 3,
        title: "Google Gemini",
        detail: "Set GOOGLE_GENERATIVE_AI_API_KEY.",
        links: [
          {
            label: "https://aistudio.google.com/app/apikey",
            href: "https://aistudio.google.com/app/apikey",
          },
        ],
      },
      {
        n: 4,
        title: "OpenRouter or Vercel AI Gateway",
        detail: "Useful when you want one gateway for many models.",
        links: [
          { label: "OpenRouter keys", href: "https://openrouter.ai/keys" },
          {
            label: "Vercel AI Gateway BYOK",
            href: "https://vercel.com/docs/ai-gateway/byok",
          },
        ],
      },
    ],
  },
  {
    id: "dmg",
    title: "5. Download & open the Mac Studio DMG",
    summary:
      "Get the refreshed app, then open it on macOS (unsigned build needs Right-click → Open).",
    steps: [
      {
        n: 1,
        title: "Download the DMG",
        detail:
          "Apple Silicon uses the default DMG. Intel Macs should use the x64 build.",
        links: [
          { label: "Download Apple Silicon DMG", href: DMG_PATHS.default },
          { label: "Download Intel x64 DMG", href: DMG_PATHS.x64 },
          { label: "Standalone HTML guide", href: "/setup.html" },
        ],
      },
      {
        n: 2,
        title: "Find it in Downloads",
        detail:
          "File name: Legend-of-Litiguh-Studio-macOS.dmg (also mirrored under the project Downloads/ folder).",
      },
      {
        n: 3,
        title: "Open the DMG (Gatekeeper)",
        detail:
          "Because this build is unsigned: Control-click (or Right-click) the .dmg → Open → Open. Or mount it, then Control-click the .app → Open.",
      },
      {
        n: 4,
        title: "Drag to Applications (optional)",
        detail:
          "After the volume mounts, drag Legend of Litiguh Studio into Applications, then launch from Launchpad.",
      },
    ],
  },
];

export const quickStartOrder: GuideLink[] = [
  { label: "1. Higgsfield", href: "https://cloud.higgsfield.ai" },
  {
    label: "2. Google credentials",
    href: "https://console.cloud.google.com/apis/credentials",
  },
  { label: "3. OpenAI keys", href: "https://platform.openai.com/api-keys" },
  { label: "4. fal.ai", href: "https://fal.ai/dashboard/keys" },
  {
    label: "5. Replicate",
    href: "https://replicate.com/account/api-tokens",
  },
  { label: "6. Connections UI", href: "/connections" },
  { label: "7. Asset forge", href: "/assets/forge" },
  { label: "8. Mac DMG", href: DMG_PATHS.default },
];
