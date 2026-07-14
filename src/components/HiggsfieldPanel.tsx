"use client";

import { useState } from "react";
import { exploreScenes } from "@/content/scenes";
import { higgsfieldIntegration } from "@/content/intake";

export function HiggsfieldPanel() {
  const [prompt, setPrompt] = useState(exploreScenes[0].higgsfieldPrompt);
  const [status, setStatus] = useState<string>("");
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function generate() {
    setBusy(true);
    setStatus("Submitting to Higgsfield…");
    setResultUrl(null);
    try {
      const res = await fetch("/api/higgsfield/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error ?? "Generation failed");
      } else if (data.mock) {
        setStatus(data.message);
        setResultUrl(data.placeholderSvg ?? null);
      } else {
        setStatus("Generated");
        setResultUrl(data.url ?? null);
      }
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <label className="text-sm font-medium text-ink" htmlFor="prompt">
          Prompt
        </label>
        <textarea
          id="prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={8}
          className="mt-2 w-full rounded-lg border border-[var(--line)] bg-foam px-3 py-2 text-sm text-ink"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {exploreScenes.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setPrompt(s.higgsfieldPrompt)}
              className="rounded-full border border-[var(--line)] px-3 py-1 text-xs text-ink-soft hover:border-water"
            >
              {s.title.split("—")[0].trim()}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={generate}
          className="mt-4 rounded-md bg-matter-deep px-4 py-2 text-sm text-temple disabled:opacity-60"
        >
          {busy ? "Working…" : "Generate / collect"}
        </button>
        {status ? <p className="mt-3 text-sm text-ink-soft">{status}</p> : null}
        <ul className="mt-6 list-disc space-y-1 pl-5 text-sm text-ink-soft">
          {higgsfieldIntegration.uses.map((u) => (
            <li key={u}>{u}</li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-stone">
          Set <code>HIGGSFIELD_API_KEY</code> in env. SDK:{" "}
          {higgsfieldIntegration.npm}. MCP: {higgsfieldIntegration.mcp}
        </p>
      </div>
      <div className="flex min-h-[320px] items-center justify-center rounded-xl border border-[var(--line)] bg-sand/40 p-4">
        {resultUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resultUrl}
            alt="Generated Litiguh asset"
            className="max-h-[480px] w-full object-contain"
          />
        ) : (
          <p className="text-center text-sm text-ink-soft">
            Generated stills appear here. Without an API key, the route returns a
            Litiguh placeholder SVG so UI wiring stays testable.
          </p>
        )}
      </div>
    </div>
  );
}
