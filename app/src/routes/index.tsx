import { createFileRoute, Link } from "@tanstack/react-router";
import book from "@/data/book.json";
import { SiteNav } from "@/components/SiteNav";

const HERO = "/art/hero-cephas.jpg";

/**
 * Part art. The five act paintings from the imported build are CDN pointers
 * that were never exported, so the Parts use plates that actually exist in the
 * repository.
 */
const PART_ART: Record<string, string> = {
  I: "/art/hero-cephas.jpg",
  II: "/art/litiguh-map.jpg",
  III: "/art/stone-of-water.jpg",
  IV: "/art/stone-of-fire.jpg",
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Stone of Matter — Legend of Litiguh" },
      {
        name: "description",
        content:
          "The Proelum Cycle. Book I, Stone of Matter — 194,424 words broken into a working codex: the world, the Snowflake design, and the shot-level fractal underneath it.",
      },
      { property: "og:title", content: "Stone of Matter — Legend of Litiguh" },
      { property: "og:type", content: "website" },
      { property: "og:image", content: HERO },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Landing,
});

function Landing() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteNav />

      <section className="relative overflow-hidden border-b border-border">
        <img
          src={HERO}
          alt="Cephas Island at sunrise — the bay, the reef, and the mountain beyond"
          width={1536}
          height={1024}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: "58% 60%" }}
        />
        {/* Two washes: one opens a dark field for the type on the left, one lands
            the section into the page background at the bottom. */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 75% 85% at 18% 45%, color-mix(in oklab, var(--background) 88%, transparent) 0%, color-mix(in oklab, var(--background) 62%, transparent) 45%, transparent 78%), linear-gradient(180deg, color-mix(in oklab, var(--background) 55%, transparent) 0%, transparent 35%, color-mix(in oklab, var(--background) 55%, transparent) 78%, var(--background) 100%)",
          }}
        />

        <div className="relative mx-auto max-w-6xl px-6 py-28 md:py-36">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            The Proelum Cycle · Fractal Studio
          </p>
          <h1 className="mt-5 max-w-3xl text-5xl font-semibold leading-[1.02] tracking-tight md:text-7xl">
            {book.title},
            <br />
            broken into light.
          </h1>
          <p className="mt-7 max-w-2xl text-lg leading-relaxed text-muted-foreground md:text-xl">
            One manuscript. {book.totals.parts} Parts. {book.totals.chapters} chapters.{" "}
            {book.totals.scenes} scenes. Broken into a working codex — the world, the
            Snowflake design, and the shot-level fractal underneath it.
          </p>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/snowflake"
              className="inline-flex items-center rounded-md bg-foreground px-6 py-3 text-sm font-medium text-background transition hover:opacity-90"
            >
              Enter the fractal
            </Link>
            <Link
              to="/studio"
              className="inline-flex items-center rounded-md border border-border bg-background/50 px-6 py-3 text-sm font-medium backdrop-blur transition hover:bg-accent"
            >
              Release studio
            </Link>
          </div>

          <div className="mt-16 flex items-center gap-4">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border text-[0.55rem] font-semibold uppercase leading-tight tracking-wider"
              style={{ borderColor: book.elements.spirit.hue, color: book.elements.spirit.hue }}
            >
              EVVY
            </div>
            <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground">
              CIPA EVVY Book Award
              <div className="mt-1 text-[0.7rem] tracking-widest text-muted-foreground/70">
                Colorado Independent Publishers Association
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">The four Parts</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          The novel is built in four movements, and a fifth thing that runs underneath all
          of them: the celestial tier, watching, forbidden to intervene.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          {book.parts.map((part) => {
            const el = book.elements[part.element as keyof typeof book.elements];
            return (
              <div
                key={part.roman}
                className="group relative overflow-hidden rounded-lg border border-border bg-card transition hover:border-foreground/40"
              >
                <div className="aspect-[3/4] w-full overflow-hidden bg-muted">
                  <img
                    src={PART_ART[part.roman]}
                    alt={`Part ${part.roman} — ${part.title}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, transparent 35%, color-mix(in oklab, var(--background) 92%, transparent) 100%)",
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <div className="text-[0.65rem] uppercase tracking-widest text-muted-foreground">
                    Part {part.roman} · {part.share}%
                  </div>
                  <div className="mt-1 text-xl font-semibold" style={{ color: el.hue }}>
                    {part.title}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {part.chapters.length} chapters · {part.words.toLocaleString()} words
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-dashed border-border p-4">
          <span
            className="text-[0.65rem] uppercase tracking-widest"
            style={{ color: book.elements.spirit.hue }}
          >
            Spirit · {book.elements.spirit.tag}
          </span>
          <span className="text-sm text-muted-foreground">
            The Prologue, the four Interlude chapters, and the Epilogue. Three of the four
            Interludes open a Part.
          </span>
        </div>
      </section>

      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">The seven tiers</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Every cell of the story carries the same DNA — a logline, five beats, a visual
            anchor, a palette. Zoom in and the pattern repeats.
          </p>
          <ol className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-7">
            {["Series", "Book", "Act", "Arc", "Chapter", "Scene", "Shot"].map((t, i) => (
              <li key={t} className="rounded-md border border-border bg-background p-4 text-center">
                <div className="text-xs text-muted-foreground">Tier {i + 1}</div>
                <div className="mt-1 font-medium">{t}</div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}
