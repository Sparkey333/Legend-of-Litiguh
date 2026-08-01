import { HiggsfieldPanel } from "@/components/HiggsfieldPanel";
import Link from "next/link";
import { KEY_SITES } from "@/content/setup-guide";

export const metadata = { title: "Asset Forge" };

export default function AssetForgePage() {
  const assetSites = KEY_SITES.filter((l) =>
    /Higgsfield|OpenAI|fal|Replicate/i.test(l.label),
  );

  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">
        Multi-provider · Higgsfield first
      </p>
      <h1 className="mt-2 font-display text-4xl text-ink">Live prompt forge</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Generate Litiguh stills via Higgsfield, OpenAI Images, fal.ai, or
        Replicate. Get keys from the links below, paste into{" "}
        <code>.env.local</code>, then generate. Without a key, a Litiguh
        placeholder keeps wiring testable.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {assetSites.map((l) => (
          <a
            key={l.href}
            href={l.href}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-water/30 bg-water/10 px-3 py-1.5 text-xs text-water-deep underline-offset-2 hover:underline"
          >
            {l.label}
          </a>
        ))}
        <Link
          href="/setup"
          className="rounded-md border border-[var(--line)] px-3 py-1.5 text-xs"
        >
          Full setup steps →
        </Link>
        <a
          href="/setup.html"
          className="rounded-md border border-[var(--line)] px-3 py-1.5 text-xs"
        >
          HTML guide
        </a>
      </div>
      <p className="mt-3 text-xs text-stone">
        Batch: <code>npm run assets:generate -- --provider=higgsfield</code>
      </p>
      <div className="mt-10">
        <HiggsfieldPanel />
      </div>
    </div>
  );
}
