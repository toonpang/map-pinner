# Map Pinner

A single self-contained `index.html` that shows a dark, modern world map. Click to drop
color-coded pins with a title, description, and photos. Everything is saved locally in the
browser and can be backed up to / restored from one file. Works fully offline — just open
the file. No install, no internet, no dependencies.

## For the end user
Send them `index.html` (and optionally `HOW-TO-OPEN.txt`). They double-click `index.html`.
Recommended browsers: Chrome, Edge, or Safari.

## Development
Source lives in `src/*.mjs` (small focused modules). `index.html` is **generated** — do not
edit it by hand.

Requirements: Node >= 18. No npm packages.

- Regenerate embedded world geometry (one-time, needs internet): `node tools/fetch-geo.mjs`
- Run unit tests (pure logic): `node --test`
- Build the single-file app: `node build.mjs`  ->  writes `index.html`

## Project layout
- `src/shell.html` — HTML/CSS shell (script injected at build)
- `src/constants.mjs` — palette, config, map size
- `src/geo.mjs` — embedded Natural Earth 50m world geometry (generated)
- `src/projection.mjs`, `src/geometry.mjs`, `src/image.mjs`, `src/backup.mjs`, `src/mapcolor.mjs`, `src/labelpoint.mjs` — pure, unit-tested
- `src/store.mjs` — IndexedDB persistence
- `src/mapView.mjs`, `src/pinLayer.mjs`, `src/panel.mjs`, `src/app.mjs` — UI + wiring
- `build.mjs` — zero-dependency assembler
- `test/*.test.mjs` — Node unit tests
