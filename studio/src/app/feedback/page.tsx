import { revisionDirectivesFromFeedback, reviews } from "@/content/reviews";

export const metadata = { title: "Feedback" };

export default function FeedbackPage() {
  const som = reviews.filter((r) => r.book === "stone-of-matter");
  const sow = reviews.filter((r) => r.book === "stone-of-water");

  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">
        Before we re-edit
      </p>
      <h1 className="mt-2 font-display text-4xl text-ink">Feedback desk</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Seeded from Goodreads, Wishing Shelf, and Readers&apos; Favorite for{" "}
        <em>Stone of Matter</em>. Import KDP/Amazon screenshots and SoW reviews
        next—Drive folder is linked but not readable from this agent without
        auth.
      </p>

      <section className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {revisionDirectivesFromFeedback.map((d) => (
          <div
            key={d.title}
            className="rounded-lg border border-[var(--line)] bg-foam/70 p-5"
          >
            <p className="text-xs uppercase tracking-wider text-sun">
              Priority {d.priority}
            </p>
            <h2 className="mt-1 font-display text-xl text-ink">{d.title}</h2>
            <p className="mt-2 text-sm text-ink-soft">{d.detail}</p>
          </div>
        ))}
      </section>

      <section className="mt-14">
        <h2 className="font-display text-2xl text-ink">Stone of Matter</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {som.map((r) => (
            <article
              key={r.id}
              className="rounded-lg border border-[var(--line)] p-5"
            >
              <p className="text-sm leading-relaxed text-ink-soft">“{r.quote}”</p>
              <p className="mt-3 text-xs text-stone">
                {r.author}
                {r.date ? ` · ${r.date}` : ""}
                {r.rating ? ` · ${r.rating}` : ""} · {r.source}
              </p>
              <p className="mt-2 text-xs text-water">
                Themes: {r.themes.join(", ")}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-14">
        <h2 className="font-display text-2xl text-ink">Stone of Water</h2>
        <div className="mt-6 grid gap-4">
          {sow.map((r) => (
            <article
              key={r.id}
              className="rounded-lg border border-dashed border-water/40 bg-water/5 p-5"
            >
              <p className="text-sm text-ink-soft">“{r.quote}”</p>
              <p className="mt-3 text-xs text-stone">{r.author}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
