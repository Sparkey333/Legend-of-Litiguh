"use client";

import { useEffect, useState } from "react";
import { exploreScenes } from "@/content/scenes";
import { generationQueue } from "@/content/assets";

type Provider = "higgsfield" | "openai" | "fal" | "replicate";

const PROVIDERS: { id: Provider; label: string; setup: string }[] = [
  {
    id: "higgsfield",
    label: "Higgsfield",
    setup: "https://cloud.higgsfield.ai",
  },
  {
    id: "openai",
    label: "OpenAI",
    setup: "https://platform.openai.com/api-keys",
  },
  { id: "fal", label: "fal.ai", setup: "https://fal.ai/dashboard/keys" },
  {
    id: "replicate",
    label: "Replicate",
    setup: "https://replicate.com/account/api-tokens",
  },
];

export function HiggsfieldPanel() {
  const [provider, setProvider] = useState<Provider>("higgsfield");
  const [prompt, setPrompt] = useState(exploreScenes[0].higgsfieldPrompt);
  const [status, setStatus] = useState("");
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [readiness, setReadiness] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/assets/generate")
      .then((r) => r.json())
      .then((d) => {
        const map: Record<string, boolean> = {};
        for (const [k, v] of Object.entries(d.providers || {})) {
          map[k] = Boolean((v as { ready?: boolean }).ready);
        }
        setReadiness(map);
      })
      .catch(() => undefined);
  }, []);

  async function generate() {
    setBusy(true);
    setStatus(`Submitting to ${provider}…`);
    setResultUrl(null);
    try {
      const res = await fetch("/api/assets/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, provider, aspect_ratio: "16:9" }),
      });
      const data = await res.json();
      if (data.url) {
        setStatus(`Generated via ${data.provider || provider}`);
        setResultUrl(data.url);
      } else {
        setStatus(data.message || data.error || "Generation returned placeholder");
        setResultUrl(data.placeholderSvg ?? null);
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
        <label className="text-sm font-medium text-ink">Provider</label>
        <div className="mt-2 flex flex-wrap gap-2">
          {PROVIDERS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setProvider(p.id)}
              className={`rounded-full border px-3 py-1 text-xs ${
                provider === p.id
                  ? "border-water bg-water/15 text-water-deep"
                  : "border-[var(--line)] text-ink-soft"
              }`}
            >
              {p.label}
              {readiness[p.id] ? " · ready" : ""}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-stone">
          Setup:{" "}
          <a
            href={PROVIDERS.find((p) => p.id === provider)?.setup}
            target="_blank"
            rel="noreferrer"
            className="text-water-deep underline-offset-2 hover:underline"
          >
            {PROVIDERS.find((p) => p.id === provider)?.setup}
          </a>
        </p>

        <label className="mt-4 block text-sm font-medium text-ink" htmlFor="prompt">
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
          {generationQueue.slice(0, 4).map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setProvider(q.provider as Provider);
                setPrompt(q.prompt);
              }}
              className="rounded-full border border-fire/30 px-3 py-1 text-xs text-fire hover:border-fire"
            >
              queue:{q.id}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={generate}
          className="mt-4 rounded-md bg-matter-deep px-4 py-2 text-sm text-temple disabled:opacity-60"
        >
          {busy ? "Working…" : `Generate with ${provider}`}
        </button>
        {status ? <p className="mt-3 text-sm text-ink-soft">{status}</p> : null}
        <p className="mt-4 text-xs text-stone">
          Batch CLI: <code>npm run assets:generate</code> · single provider:{" "}
          <code>npm run assets:generate -- --provider=higgsfield</code>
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
            Generated stills appear here. Without a provider key, a Litiguh
            placeholder keeps UI wiring testable.
          </p>
        )}
      </div>
    </div>
  );
}
