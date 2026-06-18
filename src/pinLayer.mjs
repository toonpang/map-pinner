const pinLayer = (function () {
  let layer;
  let t = { scale: 1, tx: 0, ty: 0 };
  let pins = [];
  let temp = null;
  const listeners = { click: [] };

  function screenPos(lng, lat) {
    return worldToScreen(project(lng, lat, MAP_W, MAP_H), t);
  }

  function place(el, lng, lat) {
    const s = screenPos(lng, lat);
    el.style.left = s.x + 'px';
    el.style.top = s.y + 'px';
  }

  function makeMarker(color) {
    const el = document.createElement('button');
    el.className = 'pin-marker';
    el.style.setProperty('--pin-color', color);
    return el;
  }

  function renderAll() {
    layer.querySelectorAll('.pin-marker[data-id]').forEach((n) => n.remove());
    for (const p of pins) {
      const el = makeMarker(p.color);
      el.dataset.id = p.id;
      el.title = p.title || 'Untitled';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        listeners.click.forEach((f) => f(p));
      });
      place(el, p.lng, p.lat);
      layer.appendChild(el);
    }
  }

  function reposition() {
    layer.querySelectorAll('.pin-marker[data-id]').forEach((el) => {
      const p = pins.find((x) => x.id === el.dataset.id);
      if (p) place(el, p.lng, p.lat);
    });
    if (temp) place(temp.el, temp.lng, temp.lat);
  }

  return {
    mount(el) {
      layer = el;
    },
    setTransform(nt) {
      t = nt;
      reposition();
    },
    render(list) {
      pins = list;
      renderAll();
    },
    addTemp(lng, lat, color) {
      this.removeTemp();
      const el = makeMarker(color);
      el.classList.add('pin-temp');
      place(el, lng, lat);
      layer.appendChild(el);
      temp = { el, lng, lat };
    },
    updateTempColor(color) {
      if (temp) temp.el.style.setProperty('--pin-color', color);
    },
    removeTemp() {
      if (temp) {
        temp.el.remove();
        temp = null;
      }
    },
    onPinClick(cb) {
      listeners.click.push(cb);
    },
  };
})();
