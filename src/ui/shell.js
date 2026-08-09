// Application chrome: the rail, the topbar, the command palette, and the
// keyboard map. Views are mounted into <main>.

import { h, icon, clear, mount } from './dom.js';
import { navigate, currentRoute } from './router.js';
import { openModal, closeModal, isModalOpen, toast } from './feedback.js';
import { overallProgress } from '../methods/snowflake.js';
import { coverage } from '../methods/distill.js';
import { exportProject } from '../core/exporters.js';
import { importFromFile } from './views/library.js';
import { relativeTime } from '../core/util.js';
import * as store from '../core/store.js';

const NAV = [
  { id: 'dashboard', label: 'Overview', icon: 'home', group: 'both' },
  { id: 'snowflake', label: 'Snowflake', icon: 'snowflake', group: 'down' },
  { id: 'distill', label: 'Distillation', icon: 'scissors', group: 'up' },
  { id: 'characters', label: 'Characters', icon: 'users', group: 'both' },
  { id: 'scenes', label: 'Scenes', icon: 'layers', group: 'both' },
  { id: 'analysis', label: 'Structure', icon: 'activity', group: 'both' },
  { id: 'forge', label: 'Forge', icon: 'flask', group: 'both' },
  { id: 'guide', label: 'The methods', icon: 'book', group: 'both' },
  { id: 'library', label: 'Library', icon: 'copy', group: 'both' },
];

let mainEl = null;

export function buildShell(root) {
  clear(root);
  root.removeAttribute('aria-busy');

  const rail = h('nav.rail', { 'aria-label': 'Primary' });
  const topbar = h('header.topbar');
  mainEl = h('main#main', { tabindex: '-1' });

  root.appendChild(rail);
  root.appendChild(h('div.main-col', null, topbar, mainEl));

  return { rail, topbar, main: mainEl };
}

/* ------------------------------------------------------------------ */
/* Rail                                                                */
/* ------------------------------------------------------------------ */

export function renderRail(rail, state) {
  const project = store.activeProject();
  const route = currentRoute();
  const direction = state.prefs.direction;

  const counts = {
    characters: project?.characters.length ?? 0,
    scenes: project?.scenes.length ?? 0,
  };

  const primary = NAV.filter((n) => n.group === 'both' || n.group === direction);
  const secondary = NAV.filter((n) => n.group !== 'both' && n.group !== direction);

  const link = (item) => h('a.nav-link', {
    href: `#/${item.id}`,
    'aria-current': route.name === item.id ? 'page' : null,
  },
  icon(item.icon),
  h('span', null, item.label),
  counts[item.id] ? h('span.nav-count', null, String(counts[item.id])) : null);

  clear(rail);
  rail.appendChild(h('a.brand', { href: '#/dashboard' },
    h('span.brand-mark', { 'aria-hidden': 'true' }, '❄'),
    h('span.brand-text', null,
      h('span.brand-title', null, 'Litiguh'),
      h('span.brand-sub', null, 'Story studio'))));

  rail.appendChild(h('div.rail-section', null,
    h('span.rail-heading', null, direction === 'up' ? 'Taking apart' : 'Building'),
    primary.map(link)));

  if (secondary.length) {
    rail.appendChild(h('div.rail-section', null,
      h('span.rail-heading', null, 'Other direction'),
      secondary.map(link)));
  }

  rail.appendChild(h('div.rail-foot', null,
    h('div.direction-toggle', { role: 'group', 'aria-label': 'Working direction' },
      h('button', {
        type: 'button',
        'aria-pressed': String(direction === 'down'),
        onclick: () => store.setPrefs({ direction: 'down' }),
        title: 'Snowflake: abstract to concrete',
      }, '↓ Build'),
      h('button', {
        type: 'button',
        'aria-pressed': String(direction === 'up'),
        onclick: () => store.setPrefs({ direction: 'up' }),
        title: 'Fractal Distillation: concrete to abstract',
      }, '↑ Distil')),
    project ? h('p.tiny.faint', null, `Saved ${relativeTime(project.updatedAt)}`) : null,
    h('div.row', null,
      h('button.btn.btn--ghost.btn--sm', {
        onclick: toggleTheme,
        'aria-label': 'Switch theme',
        title: 'Switch theme',
      }, icon(document.documentElement.dataset.theme === 'light' ? 'moon' : 'sun')),
      h('button.btn.btn--ghost.btn--sm', {
        onclick: () => { store.undo() ? toast('Undone') : toast('Nothing to undo'); },
        'aria-label': 'Undo',
        title: 'Undo (⌘Z)',
      }, icon('undo')),
      h('button.btn.btn--ghost.btn--sm', {
        onclick: () => { store.redo() ? toast('Redone') : toast('Nothing to redo'); },
        'aria-label': 'Redo',
        title: 'Redo (⇧⌘Z)',
      }, icon('redo')))));
}

/* ------------------------------------------------------------------ */
/* Topbar                                                              */
/* ------------------------------------------------------------------ */

export function renderTopbar(topbar, state) {
  const project = store.activeProject();
  const route = currentRoute();
  const label = NAV.find((n) => n.id === route.name)?.label || 'Overview';

  const sub = project
    ? state.prefs.direction === 'up'
      ? `${Math.round((Object.values(coverage(project)).reduce((a, b) => a + b, 0) / 8) * 100)}% distilled`
      : `${overallProgress(project).percent}% of the ladder`
    : 'no project open';

  clear(topbar);
  topbar.appendChild(h('div.crumbs.grow', null,
    h('span.crumbs-title', null, project ? project.title : 'Legend of Litiguh'),
    h('span.crumbs-sub', null, `· ${label} · ${sub}`)));

  topbar.appendChild(h('button.omni', {
    onclick: openPalette,
    'aria-label': 'Open command palette',
  }, icon('search'), h('span', null, 'Jump to…'), h('kbd', null, modKeyLabel() + 'K')));

  if (project) {
    topbar.appendChild(h('button.btn.btn--sm', {
      onclick: () => { exportProject(project, 'md'); toast('Story bible downloaded', { kind: 'success' }); },
    }, icon('download'), 'Export'));
  }
}

/* ------------------------------------------------------------------ */
/* Command palette                                                     */
/* ------------------------------------------------------------------ */

function buildCommands() {
  const project = store.activeProject();
  const cmds = [];

  for (const item of NAV) {
    cmds.push({
      id: `go:${item.id}`,
      label: item.label,
      group: 'Go to',
      run: () => navigate(item.id),
    });
  }

  cmds.push(
    { id: 'new', label: 'New project', group: 'Project', run: () => { store.createProject(); navigate('snowflake'); } },
    { id: 'import', label: 'Import a project file', group: 'Project', run: importFromFile },
    { id: 'theme', label: 'Switch theme', group: 'App', run: toggleTheme },
    { id: 'undo', label: 'Undo', group: 'App', run: () => store.undo() },
    { id: 'redo', label: 'Redo', group: 'App', run: () => store.redo() },
  );

  if (project) {
    cmds.push(
      { id: 'export-md', label: 'Export story bible (Markdown)', group: 'Export', run: () => exportProject(project, 'md') },
      { id: 'export-csv', label: 'Export scene list (CSV)', group: 'Export', run: () => exportProject(project, 'csv') },
      { id: 'export-report', label: 'Export structure report', group: 'Export', run: () => exportProject(project, 'report') },
      { id: 'export-json', label: 'Export project file (JSON)', group: 'Export', run: () => exportProject(project, 'json') },
    );
    for (const scene of project.scenes.slice(0, 300)) {
      cmds.push({
        id: `scene:${scene.id}`,
        label: scene.title || 'Untitled scene',
        group: 'Scene',
        run: () => navigate('scenes', scene.id),
      });
    }
    for (const c of project.characters) {
      cmds.push({
        id: `chr:${c.id}`,
        label: c.name || 'Unnamed character',
        group: 'Character',
        run: () => navigate('characters', c.id),
      });
    }
  }

  for (const p of store.getState().projects) {
    if (p.id === project?.id) continue;
    cmds.push({
      id: `open:${p.id}`,
      label: p.title,
      group: 'Open project',
      run: () => { store.setActive(p.id); navigate('dashboard'); },
    });
  }

  return cmds;
}

/** Subsequence match, so "scn3" finds "Scene 3". */
function fuzzyScore(query, text) {
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  if (!q) return 1;
  if (t.startsWith(q)) return 1000;
  if (t.includes(q)) return 500 - t.indexOf(q);
  let qi = 0;
  let score = 0;
  for (let i = 0; i < t.length && qi < q.length; i += 1) {
    if (t[i] === q[qi]) {
      score += 10 - Math.min(9, i - qi);
      qi += 1;
    }
  }
  return qi === q.length ? score : -1;
}

export function openPalette() {
  if (isModalOpen()) closeModal();
  const commands = buildCommands();
  let active = 0;
  let filtered = commands.slice(0, 12);

  openModal((close) => {
    const list = h('ul.palette-list', { role: 'listbox' });

    const paint = () => {
      clear(list);
      filtered.forEach((cmd, i) => {
        list.appendChild(h('li', null,
          h('button.palette-item', {
            type: 'button',
            role: 'option',
            'aria-selected': String(i === active),
            dataset: { active: String(i === active) },
            onmouseenter: () => { active = i; paint(); },
            onclick: () => { close(); cmd.run(); },
          },
          h('span', null, cmd.label),
          h('span.palette-group', null, cmd.group))));
      });
      if (!filtered.length) {
        list.appendChild(h('li', null, h('p.palette-item.faint', null, 'Nothing matches.')));
      }
    };

    const search = (value) => {
      filtered = commands
        .map((cmd) => ({ cmd, score: Math.max(fuzzyScore(value, cmd.label), fuzzyScore(value, `${cmd.group} ${cmd.label}`) - 50) }))
        .filter((r) => r.score >= 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 12)
        .map((r) => r.cmd);
      active = 0;
      paint();
    };

    const input = h('input.palette-input', {
      type: 'text',
      placeholder: 'Jump to a view, scene, character, or export…',
      'aria-label': 'Command palette',
      oninput: (e) => search(e.target.value),
      onkeydown: (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          active = Math.min(active + 1, filtered.length - 1);
          paint();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          active = Math.max(active - 1, 0);
          paint();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const cmd = filtered[active];
          if (cmd) {
            close();
            cmd.run();
          }
        }
      },
    });

    paint();
    return h('div.modal', null, input, list);
  });
}

/* ------------------------------------------------------------------ */
/* Theme & keyboard                                                    */
/* ------------------------------------------------------------------ */

export function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
  else delete root.dataset.theme;
}

function toggleTheme() {
  const current = store.getState().prefs.theme;
  const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const order = ['system', 'light', 'dark'];
  const next = order[(order.indexOf(current) + 1) % order.length];
  store.setPrefs({ theme: next });
  applyTheme(next);
  toast(`Theme: ${next}${next === 'system' ? ` (${systemDark ? 'dark' : 'light'})` : ''}`);
}

function modKeyLabel() {
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  return mac ? '⌘' : 'Ctrl+';
}

export function installKeyboard() {
  window.addEventListener('keydown', (e) => {
    const mod = e.metaKey || e.ctrlKey;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '');

    if (mod && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openPalette();
      return;
    }
    if (mod && e.key.toLowerCase() === 'z') {
      if (typing) return; // let the field handle its own undo
      e.preventDefault();
      if (e.shiftKey) store.redo();
      else store.undo();
      return;
    }
    if (mod && e.key.toLowerCase() === 's') {
      e.preventDefault();
      store.flush();
      toast('Saved to this browser', { kind: 'success' });
      return;
    }
    if (e.key === '/' && !typing && !isModalOpen()) {
      e.preventDefault();
      openPalette();
    }
  });
}

export function mountView(node) {
  if (!mainEl) return;
  mount(mainEl, node);
  mainEl.scrollTop = 0;
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}
