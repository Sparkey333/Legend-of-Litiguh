import { HiggsfieldPanel } from "@/components/HiggsfieldPanel";

export const metadata = { title: "Assets" };

export default function AssetsPage() {
  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">
        Higgsfield AI
      </p>
      <h1 className="mt-2 font-display text-4xl text-ink">Asset forge</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Collect, generate, and tweak Litiguh art for the UI—covers, chapter
        stills, Explore skyboxes, and character locks. Wire your Higgsfield key
        to turn prompts into production assets.
      </p>
      <div className="mt-10">
        <HiggsfieldPanel />
      </div>
    </div>
  );
}
