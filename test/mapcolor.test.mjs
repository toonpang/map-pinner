import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assignColorIndices } from '../src/mapcolor.mjs';

const square = (x, y, s) => ({
  geometry: { type: 'Polygon', coordinates: [[[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]]] },
});

test('neighbouring countries (shared border vertices) get different shades', () => {
  const A = square(0, 0, 1);
  const B = square(1, 0, 1); // shares the edge x=1 (vertices [1,0] and [1,1]) with A
  const idx = assignColorIndices([A, B], 6);
  assert.notEqual(idx[0], idx[1]);
});

test('a country with no shared border can reuse the first shade', () => {
  const A = square(0, 0, 1);
  const B = square(1, 0, 1);   // adjacent to A
  const C = square(50, 50, 1); // disjoint from both
  const idx = assignColorIndices([A, B, C], 6);
  assert.equal(idx[0], 0);
  assert.notEqual(idx[1], idx[0]);
  assert.equal(idx[2], 0);
});

test('three mutually-bordering countries get three different shades', () => {
  // Three squares all sharing the corner vertex (1,1).
  const A = square(0, 0, 1); // touches (1,1)
  const B = square(1, 0, 1); // touches (1,1)
  const C = square(0, 1, 1); // touches (1,1)
  const idx = assignColorIndices([A, B, C], 6);
  assert.equal(new Set(idx).size, 3);
});

test('all indices stay within [0, numColors)', () => {
  const feats = [square(0, 0, 1), square(1, 0, 1), square(2, 0, 1)];
  for (const c of assignColorIndices(feats, 6)) {
    assert.ok(c >= 0 && c < 6);
  }
});
