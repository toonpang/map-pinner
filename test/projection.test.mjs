import { test } from 'node:test';
import assert from 'node:assert/strict';
import { project, unproject, featureToPath } from '../src/projection.mjs';

test('project maps lon/lat to pixels (equirectangular)', () => {
  assert.deepEqual(project(0, 0, 1000, 500), { x: 500, y: 250 });
  assert.deepEqual(project(-180, 90, 1000, 500), { x: 0, y: 0 });
  assert.deepEqual(project(180, -90, 1000, 500), { x: 1000, y: 500 });
});

test('unproject is the inverse of project', () => {
  const p = project(123.4, -45.6, 1000, 500);
  const ll = unproject(p.x, p.y, 1000, 500);
  assert.ok(Math.abs(ll.lon - 123.4) < 1e-9);
  assert.ok(Math.abs(ll.lat + 45.6) < 1e-9);
});

test('featureToPath builds a closed subpath per ring', () => {
  const feature = { geometry: { type: 'Polygon', coordinates: [[[-180, 90], [180, 90], [180, -90], [-180, -90]]] } };
  assert.equal(featureToPath(feature, 1000, 500), 'M0.00 0.00L1000.00 0.00L1000.00 500.00L0.00 500.00Z');
});

test('featureToPath handles MultiPolygon', () => {
  const feature = {
    geometry: {
      type: 'MultiPolygon',
      coordinates: [
        [[[-180, 90], [0, 90], [0, 0], [-180, 0]]],
        [[[0, 0], [180, 0], [180, -90], [0, -90]]]
      ]
    }
  };
  assert.equal(
    featureToPath(feature, 1000, 500),
    'M0.00 0.00L500.00 0.00L500.00 250.00L0.00 250.00Z' +
    'M500.00 250.00L1000.00 250.00L1000.00 500.00L500.00 500.00Z'
  );
});
