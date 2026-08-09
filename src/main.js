// Entry point. Wires the store to the router to the shell.

import * as store from './core/store.js';
import { defineRoute, setNotFound, setNavigateHook, start, currentRoute, navigate } from './ui/router.js';
import { buildShell, renderRail, renderTopbar, mountView, applyTheme, installKeyboard } from './ui/shell.js';
import { clearLiveHook } from './ui/live.js';
import { h, empty } from './ui/dom.js';
import { toast } from './ui/feedback.js';

import { dashboardView } from './ui/views/dashboard.js';
import { snowflakeView } from './ui/views/snowflake.js';
import { charactersView } from './ui/views/characters.js';
import { scenesView } from './ui/views/scenes.js';
import { distillView } from './ui/views/distill.js';
import { analysisView } from './ui/views/analysis.js';
import { forgeView } from './ui/views/forge.js';
import { libraryView } from './ui/views/library.js';
import { guideView } from './ui/views/guide.js';

const VIEWS = {
  dashboard: dashboardView,
  snowflake: snowflakeView,
  characters: charactersView,
  scenes: scenesView,
  distill: distillView,
  analysis: analysisView,
  forge: forgeView,
  library: libraryView,
  guide: guideView,
};

let shell = null;
let rendering = false;

function renderCurrent() {
  if (!shell || rendering) return;
  rendering = true;
  try {
    const state = store.getState();
    const project = store.activeProject();
    const route = currentRoute();
    const view = VIEWS[route.name] || VIEWS.dashboard;

    clearLiveHook();
    renderRail(shell.rail, state);
    renderTopbar(shell.topbar, state);

    let node;
    try {
      node = view({ project, state, param: route.param });
    } catch (err) {
      console.error(`View "${route.name}" failed to render`, err);
      node = errorView(route.name, err);
    }
    mountView(node);
    document.title = project
      ? `${project.title} — Legend of Litiguh`
      : 'Legend of Litiguh — Snowflake & Fractal Distillation Studio';
  } finally {
    rendering = false;
  }
}

function errorView(name, err) {
  return h('div.view', null,
    empty('⚠', `The ${name} view could not render`,
      'This is a bug. The rest of the app still works, and your project is saved.',
      h('div.row', null,
        h('button.btn.btn--primary', { onclick: () => navigate('dashboard') }, 'Back to overview'),
        h('button.btn', { onclick: () => window.location.reload() }, 'Reload'))),
    h('pre.card.tiny.mono', { style: { whiteSpace: 'pre-wrap', overflowX: 'auto' } },
      String(err?.stack || err)));
}

function boot() {
  const root = document.getElementById('app');
  if (!root) return;

  const state = store.load();
  applyTheme(state.prefs.theme);

  // Follow the system when the user has not pinned a theme.
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    if (store.getState().prefs.theme === 'system') applyTheme('system');
  });

  shell = buildShell(root);
  installKeyboard();

  for (const name of Object.keys(VIEWS)) defineRoute(name, VIEWS[name]);
  setNotFound(VIEWS.dashboard);
  setNavigateHook(() => renderCurrent());

  store.subscribe(() => renderCurrent());

  // Persist before the tab goes away — the debounced save may still be pending.
  window.addEventListener('beforeunload', () => store.flush());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') store.flush();
  });

  window.addEventListener('error', (e) => {
    console.error(e.error || e.message);
  });

  start();

  if (!state.projects.length && !window.location.hash) {
    navigate('dashboard');
  }
  if (!state.durable) {
    toast('This browser is not saving data — export before you close the tab.', { kind: 'error', duration: 8000 });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
