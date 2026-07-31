import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getBookTree } from "@/lib/fractal/cells.functions";
import litiguhMap from "@/assets/litiguh-map.png.asset.json";
import cephas from "@/assets/cephas-island.jpg.asset.json";
import sigil from "@/assets/litiguh-sigil.png.asset.json";
import { artForOrd, elementForOrd, labelForElement } from "@/lib/fractal/act-art";

const bookQuery = () => ({
  queryKey: ["book-tree", "stone-of-matter"],
  queryFn: () => getBookTree({ data: { slug: "stone-of-matter" } }),
});

export const Route = createFileRoute("/manuscript")({
  head: () => ({
    meta: [
      { title: "Manuscript · Stone of Matter" },
      { name: "description", content: "The full fractal tree of Stone of Matter — five acts, thirty-nine chapters, ready to expand." },
      { property: "og:title", content: "Manuscript · Stone of Matter" },
      { property: "og:description", content: "The full fractal tree — five acts, thirty-nine chapters." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/manuscript" },
      { property: "og:image", content: litiguhMap.url },
      { name: "twitter:image", content: litiguhMap.url },
    ],
    links: [{ rel: "canonical", href: "/manuscript" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(bookQuery()),
  component: ManuscriptPage,
});

function ManuscriptPage() {
  const { data } = useSuspenseQuery(bookQuery());
  const book = data.book;
  const cells = data.cells;
  if (!book) return <div className="p-8">Book not found. Run migrations to seed the manuscript.</div>;

  const bookCell = cells.find((c) => c.tier === "book");
  const acts = cells.filter((c) => c.tier === "act").sort((a, b) => a.ord - b.ord);

  return (
    <main className="min-h-screen bg-background">
      <header className="relative overflow-hidden border-b border-border">
        <img
          src={litiguhMap.url}
          alt="Map of Litiguh — the archipelago of the Proelum Cycle"
          width={1920}
          height={1200}
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in oklab, var(--background) 30%, transparent) 0%, color-mix(in oklab, var(--background) 75%, transparent) 60%, var(--background) 100%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-6 py-16">
          <Link to="/" className="text-xs uppercase tracking-[0.3em] text-muted-foreground hover:text-foreground">
            ← Home
          </Link>
          <div className="mt-6 flex items-center gap-4">
            <img src={sigil.url} alt="" width={48} height={48} className="h-12 w-auto" />
            <div>
              <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">{book.title}</h1>
              {book.subtitle && <p className="mt-1 text-muted-foreground">{book.subtitle}</p>}
            </div>
          </div>
          {bookCell?.logline && <p className="mt-6 max-w-3xl text-lg">{bookCell.logline}</p>}
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-10">
          {acts.map((act) => {
            const chapters = cells
              .filter((c) => c.parent_id === act.id)
              .sort((a, b) => a.ord - b.ord);
            const el = elementForOrd(act.ord);
            const label = labelForElement(el);
            return (
              <div key={act.id} className="overflow-hidden rounded-lg border border-border bg-card">
                <div className="relative">
                  <img
                    src={artForOrd(act.ord)}
                    alt={`${act.title} — ${label.name}`}
                    width={1536}
                    height={1024}
                    loading="lazy"
                    className="h-48 w-full object-cover md:h-64"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(180deg, color-mix(in oklab, var(--background) 25%, transparent) 0%, color-mix(in oklab, var(--background) 85%, transparent) 100%)",
                    }}
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-baseline justify-between gap-3 px-6 py-4">
                    <div>
                      <div className="text-[0.65rem] uppercase tracking-[0.3em]" style={{ color: label.hue }}>
                        {label.name} · {label.tag}
                      </div>
                      <h2 className="mt-1 text-2xl font-semibold tracking-tight">{act.title}</h2>
                    </div>
                    <span className="text-xs uppercase tracking-widest text-muted-foreground">
                      {chapters.length} chapters
                    </span>
                  </div>
                </div>
                {act.logline && (
                  <p className="border-b border-border px-6 py-4 text-sm text-muted-foreground">{act.logline}</p>
                )}
                {act.ord === 1 && (
                  <div className="border-b border-border bg-muted/30 px-6 py-6">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center">
                      <img
                        src={cephas.url}
                        alt="Cephas Island — Ammon's hidden home"
                        width={800}
                        height={1200}
                        loading="lazy"
                        className="w-full rounded-md border border-border md:w-48"
                      />
                      <div className="text-sm text-muted-foreground">
                        <div className="text-xs uppercase tracking-widest text-foreground">Cephas Island</div>
                        <p className="mt-2">
                          The hidden home Ammon and his brother dream of guarding — watched over by
                          Levitians and Stone-wielders as the world of Proelum begins to shift.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                <ul className="divide-y divide-border">
                  {chapters.map((ch) => (
                    <li key={ch.id}>
                      <Link
                        to="/cell/$id"
                        params={{ id: ch.id }}
                        className="flex items-center justify-between px-6 py-4 transition hover:bg-accent"
                      >
                        <span className="text-sm font-medium">{ch.title}</span>
                        <span className="text-xs text-muted-foreground">
                          {typeof (ch.anchors as { word_count?: number })?.word_count === "number"
                            ? `${(ch.anchors as { word_count: number }).word_count.toLocaleString()} words`
                            : ""}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
