// Single mutable store with subscription, autosave, and undo history.
//
// Views never mutate project objects directly; they call `update()` with a
// recipe that receives a draft clone. That gives us undo for free and a single
// place to stamp `updatedAt` and schedule a save.

import { KEYS, readJSON, writeJSON, isDurable, usageBytes } from './storage.js';
import { normalizeProject, makeProject, assignPovColors } from './model.js';
import { deepClone, debounce } from './util.js';

const HISTORY_LIMIT = 60;

const listeners = new Set();
const past = [];
const future = [];

const state = {
  projects: [],
  activeId: null,
  prefs: {
    theme: 'system',
    direction: 'down', // 'down' = construct, 'up' = distill
    lastView: 'dashboard',
    showGrain: true,
  },
  saveError: null,
  durable: isDurable,
};

/* ------------------------------------------------------------------ */
/* Load / save                                                         */
/* ------------------------------------------------------------------ */

export function load() {
  const rawProjects = readJSON(KEYS.projects, []);
  state.projects = (Array.isArray(rawProjects) ? rawProjects : [])
    .map(normalizeProject)
    .map(assignPovColors);
  state.prefs = { ...state.prefs, ...(readJSON(KEYS.prefs, {}) || {}) };

  const savedId = readJSON(KEYS.activeId, null);
  state.activeId = state.projects.some((p) => p.id === savedId)
    ? savedId
    : state.projects[0]?.id ?? null;

  return state;
}

function persistNow() {
  const res = writeJSON(KEYS.projects, state.projects);
  writeJSON(KEYS.activeId, state.activeId);
  writeJSON(KEYS.prefs, state.prefs);
  state.saveError = res.ok
    ? null
    : res.quota
      ? 'Storage is full. Export a project and delete it here to free space.'
      : 'Could not save to this browser’s storage.';
  return res;
}

const persist = debounce(() => {
  persistNow();
  emit();
}, 400);

export function flush() {
  persist.cancel();
  persistNow();
}

/* ------------------------------------------------------------------ */
/* Subscription                                                        */
/* ------------------------------------------------------------------ */

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  for (const fn of [...listeners]) fn(state);
}

export function getState() {
  return state;
}

export function activeProject() {
  return state.projects.find((p) => p.id === state.activeId) || null;
}

export function projectById(id) {
  return state.projects.find((p) => p.id === id) || null;
}

/* ------------------------------------------------------------------ */
/* Mutation                                                            */
/* ------------------------------------------------------------------ */

function snapshot() {
  return deepClone(state.projects);
}

function pushHistory() {
  past.push(snapshot());
  if (past.length > HISTORY_LIMIT) past.shift();
  future.length = 0;
}

/**
 * Mutate the active project.
 * @param {(draft: object) => void} recipe
 * @param {{history?: boolean, silent?: boolean}} [opts]
 */
export function update(recipe, opts = {}) {
  const project = activeProject();
  if (!project) return null;
  if (opts.history !== false) pushHistory();

  const draft = deepClone(project);
  recipe(draft);
  draft.updatedAt = Date.now();
  const normalized = assignPovColors(normalizeProject(draft));

  const idx = state.projects.findIndex((p) => p.id === project.id);
  state.projects[idx] = normalized;

  persist();
  if (!opts.silent) emit();
  return normalized;
}

/** Mutate top-level app state (prefs, selection) without touching projects. */
export function setPrefs(patch) {
  state.prefs = { ...state.prefs, ...patch };
  persist();
  emit();
}

export function createProject(overrides = {}) {
  pushHistory();
  const project = assignPovColors(normalizeProject(makeProject(overrides)));
  state.projects.unshift(project);
  state.activeId = project.id;
  persist();
  emit();
  return project;
}

export function importProject(raw, { activate = true } = {}) {
  pushHistory();
  const project = assignPovColors(normalizeProject(raw));
  // Never collide with an existing id.
  if (state.projects.some((p) => p.id === project.id)) {
    project.id = `${project.id}_${Math.random().toString(36).slice(2, 6)}`;
  }
  state.projects.unshift(project);
  if (activate) state.activeId = project.id;
  persist();
  emit();
  return project;
}

export function deleteProject(id) {
  pushHistory();
  state.projects = state.projects.filter((p) => p.id !== id);
  if (state.activeId === id) state.activeId = state.projects[0]?.id ?? null;
  persist();
  emit();
}

export function setActive(id) {
  if (!state.projects.some((p) => p.id === id)) return;
  state.activeId = id;
  persist();
  emit();
}

export function duplicateProject(id, titleSuffix = ' (copy)') {
  const source = projectById(id);
  if (!source) return null;
  const copy = deepClone(source);
  copy.id = undefined;
  copy.title = `${source.title}${titleSuffix}`;
  copy.createdAt = Date.now();
  return importProject({ ...copy, id: undefined });
}

/* ------------------------------------------------------------------ */
/* Undo / redo                                                         */
/* ------------------------------------------------------------------ */

export function canUndo() { return past.length > 0; }
export function canRedo() { return future.length > 0; }

export function undo() {
  if (!past.length) return false;
  future.push(snapshot());
  state.projects = past.pop();
  if (!state.projects.some((p) => p.id === state.activeId)) {
    state.activeId = state.projects[0]?.id ?? null;
  }
  persist();
  emit();
  return true;
}

export function redo() {
  if (!future.length) return false;
  past.push(snapshot());
  state.projects = future.pop();
  if (!state.projects.some((p) => p.id === state.activeId)) {
    state.activeId = state.projects[0]?.id ?? null;
  }
  persist();
  emit();
  return true;
}

export function storageUsage() {
  return usageBytes();
}
