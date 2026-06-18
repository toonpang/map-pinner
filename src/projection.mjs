export function project(lon, lat, w, h) {
  return { x: ((lon + 180) / 360) * w, y: ((90 - lat) / 180) * h };
}

export function unproject(x, y, w, h) {
  return { lon: (x / w) * 360 - 180, lat: 90 - (y / h) * 180 };
}

function ringToSubpath(ring, w, h) {
  let d = '';
  for (let i = 0; i < ring.length; i++) {
    const p = project(ring[i][0], ring[i][1], w, h);
    d += (i === 0 ? 'M' : 'L') + p.x.toFixed(2) + ' ' + p.y.toFixed(2);
  }
  return d + 'Z';
}

export function featureToPath(feature, w, h) {
  const g = feature.geometry;
  if (!g) return '';
  let d = '';
  if (g.type === 'Polygon') {
    for (const ring of g.coordinates) d += ringToSubpath(ring, w, h);
  } else if (g.type === 'MultiPolygon') {
    for (const poly of g.coordinates) for (const ring of poly) d += ringToSubpath(ring, w, h);
  }
  return d;
}
