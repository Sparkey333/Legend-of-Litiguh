import { h, icon, stat, meterBar, empty } from '../dom.js';
import { makeSlot } from '../live.js';
import { navigate } from '../router.js';
import { overallProgress, coach } from '../../methods/snowflake.js';
import { analyze, healthScore } from '../../methods/analysis.js';
import { provenanceLabel } from '../../methods/altnovel.js';
import { ladderSpark, valueCurve } from '../charts.js';
import { formatNumber, formatWords, relativeTime, filled } from '../../core/util.js';
import * as store from '../../core/store.js';

export function dashboardView({ project }) {
  if (!project) return welcome();

  const progress = overallProgress(project);
  const report = analyze(project);
  const health = healthScore(project);
  const nudges = coach(project);
  const words = report.metrics.words;

  // Live slots must re-read from the store: a silent update (typing) replaces
  // the project object, so the one captured at render time goes stale.
  const progressSlot = makeSlot(() => {
    const live = overallProgress(store.activeProject() || project);
    return h('div.stack.stack--sm', null,
      h('div.row.row--between', null,
        h('span.stat-label', null, 'Ladder complete'),
        h('span.mono.small', null, `${live.percent}%`)),
      meterBar(live.percent),
      live.nextStep
        ? h('p.tiny.muted', null, `Next: step ${live.nextStep.n} — ${live.nextStep.title}`)
        : h('p.tiny.muted', null, 'All ten rungs complete.'));
  });

  return h('div.view', null,
    /* ---- Hero ---- */
    h('header.view-head', null,
      h('span.eyebrow', null,
        project.origin === 'distill' ? 'Fractal Distillation' : 'Snowflake Method',
        provenanceLabel(project) ? ` · ${provenanceLabel(project)}` : ''),
      h('h1', null, project.title),
      h('p', null,
        filled(project.author) ? `${project.author} · ` : '',
        `${formatNumber(report.metrics.sceneCount)} scenes · `,
        `${formatWords(words.total)} of ${formatWords(words.target || 0)} words · `,
        `edited ${relativeTime(project.updatedAt)}`)),

    /* ---- Top row ---- */
    h('div.grid-3', null,
      h('div.card', null, progressSlot.node),
      h('div.stat', null,
        h('span.stat-label', null, 'Structural health'),
        h('span.stat-value', null, String(health.score)),
        h('span.stat-note', null, health.label)),
      stat('Scenes that turn',
        `${report.metrics.turns.rising + report.metrics.turns.falling}/${report.metrics.sceneCount || 0}`,
        report.metrics.turns.flat ? `${report.metrics.turns.flat} flat` : 'every scene changes something')),

    /* ---- Two directions ---- */
    h('div.grid-2', null,
      directionCard({
        eyebrow: 'Downward',
        title: 'Construct',
        body: 'Climb the ten rungs from a single sentence to a finished draft. Each rung is measured, so progress is real rather than declared.',
        cta: 'Open the ladder',
        onGo: () => navigate('snowflake'),
        marks: ladderSpark(progress.rungs.map((r) => r.ratio), { labels: progress.rungs.map((r) => r.short) }),
      }),
      directionCard({
        eyebrow: 'Upward',
        title: 'Distil',
        body: 'Feed in a manuscript and walk the ladder backwards — scenes, cast, chapter roll-up, spine, logline. What comes out is the book you actually wrote.',
        cta: 'Open distillation',
        onGo: () => navigate('distill'),
        marks: report.series.curve.length
          ? valueCurve(report.series.curve, { disasters: report.series.disasters, height: 92 })
          : h('p.tiny.faint', null, 'No manuscript ingested yet.'),
      })),

    /* ---- Coaching ---- */
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'What to do next'),
          h('p', null, 'Derived from the ladder and the scene list — not a checklist, a diagnosis.')),
        h('button.btn.btn--sm', { onclick: () => navigate('analysis') }, 'Full report', icon('chevronRight'))),
      h('div.stack.stack--sm', null,
        nudges.slice(0, 4).map((n) => finding(n)))),

    /* ---- Cast strip ---- */
    project.characters.length
      ? h('section.card', null,
        h('div.card-head', null,
          h('div', null, h('h3', null, 'Cast')),
          h('button.btn.btn--sm', { onclick: () => navigate('characters') }, 'Open', icon('chevronRight'))),
        h('div.row', null, project.characters.slice(0, 10).map((c) =>
          h('button.chip', {
            style: { borderColor: c.color, color: c.color },
            onclick: () => navigate('characters', c.id),
          }, c.name || 'Unnamed'))))
      : null,
  );
}

function directionCard({ eyebrow, title, body, cta, onGo, marks }) {
  return h('section.card.card--raised', null,
    h('div.stack.stack--sm', null,
      h('span.eyebrow', null, eyebrow),
      h('h3', null, title),
      h('p.small.muted', null, body)),
    marks,
    h('button.btn.btn--primary', { onclick: onGo }, cta, icon('chevronRight')));
}

export function finding(f, { onGo } = {}) {
  const mark = { high: '⚠', medium: '◆', low: '·', good: '✓' }[f.level] || '·';
  return h('div.finding', { dataset: { level: f.level } },
    h('span.finding-mark', { 'aria-hidden': 'true' }, mark),
    h('div', null,
      h('p.finding-title', null, f.title),
      h('p.finding-body', null, f.body),
      f.fix ? h('p.finding-fix', null, f.fix) : null,
      f.view
        ? h('button.btn.btn--ghost.btn--sm', {
          style: { marginTop: 'var(--sp-2)', padding: '0.2rem 0' },
          onclick: () => (onGo ? onGo(f) : navigate(f.view)),
        }, 'Go there', icon('chevronRight'))
        : null));
}

function welcome() {
  return h('div.view', null,
    h('header.view-head', null,
      h('span.eyebrow', null, 'Legend of Litiguh'),
      h('h1', null, 'Two directions on one ladder'),
      h('p.measure', null,
        'The Snowflake Method climbs down from a single sentence to a finished draft. '
        + 'Fractal Distillation climbs the same ladder in reverse, taking a finished manuscript apart '
        + 'until its skeleton is visible. Start at either end.')),
    h('div.grid-2', null,
      h('section.card.card--raised', null,
        h('span.eyebrow', null, 'Downward'),
        h('h3', null, 'Start a new novel'),
        h('p.small.muted', null, 'Answer five questions and the forge writes you a five-sentence spine to argue with.'),
        h('button.btn.btn--primary', { onclick: () => navigate('forge') }, icon('flask'), 'Open the forge')),
      h('section.card.card--raised', null,
        h('span.eyebrow', null, 'Upward'),
        h('h3', null, 'Take a manuscript apart'),
        h('p.small.muted', null, 'Paste or drop a draft. It gets cut at its own seams and distilled back to one line.'),
        h('button.btn.btn--primary', { onclick: () => navigate('distill') }, icon('scissors'), 'Open distillation'))),
    empty('❄', 'No projects yet',
      'Everything you make lives in this browser only — nothing is uploaded. Export a JSON project file to move between machines.',
      h('button.btn', { onclick: () => { store.createProject(); navigate('snowflake'); } },
        icon('plus'), 'Create a blank project')));
}
