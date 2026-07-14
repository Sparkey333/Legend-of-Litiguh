import { crossMediumMatrix, mediumNotes } from "@/content/adaptations";

export const metadata = { title: "Adaptations" };

export default function AdaptationsPage() {
  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">
        Medium to medium
      </p>
      <h1 className="mt-2 font-display text-4xl text-ink">Adaptation notes</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Translation rules from novel ↔ audiobook ↔ screenplay, plus film, TV /
        Netflix-style series, manga, anime, 3D, and VR—tuned to Litiguh strengths
        readers already named.
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {mediumNotes.map((m) => (
          <article
            key={m.medium}
            className="rounded-xl border border-[var(--line)] bg-foam/70 p-6"
          >
            <p className="text-xs uppercase tracking-wider text-stone">
              {m.medium}
            </p>
            <h2 className="mt-1 font-display text-2xl text-ink">{m.title}</h2>
            <h3 className="mt-4 text-sm font-medium text-ink">Strengths</h3>
            <ul className="mt-1 list-disc pl-5 text-sm text-ink-soft">
              {m.strengthsFromSource.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <h3 className="mt-4 text-sm font-medium text-ink">Rules</h3>
            <ul className="mt-1 list-disc pl-5 text-sm text-ink-soft">
              {m.translationRules.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <h3 className="mt-4 text-sm font-medium text-ink">Watchouts</h3>
            <ul className="mt-1 list-disc pl-5 text-sm text-ink-soft">
              {m.watchouts.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <h3 className="mt-4 text-sm font-medium text-ink">Litiguh hooks</h3>
            <ul className="mt-1 list-disc pl-5 text-sm text-ink-soft">
              {m.litiguhHooks.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <section className="mt-14">
        <h2 className="font-display text-2xl text-ink">Crosswalk</h2>
        <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--line)]">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-sand/60 text-xs uppercase tracking-wider text-stone">
              <tr>
                <th className="px-4 py-3">From</th>
                <th className="px-4 py-3">To</th>
                <th className="px-4 py-3">Note</th>
              </tr>
            </thead>
            <tbody>
              {crossMediumMatrix.map((row) => (
                <tr key={`${row.from}-${row.to}`} className="border-t border-[var(--line)]">
                  <td className="px-4 py-3 capitalize">{row.from}</td>
                  <td className="px-4 py-3 capitalize">{row.to}</td>
                  <td className="px-4 py-3 text-ink-soft">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
