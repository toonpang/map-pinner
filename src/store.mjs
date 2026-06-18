let _db = null;

function _open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(CONFIG.DB_NAME, CONFIG.DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('pins')) db.createObjectStore('pins', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('images')) db.createObjectStore('images', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function _os(name, mode) {
  return _db.transaction(name, mode).objectStore(name);
}

function _req(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function _done(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

const store = {
  async init() {
    _db = await _open();
  },
  async allPins() {
    return _req(_os('pins', 'readonly').getAll());
  },
  async putPin(pin) {
    const os = _os('pins', 'readwrite');
    os.put(pin);
    return _done(os.transaction);
  },
  async deletePin(id) {
    const os = _os('pins', 'readwrite');
    os.delete(id);
    return _done(os.transaction);
  },
  async getImage(id) {
    return _req(_os('images', 'readonly').get(id));
  },
  async putImage(img) {
    const os = _os('images', 'readwrite');
    os.put(img);
    return _done(os.transaction);
  },
  async deleteImage(id) {
    const os = _os('images', 'readwrite');
    os.delete(id);
    return _done(os.transaction);
  },
  async replaceAll(pins, images) {
    const tx = _db.transaction(['pins', 'images'], 'readwrite');
    tx.objectStore('pins').clear();
    tx.objectStore('images').clear();
    for (const p of pins) tx.objectStore('pins').put(p);
    for (const im of images) tx.objectStore('images').put(im);
    return _done(tx);
  },
};
