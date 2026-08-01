import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import book from "@/data/book.json";
import { SiteNav } from "@/components/SiteNav";

/**
 * The imported build fetched this tree from Supabase and 500'd without it
 * ("Connect Supabase in Lovable Cloud"), which broke the route outright while it
 * sat in the nav. The chapter manifest is already in the repo, so the manuscript
 * reads from that instead — no backend, and the counts cannot drift from the
 * extractor that produced them.
 */
export const Route = createFileRoute("/manuscript")({
  head: () => ({
    meta: [
      { title: "Manuscript — Stone of Matter" },
      {
        name: "description",
        content:
          "All 39 chapters of Stone of Matter across four Parts, with word and scene counts from the chapter manifest.",
      },
    ],
  }),
  component: Manuscript,
});

type Chapter = {
  num: number;
  kind: string;
  name: string;
  subtitle: string;
  epigraph: string;
  words: number;
  scenes: number;
  file: string;
  celestial?: boolean;
  element?: string;
};

const KIND_LABEL: Record<string, string> = {
  prologue: "Prologue",
  interlude: "Interlude",
  epilogue: "Epilogue",
};

function Manuscript() {
  // null = everything open, "" = everything collapsed, roman = just that Part.
  const [openPart, setOpenPart] = useState<string | null>(null);
  const parts = book.parts;
  const longest = Math.max(
    ...parts.flatMap((p) => (p.chapters as Chapter[]).map((c) => c.words)),
  );

  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteNav overlay={false} />

      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            {book.series} · Book I
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">
            {book.title}
          </h1>
          <p className="mt-4 max-w-3xl text-muted-foreground">{book.logline}</p>
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
            {[
              ["Words", book.totals.body_words.toLocaleString()],
              ["Chapters", book.totals.chapters],
              ["Scenes", book.totals.scenes],
              ["Parts", book.totals.parts],
            ].map(([k, v]) => (
              <div key={k as string}>
                <dt className="text-[0.7rem] uppercase tracking-wider text-muted-foreground">
                  {k}
                </dt>
                <dd className="text-2xl font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-4 px-6 py-10">
        {parts.map((part) => {
          const el = book.elements[part.element as keyof typeof book.elements];
          const chapters = part.chapters as Chapter[];
          const open = openPart === part.roman || openPart === null;
          return (
            <section key={part.roman} className="rounded-lg border border-border bg-card">
              <button
                onClick={() => setOpenPart(openPart === part.roman ? "" : part.roman)}
                aria-expanded={open}
                className="flex w-full flex-wrap items-baseline justify-between gap-3 px-6 py-4 text-left transition hover:bg-accent/40"
              >
                <span className="flex flex-wrap items-baseline gap-3">
                  <span className="text-[0.7rem] uppercase tracking-widest text-muted-foreground">
                    Part {part.roman}
                  </span>
                  <span className="text-xl font-semibold" style={{ color: el.hue }}>
                    {part.title}
                  </span>
                  <span className="text-xs uppercase tracking-wider text-muted-foreground">
                    {el.tag}
                  </span>
                </span>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {chapters.length} chapters · {part.words.toLocaleString()} words ·{" "}
                  {part.share}%
                </span>
              </button>

              {open ? (
                <ul className="border-t border-border">
                  {chapters.map((c) => (
                    <li
                      key={`${part.roman}-${c.num}-${c.name}`}
                      className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border/60 px-6 py-3 last:border-b-0"
                    >
                      <span className="w-8 shrink-0 text-xs tabular-nums text-muted-foreground">
                        {c.kind === "chapter" ? c.num : "—"}
                      </span>
                      <span className="font-medium">{c.name}</span>
                      {c.subtitle ? (
                        <span className="text-sm text-muted-foreground">{c.subtitle}</span>
                      ) : null}
                      {c.kind !== "chapter" ? (
                        <span
                          className="rounded-full border px-2 py-0.5 text-[0.65rem] uppercase tracking-wider"
                          style={{
                            borderColor: book.elements.spirit.hue,
                            color: book.elements.spirit.hue,
                          }}
                        >
                          {KIND_LABEL[c.kind] ?? c.kind}
                        </span>
                      ) : null}

                      <span className="ml-auto flex items-center gap-3">
                        <span
                          className="hidden h-1 rounded-full sm:block"
                          style={{
                            width: `${Math.max(4, (c.words / longest) * 120)}px`,
                            background: el.hue,
                            opacity: 0.55,
                          }}
                          aria-hidden
                        />
                        <span className="w-24 text-right text-xs tabular-nums text-muted-foreground">
                          {c.words.toLocaleString()} words
                        </span>
                        <span className="w-16 text-right text-xs tabular-nums text-muted-foreground">
                          {c.scenes} {c.scenes === 1 ? "scene" : "scenes"}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          );
        })}

        <p className="pt-2 text-xs text-muted-foreground">
          Counts come from{" "}
          <code className="rounded bg-muted px-1.5 py-0.5">
            books/book-01-stone-of-matter/metadata/chapter-manifest.json
          </code>
          , generated by <code className="rounded bg-muted px-1.5 py-0.5">tools/extract.py</code>{" "}
          from the source manuscript.
        </p>
      </div>
    </main>
  );
}
