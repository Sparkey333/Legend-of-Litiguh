import { h, icon, textField, selectField, empty, meterBar } from '../dom.js';
import { makeSlot, pingLive, setLiveHook } from '../live.js';
import { navigate } from '../router.js';
import { confirmDialog, toast } from '../feedback.js';
import { CHARACTER_ROLES, makeCharacter, POV_COLORS } from '../../core/model.js';
import { countWords, filled } from '../../core/util.js';
import * as store from '../../core/store.js';

const STEP3_FIELDS = [
  { key: 'storyline', label: 'Storyline', rows: 2, hint: 'Their whole thread in one sentence.' },
  { key: 'motivation', label: 'Motivation', rows: 2, hint: 'Abstract. What they need — often unspoken.' },
  { key: 'goal', label: 'Goal', rows: 2, hint: 'Concrete. What they are trying to get, checkable on the page.' },
  { key: 'conflict', label: 'Conflict', rows: 2, hint: 'What stands between motivation and goal.' },
  { key: 'epiphany', label: 'Epiphany', rows: 2, hint: 'What they learn. The antagonist gets one too.' },
  { key: 'arc', label: 'Arc', rows: 4, hint: 'One paragraph, start to finish.' },
];

const BIBLE_FIELDS = [
  { key: 'wound', label: 'Wound', hint: 'The old injury.' },
  { key: 'lie', label: 'Lie', hint: 'What the wound taught them.' },
  { key: 'truth', label: 'Truth', hint: 'What the story teaches instead.' },
  { key: 'voice', label: 'Voice', hint: 'A line only they would say.' },
  { key: 'backstory', label: 'Backstory', hint: 'Only the parts that press on the plot.' },
  { key: 'ties', label: 'Ties', hint: 'Who they owe, who owes them.' },
  { key: 'age', label: 'Age' },
  { key: 'appearance', label: 'Appearance' },
  { key: 'notes', label: 'Notes' },
];

export function charactersView({ project, param }) {
  if (!project) return needsProject();
  if (!project.characters.length) return emptyState();

  const active = project.characters.find((c) => c.id === param) || project.characters[0];

  // Re-read from the store: silent updates (typing) replace the project object.
  const listSlot = makeSlot(() => characterList(store.activeProject() || project, active.id));
  setLiveHook(() => listSlot.refresh());

  return h('div.view.view--wide', null,
    h('header.view-head', null,
      h('div.row.row--between', null,
        h('div', null,
          h('span.eyebrow', null, 'Snowflake · rungs 3, 5 and 7'),
          h('h1', null, 'Characters')),
        h('button.btn.btn--primary', { onclick: () => addCharacter() }, icon('plus'), 'Add character')),
      h('p', null,
        'Rung 3 is the summary, rung 5 is the same story told from inside their head, rung 7 is everything else. '
        + 'Contradictions between 3 and 5 are plot holes you have found early.')),
    h('div.with-inspector', null,
      h('div.stack', null, characterEditor(project, active)),
      h('aside.inspector', null, listSlot.node)));
}

/* ------------------------------------------------------------------ */

function characterList(project, activeId) {
  return h('div.stack.stack--sm', null,
    h('span.label', null, `Cast · ${project.characters.length}`),
    ...project.characters.map((c) => {
      const done = STEP3_FIELDS.filter((f) => filled(c[f.key])).length;
      return h('button.rung', {
        type: 'button',
        'aria-current': c.id === activeId ? 'step' : null,
        dataset: { state: done === STEP3_FIELDS.length ? 'done' : done ? 'partial' : 'empty' },
        onclick: () => navigate('characters', c.id),
      },
      h('span.rung-dot', { style: { borderColor: c.color, color: c.id === activeId ? undefined : c.color } },
        (c.name || '?').trim().charAt(0).toUpperCase() || '?'),
      h('span.rung-body', null,
        h('span.rung-title', null, c.name || 'Unnamed'),
        h('span.rung-desc', null, roleLabel(c.role))),
      h('span.rung-meta', null, `${done}/${STEP3_FIELDS.length}`));
    }),
    h('button.btn.btn--sm.btn--block', { onclick: () => addCharacter() }, icon('plus'), 'Add'));
}

function characterEditor(project, c) {
  const progressSlot = makeSlot(() => {
    const current = store.activeProject().characters.find((x) => x.id === c.id) || c;
    const step3 = STEP3_FIELDS.filter((f) => filled(current[f.key])).length / STEP3_FIELDS.length;
    const step5 = Math.min(1, countWords(current.synopsis) / 250);
    const step7 = BIBLE_FIELDS.filter((f) => filled(current.bible?.[f.key])).length / BIBLE_FIELDS.length;
    return h('div.grid-3', null,
      h('div.stack.stack--sm', null, meterBar(Math.round(step3 * 100), 'Rung 3')),
      h('div.stack.stack--sm', null, meterBar(Math.round(step5 * 100), 'Rung 5')),
      h('div.stack.stack--sm', null, meterBar(Math.round(step7 * 100), 'Rung 7')));
  });

  const patch = (recipe) => {
    store.update((d) => {
      const target = d.characters.find((x) => x.id === c.id);
      if (target) recipe(target);
    }, { silent: true, history: false });
    progressSlot.refresh();
    pingLive();
  };

  return [
    /* ---- Identity ---- */
    h('section.card', null,
      h('div.grid-2', null,
        textField({
          label: 'Name',
          value: c.name,
          placeholder: 'Litiguh',
          onInput: (v) => patch((t) => { t.name = v; }),
        }),
        selectField({
          label: 'Role',
          value: c.role,
          options: CHARACTER_ROLES.map((r) => ({ value: r.id, label: r.label })),
          onChange: (v) => {
            store.update((d) => {
              const t = d.characters.find((x) => x.id === c.id);
              if (t) t.role = v;
            });
          },
        })),
      h('div.field', null,
        h('span.label', null, 'Thread colour'),
        h('div.row', null, POV_COLORS.map((colour) =>
          h('button', {
            type: 'button',
            'aria-label': `Use colour ${colour}`,
            'aria-pressed': String(c.color === colour),
            style: {
              width: '1.6rem',
              height: '1.6rem',
              borderRadius: '50%',
              background: colour,
              border: c.color === colour ? '2px solid var(--text-strong)' : '2px solid transparent',
              cursor: 'pointer',
            },
            onclick: () => store.update((d) => {
              const t = d.characters.find((x) => x.id === c.id);
              if (t) t.color = colour;
            }),
          })))),
      progressSlot.node),

    /* ---- Rung 3 ---- */
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'Rung 3 — character summary'),
          h('p', null, 'Motivation is abstract; goal is concrete; conflict is the gap between them.'))),
      h('div.stack', null, STEP3_FIELDS.map((f) =>
        textField({
          label: f.label,
          hint: f.hint,
          rows: f.rows,
          prose: true,
          value: c[f.key],
          onInput: (v) => patch((t) => { t[f.key] = v; }),
        })))),

    /* ---- Rung 5 ---- */
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'Rung 5 — their side of the story'),
          h('p', null, 'Retell the novel as this character would explain it. A page for majors, half for minors.')),
        h('span.chip', null, `${countWords(c.synopsis)} words`)),
      textField({
        rows: 12,
        prose: true,
        value: c.synopsis,
        placeholder: 'I never wanted the commission. When the summons came…',
        onInput: (v) => patch((t) => { t.synopsis = v; }),
      })),

    /* ---- Rung 7 ---- */
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'Rung 7 — character bible'),
          h('p', null, 'Wound, lie, truth. The rest is decoration until those three are settled.'))),
      h('div.grid-2', null, BIBLE_FIELDS.map((f) =>
        textField({
          label: f.label,
          hint: f.hint,
          rows: ['backstory', 'notes', 'ties'].includes(f.key) ? 4 : 2,
          prose: true,
          value: c.bible?.[f.key] ?? '',
          onInput: (v) => patch((t) => { t.bible[f.key] = v; }),
        })))),

    /* ---- Danger zone ---- */
    h('div.row.row--end', null,
      h('button.btn.btn--danger.btn--sm', {
        onclick: async () => {
          const ok = await confirmDialog({
            title: `Delete ${c.name || 'this character'}?`,
            body: 'Scenes that used them as POV will become unassigned. This can be undone with ⌘Z.',
            confirmLabel: 'Delete',
            danger: true,
          });
          if (!ok) return;
          store.update((d) => { d.characters = d.characters.filter((x) => x.id !== c.id); });
          toast('Character deleted', { kind: 'success' });
          navigate('characters');
        },
      }, icon('trash'), 'Delete character')),
  ];
}

function addCharacter(overrides = {}) {
  const created = makeCharacter(overrides);
  store.update((d) => {
    created.color = POV_COLORS[d.characters.length % POV_COLORS.length];
    d.characters.push(created);
  });
  navigate('characters', created.id);
}

function roleLabel(role) {
  return CHARACTER_ROLES.find((r) => r.id === role)?.label || role;
}

function emptyState() {
  return h('div.view', null,
    h('header.view-head', null,
      h('span.eyebrow', null, 'Snowflake · rungs 3, 5 and 7'),
      h('h1', null, 'Characters')),
    empty('👤', 'No cast yet',
      'Add them by hand, or run Fractal Distillation on a manuscript and let it propose a cast from recurring names.',
      h('div.row', null,
        h('button.btn.btn--primary', { onclick: () => addCharacter({ role: 'protagonist' }) }, icon('plus'), 'Add protagonist'),
        h('button.btn', { onclick: () => navigate('distill') }, icon('scissors'), 'Extract from a manuscript'))));
}

function needsProject() {
  return h('div.view', null,
    empty('❄', 'No project open', 'Create a project first.',
      h('button.btn.btn--primary', { onclick: () => { store.createProject(); navigate('characters'); } }, icon('plus'), 'New project')));
}
