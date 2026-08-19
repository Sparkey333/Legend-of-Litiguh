import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import worlds from "@/data/worlds.json";
import { SiteNav } from "@/components/SiteNav";

export const Route = createFileRoute("/worlds")({
  head: () => ({
    meta: [
      { title: "Worlds — Legend of Litiguh" },
      {
        name: "description",
        content:
          "Book 1 runs in five realms at once. The world as a graph: realms, the places inside them, the crossings between them, and what the book leaves unresolved.",
      },
    ],
  }),
  component: Worlds,
});

type Realm = (typeof worlds.realms)[number];

/** Realms laid out on a ring so every crossing is drawable as a chord. */
function ringLayout(n: number, r = 210, cx = 300, cy = 260) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });
}

const EDGE_STYLE: Record<string, { dash?: string; opacity: number }> = {
  forbidden: { dash: "6 5", opacity: 0.55 },
  hostile: { opacity: 0.9 },
  crossing: { dash: "2 4", opacity: 0.7 },
  origin: { opacity: 0.6 },
};

function Worlds() {
  const realms = worlds.realms as Realm[];
  const [active, setActive] = useState<string | null>(null);
  const pos = useMemo(() => ringLayout(realms.length), [realms.length]);
  const idx = Object.fromEntries(realms.map((r, i) => [r.id, i]));
  const shown = realms.find((r) => r.id === active) ?? null;

  const edgesFor = (id: string) =>
    worlds.edges.filter((e) => e.from === id || e.to === id);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteNav overlay={false} />

      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Stone of Matter · the world as a graph
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">
            {worlds.realms.length} realms, running at once.
          </h1>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            {worlds.note} Click a realm to see what it holds and what it connects to.
          </p>
          <p className="mt-4 text-xs uppercase tracking-wider text-muted-foreground">
            {worlds.totals.realms} realms · {worlds.totals.places} places ·{" "}
            {worlds.totals.crossings} crossings · {worlds.totals.secrets} unresolved
          </p>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[minmax(0,600px)_1fr]">
        <div>
          <svg
            viewBox="0 0 600 520"
            className="w-full"
            role="img"
            aria-label="Graph of the realms and the crossings between them"
          >
            {worlds.edges.map((e, i) => {
              const a = pos[idx[e.from]];
              const b = pos[idx[e.to]];
              const st = EDGE_STYLE[e.kind] ?? { opacity: 0.6 };
              const lit = !active || e.from === active || e.to === active;
              return (
                <g key={i} opacity={lit ? st.opacity : 0.12}>
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="currentColor"
                    strokeWidth={e.kind === "hostile" ? 2 : 1.25}
                    strokeDasharray={st.dash}
                    className="text-muted-foreground"
                  />
                  <title>{`${e.label} — ${e.evidence}`}</title>
                </g>
              );
            })}

            {realms.map((r, i) => {
              const p = pos[i];
              const on = active === r.id;
              const lit =
                !active ||
                on ||
                edgesFor(active).some((e) => e.from === r.id || e.to === r.id);
              return (
                <g
                  key={r.id}
                  transform={`translate(${p.x} ${p.y})`}
                  opacity={lit ? 1 : 0.25}
                  onClick={() => setActive(on ? null : r.id)}
                  className="cursor-pointer"
                >
                  <circle
                    r={on ? 34 : 28}
                    fill={r.hue}
                    fillOpacity={on ? 0.3 : 0.16}
                    stroke={r.hue}
                    strokeWidth={on ? 2.5 : 1.5}
                  />
                  <text
                    y={on ? 52 : 46}
                    textAnchor="middle"
                    className="fill-current text-[11px] font-medium"
                  >
                    {r.name}
                  </text>
                  <text
                    y={5}
                    textAnchor="middle"
                    className="fill-current text-[13px] font-semibold tabular-nums"
                  >
                    {r.places.length}
                  </text>
                  <title>{r.gloss}</title>
                </g>
              );
            })}
          </svg>

          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
            <span>— hostile</span>
            <span className="opacity-70">┄ crossing</span>
            <span className="opacity-55">╌ forbidden</span>
            <span className="opacity-60">— origin</span>
          </div>
        </div>

        <section className="min-w-0">
          {shown ? (
            <div className="rounded-lg border border-border bg-card p-6">
              <h2 className="text-2xl font-semibold tracking-tight" style={{ color: shown.hue }}>
                {shown.name}
              </h2>
              <p className="mt-2 text-muted-foreground">{shown.gloss}</p>

              {shown.places.length ? (
                <>
                  <h3 className="mt-6 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Places
                  </h3>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {shown.places.map((pl) => (
                      <li
                        key={pl.id}
                        className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground"
                      >
                        {pl.name}
                        {pl.mentions ? (
                          <span className="ml-1.5 tabular-nums opacity-60">{pl.mentions}</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}

              <h3 className="mt-6 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Crossings
              </h3>
              <ul className="mt-2 space-y-3">
                {edgesFor(shown.id).map((e, i) => {
                  const other = realms.find(
                    (r) => r.id === (e.from === shown.id ? e.to : e.from),
                  );
                  return (
                    <li key={i} className="border-l-2 border-border pl-3">
                      <div className="text-sm font-medium">
                        {e.from === shown.id ? "→" : "←"} {other?.name} · {e.label}
                      </div>
                      <p className="mt-1 text-sm italic text-muted-foreground">{e.evidence}</p>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border p-6 text-muted-foreground">
              Pick a realm. Every crossing carries the line of prose that justifies it — an
              edge without evidence is an edge that should not be drawn.
            </div>
          )}

          <div className="mt-6 rounded-lg border border-border bg-muted/30 p-6">
            <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Left unresolved
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Canon things standing off the critical path. The book names each one and
              explains none of them — which is a decision, not an oversight.
            </p>
            <ul className="mt-4 space-y-3">
              {worlds.secrets.map((s) => (
                <li key={s.id} className="rounded-md border border-border bg-background p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium">{s.name}</span>
                    <span className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">
                      {s.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[0.7rem] uppercase tracking-wider text-muted-foreground">
                    {(realms.find((r) => r.id === s.realm) || {}).name} · {s.at}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">{s.why}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </main>
  );
}
