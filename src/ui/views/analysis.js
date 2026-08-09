import { h, icon, stat, empty } from '../dom.js';
import { navigate } from '../router.js';
import { finding } from './dashboard.js';
import { analyze, healthScore, positions } from '../../methods/analysis.js';
import { valueCurve, pacingBars, povBar, disasterRuler } from '../charts.js';
import { exportProject } from '../../core/exporters.js';
import { toast } from '../feedback.js';
import { formatNumber, formatWords } from '../../core/util.js';

export function analysisView({ project }) {
  if (!project) return needsProject();
  if (!project.scenes.length) return emptyState();

  const report = analyze(project);
  const m = report.metrics;
  const health = healthScore(project);
  const pos = positions(project.scenes);
  const disasterPositions = report.series.disasters.map((i) => pos[i]?.mid ?? 0);

  return h('div.view.view--wide', null,
    h('header.view-head', null,
      h('div.row.row--between', null,
        h('div', null,
          h('span.eyebrow', null, 'Diagnostics'),
          h('h1', null, 'Structure')),
        h('button.btn', {
          onclick: () => {
            exportProject(project, 'report');
            toast('Structure report downloaded', { kind: 'success' });
          },
        }, icon('download'), 'Export report')),
      h('p', null, 'Measurements first, then findings. Every finding names the fix.')),

    /* ---- Numbers ---- */
    h('div.grid-3', null,
      h('div.stat', null,
        h('span.stat-label', null, 'Structural health'),
        h('span.stat-value', null, String(health.score)),
        h('span.stat-note', null, health.label)),
      stat('Scenes', formatNumber(m.sceneCount), m.chapterCount ? `${m.chapterCount} chapters` : 'no chapters set'),
      stat('Words', formatWords(m.words.total), m.words.target ? `${Math.round((m.words.total / m.words.target) * 100)}% of target` : 'no target set'),
      stat('Median scene', formatNumber(m.scene.medianWords), `longest ${formatWords(m.scene.longest)}`),
      stat('Turns', `${m.turns.rising}↑ ${m.turns.falling}↓`, `${m.turns.flat} flat`),
      stat('Cast', formatNumber(m.characters.total), `${m.characters.major} major`)),

    /* ---- Value curve ---- */
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'Value curve'),
          h('p', null, 'Cumulative charge across the book. Every scene that turns moves the line; flat scenes leave it level. Marked points are the detected disasters.'))),
      valueCurve(report.series.curve, {
        disasters: report.series.disasters,
        labels: report.series.disasters.reduce((acc, idx, i) => { acc[idx] = `D${i + 1}`; return acc; }, {}),
      })),

    /* ---- Disaster placement ---- */
    disasterPositions.length
      ? h('section.card', null,
        h('div.card-head', null,
          h('div', null,
            h('h3', null, 'Disaster placement'),
            h('p', null, 'Measured by cumulative word count, not scene number. The bands are the Snowflake’s quarter marks.'))),
        disasterRuler(disasterPositions))
      : null,

    /* ---- Pacing ---- */
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, 'Pacing'),
          h('p', null, 'Scene length in order. Green turns positive, red turns negative, grey does not turn at all.'))),
      pacingBars(report.series.lengths, report.series.turns, { median: m.scene.medianWords })),

    /* ---- POV ---- */
    m.pov.length
      ? h('section.card', null,
        h('div.card-head', null,
          h('div', null,
            h('h3', null, 'Point of view'),
            h('p', null, 'Share of scenes by POV character.')),
          h('button.btn.btn--sm', { onclick: () => navigate('characters') }, 'Cast', icon('chevronRight'))),
        povBar(m.pov),
        h('div.table-wrap', null,
          h('table.grid', null,
            h('thead', null, h('tr', null, h('th', null, 'POV'), h('th', null, 'Scenes'), h('th', null, 'Share'), h('th', null, 'Words'))),
            h('tbody', null, m.pov.map((row) =>
              h('tr', null,
                h('td', { style: { color: row.color } }, row.name),
                h('td.num', null, String(row.scenes)),
                h('td.num', null, `${Math.round(row.share * 100)}%`),
                h('td.num', null, formatNumber(row.words))))))))
      : null,

    /* ---- Findings ---- */
    h('section.card', null,
      h('div.card-head', null,
        h('div', null,
          h('h3', null, `Findings · ${report.findings.length}`),
          h('p', null, 'Ordered by how much they are likely to cost you in revision.'))),
      h('div.stack.stack--sm', null, report.findings.map((f) => finding(f)))),
  );
}

function emptyState() {
  return h('div.view', null,
    h('header.view-head', null,
      h('span.eyebrow', null, 'Diagnostics'),
      h('h1', null, 'Structure')),
    empty('📈', 'Nothing to measure yet',
      'Diagnostics read from the scene list. Build one at rung 8, or ingest a manuscript and let distillation cut it.',
      h('div.row', null,
        h('button.btn.btn--primary', { onclick: () => navigate('scenes') }, icon('layers'), 'Scene board'),
        h('button.btn', { onclick: () => navigate('distill', 'ingest') }, icon('scissors'), 'Ingest a manuscript'))));
}

function needsProject() {
  return h('div.view', null, empty('❄', 'No project open', 'Create a project first.'));
}
