/**
 * Litiguh connection profile standard
 * -----------------------------------
 * Each provider documents:
 * - working setup URL(s) for keys / consoles
 * - env keys (BYOK or direct)
 * - short manual setup steps
 * - optional base URL overrides
 *
 * Mirror of Hermes-agent .env.example style: "Get your key at: <url>"
 */

export type ConnectionMode = "direct" | "byok" | "oauth" | "manual";

export type ConnectionKey = {
  env: string;
  label: string;
  /** Working URL to create / manage this credential */
  setupUrl: string;
  required?: boolean;
  secret?: boolean;
  placeholder?: string;
  notes?: string;
};

export type ConnectionProfile = {
  id: string;
  name: string;
  category: "storage" | "assets" | "llm" | "gateway" | "commerce" | "tools";
  mode: ConnectionMode;
  summary: string;
  docsUrl: string;
  keys: ConnectionKey[];
  manualSteps: string[];
  /** Optional API / OpenAI-compatible base URL env */
  baseUrlEnv?: string;
  defaultBaseUrl?: string;
  enabledBy?: string[];
};

export const DEFAULT_DRIVE_FOLDER_ID = "1n-qs33OhjlytqqPyoQMluXfhJ7b_EUpX";

export const connectionProfiles: ConnectionProfile[] = [
  {
    id: "google-drive",
    name: "Google Drive",
    category: "storage",
    mode: "oauth",
    summary:
      "Pull Litiguh manuscripts, Prism files, covers, and snowflake plans from your Drive folder into content/.",
    docsUrl: "https://console.cloud.google.com/apis/credentials",
    keys: [
      {
        env: "GOOGLE_CLIENT_ID",
        label: "OAuth Client ID",
        setupUrl: "https://console.cloud.google.com/apis/credentials",
        required: true,
        notes: "Create OAuth client → Web application. Add redirect URI below.",
      },
      {
        env: "GOOGLE_CLIENT_SECRET",
        label: "OAuth Client Secret",
        setupUrl: "https://console.cloud.google.com/apis/credentials",
        required: true,
        secret: true,
      },
      {
        env: "GOOGLE_REDIRECT_URI",
        label: "OAuth redirect URI",
        setupUrl: "https://console.cloud.google.com/apis/credentials",
        placeholder: "http://localhost:6063/api/connections/google/callback",
        notes: "Must match an Authorized redirect URI on the OAuth client.",
      },
      {
        env: "GOOGLE_REFRESH_TOKEN",
        label: "Refresh token (after OAuth once)",
        setupUrl: "http://localhost:6063/connections",
        secret: true,
        notes: "Filled by /api/connections/google/start → callback, or paste manually.",
      },
      {
        env: "GOOGLE_DRIVE_FOLDER_ID",
        label: "Root Litiguh folder ID",
        setupUrl:
          "https://drive.google.com/drive/folders/1n-qs33OhjlytqqPyoQMluXfhJ7b_EUpX",
        placeholder: DEFAULT_DRIVE_FOLDER_ID,
        notes: "Default is your shared Litiguh Drive folder.",
      },
      {
        env: "GOOGLE_DRIVE_PRISM_FOLDER_ID",
        label: "Prism files folder ID (optional)",
        setupUrl: "https://drive.google.com/drive/my-drive",
        notes:
          "Point this at your Prism subtree when ready — sync prefers it for manuscript mirrors.",
      },
      {
        env: "GOOGLE_SERVICE_ACCOUNT_JSON",
        label: "Service account JSON (alt to OAuth)",
        setupUrl: "https://console.cloud.google.com/iam-admin/serviceaccounts",
        secret: true,
        notes:
          "Paste JSON or path. Folder must be shared with the SA email. Prefer OAuth for personal Drive.",
      },
    ],
    manualSteps: [
      "Enable Google Drive API: https://console.cloud.google.com/apis/library/drive.googleapis.com",
      "Create OAuth client (Desktop or Web) at https://console.cloud.google.com/apis/credentials",
      "Add redirect URI http://localhost:6063/api/connections/google/callback (or your deploy URL)",
      "Copy Client ID + Secret into .env.local",
      "Open /connections → Connect Google Drive (or visit /api/connections/google/start)",
      "Paste GOOGLE_DRIVE_PRISM_FOLDER_ID when you want Prism files preferred",
      "Run npm run sync:drive to download into content/drive-mirror/",
    ],
  },
  {
    id: "higgsfield",
    name: "Higgsfield AI",
    category: "assets",
    mode: "direct",
    summary: "Generate and tweak Litiguh covers, chapter art, and Explore textures.",
    docsUrl: "https://cloud.higgsfield.ai",
    keys: [
      {
        env: "HIGGSFIELD_API_KEY",
        label: "API key (KEY_ID:KEY_SECRET)",
        setupUrl: "https://cloud.higgsfield.ai",
        required: true,
        secret: true,
        notes: "Prefer KEY_ID:KEY_SECRET in one value for the JS client.",
      },
    ],
    manualSteps: [
      "Sign in at https://cloud.higgsfield.ai",
      "Create an API key pair and set HIGGSFIELD_API_KEY=KEY_ID:KEY_SECRET",
      "Optional MCP: https://higgsfield.ai/mcp",
      "Test from /assets/forge (provider: Higgsfield)",
      "Batch queue: npm run assets:generate -- --provider=higgsfield",
    ],
    baseUrlEnv: "HIGGSFIELD_BASE_URL",
    defaultBaseUrl: "https://api.higgsfield.ai",
  },
  {
    id: "fal",
    name: "fal.ai",
    category: "assets",
    mode: "byok",
    summary: "Fast Flux/SDXL alternatives for Explore skyboxes and cover alts.",
    docsUrl: "https://fal.ai/dashboard/keys",
    keys: [
      {
        env: "FAL_KEY",
        label: "API key",
        setupUrl: "https://fal.ai/dashboard/keys",
        secret: true,
      },
    ],
    manualSteps: [
      "Create a key at https://fal.ai/dashboard/keys",
      "Set FAL_KEY in .env.local",
      "Run npm run assets:generate -- --provider=fal",
    ],
  },
  {
    id: "replicate",
    name: "Replicate",
    category: "assets",
    mode: "byok",
    summary: "Model marketplace alts (Flux Schnell etc.) for scene upgrades.",
    docsUrl: "https://replicate.com/account/api-tokens",
    keys: [
      {
        env: "REPLICATE_API_TOKEN",
        label: "API token",
        setupUrl: "https://replicate.com/account/api-tokens",
        secret: true,
      },
    ],
    manualSteps: [
      "Create a token at https://replicate.com/account/api-tokens",
      "Set REPLICATE_API_TOKEN",
      "Run npm run assets:generate -- --provider=replicate",
    ],
  },
  {
    id: "openai",
    name: "OpenAI",
    category: "llm",
    mode: "byok",
    summary: "BYOK for manuscript regen and Image API cover alternatives.",
    docsUrl: "https://platform.openai.com/api-keys",
    keys: [
      {
        env: "OPENAI_API_KEY",
        label: "API key",
        setupUrl: "https://platform.openai.com/api-keys",
        secret: true,
      },
    ],
    manualSteps: [
      "Create a key at https://platform.openai.com/api-keys",
      "Paste into .env.local as OPENAI_API_KEY",
      "Images: npm run assets:generate -- --provider=openai",
      "Or attach via Vercel AI Gateway BYOK: https://vercel.com/docs/ai-gateway/byok",
    ],
    baseUrlEnv: "OPENAI_BASE_URL",
    defaultBaseUrl: "https://api.openai.com/v1",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    category: "llm",
    mode: "byok",
    summary: "BYOK Claude models for long-form Litiguh editing passes.",
    docsUrl: "https://console.anthropic.com/settings/keys",
    keys: [
      {
        env: "ANTHROPIC_API_KEY",
        label: "API key",
        setupUrl: "https://console.anthropic.com/settings/keys",
        secret: true,
      },
    ],
    manualSteps: [
      "Create a key at https://console.anthropic.com/settings/keys",
      "Set ANTHROPIC_API_KEY in .env.local or Vercel env",
    ],
    baseUrlEnv: "ANTHROPIC_BASE_URL",
    defaultBaseUrl: "https://api.anthropic.com",
  },
  {
    id: "google-ai",
    name: "Google AI Studio (Gemini)",
    category: "llm",
    mode: "byok",
    summary: "Gemini for outline expansion and multi-medium notes.",
    docsUrl: "https://aistudio.google.com/app/apikey",
    keys: [
      {
        env: "GOOGLE_GENERATIVE_AI_API_KEY",
        label: "Gemini API key",
        setupUrl: "https://aistudio.google.com/app/apikey",
        secret: true,
      },
      {
        env: "GOOGLE_API_KEY",
        label: "Alias (optional)",
        setupUrl: "https://aistudio.google.com/app/apikey",
        secret: true,
        notes: "Accepted as alias for GOOGLE_GENERATIVE_AI_API_KEY",
      },
    ],
    manualSteps: [
      "Get a key at https://aistudio.google.com/app/apikey",
      "Set GOOGLE_GENERATIVE_AI_API_KEY (or GOOGLE_API_KEY)",
    ],
    baseUrlEnv: "GOOGLE_GENERATIVE_AI_BASE_URL",
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    category: "gateway",
    mode: "byok",
    summary: "Single BYOK gateway to many models for Studio regen.",
    docsUrl: "https://openrouter.ai/keys",
    keys: [
      {
        env: "OPENROUTER_API_KEY",
        label: "API key",
        setupUrl: "https://openrouter.ai/keys",
        secret: true,
      },
    ],
    manualSteps: [
      "Create a key at https://openrouter.ai/keys",
      "Set OPENROUTER_API_KEY",
    ],
    baseUrlEnv: "OPENROUTER_BASE_URL",
    defaultBaseUrl: "https://openrouter.ai/api/v1",
  },
  {
    id: "vercel-ai-gateway",
    name: "Vercel AI Gateway",
    category: "gateway",
    mode: "byok",
    summary:
      "Preferred on Vercel — OIDC or BYOK provider keys attached at the team gateway.",
    docsUrl: "https://vercel.com/docs/ai-gateway",
    keys: [
      {
        env: "AI_GATEWAY_API_KEY",
        label: "Gateway API key (optional if OIDC)",
        setupUrl: "https://vercel.com/docs/ai-gateway",
        secret: true,
      },
      {
        env: "VERCEL_OIDC_TOKEN",
        label: "OIDC token (auto via vercel env pull)",
        setupUrl: "https://vercel.com/docs/environment-variables",
        secret: true,
        notes: "Prefer `vercel env pull .env.local` over pasting.",
      },
    ],
    manualSteps: [
      "Link project: vercel link",
      "Pull env: vercel env pull .env.local --yes",
      "BYOK dashboard: https://vercel.com/docs/ai-gateway/byok",
      "Attach OpenAI/Anthropic/Google keys at team AI Gateway → Bring Your Own Key",
    ],
  },
  {
    id: "firecrawl",
    name: "Firecrawl",
    category: "tools",
    mode: "byok",
    summary: "Scrape Amazon/KDP listing pages and review HTML into feedback/.",
    docsUrl: "https://www.firecrawl.dev/app/api-keys",
    keys: [
      {
        env: "FIRECRAWL_API_KEY",
        label: "API key",
        setupUrl: "https://www.firecrawl.dev/app/api-keys",
        secret: true,
      },
    ],
    manualSteps: [
      "Create a key at https://www.firecrawl.dev/app/api-keys",
      "Set FIRECRAWL_API_KEY for listing/review ingest jobs",
    ],
    baseUrlEnv: "FIRECRAWL_BASE_URL",
    defaultBaseUrl: "https://api.firecrawl.dev",
  },
  {
    id: "amazon-kdp",
    name: "Amazon KDP / listings",
    category: "commerce",
    mode: "manual",
    summary:
      "No public API for author dashboards — export screenshots & reports, drop into content/feedback/.",
    docsUrl: "https://kdp.amazon.com/en_US/bookshelf",
    keys: [
      {
        env: "AMAZON_SOM_ASIN",
        label: "Stone of Matter ASIN",
        setupUrl: "https://kdp.amazon.com/en_US/bookshelf",
        placeholder: "B07QDW1XF6",
      },
      {
        env: "AMAZON_SOW_ASIN",
        label: "Stone of Water ASIN",
        setupUrl: "https://kdp.amazon.com/en_US/bookshelf",
      },
      {
        env: "AMAZON_SOM_URL",
        label: "SoM store URL",
        setupUrl: "https://www.amazon.com/dp/B07QDW1XF6",
        placeholder: "https://www.amazon.com/dp/B07QDW1XF6",
      },
      {
        env: "AMAZON_SOW_URL",
        label: "SoW store URL",
        setupUrl: "https://kdp.amazon.com/en_US/bookshelf",
      },
    ],
    manualSteps: [
      "Open https://kdp.amazon.com/en_US/bookshelf",
      "Copy ASINs + public store URLs into .env.local",
      "Download sales/review screenshots into content/feedback/som|sow/",
      "Optional: use Firecrawl BYOK to scrape public listing pages",
    ],
  },
  {
    id: "site",
    name: "Site / app",
    category: "tools",
    mode: "direct",
    summary: "Public URL used for OAuth redirects and absolute asset links.",
    docsUrl: "https://vercel.com/docs/projects/environment-variables",
    keys: [
      {
        env: "NEXT_PUBLIC_SITE_URL",
        label: "Public site URL",
        setupUrl: "http://localhost:6063",
        placeholder: "http://localhost:6063",
        required: true,
      },
    ],
    manualSteps: [
      "Local: NEXT_PUBLIC_SITE_URL=http://localhost:6063",
      "Prod: set to your Vercel deployment URL",
    ],
  },
];

export function getConnection(id: string) {
  return connectionProfiles.find((p) => p.id === id);
}

export function allEnvKeys(): string[] {
  const keys = new Set<string>();
  for (const p of connectionProfiles) {
    for (const k of p.keys) keys.add(k.env);
    if (p.baseUrlEnv) keys.add(p.baseUrlEnv);
  }
  return [...keys];
}
