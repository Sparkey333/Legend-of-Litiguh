/**
 * The Mind Game log.
 *
 * Ender's mind game is not a quiz — it watches what he chooses when nothing is
 * scored, and it reshapes itself around what those choices keep meaning. This is
 * the same idea for a world you own: every visit to a place on Cephas records
 * the choice made there and the symbols the choice carried, and the log becomes
 * a corpus about the world *and* about the player.
 *
 * Everything is local. Nothing here calls out to a model or a server; the log is
 * the input a model would later read, not something a model writes for you.
 */

const KEY = "lol.mindgame.v1";

/** The five elements are the book's own symbol set, so the log speaks it. */
export const SYMBOLS = [
  { id: "earth", label: "Earth", gloss: "hold, endure, refuse to move" },
  { id: "water", label: "Water", gloss: "yield, adapt, go around" },
  { id: "fire", label: "Fire", gloss: "act, force, burn through" },
  { id: "air", label: "Air", gloss: "watch, wait, keep distance" },
  { id: "spirit", label: "Spirit", gloss: "give, bind, choose another over yourself" },
] as const;

export type SymbolId = (typeof SYMBOLS)[number]["id"];

export type Entry = {
  id: string;
  at: string; // ISO date
  place: string; // atlas place id
  placeName: string;
  prompt: string;
  choice: string;
  symbols: SymbolId[];
  note: string;
  /** Where the player wants this to land: world, story, novel, or game. */
  seeds: string[];
};

export type Log = { entries: Entry[] };

function read(): Log {
  if (typeof localStorage === "undefined") return { entries: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { entries: [] };
    const parsed = JSON.parse(raw) as Log;
    return Array.isArray(parsed?.entries) ? parsed : { entries: [] };
  } catch {
    // A corrupt log should not take the page down with it.
    return { entries: [] };
  }
}

function write(log: Log) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(log));
}

export function loadLog(): Log {
  return read();
}

export function addEntry(e: Omit<Entry, "id" | "at">): Log {
  const log = read();
  const entry: Entry = {
    ...e,
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
  };
  const next = { entries: [entry, ...log.entries] };
  write(next);
  return next;
}

export function removeEntry(id: string): Log {
  const next = { entries: read().entries.filter((e) => e.id !== id) };
  write(next);
  return next;
}

/**
 * What the log has come to mean. Not a score — a tally the player reads
 * themselves, which is the point: the pattern should be legible, not graded.
 */
export function tally(log: Log) {
  const counts: Record<string, number> = {};
  for (const s of SYMBOLS) counts[s.id] = 0;
  for (const e of log.entries) for (const s of e.symbols) counts[s] = (counts[s] ?? 0) + 1;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const ranked = SYMBOLS.map((s) => ({
    ...s,
    n: counts[s.id],
    pct: total ? Math.round((counts[s.id] / total) * 100) : 0,
  })).sort((a, b) => b.n - a.n);
  const places = new Set(log.entries.map((e) => e.place)).size;
  const days = new Set(log.entries.map((e) => e.at.slice(0, 10))).size;
  return { ranked, total, places, days, dominant: ranked[0]?.n ? ranked[0] : null };
}

/** Markdown, so a session can be committed back into the repo as source. */
export function toMarkdown(log: Log): string {
  const t = tally(log);
  const lines = [
    "# Mind Game log — Cephas Island",
    "",
    `${log.entries.length} entries · ${t.places} places · ${t.days} days`,
    "",
  ];
  if (t.dominant) {
    lines.push(
      `Leaning **${t.dominant.label}** (${t.dominant.pct}% of symbols) — ${t.dominant.gloss}.`,
      "",
    );
  }
  const byDay = new Map<string, Entry[]>();
  for (const e of log.entries) {
    const d = e.at.slice(0, 10);
    byDay.set(d, [...(byDay.get(d) ?? []), e]);
  }
  for (const [day, entries] of [...byDay.entries()].sort().reverse()) {
    lines.push(`## ${day}`, "");
    for (const e of entries) {
      lines.push(`### ${e.placeName}`, "");
      if (e.prompt) lines.push(`> ${e.prompt}`, "");
      lines.push(`**Chose:** ${e.choice}`);
      if (e.symbols.length) lines.push(`**Symbols:** ${e.symbols.join(", ")}`);
      if (e.seeds.length) lines.push(`**Seeds:** ${e.seeds.join(", ")}`);
      if (e.note) lines.push("", e.note);
      lines.push("");
    }
  }
  return lines.join("\n");
}
