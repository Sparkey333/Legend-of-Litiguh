import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { StoneMark } from "@/components/StoneMark";
import { books, getBook } from "@/content/books";
import { reviews } from "@/content/reviews";
import { exploreScenes } from "@/content/scenes";

const coverFor: Record<string, string> = {
  "stone-of-matter": "/art/covers/stone-of-matter.png",
  "stone-of-water": "/art/covers/stone-of-water.png",
  "stone-of-fire": "/art/covers/stone-of-fire.png",
};

export function generateStaticParams() {
  return books.map((b) => ({ slug: b.slug }));
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const book = getBook(slug);
  if (!book) notFound();

  const bookReviews = reviews.filter((r) => r.book === slug);
  const scenes = exploreScenes.filter((s) => s.book === slug);
  const variant = slug.includes("water")
    ? "water"
    : slug.includes("fire")
      ? "fire"
      : "matter";
  const cover = coverFor[slug];

  return (
    <div>
      <section className="relative border-b border-[var(--line)] overflow-hidden">
        {cover ? (
          <Image
            src={cover}
            alt=""
            fill
            className="object-cover"
            sizes="100vw"
            priority
          />
        ) : null}
        <div
          className="absolute inset-0"
          style={{
            background: cover
              ? "linear-gradient(90deg, rgba(26,23,18,0.82), rgba(26,23,18,0.45))"
              : book.coverGradient,
          }}
        />
        <div className="section-shell relative flex flex-col gap-6 py-16 text-temple md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <StoneMark variant={variant} className="mb-4 h-14 w-14" />
            <p className="text-sm uppercase tracking-[0.18em] text-temple/80">
              {book.seriesLabel}
            </p>
            <h1 className="mt-2 font-display text-4xl sm:text-5xl">{book.title}</h1>
            <p className="mt-2 text-temple/85">by {book.author}</p>
            <p className="mt-4 max-w-xl text-temple/90">{book.blurb}</p>
          </div>
          <div className="space-y-2 text-sm text-temple/85">
            {book.published && <p>Published {book.published}</p>}
            {book.pages && <p>{book.pages} pages</p>}
            <p className="uppercase tracking-wider">{book.formats.join(" · ")}</p>
            {book.amazonUrl && (
              <a
                href={book.amazonUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block rounded-md bg-ink/40 px-3 py-2 backdrop-blur hover:bg-ink/60"
              >
                Amazon / KDP listing
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="section-shell grid gap-10 py-14 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl text-ink">Story</h2>
          <p className="mt-3 text-ink-soft leading-relaxed">{book.longBlurb}</p>
          <h3 className="mt-8 font-display text-xl text-ink">Revision goals</h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-ink-soft">
            {book.revisionGoals.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-display text-2xl text-ink">KDP / listing meta</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-stone">Categories</dt>
              <dd className="text-ink-soft">{book.kdpMeta.categories.join(" · ")}</dd>
            </div>
            <div>
              <dt className="text-stone">Keywords</dt>
              <dd className="text-ink-soft">{book.kdpMeta.keywords.join(", ")}</dd>
            </div>
            <div>
              <dt className="text-stone">Age</dt>
              <dd className="text-ink-soft">{book.kdpMeta.ageRange}</dd>
            </div>
            {book.asin && (
              <div>
                <dt className="text-stone">ASIN</dt>
                <dd className="text-ink-soft">{book.asin}</dd>
              </div>
            )}
          </dl>
          <ul className="mt-4 space-y-2 rounded-lg border border-[var(--line)] bg-foam/70 p-4 text-sm text-ink-soft">
            {book.kdpMeta.notes.map((n) => (
              <li key={n}>• {n}</li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-stone">
            Expected assets: {book.assetsExpected.join(", ")}
          </p>
        </div>
      </section>

      <section className="border-y border-[var(--line)] bg-sand/40">
        <div className="section-shell py-14">
          <h2 className="font-display text-2xl text-ink">Reader feedback seed</h2>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Public reviews loaded for planning. Drop Amazon screenshots and KDP
            exports into <code>content/feedback/</code> to expand this desk.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {bookReviews.map((r) => (
              <blockquote
                key={r.id}
                className="rounded-lg border border-[var(--line)] bg-foam/80 p-5"
              >
                <p className="text-sm leading-relaxed text-ink-soft">“{r.quote}”</p>
                <footer className="mt-3 text-xs text-stone">
                  {r.author}
                  {r.rating ? ` · ${r.rating}` : ""} · {r.source}
                </footer>
              </blockquote>
            ))}
          </div>
          <Link
            href="/feedback"
            className="mt-6 inline-block text-sm text-water-deep underline-offset-4 hover:underline"
          >
            Full feedback desk →
          </Link>
        </div>
      </section>

      {scenes.length > 0 && (
        <section className="section-shell py-14">
          <h2 className="font-display text-2xl text-ink">Explore scenes</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {scenes.map((s) => (
              <Link
                key={s.id}
                href={`/explore?scene=${s.id}`}
                className="rounded-lg border border-[var(--line)] p-5 hover:border-water/40"
              >
                <h3 className="font-display text-lg">{s.title}</h3>
                <p className="mt-2 text-sm text-ink-soft">{s.excerptCue}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
