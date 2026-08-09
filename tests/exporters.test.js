import test from 'node:test';
import assert from 'node:assert/strict';

import { toMarkdown, toCSV, toJSON, toReport, FORMATS } from '../src/core/exporters.js';
import { normalizeProject, makeScene } from '../src/core/model.js';
import { makeTestProject } from './fixtures.js';

test('toMarkdown includes every rung heading', () => {
  const md = toMarkdown(makeTestProject({ scenes: 6 }));
  for (const heading of ['One-sentence summary', 'One-paragraph summary', 'Characters', 'One-page synopsis', 'Scene list']) {
    assert.ok(md.includes(heading), `missing "${heading}"`);
  }
});

test('toMarkdown renders an empty project without throwing', () => {
  const md = toMarkdown(normalizeProject({}));
  assert.ok(md.includes('Not written yet.'));
  assert.ok(md.includes('No characters yet.'));
});

test('toMarkdown escapes pipes so the scene table stays valid', () => {
  const project = normalizeProject({
    scenes: [makeScene({ title: 'A | B', summary: 'has | a pipe' })],
  });
  const md = toMarkdown(project);
  assert.ok(md.includes('A \\| B'));
  assert.ok(md.includes('has \\| a pipe'));
});

test('toMarkdown collapses newlines inside table cells', () => {
  const project = normalizeProject({
    scenes: [makeScene({ title: 'T', summary: 'line one\nline two' })],
  });
  const row = toMarkdown(project).split('\n').find((l) => l.includes('line one'));
  assert.ok(row.includes('line one line two'), row);
});

test('toCSV emits a header plus one row per scene', () => {
  const project = makeTestProject({ scenes: 5 });
  const lines = toCSV(project).trim().split('\r\n');
  assert.equal(lines.length, 6);
  assert.ok(lines[0].startsWith('#,Chapter,Scene,POV'));
});

test('toCSV quotes cells containing commas, quotes or newlines', () => {
  const project = normalizeProject({
    scenes: [makeScene({ title: 'a,b', summary: 'she said "no"' })],
  });
  const csv = toCSV(project);
  assert.ok(csv.includes('"a,b"'));
  assert.ok(csv.includes('"she said ""no"""'));
});

test('toJSON round-trips through normalizeProject', () => {
  const project = makeTestProject({ scenes: 8, characters: 3 });
  const restored = normalizeProject(JSON.parse(toJSON(project)));
  assert.equal(restored.title, project.title);
  assert.equal(restored.scenes.length, project.scenes.length);
  assert.equal(restored.characters.length, project.characters.length);
  assert.equal(restored.snowflake.logline, project.snowflake.logline);
});

test('toReport lists measurements, findings and the ladder', () => {
  const report = toReport(makeTestProject({ scenes: 12 }));
  assert.ok(report.includes('## Measurements'));
  assert.ok(report.includes('## Findings'));
  assert.ok(report.includes('## Snowflake ladder'));
  assert.ok(report.includes('| Scenes |'));
});

test('toReport handles an empty project', () => {
  const report = toReport(normalizeProject({}));
  assert.ok(report.includes('No scenes'));
});

test('every declared format builds a non-empty string', () => {
  const project = makeTestProject({ scenes: 6 });
  for (const format of FORMATS) {
    const out = format.build(project);
    assert.equal(typeof out, 'string', format.id);
    assert.ok(out.length > 10, `${format.id} produced ${out.length} chars`);
  }
});
