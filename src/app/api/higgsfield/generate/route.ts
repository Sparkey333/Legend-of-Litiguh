import { NextResponse } from "next/server";

type Body = {
  prompt?: string;
};

function placeholderSvg(prompt: string) {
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
  <text x="640" y="660" text-anchor="middle" fill="#faf7f1" font-family="Georgia, serif" font-size="28">Legend of Litiguh · Higgsfield placeholder</text>
  <text x="640" y="690" text-anchor="middle" fill="#faf7f1" fill-opacity="0.7" font-family="sans-serif" font-size="14">${safe}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function POST(request: Request) {
  const body = (await request.json()) as Body;
  const prompt = body.prompt?.trim();
  if (!prompt) {
    return NextResponse.json({ error: "prompt is required" }, { status: 400 });
  }

  const apiKey = process.env.HIGGSFIELD_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      mock: true,
      message:
        "HIGGSFIELD_API_KEY not set — returning Litiguh placeholder. Add your key to generate for real.",
      placeholderSvg: placeholderSvg(prompt),
    });
  }

  try {
    // Higgsfield cloud API (Key ID:Secret). Endpoint may vary by account plan;
    // this wires the app so swapping model IDs is a one-line change.
    const res = await fetch("https://api.higgsfield.ai/v1/text2image", {
      method: "POST",
      headers: {
        Authorization: `Key ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt,
        aspect_ratio: "16:9",
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json(
        {
          error: `Higgsfield error ${res.status}`,
          detail: text.slice(0, 500),
          placeholderSvg: placeholderSvg(prompt),
          mock: true,
          message:
            "API call failed — placeholder returned. Check key format and endpoint for your Higgsfield plan.",
        },
        { status: 200 },
      );
    }

    const data = (await res.json()) as {
      images?: { url?: string }[];
      url?: string;
    };
    const url = data.images?.[0]?.url ?? data.url;
    return NextResponse.json({ url, raw: data });
  } catch (e) {
    return NextResponse.json(
      {
        mock: true,
        message: e instanceof Error ? e.message : "Higgsfield request failed",
        placeholderSvg: placeholderSvg(prompt),
      },
      { status: 200 },
    );
  }
}
