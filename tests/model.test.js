import test from 'node:test';
import assert from 'node:assert/strict';

import {
  makeProject, makeScene, makeCharacter, normalizeProject,
  paragraphSentences, projectWordCount, SCHEMA_VERSION,
} from '../src/core/model.js';

test('a new project has the fixed-length synopsis ladders', () => {
  const p = makeProject();
  assert.equal(p.snowflake.onePage.length, 5);
  assert.equal(p.snowflake.fourPage.length, 4);
  assert.equal(p.schemaVersion, SCHEMA_VERSION);
});

test('normalizeProject repairs a legacy payload', () => {
  const legacy = {
    title: 'Old Save',
    snowflake: { logline: 'x', onePage: ['a'], fourPage: ['a', 'b', 'c', 'd', 'e', 'f'] },
    characters: [{ name: 'A', role: 'sidekick' }],
    scenes: [{ title: '', text: 'two words here' }],
  };
  const p = normalizeProject(legacy);
  assert.equal(p.snowflake.onePage.length, 5);
  assert.equal(p.snowflake.fourPage.length, 4);
  assert.equal(p.characters[0].role, 'major', 'unknown roles fall back to major');
  assert.equal(p.scenes[0].title, 'Scene 1', 'blank scene titles get numbered');
  assert.equal(p.scenes[0].wordsEst, 3);
  assert.ok(p.id, 'an id is minted');
});

test('normalizeProject tolerates junk', () => {
  assert.ok(normalizeProject(null).id);
  assert.ok(normalizeProject('nonsense').id);
  assert.deepEqual(normalizeProject({ characters: 'no' }).characters, []);
});

test('normalizeProject drops POV references to deleted characters', () => {
  const p = normalizeProject({
    characters: [{ id: 'chr_keep', name: 'Keep' }],
    scenes: [
      { id: 's1', povId: 'chr_keep' },
      { id: 's2', povId: 'chr_gone' },
    ],
  });
  assert.equal(p.scenes[0].povId, 'chr_keep');
  assert.equal(p.scenes[1].povId, '', 'dangling POV is cleared');
});

test('scene charges are constrained to + and -', () => {
  const p = normalizeProject({ scenes: [{ chargeIn: 'up', chargeOut: 'down' }] });
  assert.equal(p.scenes[0].chargeIn, '+');
  assert.equal(p.scenes[0].chargeOut, '-');
});

test('paragraphSentences returns the five spine slots in order', () => {
  const p = makeProject();
  p.snowflake.paragraph = { setup: 'a', disaster1: 'b', disaster2: 'c', disaster3: 'd', ending: 'e' };
  assert.deepEqual(paragraphSentences(p), ['a', 'b', 'c', 'd', 'e']);
});

test('projectWordCount prefers real text over estimates', () => {
  const p = makeProject();
  p.scenes = [
    makeScene({ text: 'one two three', wordsEst: 999 }),
    makeScene({ text: '', wordsEst: 100 }),
  ];
  assert.equal(projectWordCount(p), 103);
});

test('makeCharacter gives every character its own bible object', () => {
  const a = makeCharacter();
  const b = makeCharacter();
  a.bible.wound = 'changed';
  assert.equal(b.bible.wound, '', 'bibles are not shared between characters');
  assert.notEqual(a.id, b.id);
});
