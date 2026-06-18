import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBundle, parseBundle, BACKUP_FORMAT } from '../src/backup.mjs';

const pins = [{ id: 'p1', title: 'A', description: 'd', color: '#3b82f6', lng: 10, lat: 20, imageIds: ['i1'], createdAt: 1, updatedAt: 1 }];
const images = [{ id: 'i1', type: 'image/jpeg', dataUrl: 'data:image/jpeg;base64,AAAA' }];

test('buildBundle then parseBundle round-trips the data', () => {
  const out = parseBundle(JSON.stringify(buildBundle(pins, images)));
  assert.deepEqual(out.pins, pins);
  assert.deepEqual(out.images, images);
});

test('parseBundle rejects non-JSON', () => {
  assert.throws(() => parseBundle('not json'), /not a valid backup/);
});

test('parseBundle rejects a wrong format', () => {
  assert.throws(() => parseBundle(JSON.stringify({ format: 'x' })), /Map Pinner backup/);
});

test('parseBundle rejects damaged pins', () => {
  const bad = JSON.stringify({ format: BACKUP_FORMAT, version: 1, pins: [{ id: 1 }], images: [] });
  assert.throws(() => parseBundle(bad), /incomplete or damaged/);
});

test('parseBundle rejects damaged images', () => {
  const bad = JSON.stringify({ format: BACKUP_FORMAT, version: 1, pins: [], images: [{ id: 1 }] });
  assert.throws(() => parseBundle(bad), /incomplete or damaged/);
});
