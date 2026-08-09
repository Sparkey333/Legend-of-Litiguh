import { h, icon, textField, selectField, empty } from '../dom.js';
import { makeSlot } from '../live.js';
import { navigate } from '../router.js';
import { toast } from '../feedback.js';
import {
  PREMISE_FIELDS,
  OPERATORS,
  REORDER_SHAPES,
  forgePremise,
  applyOperator,
  provenanceLabel,
} from '../../methods/altnovel.js';
import { VALUE_AXES } from '../../core/model.js';
import { filled } from '../../core/util.js';
import * as store from '../../core/store.js';

const premiseDraft = { who: '', want: '', but: '', because: '', setting: '', valueAxis: 'hope-despair', title: '', targetWords: 90000 };
const altDraft = { operator: 'pov-swap', characterId: '', axisId: 'truth-lie', shapeId: 'in-medias-res', title: '' };

export function forgeView({ project }) {
  return h('div.view.view--wide', null,
    h('header.view-head', null,
      h('span.eyebrow', null, 'Forge'),
      h('h1', null, 'New novels, and alternates of the ones you have'),
      h('p', null,
        'Two ways to start. Answer five questions and get a spine to argue with, '
        + 'or take a book you have already distilled and deliberately break one of its load-bearing choices.')),

    h('div.grid-2', { style: { alignItems: 'start' } },
      premiseCard(),
      altCard(project)),
  );
}

/* ------------------------------------------------------------------ */
/* Premise forge                                                       */
/* ------------------------------------------------------------------ */

function premiseCard() {
  const previewSlot = makeSlot(() => premisePreview());

  function premisePreview() {
    const ready = filled(premiseDraft.who) && filled(premiseDraft.want);
    if (!ready) {
      return h('p.tiny.faint', null, 'Fill in “Who” and “Wants” to see the spine.');
    }
    const forged = forgePremise(premiseDraft);
    const p = forged.snowflake.paragraph;
    return h('div.stack.stack--sm', null,
      h('span.label', null, 'Proposed spine'),
      h('p.manuscript.small', null, h('strong', null, 'Logline. '), forged.snowflake.logline),
      ...[['Setup', p.setup], ['Disaster 1', p.disaster1], ['Disaster 2', p.disaster2], ['Disaster 3', p.disaster3], ['Ending', p.ending]]
        .map(([label, text]) => h('p.manuscript.small', null, h('strong', null, `${label}. `), text)),
      h('p.tiny.faint', null, `Working title: ${forged.title}`));
  }

  const fields = PREMISE_FIELDS.map((f) =>
    textField({
      label: f.label,
      hint: f.hint,
      placeholder: f.placeholder,
      rows: 2,
      prose: true,
      value: premiseDraft[f.id],
      onInput: (v) => { premiseDraft[f.id] = v; previewSlot.refresh(); },
    }));

  return h('section.card', null,
    h('div.card-head', null,
      h('div', null,
        h('h3', null, 'Forge a premise'),
        h('p', null, 'The template is deliberately visible. It exists to be disagreed with — that argument is rung 2.'))),
    h('div.stack', null, fields),
    h('div.grid-2', null,
      selectField({
        label: 'Controlling value',
        value: premiseDraft.valueAxis,
        options: VALUE_AXES.map((a) => ({ value: a.id, label: `${a.label} — ${a.genre}` })),
        hint: 'The axis the climax must turn on.',
        onChange: (v) => { premiseDraft.valueAxis = v; previewSlot.refresh(); },
      }),
      textField({
        label: 'Target words',
        value: String(premiseDraft.targetWords),
        inputmode: 'numeric',
        onInput: (v) => { premiseDraft.targetWords = Number(v.replace(/[^0-9]/g, '')) || 0; },
      })),
    textField({
      label: 'Title (optional)',
      placeholder: 'leave blank and one gets proposed',
      value: premiseDraft.title,
      onInput: (v) => { premiseDraft.title = v; previewSlot.refresh(); },
    }),
    previewSlot.node,
    h('button.btn.btn--primary.btn--block', {
      onclick: () => {
        if (!filled(premiseDraft.who) || !filled(premiseDraft.want)) {
          toast('Fill in at least “Who” and “Wants”.', { kind: 'error' });
          return;
        }
        const forged = forgePremise(premiseDraft);
        store.importProject(forged);
        toast(`“${forged.title}” created at rung 2`, { kind: 'success' });
        navigate('snowflake', 'paragraph');
      },
    }, icon('flask'), 'Forge the project'));
}

/* ------------------------------------------------------------------ */
/* Alt-novel operators                                                 */
/* ------------------------------------------------------------------ */

function altCard(project) {
  if (!project) {
    return h('section.card', null,
      h('h3', null, 'Alt-novels'),
      empty('🜂', 'Nothing to fork yet', 'Forge or import a project first, then come back and break it on purpose.'));
  }

  const previewSlot = makeSlot(() => altPreview(project));

  function altPreview(p) {
    const operator = OPERATORS.find((o) => o.id === altDraft.operator);
    if (!operator) return null;
    let result;
    try {
      result = applyOperator(p, operator.id, altDraft);
    } catch (err) {
      return h('p.tiny', { style: { color: 'var(--garnet-500)' } }, String(err.message || err));
    }
    return h('div.stack.stack--sm', null,
      h('span.label', null, 'What changes'),
      h('ul', { style: { margin: 0, paddingLeft: '1.1rem' } },
        result.notes.map((n) => h('li.small.muted', null, n))),
      h('p.tiny.faint', null,
        `Result: ${result.project.scenes.length} scenes, ${result.project.characters.length} characters, `
        + `target ${result.project.targetWords.toLocaleString()} words.`));
  }

  const operator = OPERATORS.find((o) => o.id === altDraft.operator) || OPERATORS[0];

  return h('section.card', null,
    h('div.card-head', null,
      h('div', null,
        h('h3', null, 'Fork an alt-novel'),
        h('p', null,
          `From “${project.title}”`,
          provenanceLabel(project) ? ` · ${provenanceLabel(project)}` : '',
          '. The fork is a full independent project — the original is untouched.'))),

    h('div.stack.stack--sm', null,
      h('span.label', null, 'Operator'),
      h('div.stack.stack--sm', null, OPERATORS.map((op) =>
        h('button.rung', {
          type: 'button',
          'aria-current': op.id === altDraft.operator ? 'step' : null,
          dataset: { state: op.id === altDraft.operator ? 'partial' : 'empty' },
          onclick: () => { altDraft.operator = op.id; rerender(); },
        },
        h('span.rung-dot', null, op.id === altDraft.operator ? '◆' : '·'),
        h('span.rung-body', null,
          h('span.rung-title', null, op.label),
          h('span.rung-desc', null, op.blurb)))))),

    h('p.small.muted', null, operator.detail),

    operator.needsCharacter
      ? selectField({
        label: 'New lead',
        value: altDraft.characterId,
        options: [
          { value: '', label: '— pick a character —' },
          ...project.characters.map((c) => ({ value: c.id, label: `${c.name || 'Unnamed'} (${c.role})` })),
        ],
        onChange: (v) => { altDraft.characterId = v; previewSlot.refresh(); },
      })
      : null,

    operator.needsAxis
      ? selectField({
        label: 'New controlling value',
        value: altDraft.axisId,
        options: VALUE_AXES.map((a) => ({ value: a.id, label: `${a.label} — ${a.genre}` })),
        onChange: (v) => { altDraft.axisId = v; previewSlot.refresh(); },
      })
      : null,

    operator.needsShape
      ? selectField({
        label: 'Telling order',
        value: altDraft.shapeId,
        options: REORDER_SHAPES.map((s) => ({ value: s.id, label: `${s.label} — ${s.hint}` })),
        onChange: (v) => { altDraft.shapeId = v; previewSlot.refresh(); },
      })
      : null,

    textField({
      label: 'Title for the fork (optional)',
      value: altDraft.title,
      placeholder: `${project.title} — ${operator.label}`,
      onInput: (v) => { altDraft.title = v; },
    }),

    previewSlot.node,

    h('button.btn.btn--primary.btn--block', {
      onclick: () => {
        try {
          const { project: forked } = applyOperator(project, altDraft.operator, altDraft);
          store.importProject(forked);
          toast(`“${forked.title}” forked`, { kind: 'success' });
          navigate('dashboard');
        } catch (err) {
          toast(String(err.message || err), { kind: 'error' });
        }
      },
    }, icon('flask'), `Fork with “${operator.label}”`));
}

function rerender() {
  // Operator choice changes which extra controls appear, so redraw the whole
  // view. navigate() re-resolves in place when the hash already matches.
  navigate('forge');
}
