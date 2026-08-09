import test from 'node:test';
import assert from 'node:assert/strict';

import { forgePremise, applyOperator, OPERATORS, provenanceLabel } from '../src/methods/altnovel.js';
import { normalizeProject } from '../src/core/model.js';
import { filled } from '../src/core/util.js';
import { makeTestProject } from './fixtures.js';

const PREMISE = {
  who: 'a disgraced cartographer',
  want: 'finish the map her master died drawing',
  but: 'the last province was deliberately erased',
  because: 'she signed the erasure order herself',
  setting: 'the drowned archives of Litiguh',
  valueAxis: 'truth-lie',
};

test('forgePremise fills the spine and the logline', () => {
  const p = forgePremise(PREMISE);
  assert.ok(filled(p.snowflake.logline));
  for (const key of ['setup', 'disaster1', 'disaster2', 'disaster3', 'ending']) {
    assert.ok(filled(p.snowflake.paragraph[key]), `${key} is empty`);
  }
  assert.ok(filled(p.title));
  assert.equal(p.provenance.kind, 'premise');
});

test('forgePremise is deterministic for the same input', () => {
  const a = forgePremise(PREMISE);
  const b = forgePremise(PREMISE);
  assert.equal(a.snowflake.logline, b.snowflake.logline);
  assert.deepEqual(a.snowflake.paragraph, b.snowflake.paragraph);
  assert.equal(a.title, b.title);
});

test('forgePremise varies with the input', () => {
  const a = forgePremise(PREMISE);
  const b = forgePremise({ ...PREMISE, want: 'burn the archive before the tide turns' });
  assert.notEqual(a.snowflake.logline, b.snowflake.logline);
});

test('forgePremise seeds a protagonist and an antagonist', () => {
  const p = forgePremise(PREMISE);
  assert.equal(p.characters.length, 2);
  assert.equal(p.characters[0].role, 'protagonist');
  assert.equal(p.characters[1].role, 'antagonist');
  assert.equal(p.characters[0].goal, PREMISE.want);
});

test('forgePremise survives a nearly empty brief', () => {
  const p = forgePremise({ who: 'someone' });
  assert.ok(filled(p.snowflake.logline));
  assert.ok(filled(p.title));
});

test('every operator produces an independent project', () => {
  const source = makeTestProject({ scenes: 12, characters: 3 });
  for (const op of OPERATORS) {
    const options = {
      characterId: source.characters[1].id,
      axisId: 'love-hate',
      shapeId: 'in-medias-res',
    };
    const { project, notes } = applyOperator(source, op.id, options);
    const normalized = normalizeProject(project);

    assert.ok(notes.length > 0, `${op.id} explains itself`);
    assert.notEqual(normalized.id, source.id, `${op.id} mints a new id`);
    assert.match(normalized.title, /./, `${op.id} has a title`);
    assert.equal(normalized.provenance.operator, op.id);
    assert.equal(normalized.provenance.sourceId, source.id);

    // No id from the source may survive into the fork.
    const sourceSceneIds = new Set(source.scenes.map((s) => s.id));
    for (const scene of normalized.scenes) {
      assert.ok(!sourceSceneIds.has(scene.id), `${op.id} re-ids scene ${scene.id}`);
    }
    const sourceCharIds = new Set(source.characters.map((c) => c.id));
    for (const c of normalized.characters) {
      assert.ok(!sourceCharIds.has(c.id), `${op.id} re-ids character ${c.id}`);
    }
  }
});

test('operators never mutate the source project', () => {
  const source = makeTestProject({ scenes: 12, characters: 3 });
  const before = JSON.stringify(source);
  for (const op of OPERATORS) {
    applyOperator(source, op.id, {
      characterId: source.characters[1].id,
      axisId: 'love-hate',
      shapeId: 'reverse',
    });
  }
  assert.equal(JSON.stringify(source), before);
});

test('pov-swap promotes the chosen character and demotes the old lead', () => {
  const source = makeTestProject({ scenes: 8, characters: 3 });
  const target = source.characters[2];
  const { project } = applyOperator(source, 'pov-swap', { characterId: target.id });
  const leads = project.characters.filter((c) => c.role === 'protagonist');
  assert.equal(leads.length, 1);
  assert.equal(leads[0].name, target.name);
  const oldLead = project.characters.find((c) => c.name === source.characters[0].name);
  assert.equal(oldLead.role, 'antagonist');
});

test('pov-swap re-anchors scenes to the new lead', () => {
  const source = makeTestProject({ scenes: 9, characters: 3 });
  const target = source.characters[1];
  const { project } = applyOperator(source, 'pov-swap', { characterId: target.id });
  const newLead = project.characters.find((c) => c.role === 'protagonist');
  const oldLeadName = source.characters[0].name;
  const oldLeadSceneCount = source.scenes.filter((s) => s.povId === source.characters[0].id).length;
  const reassigned = project.scenes.filter((s) => s.povId === newLead.id).length;
  assert.ok(reassigned >= oldLeadSceneCount, `expected at least ${oldLeadSceneCount} scenes on ${newLead.name}`);
  assert.ok(oldLeadName);
});

test('mirror-arc flips every scene charge', () => {
  const source = makeTestProject({ scenes: 6 });
  const { project } = applyOperator(source, 'mirror-arc');
  source.scenes.forEach((scene, i) => {
    assert.equal(project.scenes[i].chargeIn, scene.chargeOut);
    assert.equal(project.scenes[i].chargeOut, scene.chargeIn);
  });
});

test('escalate raises the target length and rewrites the disasters', () => {
  const source = makeTestProject({ scenes: 6 });
  const { project } = applyOperator(source, 'escalate');
  assert.ok(project.targetWords > source.targetWords);
  assert.notEqual(project.snowflake.paragraph.disaster1, source.snowflake.paragraph.disaster1);
  assert.ok(project.snowflake.paragraph.disaster1.startsWith(source.snowflake.paragraph.disaster1.replace(/\.$/, '')));
});

test('regenre sets one value axis across the whole book', () => {
  const source = makeTestProject({ scenes: 10 });
  const { project } = applyOperator(source, 'regenre', { axisId: 'love-hate' });
  assert.ok(project.scenes.every((s) => s.valueAxis === 'love-hate'));
  assert.ok(filled(project.genre));
});

test('reorder keeps every scene and records its fabula position', () => {
  const source = makeTestProject({ scenes: 10 });
  for (const shape of ['reverse', 'in-medias-res', 'braided']) {
    const { project } = applyOperator(source, 'reorder', { shapeId: shape });
    assert.equal(project.scenes.length, source.scenes.length, shape);
    assert.ok(project.scenes.every((s) => s.tags.some((t) => /^fabula-\d+$/.test(t))), shape);
  }
});

test('reverse ordering actually reverses', () => {
  const source = makeTestProject({ scenes: 5 });
  const { project } = applyOperator(source, 'reorder', { shapeId: 'reverse' });
  assert.equal(project.scenes[0].title, source.scenes[4].title);
  assert.equal(project.scenes[4].title, source.scenes[0].title);
});

test('compress shortens the book and keeps the disasters', () => {
  const source = makeTestProject({ scenes: 20, characters: 4 });
  const { project } = applyOperator(source, 'compress');
  assert.ok(project.scenes.length < source.scenes.length);
  assert.ok(project.scenes.length > 0);
  assert.ok(project.targetWords < source.targetWords);
  assert.ok(project.characters.every((c) => c.role !== 'minor'));
});

test('displace clears settings and preserves them in the notes', () => {
  const source = makeTestProject({ scenes: 4 });
  source.scenes[0].place = 'The drowned archive';
  const { project } = applyOperator(source, 'displace');
  assert.ok(project.scenes.every((s) => s.place === ''));
  assert.match(project.notes, /drowned archive/);
});

test('an unknown operator is rejected loudly', () => {
  assert.throws(() => applyOperator(makeTestProject(), 'nonsense'), /Unknown operator/);
});

test('provenanceLabel describes each origin', () => {
  assert.equal(provenanceLabel({ provenance: null }), null);
  assert.match(provenanceLabel(forgePremise(PREMISE)), /premise/i);
  const { project } = applyOperator(makeTestProject(), 'escalate');
  assert.match(provenanceLabel(project), /Raise the ceiling/);
});
