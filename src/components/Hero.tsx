"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { StoneMark } from "@/components/StoneMark";

export function Hero() {
  return (
    <section className="relative min-h-[calc(100svh-4.5rem)] overflow-hidden">
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(165deg, #f7ecdc 0%, #e8d5b5 28%, #b7d5d8 62%, #7eb8c0 100%)",
        }}
      />
      <div
        className="absolute inset-0 -z-10 opacity-60"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%233d3428' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
        }}
      />
      <div className="section-shell relative flex min-h-[calc(100svh-4.5rem)] flex-col justify-end pb-16 pt-20 sm:justify-center sm:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl"
        >
          <div className="mb-6 flex items-center gap-4">
            <motion.div
              animate={{ rotate: [0, 8, -4, 0], y: [0, -6, 0] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            >
              <StoneMark className="h-16 w-16 sm:h-20 sm:w-20" variant="series" />
            </motion.div>
            <p className="font-display brand-shimmer text-4xl leading-none sm:text-6xl md:text-7xl">
              Legend of Litiguh
            </p>
          </div>
          <h1 className="font-display text-2xl leading-snug text-ink sm:text-3xl md:text-4xl">
            Creation Stones. Guardians of Cephas. A war for Proelum.
          </h1>
          <p className="mt-4 max-w-xl text-base text-ink-soft sm:text-lg">
            The epic fantasy series by B. L. Barkey—beginning with{" "}
            <em>Stone of Matter</em> and <em>Stone of Water</em>, aiming through
            nine books and three trilogies.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/books/stone-of-matter"
              className="rounded-md bg-matter-deep px-5 py-3 text-sm font-medium text-temple transition hover:bg-ink"
            >
              Stone of Matter
            </Link>
            <a
              href="/downloads/Legend-of-Litiguh-Studio-macOS.dmg"
              className="rounded-md bg-ink px-5 py-3 text-sm font-medium text-temple transition hover:bg-matter-deep"
              download
            >
              Download for Mac
            </a>
            <Link
              href="/explore"
              className="rounded-md border border-ink/20 bg-foam/70 px-5 py-3 text-sm font-medium text-ink backdrop-blur transition hover:bg-foam"
            >
              Explore in 3D
            </Link>
            <Link
              href="/studio"
              className="rounded-md border border-water/30 bg-water/10 px-5 py-3 text-sm font-medium text-water-deep transition hover:bg-water/20"
            >
              Open Studio
            </Link>
          </div>
          <p className="mt-3 text-xs text-ink-soft">
            Mac DMG (Apple Silicon default) — also in project{" "}
            <code>Downloads/</code>. Intel build:{" "}
            <a
              className="underline underline-offset-2 hover:text-ink"
              href="/downloads/Legend-of-Litiguh-Studio-macOS-x64.dmg"
              download
            >
              x64 DMG
            </a>
            .
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 1 }}
          className="pointer-events-none absolute right-[-8%] top-[18%] hidden w-[42%] drift lg:block"
          aria-hidden
        >
          <div
            className="aspect-square rounded-full opacity-90"
            style={{
              background:
                "radial-gradient(circle at 35% 35%, #faf7f1 0%, #e8c99a 25%, #8b7355 55%, #0d3d4a 100%)",
              boxShadow: "0 40px 80px #1a171233",
            }}
          />
        </motion.div>
      </div>
    </section>
  );
}
