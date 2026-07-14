/**
 * Litiguh asset library — primary + alternatives across providers
 */

export type AssetKind =
  | "cover"
  | "scene"
  | "stone"
  | "chapter"
  | "character"
  | "ui"
  | "queued";

export type AssetProvider =
  | "generated"
  | "higgsfield"
  | "openai"
  | "fal"
  | "replicate"
  | "drive"
  | "queued";

export type LitiguhAsset = {
  id: string;
  kind: AssetKind;
  title: string;
  src: string;
  book?: "stone-of-matter" | "stone-of-water" | "stone-of-fire" | "series";
  sceneId?: string;
  source: AssetProvider;
  variantOf?: string;
  variantLabel?: string;
  prompt?: string;
  notes?: string;
};

export type ProviderProfile = {
  id: AssetProvider;
  name: string;
  mode: "direct" | "byok" | "local";
  setupUrl: string;
  envKeys: string[];
  notes: string;
};

export const assetProviders: ProviderProfile[] = [
  {
    id: "higgsfield",
    name: "Higgsfield AI",
    mode: "direct",
    setupUrl: "https://cloud.higgsfield.ai",
    envKeys: ["HIGGSFIELD_API_KEY"],
    notes: "Primary cinematic image/video. KEY_ID:KEY_SECRET.",
  },
  {
    id: "openai",
    name: "OpenAI Images",
    mode: "byok",
    setupUrl: "https://platform.openai.com/api-keys",
    envKeys: ["OPENAI_API_KEY"],
    notes: "gpt-image-1 / DALL·E alts when Higgsfield unavailable.",
  },
  {
    id: "fal",
    name: "fal.ai",
    mode: "byok",
    setupUrl: "https://fal.ai/dashboard/keys",
    envKeys: ["FAL_KEY"],
    notes: "Fast Flux / SDXL variants for Explore skyboxes.",
  },
  {
    id: "replicate",
    name: "Replicate",
    mode: "byok",
    setupUrl: "https://replicate.com/account/api-tokens",
    envKeys: ["REPLICATE_API_TOKEN"],
    notes: "Model marketplace alts (Flux, SD3, custom).",
  },
  {
    id: "generated",
    name: "Studio generated",
    mode: "local",
    setupUrl: "/assets",
    envKeys: [],
    notes: "Cursor/studio pipeline — current library default.",
  },
];

export const assets: LitiguhAsset[] = [
  {
    id: "cover-som",
    kind: "cover",
    title: "Stone of Matter — cover",
    src: "/art/covers/stone-of-matter.png",
    book: "stone-of-matter",
    source: "generated",
  },
  {
    id: "cover-som-alt-dawn",
    kind: "cover",
    title: "Stone of Matter — dawn alt",
    src: "/art/covers/stone-of-matter-alt-dawn.png",
    book: "stone-of-matter",
    source: "generated",
    variantOf: "cover-som",
    variantLabel: "Dawn calm",
  },
  {
    id: "cover-som-alt-mythic",
    kind: "cover",
    title: "Stone of Matter — mythic alt",
    src: "/art/covers/stone-of-matter-alt-mythic.png",
    book: "stone-of-matter",
    source: "generated",
    variantOf: "cover-som",
    variantLabel: "Mythic titans",
  },
  {
    id: "cover-som-upgrade",
    kind: "cover",
    title: "Stone of Matter — upgrade plate",
    src: "/art/covers/stone-of-matter-upgrade.png",
    book: "stone-of-matter",
    source: "generated",
    variantOf: "cover-som",
    variantLabel: "Upgrade 0.3",
  },
  {
    id: "cover-sow",
    kind: "cover",
    title: "Stone of Water — cover",
    src: "/art/covers/stone-of-water.png",
    book: "stone-of-water",
    source: "generated",
  },
  {
    id: "cover-sow-alt-storm",
    kind: "cover",
    title: "Stone of Water — storm alt",
    src: "/art/covers/stone-of-water-alt-storm.png",
    book: "stone-of-water",
    source: "generated",
    variantOf: "cover-sow",
    variantLabel: "Storm tide",
  },
  {
    id: "cover-sow-upgrade",
    kind: "cover",
    title: "Stone of Water — upgrade plate",
    src: "/art/covers/stone-of-water-upgrade.png",
    book: "stone-of-water",
    source: "generated",
    variantOf: "cover-sow",
    variantLabel: "Upgrade 0.3",
  },
  {
    id: "cover-sof",
    kind: "cover",
    title: "Stone of Fire — cover",
    src: "/art/covers/stone-of-fire.png",
    book: "stone-of-fire",
    source: "generated",
  },
  {
    id: "cover-sof-alt-forge",
    kind: "cover",
    title: "Stone of Fire — forge alt",
    src: "/art/covers/stone-of-fire-alt-forge.png",
    book: "stone-of-fire",
    source: "generated",
    variantOf: "cover-sof",
    variantLabel: "Temple forge",
  },
  {
    id: "cover-sof-upgrade",
    kind: "cover",
    title: "Stone of Fire — upgrade plate",
    src: "/art/covers/stone-of-fire-upgrade.png",
    book: "stone-of-fire",
    source: "generated",
    variantOf: "cover-sof",
    variantLabel: "Upgrade 0.3",
  },
  {
    id: "scene-beach",
    kind: "scene",
    title: "Cephas Beach Assault",
    src: "/art/scenes/cephas-beach-assault.png",
    book: "stone-of-matter",
    sceneId: "cephas-beach-assault",
    source: "generated",
  },
  {
    id: "scene-beach-alt",
    kind: "scene",
    title: "Cephas Beach — Guardian POV alt",
    src: "/art/scenes/cephas-beach-assault-alt.png",
    book: "stone-of-matter",
    sceneId: "cephas-beach-assault",
    source: "generated",
    variantOf: "scene-beach",
    variantLabel: "Guardian POV",
  },
  {
    id: "scene-temple",
    kind: "scene",
    title: "Temple Interior",
    src: "/art/scenes/temple-interior.png",
    book: "stone-of-matter",
    sceneId: "temple-interior",
    source: "generated",
  },
  {
    id: "scene-temple-alt",
    kind: "scene",
    title: "Temple — doors opening alt",
    src: "/art/scenes/temple-interior-alt.png",
    book: "stone-of-matter",
    sceneId: "temple-interior",
    source: "generated",
    variantOf: "scene-temple",
    variantLabel: "Doors opening",
  },
  {
    id: "scene-antigrav",
    kind: "scene",
    title: "Anti-Gravity Chamber",
    src: "/art/scenes/training-antigrav.png",
    book: "stone-of-matter",
    sceneId: "training-antigrav",
    source: "generated",
  },
  {
    id: "scene-antigrav-alt",
    kind: "scene",
    title: "Anti-Gravity — platform scale alt",
    src: "/art/scenes/training-antigrav-alt.png",
    book: "stone-of-matter",
    sceneId: "training-antigrav",
    source: "generated",
    variantOf: "scene-antigrav",
    variantLabel: "Platform scale",
  },
  {
    id: "scene-titans",
    kind: "scene",
    title: "Dream Titans",
    src: "/art/scenes/dream-titans.png",
    book: "stone-of-matter",
    sceneId: "dream-titans",
    source: "generated",
  },
  {
    id: "scene-titans-alt",
    kind: "scene",
    title: "Dream Titans — stones focus alt",
    src: "/art/scenes/dream-titans-alt.png",
    book: "stone-of-matter",
    sceneId: "dream-titans",
    source: "generated",
    variantOf: "scene-titans",
    variantLabel: "Seven stones",
  },
  {
    id: "scene-reef",
    kind: "scene",
    title: "Reef Gate — Stone of Water",
    src: "/art/scenes/water-reef-gate.png",
    book: "stone-of-water",
    sceneId: "water-reef-gate",
    source: "generated",
  },
  {
    id: "scene-reef-alt",
    kind: "scene",
    title: "Reef Gate — night biolume alt",
    src: "/art/scenes/water-reef-gate-alt.png",
    book: "stone-of-water",
    sceneId: "water-reef-gate",
    source: "generated",
    variantOf: "scene-reef",
    variantLabel: "Night biolume",
  },
  {
    id: "scene-hearth",
    kind: "scene",
    title: "Hidden Hearth — Fire",
    src: "/art/scenes/hidden-hearth.png",
    book: "stone-of-fire",
    sceneId: "hidden-hearth",
    source: "generated",
  },
  {
    id: "scene-hearth-alt",
    kind: "scene",
    title: "Hidden Hearth — anvil chamber alt",
    src: "/art/scenes/hidden-hearth-alt.png",
    book: "stone-of-fire",
    sceneId: "hidden-hearth",
    source: "generated",
    variantOf: "scene-hearth",
    variantLabel: "Anvil chamber",
  },
  {
    id: "stone-matter",
    kind: "stone",
    title: "Stone of Matter",
    src: "/art/stones/matter.png",
    book: "stone-of-matter",
    source: "generated",
  },
  {
    id: "stone-water",
    kind: "stone",
    title: "Stone of Water",
    src: "/art/stones/water.png",
    book: "stone-of-water",
    source: "generated",
  },
  {
    id: "stone-fire",
    kind: "stone",
    title: "Stone of Fire",
    src: "/art/stones/fire.png",
    book: "stone-of-fire",
    source: "generated",
  },
  {
    id: "stone-air",
    kind: "stone",
    title: "Stone of Air",
    src: "/art/stones/air.png",
    book: "series",
    source: "generated",
  },
  {
    id: "stone-spirit",
    kind: "stone",
    title: "Stone of Spirit",
    src: "/art/stones/spirit.png",
    book: "series",
    source: "generated",
  },
  {
    id: "char-ammon",
    kind: "character",
    title: "Ammon",
    src: "/art/characters/ammon.png",
    book: "series",
    source: "generated",
  },
  {
    id: "char-ammon-alt",
    kind: "character",
    title: "Ammon — dream-worn alt",
    src: "/art/characters/ammon-alt.png",
    book: "series",
    source: "generated",
    variantOf: "char-ammon",
    variantLabel: "Dream-worn",
  },
  {
    id: "char-mikael",
    kind: "character",
    title: "Mikael",
    src: "/art/characters/mikael.png",
    book: "series",
    source: "generated",
  },
  {
    id: "char-mikael-alt",
    kind: "character",
    title: "Mikael — dusk resolve alt",
    src: "/art/characters/mikael-alt.png",
    book: "series",
    source: "generated",
    variantOf: "char-mikael",
    variantLabel: "Dusk resolve",
  },
  {
    id: "char-guardian",
    kind: "character",
    title: "Cephas Guardian",
    src: "/art/characters/guardian.png",
    book: "series",
    source: "generated",
  },
  {
    id: "char-guardian-alt",
    kind: "character",
    title: "Cephas Guardian — solemn alt",
    src: "/art/characters/guardian-alt.png",
    book: "series",
    source: "generated",
    variantOf: "char-guardian",
    variantLabel: "Solemn dusk",
  },
  {
    id: "chapter-furnace",
    kind: "chapter",
    title: "Dream of the Furnace (c04)",
    src: "/art/chapters/sof-c04-dream-furnace.png",
    book: "stone-of-fire",
    source: "generated",
  },
  {
    id: "chapter-ash-tide",
    kind: "chapter",
    title: "Ash on the Tide (c01)",
    src: "/art/chapters/sof-c01-ash-tide.png",
    book: "stone-of-fire",
    source: "generated",
  },
  {
    id: "chapter-ships",
    kind: "chapter",
    title: "Foreign Ships — SoM",
    src: "/art/chapters/som-foreign-ships.png",
    book: "stone-of-matter",
    source: "generated",
  },
  {
    id: "chapter-ships-alt",
    kind: "chapter",
    title: "Foreign Ships — assault plate alt",
    src: "/art/chapters/som-foreign-ships-alt.png",
    book: "stone-of-matter",
    source: "generated",
    variantOf: "chapter-ships",
    variantLabel: "Assault plate",
  },
  {
    id: "ui-hero",
    kind: "ui",
    title: "Hero — Cephas dawn",
    src: "/art/ui/hero-cephas.png",
    book: "series",
    source: "generated",
  },
  {
    id: "ui-hero-alt",
    kind: "ui",
    title: "Hero — twilight lagoon alt",
    src: "/art/ui/hero-cephas-alt.png",
    book: "series",
    source: "generated",
    variantOf: "ui-hero",
    variantLabel: "Twilight lagoon",
  },
  {
    id: "ui-icon",
    kind: "ui",
    title: "App icon",
    src: "/art/ui/app-icon.png",
    book: "series",
    source: "generated",
  },
  {
    id: "ui-icon-alt",
    kind: "ui",
    title: "App icon — seven-stone alt",
    src: "/art/ui/app-icon-alt.png",
    book: "series",
    source: "generated",
    variantOf: "ui-icon",
    variantLabel: "Seven stones",
  },
];

export type QueueJob = {
  id: string;
  provider: AssetProvider;
  outPath: string;
  prompt: string;
  aspect: string;
  variantOf?: string;
  priority: number;
};

/** Multi-provider generation queue — npm run assets:generate */
export const generationQueue: QueueJob[] = [
  {
    id: "hf-som-cover-v2",
    provider: "higgsfield",
    outPath: "public/art/covers/stone-of-matter-hf.png",
    aspect: "3:4",
    variantOf: "cover-som",
    priority: 1,
    prompt:
      "Legend of Litiguh book cover, Stone of Matter, Cephas Island crimson sunset, white temple, Guardians on beach, amber creation stone, cinematic fantasy, no text",
  },
  {
    id: "hf-sow-cover-v2",
    provider: "higgsfield",
    outPath: "public/art/covers/stone-of-water-hf.png",
    aspect: "3:4",
    variantOf: "cover-sow",
    priority: 1,
    prompt:
      "Legend of Litiguh book cover, Stone of Water, turquoise reef gateway, glowing blue creation stone, cinematic fantasy, no text",
  },
  {
    id: "hf-sof-cover",
    provider: "higgsfield",
    outPath: "public/art/covers/stone-of-fire-hf.png",
    aspect: "3:4",
    variantOf: "cover-sof",
    priority: 1,
    prompt:
      "Legend of Litiguh book cover, Stone of Fire, ember cliffs molten creation stone, cinematic fantasy, no text",
  },
  {
    id: "hf-beach-skybox",
    provider: "higgsfield",
    outPath: "public/art/scenes/cephas-beach-skybox-hf.png",
    aspect: "16:9",
    variantOf: "scene-beach",
    priority: 2,
    prompt:
      "Panoramic environment plate Cephas tropical beach crimson sunset white temple, Legend of Litiguh, no characters, no text",
  },
  {
    id: "hf-ammon",
    provider: "higgsfield",
    outPath: "public/art/characters/ammon-hf.png",
    aspect: "3:4",
    variantOf: "char-ammon",
    priority: 2,
    prompt:
      "Character portrait Ammon thoughtful young Guardian trainee tropical fantasy Legend of Litiguh, no text",
  },
  {
    id: "hf-mikael",
    provider: "higgsfield",
    outPath: "public/art/characters/mikael-hf.png",
    aspect: "3:4",
    variantOf: "char-mikael",
    priority: 2,
    prompt:
      "Character portrait Mikael Ammon's brother determined Guardian trainee Legend of Litiguh, no text",
  },
  {
    id: "oai-som-alt",
    provider: "openai",
    outPath: "public/art/covers/stone-of-matter-oai.png",
    aspect: "3:4",
    variantOf: "cover-som",
    priority: 3,
    prompt:
      "Epic fantasy book cover Stone of Matter Legend of Litiguh tropical island temple amber stone cinematic, no text",
  },
  {
    id: "oai-ammon",
    provider: "openai",
    outPath: "public/art/characters/ammon-oai.png",
    aspect: "3:4",
    variantOf: "char-ammon",
    priority: 3,
    prompt:
      "Fantasy character portrait young man Ammon Guardian trainee Legend of Litiguh, painterly, no text",
  },
  {
    id: "fal-reef-skybox",
    provider: "fal",
    outPath: "public/art/scenes/water-reef-skybox-fal.png",
    aspect: "16:9",
    variantOf: "scene-reef",
    priority: 3,
    prompt:
      "Underwater reef gateway environment plate turquoise light blue creation stone Legend of Litiguh, no text",
  },
  {
    id: "fal-hearth",
    provider: "fal",
    outPath: "public/art/scenes/hidden-hearth-fal.png",
    aspect: "16:9",
    variantOf: "scene-hearth",
    priority: 3,
    prompt:
      "Basalt cave hearth molten creation stone ember light Legend of Litiguh environment, no text",
  },
  {
    id: "rep-titans",
    provider: "replicate",
    outPath: "public/art/scenes/dream-titans-rep.png",
    aspect: "16:9",
    variantOf: "scene-titans",
    priority: 3,
    prompt:
      "Cosmic titans above glowing planet seven creation stones light vs dark Legend of Litiguh, no text",
  },
];

export function primaryAssets() {
  return assets.filter((a) => !a.variantOf);
}

export function variantsOf(id: string) {
  return assets.filter((a) => a.variantOf === id);
}

export function assetsForBook(book: string) {
  return assets.filter((a) => a.book === book);
}

export function assetForScene(sceneId: string, preferAlt = false) {
  const matches = assets.filter((a) => a.sceneId === sceneId);
  if (preferAlt) {
    return matches.find((a) => a.variantOf) ?? matches[0];
  }
  return matches.find((a) => !a.variantOf) ?? matches[0];
}

export function familyFor(id: string) {
  const primary =
    assets.find((a) => a.id === id && !a.variantOf) ??
    assets.find((a) => a.id === assets.find((x) => x.id === id)?.variantOf);
  if (!primary) return [];
  return [primary, ...variantsOf(primary.id)];
}
