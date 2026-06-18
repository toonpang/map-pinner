import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeTargetSize } from '../src/image.mjs';

test('computeTargetSize leaves small images unchanged', () => {
  assert.deepEqual(computeTargetSize(800, 600, 1600), { w: 800, h: 600 });
});

test('computeTargetSize scales a landscape image to the max edge', () => {
  assert.deepEqual(computeTargetSize(3200, 2400, 1600), { w: 1600, h: 1200 });
});

test('computeTargetSize scales a portrait image to the max edge', () => {
  assert.deepEqual(computeTargetSize(2400, 3200, 1600), { w: 1200, h: 1600 });
});
