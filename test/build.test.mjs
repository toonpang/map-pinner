import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

test('build produces a single self-contained index.html', () => {
  execFileSync('node', ['build.mjs']);
  const html = readFileSync('index.html', 'utf8');
  assert.ok(html.includes('id="map"'), 'map container present');
  assert.ok(html.includes('bootstrap()'), 'bootstrap is called');
  assert.ok(html.includes('<script>'), 'inline script present');
  assert.ok(!/^\s*export\s+/m.test(html), 'no ESM export keywords remain');
  assert.ok(!/^\s*import\s.+from/m.test(html), 'no ESM import statements remain');
});
