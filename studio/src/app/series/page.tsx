import Link from "next/link";
import { seriesBooks, trilogyMeta, worldPillars } from "@/content/series";

export const metadata = { title: "Series Arc" };

export default function SeriesPage() {
  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">Nine-book design</p>
      <h1 className="mt-2 font-display text-4xl text-ink">Legend of Litiguh</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Three trilogies. The Creation Stones trilogy (Books 1–3) is the active
        focus—Matter and Water published, Fire expanding now. Titles for Books
        4–9 are working labels until Drive planning docs sync.
      </p>

      <div className="mt-12 space-y-12">
        {(Object.keys(trilogyMeta) as Array<keyof typeof trilogyMeta>).map(
          (key) => {
            const meta = trilogyMeta[key];
            const books = seriesBooks.filter((b) => b.trilogy === key);
            return (
              <section key={key}>
                <h2 className="font-display text-2xl text-ink">{meta.title}</h2>
                <p className="mt-2 max-w-2xl text-sm text-ink-soft">{meta.focus}</p>
                <ol className="mt-6 grid gap-4 md:grid-cols-3">
                  {books.map((book) => {
                    const href =
                      book.number <= 2
                        ? `/books/${book.slug}`
                        : book.number === 3
                          ? "/studio"
                          : "/series";
                    return (
                      <li key={book.slug}>
                        <Link
                          href={href}
                          className="block h-full rounded-lg border border-[var(--line)] bg-foam/70 p-5 transition hover:-translate-y-0.5"
                        >
                          <p className="text-xs uppercase tracking-wider text-stone">
                            Book {book.number} · {book.status}
                          </p>
                          <h3 className="mt-1 font-display text-xl">{book.title}</h3>
                          <p className="mt-1 text-xs text-water">{book.stone} Stone</p>
                          <p className="mt-3 text-sm text-ink-soft">{book.tagline}</p>
                          <p className="mt-2 text-sm text-ink-soft/90">{book.summary}</p>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          },
        )}
      </div>

      <section className="mt-16 rounded-xl border border-[var(--line)] bg-sand/50 p-8">
        <h2 className="font-display text-2xl text-ink">World pillars</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {worldPillars.map((p) => (
            <div key={p.name}>
              <h3 className="font-medium text-ink">{p.name}</h3>
              <p className="mt-1 text-sm text-ink-soft">{p.note}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
