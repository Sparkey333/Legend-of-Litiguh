import { createServerFn } from "@tanstack/react-start";

/**
 * Fractal expansion: given a parent cell, ask Lovable AI to produce the next
 * tier of children (5 beats using the pentagram structure). Currently returns
 * the generated plan; persistence to `cells` is wired in a follow-up turn once
 * write-scoped auth is in place.
 */
export const proposeChildren = createServerFn({ method: "POST" })
  .inputValidator((data: { title: string; logline?: string | null; targetTier: string; count?: number }) => data)
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY is not set");
    const count = data.count ?? 5;

    const system = `You are the Fractal Story Architect for the "Stone of Matter" universe.
You expand any narrative cell into ${count} balanced children using a PENTAGRAM structure
(Spirit / Air / Water / Fire / Earth) mapped onto a 3-5 act rhythm and the hero's journey.
Every child must have: title, logline (one line), 5 beats, a visual_anchor (single sensory image),
and a shot_prompt (short cinematic prompt for AI video). Return strict JSON only.`;

    const user = `Parent cell:
Title: ${data.title}
Logline: ${data.logline ?? "(none)"}
Target tier for children: ${data.targetTier}

Return JSON: { "children": [{ "title": string, "logline": string, "beats": string[5], "visual_anchor": string, "shot_prompt": string }] }`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        response_format: { type: "json_object" },
      }),
    });
    if (!res.ok) throw new Error(`AI gateway ${res.status}: ${await res.text()}`);
    const json = (await res.json()) as { choices: Array<{ message: { content: string } }> };
    const content = json.choices?.[0]?.message?.content ?? "{}";
    try {
      return JSON.parse(content) as { children: Array<{ title: string; logline: string; beats: string[]; visual_anchor: string; shot_prompt: string }> };
    } catch {
      return { children: [], raw: content };
    }
  });
