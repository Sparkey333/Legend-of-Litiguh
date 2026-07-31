import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getCell } from "@/lib/fractal/cells.functions";
import { proposeChildren } from "@/lib/fractal/generate.functions";
import { artForOrd, elementForOrd, labelForElement } from "@/lib/fractal/act-art";

const cellQuery = (id: string) => ({
  queryKey: ["cell", id],
  queryFn: () => getCell({ data: { id } }),
});

export const Route = createFileRoute("/cell/$id")({
  head: ({ params }) => ({
    meta: [
      { title: "Cell · Stone of Matter" },
      { name: "description", content: "A fractal cell in the Stone of Matter studio." },
      { property: "og:title", content: "Cell · Stone of Matter" },
      { property: "og:description", content: "A fractal cell in the Stone of Matter studio." },
      { property: "og:type", content: "article" },
      { property: "og:url", content: `/cell/${params.id}` },
    ],
    links: [{ rel: "canonical", href: `/cell/${params.id}` }],
  }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(cellQuery(params.id)),
  component: CellPage,
});

const nextTier: Record<string, string> = {
  series: "book",
  book: "act",
  act: "chapter",
  arc: "chapter",
  chapter: "scene",
  scene: "shot",
  shot: "shot",
};

function CellPage() {
  const { id } = Route.useParams();
  const router = useRouter();
  const { data } = useSuspenseQuery(cellQuery(id));
  const [busy, setBusy] = useState(false);
  const [proposed, setProposed] = useState<Awaited<ReturnType<typeof proposeChildren>> | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (!data.cell) {
    return (
      <div className="p-10">
        <p>Cell not found.</p>
        <Link to="/manuscript" className="text-sm underline">
          Back to manuscript
        </Link>
      </div>
    );
  }

  const c = data.cell;
  const tier = c.tier as string;
  const target = nextTier[tier] ?? "scene";

  async function onPropose() {
    setBusy(true);
    setErr(null);
    try {
      const res = await proposeChildren({
        data: { title: c.title, logline: c.logline, targetTier: target, count: 5 },
      });
      setProposed(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  // For acts, show the elemental hero; for chapters, tint by their parent act's element.
  const heroOrd =
    tier === "act"
      ? c.ord
      : data.parent && data.parent.tier === "act"
        ? (data.parent as { ord?: number }).ord ?? 0
        : 0;
  const showHero = heroOrd >= 1 && heroOrd <= 5;
  const element = showHero ? elementForOrd(heroOrd) : null;
  const elLabel = element ? labelForElement(element) : null;

  return (
    <main className="min-h-screen bg-background">
      <header className="relative overflow-hidden border-b border-border">
        {showHero && (
          <>
            <img
              src={artForOrd(heroOrd)}
              alt=""
              width={1536}
              height={1024}
              className="absolute inset-0 h-full w-full object-cover opacity-50"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, color-mix(in oklab, var(--background) 30%, transparent) 0%, color-mix(in oklab, var(--background) 85%, transparent) 100%)",
              }}
            />
          </>
        )}
        <div className="relative mx-auto max-w-4xl px-6 py-10">
          <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground">
            <Link to="/manuscript">Manuscript</Link>
            {data.parent && (
              <>
                <span>·</span>
                <Link to="/cell/$id" params={{ id: data.parent.id }}>
                  {data.parent.title}
                </Link>
              </>
            )}
            <span>·</span>
            <span>{tier}</span>
            {elLabel && (
              <>
                <span>·</span>
                <span style={{ color: elLabel.hue }}>{elLabel.name}</span>
              </>
            )}
          </div>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl">{c.title}</h1>
          {c.logline && <p className="mt-3 text-muted-foreground">{c.logline}</p>}
        </div>
      </header>


      <section className="mx-auto max-w-4xl px-6 py-10">
        <div className="rounded-lg border border-border bg-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-medium">Expand into 5 {target}s</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                The Fractal Method: pentagram beats mapped onto Spirit / Air / Water / Fire / Earth.
              </p>
            </div>
            <button
              onClick={onPropose}
              disabled={busy}
              className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
            >
              {busy ? "Consulting the stones…" : "Generate"}
            </button>
          </div>
          {err && <p className="mt-4 text-sm text-destructive">{err}</p>}
          {proposed && proposed.children.length > 0 && (
            <ol className="mt-6 space-y-4">
              {proposed.children.map((child, i) => (
                <li key={i} className="rounded-md border border-border p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="font-medium">
                      {i + 1}. {child.title}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {["Spirit", "Air", "Water", "Fire", "Earth"][i] ?? ""}
                    </div>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{child.logline}</p>
                  {Array.isArray(child.beats) && (
                    <ul className="mt-3 list-disc pl-5 text-sm">
                      {child.beats.map((b, j) => (
                        <li key={j}>{b}</li>
                      ))}
                    </ul>
                  )}
                  {child.visual_anchor && (
                    <div className="mt-3 text-xs text-muted-foreground">
                      <span className="uppercase tracking-widest">Anchor · </span>
                      {child.visual_anchor}
                    </div>
                  )}
                  {child.shot_prompt && (
                    <div className="mt-1 text-xs text-muted-foreground">
                      <span className="uppercase tracking-widest">Shot · </span>
                      {child.shot_prompt}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>

        {data.children.length > 0 && (
          <div className="mt-10">
            <h3 className="text-sm uppercase tracking-widest text-muted-foreground">Children</h3>
            <ul className="mt-3 divide-y divide-border rounded-md border border-border">
              {data.children.map((ch) => (
                <li key={ch.id}>
                  <Link to="/cell/$id" params={{ id: ch.id }} className="flex justify-between px-4 py-3 hover:bg-accent">
                    <span className="text-sm">{ch.title}</span>
                    <span className="text-xs text-muted-foreground">{ch.tier}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </main>
  );
}
