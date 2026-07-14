import Link from "next/link";
import Image from "next/image";
import { Hero } from "@/components/Hero";
import { MacDownloadPanel } from "@/components/SetupGuide";
import { books } from "@/content/books";
import { seriesBooks, trilogyMeta } from "@/content/series";
import { exploreScenes } from "@/content/scenes";

const coverFor: Record<string, string> = {
  "stone-of-matter": "/art/covers/stone-of-matter.png",
  "stone-of-water": "/art/covers/stone-of-water.png",
};

export default function HomePage() {
  const published = books;
  const trilogies = Object.entries(trilogyMeta);

  return (
    <>
      <Hero />

      <section className="section-shell py-20">
        <p className="text-sm uppercase tracking-[0.2em] text-stone">
          The published stones
        </p>
        <h2 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
          Begin on Cephas
        </h2>
        <p className="mt-3 max-w-2xl text-ink-soft">
          Self-published on Amazon KDP. Book 1 also lives as audiobook and
          screenplay—ready for cross-medium regen once manuscripts are ingested.
        </p>
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {published.map((book) => (
            <Link
              key={book.slug}
              href={`/books/${book.slug}`}
              className="group block overflow-hidden rounded-xl border border-[var(--line)] bg-foam/60 transition hover:-translate-y-1 hover:shadow-[0_24px_60px_#1a171218]"
            >
              <div className="relative aspect-[16/10]">
                <Image
                  src={coverFor[book.slug]}
                  alt={`${book.title} cover`}
                  fill
                  className="object-cover transition duration-500 group-hover:scale-[1.03]"
                  sizes="(max-width:768px) 100vw, 50vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/50 to-transparent" />
                <span className="absolute bottom-4 right-4 rounded bg-ink/50 px-2 py-1 text-xs text-temple backdrop-blur">
                  {book.seriesLabel}
                </span>
              </div>
              <div className="p-6">
                <h3 className="font-display text-2xl text-ink group-hover:text-matter-deep">
                  {book.title}
                </h3>
                <p className="mt-2 text-sm text-ink-soft">{book.blurb}</p>
                <p className="mt-4 text-xs uppercase tracking-wider text-stone">
                  {book.formats.join(" · ")}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-[var(--line)] bg-matter-deep text-temple">
        <div className="section-shell grid gap-10 py-16 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-sun-soft">
              Nine books · three trilogies
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl">
              From Creation Stones to Balance
            </h2>
            <p className="mt-3 text-temple/75">
              The first trilogy matters most right now—Matter, Water, and Fire—
              then the Greater War and Balance trilogies complete the nine-book
              design.
            </p>
            <Link
              href="/series"
              className="mt-6 inline-block rounded-md bg-sun px-4 py-2 text-sm font-medium text-ink"
            >
              View full arc
            </Link>
          </div>
          <ol className="grid gap-3 sm:grid-cols-3">
            {trilogies.map(([id, meta]) => (
              <li
                key={id}
                className="rounded-lg border border-white/10 bg-white/5 p-4"
              >
                <p className="text-xs uppercase tracking-wider text-sun-soft">
                  {meta.title}
                </p>
                <p className="mt-2 text-sm text-temple/80">{meta.focus}</p>
                <ul className="mt-3 space-y-1 text-xs text-temple/60">
                  {seriesBooks
                    .filter((b) => b.trilogy === id)
                    .map((b) => (
                      <li key={b.slug}>
                        {b.number}. {b.title}
                      </li>
                    ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section-shell py-20">
        <p className="text-sm uppercase tracking-[0.2em] text-stone">
          Keys · forge · Mac DMG
        </p>
        <h2 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
          Regen with clear steps
        </h2>
        <p className="mt-3 max-w-2xl text-ink-soft">
          Higgsfield and other provider consoles, Google Drive OAuth, and the
          Mac Studio download/open flow — in the app and as standalone HTML.
        </p>
        <div className="mt-6 flex flex-wrap gap-3 text-sm">
          <Link
            href="/setup"
            className="rounded-md bg-matter-deep px-4 py-2 text-temple"
          >
            Open setup guide
          </Link>
          <a
            href="/setup.html"
            className="rounded-md border border-[var(--line)] px-4 py-2"
          >
            Open HTML guide
          </a>
          <Link
            href="/connections"
            className="rounded-md border border-water/40 px-4 py-2 text-water-deep"
          >
            Connections status
          </Link>
          <Link
            href="/assets/forge"
            className="rounded-md border border-[var(--line)] px-4 py-2"
          >
            Asset forge
          </Link>
        </div>
        <div className="mt-8 max-w-3xl">
          <MacDownloadPanel compact />
        </div>
        <ul className="mt-6 grid gap-2 text-sm text-ink-soft sm:grid-cols-2">
          <li>
            Higgsfield:{" "}
            <a
              className="text-water-deep underline-offset-2 hover:underline"
              href="https://cloud.higgsfield.ai"
              target="_blank"
              rel="noreferrer"
            >
              cloud.higgsfield.ai
            </a>
          </li>
          <li>
            OpenAI:{" "}
            <a
              className="text-water-deep underline-offset-2 hover:underline"
              href="https://platform.openai.com/api-keys"
              target="_blank"
              rel="noreferrer"
            >
              platform.openai.com/api-keys
            </a>
          </li>
          <li>
            fal.ai:{" "}
            <a
              className="text-water-deep underline-offset-2 hover:underline"
              href="https://fal.ai/dashboard/keys"
              target="_blank"
              rel="noreferrer"
            >
              fal.ai/dashboard/keys
            </a>
          </li>
          <li>
            Replicate:{" "}
            <a
              className="text-water-deep underline-offset-2 hover:underline"
              href="https://replicate.com/account/api-tokens"
              target="_blank"
              rel="noreferrer"
            >
              replicate.com/account/api-tokens
            </a>
          </li>
          <li>
            Google credentials:{" "}
            <a
              className="text-water-deep underline-offset-2 hover:underline"
              href="https://console.cloud.google.com/apis/credentials"
              target="_blank"
              rel="noreferrer"
            >
              console.cloud.google.com/apis/credentials
            </a>
          </li>
          <li>
            Litiguh Drive:{" "}
            <a
              className="text-water-deep underline-offset-2 hover:underline"
              href="https://drive.google.com/drive/folders/1n-qs33OhjlytqqPyoQMluXfhJ7b_EUpX"
              target="_blank"
              rel="noreferrer"
            >
              shared folder
            </a>
          </li>
        </ul>
      </section>

      <section className="section-shell py-20">
        <p className="text-sm uppercase tracking-[0.2em] text-stone">
          Best scenes → spaces
        </p>
        <h2 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
          Walk the world of Litiguh
        </h2>
        <p className="mt-3 max-w-2xl text-ink-soft">
          Prototype 3D rooms from Book 1 and 2 set pieces—Cephas beach, Temple,
          trials, dream titans—with VR modes ahead.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {exploreScenes.slice(0, 3).map((scene) => (
            <Link
              key={scene.id}
              href={`/explore?scene=${scene.id}`}
              className="rounded-lg border border-[var(--line)] bg-foam/70 p-5 transition hover:border-water/40"
            >
              <p className="text-xs uppercase tracking-wider text-stone">
                {scene.book.replace(/-/g, " ")}
              </p>
              <h3 className="mt-1 font-display text-xl text-ink">{scene.title}</h3>
              <p className="mt-2 text-sm text-ink-soft">{scene.whyBest}</p>
            </Link>
          ))}
        </div>
        <Link
          href="/explore"
          className="mt-8 inline-block text-sm font-medium text-water-deep underline-offset-4 hover:underline"
        >
          Open Explore →
        </Link>
      </section>
    </>
  );
}
