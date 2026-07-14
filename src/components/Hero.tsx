"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { StoneMark } from "@/components/StoneMark";

export function Hero() {
  return (
    <section className="relative min-h-[calc(100svh-4.5rem)] overflow-hidden">
      <Image
        src="/art/ui/hero-cephas.png"
        alt=""
        fill
        priority
        className="object-cover"
        sizes="100vw"
      />
      <div
        className="absolute inset-0 -z-0"
        style={{
          background:
            "linear-gradient(105deg, rgba(250,247,241,0.92) 0%, rgba(247,236,220,0.78) 42%, rgba(126,184,192,0.35) 100%)",
        }}
      />
      <div className="section-shell relative z-10 flex min-h-[calc(100svh-4.5rem)] flex-col justify-end pb-16 pt-20 sm:justify-center sm:pb-24">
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
              <Image
                src="/art/ui/app-icon.png"
                alt=""
                width={80}
                height={80}
                className="h-16 w-16 rounded-2xl shadow-lg sm:h-20 sm:w-20"
              />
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
            Mac DMG refreshed with art + writing desks — also in project{" "}
            <code>Downloads/</code>. Intel:{" "}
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
          className="pointer-events-none absolute right-[-4%] top-[16%] hidden w-[38%] drift lg:block"
          aria-hidden
        >
          <StoneMark className="h-full w-full opacity-90" variant="series" />
        </motion.div>
      </div>
    </section>
  );
}
