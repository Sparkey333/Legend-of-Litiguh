/**
 * Asset library — generated + Higgsfield queue
 * Paths are under /public/art
 */

export type AssetKind =
  | "cover"
  | "scene"
  | "stone"
  | "chapter"
  | "ui"
  | "queued";

export type LitiguhAsset = {
  id: string;
  kind: AssetKind;
  title: string;
  src: string;
  book?: "stone-of-matter" | "stone-of-water" | "stone-of-fire" | "series";
  sceneId?: string;
  source: "generated" | "higgsfield" | "drive" | "queued";
  prompt?: string;
  notes?: string;
};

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
    id: "cover-sof",
    kind: "cover",
    title: "Stone of Fire — cover",
    src: "/art/covers/stone-of-fire.png",
    book: "stone-of-fire",
    source: "generated",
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
    id: "scene-beach",
    kind: "scene",
    title: "Cephas Beach Assault",
    src: "/art/scenes/cephas-beach-assault.png",
    book: "stone-of-matter",
    sceneId: "cephas-beach-assault",
    source: "generated",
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
    id: "scene-antigrav",
    kind: "scene",
    title: "Anti-Gravity Chamber",
    src: "/art/scenes/training-antigrav.png",
    book: "stone-of-matter",
    sceneId: "training-antigrav",
    source: "generated",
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
    id: "scene-reef",
    kind: "scene",
    title: "Reef Gate — Stone of Water",
    src: "/art/scenes/water-reef-gate.png",
    book: "stone-of-water",
    sceneId: "water-reef-gate",
    source: "generated",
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
    id: "chapter-furnace",
    kind: "chapter",
    title: "Dream of the Furnace (c04)",
    src: "/art/chapters/sof-c04-dream-furnace.png",
    book: "stone-of-fire",
    source: "generated",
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
    id: "ui-icon",
    kind: "ui",
    title: "App icon",
    src: "/art/ui/app-icon.png",
    book: "series",
    source: "generated",
  },
];

/** Higgsfield queue — run via npm run assets:higgs when HIGGSFIELD_API_KEY is set */
export const higgsfieldQueue: {
  id: string;
  outPath: string;
  prompt: string;
  aspect: string;
}[] = [
  {
    id: "hf-som-cover-v2",
    outPath: "public/art/covers/stone-of-matter-hf.png",
    aspect: "3:4",
    prompt:
      "Legend of Litiguh book cover, Stone of Matter, Cephas Island crimson sunset, white temple, Guardians on beach, amber creation stone, cinematic fantasy, no text",
  },
  {
    id: "hf-sow-cover-v2",
    outPath: "public/art/covers/stone-of-water-hf.png",
    aspect: "3:4",
    prompt:
      "Legend of Litiguh book cover, Stone of Water, turquoise reef gateway, glowing blue creation stone, cinematic fantasy, no text",
  },
  {
    id: "hf-sof-cover",
    outPath: "public/art/covers/stone-of-fire-hf.png",
    aspect: "3:4",
    prompt:
      "Legend of Litiguh book cover, Stone of Fire, ember cliffs and molten creation stone, night sky torn with heat, cinematic fantasy, no text",
  },
  {
    id: "hf-ch01-som",
    outPath: "public/art/chapters/som-c01-ash-tide.png",
    aspect: "16:9",
    prompt:
      "Fantasy chapter illustration, brothers on Cephas beach at dusk watching distant ships, Legend of Litiguh, painterly, no text",
  },
  {
    id: "hf-ch04-dream",
    outPath: "public/art/chapters/som-dream-furnace.png",
    aspect: "16:9",
    prompt:
      "Prophetic dream furnace vision, young guardian Ammon before molten creation energy, Legend of Litiguh, surreal epic, no text",
  },
  {
    id: "hf-skybox-beach",
    outPath: "public/art/scenes/cephas-beach-skybox-hf.png",
    aspect: "16:9",
    prompt:
      "360-ready panoramic skybox plate, Cephas tropical beach crimson sunset, white temple, Legend of Litiguh environment, no characters, no text",
  },
  {
    id: "hf-ammon",
    outPath: "public/art/ui/character-ammon-hf.png",
    aspect: "3:4",
    prompt:
      "Character portrait Ammon, thoughtful young Guardian trainee, tropical fantasy, warm sand tones, Legend of Litiguh, no text",
  },
  {
    id: "hf-mikael",
    outPath: "public/art/ui/character-mikael-hf.png",
    aspect: "3:4",
    prompt:
      "Character portrait Mikael, Ammon's brother, determined Guardian trainee, Legend of Litiguh, no text",
  },
];

export function assetsForBook(book: string) {
  return assets.filter((a) => a.book === book);
}

export function assetForScene(sceneId: string) {
  return assets.find((a) => a.sceneId === sceneId);
}
