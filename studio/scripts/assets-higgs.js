#!/usr/bin/env node
/**
 * Batch-generate Litiguh assets via Higgsfield.
 *
 *   cp .env.example .env.local   # set HIGGSFIELD_API_KEY=KEY_ID:KEY_SECRET
 *   npm run assets:higgs
 *
 * Without a key, writes queue status JSON and exits 0 (non-blocking for DMG builds).
 */

const { readFileSync, existsSync, mkdirSync, writeFileSync } = require("fs");
const { dirname, join } = require("path");

function loadEnv(path) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 0) continue;
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    )
      v = v.slice(1, -1);
    if (!(k in process.env)) process.env[k] = v;
  }
}

const ROOT = join(__dirname, "..");
loadEnv(join(ROOT, ".env.local"));
loadEnv(join(ROOT, ".env"));

const queue = [
  {
    id: "hf-som-cover-v2",
    outPath: "public/art/covers/stone-of-matter-hf.png",
    prompt:
      "Legend of Litiguh book cover, Stone of Matter, Cephas Island crimson sunset, white temple, Guardians on beach, amber creation stone, cinematic fantasy, no text",
  },
  {
    id: "hf-sow-cover-v2",
    outPath: "public/art/covers/stone-of-water-hf.png",
    prompt:
      "Legend of Litiguh book cover, Stone of Water, turquoise reef gateway, glowing blue creation stone, cinematic fantasy, no text",
  },
  {
    id: "hf-sof-cover",
    outPath: "public/art/covers/stone-of-fire-hf.png",
    prompt:
      "Legend of Litiguh book cover, Stone of Fire, ember cliffs and molten creation stone, night sky torn with heat, cinematic fantasy, no text",
  },
  {
    id: "hf-ch01-som",
    outPath: "public/art/chapters/som-c01-ships.png",
    prompt:
      "Fantasy chapter illustration, brothers on Cephas beach at dusk watching distant ships, Legend of Litiguh, painterly, no text",
  },
  {
    id: "hf-skybox-beach",
    outPath: "public/art/scenes/cephas-beach-skybox-hf.png",
    prompt:
      "Panoramic environment plate, Cephas tropical beach crimson sunset, white temple, Legend of Litiguh, no characters, no text",
  },
  {
    id: "hf-ammon",
    outPath: "public/art/ui/character-ammon-hf.png",
    prompt:
      "Character portrait Ammon, thoughtful young Guardian trainee, tropical fantasy, Legend of Litiguh, no text",
  },
  {
    id: "hf-mikael",
    outPath: "public/art/ui/character-mikael-hf.png",
    prompt:
      "Character portrait Mikael, Ammon's brother, determined Guardian trainee, Legend of Litiguh, no text",
  },
  {
    id: "hf-fire-hearth",
    outPath: "public/art/scenes/hidden-hearth-hf.png",
    prompt:
      "Hidden hearth cave with Stone of Fire on basalt plinth, ember light, Legend of Litiguh environment, no text",
  },
];

async function generateOne(item, apiKey) {
  const res = await fetch("https://api.higgsfield.ai/v1/text2image", {
    method: "POST",
    headers: {
      Authorization: `Key ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: item.prompt,
      aspect_ratio: "16:9",
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${item.id}: ${res.status} ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  const url = data.images?.[0]?.url || data.url;
  if (!url) throw new Error(`${item.id}: no image url in response`);
  const img = await fetch(url);
  const buf = Buffer.from(await img.arrayBuffer());
  const abs = join(ROOT, item.outPath);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, buf);
  return abs;
}

async function main() {
  const key = process.env.HIGGSFIELD_API_KEY;
  const manifestDir = join(ROOT, "content/assets/manifests");
  mkdirSync(manifestDir, { recursive: true });
  const stamp = new Date().toISOString();

  if (!key) {
    const pending = {
      stampedAt: stamp,
      status: "queued-awaiting-key",
      setupUrl: "https://cloud.higgsfield.ai",
      hint: "Set HIGGSFIELD_API_KEY=KEY_ID:KEY_SECRET in .env.local then re-run npm run assets:higgs",
      queue,
    };
    writeFileSync(
      join(manifestDir, "higgsfield-queue.json"),
      JSON.stringify(pending, null, 2),
    );
    console.log(
      "HIGGSFIELD_API_KEY not set — queue saved to content/assets/manifests/higgsfield-queue.json",
    );
    console.log("Get a key: https://cloud.higgsfield.ai");
    return;
  }

  const results = [];
  for (const item of queue) {
    try {
      console.log("Generating", item.id);
      const path = await generateOne(item, key);
      results.push({ id: item.id, ok: true, path });
      console.log("✓", path);
    } catch (e) {
      results.push({ id: item.id, ok: false, error: e.message });
      console.error("✗", item.id, e.message);
    }
  }

  writeFileSync(
    join(manifestDir, "higgsfield-run.json"),
    JSON.stringify({ stampedAt: stamp, results }, null, 2),
  );
  console.log("Done. Manifest: content/assets/manifests/higgsfield-run.json");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
