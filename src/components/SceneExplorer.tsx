"use client";

import Image from "next/image";
import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Float,
  OrbitControls,
  Text,
} from "@react-three/drei";
import { Suspense, useMemo, useState } from "react";
import type { ExploreScene } from "@/content/scenes";

function SceneWorld({ scene }: { scene: ExploreScene }) {
  const stones = useMemo(
    () =>
      scene.landmarks.map((name, i) => {
        const angle = (i / Math.max(scene.landmarks.length, 1)) * Math.PI * 2;
        const r = 2.4;
        return {
          name,
          position: [
            Math.cos(angle) * r,
            0.4 + (i % 2) * 0.3,
            Math.sin(angle) * r,
          ] as [number, number, number],
        };
      }),
    [scene.landmarks],
  );

  return (
    <>
      <color attach="background" args={[scene.environment.sky]} />
      <fog attach="fog" args={[scene.environment.fog, 8, 28]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[6, 10, 4]} intensity={1.2} color="#fff1d6" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[12, 64]} />
        <meshStandardMaterial color={scene.environment.ground} />
      </mesh>

      <Float speed={1.2} rotationIntensity={0.2} floatIntensity={0.5}>
        <mesh position={[0, 1.4, 0]} castShadow>
          <octahedronGeometry args={[1.1, 0]} />
          <meshStandardMaterial
            color={scene.environment.accent}
            metalness={0.35}
            roughness={0.25}
          />
        </mesh>
      </Float>

      {stones.map((s) => (
        <group key={s.name} position={s.position}>
          <mesh castShadow>
            <boxGeometry args={[0.7, 1.2, 0.7]} />
            <meshStandardMaterial
              color={scene.environment.accent}
              roughness={0.7}
            />
          </mesh>
          <Text
            position={[0, 1.1, 0]}
            fontSize={0.18}
            color="#1a1712"
            anchorX="center"
            anchorY="middle"
            maxWidth={1.5}
          >
            {s.name}
          </Text>
        </group>
      ))}

      <ContactShadows opacity={0.35} scale={20} blur={2.5} far={8} />
      <Environment preset="sunset" />
      <OrbitControls
        makeDefault
        maxPolarAngle={Math.PI * 0.49}
        minDistance={3}
        maxDistance={16}
      />
    </>
  );
}

export function SceneExplorer({
  scene,
  scenes,
  onSelect,
}: {
  scene: ExploreScene;
  scenes: ExploreScene[];
  onSelect: (id: string) => void;
}) {
  const [useAlt, setUseAlt] = useState(false);
  const plate =
    useAlt && scene.imageAltSrc ? scene.imageAltSrc : scene.imageSrc;

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <aside className="space-y-2">
        {scenes.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              onSelect(s.id);
              setUseAlt(false);
            }}
            className={`w-full overflow-hidden rounded-lg border text-left text-sm transition ${
              s.id === scene.id
                ? "border-water bg-water/10 text-ink"
                : "border-[var(--line)] bg-foam/70 text-ink-soft hover:border-water/40"
            }`}
          >
            {s.imageSrc ? (
              <div className="relative h-16 w-full">
                <Image
                  src={s.imageSrc}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="280px"
                />
              </div>
            ) : null}
            <div className="px-4 py-3">
              <span className="block font-medium text-ink">{s.title}</span>
              <span className="mt-1 block text-xs capitalize text-stone">
                {s.vrReadiness.replace(/-/g, " ")}
                {s.imageAltSrc ? " · alt available" : ""}
              </span>
            </div>
          </button>
        ))}
      </aside>
      <div>
        {plate ? (
          <div className="relative mb-4 aspect-[21/9] overflow-hidden rounded-xl border border-[var(--line)]">
            <Image
              src={plate}
              alt={scene.title}
              fill
              className="object-cover"
              sizes="(max-width:1024px) 100vw, 70vw"
              priority
            />
            {scene.imageAltSrc ? (
              <div className="absolute bottom-3 right-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setUseAlt(false)}
                  className={`rounded-full px-3 py-1 text-xs backdrop-blur ${
                    !useAlt ? "bg-ink text-temple" : "bg-foam/80 text-ink"
                  }`}
                >
                  Primary
                </button>
                <button
                  type="button"
                  onClick={() => setUseAlt(true)}
                  className={`rounded-full px-3 py-1 text-xs backdrop-blur ${
                    useAlt ? "bg-ink text-temple" : "bg-foam/80 text-ink"
                  }`}
                >
                  Alternative
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
        <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-ink">
          <div className="h-[420px] w-full sm:h-[520px]">
            <Canvas camera={{ position: [5.5, 3.2, 5.5], fov: 45 }} shadows>
              <Suspense fallback={null}>
                <SceneWorld scene={scene} />
              </Suspense>
            </Canvas>
          </div>
        </div>
        <div className="mt-4 rounded-lg border border-[var(--line)] bg-foam/80 p-5">
          <h2 className="font-display text-2xl text-ink">{scene.title}</h2>
          <p className="mt-2 text-sm text-ink-soft">{scene.excerptCue}</p>
          <p className="mt-3 text-sm text-ink-soft">{scene.whyBest}</p>
          <p className="mt-4 text-xs text-stone">
            Higgsfield / multi-provider prompt seed:
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-soft">
            {scene.higgsfieldPrompt}
          </p>
        </div>
      </div>
    </div>
  );
}
