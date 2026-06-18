const mapView = (function () {
  let svg;
  let g;
  let container;
  let t = { scale: 1, tx: 0, ty: 0 };
  let minScale = 1;
  let maxScale = 1;
  let drag = null;
  let moved = false;
  let labelsG = null;
  let lastLabelScale = -1;
  const listeners = { change: [], click: [] };
  const NS = 'http://www.w3.org/2000/svg';

  function emit(name, arg) {
    listeners[name].forEach((f) => f(arg));
  }

  // Labels live inside the panned/zoomed group, so they move for free. We only
  // counter-scale their font/halo and re-check visibility when the scale changes
  // (not on every pan frame), so this stays cheap.
  function updateLabels() {
    if (!labelsG || t.scale === lastLabelScale) return;
    lastLabelScale = t.scale;
    labelsG.style.fontSize = (CONFIG.LABEL_BASE_PX / t.scale) + 'px';
    labelsG.style.strokeWidth = (3 / t.scale) + 'px';
    const zoomLevels = Math.log2(t.scale / minScale);
    const visibleRank = CONFIG.LABEL_BASE_RANK + zoomLevels * CONFIG.LABEL_RANK_PER_ZOOM;
    labelsG.querySelectorAll('text').forEach((tx) => {
      tx.style.display = parseFloat(tx.dataset.rank) <= visibleRank ? '' : 'none';
    });
  }

  function apply() {
    g.setAttribute('transform', `translate(${t.tx} ${t.ty}) scale(${t.scale})`);
    updateLabels();
    emit('change', { ...t });
  }

  function fit() {
    const r = container.getBoundingClientRect();
    minScale = Math.max(r.width / MAP_W, r.height / MAP_H);
    maxScale = minScale * CONFIG.ZOOM_MAX_FACTOR;
    t = clampTranslate({ scale: minScale, tx: 0, ty: 0 }, r.width, r.height, MAP_W, MAP_H);
    apply();
  }

  function zoomAtScreen(factor, sx, sy) {
    const r = container.getBoundingClientRect();
    t = zoomAtPoint(t, factor, { x: sx, y: sy }, minScale, maxScale);
    t = clampTranslate(t, r.width, r.height, MAP_W, MAP_H);
    apply();
  }

  return {
    mount(el) {
      container = el;
      svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'map-svg');
      g = document.createElementNS(NS, 'g');

      const ocean = document.createElementNS(NS, 'rect');
      ocean.setAttribute('x', 0);
      ocean.setAttribute('y', 0);
      ocean.setAttribute('width', MAP_W);
      ocean.setAttribute('height', MAP_H);
      ocean.setAttribute('class', 'map-ocean');
      g.appendChild(ocean);

      const shades = assignColorIndices(WORLD.features, CONFIG.LAND_SHADES);
      labelsG = document.createElementNS(NS, 'g');
      labelsG.setAttribute('class', 'map-labels');

      WORLD.features.forEach((f, i) => {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', featureToPath(f, MAP_W, MAP_H));
        p.setAttribute('class', 'map-land s' + shades[i]);
        g.appendChild(p);

        const lab = featureLabel(f);
        const name = f.properties && f.properties.name;
        if (lab && name) {
          const pt = project(lab.lon, lab.lat, MAP_W, MAP_H);
          const text = document.createElementNS(NS, 'text');
          text.setAttribute('x', pt.x.toFixed(1));
          text.setAttribute('y', pt.y.toFixed(1));
          text.setAttribute('class', 'map-label');
          text.setAttribute('text-anchor', 'middle');
          text.dataset.rank = lab.rank;
          text.textContent = name;
          labelsG.appendChild(text);
        }
      });
      g.appendChild(labelsG);

      svg.appendChild(g);
      el.appendChild(svg);
      fit();

      svg.addEventListener('wheel', (e) => {
        e.preventDefault();
        const r = container.getBoundingClientRect();
        zoomAtScreen(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
      }, { passive: false });

      svg.addEventListener('pointerdown', (e) => {
        drag = { x: e.clientX, y: e.clientY, tx: t.tx, ty: t.ty };
        moved = false;
        svg.setPointerCapture(e.pointerId);
      });

      svg.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
        if (!moved) return;
        const r = container.getBoundingClientRect();
        t = clampTranslate({ scale: t.scale, tx: drag.tx + dx, ty: drag.ty + dy }, r.width, r.height, MAP_W, MAP_H);
        apply();
      });

      svg.addEventListener('pointercancel', () => {
        drag = null;
        moved = false;
      });

      svg.addEventListener('pointerup', (e) => {
        const wasDrag = drag;
        drag = null;
        if (wasDrag && !moved) {
          const r = container.getBoundingClientRect();
          const world = screenToWorld({ x: e.clientX - r.left, y: e.clientY - r.top }, t);
          const ll = unproject(world.x, world.y, MAP_W, MAP_H);
          if (ll.lon >= -180 && ll.lon <= 180 && ll.lat >= -90 && ll.lat <= 90) emit('click', ll);
        }
      });

      window.addEventListener('resize', () => fit());
    },
    onChange(cb) {
      listeners.change.push(cb);
    },
    onMapClick(cb) {
      listeners.click.push(cb);
    },
    getTransform() {
      return { ...t };
    },
    zoomBy(factor) {
      const r = container.getBoundingClientRect();
      zoomAtScreen(factor, r.width / 2, r.height / 2);
    },
    reset() {
      fit();
    },
  };
})();
