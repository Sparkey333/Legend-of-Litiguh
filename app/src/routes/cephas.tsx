import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import atlas from "@/data/atlas.json";
import footage from "@/data/footage.json";
import { SiteNav } from "@/components/SiteNav";
import {
  SYMBOLS,
  type SymbolId,
  type Log,
  loadLog,
  addEntry,
  removeEntry,
  tally,
  toMarkdown,
} from "@/lib/mindgame";

export const Route = createFileRoute("/cephas")({
  head: () => ({
    meta: [
      { title: "Cephas Island — Legend of Litiguh" },
      {
        name: "description",
        content:
          "Walk Cephas Island as the novel describes it — twelve places, drawn from the manuscript — and keep a Mind Game log of what you choose there.",
      },
    ],
  }),
  component: Cephas,
});

const REGION_ORDER = ["coast", "settlement", "highland", "beyond"] as const;

/** Prompts are open, never multiple choice. The log is about what the player
 *  brings, not about picking the answer the game wanted. */
const PROMPT_BY_KIND: Record<string, string> = {
  peak: "You are most of the way up and the light is going. What do you do?",
  water: "The water is still enough to show you your own face. What do you do?",
  forest: "You hear the others before you see them. What do you do?",
  cave: "The wind in here is moving something that is not wind. What do you do?",
  hills: "You have gone further out than you meant to. What do you do?",
  island: "You were not invited here. What do you do?",
  structure: "The door is not locked. What do you do?",
  institution: "You are asked to speak for someone who is not in the room. What do you do?",
  landmass: "This is not your island, and it knows. What do you do?",
};

const SEEDS = ["world", "story", "next novel", "game"];

type Clip = {
  place: string;
  title: string;
  job_id: string;
  url: string;
  duration: number;
  from_canon: string;
  supersedes?: string;
  continues?: string;
};

/**
 * Clips for a place, newest-useful first. A clip that has been superseded is
 * dropped rather than shown alongside its replacement — the manifest keeps it
 * as history, but the explorer should only offer the current take.
 */
function clipsFor(placeId: string): Clip[] {
  const all = footage.clips as Clip[];
  const superseded = new Set(all.map((c) => c.supersedes).filter(Boolean) as string[]);
  return all.filter((c) => c.place === placeId && !superseded.has(c.job_id));
}

function Cephas() {
  const places = atlas.places as Array<{
    id: string;
    name: string;
    region: string;
    kind: string;
    blurb: string;
    mentions: number;
    chapters: number;
    first_seen: { num: number; name: string; part: string } | null;
    passages: Array<{ text: string; chapter: string; part: string }>;
  }>;

  const [openId, setOpenId] = useState(places[0]?.id ?? "");
  const [log, setLog] = useState<Log>({ entries: [] });
  const [ready, setReady] = useState(false);

  // localStorage is client-only; this route server-renders too.
  useEffect(() => {
    setLog(loadLog());
    setReady(true);
  }, []);

  const place = places.find((p) => p.id === openId) ?? places[0];
  const t = useMemo(() => tally(log), [log]);

  const grouped = REGION_ORDER.map((r) => ({
    id: r,
    label: (atlas.regions as Record<string, string>)[r],
    places: places.filter((p) => p.region === r),
  })).filter((g) => g.places.length);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteNav overlay={false} />

      <header className="relative overflow-hidden border-b border-border">
        <img
          src="/art/hero-cephas.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: "50% 62%" }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in oklab, var(--background) 72%, transparent) 0%, color-mix(in oklab, var(--background) 88%, transparent) 100%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-6 py-14">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Stone of Matter · the home ground
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">
            Cephas Island
          </h1>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            {places.length} places, pulled out of the manuscript by{" "}
            <code className="rounded bg-muted/70 px-1.5 py-0.5 text-sm">tools/build-atlas.py</code> —
            every mention counted, every quotation lifted from the prose itself. Walk it, and
            log what you choose. The log is yours and stays on this device.
          </p>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[260px_1fr]">
        <nav aria-label="Places" className="lg:sticky lg:top-6 lg:self-start">
          {grouped.map((g) => (
            <div key={g.id} className="mb-5">
              <h2 className="mb-2 px-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {g.label}
              </h2>
              <ul className="space-y-0.5">
                {g.places.map((p) => (
                  <li key={p.id}>
                    <button
                      onClick={() => setOpenId(p.id)}
                      aria-current={p.id === openId ? "true" : undefined}
                      className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition ${
                        p.id === openId
                          ? "bg-accent text-foreground"
                          : "text-foreground/80 hover:bg-accent/60"
                      }`}
                    >
                      <span className="truncate">{p.name}</span>
                      <span className="shrink-0 text-[0.7rem] tabular-nums text-muted-foreground">
                        {p.mentions}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="min-w-0 space-y-6">
          {place ? (
            <>
              <section className="rounded-lg border border-border bg-card p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="text-2xl font-semibold tracking-tight">{place.name}</h2>
                  <span className="text-xs uppercase tracking-wider text-muted-foreground">
                    {place.mentions} mentions · {place.chapters} chapters
                    {place.first_seen ? ` · first in ${place.first_seen.name}` : ""}
                  </span>
                </div>
                <p className="mt-3 text-muted-foreground">{place.blurb}</p>

                {clipsFor(place.id).map((clip) => (
                  <figure key={clip.job_id} className="mt-6">
                    <video
                      src={clip.url}
                      controls
                      loop
                      muted
                      playsInline
                      preload="none"
                      poster="/art/hero-cephas.jpg"
                      className="w-full rounded-md border border-border bg-black"
                    />
                    <figcaption className="mt-2 text-xs text-muted-foreground">
                      {clip.title} · {clip.duration}s
                      {clip.continues ? " · continues the flyover above" : ""} · generated
                      from:{" "}
                      <span className="italic">
                        {clip.from_canon.split(" / ")[0]}
                      </span>
                    </figcaption>
                  </figure>
                ))}

                {place.passages.length ? (
                  <div className="mt-6 space-y-3">
                    <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      In the prose
                    </h3>
                    {place.passages.map((q, i) => (
                      <blockquote
                        key={i}
                        className="border-l-2 border-border pl-4 text-[15px] leading-relaxed"
                      >
                        {q.text}
                        <cite className="mt-1 block text-xs not-italic text-muted-foreground">
                          {q.chapter} · Part {q.part}
                        </cite>
                      </blockquote>
                    ))}
                  </div>
                ) : null}
              </section>

              <MindGameForm
                place={place}
                onSave={(e) => setLog(addEntry(e))}
                disabled={!ready}
              />
            </>
          ) : null}

          <LogPanel log={log} tallied={t} ready={ready} onRemove={(id) => setLog(removeEntry(id))} />
        </div>
      </div>
    </main>
  );
}

function MindGameForm({
  place,
  onSave,
  disabled,
}: {
  place: { id: string; name: string; kind: string };
  onSave: (e: {
    place: string;
    placeName: string;
    prompt: string;
    choice: string;
    symbols: SymbolId[];
    note: string;
    seeds: string[];
  }) => void;
  disabled: boolean;
}) {
  const prompt = PROMPT_BY_KIND[place.kind] ?? "You are here. What do you do?";
  const [choice, setChoice] = useState("");
  const [note, setNote] = useState("");
  const [symbols, setSymbols] = useState<SymbolId[]>([]);
  const [seeds, setSeeds] = useState<string[]>([]);

  // A new place is a new question.
  useEffect(() => {
    setChoice("");
    setNote("");
    setSymbols([]);
    setSeeds([]);
  }, [place.id]);

  const toggle = <T extends string>(v: T, list: T[], set: (l: T[]) => void) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <section className="rounded-lg border border-border bg-card p-6">
      <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        The Mind Game
      </h3>
      <p className="mt-3 text-lg">{prompt}</p>

      <textarea
        value={choice}
        onChange={(e) => setChoice(e.target.value)}
        rows={3}
        placeholder="What you do. Write it plainly — the log is not scored."
        aria-label="Your choice"
        className="mt-4 w-full rounded-md border border-border bg-background p-3 text-[15px] outline-none focus:ring-2 focus:ring-ring"
      />

      <fieldset className="mt-4">
        <legend className="text-xs uppercase tracking-wider text-muted-foreground">
          What it carried
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SYMBOLS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => toggle(s.id, symbols, setSymbols)}
              aria-pressed={symbols.includes(s.id)}
              title={s.gloss}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${
                symbols.includes(s.id)
                  ? "border-foreground bg-foreground text-background"
                  : "border-border hover:bg-accent"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="text-xs uppercase tracking-wider text-muted-foreground">
          Feeds into
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => toggle(s, seeds, setSeeds)}
              aria-pressed={seeds.includes(s)}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${
                seeds.includes(s)
                  ? "border-foreground bg-foreground text-background"
                  : "border-border hover:bg-accent"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </fieldset>

      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        placeholder="Anything it opened up — a scene, a rule of the world, a question for later."
        aria-label="Note"
        className="mt-4 w-full rounded-md border border-border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-ring"
      />

      <button
        type="button"
        disabled={disabled || !choice.trim()}
        onClick={() => {
          onSave({
            place: place.id,
            placeName: place.name,
            prompt,
            choice: choice.trim(),
            symbols,
            note: note.trim(),
            seeds,
          });
          setChoice("");
          setNote("");
          setSymbols([]);
          setSeeds([]);
        }}
        className="mt-5 rounded-md bg-foreground px-5 py-2.5 text-sm font-medium text-background transition hover:opacity-90 disabled:opacity-40"
      >
        Log it
      </button>
    </section>
  );
}

function LogPanel({
  log,
  tallied,
  ready,
  onRemove,
}: {
  log: Log;
  tallied: ReturnType<typeof tally>;
  ready: boolean;
  onRemove: (id: string) => void;
}) {
  const download = () => {
    const blob = new Blob([toMarkdown(log)], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mindgame-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-lg border border-border bg-muted/30 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          The log
        </h3>
        {log.entries.length ? (
          <button
            onClick={download}
            className="rounded-md border border-border bg-background px-3 py-1.5 text-xs transition hover:bg-accent"
          >
            Export as Markdown
          </button>
        ) : null}
      </div>

      {!ready ? (
        <p className="mt-3 text-sm text-muted-foreground">Reading your log…</p>
      ) : !log.entries.length ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Nothing logged yet. Walk somewhere and answer.
        </p>
      ) : (
        <>
          <p className="mt-3 text-sm text-muted-foreground">
            {log.entries.length} {log.entries.length === 1 ? "entry" : "entries"} ·{" "}
            {tallied.places} places · {tallied.days} days
            {tallied.dominant ? (
              <>
                {" "}
                · leaning <strong className="text-foreground">{tallied.dominant.label}</strong>{" "}
                ({tallied.dominant.pct}%)
              </>
            ) : null}
          </p>

          {tallied.total ? (
            <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-border">
              {tallied.ranked
                .filter((r) => r.n)
                .map((r) => (
                  <div
                    key={r.id}
                    title={`${r.label} ${r.pct}%`}
                    style={{ width: `${r.pct}%`, background: `var(--el-${r.id}, currentColor)` }}
                    className="h-full opacity-80"
                  />
                ))}
            </div>
          ) : null}

          <ul className="mt-5 space-y-3">
            {log.entries.slice(0, 8).map((e) => (
              <li key={e.id} className="rounded-md border border-border bg-background p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium">{e.placeName}</span>
                  <span className="text-[0.7rem] text-muted-foreground">
                    {e.at.slice(0, 10)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm">{e.choice}</p>
                {e.symbols.length || e.seeds.length ? (
                  <p className="mt-2 text-[0.7rem] uppercase tracking-wider text-muted-foreground">
                    {[...e.symbols, ...e.seeds].join(" · ")}
                  </p>
                ) : null}
                <button
                  onClick={() => onRemove(e.id)}
                  className="mt-2 text-[0.7rem] text-muted-foreground underline decoration-dotted hover:text-foreground"
                >
                  remove
                </button>
              </li>
            ))}
          </ul>
          {log.entries.length > 8 ? (
            <p className="mt-3 text-xs text-muted-foreground">
              …and {log.entries.length - 8} older. Export to see everything.
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
