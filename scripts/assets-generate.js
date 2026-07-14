#!/usr/bin/env node
/**
 * Multi-provider Litiguh asset generator
 *
 *   npm run assets:generate
 *   npm run assets:generate -- --provider=higgsfield
 *   npm run assets:generate -- --all
 *
 * Providers: higgsfield | openai | fal | replicate
 * Docs: https://cloud.higgsfield.ai · https://platform.openai.com/api-keys
 *       https://fal.ai/dashboard/keys · https://replicate.com/account/api-tokens
 */

const { readFileSync, existsSync, mkdirSync, writeFileSync } = require("fs");
const { dirname, join } = require("path");

const ROOT = join(__dirname, "..");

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

loadEnv(join(ROOT, ".env.local"));
loadEnv(join(ROOT, ".env"));

const queue = [
  {
    id: "hf-som-cover-v2",
    provider: "higgsfield",
    outPath: "public/art/covers/stone-of-matter-hf.png",
    prompt:
      "Legend of Litiguh book cover, Stone of Matter, Cephas Island crimson sunset, white temple, Guardians on beach, amber creation stone, cinematic fantasy, no text",
  },
  {
    id: "hf-sow-cover-v2",
    provider: "higgsfield",
    outPath: "public/art/covers/stone-of-water-hf.png",
    prompt:
      "Legend of Litiguh book cover, Stone of Water, turquoise reef gateway, glowing blue creation stone, cinematic fantasy, no text",
  },
  {
    id: "hf-sof-cover",
    provider: "higgsfield",
    outPath: "public/art/covers/stone-of-fire-hf.png",
    prompt:
      "Legend of Litiguh book cover, Stone of Fire, ember cliffs molten creation stone, cinematic fantasy, no text",
  },
  {
    id: "hf-beach-skybox",
    provider: "higgsfield",
    outPath: "public/art/scenes/cephas-beach-skybox-hf.png",
    prompt:
      "Panoramic environment plate Cephas tropical beach crimson sunset white temple, Legend of Litiguh, no characters, no text",
  },
  {
    id: "hf-ammon",
    provider: "higgsfield",
    outPath: "public/art/characters/ammon-hf.png",
    prompt:
      "Character portrait Ammon thoughtful young Guardian trainee tropical fantasy Legend of Litiguh, no text",
  },
  {
    id: "hf-mikael",
    provider: "higgsfield",
    outPath: "public/art/characters/mikael-hf.png",
    prompt:
      "Character portrait Mikael Ammon's brother determined Guardian trainee Legend of Litiguh, no text",
  },
  {
    id: "oai-som-alt",
    provider: "openai",
    outPath: "public/art/covers/stone-of-matter-oai.png",
    prompt:
      "Epic fantasy book cover Stone of Matter Legend of Litiguh tropical island temple amber stone cinematic, no text",
  },
  {
    id: "oai-ammon",
    provider: "openai",
    outPath: "public/art/characters/ammon-oai.png",
    prompt:
      "Fantasy character portrait young man Ammon Guardian trainee Legend of Litiguh, painterly, no text",
  },
  {
    id: "fal-reef-skybox",
    provider: "fal",
    outPath: "public/art/scenes/water-reef-skybox-fal.png",
    prompt:
      "Underwater reef gateway environment plate turquoise light blue creation stone Legend of Litiguh, no text",
  },
  {
    id: "fal-hearth",
    provider: "fal",
    outPath: "public/art/scenes/hidden-hearth-fal.png",
    prompt:
      "Basalt cave hearth molten creation stone ember light Legend of Litiguh environment, no text",
  },
  {
    id: "rep-titans",
    provider: "replicate",
    outPath: "public/art/scenes/dream-titans-rep.png",
    prompt:
      "Cosmic titans above glowing planet seven creation stones light vs dark Legend of Litiguh, no text",
  },
];

function providerReady(p) {
  if (p === "higgsfield") return Boolean(process.env.HIGGSFIELD_API_KEY);
  if (p === "openai") return Boolean(process.env.OPENAI_API_KEY);
  if (p === "fal") return Boolean(process.env.FAL_KEY);
  if (p === "replicate") return Boolean(process.env.REPLICATE_API_TOKEN);
  return false;
}

async function downloadTo(url, outPath) {
  const abs = join(ROOT, outPath);
  mkdirSync(dirname(abs), { recursive: true });
  const img = await fetch(url);
  if (!img.ok) throw new Error(`download ${img.status}`);
  writeFileSync(abs, Buffer.from(await img.arrayBuffer()));
  return abs;
}

async function runHiggsfield(job) {
  const key = process.env.HIGGSFIELD_API_KEY;
  const res = await fetch("https://api.higgsfield.ai/v1/text2image", {
    method: "POST",
    headers: {
      Authorization: `Key ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt: job.prompt, aspect_ratio: "16:9" }),
  });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const url = data.images?.[0]?.url || data.url;
  if (!url) throw new Error("no url");
  return downloadTo(url, job.outPath);
}

async function runOpenAI(job) {
  const key = process.env.OPENAI_API_KEY;
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-image-1",
      prompt: job.prompt,
      size: "1024x1536",
    }),
  });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const b64 = data.data?.[0]?.b64_json;
  const url = data.data?.[0]?.url;
  const abs = join(ROOT, job.outPath);
  mkdirSync(dirname(abs), { recursive: true });
  if (b64) {
    writeFileSync(abs, Buffer.from(b64, "base64"));
    return abs;
  }
  if (url) return downloadTo(url, job.outPath);
  throw new Error("no image payload");
}

async function runFal(job) {
  const key = process.env.FAL_KEY;
  const res = await fetch("https://fal.run/fal-ai/flux/dev", {
    method: "POST",
    headers: {
      Authorization: `Key ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: job.prompt,
      image_size: "landscape_16_9",
      num_images: 1,
    }),
  });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const url = data.images?.[0]?.url;
  if (!url) throw new Error("no fal url");
  return downloadTo(url, job.outPath);
}

async function runReplicate(job) {
  const token = process.env.REPLICATE_API_TOKEN;
  const create = await fetch("https://api.replicate.com/v1/predictions", {
    method: "POST",
    headers: {
      Authorization: `Token ${token}`,
      "Content-Type": "application/json",
      Prefer: "wait",
    },
    body: JSON.stringify({
      version:
        "black-forest-labs/flux-schnell",
      input: { prompt: job.prompt, aspect_ratio: "16:9" },
    }),
  });
  // Prefer model endpoint style
  if (!create.ok) {
    const res = await fetch(
      "https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions",
      {
        method: "POST",
        headers: {
          Authorization: `Token ${token}`,
          "Content-Type": "application/json",
          Prefer: "wait",
        },
        body: JSON.stringify({
          input: { prompt: job.prompt, aspect_ratio: "16:9" },
        }),
      },
    );
    if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    const url = Array.isArray(data.output) ? data.output[0] : data.output;
    if (!url) throw new Error("no replicate url");
    return downloadTo(url, job.outPath);
  }
  const data = await create.json();
  const url = Array.isArray(data.output) ? data.output[0] : data.output;
  if (!url) throw new Error("no replicate url");
  return downloadTo(url, job.outPath);
}

async function runJob(job) {
  if (job.provider === "higgsfield") return runHiggsfield(job);
  if (job.provider === "openai") return runOpenAI(job);
  if (job.provider === "fal") return runFal(job);
  if (job.provider === "replicate") return runReplicate(job);
  throw new Error(`unknown provider ${job.provider}`);
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.find((a) => a.startsWith("--provider="))?.split("=")[1];
  const runAll = args.includes("--all");

  const selected = queue.filter((j) => {
    if (only) return j.provider === only;
    if (runAll) return true;
    return providerReady(j.provider);
  });

  const manifestDir = join(ROOT, "content/assets/manifests");
  mkdirSync(manifestDir, { recursive: true });
  const stamp = new Date().toISOString();

  const readiness = {
    higgsfield: providerReady("higgsfield"),
    openai: providerReady("openai"),
    fal: providerReady("fal"),
    replicate: providerReady("replicate"),
  };

  if (selected.length === 0) {
    const pending = {
      stampedAt: stamp,
      status: "queued-awaiting-keys",
      readiness,
      setup: {
        higgsfield: "https://cloud.higgsfield.ai",
        openai: "https://platform.openai.com/api-keys",
        fal: "https://fal.ai/dashboard/keys",
        replicate: "https://replicate.com/account/api-tokens",
      },
      queue,
      hint: "Set provider keys in .env.local then: npm run assets:generate",
    };
    writeFileSync(
      join(manifestDir, "provider-queue.json"),
      JSON.stringify(pending, null, 2),
    );
    console.log("No provider keys ready — queue saved to content/assets/manifests/provider-queue.json");
    console.log("Readiness:", readiness);
    return;
  }

  const results = [];
  for (const job of selected) {
    try {
      console.log(`[${job.provider}] ${job.id}`);
      const path = await runJob(job);
      results.push({ id: job.id, provider: job.provider, ok: true, path });
      console.log("✓", path);
    } catch (e) {
      results.push({
        id: job.id,
        provider: job.provider,
        ok: false,
        error: e.message,
      });
      console.error("✗", job.id, e.message);
    }
  }

  writeFileSync(
    join(manifestDir, "provider-run.json"),
    JSON.stringify({ stampedAt: stamp, readiness, results }, null, 2),
  );
  console.log("Done → content/assets/manifests/provider-run.json");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
