import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { Decisions } from "@/components/Decisions";
import { SiteNav } from "@/components/SiteNav";
import publishing from "@/data/publishing.json";
import {
  LEVERS,
  STATES,
  type LeverId,
  type RevisionLog,
  type StateId,
  addNote,
  chapterState,
  load,
  progress,
  setRevisedWords,
  setState,
  toMarkdown,
} from "@/lib/revision";

/**
 * The reason this app exists.
 *
 * Stone of Matter is not a draft — it is a published product with an ISBN, an
 * audiobook, reviews and an award. What is unfinished is the *second edition*.
 * So this route is not a reader's view of a book; it is the cockpit for revising
 * one and putting it back on sale: what editions exist, what readers said has to
 * change, what a republish costs on each channel, and what is legally in the way.
 */
export const Route = createFileRoute("/republish")({
  head: () => ({
    meta: [
      { title: "Republish — Stone of Matter" },
      {
        name: "description",
        content:
          "Revise and republish Stone of Matter: editions and identifiers, the reader-backed revision brief, the channel matrix, and the open rights questions.",
      },
    ],
  }),
  component: Republish,
});

/**
 * The manuscript is generated in by tools/build-manuscript.py and gitignored —
 * the novel is all-rights-reserved and this repo is public. `eager: false` keeps
 * 1.3 MB of prose out of the initial payload; the glob resolving to nothing is
 * the expected state of a fresh clone, and the UI says so rather than breaking.
 */
const CHAPTER_INDEX = import.meta.glob<{ default: ChapterIndex }>("../data/chapters/index.json", {
  eager: true,
});

type IndexItem = {
  slug: string;
  num: number;
  kind: string;
  name: string;
  subtitle: string;
  part: string;
  part_title: string;
  words: number;
  blocks: number;
};
type ChapterIndex = { chapters: number; words: number; paragraphs: number; items: IndexItem[] };

const manuscript: ChapterIndex | null = Object.values(CHAPTER_INDEX)[0]?.default ?? null;

/** Hoisted: a fresh [] each render would re-run every memo that depends on it. */
const CHAPTERS: IndexItem[] = manuscript?.items ?? [];

type Tab = "decisions" | "revision" | "editions" | "channels" | "rights";

const TABS: { id: Tab; label: string; blurb: string }[] = [
  { id: "decisions", label: "Decisions", blurb: "What is waiting on you" },
  { id: "revision", label: "Revision", blurb: "The pass over the text" },
  { id: "editions", label: "Editions", blurb: "What is already on sale" },
  { id: "channels", label: "Channels", blurb: "Where a second edition goes" },
  { id: "rights", label: "Rights", blurb: "What is in the way" },
];

function Republish() {
  const [tab, setTab] = useState<Tab>("decisions");
  const [log, setLog] = useState<RevisionLog | null>(null);

  // localStorage is not available during prerender, so the log loads after mount.
  useEffect(() => setLog(load()), []);

  const prog = useMemo(() => (log ? progress(log, CHAPTERS) : null), [log]);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteNav overlay={false} />

      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Legend of Litiguh · Book I · Second edition
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">Republish</h1>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            {publishing.editions.books[0].title} has been on sale since 2019 — paperback, Kindle,
            and an audiobook. This is the pass that puts a better edition back out.
          </p>

          <Summary prog={prog} />
        </div>
      </header>

      <nav className="border-b border-border">
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-6">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id}
              className={`shrink-0 border-b-2 px-4 py-3 text-sm transition ${
                tab === t.id
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
              <span className="ml-2 hidden text-xs text-muted-foreground md:inline">{t.blurb}</span>
            </button>
          ))}
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-6 py-10">
        {tab === "decisions" ? <Decisions /> : null}
        {tab === "revision" ? <Revision log={log} setLog={setLog} chapters={CHAPTERS} /> : null}
        {tab === "editions" ? <Editions /> : null}
        {tab === "channels" ? <Channels /> : null}
        {tab === "rights" ? <Rights /> : null}
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ summary */

function Summary({ prog }: { prog: ReturnType<typeof progress> | null }) {
  const s = publishing.summary;
  const cells: [string, string | number, string?][] = [
    ["Editions on sale", s.in_print, `${s.books_published} of ${s.books_total} books published`],
    [
      "Chapters approved",
      prog ? `${prog.done}/${prog.total}` : "—",
      // Three distinct states, and conflating them lies to you: no manuscript
      // built in, versus prerendered HTML where localStorage has not loaded yet,
      // versus a real count. Only the first is a problem to act on.
      CHAPTERS.length === 0
        ? "manuscript not built in"
        : prog
          ? `${prog.pct}% of the pass`
          : `${CHAPTERS.length} chapters loaded`,
    ],
    [
      "Length delta",
      prog?.deltaPct == null ? "—" : `${prog.deltaPct > 0 ? "+" : ""}${prog.deltaPct.toFixed(1)}%`,
      "target −15% to −25%",
    ],
    ["Blocking rights items", s.blocking.length, `${s.open_rights_questions} open questions`],
  ];

  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cells.map(([label, value, note]) => (
        <div key={label} className="rounded-lg border border-border bg-card px-4 py-3">
          <div className="text-[0.7rem] uppercase tracking-wider text-muted-foreground">
            {label}
          </div>
          <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
          {note ? <div className="mt-1 text-xs text-muted-foreground">{note}</div> : null}
        </div>
      ))}
    </div>
  );
}

/* ----------------------------------------------------------------- revision */

function Revision({
  log,
  setLog,
  chapters,
}: {
  log: RevisionLog | null;
  setLog: (l: RevisionLog) => void;
  chapters: IndexItem[];
}) {
  const [open, setOpen] = useState<string | null>(null);
  const brief = publishing.revision_brief;

  if (!chapters.length) {
    return (
      <Empty
        title="The manuscript is not built in"
        body="The novel is generated into the app at build time and never committed — it is an all-rights-reserved published work and this repository is public."
        cmd="python3 tools/build-manuscript.py"
      />
    );
  }

  const parts = [...new Set(chapters.map((c) => c.part))];

  return (
    <div className="space-y-8">
      <section className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Why there is a second edition</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{brief.thesis}</p>
        <ol className="mt-5 space-y-2">
          {brief.priorities.map((p) => (
            <li key={p.rank} className="flex gap-3 text-sm">
              <span className="w-5 shrink-0 tabular-nums text-muted-foreground">{p.rank}</span>
              <span>
                <span className="font-medium">{p.action}</span>
                <span className="text-muted-foreground"> — {p.detail}</span>
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-5 rounded-md border border-border/60 bg-background/40 p-4">
          <div className="text-[0.7rem] uppercase tracking-wider text-muted-foreground">
            Do not cut
          </div>
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
            {brief.do_not_cut.map((d) => (
              <li key={d}>· {d}</li>
            ))}
          </ul>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        {STATES.map((s) => {
          const n = log
            ? chapters.filter((c) => chapterState(log, c.slug).state === s.id).length
            : 0;
          return (
            <span key={s.id} className="flex items-center gap-2 text-xs">
              <span className="h-2 w-2 rounded-full" style={{ background: s.hue }} aria-hidden />
              <span className="font-medium">{s.label}</span>
              <span className="tabular-nums text-muted-foreground">{n}</span>
            </span>
          );
        })}
        <button
          onClick={() => {
            if (!log) return;
            void navigator.clipboard?.writeText(toMarkdown(log, chapters));
          }}
          className="ml-auto rounded-md border border-border px-3 py-1.5 text-xs transition hover:bg-accent/40"
        >
          Copy pass as Markdown
        </button>
      </div>

      {parts.map((part) => {
        const inPart = chapters.filter((c) => c.part === part);
        return (
          <section key={part}>
            <h3 className="mb-3 text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Part {part} — {inPart[0]?.part_title}
            </h3>
            <ul className="overflow-hidden rounded-lg border border-border bg-card">
              {inPart.map((c) => (
                <ChapterRow
                  key={c.slug}
                  chapter={c}
                  log={log}
                  setLog={setLog}
                  open={open === c.slug}
                  onToggle={() => setOpen(open === c.slug ? null : c.slug)}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function ChapterRow({
  chapter,
  log,
  setLog,
  open,
  onToggle,
}: {
  chapter: IndexItem;
  log: RevisionLog | null;
  setLog: (l: RevisionLog) => void;
  open: boolean;
  onToggle: () => void;
}) {
  const s = log ? chapterState(log, chapter.slug) : null;
  const state = STATES.find((x) => x.id === (s?.state ?? "untouched"))!;
  const delta =
    s?.revisedWords != null ? ((s.revisedWords - chapter.words) / chapter.words) * 100 : null;

  return (
    <li className="border-b border-border/60 last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3">
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ background: state.hue }}
          title={state.label}
          aria-hidden
        />
        <span className="w-8 shrink-0 text-xs tabular-nums text-muted-foreground">
          {chapter.kind === "chapter" ? chapter.num : "—"}
        </span>
        <button onClick={onToggle} className="text-left font-medium hover:underline">
          {chapter.name}
        </button>
        {chapter.subtitle ? (
          <span className="text-sm text-muted-foreground">{chapter.subtitle}</span>
        ) : null}

        <span className="ml-auto flex items-center gap-3 text-xs tabular-nums text-muted-foreground">
          {s?.notes.length ? <span>{s.notes.length} notes</span> : null}
          {delta != null ? (
            <span className={delta <= -15 ? "text-emerald-400" : delta < 0 ? "text-amber-400" : ""}>
              {delta > 0 ? "+" : ""}
              {delta.toFixed(0)}%
            </span>
          ) : null}
          <span className="w-20 text-right">{chapter.words.toLocaleString()} w</span>
        </span>

        <select
          value={s?.state ?? "untouched"}
          onChange={(e) => setLog(setState(chapter.slug, e.target.value as StateId))}
          aria-label={`Revision state for ${chapter.name}`}
          className="shrink-0 rounded-md border border-border bg-background px-2 py-1 text-xs"
        >
          {STATES.map((x) => (
            <option key={x.id} value={x.id}>
              {x.label}
            </option>
          ))}
        </select>
      </div>

      {open ? <ChapterPanel chapter={chapter} log={log} setLog={setLog} /> : null}
    </li>
  );
}

function ChapterPanel({
  chapter,
  log,
  setLog,
}: {
  chapter: IndexItem;
  log: RevisionLog | null;
  setLog: (l: RevisionLog) => void;
}) {
  const s = log ? chapterState(log, chapter.slug) : null;
  const [text, setText] = useState("");
  const [levers, setLevers] = useState<LeverId[]>([]);

  return (
    <div className="border-t border-border/60 bg-background/40 px-5 py-4">
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <label className="flex items-center gap-2">
          <span className="text-muted-foreground">Revised word count</span>
          <input
            type="number"
            min={0}
            defaultValue={s?.revisedWords ?? ""}
            placeholder={String(chapter.words)}
            onBlur={(e) =>
              setLog(
                setRevisedWords(
                  chapter.slug,
                  e.target.value === "" ? null : Number(e.target.value),
                ),
              )
            }
            className="w-28 rounded-md border border-border bg-background px-2 py-1 tabular-nums"
          />
        </label>
        <span className="text-muted-foreground">
          baseline {chapter.words.toLocaleString()} · {chapter.blocks} paragraphs
        </span>
      </div>

      <div className="mt-4">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          placeholder="What has to change here, and why."
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {LEVERS.map((l) => {
            const on = levers.includes(l.id);
            return (
              <button
                key={l.id}
                onClick={() => setLevers(on ? levers.filter((x) => x !== l.id) : [...levers, l.id])}
                title={l.gloss}
                className={`rounded-full border px-3 py-1 text-xs transition ${
                  on
                    ? "border-primary bg-primary/15 text-foreground"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {l.label}
              </button>
            );
          })}
          <button
            disabled={!text.trim()}
            onClick={() => {
              setLog(addNote(chapter.slug, { block: null, levers, text: text.trim() }));
              setText("");
              setLevers([]);
            }}
            className="ml-auto rounded-md border border-border px-3 py-1.5 text-xs transition hover:bg-accent/40 disabled:opacity-40"
          >
            Add note
          </button>
        </div>
      </div>

      {s?.notes.length ? (
        <ul className="mt-4 space-y-2">
          {s.notes.map((n) => (
            <li key={n.id} className="rounded-md border border-border/60 px-3 py-2 text-sm">
              <span>{n.text}</span>
              {n.levers.length ? (
                <span className="ml-2 text-xs text-muted-foreground">({n.levers.join(", ")})</span>
              ) : null}
              <span className="ml-2 text-xs text-muted-foreground">{n.at.slice(0, 10)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/* ----------------------------------------------------------------- editions */

function Editions() {
  const e = publishing.editions;
  return (
    <div className="space-y-6">
      {e.books.map((b) => (
        <section key={b.slug} className="rounded-lg border border-border bg-card p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-xl font-semibold">
              <span className="mr-2 text-xs uppercase tracking-widest text-muted-foreground">
                Book {b.number}
              </span>
              {b.title}
            </h2>
            <span className="text-xs uppercase tracking-wider text-muted-foreground">
              {b.status}
            </span>
          </div>

          {"repo_correction" in b && b.repo_correction ? (
            <p className="mt-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
              {b.repo_correction}
            </p>
          ) : null}

          {"editions" in b && b.editions?.length ? (
            <ul className="mt-4 divide-y divide-border/60">
              {b.editions.map((ed, i) => (
                <li key={i} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3 text-sm">
                  <span className="w-32 shrink-0 font-medium">{ed.format}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {"isbn_13" in ed && ed.isbn_13 ? `ISBN ${ed.isbn_13}` : null}
                    {"asin" in ed && ed.asin ? `ASIN ${ed.asin}` : null}
                    {"narrator" in ed && ed.narrator ? `narrated by ${ed.narrator}` : null}
                  </span>
                  {"published" in ed && ed.published ? (
                    <span className="text-xs text-muted-foreground">{ed.published}</span>
                  ) : null}
                  <Badge verified={ed.verified} />
                  {"open_question" in ed && ed.open_question ? (
                    <p className="w-full text-xs text-amber-400/90">{ed.open_question}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">No edition on record.</p>
          )}
        </section>
      ))}

      <section className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Series shape</h2>
        <p className="mt-2 text-sm text-muted-foreground">{e.series_shape.note}</p>
      </section>
    </div>
  );
}

/* ----------------------------------------------------------------- channels */

function Channels() {
  const o = publishing.republish_options;
  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider">Decide these first</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {o.gating_facts.map((g) => (
            <li key={g}>· {g}</li>
          ))}
        </ul>
      </section>

      <ul className="space-y-3">
        {o.options.map((opt) => (
          <li
            key={opt.id}
            className={`rounded-lg border bg-card p-5 ${
              opt.recommended ? "border-emerald-500/40" : "border-border"
            }`}
          >
            <div className="flex flex-wrap items-baseline gap-3">
              <h3 className="font-semibold">{opt.channel}</h3>
              {opt.recommended ? (
                <span className="rounded-full border border-emerald-500/50 px-2 py-0.5 text-[0.65rem] uppercase tracking-wider text-emerald-400">
                  recommended
                </span>
              ) : null}
              <span className="ml-auto text-xs text-muted-foreground">
                effort {opt.effort}
                {"cost" in opt && opt.cost ? ` · ${opt.cost}` : ""}
              </span>
            </div>
            <p className="mt-2 text-sm">{opt.what}</p>
            {"note" in opt && opt.note ? (
              <p className="mt-2 text-sm text-muted-foreground">{opt.note}</p>
            ) : null}
            {"blocked_by" in opt && opt.blocked_by?.length ? (
              <p className="mt-2 text-xs text-amber-400/90">
                blocked by: {opt.blocked_by.join(", ")}
              </p>
            ) : null}
          </li>
        ))}
      </ul>

      <section className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Order of operations</h2>
        <ol className="mt-3 space-y-1 text-sm text-muted-foreground">
          {o.recommended_sequence.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------- rights */

function Rights() {
  const r = publishing.rights;
  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-red-500/40 bg-red-500/10 p-5">
        <h2 className="font-semibold">Repository licence conflict</h2>
        <p className="mt-2 text-sm">{r.repository_license_conflict.summary}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {r.repository_license_conflict.consequence_if_left}
        </p>
        <p className="mt-2 text-xs uppercase tracking-wider text-muted-foreground">
          state: {r.repository_license_conflict.state} · owner:{" "}
          {r.repository_license_conflict.owner}
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xs uppercase tracking-[0.2em] text-muted-foreground">Awards</h2>
        <ul className="space-y-3">
          {r.awards.map((a) => (
            <li
              key={a.name}
              className={`rounded-lg border bg-card p-5 ${
                a.verified === "unverified" ? "border-amber-500/40" : "border-border"
              }`}
            >
              <div className="flex flex-wrap items-baseline gap-3">
                <h3 className="font-semibold">{a.name}</h3>
                <Badge verified={a.verified} />
                {a.shipped_in_app ? (
                  <span className="text-xs text-muted-foreground">printed in the app</span>
                ) : null}
              </div>
              {"detail" in a && a.detail ? <p className="mt-2 text-sm">{a.detail}</p> : null}
              {"note" in a && a.note ? (
                <p className="mt-2 text-sm text-muted-foreground">{a.note}</p>
              ) : null}
              {"action" in a && a.action ? (
                <p className="mt-2 text-sm font-medium">→ {a.action}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Encumbrances
        </h2>
        <ul className="space-y-3">
          {r.encumbrances.map((e) => (
            <li key={e.id} className="rounded-lg border border-border bg-card p-5">
              <div className="flex flex-wrap items-baseline gap-3">
                <h3 className="font-semibold">{e.subject}</h3>
                <Badge verified={e.verified} />
                <span className="ml-auto text-xs text-muted-foreground">owner: {e.owner}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{e.note}</p>
              {"blocks" in e && e.blocks?.length ? (
                <p className="mt-2 text-xs text-amber-400/90">blocks: {e.blocks.join(", ")}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Open questions</h2>
        <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
          {r.open_questions.map((q) => (
            <li key={q}>· {q}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------- bits */

function Badge({ verified }: { verified?: string }) {
  if (!verified) return null;
  const tone: Record<string, string> = {
    confirmed: "border-emerald-500/50 text-emerald-400",
    reported: "border-sky-500/50 text-sky-400",
    unverified: "border-amber-500/50 text-amber-400",
    disputed: "border-red-500/50 text-red-400",
  };
  return (
    <span
      className={`rounded-full border px-2 py-0.5 text-[0.65rem] uppercase tracking-wider ${
        tone[verified] ?? "border-border text-muted-foreground"
      }`}
    >
      {verified}
    </span>
  );
}

function Empty({ title, body, cmd }: { title: string; body: string; cmd: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border p-10 text-center">
      <h2 className="font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">{body}</p>
      <code className="mt-4 inline-block rounded bg-muted px-3 py-1.5 text-xs">{cmd}</code>
    </div>
  );
}
