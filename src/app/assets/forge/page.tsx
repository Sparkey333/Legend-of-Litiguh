import { HiggsfieldPanel } from "@/components/HiggsfieldPanel";
import Link from "next/link";

export const metadata = { title: "Asset Forge" };

export default function AssetForgePage() {
  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">
        Multi-provider · Higgsfield first
      </p>
      <h1 className="mt-2 font-display text-4xl text-ink">Live prompt forge</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Generate Litiguh stills via Higgsfield, OpenAI Images, fal.ai, or
        Replicate. Without a key, a Litiguh placeholder keeps wiring testable.
        Batch after keys: <code>npm run assets:generate</code>.
      </p>
      <p className="mt-3 text-sm">
        <Link
          href="/connections"
          className="text-water-deep underline-offset-4 hover:underline"
        >
          Add provider keys in Connections →
        </Link>
      </p>
      <div className="mt-10">
        <HiggsfieldPanel />
      </div>
    </div>
  );
}
