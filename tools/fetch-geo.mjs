// Downloads public-domain Natural Earth 50m country borders and writes src/geo.mjs.
import { writeFileSync } from 'node:fs';

const SRC_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson';

const r = (n) => Math.round(n * 100) / 100;
function roundCoords(c) {
  return typeof c[0] === 'number' ? [r(c[0]), r(c[1])] : c.map(roundCoords);
}

const res = await fetch(SRC_URL);
if (!res.ok) throw new Error('Download failed: HTTP ' + res.status);
const gj = await res.json();

const slim = {
  type: 'FeatureCollection',
  features: gj.features
    .filter((f) => f.geometry && f.geometry.coordinates)
    .map((f) => ({
      type: 'Feature',
      properties: {
        name: f.properties.NAME || f.properties.name || '',
        // Natural Earth's label-importance score (lower = shown at smaller zoom).
        rank: typeof f.properties.LABELRANK === 'number' ? f.properties.LABELRANK : 5,
      },
      geometry: { type: f.geometry.type, coordinates: roundCoords(f.geometry.coordinates) },
    })),
};

writeFileSync(new URL('../src/geo.mjs', import.meta.url), 'export const WORLD = ' + JSON.stringify(slim) + ';\n');
console.log('Wrote src/geo.mjs: ' + slim.features.length + ' features');
