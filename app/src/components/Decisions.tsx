import { useEffect, useMemo, useState } from "react";

import publishing from "@/data/publishing.json";
import {
  type DecisionLog,
  type SaveResult,
  answer,
  clear,
  load,
  save,
  setNote,
  toFile,
} from "@/lib/decisions";

/**
 * Every outstanding item, as something you can answer in one click.
 *
 * The questions are data (shared/publishing/open-items.json), not markup — add
 * an item there and it appears here. Answers go to localStorage for the UI and
 * to a real file for anyone who has to act on them.
 */

type Option = { value: string; label: string; recommended?: boolean; answered?: boolean };
type Item = {
  id: string;
  question: string;
  why: string;
  type: string;
  options: Option[];
  note_prompt?: string;
  blocks?: string[];
  blocked_by?: string[];
  unblocks?: string[];
};
type Group = { id: string; label: string; blurb: string; items: Item[] };

const GROUPS: Group[] =
  (publishing as { open_items?: { groups: Group[] } }).open_items?.groups ?? [];
const ALL: (Item & { group: string })[] = GROUPS.flatMap((g) =>
  g.items.map((i) => ({ ...i, group: g.label })),
);

export function Decisions() {
  const [log, setLog] = useState<DecisionLog | null>(null);
  const [saved, setSaved] = useState<SaveResult | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setLog(load()), []);

  const answered = useMemo(() => (log ? ALL.filter((i) => log.answers[i.id]).length : 0), [log]);

  async function writeOut(next: DecisionLog) {
    setBusy(true);
    try {
      setSaved(await save(toFile(next, ALL)));
    } finally {
      setBusy(false);
    }
  }

  if (!GROUPS.length) {
    return (
      <p className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        No open items. Run{" "}
        <code className="rounded bg-muted px-1.5 py-0.5">python3 tools/build-publishing.py</code>.
      </p>
    );
  }

  const pct = Math.round((answered / ALL.length) * 100);

  return (
    <div className="space-y-8">
      <section className="rounded-lg border border-border bg-card p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">What is waiting on you</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Answer anything here and it is written to{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                shared/publishing/decisions.json
              </code>{" "}
              in the content repo. That file is the handoff — nothing needs to be re-typed anywhere
              else.
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-semibold tabular-nums">
              {answered}
              <span className="text-lg text-muted-foreground">/{ALL.length}</span>
            </div>
            <div className="text-xs text-muted-foreground">answered</div>
          </div>
        </div>

        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            onClick={() => log && writeOut(log)}
            disabled={busy || !log || answered === 0}
            className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background transition hover:opacity-90 disabled:opacity-40"
          >
            {busy ? "Writing…" : "Write answers to the content repo"}
          </button>
          {saved ? (
            <span className="text-xs text-muted-foreground">
              {saved.how === "file" ? "Saved to " : "Exported to "}
              <code className="rounded bg-muted px-1.5 py-0.5">{saved.where}</code>
            </span>
          ) : null}
        </div>
      </section>

      {GROUPS.map((g) => {
        const done = log ? g.items.filter((i) => log.answers[i.id]).length : 0;
        return (
          <section key={g.id}>
            <div className="mb-3 flex flex-wrap items-baseline gap-3">
              <h3 className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                {g.label}
              </h3>
              <span className="text-xs tabular-nums text-muted-foreground">
                {done}/{g.items.length}
              </span>
              <span className="text-xs text-muted-foreground">· {g.blurb}</span>
            </div>
            <ul className="space-y-3">
              {g.items.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  log={log}
                  onAnswer={(v) => {
                    const next = answer(item.id, v);
                    setLog(next);
                    void writeOut(next);
                  }}
                  onNote={(n) => setLog(setNote(item.id, n))}
                  onClear={() => {
                    const next = clear(item.id);
                    setLog(next);
                    void writeOut(next);
                  }}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function ItemCard({
  item,
  log,
  onAnswer,
  onNote,
  onClear,
}: {
  item: Item;
  log: DecisionLog | null;
  onAnswer: (v: string) => void;
  onNote: (n: string) => void;
  onClear: () => void;
}) {
  const current = log?.answers[item.id];
  const [open, setOpen] = useState(false);
  const [note, setNoteText] = useState(current?.note ?? "");

  useEffect(() => setNoteText(current?.note ?? ""), [current?.note]);

  const blockedBy = (item.blocked_by ?? []).filter((b) => !log?.answers[b]);

  return (
    <li
      className={`rounded-lg border bg-card p-5 transition ${
        current ? "border-emerald-500/40" : "border-border"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h4 className="font-medium">{item.question}</h4>
        {current ? (
          <button
            onClick={onClear}
            className="shrink-0 text-xs text-muted-foreground underline-offset-2 hover:underline"
          >
            change
          </button>
        ) : null}
      </div>

      <button
        onClick={() => setOpen(!open)}
        className="mt-1 text-left text-xs text-muted-foreground underline-offset-2 hover:underline"
        aria-expanded={open}
      >
        {open ? "hide why this matters" : "why this matters"}
      </button>
      {open ? <p className="mt-2 text-sm text-muted-foreground">{item.why}</p> : null}

      {blockedBy.length ? (
        <p className="mt-2 text-xs text-amber-400/90">waiting on: {blockedBy.join(", ")}</p>
      ) : null}
      {item.blocks?.length ? (
        <p className="mt-2 text-xs text-muted-foreground">blocks: {item.blocks.join(" · ")}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {item.options.map((o) => {
          const on = current?.value === o.value;
          return (
            <button
              key={o.value}
              onClick={() => onAnswer(o.value)}
              className={`rounded-md border px-3 py-2 text-left text-sm transition ${
                on
                  ? "border-emerald-500/60 bg-emerald-500/15 font-medium text-foreground"
                  : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
              }`}
            >
              {o.label}
              {o.recommended && !current ? (
                <span className="ml-2 text-[0.65rem] uppercase tracking-wider text-emerald-400">
                  suggested
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {item.note_prompt ? (
        <textarea
          value={note}
          onChange={(e) => setNoteText(e.target.value)}
          onBlur={() => note !== (current?.note ?? "") && onNote(note)}
          rows={2}
          placeholder={item.note_prompt}
          disabled={!current}
          className="mt-3 w-full rounded-md border border-border bg-background px-3 py-2 text-sm disabled:opacity-40"
        />
      ) : null}

      {current ? (
        <p className="mt-2 text-xs text-muted-foreground">
          answered {current.answeredAt.slice(0, 10)}
        </p>
      ) : null}
    </li>
  );
}
