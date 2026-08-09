import test from 'node:test';
import assert from 'node:assert/strict';

import {
  analyze, metrics, chargeCurve, sceneTurn, positions,
  longestMonotoneRun, povBreakdown, healthScore, sceneWords,
} from '../src/methods/analysis.js';
import { normalizeProject, makeScene, makeCharacter } from '../src/core/model.js';
import { makeTestProject } from './fixtures.js';

test('sceneTurn reads the charge pair', () => {
  assert.equal(sceneTurn(makeScene({ chargeIn: '+', chargeOut: '-' })), -1);
  assert.equal(sceneTurn(makeScene({ chargeIn: '-', chargeOut: '+' })), 1);
  assert.equal(sceneTurn(makeScene({ chargeIn: '+', chargeOut: '+' })), 0);
});

test('sceneWords prefers real prose over the estimate', () => {
  assert.equal(sceneWords(makeScene({ text: 'one two', wordsEst: 500 })), 2);
  assert.equal(sceneWords(makeScene({ text: '', wordsEst: 500 })), 500);
});

test('chargeCurve accumulates the turns', () => {
  const scenes = [
    makeScene({ chargeIn: '-', chargeOut: '+' }),
    makeScene({ chargeIn: '-', chargeOut: '+' }),
    makeScene({ chargeIn: '+', chargeOut: '-' }),
  ];
  assert.deepEqual(chargeCurve(scenes), [1, 2, 1]);
});

test('positions are cumulative fractions bounded by 0 and 1', () => {
  const scenes = [
    makeScene({ wordsEst: 100 }),
    makeScene({ wordsEst: 300 }),
  ];
  const pos = positions(scenes);
  assert.equal(pos[0].start, 0);
  assert.ok(Math.abs(pos[1].end - 1) < 1e-9);
  assert.ok(pos[0].mid > 0 && pos[0].mid < pos[1].mid);
});

test('longestMonotoneRun finds an unbroken streak', () => {
  const rising = makeScene({ chargeIn: '-', chargeOut: '+' });
  const falling = makeScene({ chargeIn: '+', chargeOut: '-' });
  const run = longestMonotoneRun([rising, rising, rising, rising, falling]);
  assert.equal(run.length, 4);
  assert.equal(run.dir, 1);
  assert.equal(run.start, 0);
});

test('longestMonotoneRun is not fooled by flat scenes', () => {
  const rising = makeScene({ chargeIn: '-', chargeOut: '+' });
  const flat = makeScene({ chargeIn: '+', chargeOut: '+' });
  const run = longestMonotoneRun([rising, rising, flat, rising, rising]);
  assert.equal(run.length, 2, 'a flat scene breaks the run');
});

test('povBreakdown shares sum to one', () => {
  const project = makeTestProject({ scenes: 9, characters: 3 });
  const rows = povBreakdown(project);
  const total = rows.reduce((a, r) => a + r.share, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);
  assert.equal(rows.reduce((a, r) => a + r.scenes, 0), 9);
});

test('povBreakdown labels unassigned scenes', () => {
  const project = normalizeProject({ scenes: [makeScene({}), makeScene({})] });
  const rows = povBreakdown(project);
  assert.equal(rows[0].name, 'Unassigned');
});

test('metrics counts turns in all three directions', () => {
  const project = normalizeProject({
    scenes: [
      makeScene({ chargeIn: '-', chargeOut: '+' }),
      makeScene({ chargeIn: '+', chargeOut: '-' }),
      makeScene({ chargeIn: '+', chargeOut: '+' }),
    ],
  });
  const m = metrics(project);
  assert.deepEqual(m.turns, { rising: 1, falling: 1, flat: 1 });
});

test('analyze on an empty project explains itself instead of throwing', () => {
  const report = analyze(normalizeProject({}));
  assert.equal(report.findings.length, 1);
  assert.match(report.findings[0].title, /No scenes/);
  assert.deepEqual(report.series.curve, []);
});

test('analyze flags scenes that do not turn', () => {
  const project = normalizeProject({
    scenes: Array.from({ length: 6 }, () => makeScene({ chargeIn: '+', chargeOut: '+', summary: 'x' })),
  });
  const titles = analyze(project).findings.map((f) => f.title);
  assert.ok(titles.some((t) => /do not turn/.test(t)), titles.join(' | '));
});

test('analyze flags a long monotone run', () => {
  const project = normalizeProject({
    scenes: Array.from({ length: 8 }, () => makeScene({ chargeIn: '-', chargeOut: '+', summary: 'x' })),
  });
  const titles = analyze(project).findings.map((f) => f.title);
  assert.ok(titles.some((t) => /in a row turn positive/.test(t)), titles.join(' | '));
});

test('analyze approves well-placed disasters', () => {
  const project = makeTestProject({ scenes: 12 });
  const report = analyze(project);
  const good = report.findings.find((f) => /quarter marks/.test(f.title));
  assert.ok(good, report.findings.map((f) => f.title).join(' | '));
  assert.equal(good.level, 'good');
});

test('analyze flags an over-long scene against the median', () => {
  const scenes = Array.from({ length: 10 }, () => makeScene({ wordsEst: 1000, summary: 'x', chargeIn: '+', chargeOut: '-' }));
  scenes[4].wordsEst = 9000;
  const titles = analyze(normalizeProject({ scenes })).findings.map((f) => f.title);
  assert.ok(titles.some((t) => /longer than the median/.test(t)), titles.join(' | '));
});

test('analyze flags a dominant POV', () => {
  const cast = [
    makeCharacter({ id: 'a', name: 'A', role: 'protagonist' }),
    makeCharacter({ id: 'b', name: 'B' }),
    makeCharacter({ id: 'c', name: 'C' }),
  ];
  const scenes = Array.from({ length: 20 }, (_, i) => makeScene({
    povId: i < 17 ? 'a' : i < 19 ? 'b' : 'c',
    summary: 'x',
    chargeIn: '+',
    chargeOut: '-',
    wordsEst: 1000,
  }));
  const titles = analyze(normalizeProject({ characters: cast, scenes })).findings.map((f) => f.title);
  assert.ok(titles.some((t) => /holds \d+% of scenes/.test(t)), titles.join(' | '));
});

test('findings are ordered by severity', () => {
  const report = analyze(makeTestProject({ scenes: 20 }));
  const rank = { high: 0, medium: 1, low: 2, good: 3 };
  const levels = report.findings.map((f) => rank[f.level]);
  assert.deepEqual(levels, [...levels].sort((a, b) => a - b));
});

test('healthScore is bounded and labelled', () => {
  assert.deepEqual(healthScore(normalizeProject({})), { score: 0, label: 'No structure yet' });
  const good = healthScore(makeTestProject({ scenes: 12 }));
  assert.ok(good.score >= 0 && good.score <= 100);
  assert.ok(good.label.length > 0);
});

test('every finding carries a title, body and a target view', () => {
  const report = analyze(makeTestProject({ scenes: 20 }));
  for (const f of report.findings) {
    assert.ok(f.title, 'has a title');
    assert.ok(f.body, 'has a body');
    assert.ok(f.view, 'has a destination');
    assert.ok(['high', 'medium', 'low', 'good'].includes(f.level));
  }
});
