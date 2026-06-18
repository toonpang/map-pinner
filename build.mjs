// build.mjs — zero-dependency assembler. Node >= 18. Produces single-file index.html.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dir = dirname(fileURLToPath(import.meta.url));
const SRC = join(__dir, 'src');

// Concatenation order matters: dependencies first, bootstrap (app) last.
const MODULES = [
  'constants.mjs',
  'geo.mjs',
  'projection.mjs',
  'mapcolor.mjs',
  'labelpoint.mjs',
  'geometry.mjs',
  'image.mjs',
  'backup.mjs',
  'store.mjs',
  'mapView.mjs',
  'pinLayer.mjs',
  'panel.mjs',
  'app.mjs',
];

function stripModuleSyntax(code) {
  return code
    .split('\n')
    .filter((line) => !/^\s*import\s.+from\s.+;?\s*$/.test(line))
    .filter((line) => !/^\s*export\s*\{[^}]*\}\s*;?\s*$/.test(line))
    .map((line) => line.replace(/^(\s*)export\s+/, '$1'))
    .join('\n');
}

const scriptBody = MODULES
  .filter((name) => existsSync(join(SRC, name)))
  .map((name) => `// ===== ${name} =====\n${stripModuleSyntax(readFileSync(join(SRC, name), 'utf8'))}`)
  .join('\n\n');

const shell = readFileSync(join(SRC, 'shell.html'), 'utf8');
const script = `<script>\n(function () {\n'use strict';\n${scriptBody}\n\nbootstrap();\n})();\n</script>`;
writeFileSync(join(__dir, 'index.html'), shell.replace('<!--__APP_SCRIPT__-->', script));
console.log('Wrote index.html');
