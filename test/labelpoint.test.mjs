import { test } from 'node:test';
import assert from 'node:assert/strict';
import { polylabel, featureLabel } from '../src/labelpoint.mjs';

// ray-cast point-in-ring, for asserting a label lands on the country
function inside(ring, x, y) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

test('polylabel returns a point near the centre of a square', () => {
  const square = [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]];
  const [x, y] = polylabel(square, 0.1);
  assert.ok(Math.abs(x - 5) < 0.5 && Math.abs(y - 5) < 0.5);
});

test('featureLabel lands inside a concave (U-shaped) country where a centroid would not', () => {
  // A "U": the simple centroid (2.5, ~2.0) falls in the empty notch — outside the land.
  const ring = [[0, 0], [5, 0], [5, 5], [4, 5], [4, 1], [1, 1], [1, 5], [0, 5], [0, 0]];
  const feature = { geometry: { type: 'Polygon', coordinates: [ring] } };

  // sanity: this really is a concave case — the area centroid is NOT inside
  assert.equal(inside(ring, 2.5, 2.04), false);

  const lab = featureLabel(feature);
  assert.equal(lab.rank, 5); // default rank when properties are absent
  assert.ok(inside(ring, lab.lon, lab.lat), 'label point must be on the land');
});

test('featureLabel labels the largest polygon of a MultiPolygon', () => {
  const feature = {
    geometry: {
      type: 'MultiPolygon',
      coordinates: [
        [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]],               // small (1x1)
        [[[10, 10], [20, 10], [20, 20], [10, 20], [10, 10]]],     // large (10x10)
      ],
    },
  };
  const lab = featureLabel(feature);
  assert.ok(lab.lon > 10 && lab.lon < 20 && lab.lat > 10 && lab.lat < 20);
});

test('featureLabel returns Natural Earth rank from properties', () => {
  const feature = { properties: { name: 'Testland', rank: 2 }, geometry: { type: 'Polygon', coordinates: [[[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]]] } };
  assert.equal(featureLabel(feature).rank, 2);
});

test('featureLabel honours a part hint (Malaysia -> peninsula, not the larger part)', () => {
  const feature = {
    properties: { name: 'Malaysia', rank: 3 },
    geometry: {
      type: 'MultiPolygon',
      coordinates: [
        [[[110, 0], [118, 0], [118, 6], [110, 6], [110, 0]]], // larger 'Borneo' part (area 48)
        [[[100, 2], [104, 2], [104, 6], [100, 6], [100, 2]]], // smaller 'peninsula' part, contains [102,4]
      ],
    },
  };
  const lab = featureLabel(feature);
  assert.ok(lab.lon > 100 && lab.lon < 104, 'label should sit on the peninsula part');
  assert.equal(lab.rank, 3);
});

test('featureLabel returns null for non-polygon geometry', () => {
  assert.equal(featureLabel({ geometry: { type: 'Point', coordinates: [0, 0] } }), null);
  assert.equal(featureLabel({ geometry: null }), null);
});
