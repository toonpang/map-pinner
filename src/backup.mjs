export const BACKUP_FORMAT = 'map-pinner-backup';
export const BACKUP_VERSION = 1;

export function buildBundle(pins, images) {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    pins,
    images, // [{ id, type, dataUrl }]
  };
}

function isPin(p) {
  return p && typeof p.id === 'string'
    && typeof p.title === 'string'
    && typeof p.description === 'string'
    && typeof p.color === 'string'
    && typeof p.lng === 'number'
    && typeof p.lat === 'number'
    && Array.isArray(p.imageIds);
}

function isImage(im) {
  return im && typeof im.id === 'string'
    && typeof im.type === 'string'
    && typeof im.dataUrl === 'string';
}

export function parseBundle(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file is not a valid backup (could not read it).');
  }
  if (!data || data.format !== BACKUP_FORMAT) {
    throw new Error('This does not look like a Map Pinner backup file.');
  }
  if (data.version > BACKUP_VERSION) {
    throw new Error('This backup was made by a newer version of the app.');
  }
  if (!Array.isArray(data.pins) || !Array.isArray(data.images)) {
    throw new Error('This backup file is incomplete or damaged.');
  }
  if (!data.pins.every(isPin) || !data.images.every(isImage)) {
    throw new Error('This backup file is incomplete or damaged.');
  }
  return { pins: data.pins, images: data.images };
}
