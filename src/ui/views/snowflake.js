import { h, icon, textField, meterBar } from '../dom.js';
import { makeSlot, pingLive, setLiveHook } from '../live.js';
import { navigate } from '../router.js';
import { STEPS, ladder, overallProgress } from '../../methods/snowflake.js';
import { countWords, filled } from '../../core/util.js';
import * as store from '../../core/store.js';

const EDITABLE_HERE = new Set(['logline', 'paragraph', 'one-page', 'four-page', 'draft']);

const PARAGRAPH_ROWS = [
  { key: 'setup', label: 'Setup', hint: 'The world, the person, and the compromise they are living inside.' },
  { key: 'disaster1', label: 'Disaster 1', hint: 'Forced from outside. Roughly the 25% mark.' },
  { key: 'disaster2', label: 'Disaster 2', hint: 'Caused by the protagonist’s own choice. Roughly 50%.' },
  { key: 'disaster3', label: 'Disaster 3', hint: 'Shuts every door but one. Roughly 75%.' },
  { key: 'ending', label: 'Ending', hint: 'Write it now. You are allowed to change it.' },
];

export function snowflakeView({ project, param }) {
  if (!project) return needsProject();

  const stepId = STEPS.some((s) => s.id === param) ? param : 'logline';
  const step = STEPS.find((s) => s.id === stepId);

  // Re-read from the store: silent updates (typing) replace the project object.
  const ladderSlot = makeSlot(() => ladderPanel(store.activeProject() || project, stepId));
  setLiveHook(() => ladderSlot.refresh());

  return h('div.view', null,
    h('header.view-head', null,
      h('span.eyebrow', null, `Snowflake · step ${step.n} of 10`),
      h('h1', null, step.title),
      h('p', null, step.brief)),
    h('div.with-inspector', null,
      h('div.stack', null, stepEditor(project, step)),
      h('aside.inspector', null, ladderSlot.node)));
}

/* ------------------------------------------------------------------ */
/* The ladder panel                                                    */
/* ------------------------------------------------------------------ */

function ladderPanel(project, activeId) {
  const rungs = ladder(project);
  const overall = overallProgress(project);

  return h('div.stack', null,
    h('div.stack.stack--sm', null,
      h('div.row.row--between', null,
        h('span.label', null, 'The ladder'),
        h('span.mono.tiny.muted', null, `${overall.percent}%`)),
      meterBar(overall.percent)),
    h('div.ladder', { 'data-direction': 'down' },
      rungs.map((rung) =>
        h('button.rung', {
          type: 'button',
          dataset: { state: rung.state },
          'aria-current': rung.id === activeId ? 'step' : null,
          onclick: () => {
            if (EDITABLE_HERE.has(rung.id)) navigate('snowflake', rung.id);
            else navigate(rung.view);
          },
        },
        h('span.rung-dot', null, rung.state === 'done' ? '✓' : String(rung.n)),
        h('span.rung-body', null,
          h('span.rung-title', null, rung.short),
          h('span.rung-desc', null, rung.brief)),
        h('span.rung-meta', null, `${rung.percent}%`)))),
    h('p.tiny.faint', null,
      'Rungs 3, 5 and 7 live in Characters. Rungs 8, 9 and 10 live in Scenes.'));
}

/* ------------------------------------------------------------------ */
/* Step editors                                                        */
/* ------------------------------------------------------------------ */

function stepEditor(project, step) {
  switch (step.id) {
    case 'logline': return loglineEditor(project, step);
    case 'paragraph': return paragraphEditor(project, step);
    case 'one-page': return pageEditor(project, step, 'onePage', 5, PARAGRAPH_ROWS.map((r) => r.label));
    case 'four-page': return pageEditor(project, step, 'fourPage', 4,
      ['Movement one', 'Movement two', 'Movement three', 'Movement four']);
    case 'draft': return draftPanel(project, step);
    default: return handoff(step);
  }
}

function guidanceCard(step) {
  return h('section.card', null,
    h('div.card-head', null, h('h3', null, 'How this rung works')),
    h('ul.stack.stack--sm', { style: { margin: 0, paddingLeft: '1.1rem' } },
      step.guidance.map((g) => h('li.small.muted', null, g))));
}

function loglineEditor(project, step) {
  const counterSlot = makeSlot(() => {
    const n = countWords((store.activeProject() || project).snowflake.logline);
    const tone = n === 0 ? 'faint' : n <= 15 ? 'chip--pos' : n <= 25 ? 'chip--accent' : 'chip--warn';
    return h('span', { class: n === 0 ? 'chip' : `chip ${tone}` },
      `${n} word${n === 1 ? '' : 's'}`,
      n > 25 ? ' · over the ceiling' : n && n <= 15 ? ' · tight' : '');
  }, 'span');

  return [
    h('section.card', null,
      h('div.card-head', null,
        h('div', null, h('h3', null, 'One sentence')),
        counterSlot.node),
      textField({
        label: 'Logline',
        value: project.snowflake.logline,
        rows: 3,
        prose: true,
        placeholder: 'A disgraced cartographer must finish the map her master died drawing, but the last province was deliberately erased.',
        onInput: (v) => {
          store.update((d) => { d.snowflake.logline = v; }, { silent: true, history: false });
          counterSlot.refresh();
          pingLive();
        },
      }),
      h('div.row', null,
        h('button.btn.btn--sm', {
          onclick: () => navigate('snowflake', 'paragraph'),
        }, 'Next rung', icon('chevronRight')))),
    guidanceCard(step),
  ];
}

function paragraphEditor(project, step) {
  const rows = PARAGRAPH_ROWS.map((row) =>
    textField({
      label: row.label,
      hint: row.hint,
      rows: 2,
      prose: true,
      value: project.snowflake.paragraph[row.key],
      onInput: (v) => {
        store.update((d) => { d.snowflake.paragraph[row.key] = v; }, { silent: true, history: false });
        pingLive();
      },
    }));

  return [
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'Five sentences'),
          h('p', null, 'This is the spine. Every later rung is an expansion of exactly these five.'))),
      h('div.stack', null, rows)),
    guidanceCard(step),
  ];
}

function pageEditor(project, step, key, count, labels) {
  const source = key === 'onePage' ? 'paragraph' : 'onePage';
  const counterSlot = makeSlot(() => {
    const n = countWords((store.activeProject() || project).snowflake[key].join(' '));
    const targetWords = key === 'onePage' ? 550 : 2000;
    return h('span.chip', null, `${n} / ~${targetWords} words`);
  }, 'span');

  const fields = Array.from({ length: count }, (_, i) => {
    const upstream = key === 'onePage'
      ? Object.values(project.snowflake.paragraph)[i]
      : project.snowflake.onePage[i];
    return h('div.stack.stack--sm', null,
      filled(upstream)
        ? h('p.tiny.faint', { style: { borderLeft: '2px solid var(--line-strong)', paddingLeft: 'var(--sp-3)' } },
          `From rung ${key === 'onePage' ? 2 : 4}: ${upstream}`)
        : null,
      textField({
        label: labels[i],
        rows: key === 'onePage' ? 5 : 8,
        prose: true,
        value: project.snowflake[key][i],
        onInput: (v) => {
          store.update((d) => { d.snowflake[key][i] = v; }, { silent: true, history: false });
          counterSlot.refresh();
          pingLive();
        },
      }));
  });

  return [
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, step.title),
          h('p', null, `Each block expands the matching piece of the ${source === 'paragraph' ? 'five-sentence spine' : 'one-page synopsis'}.`)),
        counterSlot.node),
      h('div.stack.stack--lg', null, fields)),
    guidanceCard(step),
  ];
}

function draftPanel(project, step) {
  const written = project.scenes.reduce((a, s) => a + countWords(s.text), 0);
  const target = project.targetWords || 0;
  const percent = target ? Math.min(100, Math.round((written / target) * 100)) : 0;

  return [
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'First draft'),
          h('p', null, 'Progress reads from the actual text in your scenes.'))),
      meterBar(percent, `${written.toLocaleString()} of ${target.toLocaleString()} words`),
      h('div.row', null,
        h('button.btn', { onclick: () => navigate('scenes') }, icon('layers'), 'Open the scene board'),
        h('button.btn', { onclick: () => navigate('analysis') }, icon('activity'), 'Check the structure'))),
    h('section.card', null,
      h('div.card-head', null, h('h3', null, 'Draft notes')),
      textField({
        rows: 8,
        prose: true,
        value: project.snowflake.draftNotes,
        placeholder: 'Continuity, decisions, things to fix in revision…',
        onInput: (v) => {
          store.update((d) => { d.snowflake.draftNotes = v; }, { silent: true, history: false });
        },
      })),
    guidanceCard(step),
  ];
}

function handoff(step) {
  return h('section.card', null,
    h('h3', null, step.title),
    h('p.measure.muted', null, step.brief),
    h('button.btn.btn--primary', { onclick: () => navigate(step.view) },
      'Open ', step.view, icon('chevronRight')));
}

function needsProject() {
  return h('div.view', null,
    h('div.empty', null,
      h('div.empty-mark', null, '❄'),
      h('h3', null, 'No project open'),
      h('p', null, 'Create one, or forge a premise to start at rung 2.'),
      h('div.row', null,
        h('button.btn', { onclick: () => { store.createProject(); navigate('snowflake'); } }, icon('plus'), 'Blank project'),
        h('button.btn.btn--primary', { onclick: () => navigate('forge') }, icon('flask'), 'Forge a premise'))));
}
