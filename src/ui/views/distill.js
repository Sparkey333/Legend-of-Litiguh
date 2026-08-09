import { h, icon, textField, selectField, empty, meterBar } from '../dom.js';
import { makeSlot, setLiveHook } from '../live.js';
import { navigate } from '../router.js';
import { toast, confirmDialog } from '../feedback.js';
import {
  FD_STAGES,
  SEGMENT_MODES,
  segmentManuscript,
  detectSegmentMode,
  scenesFromSegments,
  extractCast,
  castToCharacters,
  suggestPov,
  distill,
  coverage,
  readScene,
} from '../../methods/distill.js';
import { countWords, formatWords, formatNumber, filled, truncate } from '../../core/util.js';
import { POV_COLORS } from '../../core/model.js';
import * as store from '../../core/store.js';

/** Draft state that should survive re-renders but not be persisted. */
const scratch = { raw: '', mode: 'auto', sourceName: '' };

export function distillView({ project, param }) {
  if (!project) return needsProject();

  const stageId = FD_STAGES.some((s) => s.id === param) ? param : (project.scenes.length ? 'scene-mechanics' : 'ingest');
  const stage = FD_STAGES.find((s) => s.id === stageId);

  // Re-read from the store: silent updates (typing) replace the project object.
  const stagesSlot = makeSlot(() => stagePanel(store.activeProject() || project, stageId));
  setLiveHook(() => stagesSlot.refresh());

  return h('div.view.view--wide', null,
    h('header.view-head', null,
      h('span.eyebrow', null, `Fractal Distillation · stage ${stage.n} of ${FD_STAGES.length}`),
      h('h1', null, stage.title),
      h('p', null, stage.detail)),
    h('div.with-inspector', null,
      h('div.stack', null, stageBody(project, stage, () => stagesSlot.refresh())),
      h('aside.inspector', null, stagesSlot.node)));
}

/* ------------------------------------------------------------------ */
/* Stage rail                                                          */
/* ------------------------------------------------------------------ */

function stagePanel(project, activeId) {
  const cov = coverage(project);
  const values = FD_STAGES.map((s) => cov[s.id] ?? 0);
  const overall = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100);

  return h('div.stack', null,
    h('div.stack.stack--sm', null,
      h('div.row.row--between', null,
        h('span.label', null, 'Climbing'),
        h('span.mono.tiny.muted', null, `${overall}%`)),
      meterBar(overall)),
    h('div.ladder', { 'data-direction': 'up' },
      [...FD_STAGES].reverse().map((s) => {
        const ratio = cov[s.id] ?? 0;
        return h('button.rung', {
          type: 'button',
          dataset: { state: ratio >= 0.98 ? 'done' : ratio > 0.02 ? 'partial' : 'empty' },
          'aria-current': s.id === activeId ? 'step' : null,
          onclick: () => navigate('distill', s.id),
        },
        h('span.rung-dot', null, ratio >= 0.98 ? '✓' : String(s.n)),
        h('span.rung-body', null,
          h('span.rung-title', null, s.title),
          h('span.rung-desc', null, s.brief)),
        h('span.rung-meta', null, `${Math.round(ratio * 100)}%`));
      })),
    h('p.tiny.faint', null, 'Read bottom to top: the manuscript is the ground, the logline is the summit.'));
}

/* ------------------------------------------------------------------ */
/* Stage bodies                                                        */
/* ------------------------------------------------------------------ */

function stageBody(project, stage, refresh) {
  switch (stage.id) {
    case 'ingest': return ingestStage(project, refresh);
    case 'scene-mechanics': return mechanicsStage(project, refresh);
    case 'cast': return castStage(project, refresh);
    case 'chapter-rollup': return rollupStage(project, refresh);
    case 'four-page': return proposalStage(project, refresh, 'fourPage');
    case 'one-page': return proposalStage(project, refresh, 'onePage');
    case 'spine': return spineStage(project, refresh);
    case 'logline': return loglineStage(project, refresh);
    default: return h('p', null, 'Unknown stage.');
  }
}

/* ---- Stage 1: ingest ---- */

function ingestStage(project, refresh) {
  const previewSlot = makeSlot(() => segmentPreview());

  function segmentPreview() {
    if (!filled(scratch.raw)) {
      return h('p.tiny.faint', null, 'Paste text above to preview the cut.');
    }
    const { mode, segments } = segmentManuscript(scratch.raw, scratch.mode);
    const words = countWords(scratch.raw);
    return h('div.stack.stack--sm', null,
      h('div.row', null,
        h('span.chip.chip--accent', null, `${formatNumber(words)} words`),
        h('span.chip', null, `${segments.length} segments`),
        h('span.chip', null, `cut on: ${SEGMENT_MODES.find((m) => m.id === mode)?.label || mode}`),
        segments.length
          ? h('span.chip', null, `median ${formatWords(medianOf(segments.map((s) => s.words)))} words`)
          : null),
      segments.length
        ? h('div.table-wrap', { style: { maxHeight: '18rem' } },
          h('table.grid', null,
            h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, 'Title'), h('th', null, 'Words'), h('th', null, 'Opens'))),
            h('tbody', null, segments.slice(0, 40).map((seg, i) =>
              h('tr', null,
                h('td.num', null, String(i + 1)),
                h('td', null, truncate(seg.title, 40)),
                h('td.num', null, formatNumber(seg.words)),
                h('td.faint', null, truncate(seg.text.replace(/\s+/g, ' '), 70)))))))
        : h('p.tiny.faint', null, 'No segments found with this rule — try another.'),
      segments.length > 40 ? h('p.tiny.faint', null, `…and ${segments.length - 40} more.`) : null,
      h('div.row', null,
        h('button.btn.btn--primary', {
          disabled: !segments.length,
          onclick: async () => {
            if (project.scenes.length) {
              const ok = await confirmDialog({
                title: 'Replace the existing scene list?',
                body: `This project already has ${project.scenes.length} scenes. Ingesting will replace them. Undo with ⌘Z.`,
                confirmLabel: 'Replace',
                danger: true,
              });
              if (!ok) return;
            }
            store.update((d) => {
              d.scenes = scenesFromSegments(segments);
              d.manuscript = { raw: scratch.raw, importedAt: Date.now(), sourceName: scratch.sourceName };
              d.origin = 'distill';
              if (!d.provenance) {
                d.provenance = { kind: 'distill', sourceName: scratch.sourceName || 'pasted text', createdAt: Date.now() };
              }
            });
            toast(`${segments.length} scenes created`, { kind: 'success' });
            refresh();
            navigate('distill', 'scene-mechanics');
          },
        }, icon('scissors'), `Cut into ${segments.length} scenes`)));
  }

  return [
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'Load the manuscript'),
          h('p', null, 'Nothing leaves this browser. Paste the text, or drop a .txt / .md file onto the box.'))),
      h('div', {
        ondragover: (e) => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--accent)'; },
        ondragleave: (e) => { e.currentTarget.style.removeProperty('border-color'); },
        ondrop: async (e) => {
          e.preventDefault();
          e.currentTarget.style.removeProperty('border-color');
          const file = e.dataTransfer?.files?.[0];
          if (!file) return;
          const text = await file.text();
          scratch.raw = text;
          scratch.sourceName = file.name;
          scratch.mode = 'auto';
          const box = e.currentTarget.querySelector('textarea');
          if (box) box.value = text;
          previewSlot.refresh();
          toast(`Loaded ${file.name} — ${formatNumber(countWords(text))} words`, { kind: 'success' });
        },
        style: { border: '1px dashed var(--line-strong)', borderRadius: 'var(--r-md)', padding: 'var(--sp-2)' },
      },
      textField({
        rows: 12,
        prose: true,
        value: scratch.raw,
        placeholder: 'Paste the draft here…',
        onInput: (v) => { scratch.raw = v; previewSlot.refresh(); },
      })),
      h('div.grid-2', null,
        selectField({
          label: 'Cut on',
          value: scratch.mode,
          options: SEGMENT_MODES.map((m) => ({ value: m.id, label: m.label })),
          hint: SEGMENT_MODES.find((m) => m.id === scratch.mode)?.hint,
          onChange: (v) => { scratch.mode = v; previewSlot.refresh(); },
        }),
        h('div.field', null,
          h('span.label', null, 'Detected'),
          h('p.small.muted', null,
            filled(scratch.raw)
              ? SEGMENT_MODES.find((m) => m.id === detectSegmentMode(scratch.raw))?.label || '—'
              : '—'),
          h('p.field-hint', null, 'Auto picks this unless you override it.')))),

    h('section.card', null,
      h('div.card-head', null, h('div', null, h('h3', null, 'Preview the cut'))),
      previewSlot.node),

    project.scenes.length
      ? h('section.card', null,
        h('div.card-head', null,
          h('div', null,
            h('h3', null, 'Already ingested'),
            h('p', null, `${project.scenes.length} scenes · ${formatNumber(project.scenes.reduce((a, s) => a + countWords(s.text), 0))} words of prose.`))),
        h('div.row', null,
          h('button.btn', { onclick: () => navigate('distill', 'scene-mechanics') }, 'Continue up the ladder', icon('arrowUp')),
          h('button.btn', { onclick: () => navigate('scenes') }, icon('layers'), 'Open the scene board')))
      : null,
  ];
}

/* ---- Stage 2: scene mechanics ---- */

function mechanicsStage(project, refresh) {
  if (!project.scenes.length) return [needsIngest()];

  const rows = project.scenes.map((scene, i) => {
    const read = readScene(scene.text);
    return { scene, i, read };
  });
  const unturned = rows.filter(({ scene }) => scene.chargeIn === scene.chargeOut).length;
  const noPov = rows.filter(({ scene }) => !scene.povId).length;

  const suggestions = suggestPov(project.scenes, project.characters);
  const unassignedSuggestions = suggestions.filter(
    (s) => !project.scenes.find((sc) => sc.id === s.sceneId)?.povId,
  );

  return [
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'What the text says'),
          h('p', null, 'Length, cast and opening lines are read straight from the prose. The turn is yours to name — the app will not guess it for you.'))),
      h('div.grid-3', null,
        h('div.stat', null,
          h('span.stat-label', null, 'Scenes'), h('span.stat-value', null, String(project.scenes.length))),
        h('div.stat', null,
          h('span.stat-label', null, 'Without a POV'), h('span.stat-value', null, String(noPov)),
          h('span.stat-note', null, noPov ? 'assign these next' : 'all assigned')),
        h('div.stat', null,
          h('span.stat-label', null, 'Not yet turning'), h('span.stat-value', null, String(unturned)),
          h('span.stat-note', null, 'charge in = charge out'))),
      h('div.row', null,
        h('button.btn.btn--primary', { onclick: () => navigate('scenes') }, icon('layers'), 'Work through the board'))),

    /* POV is the field the rest of the app leans on hardest, so offer to fill
       it from who is actually named in each scene rather than leaving it blank. */
    noPov
      ? h('section.card', null,
        h('div.card-head', null,
          h('div', null,
            h('h3', null, 'Suggest a POV for each scene'),
            h('p', null, project.characters.length
              ? 'Counted from who is named in each scene. Confidence is that character’s share of the names present — anything under about 60% is worth checking by hand.'
              : 'Extract a cast first and this can propose a POV for every scene.')),
          unassignedSuggestions.length
            ? h('button.btn.btn--primary', {
              onclick: () => {
                store.update((d) => {
                  for (const s of unassignedSuggestions) {
                    const scene = d.scenes.find((x) => x.id === s.sceneId);
                    if (scene && !scene.povId) scene.povId = s.characterId;
                  }
                });
                toast(`POV set on ${unassignedSuggestions.length} scenes`, { kind: 'success' });
                refresh();
              },
            }, icon('check'), `Apply all ${unassignedSuggestions.length}`)
            : null),
        project.characters.length === 0
          ? h('button.btn', { onclick: () => navigate('distill', 'cast') }, icon('users'), 'Go to cast extraction')
          : unassignedSuggestions.length
            ? h('div.table-wrap', { style: { maxHeight: '20rem' } },
              h('table.grid', null,
                h('thead', null, h('tr', null,
                  h('th', null, 'Scene'), h('th', null, 'Suggested POV'), h('th', null, 'Confidence'), h('th', null, ''))),
                h('tbody', null, unassignedSuggestions.map((s) => {
                  const scene = project.scenes.find((x) => x.id === s.sceneId);
                  return h('tr', null,
                    h('td', null, truncate(scene?.title || '—', 34)),
                    h('td', null, s.name),
                    h('td.num', null, `${Math.round(s.confidence * 100)}%`),
                    h('td', null, h('button.btn.btn--sm', {
                      onclick: () => {
                        store.update((d) => {
                          const target = d.scenes.find((x) => x.id === s.sceneId);
                          if (target) target.povId = s.characterId;
                        });
                        refresh();
                      },
                    }, 'Apply')));
                }))))
            : h('p.small.muted', null, 'No scene names a cast member clearly enough to guess. Assign POV on the board.'))
      : null,

    h('section.card.card--flush', null,
      h('div.table-wrap', { style: { maxHeight: '32rem' } },
        h('table.grid', null,
          h('thead', null, h('tr', null,
            h('th', null, '#'), h('th', null, 'Scene'), h('th', null, 'Words'),
            h('th', null, 'Dialogue'), h('th', null, 'Names in scene'), h('th', null, 'Opens'))),
          h('tbody', null, rows.map(({ scene, i, read }) =>
            h('tr', { style: { cursor: 'pointer' }, onclick: () => navigate('scenes', scene.id) },
              h('td.num', null, String(i + 1)),
              h('td', null, truncate(scene.title, 34)),
              h('td.num', null, formatNumber(read.words)),
              h('td.num', null, `${Math.round(read.dialogueRatio * 100)}%`),
              h('td.faint', null, read.names.slice(0, 3).map((n) => n.name).join(', ') || '—'),
              h('td.faint', null, truncate(read.opening, 60) || '—')))))),
      h('p.tiny.faint', { style: { padding: 'var(--sp-3) var(--sp-4)' } },
        'Click any row to open that scene and set POV, goal, conflict and turn.')),
  ];
}

/* ---- Stage 3: cast ---- */

function castStage(project, refresh) {
  if (!project.scenes.length) return [needsIngest()];

  const candidates = extractCast(project.scenes);
  const existing = new Set(project.characters.map((c) => c.name.toLowerCase()));
  const fresh = candidates.filter((c) => !existing.has(c.name.toLowerCase()));

  return [
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'Recurring names'),
          h('p', null,
            'Ranked by how many scenes they appear in, not raw mentions — a name in forty scenes is a character, '
            + 'a name mentioned forty times in one scene is usually a place.')),
        fresh.length
          ? h('button.btn.btn--primary', {
            onclick: () => {
              store.update((d) => {
                const added = castToCharacters(fresh.slice(0, 8));
                added.forEach((c, i) => { c.color = POV_COLORS[(d.characters.length + i) % POV_COLORS.length]; });
                d.characters.push(...added);
              });
              toast(`${Math.min(fresh.length, 8)} characters added`, { kind: 'success' });
              refresh();
              navigate('characters');
            },
          }, icon('plus'), `Add top ${Math.min(fresh.length, 8)}`)
          : null),
      candidates.length
        ? h('div.table-wrap', { style: { maxHeight: '28rem' } },
          h('table.grid', null,
            h('thead', null, h('tr', null,
              h('th', null, 'Name'), h('th', null, 'Scenes'), h('th', null, 'Mentions'),
              h('th', null, 'Span'), h('th', null, ''))),
            h('tbody', null, candidates.map((c) => {
              const already = existing.has(c.name.toLowerCase());
              return h('tr', null,
                h('td', null, c.name),
                h('td.num', null, String(c.scenes)),
                h('td.num', null, String(c.mentions)),
                h('td.num', null, `${Math.round(c.span * 100)}%`),
                h('td', null, already
                  ? h('span.chip.chip--pos', null, 'in cast')
                  : h('button.btn.btn--sm', {
                    onclick: () => {
                      store.update((d) => {
                        const [character] = castToCharacters([c]);
                        character.role = d.characters.length ? 'major' : 'protagonist';
                        character.color = POV_COLORS[d.characters.length % POV_COLORS.length];
                        d.characters.push(character);
                      });
                      toast(`${c.name} added to the cast`, { kind: 'success' });
                      refresh();
                    },
                  }, icon('plus'), 'Add')));
            }))))
        : h('p.small.muted', null, 'No recurring proper nouns found. If the manuscript uses unusual naming, add the cast by hand.')),

    project.characters.length
      ? h('section.card', null,
        h('div.card-head', null,
          h('div', null, h('h3', null, 'Current cast')),
          h('button.btn.btn--sm', { onclick: () => navigate('characters') }, 'Edit', icon('chevronRight'))),
        h('div.row', null, project.characters.map((c) =>
          h('span.chip', { style: { color: c.color, borderColor: c.color } }, c.name || 'Unnamed'))))
      : null,
  ];
}

/* ---- Stage 4: chapter roll-up ---- */

function rollupStage(project, refresh) {
  if (!project.scenes.length) return [needsIngest()];
  const { chapters } = distill(project);
  const missing = project.scenes.filter((s) => !filled(s.summary)).length;

  return [
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'Chapters, assembled from scene summaries'),
          h('p', null, missing
            ? `${missing} scenes have no summary yet — those fall back to a machine-cut précis of their own opening and closing lines.`
            : 'Every scene has a summary, so these roll-ups are made of your words.')),
        missing
          ? h('button.btn.btn--sm', { onclick: () => navigate('distill', 'scene-mechanics') }, 'Fill them in')
          : null)),
    ...chapters.map((chapter, i) =>
      h('section.card', null,
        h('div.card-head', null,
          h('div', null,
            h('h3', null, chapter.title),
            h('p', null, `${chapter.scenes.length} scenes · ${formatNumber(chapter.words)} words`))),
        h('p.manuscript.small', null, chapter.summary))),
  ];
}

/* ---- Stages 5 & 6: proposals into the snowflake ---- */

function proposalStage(project, refresh, key) {
  if (!project.scenes.length) return [needsIngest()];
  const result = distill(project);
  const proposals = key === 'fourPage' ? result.fourPage : result.onePage;
  const labels = key === 'fourPage'
    ? ['Movement one', 'Movement two', 'Movement three', 'Movement four']
    : ['Setup', 'Disaster 1 block', 'Disaster 2 block', 'Disaster 3 block', 'Ending'];
  const rung = key === 'fourPage' ? 6 : 4;

  return [
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, `Proposed ${key === 'fourPage' ? 'four-page' : 'one-page'} synopsis`),
          h('p', null, `Scenes grouped by word count, not by chapter count — that is what exposes a lopsided middle. This writes into Snowflake rung ${rung}.`)),
        h('button.btn.btn--primary', {
          onclick: () => {
            store.update((d) => { d.snowflake[key] = proposals.slice(); });
            toast(`Rung ${rung} filled from the manuscript`, { kind: 'success' });
            refresh();
          },
        }, icon('arrowUp'), 'Accept all'))),
    ...proposals.map((text, i) =>
      h('section.card', null,
        h('div.card-head', null,
          h('div', null, h('h3', null, labels[i])),
          h('button.btn.btn--sm', {
            onclick: () => {
              store.update((d) => { d.snowflake[key][i] = text; });
              toast(`${labels[i]} accepted`, { kind: 'success' });
            },
          }, 'Accept')),
        h('p.manuscript.small', null, text || '—'),
        filled(project.snowflake[key][i])
          ? h('div.stack.stack--sm', null,
            h('span.label', null, 'Currently in rung ' + rung),
            h('p.small.muted', null, truncate(project.snowflake[key][i], 260)))
          : null)),
  ];
}

/* ---- Stage 7: spine ---- */

function spineStage(project, refresh) {
  if (!project.scenes.length) return [needsIngest()];
  const { spine, disasters } = distill(project);
  const rows = [
    ['setup', 'Setup', 'The first scene.'],
    ['disaster1', 'Disaster 1', 'Largest downward swing nearest the 25% mark.'],
    ['disaster2', 'Disaster 2', 'Nearest the 50% mark.'],
    ['disaster3', 'Disaster 3', 'Nearest the 75% mark.'],
    ['ending', 'Ending', 'The last scene.'],
  ];

  return [
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'The five-sentence spine, recovered'),
          h('p', null,
            disasters.length === 3
              ? 'Disasters are the scenes that enter positive and leave negative, closest to the quarter marks.'
              : `Only ${disasters.length} disaster${disasters.length === 1 ? '' : 's'} detected — set charge in/out on more scenes for a sharper read.`)),
        h('button.btn.btn--primary', {
          onclick: () => {
            store.update((d) => { d.snowflake.paragraph = { ...spine }; });
            toast('Rung 2 filled from the manuscript', { kind: 'success' });
            refresh();
          },
        }, icon('arrowUp'), 'Accept into rung 2')),
      h('div.stack', null, rows.map(([key, label, note]) =>
        h('div.finding', { dataset: { level: filled(spine[key]) ? 'good' : 'medium' } },
          h('span.finding-mark', null, filled(spine[key]) ? '✓' : '—'),
          h('div', null,
            h('p.finding-title', null, label),
            h('p.finding-body', null, spine[key] || 'Not recoverable from the current scene data.'),
            h('p.finding-fix', null, note)))))),
    filled(project.snowflake.paragraph.setup)
      ? h('section.card', null,
        h('div.card-head', null, h('div', null, h('h3', null, 'What rung 2 says now'))),
        h('div.stack.stack--sm', null, rows.map(([key, label]) =>
          h('p.small', null, h('strong', null, `${label}. `), project.snowflake.paragraph[key] || '—'))))
      : null,
  ];
}

/* ---- Stage 8: logline ---- */

function loglineStage(project, refresh) {
  if (!project.scenes.length) return [needsIngest()];
  const { logline } = distill(project);
  const words = countWords(logline);

  return [
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'The summit'),
          h('p', null, 'Assembled from the protagonist’s goal and the first and third disasters. It reads like a template because it is one — the shape is the point, the phrasing is yours.')),
        h('span.chip', null, `${words} words`)),
      h('p.manuscript', { style: { fontSize: 'var(--step-1)' } }, logline || 'Not enough recovered yet.'),
      h('div.row', null,
        h('button.btn.btn--primary', {
          disabled: !filled(logline),
          onclick: () => {
            store.update((d) => { d.snowflake.logline = logline; });
            toast('Rung 1 filled', { kind: 'success' });
            refresh();
          },
        }, icon('arrowUp'), 'Accept into rung 1'),
        h('button.btn', { onclick: () => navigate('snowflake', 'logline') }, 'Edit by hand', icon('edit')))),

    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'Now compare'),
          h('p', null, 'This is the test the whole method exists for.'))),
      h('div.grid-2', null,
        h('div.stack.stack--sm', null,
          h('span.label', null, 'What you set out to write'),
          h('p.manuscript.small', null, project.snowflake.logline || '— rung 1 is empty —')),
        h('div.stack.stack--sm', null,
          h('span.label', null, 'What the manuscript says'),
          h('p.manuscript.small', null, logline || '—'))),
      h('p.small.muted', null,
        'If those two disagree, the book has drifted — or it found something better than the plan. Deciding which is the work.'),
      h('div.row', null,
        h('button.btn', { onclick: () => navigate('analysis') }, icon('activity'), 'Run the diagnostics'),
        h('button.btn', { onclick: () => navigate('forge') }, icon('flask'), 'Fork an alt-novel from this'))),
  ];
}

/* ------------------------------------------------------------------ */

function needsIngest() {
  return empty('📄', 'Nothing ingested yet',
    'Load a manuscript at stage 1 and the rest of the ladder wakes up.',
    h('button.btn.btn--primary', { onclick: () => navigate('distill', 'ingest') }, icon('upload'), 'Go to ingest'));
}

function needsProject() {
  return h('div.view', null,
    empty('❄', 'No project open', 'Create one to distil into.',
      h('button.btn.btn--primary', {
        onclick: () => { store.createProject({ title: 'Distilled manuscript', origin: 'distill' }); navigate('distill', 'ingest'); },
      }, icon('plus'), 'New project')));
}

function medianOf(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}
