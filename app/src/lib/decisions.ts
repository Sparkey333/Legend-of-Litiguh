/**
 * Answers to the outstanding items, recorded here and written back to disk.
 *
 * The point is that an answer has to *leave the app* to be worth anything. A
 * choice sitting in localStorage is a choice nobody can act on — so every answer
 * is also written to shared/publishing/decisions.json in the content repo, which
 * is the file the next person (or agent) reads to pick the work up.
 *
 * localStorage is the working copy so the UI is instant and survives a crash;
 * the file is the artifact. They are kept in sync on every change.
 */

const KEY = "lol.decisions.v1";

export type Answer = {
  value: string;
  note?: string;
  answeredAt: string;
};

export type DecisionLog = {
  version: 1;
  answers: Record<string, Answer>;
};

const EMPTY: DecisionLog = { version: 1, answers: {} };

/** Where the file lands, relative to $HOME. Must match src-tauri/capabilities. */
export const OUT_PATH = "Legend-of-Litiguh-Content/shared/publishing/decisions.json";

export function load(): DecisionLog {
  if (typeof localStorage === "undefined") return EMPTY;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as DecisionLog;
    return parsed && typeof parsed.answers === "object" ? { ...EMPTY, ...parsed } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function persist(log: DecisionLog) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    /* quota or private mode — the UI reflects what it has and does not claim otherwise */
  }
}

export function answer(id: string, value: string, note?: string): DecisionLog {
  const log = load();
  const prev = log.answers[id];
  const next: DecisionLog = {
    ...log,
    answers: {
      ...log.answers,
      [id]: { value, note: note ?? prev?.note, answeredAt: new Date().toISOString() },
    },
  };
  persist(next);
  return next;
}

export function setNote(id: string, note: string): DecisionLog {
  const log = load();
  const prev = log.answers[id];
  if (!prev) return log;
  const next: DecisionLog = {
    ...log,
    answers: { ...log.answers, [id]: { ...prev, note } },
  };
  persist(next);
  return next;
}

export function clear(id: string): DecisionLog {
  const log = load();
  const answers = { ...log.answers };
  delete answers[id];
  const next = { ...log, answers };
  persist(next);
  return next;
}

/** The artifact: answers plus enough context to act without opening the app. */
export function toFile(
  log: DecisionLog,
  items: {
    id: string;
    question: string;
    group: string;
    options: { value: string; label: string }[];
  }[],
) {
  const answered = items
    .filter((i) => log.answers[i.id])
    .map((i) => {
      const a = log.answers[i.id];
      return {
        id: i.id,
        group: i.group,
        question: i.question,
        answer: a.value,
        answer_label: i.options.find((o) => o.value === a.value)?.label ?? a.value,
        note: a.note || undefined,
        answered_at: a.answeredAt,
      };
    })
    .sort((x, y) => x.answered_at.localeCompare(y.answered_at));

  return {
    $comment:
      "Written by the Decisions tab in the Legend of Litiguh workbench. This is the " +
      "actionable record — the questions live in shared/publishing/open-items.json. " +
      "Answering an item here is what authorises the corresponding work.",
    generated_at: new Date().toISOString(),
    answered: answered.length,
    outstanding: items.length - answered.length,
    outstanding_ids: items.filter((i) => !log.answers[i.id]).map((i) => i.id),
    decisions: answered,
  };
}

export type SaveResult = { ok: boolean; where: string; how: "file" | "download" | "clipboard" };

/**
 * Write the answers out. Inside Tauri that means a real file at a real path;
 * in a browser it falls back to a download, then the clipboard. The caller is
 * told which happened, because "saved" and "downloaded to wherever your browser
 * puts things" are not the same promise.
 */
export async function save(payload: unknown): Promise<SaveResult> {
  const json = JSON.stringify(payload, null, 2) + "\n";

  const isTauri =
    typeof window !== "undefined" && ("__TAURI_INTERNALS__" in window || "__TAURI__" in window);

  if (isTauri) {
    try {
      const [{ writeTextFile, mkdir, BaseDirectory }] = await Promise.all([
        import("@tauri-apps/plugin-fs"),
      ]);
      const dir = OUT_PATH.slice(0, OUT_PATH.lastIndexOf("/"));
      try {
        await mkdir(dir, { baseDir: BaseDirectory.Home, recursive: true });
      } catch {
        /* already there */
      }
      await writeTextFile(OUT_PATH, json, { baseDir: BaseDirectory.Home });
      return { ok: true, where: `~/${OUT_PATH}`, how: "file" };
    } catch (err) {
      console.error("write failed, falling back", err);
    }
  }

  try {
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "decisions.json";
    a.click();
    URL.revokeObjectURL(url);
    return { ok: true, where: "your downloads folder", how: "download" };
  } catch {
    await navigator.clipboard?.writeText(json);
    return { ok: true, where: "the clipboard", how: "clipboard" };
  }
}
