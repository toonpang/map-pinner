export const MAP_W = 1000;
export const MAP_H = 500;

export const PALETTE = [
  { name: 'Red', hex: '#ef4444' },
  { name: 'Orange', hex: '#f97316' },
  { name: 'Yellow', hex: '#eab308' },
  { name: 'Green', hex: '#22c55e' },
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'Purple', hex: '#a855f7' },
  { name: 'Pink', hex: '#ec4899' },
];

export const DEFAULT_COLOR = '#3b82f6';

export const CONFIG = {
  IMAGE_MAX_EDGE: 1600,
  JPEG_QUALITY: 0.82,
  DB_NAME: 'mapPinnerDB',
  DB_VERSION: 1,
  ZOOM_MAX_FACTOR: 24,
  LAND_SHADES: 6,
  LABEL_BASE_PX: 11,
  // Label reveal: show a country's name when its Natural Earth `rank` is <=
  // LABEL_BASE_RANK + (zoom levels past fit) * LABEL_RANK_PER_ZOOM. So the world
  // view shows only the major countries, and smaller ones appear as you zoom in.
  LABEL_BASE_RANK: 3.5,
  LABEL_RANK_PER_ZOOM: 1.1,
};
