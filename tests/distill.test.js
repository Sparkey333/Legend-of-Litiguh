import test from 'node:test';
import assert from 'node:assert/strict';

import {
  detectSegmentMode, segmentManuscript, extractNames, dialogueRatio,
  readScene, proposeSummary, scenesFromSegments, extractCast, castToCharacters,
  chapterRollup, movements, findDisasters, distill, coverage, suggestPov,
} from '../src/methods/distill.js';
import { CHAPTERED_MANUSCRIPT, GLYPH_MANUSCRIPT, makeTestProject } from './fixtures.js';
import { normalizeProject, makeScene } from '../src/core/model.js';

test('detectSegmentMode finds chapter headings', () => {
  assert.equal(detectSegmentMode(CHAPTERED_MANUSCRIPT), 'chapter');
});

test('detectSegmentMode finds scene-break glyphs', () => {
  assert.equal(detectSegmentMode(GLYPH_MANUSCRIPT), 'break');
});

test('detectSegmentMode falls back to length for unstructured prose', () => {
  assert.equal(detectSegmentMode('One paragraph only, no breaks at all.'), 'length');
});

test('segmentManuscript splits on chapter headings and keeps their titles', () => {
  const { mode, segments } = segmentManuscript(CHAPTERED_MANUSCRIPT, 'auto');
  assert.equal(mode, 'chapter');
  assert.equal(segments.length, 3);
  assert.match(segments[0].title, /Erasure/);
  assert.ok(segments[0].words > 20);
  assert.ok(!segments[0].text.includes('Chapter One'), 'the heading line is consumed');
});

test('segmentManuscript splits on glyph breaks', () => {
  const { segments } = segmentManuscript(GLYPH_MANUSCRIPT, 'auto');
  assert.equal(segments.length, 3);
});

test('segmentManuscript honours an explicit mode override', () => {
  const { mode, segments } = segmentManuscript(CHAPTERED_MANUSCRIPT, 'length', { targetWords: 20 });
  assert.equal(mode, 'length');
  assert.ok(segments.length >= 2);
});

test('segmentManuscript on empty input returns nothing', () => {
  assert.deepEqual(segmentManuscript('').segments, []);
  assert.deepEqual(segmentManuscript(null).segments, []);
});

test('extractNames ignores sentence-initial common words', () => {
  const names = extractNames('The map was gone. Litiguh knew it. The room was cold. Litiguh sat.')
    .map((n) => n.name);
  assert.ok(names.includes('Litiguh'));
  assert.ok(!names.includes('The'));
});

test('extractNames requires repetition or non-initial placement', () => {
  const once = extractNames('Suddenly Marlow arrived.').map((n) => n.name);
  assert.ok(once.includes('Marlow'), 'mid-sentence capitals count on first sight');

  const initialOnly = extractNames('Marlow left.').map((n) => n.name);
  assert.equal(initialOnly.length, 0, 'a single sentence-initial capital is not a name');
});

test('dialogueRatio detects quoted paragraphs', () => {
  const ratio = dialogueRatio('"You knew," said Vance.\n\nHe did not answer.\n\n"I signed it."');
  assert.ok(ratio > 0.5 && ratio <= 1);
  assert.equal(dialogueRatio(''), 0);
});

test('readScene reports only what the text supports', () => {
  const read = readScene(CHAPTERED_MANUSCRIPT);
  assert.ok(read.words > 50);
  assert.ok(read.sentences > 3);
  assert.ok(read.opening.length > 0);
  assert.ok(read.closing.length > 0);
  assert.ok(read.names.length > 0);
  assert.equal(typeof read.likelyPov, 'string');
});

test('proposeSummary stays within its word budget', () => {
  const summary = proposeSummary(CHAPTERED_MANUSCRIPT, { maxWords: 20 });
  assert.ok(summary.split(/\s+/).length <= 21, summary);
  assert.equal(proposeSummary(''), '');
});

test('scenesFromSegments produces usable scenes', () => {
  const { segments } = segmentManuscript(CHAPTERED_MANUSCRIPT);
  const scenes = scenesFromSegments(segments);
  assert.equal(scenes.length, 3);
  for (const scene of scenes) {
    assert.ok(scene.id);
    assert.ok(scene.text.length > 0);
    assert.ok(scene.wordsEst > 0);
    assert.equal(scene.status, 'drafted');
  }
  const ids = new Set(scenes.map((s) => s.id));
  assert.equal(ids.size, scenes.length, 'scene ids are unique');
});

test('extractCast ranks by scene presence, not raw mentions', () => {
  const scenes = [
    makeScene({ text: 'Litiguh walked. Litiguh waited. Litiguh slept.' }),
    makeScene({ text: 'Litiguh returned to the Bellhouse. The Bellhouse was empty.' }),
    makeScene({ text: 'Litiguh found Vance. Vance said nothing. Vance left.' }),
  ];
  const cast = extractCast(scenes);
  assert.equal(cast[0].name, 'Litiguh');
  assert.equal(cast[0].scenes, 3);
  const vance = cast.find((c) => c.name === 'Vance');
  assert.ok(vance);
  assert.equal(vance.scenes, 1);
});

test('suggestPov picks the cast member most named in each scene', () => {
  const cast = [
    makeCharacterStub('chr_lit', 'Litiguh'),
    makeCharacterStub('chr_van', 'Vance'),
  ];
  const scenes = [
    makeScene({ id: 's1', text: 'Litiguh walked. Litiguh waited. Then Vance arrived.' }),
    makeScene({ id: 's2', text: 'Vance burned the copies. Vance did not look up. Litiguh watched.' }),
  ];
  const suggestions = suggestPov(scenes, cast);
  assert.equal(suggestions.length, 2);
  assert.equal(suggestions[0].characterId, 'chr_lit');
  assert.equal(suggestions[1].characterId, 'chr_van');
  for (const s of suggestions) {
    assert.ok(s.confidence > 0 && s.confidence <= 1, `confidence ${s.confidence}`);
  }
});

test('suggestPov matches a surname inside a fuller name', () => {
  const cast = [makeCharacterStub('chr_van', 'Inspector Vance')];
  const scenes = [makeScene({ id: 's1', text: 'The room was cold. Vance said nothing. Vance left.' })];
  const [suggestion] = suggestPov(scenes, cast);
  assert.ok(suggestion, 'a suggestion was made');
  assert.equal(suggestion.characterId, 'chr_van');
});

test('suggestPov stays silent when it has nothing to go on', () => {
  assert.deepEqual(suggestPov([makeScene({ text: 'the room was cold' })], []), []);
  const cast = [makeCharacterStub('chr_a', 'Litiguh')];
  assert.deepEqual(suggestPov([makeScene({ text: 'nobody was named here at all' })], cast), []);
});

function makeCharacterStub(id, name) {
  return { id, name };
}

test('castToCharacters assigns protagonist and antagonist to the top two', () => {
  const chars = castToCharacters([
    { name: 'A', mentions: 20, scenes: 10 },
    { name: 'B', mentions: 12, scenes: 8 },
    { name: 'C', mentions: 4, scenes: 2 },
  ]);
  assert.equal(chars[0].role, 'protagonist');
  assert.equal(chars[1].role, 'antagonist');
  assert.equal(chars[2].role, 'major');
});

test('chapterRollup groups by chapter when chapters exist', () => {
  const project = normalizeProject({
    scenes: [
      makeScene({ chapter: 'One', summary: 'a', wordsEst: 100 }),
      makeScene({ chapter: 'One', summary: 'b', wordsEst: 100 }),
      makeScene({ chapter: 'Two', summary: 'c', wordsEst: 50 }),
    ],
  });
  const chapters = chapterRollup(project.scenes);
  assert.equal(chapters.length, 2);
  assert.equal(chapters[0].words, 200);
  assert.match(chapters[0].summary, /a b/);
});

test('chapterRollup falls back to runs of five without chapters', () => {
  const scenes = Array.from({ length: 12 }, (_, i) => makeScene({ summary: `s${i}`, wordsEst: 10 }));
  const chapters = chapterRollup(scenes);
  assert.equal(chapters.length, 3);
  assert.equal(chapters[0].scenes.length, 5);
  assert.equal(chapters[2].scenes.length, 2);
});

test('movements split by word count, not by scene count', () => {
  const scenes = [
    makeScene({ wordsEst: 9000 }),
    makeScene({ wordsEst: 100 }),
    makeScene({ wordsEst: 100 }),
    makeScene({ wordsEst: 100 }),
  ];
  const parts = movements(scenes, 4);
  assert.equal(parts.flat().length, 4, 'every scene lands in exactly one movement');
  assert.equal(parts[0].length, 1, 'the huge opening scene fills the first movement alone');
});

test('movements never lose or duplicate a scene', () => {
  const scenes = Array.from({ length: 17 }, (_, i) => makeScene({ id: `s${i}`, wordsEst: 100 + i }));
  for (const count of [2, 3, 4, 5]) {
    const parts = movements(scenes, count);
    const ids = parts.flat().map((s) => s.id);
    assert.equal(ids.length, scenes.length, `count=${count}`);
    assert.equal(new Set(ids).size, scenes.length, `count=${count} has no duplicates`);
  }
});

test('findDisasters returns the three swings of an unambiguous book', () => {
  const project = makeTestProject({ scenes: 12 });
  const indices = findDisasters(project.scenes, 3).map((d) => d.index);
  assert.deepEqual(indices, [3, 6, 9]);
});

test('findDisasters picks the swings nearest the quarter marks when there are many', () => {
  // Twenty equal scenes; every even index is a downward swing.
  const scenes = Array.from({ length: 20 }, (_, i) => makeScene({
    id: `s${i}`,
    wordsEst: 1000,
    chargeIn: i % 2 === 0 ? '+' : '-',
    chargeOut: i % 2 === 0 ? '-' : '+',
  }));
  const indices = findDisasters(scenes, 3).map((d) => d.index);
  assert.deepEqual(indices, [...indices].sort((a, b) => a - b), 'returned in reading order');
  assert.equal(new Set(indices).size, 3, 'no scene is chosen twice');
  // Midpoint of scene i is (i + 0.5) / 20; the marks are 0.25, 0.5, 0.75.
  assert.deepEqual(indices, [4, 10, 14]);
});

test('findDisasters weights by word count, not scene number', () => {
  // A huge opening scene pushes the 25% mark much later in the scene list.
  const scenes = [
    makeScene({ id: 'a', wordsEst: 200, chargeIn: '+', chargeOut: '-' }),
    makeScene({ id: 'b', wordsEst: 200, chargeIn: '+', chargeOut: '-' }),
    makeScene({ id: 'c', wordsEst: 20000, chargeIn: '-', chargeOut: '+' }),
    makeScene({ id: 'd', wordsEst: 200, chargeIn: '+', chargeOut: '-' }),
    makeScene({ id: 'e', wordsEst: 200, chargeIn: '+', chargeOut: '-' }),
  ];
  const [first] = findDisasters(scenes, 3);
  assert.equal(first.index, 1, 'the 25% mark still falls inside the long scene, so scene b is nearest');
});

test('findDisasters returns everything when there are three or fewer swings', () => {
  const scenes = [
    makeScene({ chargeIn: '+', chargeOut: '-' }),
    makeScene({ chargeIn: '-', chargeOut: '+' }),
  ];
  assert.equal(findDisasters(scenes, 3).length, 1);
});

test('distill produces every rung proposal', () => {
  const project = makeTestProject({ scenes: 16 });
  const result = distill(project);
  assert.equal(result.fourPage.length, 4);
  assert.equal(result.onePage.length, 5);
  assert.ok(result.spine.setup);
  assert.ok(result.spine.ending);
  assert.equal(result.disasters.length, 3);
  assert.ok(result.chapters.length > 0);
  assert.equal(typeof result.logline, 'string');
});

test('distill survives an empty project', () => {
  const empty = normalizeProject({});
  const result = distill(empty);
  assert.deepEqual(result.fourPage, ['', '', '', '']);
  assert.deepEqual(result.onePage, ['', '', '', '', '']);
  assert.equal(result.spine.setup, '');
  assert.equal(result.disasters.length, 0);
});

test('coverage reports 0..1 for every stage', () => {
  const cov = coverage(makeTestProject());
  for (const [key, value] of Object.entries(cov)) {
    assert.ok(value >= 0 && value <= 1, `${key} = ${value}`);
  }
});
