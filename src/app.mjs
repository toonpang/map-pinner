function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(blob);
  });
}

function showFatal(msg) {
  const d = document.getElementById('fatal');
  d.textContent = msg;
  d.style.display = 'flex';
}

async function exportBackup(pins) {
  const images = [];
  const seen = new Set();
  for (const p of pins) {
    for (const id of p.imageIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      const rec = await store.getImage(id);
      if (rec) images.push({ id, type: rec.type, dataUrl: await blobToDataUrl(rec.blob) });
    }
  }
  const bundle = buildBundle(pins, images);
  const blob = new Blob([JSON.stringify(bundle)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  a.download = `map-pins-backup-${stamp}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

async function bootstrap() {
  if (!('indexedDB' in window)) {
    showFatal('Your browser cannot save data here (no IndexedDB). Please use Chrome, Edge, or Safari.');
    return;
  }
  try {
    await store.init();
  } catch {
    showFatal('Could not open local storage. If you are in a Private window, please try a normal window.');
    return;
  }

  mapView.mount(document.getElementById('map'));
  pinLayer.mount(document.getElementById('pin-layer'));
  panel.mount(document.getElementById('panel'));

  let pins = await store.allPins();
  const urlCache = new Map();

  async function imageUrl(id) {
    if (urlCache.has(id)) return urlCache.get(id);
    const rec = await store.getImage(id);
    const url = rec ? URL.createObjectURL(rec.blob) : '';
    urlCache.set(id, url);
    return url;
  }

  async function imagesFor(pin) {
    const out = [];
    for (const id of pin.imageIds) out.push({ id, url: await imageUrl(id) });
    return out;
  }

  function updateHint() {
    document.getElementById('hint').style.display = pins.length ? 'none' : 'block';
  }

  function refresh() {
    pinLayer.render(pins);
    updateHint();
  }

  mapView.onChange((t) => pinLayer.setTransform(t));
  pinLayer.setTransform(mapView.getTransform());

  mapView.onMapClick((ll) => {
    pinLayer.addTemp(ll.lon, ll.lat, DEFAULT_COLOR);
    panel.openNew({
      onColor: (hex) => pinLayer.updateTempColor(hex),
      onCancel: () => {
        pinLayer.removeTemp();
        panel.close();
      },
      onSave: async (data) => {
        const imageIds = [];
        try {
          for (const blob of data.newBlobs) {
            const id = uid();
            await store.putImage({ id, type: blob.type, blob });
            imageIds.push(id);
          }
          const now = Date.now();
          const pin = {
            id: uid(), title: data.title, description: data.description, color: data.color,
            lng: ll.lon, lat: ll.lat, imageIds, createdAt: now, updatedAt: now,
          };
          await store.putPin(pin);
          pins.push(pin);
          pinLayer.removeTemp();
          panel.close();
          refresh();
        } catch {
          for (const id of imageIds) { try { await store.deleteImage(id); } catch {} }
          alert('Could not save — your device may be low on storage. Try fewer/smaller photos, or Backup and remove some pins.');
        }
      },
    });
  });

  pinLayer.onPinClick(async (pin) => {
    const openView = async () => {
      panel.openView(pin, await imagesFor(pin), {
        onClose: () => panel.close(),
        onDelete: async () => {
          if (!confirm('Delete this pin? This cannot be undone.')) return;
          for (const id of pin.imageIds) {
            await store.deleteImage(id);
            urlCache.delete(id);
          }
          await store.deletePin(pin.id);
          pins = pins.filter((p) => p.id !== pin.id);
          panel.close();
          refresh();
        },
        onEdit: async () => {
          panel.openEdit(pin, await imagesFor(pin), {
            onCancel: openView,
            onSave: async (data) => {
              const newIds = [];
              try {
                const removed = pin.imageIds.filter((id) => !data.keepImageIds.includes(id));
                for (const id of removed) {
                  await store.deleteImage(id);
                  urlCache.delete(id);
                }
                for (const blob of data.newBlobs) {
                  const id = uid();
                  await store.putImage({ id, type: blob.type, blob });
                  newIds.push(id);
                }
                pin.title = data.title;
                pin.description = data.description;
                pin.color = data.color;
                pin.imageIds = data.keepImageIds.concat(newIds);
                pin.updatedAt = Date.now();
                await store.putPin(pin);
                refresh();
                openView();
              } catch {
                for (const id of newIds) { try { await store.deleteImage(id); } catch {} }
                alert('Could not save — your device may be low on storage. Try fewer/smaller photos, or Backup and remove some pins.');
              }
            },
          });
        },
      });
    };
    openView();
  });

  document.getElementById('btn-backup').addEventListener('click', async () => {
    try {
      await exportBackup(pins);
    } catch {
      alert('Could not create the backup file. Please try again.');
    }
  });
  document.getElementById('btn-restore').addEventListener('click', () => document.getElementById('restore-file').click());
  document.getElementById('restore-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const bundle = parseBundle(await file.text());
      if (!confirm('Restore will REPLACE all current pins with this backup. Continue?')) return;
      const images = [];
      for (const im of bundle.images) {
        const blob = await (await fetch(im.dataUrl)).blob();
        images.push({ id: im.id, type: im.type, blob });
      }
      await store.replaceAll(bundle.pins, images);
      urlCache.clear();
      pins = await store.allPins();
      panel.close();
      refresh();
      alert('Backup restored.');
    } catch (err) {
      alert(err.message || 'Could not restore this file.');
    }
  });

  const lb = document.getElementById('lightbox');
  lb.addEventListener('click', () => lb.classList.remove('open'));

  document.getElementById('zoom-in').addEventListener('click', () => mapView.zoomBy(1.4));
  document.getElementById('zoom-out').addEventListener('click', () => mapView.zoomBy(1 / 1.4));
  document.getElementById('zoom-reset').addEventListener('click', () => mapView.reset());

  refresh();
}
