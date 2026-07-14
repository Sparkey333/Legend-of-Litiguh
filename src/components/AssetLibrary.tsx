"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  assetProviders,
  assets,
  generationQueue,
  primaryAssets,
  variantsOf,
  type LitiguhAsset,
} from "@/content/assets";

export function AssetLibrary() {
  const [kind, setKind] = useState<string>("all");
  const [selected, setSelected] = useState<string | null>(null);

  const primaries = useMemo(() => {
    const list = primaryAssets();
    if (kind === "all") return list;
    return list.filter((a) => a.kind === kind);
  }, [kind]);

  const active = assets.find((a) => a.id === selected) ?? primaries[0];
  const familyPrimary = active?.variantOf
    ? assets.find((a) => a.id === active.variantOf)
    : active;
  const familyAlts = familyPrimary ? variantsOf(familyPrimary.id) : [];

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {["all", "cover", "scene", "stone", "character", "chapter", "ui"].map(
          (k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`rounded-full border px-3 py-1 text-xs capitalize ${
                kind === k
                  ? "border-water bg-water/15 text-water-deep"
                  : "border-[var(--line)] text-ink-soft"
              }`}
            >
              {k}
            </button>
          ),
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="grid gap-4 sm:grid-cols-2">
          {primaries.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setSelected(a.id)}
              className={`overflow-hidden rounded-xl border text-left transition ${
                familyPrimary?.id === a.id
                  ? "border-water ring-1 ring-water/30"
                  : "border-[var(--line)] hover:border-water/40"
              }`}
            >
              <div className="relative aspect-[4/3] bg-sand/40">
                <Image
                  src={a.src}
                  alt={a.title}
                  fill
                  className="object-cover"
                  sizes="(max-width:768px) 100vw, 33vw"
                />
              </div>
              <div className="p-3">
                <p className="font-display text-base text-ink">{a.title}</p>
                <p className="mt-1 text-xs text-stone">
                  {a.source}
                  {variantsOf(a.id).length
                    ? ` · ${variantsOf(a.id).length} alt${variantsOf(a.id).length === 1 ? "" : "s"}`
                    : ""}
                </p>
              </div>
            </button>
          ))}
        </div>

        {familyPrimary ? (
          <aside className="rounded-xl border border-[var(--line)] bg-foam/80 p-5">
            <p className="text-xs uppercase tracking-wider text-stone">
              Primary + alternatives
            </p>
            <h2 className="mt-1 font-display text-2xl text-ink">
              {familyPrimary.title}
            </h2>
            <div className="relative mt-4 aspect-[4/3] overflow-hidden rounded-lg">
              <Image
                src={(active ?? familyPrimary).src}
                alt={(active ?? familyPrimary).title}
                fill
                className="object-cover"
                sizes="40vw"
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <AltChip
                asset={familyPrimary}
                active={!active?.variantOf || active.id === familyPrimary.id}
                onSelect={() => setSelected(familyPrimary.id)}
              />
              {familyAlts.map((a) => (
                <AltChip
                  key={a.id}
                  asset={a}
                  active={active?.id === a.id}
                  onSelect={() => setSelected(a.id)}
                />
              ))}
            </div>
            <p className="mt-4 text-xs text-stone">{(active ?? familyPrimary).src}</p>
            <Link
              href="/assets/forge"
              className="mt-4 inline-block text-sm text-water-deep underline-offset-4 hover:underline"
            >
              Upgrade via Higgsfield / other providers →
            </Link>
          </aside>
        ) : null}
      </div>

      <section className="mt-14">
        <h2 className="font-display text-2xl text-ink">Providers</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {assetProviders.map((p) => (
            <a
              key={p.id}
              href={p.setupUrl}
              target={p.setupUrl.startsWith("http") ? "_blank" : undefined}
              rel="noreferrer"
              className="rounded-lg border border-[var(--line)] bg-foam/70 p-4 hover:border-water/40"
            >
              <p className="font-medium text-ink">{p.name}</p>
              <p className="mt-1 text-xs uppercase tracking-wider text-stone">
                {p.mode}
              </p>
              <p className="mt-2 text-sm text-ink-soft">{p.notes}</p>
              {p.envKeys.length ? (
                <p className="mt-2 font-mono text-xs text-water">
                  {p.envKeys.join(", ")}
                </p>
              ) : null}
            </a>
          ))}
        </div>
      </section>

      <section className="mt-14">
        <h2 className="font-display text-2xl text-ink">Generation queue</h2>
        <p className="mt-2 text-sm text-ink-soft">
          {generationQueue.length} jobs across Higgsfield / OpenAI / fal /
          Replicate. Run <code>npm run assets:generate</code> when keys are set.
        </p>
        <ul className="mt-4 space-y-2">
          {generationQueue.map((q) => (
            <li
              key={q.id}
              className="rounded-lg border border-[var(--line)] px-4 py-3 text-sm"
            >
              <p className="font-mono text-xs text-stone">
                {q.provider} · P{q.priority} · {q.id}
              </p>
              <p className="mt-1 text-ink-soft">{q.prompt}</p>
              <p className="mt-1 text-xs text-water">→ {q.outPath}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function AltChip({
  asset,
  active,
  onSelect,
}: {
  asset: LitiguhAsset;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`rounded-full border px-3 py-1 text-xs ${
        active
          ? "border-matter bg-matter/15 text-matter-deep"
          : "border-[var(--line)] text-ink-soft"
      }`}
    >
      {asset.variantLabel || "Primary"}
    </button>
  );
}
