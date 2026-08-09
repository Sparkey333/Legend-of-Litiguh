// Small shared helpers. No dependencies, importable from Node for tests.

export function uid(prefix = 'id') {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}${rand}`;
}

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function pct(part, whole) {
  if (!whole) return 0;
  return clamp(Math.round((part / whole) * 100), 0, 100);
}

/** Words in a chunk of prose. Hyphens and apostrophes stay inside a word. */
export function countWords(text) {
  if (!text) return 0;
  const matches = String(text).trim().match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu);
  return matches ? matches.length : 0;
}

/** Sentences, split on terminal punctuation but tolerant of common abbreviations. */
export function splitSentences(text) {
  if (!text) return [];
  const guarded = String(text)
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|St|Sgt|Lt|Capt|vs|etc|e\.g|i\.e)\./gi, '$1<%DOT%>')
    .replace(/\b([A-Z])\./g, '$1<%DOT%>');
  return guarded
    .split(/(?<=[.!?…])["'”’)\]]*\s+/)
    .map((s) => s.replace(/<%DOT%>/g, '.').trim())
    .filter(Boolean);
}

export function truncate(text, max = 120) {
  const s = String(text ?? '').trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1).trimEnd()}…`;
}

/**
 * First sentence, or the first line when the text has no sentence break —
 * unterminated prose (a heading, a fragment) should not swallow the rest.
 */
export function firstSentence(text, max = 160) {
  const [first] = splitSentences(text);
  const candidate = first || String(text ?? '');
  return truncate(candidate.split('\n')[0] || '', max);
}

export function titleCase(str) {
  return String(str ?? '')
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

export function slugify(str) {
  return String(str ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'untitled';
}

export function formatNumber(n) {
  return new Intl.NumberFormat(undefined).format(Math.round(n || 0));
}

export function formatWords(n) {
  const v = Math.round(n || 0);
  if (v >= 1000) return `${(v / 1000).toFixed(v >= 10000 ? 0 : 1).replace(/\.0$/, '')}k`;
  return String(v);
}

export function formatDate(ts) {
  if (!ts) return '—';
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(ts));
  } catch {
    return '—';
  }
}

export function relativeTime(ts, now = Date.now()) {
  if (!ts) return 'never';
  const diff = now - ts;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(ts);
}

export function deepClone(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

export function debounce(fn, wait = 250) {
  let timer = null;
  const wrapped = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  wrapped.cancel = () => clearTimeout(timer);
  wrapped.flush = (...args) => {
    clearTimeout(timer);
    fn(...args);
  };
  return wrapped;
}

/** Deterministic 32-bit hash — used to seed reproducible generators. */
export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Mulberry32 — tiny seeded PRNG so alt-novel generation is reproducible. */
export function seededRandom(seed) {
  let a = typeof seed === 'string' ? hashString(seed) : seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom(list, rnd) {
  if (!list.length) return undefined;
  return list[Math.floor(rnd() * list.length) % list.length];
}

export function groupBy(items, keyFn) {
  const map = new Map();
  for (const item of items) {
    const key = keyFn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
}

export function sum(items, fn = (x) => x) {
  return items.reduce((acc, item) => acc + (Number(fn(item)) || 0), 0);
}

export function mean(items, fn = (x) => x) {
  if (!items.length) return 0;
  return sum(items, fn) / items.length;
}

export function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function stdev(values) {
  if (values.length < 2) return 0;
  const m = mean(values);
  return Math.sqrt(sum(values, (v) => (v - m) ** 2) / (values.length - 1));
}

/** Non-empty after trimming. */
export function filled(value) {
  return typeof value === 'string' ? value.trim().length > 0 : Boolean(value);
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
