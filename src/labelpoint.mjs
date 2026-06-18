// Country-name label placement.
//
// A simple centroid lands outside concave or crescent-shaped countries
// (e.g. Malaysia's part on Borneo wraps around Brunei, so its centroid falls
// in the sea / a neighbour). Instead we use the "pole of inaccessibility" —
// the interior point furthest from any edge, i.e. the centre of the largest
// circle that fits inside the polygon. That point is always on the country.
// Algorithm adapted from mapbox/polylabel (ISC licensed).

function segDistSq(px, py, a, b) {
  let x = a[0];
  let y = a[1];
  let dx = b[0] - x;
  let dy = b[1] - y;
  if (dx !== 0 || dy !== 0) {
    const t = ((px - x) * dx + (py - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) { x = b[0]; y = b[1]; }
    else if (t > 0) { x += dx * t; y += dy * t; }
  }
  dx = px - x;
  dy = py - y;
  return dx * dx + dy * dy;
}

// Signed distance from (x,y) to the polygon (positive = inside). `polygon` is
// [outerRing, ...holeRings], each ring an array of [x, y].
function pointToPolygonDist(x, y, polygon) {
  let inside = false;
  let minDistSq = Infinity;
  for (const ring of polygon) {
    for (let i = 0, len = ring.length, j = len - 1; i < len; j = i++) {
      const a = ring[i];
      const b = ring[j];
      if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) {
        inside = !inside;
      }
      minDistSq = Math.min(minDistSq, segDistSq(x, y, a, b));
    }
  }
  return (inside ? 1 : -1) * Math.sqrt(minDistSq);
}

function makeCell(x, y, h, polygon) {
  const d = pointToPolygonDist(x, y, polygon);
  return { x, y, h, d, max: d + h * Math.SQRT2 };
}

function centroidCell(ring, polygon) {
  let area = 0;
  let x = 0;
  let y = 0;
  for (let i = 0, len = ring.length, j = len - 1; i < len; j = i++) {
    const a = ring[i];
    const b = ring[j];
    const f = a[0] * b[1] - b[0] * a[1];
    x += (a[0] + b[0]) * f;
    y += (a[1] + b[1]) * f;
    area += f * 3;
  }
  if (area === 0) return makeCell(ring[0][0], ring[0][1], 0, polygon);
  return makeCell(x / area, y / area, 0, polygon);
}

// Returns the [x, y] pole of inaccessibility of `polygon` ([outer, ...holes]).
export function polylabel(polygon, precision) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of polygon[0]) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  const width = maxX - minX;
  const height = maxY - minY;
  const cellSize = Math.min(width, height);
  if (cellSize === 0) return [minX, minY];

  const h = cellSize / 2;
  const queue = [];
  for (let x = minX; x < maxX; x += cellSize) {
    for (let y = minY; y < maxY; y += cellSize) {
      queue.push(makeCell(x + h, y + h, h, polygon));
    }
  }

  let best = centroidCell(polygon[0], polygon);
  const bboxCell = makeCell(minX + width / 2, minY + height / 2, 0, polygon);
  if (bboxCell.d > best.d) best = bboxCell;

  while (queue.length) {
    let bi = 0;
    for (let i = 1; i < queue.length; i++) if (queue[i].max > queue[bi].max) bi = i;
    const cell = queue.splice(bi, 1)[0];

    if (cell.d > best.d) best = cell;
    if (cell.max - best.d <= precision) continue;

    const ch = cell.h / 2;
    queue.push(makeCell(cell.x - ch, cell.y - ch, ch, polygon));
    queue.push(makeCell(cell.x + ch, cell.y - ch, ch, polygon));
    queue.push(makeCell(cell.x - ch, cell.y + ch, ch, polygon));
    queue.push(makeCell(cell.x + ch, cell.y + ch, ch, polygon));
  }
  return [best.x, best.y];
}

function ringSignedArea(ring) {
  let a = 0;
  for (let i = 0, len = ring.length, j = len - 1; i < len; j = i++) {
    a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  }
  return a / 2;
}

function ringContains(ring, x, y) {
  let inside = false;
  for (let i = 0, len = ring.length, j = len - 1; i < len; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) {
      inside = !inside;
    }
  }
  return inside;
}

// Countries whose name should sit on a specific part rather than their largest
// landmass (to match common atlas placement). The value is a [lon, lat] hint
// inside the desired part; the label is then placed properly within that part.
const LABEL_PART_HINT = {
  Malaysia: [102, 4], // West (Peninsular) Malaysia, not the larger Borneo part
};

// Where to place a country's name label: the pole of inaccessibility of the
// chosen polygon — by default the country's largest landmass, or the part
// indicated by LABEL_PART_HINT. Also returns Natural Earth's label `rank`
// (lower = more important; used to decide when to reveal the label on zoom).
// Returns { lon, lat, rank } or null for non-polygon features.
export function featureLabel(feature) {
  const g = feature.geometry;
  if (!g) return null;
  let polys;
  if (g.type === 'Polygon') polys = [g.coordinates];
  else if (g.type === 'MultiPolygon') polys = g.coordinates;
  else return null;
  polys = polys.filter((p) => p[0] && p[0].length);
  if (polys.length === 0) return null;

  const name = feature.properties && feature.properties.name;
  const hint = name ? LABEL_PART_HINT[name] : undefined;

  let bestPoly = null;
  if (hint) {
    bestPoly = polys.find((p) => ringContains(p[0], hint[0], hint[1]));
    if (!bestPoly) {
      let bestD = Infinity;
      for (const p of polys) {
        let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
        for (const [x, y] of p[0]) {
          if (x < mnx) mnx = x;
          if (x > mxx) mxx = x;
          if (y < mny) mny = y;
          if (y > mxy) mxy = y;
        }
        const d = ((mnx + mxx) / 2 - hint[0]) ** 2 + ((mny + mxy) / 2 - hint[1]) ** 2;
        if (d < bestD) { bestD = d; bestPoly = p; }
      }
    }
  } else {
    let bestArea = -1;
    for (const p of polys) {
      const area = Math.abs(ringSignedArea(p[0]));
      if (area > bestArea) { bestArea = area; bestPoly = p; }
    }
  }
  if (!bestPoly) return null;

  let minx = Infinity;
  let maxx = -Infinity;
  for (const [x] of bestPoly[0]) {
    if (x < minx) minx = x;
    if (x > maxx) maxx = x;
  }
  const [lon, lat] = polylabel(bestPoly, Math.max((maxx - minx) / 100, 0.2));
  const props = feature.properties;
  const rank = props && typeof props.rank === 'number' ? props.rank : 5;
  return { lon, lat, rank };
}
