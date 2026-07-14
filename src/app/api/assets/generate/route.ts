import { NextResponse } from "next/server";

type Body = {
  prompt?: string;
  provider?: "higgsfield" | "openai" | "fal" | "replicate";
  aspect_ratio?: string;
};

function placeholderSvg(prompt: string, provider: string) {
  const safe = prompt.slice(0, 120).replace(/[<>&]/g, "");
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#3d3428"/>
      <stop offset="45%" stop-color="#8b7355"/>
      <stop offset="100%" stop-color="#1f7a88"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#g)"/>
  <polygon points="640,160 820,280 820,480 640,600 460,480 460,280" fill="#faf7f1" fill-opacity="0.22"/>
  <circle cx="640" cy="360" r="54" fill="#faf7f1" fill-opacity="0.85"/>
  <text x="640" y="640" text-anchor="middle" fill="#faf7f1" font-family="Georgia, serif" font-size="26">Legend of Litiguh · ${provider} placeholder</text>
  <text x="640" y="675" text-anchor="middle" fill="#faf7f1" fill-opacity="0.7" font-family="sans-serif" font-size="14">${safe}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function higgsfield(prompt: string, aspect: string) {
  const apiKey = process.env.HIGGSFIELD_API_KEY;
  if (!apiKey) return { missing: true as const };
  const res = await fetch("https://api.higgsfield.ai/v1/text2image", {
    method: "POST",
    headers: {
      Authorization: `Key ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt, aspect_ratio: aspect }),
  });
  if (!res.ok) throw new Error(`Higgsfield ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  return { url: data.images?.[0]?.url ?? data.url, raw: data };
}

async function openai(prompt: string) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return { missing: true as const };
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-image-1",
      prompt,
      size: "1536x1024",
    }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const b64 = data.data?.[0]?.b64_json;
  const url = data.data?.[0]?.url;
  if (b64) return { url: `data:image/png;base64,${b64}`, raw: data };
  return { url, raw: data };
}

async function fal(prompt: string) {
  const key = process.env.FAL_KEY;
  if (!key) return { missing: true as const };
  const res = await fetch("https://fal.run/fal-ai/flux/dev", {
    method: "POST",
    headers: {
      Authorization: `Key ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt,
      image_size: "landscape_16_9",
      num_images: 1,
    }),
  });
  if (!res.ok) throw new Error(`fal ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  return { url: data.images?.[0]?.url, raw: data };
}

async function replicate(prompt: string) {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) return { missing: true as const };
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
        input: { prompt, aspect_ratio: "16:9" },
      }),
    },
  );
  if (!res.ok) throw new Error(`Replicate ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const url = Array.isArray(data.output) ? data.output[0] : data.output;
  return { url, raw: data };
}

export async function POST(request: Request) {
  const body = (await request.json()) as Body;
  const prompt = body.prompt?.trim();
  const provider = body.provider || "higgsfield";
  const aspect = body.aspect_ratio || "16:9";
  if (!prompt) {
    return NextResponse.json({ error: "prompt is required" }, { status: 400 });
  }

  try {
    let result:
      | { missing: true }
      | { url?: string; raw?: unknown };

    if (provider === "higgsfield") result = await higgsfield(prompt, aspect);
    else if (provider === "openai") result = await openai(prompt);
    else if (provider === "fal") result = await fal(prompt);
    else if (provider === "replicate") result = await replicate(prompt);
    else {
      return NextResponse.json({ error: "unknown provider" }, { status: 400 });
    }

    if ("missing" in result && result.missing) {
      return NextResponse.json({
        mock: true,
        provider,
        message: `${provider} key not set — placeholder returned. Add key via /connections.`,
        placeholderSvg: placeholderSvg(prompt, provider),
      });
    }

    const url = "url" in result ? result.url : undefined;
    if (!url) {
      return NextResponse.json({
        mock: true,
        provider,
        message: "Provider returned no image URL",
        placeholderSvg: placeholderSvg(prompt, provider),
        raw: "raw" in result ? result.raw : undefined,
      });
    }

    return NextResponse.json({
      provider,
      url,
      raw: "raw" in result ? result.raw : undefined,
    });
  } catch (e) {
    return NextResponse.json({
      mock: true,
      provider,
      message: e instanceof Error ? e.message : "generation failed",
      placeholderSvg: placeholderSvg(prompt, provider),
    });
  }
}

export async function GET() {
  return NextResponse.json({
    providers: {
      higgsfield: {
        ready: Boolean(process.env.HIGGSFIELD_API_KEY),
        setupUrl: "https://cloud.higgsfield.ai",
      },
      openai: {
        ready: Boolean(process.env.OPENAI_API_KEY),
        setupUrl: "https://platform.openai.com/api-keys",
      },
      fal: {
        ready: Boolean(process.env.FAL_KEY),
        setupUrl: "https://fal.ai/dashboard/keys",
      },
      replicate: {
        ready: Boolean(process.env.REPLICATE_API_TOKEN),
        setupUrl: "https://replicate.com/account/api-tokens",
      },
    },
  });
}
