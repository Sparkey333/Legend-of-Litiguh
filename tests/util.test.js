import test from 'node:test';
import assert from 'node:assert/strict';

import {
  countWords, splitSentences, firstSentence, truncate, slugify,
  seededRandom, hashString, median, stdev, filled, pct, clamp,
} from '../src/core/util.js';

test('countWords keeps hyphens and apostrophes inside a word', () => {
  assert.equal(countWords("a well-worn map she'd drawn"), 5);
  assert.equal(countWords(''), 0);
  assert.equal(countWords(null), 0);
  assert.equal(countWords('  spaced   out  '), 2);
});

test('countWords handles non-latin scripts', () => {
  assert.equal(countWords('привет мир'), 2);
  assert.equal(countWords('東京 の 地図'), 3);
});

test('splitSentences respects terminal punctuation', () => {
  const s = splitSentences('She left. He stayed! Did anyone notice?');
  assert.deepEqual(s, ['She left.', 'He stayed!', 'Did anyone notice?']);
});

test('splitSentences does not break on common abbreviations', () => {
  const s = splitSentences('Dr. Vance signed it. Then she vanished.');
  assert.equal(s.length, 2);
  assert.equal(s[0], 'Dr. Vance signed it.');
});

test('splitSentences returns an empty list for empty input', () => {
  assert.deepEqual(splitSentences(''), []);
  assert.deepEqual(splitSentences(null), []);
});

test('firstSentence falls back to the first line when there is no full stop', () => {
  assert.equal(firstSentence('no terminator here\nsecond line'), 'no terminator here');
});

test('truncate adds an ellipsis only when it cuts', () => {
  assert.equal(truncate('short', 10), 'short');
  assert.equal(truncate('abcdefghij', 5), 'abcd…');
});

test('slugify strips diacritics and punctuation', () => {
  assert.equal(slugify('Légende de Litiguh!'), 'legende-de-litiguh');
  assert.equal(slugify(''), 'untitled');
  assert.equal(slugify('///'), 'untitled');
});

test('seededRandom is deterministic and stays in range', () => {
  const a = seededRandom('litiguh');
  const b = seededRandom('litiguh');
  const first = Array.from({ length: 20 }, () => a());
  const second = Array.from({ length: 20 }, () => b());
  assert.deepEqual(first, second);
  for (const v of first) {
    assert.ok(v >= 0 && v < 1, `${v} out of range`);
  }
});

test('seededRandom differs across seeds', () => {
  const a = seededRandom('one')();
  const b = seededRandom('two')();
  assert.notEqual(a, b);
});

test('hashString is stable', () => {
  assert.equal(hashString('abc'), hashString('abc'));
  assert.notEqual(hashString('abc'), hashString('abd'));
});

test('median handles odd and even lengths', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([]), 0);
});

test('stdev needs at least two values', () => {
  assert.equal(stdev([5]), 0);
  assert.ok(stdev([1, 2, 3, 4]) > 1.2);
});

test('filled treats whitespace as empty', () => {
  assert.equal(filled('  '), false);
  assert.equal(filled('x'), true);
  assert.equal(filled(0), false);
});

test('pct and clamp stay bounded', () => {
  assert.equal(pct(5, 10), 50);
  assert.equal(pct(5, 0), 0);
  assert.equal(pct(50, 10), 100);
  assert.equal(clamp(-1, 0, 1), 0);
  assert.equal(clamp(9, 0, 1), 1);
});
