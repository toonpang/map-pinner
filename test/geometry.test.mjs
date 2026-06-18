import { test } from 'node:test';
import assert from 'node:assert/strict';
import { worldToScreen, screenToWorld, clampScale, zoomAtPoint, clampTranslate } from '../src/geometry.mjs';

test('worldToScreen and screenToWorld round-trip', () => {
  const t = { scale: 2, tx: 30, ty: -10 };
  const s = worldToScreen({ x: 100, y: 50 }, t);
  assert.deepEqual(s, { x: 230, y: 90 });
  const w = screenToWorld(s, t);
  assert.ok(Math.abs(w.x - 100) < 1e-9 && Math.abs(w.y - 50) < 1e-9);
});

test('clampScale clamps to bounds', () => {
  assert.equal(clampScale(0.5, 1, 10), 1);
  assert.equal(clampScale(50, 1, 10), 10);
  assert.equal(clampScale(5, 1, 10), 5);
});

test('zoomAtPoint keeps the cursor point fixed', () => {
  const t = { scale: 1, tx: 0, ty: 0 };
  const cursor = { x: 400, y: 300 };
  const nt = zoomAtPoint(t, 2, cursor, 1, 10);
  const after = worldToScreen(screenToWorld(cursor, t), nt);
  assert.ok(Math.abs(after.x - cursor.x) < 1e-9 && Math.abs(after.y - cursor.y) < 1e-9);
  assert.equal(nt.scale, 2);
});

test('clampTranslate centers a map smaller than the viewport', () => {
  const r = clampTranslate({ scale: 1, tx: 999, ty: 999 }, 1200, 800, 1000, 500);
  assert.equal(r.tx, 100);
  assert.equal(r.ty, 150);
});

test('clampTranslate keeps a larger map covering the viewport', () => {
  const r = clampTranslate({ scale: 2, tx: 500, ty: 500 }, 1200, 800, 1000, 500);
  assert.equal(r.tx, 0);
  assert.equal(r.ty, 0);
});
