// localStorage persistence with a safe in-memory fallback (private-mode,
// file:// with storage disabled, quota exhausted, …). The app must never
// crash because a browser refused to persist.

const NS = 'litiguh';
export const KEYS = {
  projects: `${NS}:projects`,
  activeId: `${NS}:active`,
  prefs: `${NS}:prefs`,
};

function makeMemoryBackend() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function detectBackend() {
  try {
    if (typeof localStorage === 'undefined') return { backend: makeMemoryBackend(), durable: false };
    const probe = `${NS}:probe`;
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return { backend: localStorage, durable: true };
  } catch {
    return { backend: makeMemoryBackend(), durable: false };
  }
}

const detected = detectBackend();
let backend = detected.backend;
export const isDurable = detected.durable;

/** Test seam — swap in a fake backend. */
export function _setBackend(next) {
  backend = next || makeMemoryBackend();
}

export function readJSON(key, fallback) {
  try {
    const raw = backend.getItem(key);
    if (raw == null) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    backend.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    const quota = err && (err.name === 'QuotaExceededError' || err.code === 22);
    return { ok: false, quota, error: err };
  }
}

export function remove(key) {
  try {
    backend.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** Rough size of everything we store, in bytes. */
export function usageBytes() {
  let total = 0;
  for (const key of Object.values(KEYS)) {
    try {
      const raw = backend.getItem(key);
      if (raw) total += raw.length * 2;
    } catch {
      /* ignore */
    }
  }
  return total;
}
