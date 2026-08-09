import { h, icon, textField, selectField, empty } from '../dom.js';
import { makeSlot, pingLive, setLiveHook } from '../live.js';
import { navigate } from '../router.js';
import { confirmDialog, toast } from '../feedback.js';
import { makeScene, characterById, povColor, VALUE_AXES, SCENE_STATUSES } from '../../core/model.js';
import { sceneTurn, sceneWords } from '../../methods/analysis.js';
import { countWords, filled, formatWords, truncate } from '../../core/util.js';
import * as store from '../../core/store.js';

const SCENE_FIELDS = [
  { key: 'goal', label: 'Goal', hint: 'What the POV character wants in this scene.' },
  { key: 'conflict', label: 'Conflict', hint: 'What stops them getting it.' },
  { key: 'turn', label: 'Turn', hint: 'The moment the scene changes direction.' },
  { key: 'outcome', label: 'Outcome', hint: 'Where it leaves them — usually worse, or better in a costly way.' },
];

let boardFilter = { pov: '', status: '', mode: 'board' };

export function scenesView({ project, param }) {
  if (!project) return needsProject();
  if (!project.scenes.length) return emptyState();

  const active = project.scenes.find((s) => s.id === param) || null;

  // Re-read from the store: silent updates (typing) replace the project object.
  const boardSlot = makeSlot(() => boardBody(store.activeProject() || project, active?.id));
  setLiveHook(() => boardSlot.refresh());

  return h('div.view.view--wide', null,
    h('header.view-head', null,
      h('div.row.row--between', null,
        h('div', null,
          h('span.eyebrow', null, 'Snowflake · rungs 8, 9 and 10'),
          h('h1', null, 'Scene board')),
        h('div.row', null,
          h('button.btn', { onclick: () => addScene() }, icon('plus'), 'Add scene'),
          h('button.btn', { onclick: () => navigate('analysis') }, icon('activity'), 'Diagnostics'))),
      h('p', null, 'A scene is a unit where something changes. If the charge enters and leaves the same way, it is not a scene yet.')),

    toolbar(project, () => boardSlot.refresh()),

    active
      ? h('div.with-inspector', null, boardSlot.node, h('aside.inspector', null, sceneEditor(project, active)))
      : boardSlot.node);
}

/* ------------------------------------------------------------------ */

function toolbar(project, refresh) {
  const povOptions = [
    { value: '', label: 'All POVs' },
    ...project.characters.map((c) => ({ value: c.id, label: c.name || 'Unnamed' })),
    { value: '__none', label: 'Unassigned' },
  ];

  return h('div.card', { style: { padding: 'var(--sp-3) var(--sp-4)' } },
    h('div.row.row--between', null,
      h('div.row', null,
        selectField({
          value: boardFilter.pov,
          options: povOptions,
          onChange: (v) => { boardFilter.pov = v; refresh(); },
          'aria-label': 'Filter by point of view',
        }),
        selectField({
          value: boardFilter.status,
          options: [{ value: '', label: 'All statuses' }, ...SCENE_STATUSES.map((s) => ({ value: s, label: titleCaseWord(s) }))],
          onChange: (v) => { boardFilter.status = v; refresh(); },
          'aria-label': 'Filter by status',
        })),
      h('div.direction-toggle', { style: { width: '14rem' } },
        h('button', {
          type: 'button',
          'aria-pressed': String(boardFilter.mode === 'board'),
          onclick: () => { boardFilter.mode = 'board'; refresh(); },
        }, 'Board'),
        h('button', {
          type: 'button',
          'aria-pressed': String(boardFilter.mode === 'table'),
          onclick: () => { boardFilter.mode = 'table'; refresh(); },
        }, 'Table'))));
}

function visibleScenes(project) {
  return project.scenes.filter((s) => {
    if (boardFilter.pov === '__none' && s.povId) return false;
    if (boardFilter.pov && boardFilter.pov !== '__none' && s.povId !== boardFilter.pov) return false;
    if (boardFilter.status && s.status !== boardFilter.status) return false;
    return true;
  });
}

function boardBody(project, activeId) {
  const scenes = visibleScenes(project);
  const total = scenes.reduce((a, s) => a + sceneWords(s), 0);

  const header = h('div.row.row--between', null,
    h('span.tiny.muted', null,
      `${scenes.length} of ${project.scenes.length} scenes · ${formatWords(total)} words`),
    project.scenes.length !== scenes.length
      ? h('button.btn.btn--ghost.btn--sm', {
        onclick: () => { boardFilter = { ...boardFilter, pov: '', status: '' }; pingLive(); },
      }, 'Clear filters')
      : null);

  if (!scenes.length) {
    return h('div.stack', null, header, empty('🔍', 'Nothing matches', 'Try clearing the filters.'));
  }

  return h('div.stack', null, header,
    boardFilter.mode === 'table' ? sceneTable(project, scenes) : sceneBoard(project, scenes, activeId));
}

function sceneBoard(project, scenes, activeId) {
  return h('div.board', null, scenes.map((scene) => {
    const index = project.scenes.indexOf(scene);
    const pov = scene.povId ? characterById(project, scene.povId) : null;
    const turn = sceneTurn(scene);
    return h('button.scene-card', {
      type: 'button',
      'aria-selected': String(scene.id === activeId),
      style: { '--pov-color': povColor(project, scene.povId) },
      onclick: () => navigate('scenes', scene.id),
    },
    h('div.scene-card-top', null,
      h('span.scene-no', null, String(index + 1).padStart(2, '0')),
      h('span', { class: `turn turn--${turn > 0 ? 'pos' : turn < 0 ? 'neg' : 'flat'}` },
        scene.chargeIn, turn === 0 ? ' = ' : ' → ', scene.chargeOut)),
    h('span.scene-title', null, scene.title || `Scene ${index + 1}`),
    filled(scene.summary) ? h('p.scene-summary', null, scene.summary) : h('p.scene-summary.faint', null, 'No summary yet.'),
    h('div.scene-foot', null,
      pov ? h('span.chip', { style: { color: pov.color, borderColor: pov.color } }, pov.name || 'Unnamed') : h('span.chip', null, 'No POV'),
      h('span.tiny.mono.faint', null, formatWords(sceneWords(scene)))));
  }));
}

function sceneTable(project, scenes) {
  return h('div.table-wrap', null,
    h('table.grid', null,
      h('thead', null, h('tr', null,
        h('th', null, '#'), h('th', null, 'Scene'), h('th', null, 'POV'),
        h('th', null, 'Turn'), h('th', null, 'Status'), h('th', null, 'Words'), h('th', null, 'Summary'))),
      h('tbody', null, scenes.map((scene) => {
        const index = project.scenes.indexOf(scene);
        const pov = scene.povId ? characterById(project, scene.povId) : null;
        const turn = sceneTurn(scene);
        return h('tr', {
          style: { cursor: 'pointer' },
          onclick: () => navigate('scenes', scene.id),
        },
        h('td.num', null, String(index + 1)),
        h('td', null, scene.title || '—'),
        h('td', { style: pov ? { color: pov.color } : null }, pov?.name || '—'),
        h('td', null, h('span', { class: `turn turn--${turn > 0 ? 'pos' : turn < 0 ? 'neg' : 'flat'}` },
          `${scene.chargeIn}${turn === 0 ? '=' : '→'}${scene.chargeOut}`)),
        h('td', null, titleCaseWord(scene.status)),
        h('td.num', null, String(sceneWords(scene))),
        h('td', null, truncate(scene.summary, 90) || '—'));
      }))));
}

/* ------------------------------------------------------------------ */
/* Scene editor                                                        */
/* ------------------------------------------------------------------ */

function sceneEditor(project, scene) {
  const index = project.scenes.indexOf(scene);

  const patch = (recipe, opts = { silent: true, history: false }) => {
    store.update((d) => {
      const target = d.scenes.find((x) => x.id === scene.id);
      if (target) recipe(target);
    }, opts);
    pingLive();
  };

  const chargeSlot = makeSlot(() => {
    const current = store.activeProject().scenes.find((s) => s.id === scene.id) || scene;
    const turn = sceneTurn(current);
    return h('div.stack.stack--sm', null,
      h('span.label', null, 'Value charge'),
      h('div.row', null,
        chargeToggle('In', current.chargeIn, (v) => patch((t) => { t.chargeIn = v; }, {})),
        h('span.faint', null, '→'),
        chargeToggle('Out', current.chargeOut, (v) => patch((t) => { t.chargeOut = v; }, {}))),
      turn === 0
        ? h('p.field-hint', { style: { color: 'var(--ember-500)' } }, 'Enters and leaves the same way — this scene does not turn.')
        : h('p.field-hint', null, turn > 0 ? 'Turns positive.' : 'Turns negative.'));
  });

  return h('div.stack', null,
    h('div.row.row--between', null,
      h('span.label', null, `Scene ${index + 1} of ${project.scenes.length}`),
      h('button.btn.btn--ghost.btn--sm', { onclick: () => navigate('scenes'), 'aria-label': 'Close scene' }, icon('x'))),

    textField({
      label: 'Title',
      value: scene.title,
      onInput: (v) => patch((t) => { t.title = v; }),
    }),

    h('div.grid-2', null,
      selectField({
        label: 'POV',
        value: scene.povId,
        options: [{ value: '', label: '— none —' }, ...project.characters.map((c) => ({ value: c.id, label: c.name || 'Unnamed' }))],
        onChange: (v) => patch((t) => { t.povId = v; }, {}),
      }),
      selectField({
        label: 'Status',
        value: scene.status,
        options: SCENE_STATUSES.map((s) => ({ value: s, label: titleCaseWord(s) })),
        onChange: (v) => patch((t) => { t.status = v; }, {}),
      })),

    h('div.grid-2', null,
      textField({ label: 'Chapter', value: scene.chapter, onInput: (v) => patch((t) => { t.chapter = v; }) }),
      textField({ label: 'Place', value: scene.place, onInput: (v) => patch((t) => { t.place = v; }) })),

    textField({
      label: 'Summary',
      rows: 3,
      prose: true,
      value: scene.summary,
      hint: 'One or two sentences. This is what rolls up into the synopsis.',
      onInput: (v) => patch((t) => { t.summary = v; }),
    }),

    chargeSlot.node,

    selectField({
      label: 'Value axis',
      value: scene.valueAxis,
      options: [{ value: '', label: '— unset —' }, ...VALUE_AXES.map((a) => ({ value: a.id, label: a.label }))],
      hint: 'Which value the scene turns on. Most scenes should share the book’s controlling value.',
      onChange: (v) => patch((t) => { t.valueAxis = v; }, {}),
    }),

    h('details', null,
      h('summary.label', { style: { cursor: 'pointer' } }, 'Scene mechanics'),
      h('div.stack', { style: { marginTop: 'var(--sp-3)' } }, SCENE_FIELDS.map((f) =>
        textField({
          label: f.label,
          hint: f.hint,
          rows: 2,
          prose: true,
          value: scene[f.key],
          onInput: (v) => patch((t) => { t[f.key] = v; }),
        })))),

    h('details', null,
      h('summary.label', { style: { cursor: 'pointer' } }, `Rung 9 — expansion (${countWords(scene.narrative)} words)`),
      h('div', { style: { marginTop: 'var(--sp-3)' } },
        textField({
          rows: 8,
          prose: true,
          value: scene.narrative,
          placeholder: 'Beats, the key line of dialogue, the image you are writing toward…',
          onInput: (v) => patch((t) => { t.narrative = v; }),
        }))),

    h('details', null,
      h('summary.label', { style: { cursor: 'pointer' } }, `Rung 10 — prose (${countWords(scene.text)} words)`),
      h('div', { style: { marginTop: 'var(--sp-3)' } },
        textField({
          rows: 16,
          prose: true,
          value: scene.text,
          placeholder: 'The draft itself.',
          onInput: (v) => patch((t) => { t.text = v; t.wordsEst = countWords(v); }),
        }))),

    h('div.row', null,
      h('button.btn.btn--sm', {
        disabled: index === 0,
        onclick: () => moveScene(scene.id, -1),
      }, icon('arrowUp'), 'Up'),
      h('button.btn.btn--sm', {
        disabled: index === project.scenes.length - 1,
        onclick: () => moveScene(scene.id, 1),
      }, icon('arrowDown'), 'Down'),
      h('button.btn.btn--sm', { onclick: () => duplicateScene(scene.id) }, icon('copy'), 'Duplicate')),

    h('button.btn.btn--danger.btn--sm.btn--block', {
      onclick: async () => {
        const ok = await confirmDialog({
          title: `Delete “${scene.title}”?`,
          body: 'The scene and its text go with it. Undo with ⌘Z.',
          confirmLabel: 'Delete',
          danger: true,
        });
        if (!ok) return;
        store.update((d) => { d.scenes = d.scenes.filter((s) => s.id !== scene.id); });
        toast('Scene deleted', { kind: 'success' });
        navigate('scenes');
      },
    }, icon('trash'), 'Delete scene'));
}

function chargeToggle(label, value, onChange) {
  return h('div.stack.stack--sm', { style: { flex: '1' } },
    h('span.tiny.faint', null, label),
    h('div.direction-toggle', null,
      h('button', {
        type: 'button',
        'aria-pressed': String(value === '+'),
        onclick: () => onChange('+'),
        style: value === '+' ? { color: 'var(--pos)' } : null,
      }, '+'),
      h('button', {
        type: 'button',
        'aria-pressed': String(value === '-'),
        onclick: () => onChange('-'),
        style: value === '-' ? { color: 'var(--neg)' } : null,
      }, '−')));
}

/* ------------------------------------------------------------------ */

function addScene() {
  const created = makeScene();
  store.update((d) => {
    created.title = `Scene ${d.scenes.length + 1}`;
    d.scenes.push(created);
  });
  navigate('scenes', created.id);
}

function moveScene(id, delta) {
  store.update((d) => {
    const i = d.scenes.findIndex((s) => s.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= d.scenes.length) return;
    [d.scenes[i], d.scenes[j]] = [d.scenes[j], d.scenes[i]];
  });
}

function duplicateScene(id) {
  let newId = null;
  store.update((d) => {
    const i = d.scenes.findIndex((s) => s.id === id);
    if (i < 0) return;
    const copy = { ...d.scenes[i], id: undefined, title: `${d.scenes[i].title} (copy)` };
    const created = makeScene(copy);
    newId = created.id;
    d.scenes.splice(i + 1, 0, created);
  });
  if (newId) navigate('scenes', newId);
}

function titleCaseWord(s) {
  return String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
}

function emptyState() {
  return h('div.view', null,
    h('header.view-head', null,
      h('span.eyebrow', null, 'Snowflake · rungs 8, 9 and 10'),
      h('h1', null, 'Scene board')),
    empty('🗂', 'No scenes yet',
      'Add them one at a time, or import a manuscript and let Fractal Distillation cut it into scenes at its own seams.',
      h('div.row', null,
        h('button.btn.btn--primary', { onclick: () => addScene() }, icon('plus'), 'Add the first scene'),
        h('button.btn', { onclick: () => navigate('distill') }, icon('scissors'), 'Import a manuscript'))));
}

function needsProject() {
  return h('div.view', null,
    empty('❄', 'No project open', 'Create a project first.',
      h('button.btn.btn--primary', { onclick: () => { store.createProject(); navigate('scenes'); } }, icon('plus'), 'New project')));
}
