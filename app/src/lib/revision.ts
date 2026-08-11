/**
 * Revision state for the second edition.
 *
 * The book is finished and published. What this tracks is the *pass over it* —
 * which chapters have been worked, what was decided, and how much shorter the
 * result is. The reader-backed target is a 15–25% cut, so length delta is the
 * number that matters and it is computed against the published baseline rather
 * than typed in.
 *
 * Local, like the Mind Game. Nothing here calls a server. The manuscript stays
 * on disk; this stores only decisions about it, keyed by chapter slug, and
 * exports to a file you can commit to the private content repo.
 */

const KEY = "lol.revision.v1";

export const STATES = [
  {
    id: "untouched",
    label: "Untouched",
    hue: "oklch(0.55 0.02 260)",
    gloss: "not yet read in this pass",
  },
  {
    id: "marked",
    label: "Marked",
    hue: "oklch(0.72 0.14 75)",
    gloss: "read, cuts identified, not made",
  },
  {
    id: "revised",
    label: "Revised",
    hue: "oklch(0.70 0.13 220)",
    gloss: "changes made, not signed off",
  },
  {
    id: "approved",
    label: "Approved",
    hue: "oklch(0.72 0.15 145)",
    gloss: "done — do not reopen without a reason",
  },
] as const;

export type StateId = (typeof STATES)[number]["id"];

/** The five priorities from the revision brief, so a note says which lever it pulls. */
export const LEVERS = [
  { id: "shorten", label: "Shorten", gloss: "cut revisit loops" },
  { id: "clarify", label: "Clarify", gloss: "signpost the two timelines" },
  { id: "guide", label: "Guide", gloss: "breadcrumbs and POV anchors" },
  { id: "genre", label: "Name the genre", gloss: "fantasy/sci-fi blend, deliberately" },
  { id: "ear", label: "For the ear", gloss: "shorten nested clauses" },
  { id: "preserve", label: "Preserve", gloss: "flagged as do-not-cut" },
] as const;

export type LeverId = (typeof LEVERS)[number]["id"];

export type Note = {
  id: string;
  at: string;
  /** Paragraph index within the chapter, or null for a whole-chapter note. */
  block: number | null;
  levers: LeverId[];
  text: string;
};

export type ChapterState = {
  state: StateId;
  /** Word count after the pass. Null until someone records one. */
  revisedWords: number | null;
  notes: Note[];
  updatedAt: string;
};

export type RevisionLog = {
  version: 1;
  book: string;
  chapters: Record<string, ChapterState>;
};

const EMPTY: RevisionLog = { version: 1, book: "stone-of-matter", chapters: {} };

function read(): RevisionLog {
  if (typeof localStorage === "undefined") return EMPTY;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as RevisionLog;
    // A corrupt log should not take the page down with it — same rule as the
    // Mind Game. Losing revision state is bad; losing the whole app is worse.
    return parsed && typeof parsed.chapters === "object" ? { ...EMPTY, ...parsed } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function write(log: RevisionLog) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    // Quota or private mode. The UI reflects what it has; it does not lie about
    // having saved.
  }
}

export function load(): RevisionLog {
  return read();
}

export function chapterState(log: RevisionLog, slug: string): ChapterState {
  return log.chapters[slug] ?? { state: "untouched", revisedWords: null, notes: [], updatedAt: "" };
}

export function setState(slug: string, state: StateId): RevisionLog {
  const log = read();
  const prev = chapterState(log, slug);
  const next = {
    ...log,
    chapters: { ...log.chapters, [slug]: { ...prev, state, updatedAt: new Date().toISOString() } },
  };
  write(next);
  return next;
}

export function setRevisedWords(slug: string, words: number | null): RevisionLog {
  const log = read();
  const prev = chapterState(log, slug);
  const next = {
    ...log,
    chapters: {
      ...log.chapters,
      [slug]: { ...prev, revisedWords: words, updatedAt: new Date().toISOString() },
    },
  };
  write(next);
  return next;
}

export function addNote(slug: string, note: Omit<Note, "id" | "at">): RevisionLog {
  const log = read();
  const prev = chapterState(log, slug);
  const entry: Note = { ...note, id: crypto.randomUUID(), at: new Date().toISOString() };
  const next = {
    ...log,
    chapters: {
      ...log.chapters,
      [slug]: { ...prev, notes: [entry, ...prev.notes], updatedAt: entry.at },
    },
  };
  write(next);
  return next;
}

export function removeNote(slug: string, noteId: string): RevisionLog {
  const log = read();
  const prev = chapterState(log, slug);
  const next = {
    ...log,
    chapters: {
      ...log.chapters,
      [slug]: {
        ...prev,
        notes: prev.notes.filter((n) => n.id !== noteId),
        updatedAt: new Date().toISOString(),
      },
    },
  };
  write(next);
  return next;
}

export type Progress = {
  counts: Record<StateId, number>;
  total: number;
  done: number;
  pct: number;
  baselineWords: number;
  revisedWords: number;
  /** Only over chapters that have a recorded revised count — otherwise the number lies. */
  measuredBaseline: number;
  deltaPct: number | null;
  notes: number;
};

export function progress(log: RevisionLog, chapters: { slug: string; words: number }[]): Progress {
  const counts: Record<StateId, number> = { untouched: 0, marked: 0, revised: 0, approved: 0 };
  let baselineWords = 0;
  let revisedWords = 0;
  let measuredBaseline = 0;
  let notes = 0;

  for (const c of chapters) {
    const s = chapterState(log, c.slug);
    counts[s.state] += 1;
    baselineWords += c.words;
    notes += s.notes.length;
    if (typeof s.revisedWords === "number") {
      revisedWords += s.revisedWords;
      measuredBaseline += c.words;
    }
  }

  const total = chapters.length;
  const done = counts.approved;
  return {
    counts,
    total,
    done,
    pct: total ? Math.round((done / total) * 100) : 0,
    baselineWords,
    revisedWords,
    measuredBaseline,
    deltaPct: measuredBaseline
      ? ((revisedWords - measuredBaseline) / measuredBaseline) * 100
      : null,
    notes,
  };
}

/** Markdown, so a revision pass can be read, diffed, and committed like anything else. */
export function toMarkdown(
  log: RevisionLog,
  chapters: { slug: string; name: string; subtitle: string; words: number }[],
): string {
  const p = progress(log, chapters);
  const lines: string[] = [
    "# Revision pass — Stone of Matter",
    "",
    `Exported ${new Date().toISOString().slice(0, 10)}.`,
    "",
    `- ${p.done}/${p.total} chapters approved (${p.pct}%)`,
    `- ${p.notes} notes`,
    p.deltaPct === null
      ? "- Length delta: not yet measured"
      : `- Length delta over measured chapters: ${p.deltaPct.toFixed(1)}% (target −15% to −25%)`,
    "",
  ];

  for (const c of chapters) {
    const s = chapterState(log, c.slug);
    if (s.state === "untouched" && s.notes.length === 0) continue;
    lines.push(`## ${c.name}${c.subtitle ? ` — ${c.subtitle}` : ""}`);
    lines.push("");
    lines.push(
      `**${s.state}** · ${c.words.toLocaleString()} words baseline` +
        (s.revisedWords != null ? ` → ${s.revisedWords.toLocaleString()} revised` : ""),
    );
    lines.push("");
    for (const n of s.notes) {
      const where = n.block === null ? "chapter" : `¶${n.block + 1}`;
      const levers = n.levers.length ? ` _(${n.levers.join(", ")})_` : "";
      lines.push(`- **${where}**${levers} — ${n.text}`);
    }
    if (s.notes.length) lines.push("");
  }

  return lines.join("\n");
}

export function clearAll(): RevisionLog {
  if (typeof localStorage !== "undefined") localStorage.removeItem(KEY);
  return EMPTY;
}
