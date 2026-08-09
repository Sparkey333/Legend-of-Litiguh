import test from 'node:test';
import assert from 'node:assert/strict';

import { STEPS, ladder, overallProgress, coach, stepProgress } from '../src/methods/snowflake.js';
import { normalizeProject, makeProject, makeCharacter, makeScene } from '../src/core/model.js';
import { makeTestProject } from './fixtures.js';

test('there are ten rungs, numbered 1..10', () => {
  assert.equal(STEPS.length, 10);
  assert.deepEqual(STEPS.map((s) => s.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test('every rung measures an empty project at zero', () => {
  const empty = makeProject();
  for (const rung of ladder(empty)) {
    assert.equal(rung.ratio, 0, `${rung.id} should start empty`);
    assert.equal(rung.state, 'empty');
  }
  assert.equal(overallProgress(empty).percent, 0);
});

test('every rung stays within 0..1 on a populated project', () => {
  const project = makeTestProject({ scenes: 40, characters: 4 });
  for (const rung of ladder(project)) {
    assert.ok(rung.ratio >= 0 && rung.ratio <= 1, `${rung.id} = ${rung.ratio}`);
  }
});

test('a tight logline scores full marks and a bloated one is penalised', () => {
  const step = STEPS[0];
  const tight = makeProject();
  tight.snowflake.logline = 'A cartographer must finish the map that erased her.';
  assert.equal(stepProgress(tight, step).ratio, 1);

  const bloated = makeProject();
  bloated.snowflake.logline = Array.from({ length: 60 }, (_, i) => `word${i}`).join(' ');
  const score = stepProgress(bloated, step).ratio;
  assert.ok(score < 1 && score > 0, `expected a partial score, got ${score}`);
});

test('the paragraph rung scores by how many of the five sentences exist', () => {
  const step = STEPS[1];
  const p = makeProject();
  p.snowflake.paragraph.setup = 'a';
  p.snowflake.paragraph.disaster1 = 'b';
  assert.ok(Math.abs(stepProgress(p, step).ratio - 0.4) < 1e-9);
});

test('overall progress rises as rungs are filled', () => {
  const before = overallProgress(makeProject()).percent;
  const after = overallProgress(makeTestProject({ scenes: 40, characters: 4 })).percent;
  assert.ok(after > before);
  assert.ok(after <= 100);
});

test('overallProgress names the next incomplete rung', () => {
  const p = makeProject();
  p.snowflake.logline = 'A cartographer must finish the map that erased her.';
  const { nextStep } = overallProgress(p);
  assert.equal(nextStep.id, 'paragraph');
});

test('coach flags an over-long logline', () => {
  const p = makeProject();
  p.snowflake.logline = Array.from({ length: 40 }, () => 'word').join(' ');
  const titles = coach(p).map((c) => c.title);
  assert.ok(titles.some((t) => /40 words/.test(t)), titles.join(' | '));
});

test('coach flags scenes built before the spine exists', () => {
  const p = normalizeProject({
    scenes: [makeScene({ summary: 'x' }), makeScene({ summary: 'y' })],
    snowflake: { paragraph: { setup: 'only this' } },
  });
  const titles = coach(p).map((c) => c.title);
  assert.ok(titles.some((t) => /before the spine/.test(t)), titles.join(' | '));
});

test('coach flags a cast with no protagonist', () => {
  const p = normalizeProject({ characters: [makeCharacter({ name: 'A', role: 'major' })] });
  const titles = coach(p).map((c) => c.title);
  assert.ok(titles.some((t) => /No protagonist/.test(t)), titles.join(' | '));
});

test('coach always returns at least one item', () => {
  assert.ok(coach(makeProject()).length >= 1);
  assert.ok(coach(makeTestProject()).length >= 1);
});

test('coach degrades to encouragement when nothing is wrong', () => {
  const p = makeTestProject({ scenes: 12, characters: 3 });
  // Fill in the things coach complains about.
  for (const c of p.characters) c.epiphany = 'learns something';
  const levels = new Set(coach(p).map((c) => c.level));
  assert.ok(!levels.has('high'), 'no high-severity findings on a tidy project');
});
