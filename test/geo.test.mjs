import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLD } from '../src/geo.mjs';

test('WORLD is a FeatureCollection with many countries', () => {
  assert.equal(WORLD.type, 'FeatureCollection');
  assert.ok(Array.isArray(WORLD.features));
  assert.ok(WORLD.features.length > 150, 'expected >150 countries (Natural Earth 50m)');
});

test('every feature has polygon geometry', () => {
  for (const f of WORLD.features) {
    assert.ok(f.geometry && /Polygon$/.test(f.geometry.type));
  }
});
