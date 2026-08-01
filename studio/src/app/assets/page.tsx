import Link from "next/link";
import { AssetLibrary } from "@/components/AssetLibrary";

export const metadata = { title: "Assets" };

export default function AssetsPage() {
  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">
        Library · upgrades · alternatives
      </p>
      <h1 className="mt-2 font-display text-4xl text-ink">Asset forge</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Primaries plus alternate covers, scenes, characters, and stones.
        Higgsfield leads; OpenAI, fal.ai, and Replicate are queued as BYOK
        upgrades.
      </p>
      <div className="mt-6 flex flex-wrap gap-3 text-sm">
        <Link
          href="/assets/forge"
          className="rounded-md bg-matter-deep px-4 py-2 text-temple"
        >
          Live multi-provider forge
        </Link>
        <Link
          href="/connections"
          className="rounded-md border border-[var(--line)] px-4 py-2"
        >
          Add provider keys
        </Link>
        <a
          href="/downloads/Legend-of-Litiguh-Studio-macOS.dmg"
          className="rounded-md border border-water/40 px-4 py-2 text-water-deep"
          download
        >
          Refresh Mac DMG
        </a>
      </div>
      <div className="mt-10">
        <AssetLibrary />
      </div>
    </div>
  );
}
