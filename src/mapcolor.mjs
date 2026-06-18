// Assigns each country a shade index in [0, numColors) such that countries that
// share a border get different shades (a classic map four-colouring, done greedily).
// Adjacency is derived from shared boundary vertices: Natural Earth borders share
// identical (already rounded) coordinate points between neighbouring countries.
export function assignColorIndices(features, numColors) {
  const vertexOwners = new Map(); // "x,y" -> Set of feature indices touching that point

  features.forEach((f, i) => {
    const g = f.geometry;
    if (!g) return;
    const polys = g.type === 'Polygon' ? [g.coordinates]
      : g.type === 'MultiPolygon' ? g.coordinates : [];
    for (const poly of polys) {
      for (const ring of poly) {
        for (const pt of ring) {
          const key = pt[0] + ',' + pt[1];
          let owners = vertexOwners.get(key);
          if (!owners) { owners = new Set(); vertexOwners.set(key, owners); }
          owners.add(i);
        }
      }
    }
  });

  const adj = features.map(() => new Set());
  for (const owners of vertexOwners.values()) {
    if (owners.size < 2) continue;
    const arr = [...owners];
    for (let a = 0; a < arr.length; a++) {
      for (let b = a + 1; b < arr.length; b++) {
        adj[arr[a]].add(arr[b]);
        adj[arr[b]].add(arr[a]);
      }
    }
  }

  const colors = new Array(features.length).fill(-1);
  for (let i = 0; i < features.length; i++) {
    const used = new Set();
    for (const nb of adj[i]) if (colors[nb] >= 0) used.add(colors[nb]);
    let c = 0;
    while (c < numColors && used.has(c)) c++;
    colors[i] = c < numColors ? c : 0; // graph needs > numColors (very rare): wrap
  }
  return colors;
}
