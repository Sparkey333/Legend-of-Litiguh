import { HiggsfieldPanel } from "@/components/HiggsfieldPanel";

export const metadata = { title: "Asset Forge" };

export default function AssetForgePage() {
  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">
        Higgsfield live
      </p>
      <h1 className="mt-2 font-display text-4xl text-ink">Live prompt forge</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Test prompts against the Higgsfield API route. Without a key, returns a
        Litiguh placeholder so wiring stays testable.
      </p>
      <div className="mt-10">
        <HiggsfieldPanel />
      </div>
    </div>
  );
}
