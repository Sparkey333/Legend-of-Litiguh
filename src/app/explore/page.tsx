import { Suspense } from "react";
import { ExploreClient } from "@/components/ExploreClient";

export const metadata = { title: "Explore" };

export default function ExplorePage() {
  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">
        3D · VR path
      </p>
      <h1 className="mt-2 font-display text-4xl text-ink">Explore Litiguh</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Prototype spaces from Book 1–2 best scenes. Orbit to look around. Later:
        VR headset mode, manuscript-accurate geometry, and Higgsfield textures.
      </p>
      <div className="mt-10">
        <Suspense fallback={<p className="text-sm text-ink-soft">Loading scene…</p>}>
          <ExploreClient />
        </Suspense>
      </div>
    </div>
  );
}
