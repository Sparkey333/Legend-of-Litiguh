import Link from "next/link";
import { book3, book3WordTarget } from "@/content/book3";

export const metadata = { title: "Studio" };

export default function StudioPage() {
  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">
        Revision · Snowflake · Regen
      </p>
      <h1 className="mt-2 font-display text-4xl text-ink">Litiguh Studio</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Workspace for shortening SoM/SoW, aligning screenplay & audiobook, and
        expanding Book 3 from planned acts into draft. Drive snowflake files
        plug into <code>content/planning/</code>.
      </p>

      <div className="mt-8 flex flex-wrap gap-3 text-sm">
        <Link
          href="/setup"
          className="rounded-md bg-ink px-4 py-2 text-temple"
        >
          Setup & keys guide
        </Link>
        <a
          href="/setup.html"
          className="rounded-md border border-[var(--line)] px-4 py-2"
        >
          HTML setup
        </a>
        <Link
          href="/books/stone-of-matter"
          className="rounded-md bg-matter-deep px-4 py-2 text-temple"
        >
          SoM desk
        </Link>
        <Link
          href="/books/stone-of-water"
          className="rounded-md bg-water px-4 py-2 text-temple"
        >
          SoW desk
        </Link>
        <Link
          href="/feedback"
          className="rounded-md border border-[var(--line)] px-4 py-2"
        >
          Feedback directives
        </Link>
        <Link
          href="/assets/forge"
          className="rounded-md border border-water/40 px-4 py-2 text-water-deep"
        >
          Asset forge
        </Link>
        <Link
          href="/intake"
          className="rounded-md border border-[var(--line)] px-4 py-2"
        >
          Manuscript intake
        </Link>
      </div>

      <section className="mt-10 grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-[var(--line)] bg-foam/70 p-5">
          <h2 className="font-display text-lg text-ink">Snowflake maps</h2>
          <p className="mt-2 text-sm text-ink-soft">
            SoM / SoW / SoF / series under{" "}
            <code>content/planning/snowflake/</code>
          </p>
        </div>
        <div className="rounded-lg border border-[var(--line)] bg-foam/70 p-5">
          <h2 className="font-display text-lg text-ink">Regen briefs</h2>
          <p className="mt-2 text-sm text-ink-soft">
            Shorten + clarify plans in <code>content/writing/regen/</code>
          </p>
        </div>
        <div className="rounded-lg border border-[var(--line)] bg-foam/70 p-5">
          <h2 className="font-display text-lg text-ink">Book 3 drafts</h2>
          <p className="mt-2 text-sm text-ink-soft">
            Act tables + chapter stubs in{" "}
            <code>content/manuscripts/sof/</code> — c04 furnace seed started
          </p>
        </div>
      </section>

      <section className="mt-14 rounded-xl border border-fire/30 bg-[color-mix(in_oklab,var(--fire)_8%,var(--foam))] p-8">
        <p className="text-xs uppercase tracking-wider text-fire">Book 3</p>
        <h2 className="mt-1 font-display text-3xl text-ink">{book3.title}</h2>
        <p className="mt-1 text-sm text-ink-soft">{book3.subtitle}</p>
        <p className="mt-4 max-w-3xl text-ink-soft">{book3.logline}</p>
        <p className="mt-3 text-sm text-stone">{book3.trilogyRole}</p>
        <p className="mt-2 text-xs text-stone">
          Outline word target ≈ {book3WordTarget.toLocaleString()} (lean vs SoM
          519 pages)
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="font-medium text-ink">Themes</h3>
            <ul className="mt-2 list-disc pl-5 text-sm text-ink-soft">
              {book3.themes.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-medium text-ink">Throughlines</h3>
            <ul className="mt-2 list-disc pl-5 text-sm text-ink-soft">
              {book3.throughlines.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="mt-10 space-y-8">
        {book3.acts.map((act) => (
          <section key={act.id}>
            <h3 className="font-display text-2xl text-ink">{act.title}</h3>
            <p className="mt-1 text-sm text-ink-soft">{act.premise}</p>
            <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--line)]">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-sand/60 text-xs uppercase tracking-wider text-stone">
                  <tr>
                    <th className="px-4 py-3">Chapter</th>
                    <th className="px-4 py-3">Purpose</th>
                    <th className="px-4 py-3">Words</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {act.chapters.map((ch) => (
                    <tr key={ch.id} className="border-t border-[var(--line)]">
                      <td className="px-4 py-3 font-medium text-ink">
                        {ch.title}
                        {ch.notes ? (
                          <p className="mt-1 text-xs font-normal text-stone">
                            {ch.notes}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{ch.purpose}</td>
                      <td className="px-4 py-3 text-ink-soft">
                        {ch.estimatedWords}
                      </td>
                      <td className="px-4 py-3 capitalize text-stone">
                        {ch.status.replace("-", " ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>

      <section className="mt-12">
        <h3 className="font-display text-xl text-ink">Regen priorities</h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-ink-soft">
          {book3.regenPriorities.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
