import test from 'node:test';
import assert from 'node:assert/strict';

import { _setBackend, readJSON, writeJSON, KEYS } from '../src/core/storage.js';

function fakeBackend({ failOn = null } = {}) {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      if (failOn && k === failOn) {
        const err = new Error('quota');
        err.name = 'QuotaExceededError';
        throw err;
      }
      map.set(k, String(v));
    },
    removeItem: (k) => map.delete(k),
    _map: map,
  };
}

test('readJSON returns the fallback for missing keys', () => {
  _setBackend(fakeBackend());
  assert.deepEqual(readJSON('nope', []), []);
  assert.equal(readJSON('nope', null), null);
});

test('readJSON returns the fallback for corrupt JSON', () => {
  const backend = fakeBackend();
  backend.setItem(KEYS.projects, '{not json');
  _setBackend(backend);
  assert.deepEqual(readJSON(KEYS.projects, []), []);
});

test('writeJSON round-trips', () => {
  _setBackend(fakeBackend());
  const value = { a: 1, b: [2, 3] };
  assert.deepEqual(writeJSON(KEYS.prefs, value), { ok: true });
  assert.deepEqual(readJSON(KEYS.prefs, null), value);
});

test('writeJSON reports a quota failure instead of throwing', () => {
  _setBackend(fakeBackend({ failOn: KEYS.projects }));
  const res = writeJSON(KEYS.projects, [{ big: 'x' }]);
  assert.equal(res.ok, false);
  assert.equal(res.quota, true);
});
