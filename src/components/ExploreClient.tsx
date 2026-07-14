"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SceneExplorer } from "@/components/SceneExplorer";
import { exploreScenes } from "@/content/scenes";

export function ExploreClient() {
  const search = useSearchParams();
  const initial = search.get("scene") ?? exploreScenes[0].id;
  const [activeId, setActiveId] = useState(initial);
  const scene = useMemo(
    () => exploreScenes.find((s) => s.id === activeId) ?? exploreScenes[0],
    [activeId],
  );

  return (
    <SceneExplorer
      scene={scene}
      scenes={exploreScenes}
      onSelect={setActiveId}
    />
  );
}
