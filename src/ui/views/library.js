import { h, icon, textField, selectField, empty, meterBar } from '../dom.js';
import { navigate } from '../router.js';
import { confirmDialog, toast } from '../feedback.js';
import { overallProgress } from '../../methods/snowflake.js';
import { healthScore } from '../../methods/analysis.js';
import { provenanceLabel } from '../../methods/altnovel.js';
import { FORMATS, exportProject } from '../../core/exporters.js';
import { relativeTime, formatWords, formatNumber, countWords } from '../../core/util.js';
import * as store from '../../core/store.js';

export function libraryView({ state, project }) {
  const projects = state.projects;

  return h('div.view.view--wide', null,
    h('header.view-head', null,
      h('div.row.row--between', null,
        h('div', null,
          h('span.eyebrow', null, 'Library'),
          h('h1', null, 'Projects')),
        h('div.row', null,
          h('button.btn', { onclick: importFromFile }, icon('upload'), 'Import JSON'),
          h('button.btn.btn--primary', {
            onclick: () => { store.createProject(); navigate('snowflake'); },
          }, icon('plus'), 'New project'))),
      h('p', null,
        'Everything lives in this browser only. Export a project file to back it up or move it to another machine.')),

    state.saveError
      ? h('div.finding', { dataset: { level: 'high' } },
        h('span.finding-mark', null, '⚠'),
        h('div', null,
          h('p.finding-title', null, 'Saving is failing'),
          h('p.finding-body', null, state.saveError)))
      : null,

    !state.durable
      ? h('div.finding', { dataset: { level: 'medium' } },
        h('span.finding-mark', null, '◆'),
        h('div', null,
          h('p.finding-title', null, 'This browser is not storing anything'),
          h('p.finding-body', null,
            'Private browsing or a blocked storage setting. Work is kept in memory for this session only — export before you close the tab.')))
      : null,

    projects.length
      ? h('div.grid-auto', null, projects.map((p) => projectCard(p, p.id === state.activeId)))
      : empty('📚', 'Nothing here yet',
        'Forge a premise, ingest a manuscript, or start from a blank ladder.',
        h('div.row', null,
          h('button.btn.btn--primary', { onclick: () => navigate('forge') }, icon('flask'), 'Forge a premise'),
          h('button.btn', { onclick: () => navigate('distill', 'ingest') }, icon('scissors'), 'Ingest a manuscript'))),

    project ? projectSettings(project) : null,
  );
}

function projectCard(p, isActive) {
  const progress = overallProgress(p);
  const health = healthScore(p);
  const words = p.scenes.reduce((a, s) => a + (countWords(s.text) || s.wordsEst || 0), 0);

  return h('article.card', {
    style: isActive ? { borderColor: 'var(--accent)' } : null,
  },
  h('div.stack.stack--sm', null,
    h('div.row.row--between', null,
      h('span.eyebrow', null, p.origin === 'distill' ? 'Distilled' : 'Constructed'),
      isActive ? h('span.chip.chip--accent', null, 'Open') : null),
    h('h3', null, p.title),
    provenanceLabel(p) ? h('p.tiny.faint', null, provenanceLabel(p)) : null,
    h('p.small.muted', null, p.snowflake.logline || 'No logline yet.')),

  meterBar(progress.percent, 'Ladder'),

  h('div.row', null,
    h('span.chip', null, `${p.scenes.length} scenes`),
    h('span.chip', null, `${formatWords(words)} words`),
    h('span.chip', null, `health ${health.score}`)),

  h('p.tiny.faint', null, `Edited ${relativeTime(p.updatedAt)}`),

  h('div.row', null,
    isActive
      ? h('button.btn.btn--sm.btn--primary', { onclick: () => navigate('dashboard') }, 'Go to project')
      : h('button.btn.btn--sm.btn--primary', { onclick: () => { store.setActive(p.id); navigate('dashboard'); } }, 'Open'),
    h('button.btn.btn--sm', {
      onclick: () => { store.duplicateProject(p.id); toast('Duplicated', { kind: 'success' }); },
      'aria-label': `Duplicate ${p.title}`,
    }, icon('copy')),
    h('button.btn.btn--sm', {
      onclick: () => { exportProject(p, 'json'); toast('Project file downloaded', { kind: 'success' }); },
      'aria-label': `Export ${p.title}`,
    }, icon('download')),
    h('button.btn.btn--sm.btn--danger', {
      onclick: async () => {
        const ok = await confirmDialog({
          title: `Delete “${p.title}”?`,
          body: 'This removes the project from this browser. Export it first if you might want it back — undo only lasts for this session.',
          confirmLabel: 'Delete',
          danger: true,
        });
        if (!ok) return;
        store.deleteProject(p.id);
        toast('Project deleted', { kind: 'success' });
      },
      'aria-label': `Delete ${p.title}`,
    }, icon('trash'))));
}

function projectSettings(project) {
  const patch = (recipe) => store.update(recipe, { silent: true, history: false });

  return h('section.card', null,
    h('div.card-head', null,
      h('div', null,
        h('h3', null, 'Current project'),
        h('p', null, 'Title, author and target length feed the ladder measurements and the exports.'))),
    h('div.grid-2', null,
      textField({
        label: 'Title',
        value: project.title,
        onInput: (v) => patch((d) => { d.title = v; }),
      }),
      textField({
        label: 'Author',
        value: project.author,
        onInput: (v) => patch((d) => { d.author = v; }),
      }),
      textField({
        label: 'Genre',
        value: project.genre,
        onInput: (v) => patch((d) => { d.genre = v; }),
      }),
      textField({
        label: 'Target words',
        value: String(project.targetWords),
        inputmode: 'numeric',
        onInput: (v) => patch((d) => { d.targetWords = Number(String(v).replace(/[^0-9]/g, '')) || 0; }),
      })),
    textField({
      label: 'Project notes',
      rows: 5,
      prose: true,
      value: project.notes,
      onInput: (v) => patch((d) => { d.notes = v; }),
    }),
    h('div.stack.stack--sm', null,
      h('span.label', null, 'Export'),
      h('div.row', null, FORMATS.map((f) =>
        h('button.btn.btn--sm', {
          onclick: () => { exportProject(project, f.id); toast(`${f.label} downloaded`, { kind: 'success' }); },
        }, icon('download'), f.label)))),
    h('p.tiny.faint', null,
      `Storage in use: ${formatNumber(Math.round(store.storageUsage() / 1024))} KB.`));
}

/* ------------------------------------------------------------------ */

export function importFromFile() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const list = Array.isArray(parsed) ? parsed : [parsed];
      let last = null;
      for (const raw of list) last = store.importProject(raw);
      toast(`Imported ${list.length} project${list.length === 1 ? '' : 's'}`, { kind: 'success' });
      if (last) navigate('dashboard');
    } catch (err) {
      toast(`Could not read that file: ${err.message}`, { kind: 'error' });
    }
  };
  input.click();
}
