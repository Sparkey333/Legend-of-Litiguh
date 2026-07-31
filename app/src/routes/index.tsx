import { createFileRoute, Link } from "@tanstack/react-router";
import cover from "@/assets/cover.jpg.asset.json";
import coverHero from "@/assets/cover-hero.jpg.asset.json";
import lolBanner from "@/assets/lol-banner.png.asset.json";
import evvy from "@/assets/evvy-badge.png.asset.json";
import { artForElement } from "@/lib/fractal/act-art";
import book from "@/data/book.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Stone of Matter — Fractal AI Video Studio" },
      {
        name: "description",
        content:
          "Break the Stone of Matter manuscript into a fractal of scenes, shots, and social posts — powered by AI video, voice, and multi-channel release automation.",
      },
      { property: "og:title", content: "Stone of Matter — Fractal AI Video Studio" },
      { property: "og:description", content: "The pentagram, the hero's journey, and the Fractal Method — every chapter to every short, ready to ship." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
      { property: "og:image", content: cover.url },
      { name: "twitter:image", content: cover.url },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Landing,
});

function Landing() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <nav className="absolute top-0 left-0 right-0 z-20 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center">
          <img
            src={lolBanner.url}
            alt="Legend of Litiguh"
            width={1234}
            height={266}
            className="h-10 w-auto rounded-sm sm:h-12"
          />
        </div>
        <div className="flex items-center gap-4 text-sm">
          <Link to="/snowflake" className="text-foreground/80 hover:text-foreground">Snowflake</Link>
          <Link to="/manuscript" className="text-foreground/80 hover:text-foreground">Manuscript</Link>
          <Link to="/dashboard" className="text-foreground/80 hover:text-foreground">Studio</Link>
        </div>
      </nav>

      <section className="relative overflow-hidden border-b border-border">
        <img
          src={coverHero.url}
          alt="Stone of Matter — Ammon on the shore beneath twin moons"
          width={1538}
          height={1140}
          className="absolute inset-0 h-full w-full object-cover opacity-85"
          style={{ objectPosition: "60% 55%" }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 55% 55% at 62% 55%, transparent 0%, transparent 40%, color-mix(in oklab, var(--background) 45%, transparent) 100%), linear-gradient(180deg, color-mix(in oklab, var(--background) 30%, transparent) 0%, color-mix(in oklab, var(--background) 45%, transparent) 55%, var(--background) 100%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-6 py-32 md:py-40">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            The Proelum Cycle · Fractal Studio
          </p>
          <h1 className="mt-4 text-5xl font-semibold leading-tight tracking-tight md:text-7xl">
            {book.title},
            <br />
            broken into light.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground md:text-xl">
            {book.totals.body_words.toLocaleString()} words. {book.totals.parts} Parts.{" "}
            {book.totals.chapters} chapters. {book.totals.scenes} scenes. Broken into a working codex —
            world, Snowflake design, and the shot-level fractal underneath it.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/snowflake"
              className="inline-flex items-center rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              Open the Snowflake
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center rounded-md border border-border bg-background/60 px-5 py-3 text-sm font-medium backdrop-blur hover:bg-accent"
            >
              Release studio
            </Link>
          </div>
          <div className="mt-14 flex items-center gap-4">
            <img
              src={evvy.url}
              alt="CIPA EVVY Book Award"
              width={72}
              height={72}
              className="h-16 w-16"
              loading="lazy"
            />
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
          The novel is built in four movements, and a fifth thing that runs underneath all of
          them: the celestial tier, watching, forbidden to intervene.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-4">
          {book.parts.map((part) => {
            const el = book.elements[part.element as keyof typeof book.elements];
            return (
              <div
                key={part.roman}
                className="group relative overflow-hidden rounded-lg border border-border bg-card transition hover:border-foreground/40"
              >
                <div className="aspect-[3/4] w-full overflow-hidden bg-muted">
                  <img
                    src={artForElement(part.element as never)}
                    alt={`Part ${part.roman} — ${part.title}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, transparent 40%, color-mix(in oklab, var(--background) 88%, transparent) 100%)",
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
        <div className="mt-4 flex items-center gap-3 rounded-lg border border-dashed border-border p-4">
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
            Every cell of the story carries the same DNA — a logline, five beats, a visual anchor, a
            palette. Zoom in and the pattern repeats.
          </p>
          <ol className="mt-10 grid gap-3 md:grid-cols-7">
            {["Series", "Book", "Act", "Arc", "Chapter", "Scene", "Shot"].map((t, i) => (
              <li
                key={t}
                className="rounded-md border border-border bg-background p-4 text-center"
              >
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
