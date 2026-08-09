// Inline SVG charts. No library — these are small, and staying dependency-free
// keeps the whole app openable from a file:// URL.
//
// Colour comes from CSS classes so both themes are handled by the stylesheet.

import { h } from './dom.js';
import { clamp } from '../core/util.js';

const W = 720;

/**
 * The value-shift staircase: cumulative charge across the book.
 * `disasters` are indices to mark.
 */
export function valueCurve(curve, { disasters = [], height = 180, labels = [] } = {}) {
  if (!curve.length) return emptyChart('No scenes to chart yet.');

  const pad = { top: 14, right: 14, bottom: 22, left: 30 };
  const innerW = W - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const max = Math.max(1, ...curve.map(Math.abs));
  const x = (i) => pad.left + (curve.length === 1 ? innerW / 2 : (i / (curve.length - 1)) * innerW);
  const y = (v) => pad.top + innerH / 2 - (v / max) * (innerH / 2);

  const points = curve.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');

  return h('svg.chart', {
    viewBox: `0 0 ${W} ${height}`,
    role: 'img',
    'aria-label': `Value curve across ${curve.length} scenes, ranging from ${Math.min(...curve)} to ${Math.max(...curve)}.`,
  },
  h('line.baseline', { x1: pad.left, y1: y(0), x2: W - pad.right, y2: y(0) }),
  h('text', { x: 4, y: y(max) + 3 }, `+${max}`),
  h('text', { x: 4, y: y(-max) + 3 }, `-${max}`),
  h('text', { x: 10, y: y(0) + 3 }, '0'),
  h('polyline.curve', { points }),
  ...disasters.map((i) => (curve[i] === undefined ? null : h('g', null,
    h('line', { x1: x(i), y1: pad.top, x2: x(i), y2: pad.top + innerH, stroke: 'var(--ember-500)', 'stroke-width': '1', 'stroke-dasharray': '3 3', opacity: '0.6' }),
    h('circle.marker', { cx: x(i), cy: y(curve[i]), r: 4 }),
    h('text', { x: x(i) + 5, y: pad.top + 10, fill: 'var(--ember-500)' }, labels[i] || 'D')))),
  h('text', { x: pad.left, y: height - 6 }, 'start'),
  h('text', { x: W - pad.right - 18, y: height - 6 }, 'end'));
}

/** Per-scene word counts as bars, coloured by which way the scene turns. */
export function pacingBars(lengths, turns, { height = 150, median = 0 } = {}) {
  if (!lengths.length) return emptyChart('No scene lengths yet.');

  const pad = { top: 10, right: 10, bottom: 20, left: 34 };
  const innerW = W - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = Math.max(...lengths, 1);
  const slot = innerW / lengths.length;
  const barW = Math.max(1.5, Math.min(slot - 1.5, 22));

  const medianY = median ? pad.top + innerH - (median / max) * innerH : null;

  return h('svg.chart', {
    viewBox: `0 0 ${W} ${height}`,
    role: 'img',
    'aria-label': `Scene lengths for ${lengths.length} scenes, longest ${max} words.`,
  },
  h('line.axis', { x1: pad.left, y1: pad.top + innerH, x2: W - pad.right, y2: pad.top + innerH }),
  h('text', { x: 2, y: pad.top + 6 }, String(max)),
  medianY != null ? h('g', null,
    h('line.baseline', { x1: pad.left, y1: medianY, x2: W - pad.right, y2: medianY }),
    h('text', { x: W - pad.right - 46, y: medianY - 3 }, `median ${median}`)) : null,
  ...lengths.map((len, i) => {
    const barH = Math.max(1, (len / max) * innerH);
    const cls = turns[i] > 0 ? 'bar-pos' : turns[i] < 0 ? 'bar-neg' : 'bar-flat';
    return h('rect', {
      class: cls,
      x: (pad.left + i * slot + (slot - barW) / 2).toFixed(1),
      y: (pad.top + innerH - barH).toFixed(1),
      width: barW.toFixed(1),
      height: barH.toFixed(1),
      rx: Math.min(2, barW / 2),
      opacity: '0.85',
    }, h('title', null, `Scene ${i + 1}: ${len} words, ${turns[i] > 0 ? 'turns positive' : turns[i] < 0 ? 'turns negative' : 'flat'}`));
  }));
}

/** Horizontal 100% stacked bar of POV share. */
export function povBar(rows, { height = 34 } = {}) {
  const total = rows.reduce((a, r) => a + r.scenes, 0);
  if (!total) return emptyChart('No POV data yet.');

  let x = 0;
  return h('svg.chart', {
    viewBox: `0 0 ${W} ${height}`,
    preserveAspectRatio: 'none',
    role: 'img',
    style: { height: `${height}px` },
    'aria-label': `POV share: ${rows.map((r) => `${r.name} ${Math.round(r.share * 100)}%`).join(', ')}.`,
  }, rows.map((row) => {
    const w = (row.scenes / total) * W;
    const rect = h('rect', {
      x: x.toFixed(1),
      y: 0,
      width: Math.max(0, w - 1).toFixed(1),
      height,
      rx: 3,
      fill: row.color,
      opacity: row.povId ? '0.85' : '0.3',
    }, h('title', null, `${row.name}: ${row.scenes} scenes (${Math.round(row.share * 100)}%)`));
    x += w;
    return rect;
  }));
}

/** Where the three disasters land against the 25/50/75 ideal. */
export function disasterRuler(positionsPct, { height = 62 } = {}) {
  const pad = { left: 24, right: 24 };
  const innerW = W - pad.left - pad.right;
  const x = (p) => pad.left + clamp(p, 0, 1) * innerW;
  const marks = [0.25, 0.5, 0.75];
  const lineY = 30;

  return h('svg.chart', {
    viewBox: `0 0 ${W} ${height}`,
    role: 'img',
    'aria-label': `Disaster placement at ${positionsPct.map((p) => `${Math.round(p * 100)}%`).join(', ')} against ideal marks of 25, 50 and 75 percent.`,
  },
  ...marks.map((m) => h('rect.band', { x: x(m - 0.06), y: 10, width: x(m + 0.06) - x(m - 0.06), height: 40, rx: 4 })),
  h('line.axis', { x1: pad.left, y1: lineY, x2: W - pad.right, y2: lineY }),
  ...marks.map((m) => h('g', null,
    h('line.baseline', { x1: x(m), y1: 14, x2: x(m), y2: 46 }),
    h('text', { x: x(m), y: 58, 'text-anchor': 'middle' }, `${m * 100}%`))),
  ...positionsPct.map((p, i) => h('g', null,
    h('circle.marker', { cx: x(p), cy: lineY, r: 6 }),
    h('text', { x: x(p), y: 12, 'text-anchor': 'middle', fill: 'var(--ember-500)' }, `D${i + 1}`))));
}

/** Coverage of each rung as a small column chart. */
export function ladderSpark(values, { height = 60, labels = [] } = {}) {
  if (!values.length) return emptyChart('Nothing measured yet.');
  const pad = { top: 6, bottom: 16, left: 4, right: 4 };
  const innerW = W - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const slot = innerW / values.length;
  const barW = Math.min(slot - 4, 40);

  return h('svg.chart', {
    viewBox: `0 0 ${W} ${height}`,
    role: 'img',
    'aria-label': `Rung completion: ${values.map((v, i) => `${labels[i] || i + 1} ${Math.round(v * 100)}%`).join(', ')}.`,
  }, values.map((v, i) => {
    const barH = Math.max(2, v * innerH);
    return h('g', null,
      h('rect', {
        x: (pad.left + i * slot + (slot - barW) / 2).toFixed(1),
        y: (pad.top + innerH - barH).toFixed(1),
        width: barW.toFixed(1),
        height: barH.toFixed(1),
        rx: 3,
        fill: v >= 0.98 ? 'var(--accent)' : 'var(--accent)',
        opacity: v >= 0.98 ? '0.95' : String(0.28 + v * 0.5),
      }, h('title', null, `${labels[i] || `Step ${i + 1}`}: ${Math.round(v * 100)}%`)),
      h('text', {
        x: (pad.left + i * slot + slot / 2).toFixed(1),
        y: height - 4,
        'text-anchor': 'middle',
      }, String(i + 1)));
  }));
}

function emptyChart(message) {
  return h('p.tiny.faint', null, message);
}
