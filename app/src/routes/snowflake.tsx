import { SiteNav } from "@/components/SiteNav";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import steps from "@/data/snowflake.json";
import book from "@/data/book.json";
import distillation from "@/data/distillation.json";

export const Route = createFileRoute("/snowflake")({
  head: () => ({
    meta: [
      { title: "The Snowflake — Stone of Matter" },
      {
        name: "description",
        content:
          "Randy Ingermanson's Snowflake Method, worked end to end against Stone of Matter — each step expanding from the one before, with judged alternates.",
      },
    ],
  }),
  component: Snowflake,
});

/**
 * The Snowflake is a design ladder: every step is an expansion of the step
 * above it. The workbook layout exists to make that lineage visible, so the
 * rail carries it rather than treating the ten steps as a flat list.
 */
const EXPANDS_FROM: Record<number, string> = {
  1: "The whole book, in one sentence",
  2: "Sentence 1 → five sentences (setup, three disasters, ending)",
  3: "The story, once per character",
  4: "Each sentence of step 2 → a paragraph",
  5: "Each character's own one-page telling",
  6: "Each paragraph of step 4 → a page",
  7: "Each character summary → a full dossier",
  8: "The synopsis → one row per scene",
  9: "Each scene → proactive or reactive",
  10: "The scenes → prose",
};

const LENS_STYLE: Record<string, { label: string; hue: string }> = {
  universe: { label: "Universe", hue: "oklch(0.72 0.14 75)" },
  craft: { label: "Craft", hue: "oklch(0.78 0.10 220)" },
  market: { label: "Market", hue: "oklch(0.62 0.22 30)" },
};

function Prose({ html }: { html: string }) {
  return (
    <div
      className="snowflake-prose max-w-none text-[15px] leading-relaxed"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function Snowflake() {
  const [active, setActive] = useState(1);
  const [showLens, setShowLens] = useState<string | null>(null);

  const step = useMemo(
    () => steps.find((s) => s.n === active) ?? steps[0],
    [active],
  );
  const judged = step?.judged ?? null;
  const variants = step?.variants ?? [];
  const shown = showLens ? variants.find((v) => v.lens === showLens) : null;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteNav overlay={false} />
      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            {book.series} · The Snowflake Method
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">
            Ten steps, each one an expansion of the last.
          </h1>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            Reconstructed backwards from the finished novel — {book.totals.body_words.toLocaleString()} words,{" "}
            {book.totals.chapters} chapters, {book.totals.scenes} scenes. Where a step has alternates,
            they were drafted from three different lenses and scored on form, truth, and power.
            The recommended text is the one that won.
          </p>
        </div>
      </header>

      <section className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-6 py-8">
          {distillation.ladders.map((l) => (
            <div key={l.id} className="mb-6 last:mb-0">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {l.label}
                </h2>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {l.tally.complete} complete · {l.tally.partial} partial · {l.tally.open} open
                  {l.tally.deferred ? ` · ${l.tally.deferred} deferred` : ""}
                </span>
              </div>
              <ol className="mt-3 flex flex-wrap gap-1.5">
                {l.steps.map((st) => (
                  <li
                    key={`${l.id}-${st.n}`}
                    title={`${st.status}${st.next ? ` — next: ${st.next}` : ""}`}
                    className={`rounded-md border px-2.5 py-1.5 text-xs ${
                      st.bucket === "complete"
                        ? "border-foreground/40 bg-foreground/10"
                        : st.bucket === "partial"
                          ? "border-border bg-background"
                          : "border-dashed border-border text-muted-foreground"
                    }`}
                  >
                    <span className="tabular-nums opacity-60">{st.n}</span>{" "}
                    {st.status.split(/[—.]/)[0].trim()}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 md:grid-cols-[260px_1fr]">
        {/* The ladder */}
        <nav aria-label="Snowflake steps" className="md:sticky md:top-8 md:self-start">
          <ol className="space-y-1">
            {steps.map((s) => {
              const on = s.n === active;
              return (
                <li key={s.key}>
                  <button
                    onClick={() => {
                      setActive(s.n);
                      setShowLens(null);
                    }}
                    aria-current={on ? "step" : undefined}
                    className={`flex w-full items-start gap-3 rounded-md border px-3 py-2.5 text-left transition ${
                      on
                        ? "border-foreground/30 bg-accent"
                        : "border-transparent hover:border-border hover:bg-accent/50"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums ${
                        on
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {s.n}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{s.title}</span>
                      {s.judged ? (
                        <span className="mt-0.5 block text-[0.7rem] uppercase tracking-wider text-muted-foreground">
                          {s.variants.length} alternates · judged
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <section aria-live="polite" className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-xs uppercase tracking-[0.25em] text-muted-foreground">
              Step {step.n}
            </span>
            <h2 className="text-2xl font-semibold tracking-tight">{step.title}</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{EXPANDS_FROM[step.n]}</p>

          {judged ? (
            <>
              <div className="mt-8 rounded-lg border border-border bg-card p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-primary px-2.5 py-1 text-[0.7rem] font-medium uppercase tracking-wider text-primary-foreground">
                    Recommended
                  </span>
                  <span className="text-xs text-muted-foreground">
                    won on the {LENS_STYLE[judged.best_lens]?.label ?? judged.best_lens} lens
                  </span>
                </div>
                <div className="mt-4">
                  <Prose html={judged.recommended_html} />
                </div>
                {judged.why ? (
                  <p className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Why this one. </span>
                    {judged.why}
                  </p>
                ) : null}
              </div>

              {judged.scores?.length ? (
                <div className="mt-6 overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                        <th className="px-4 py-2.5 font-medium">Lens</th>
                        <th className="px-4 py-2.5 font-medium">Form</th>
                        <th className="px-4 py-2.5 font-medium">Truth</th>
                        <th className="px-4 py-2.5 font-medium">Power</th>
                        <th className="px-4 py-2.5 font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {judged.scores.map((sc) => (
                        <tr key={sc.lens} className="border-t border-border">
                          <td className="px-4 py-2.5">
                            <span style={{ color: LENS_STYLE[sc.lens]?.hue }}>
                              {LENS_STYLE[sc.lens]?.label ?? sc.lens}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 tabular-nums">{sc.form}</td>
                          <td className="px-4 py-2.5 tabular-nums">{sc.truth}</td>
                          <td className="px-4 py-2.5 tabular-nums">{sc.power}</td>
                          <td className="px-4 py-2.5 font-medium tabular-nums">{sc.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              <div className="mt-8">
                <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
                  Alternates
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {variants.map((v) => {
                    const on = showLens === v.lens;
                    return (
                      <button
                        key={v.lens}
                        onClick={() => setShowLens(on ? null : v.lens)}
                        aria-pressed={on}
                        className={`rounded-md border px-3 py-2 text-left text-sm transition ${
                          on ? "border-foreground/40 bg-accent" : "border-border hover:bg-accent/50"
                        }`}
                      >
                        <span
                          className="block text-[0.7rem] uppercase tracking-wider"
                          style={{ color: LENS_STYLE[v.lens]?.hue }}
                        >
                          {LENS_STYLE[v.lens]?.label ?? v.lens}
                        </span>
                        <span className="block">{v.label}</span>
                      </button>
                    );
                  })}
                </div>
                {shown ? (
                  <div className="mt-4 rounded-lg border border-dashed border-border bg-muted/20 p-5">
                    <Prose html={shown.html} />
                    {shown.rationale ? (
                      <p className="mt-4 text-sm italic text-muted-foreground">{shown.rationale}</p>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <details className="mt-8 rounded-lg border border-border">
                <summary className="cursor-pointer px-5 py-3 text-sm font-medium">
                  Committed version in the repository
                </summary>
                <div className="border-t border-border px-5 py-4">
                  <Prose html={step.html} />
                </div>
              </details>
            </>
          ) : (
            <div className="mt-8 rounded-lg border border-border bg-card p-5">
              <Prose html={step.html} />
            </div>
          )}

          <p className="mt-8 text-xs text-muted-foreground">
            Source: <code className="rounded bg-muted px-1.5 py-0.5">{step.path}</code>
          </p>
        </section>
      </div>
    </main>
  );
}
