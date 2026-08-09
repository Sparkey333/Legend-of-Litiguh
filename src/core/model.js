// Project schema, factories, and migrations.
// Every persisted object flows through `normalizeProject` so older saves keep
// opening after the schema grows.

import { uid, countWords, filled } from './util.js';

export const SCHEMA_VERSION = 3;

export const CHARACTER_ROLES = [
  { id: 'protagonist', label: 'Protagonist', weight: 3 },
  { id: 'antagonist', label: 'Antagonist', weight: 3 },
  { id: 'major', label: 'Major', weight: 2 },
  { id: 'minor', label: 'Minor', weight: 1 },
];

export const SCENE_STATUSES = ['planned', 'drafted', 'revised', 'final'];

/** Story Grid style value pairs — the axis a scene turns on. */
export const VALUE_AXES = [
  { id: 'life-death', label: 'Life / Death', pos: 'Life', neg: 'Death', genre: 'Action, Thriller, Horror' },
  { id: 'love-hate', label: 'Love / Hate', pos: 'Love', neg: 'Hate', genre: 'Love story' },
  { id: 'truth-lie', label: 'Truth / Lie', pos: 'Truth', neg: 'Lie', genre: 'Mystery, Crime' },
  { id: 'justice-tyranny', label: 'Justice / Tyranny', pos: 'Justice', neg: 'Tyranny', genre: 'Crime, Western' },
  { id: 'freedom-bondage', label: 'Freedom / Bondage', pos: 'Freedom', neg: 'Bondage', genre: 'Adventure, War' },
  { id: 'hope-despair', label: 'Hope / Despair', pos: 'Hope', neg: 'Despair', genre: 'Drama, Literary' },
  { id: 'belonging-exile', label: 'Belonging / Exile', pos: 'Belonging', neg: 'Exile', genre: 'Coming of age' },
  { id: 'power-impotence', label: 'Power / Impotence', pos: 'Power', neg: 'Impotence', genre: 'Political, Epic' },
  { id: 'meaning-absurdity', label: 'Meaning / Absurdity', pos: 'Meaning', neg: 'Absurdity', genre: 'Literary' },
  { id: 'maturity-naivety', label: 'Maturity / Naivety', pos: 'Maturity', neg: 'Naivety', genre: 'Worldview' },
];

export const POV_COLORS = [
  'var(--gold-500)',
  'var(--indigo-500)',
  'var(--jade-500)',
  'var(--ember-500)',
  'var(--plum-500)',
  'var(--garnet-500)',
];

export function makeCharacter(overrides = {}) {
  return {
    id: uid('chr'),
    name: '',
    role: 'major',
    color: POV_COLORS[0],
    // Snowflake step 3
    storyline: '',
    motivation: '',
    goal: '',
    conflict: '',
    epiphany: '',
    arc: '',
    // Snowflake step 5
    synopsis: '',
    // Snowflake step 7
    bible: {
      age: '',
      appearance: '',
      backstory: '',
      voice: '',
      wound: '',
      lie: '',
      truth: '',
      ties: '',
      notes: '',
    },
    ...overrides,
  };
}

export function makeScene(overrides = {}) {
  return {
    id: uid('scn'),
    title: '',
    chapter: '',
    povId: '',
    place: '',
    time: '',
    summary: '',
    // Scene mechanics
    goal: '',
    conflict: '',
    turn: '',
    outcome: '',
    valueAxis: '',
    chargeIn: '+',
    chargeOut: '-',
    // Snowflake step 9
    narrative: '',
    // Text, when the scene came out of a manuscript
    text: '',
    wordsEst: 0,
    status: 'planned',
    tags: [],
    ...overrides,
  };
}

export function makeProject(overrides = {}) {
  const now = Date.now();
  return {
    id: uid('prj'),
    schemaVersion: SCHEMA_VERSION,
    title: 'Untitled Novel',
    author: '',
    genre: '',
    targetWords: 90000,
    createdAt: now,
    updatedAt: now,
    /** 'construct' = forward Snowflake, 'distill' = Fractal Distillation. */
    origin: 'construct',
    provenance: null,
    snowflake: {
      logline: '',
      paragraph: { setup: '', disaster1: '', disaster2: '', disaster3: '', ending: '' },
      onePage: ['', '', '', '', ''],
      fourPage: ['', '', '', ''],
      draftNotes: '',
    },
    characters: [],
    scenes: [],
    manuscript: { raw: '', importedAt: null, sourceName: '' },
    notes: '',
    ...overrides,
  };
}

/* ------------------------------------------------------------------ */
/* Normalisation & migration                                           */
/* ------------------------------------------------------------------ */

function normalizeCharacter(raw) {
  const base = makeCharacter();
  const c = { ...base, ...(raw || {}) };
  c.id = raw?.id || base.id;
  c.bible = { ...base.bible, ...(raw?.bible || {}) };
  if (!CHARACTER_ROLES.some((r) => r.id === c.role)) c.role = 'major';
  return c;
}

function normalizeScene(raw, index) {
  const base = makeScene();
  const s = { ...base, ...(raw || {}) };
  s.id = raw?.id || base.id;
  s.tags = Array.isArray(raw?.tags) ? raw.tags.filter((t) => typeof t === 'string') : [];
  s.chargeIn = raw?.chargeIn === '-' ? '-' : '+';
  s.chargeOut = raw?.chargeOut === '+' ? '+' : '-';
  if (!SCENE_STATUSES.includes(s.status)) s.status = 'planned';
  const textWords = countWords(s.text);
  s.wordsEst = Number(raw?.wordsEst) || textWords || 0;
  if (!filled(s.title)) s.title = `Scene ${index + 1}`;
  return s;
}

export function normalizeProject(raw) {
  const base = makeProject();
  if (!raw || typeof raw !== 'object') return base;

  const p = { ...base, ...raw };
  p.id = raw.id || base.id;
  p.snowflake = {
    ...base.snowflake,
    ...(raw.snowflake || {}),
    paragraph: { ...base.snowflake.paragraph, ...(raw.snowflake?.paragraph || {}) },
  };
  // Fixed-length ladders; pad or trim so views never index out of range.
  p.snowflake.onePage = padArray(raw.snowflake?.onePage, 5);
  p.snowflake.fourPage = padArray(raw.snowflake?.fourPage, 4);

  p.characters = (Array.isArray(raw.characters) ? raw.characters : []).map(normalizeCharacter);
  p.scenes = (Array.isArray(raw.scenes) ? raw.scenes : []).map(normalizeScene);
  p.manuscript = { ...base.manuscript, ...(raw.manuscript || {}) };
  p.origin = raw.origin === 'distill' ? 'distill' : 'construct';
  p.targetWords = Number(raw.targetWords) > 0 ? Number(raw.targetWords) : base.targetWords;
  p.createdAt = Number(raw.createdAt) || base.createdAt;
  p.updatedAt = Number(raw.updatedAt) || p.createdAt;
  p.schemaVersion = SCHEMA_VERSION;

  // Drop POV references to characters that no longer exist.
  const charIds = new Set(p.characters.map((c) => c.id));
  for (const scene of p.scenes) {
    if (scene.povId && !charIds.has(scene.povId)) scene.povId = '';
  }
  return p;
}

function padArray(value, length) {
  const arr = Array.isArray(value) ? value.slice(0, length) : [];
  while (arr.length < length) arr.push('');
  return arr.map((v) => (typeof v === 'string' ? v : ''));
}

/* ------------------------------------------------------------------ */
/* Derived values                                                      */
/* ------------------------------------------------------------------ */

export function characterById(project, id) {
  return project.characters.find((c) => c.id === id) || null;
}

export function povColor(project, povId) {
  const idx = project.characters.findIndex((c) => c.id === povId);
  if (idx < 0) return 'var(--line-strong)';
  return project.characters[idx].color || POV_COLORS[idx % POV_COLORS.length];
}

export function projectWordCount(project) {
  return project.scenes.reduce((acc, s) => acc + (countWords(s.text) || s.wordsEst || 0), 0);
}

export function paragraphSentences(project) {
  const p = project.snowflake.paragraph;
  return [p.setup, p.disaster1, p.disaster2, p.disaster3, p.ending];
}

export function assignPovColors(project) {
  project.characters.forEach((c, i) => {
    if (!c.color) c.color = POV_COLORS[i % POV_COLORS.length];
  });
  return project;
}
