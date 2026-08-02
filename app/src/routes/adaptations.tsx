import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import screenplay from "@/data/screenplay.json";
import mediums from "@/data/mediums.json";
import book from "@/data/book.json";
import { SiteNav } from "@/components/SiteNav";

export const Route = createFileRoute("/adaptations")({
  head: () => ({
    meta: [
      { title: "Adaptations — Legend of Litiguh" },
      {
        name: "description",
        content:
          "The 8-episode television adaptation of Stone of Matter, distilled back into a ladder, and the contract that governs converting between novel, screenplay, manga, anime, and game.",
      },
    ],
  }),
  component: Adaptations,
});

type Episode = (typeof screenplay.episodes)[number];

function Adaptations() {
  const [openEp, setOpenEp] = useState<number | null>(1);
  const [pair, setPair] = useState(0);

  const eps = screenplay.episodes as Episode[];
  const conv = mediums.conversions[pair];
  const ladders = Object.entries(mediums.ladders);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteNav overlay={false} />

      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Stone of Matter · adaptations
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">
            One story, five ladders.
          </h1>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            The novel was distilled backwards with the Snowflake. The screenplay gets the same
            treatment — its own ladder, derived from the eight delivered episodes by{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-sm">
              tools/build-screenplay.py
            </code>
            . Tying the two together is what makes conversion in either direction checkable
            rather than approximate.
          </p>
        </div>
      </header>

      {/* The join */}
      <section className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <h2 className="text-2xl font-semibold tracking-tight">Where the two join</h2>
          <p className="mt-3 max-w-3xl text-muted-foreground">{mediums.pivot.why}</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-background p-5">
              <div className="text-3xl font-semibold tabular-nums">
                {mediums.pivot.novel_scenes}
              </div>
              <div className="mt-1 text-sm text-muted-foreground">novel scenes</div>
            </div>
            <div className="rounded-lg border border-border bg-background p-5">
              <div className="text-3xl font-semibold tabular-nums">
                {mediums.pivot.screenplay_scenes}
              </div>
              <div className="mt-1 text-sm text-muted-foreground">screenplay scenes</div>
            </div>
            <div className="rounded-lg border border-dashed border-border p-5">
              <div className="text-3xl font-semibold tabular-nums">
                {book.totals.chapters} → {screenplay.totals.episodes}
              </div>
              <div className="mt-1 text-sm text-muted-foreground">
                chapters to episodes — does not divide, which is why the scene is the pivot
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The screenplay, as its own thing */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-2xl font-semibold tracking-tight">The screenplay ladder</h2>
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            {screenplay.totals.episodes} episodes · {screenplay.totals.scenes} scenes ·{" "}
            {screenplay.totals.speaking_characters} speaking · {screenplay.totals.locations}{" "}
            locations
          </span>
        </div>

        <ol className="mt-6 flex flex-wrap gap-2">
          {(mediums.ladders.screenplay.tiers as string[]).map((t, i) => (
            <li
              key={t}
              className="rounded-md border border-border bg-card px-3 py-2 text-sm"
            >
              <span className="text-xs text-muted-foreground">{i + 1}.</span> {t}
            </li>
          ))}
        </ol>

        <div className="mt-8 space-y-3">
          {eps.map((e) => {
            const open = openEp === e.n;
            return (
              <div key={e.n} className="rounded-lg border border-border bg-card">
                <button
                  onClick={() => setOpenEp(open ? null : e.n)}
                  aria-expanded={open}
                  className="flex w-full flex-wrap items-baseline justify-between gap-3 px-5 py-4 text-left transition hover:bg-accent/40"
                >
                  <span className="flex flex-wrap items-baseline gap-3">
                    <span className="text-[0.7rem] uppercase tracking-widest text-muted-foreground">
                      Ep {e.n}
                    </span>
                    <span className="font-medium">
                      {e.title ?? <span className="italic text-muted-foreground">untitled</span>}
                    </span>
                    <span className="text-xs text-muted-foreground">{e.covers}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[0.65rem] uppercase tracking-wider ${
                        e.confidence === "anchored"
                          ? "bg-muted text-muted-foreground"
                          : "border border-dashed border-border text-muted-foreground"
                      }`}
                    >
                      {e.confidence}
                    </span>
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {e.scene_count} scenes · {e.dialogue_share}% dialogue
                  </span>
                </button>

                {open ? (
                  <div className="border-t border-border px-5 py-4">
                    <div className="mb-4 flex flex-wrap gap-1.5">
                      {e.characters.slice(0, 12).map((c) => (
                        <span
                          key={c.name}
                          className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground"
                        >
                          {c.name}
                          <span className="ml-1.5 tabular-nums opacity-60">{c.scenes}</span>
                        </span>
                      ))}
                    </div>
                    <ul className="space-y-1.5">
                      {e.scenes.map((s, i) => (
                        <li
                          key={i}
                          className="flex flex-wrap items-baseline gap-x-3 border-b border-border/50 py-1.5 text-sm last:border-b-0"
                        >
                          <span className="w-6 shrink-0 text-xs tabular-nums text-muted-foreground">
                            {i + 1}
                          </span>
                          <span className="font-mono text-xs">{s.slug}</span>
                          <span className="ml-auto text-[0.7rem] tabular-nums text-muted-foreground">
                            {s.action_lines}a / {s.dialogue_lines}d
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* The conversion contract */}
      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <h2 className="text-2xl font-semibold tracking-tight">The conversion contract</h2>
          <p className="mt-3 max-w-3xl text-muted-foreground">{mediums.note}</p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {ladders.map(([key, l]) => (
              <div
                key={key}
                className={`rounded-lg border p-4 ${
                  l.status === "planned"
                    ? "border-dashed border-border opacity-70"
                    : "border-border bg-background"
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{l.label}</span>
                  <span className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">
                    {l.status}
                  </span>
                </div>
                <ol className="mt-3 space-y-0.5 text-xs text-muted-foreground">
                  {(l.tiers as string[]).map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap gap-2">
            {mediums.conversions.map((c, i) => (
              <button
                key={`${c.from}-${c.to}`}
                onClick={() => setPair(i)}
                aria-pressed={pair === i}
                className={`rounded-md border px-3 py-2 text-sm transition ${
                  pair === i
                    ? "border-foreground bg-foreground text-background"
                    : "border-border hover:bg-accent"
                }`}
              >
                {mediums.ladders[c.from as keyof typeof mediums.ladders].label} →{" "}
                {mediums.ladders[c.to as keyof typeof mediums.ladders].label}
              </button>
            ))}
          </div>

          <div className="mt-6 rounded-lg border border-border bg-background p-6">
            <div className="mb-5 text-xs uppercase tracking-wider text-muted-foreground">
              {conv.status}
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {[
                ["Preserve", conv.preserve],
                ["Drop", conv.drop],
                ["Add", conv.add],
              ].map(([label, items]) => (
                <div key={label as string}>
                  <h3 className="text-sm font-medium">{label as string}</h3>
                  <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                    {(items as string[]).map((x) => (
                      <li key={x} className="border-l-2 border-border pl-3">
                        {x}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <h3 className="mt-8 text-sm font-medium">Where it breaks</h3>
            <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
              {conv.fails_when.map((x) => (
                <li key={x} className="border-l-2 border-destructive/60 pl-3">
                  {x}
                </li>
              ))}
            </ul>

            {"evidence" in conv && conv.evidence ? (
              <p className="mt-6 border-t border-border pt-4 text-sm">
                <span className="font-medium">In the delivered pages. </span>
                <span className="text-muted-foreground">{conv.evidence}</span>
              </p>
            ) : null}
          </div>

          <h3 className="mt-10 text-xl font-semibold tracking-tight">Rules that always apply</h3>
          <ul className="mt-4 space-y-2">
            {mediums.rules.map((r) => (
              <li
                key={r.id}
                className="rounded-md border border-border bg-background p-4 text-sm"
              >
                <code className="text-xs text-muted-foreground">{r.id}</code>
                <p className="mt-1">{r.rule}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
