# Map Pinner — Design Spec

**Date:** 2026-06-18
**Status:** Approved (design), pending implementation plan

## 1. Overview

A self-contained single-page application that displays a modern world map and lets a
user drop pins on it. Each pin holds a title, description, and one or more photos. Pins
are saved automatically and can be revisited, edited, or deleted. The app is built for a
non-technical user on a computer (Mac/Windows): they double-click one file and it opens
in any browser with no install, no internet, and no other dependencies.

## 2. Goals

- Works **fully offline** by opening a single `index.html` file (double-click).
- **No build tools, no install, no external requests** at runtime.
- A **modern, dark-themed** vector world map that stays sharp at any zoom (high resolution).
- Smooth **zoom** (toward cursor) and **pan** (drag).
- Drop a pin by clicking the map; capture **title, description, color, photos** in a side panel.
- Pins **persist automatically** across reloads.
- Revisit a pin by clicking it; **edit** and **delete** supported.
- **Backup/Restore** everything (pins + photos) to/from a single file.

## 3. Non-goals (out of scope for v1)

- Accounts / login.
- Live multi-user sharing or real-time collaboration.
- Cross-device sync (pins following the user between phone and laptop).
- Search / filter / named pin categories (color is supported, but it's a free visual
  choice — there are no named categories or filtering by color in v1).
- Street-level / satellite map detail (the map is a stylized vector world map).

These can be added later; none require rearchitecting v1.

## 4. Delivery & runtime constraints

- **Primary delivery:** send the single `index.html` file; the friend double-clicks it.
- Must run from the `file://` protocol (no web server required).
- Everything — HTML, CSS, JavaScript, and the world map geometry — is **inlined into the
  one file**. No CDN, no fonts fetched over the network, no external image assets.
- **Optional future delivery (no code change):** the same file can be hosted and turned
  into an installable PWA. Noted as future work only; not built in v1.

## 5. Architecture

Single `index.html` containing three inline sections:

1. **Styles** — one `<style>` block; dark-modern theme via CSS variables.
2. **Markup** — map container, corner toolbar, and the side panel.
3. **Script** — one `<script>` block organized into small, isolated modules
   (plain functions/objects, no framework):
   - `projection` — converts between geographic coordinates (lon/lat) and screen pixels.
   - `mapView` — renders the world map; owns zoom/pan state.
   - `pinLayer` — renders pin markers at constant on-screen size, positioned via `projection`.
   - `store` — persistence (IndexedDB) for pins and image blobs.
   - `backup` — export/import everything to/from a single JSON file.
   - `panel` — side-panel UI and create/view/edit flows.
   - `app` — wires the modules together and handles events.

Each module has a clear job, a small interface, and can be reasoned about independently.

## 6. Map rendering

- **Source geometry:** a public-domain low-resolution world map (Natural Earth 110m,
  country polygons) as GeoJSON, **minified and embedded inline** in the file
  (~100–250 KB). Public domain — no attribution constraints.
- **Projection:** equirectangular (linear lon→x, lat→y). Chosen because the lon/lat ↔
  pixel conversion is trivial and exact, which keeps pin placement correct under any
  zoom/pan. Map width:height = 2:1.
- **Drawing:** an `<svg>` with the country polygons as `<path>` elements inside a single
  transform group `<g>`. Vector = crisp at any zoom.
- **Zoom/pan:** the group's transform (scale + translate) is updated on wheel (zoom toward
  cursor) and drag (pan). Zoom is clamped to sensible min/max; panning is clamped so the
  map can't be lost off-screen. A corner control offers **+ / − / reset view**.
- **Pin sizing:** markers are drawn in a separate overlay and re-projected each frame so
  they stay glued to their geographic location **but keep a constant on-screen size**
  (they do not balloon when zooming in).

## 7. Data model

```
Pin {
  id:          string   // generated unique id
  title:       string
  description: string
  color:       string   // hex from the preset palette; defaults to the default swatch
  lng:         number   // longitude, geographic
  lat:         number   // latitude, geographic
  imageIds:    string[] // references to image blobs in the image store
  createdAt:   number   // epoch ms
  updatedAt:   number   // epoch ms
}

Image {
  id:    string
  blob:  Blob           // downscaled image bytes
  type:  string         // mime type, e.g. image/jpeg
}
```

## 8. Storage & persistence

- **IndexedDB** with two object stores: `pins` (metadata) and `images` (photo blobs).
- IndexedDB is used (rather than `localStorage`) because photos easily exceed the
  ~5 MB `localStorage` cap; IndexedDB stores binary blobs efficiently and at scale.
- Pins and images load on startup and render immediately. Every create/edit/delete writes
  through to IndexedDB so a reload restores the exact state.

## 9. Image handling

- **Add photos:** a file input (`accept="image/*"`, `multiple`) plus drag-and-drop onto
  the panel.
- **Downscale on add:** each image is resized client-side (max ~1600 px on the long edge)
  and re-encoded (JPEG, reasonable quality) before storage. Keeps the app fast and storage
  small for phone-sized photos. Originals are not retained.
- **Gallery:** thumbnails shown in the panel; clicking a thumbnail opens a simple lightbox
  (enlarged view) overlaid on the map.
- **Remove:** in edit mode, each thumbnail has a remove control.

## 10. UI / UX

**Layout**
- Full-bleed map filling the viewport.
- **Top-left corner:** app title + toolbar — **Backup**, **Restore** buttons.
- **Bottom-right corner:** zoom **+ / − / reset** controls.
- **Right side panel:** frosted-glass, slides in/out; holds create/view/edit content.

**Theme (dark modern)**
- Deep slate/navy ocean background; subtly lit landmasses with soft borders.
- Accent color for pins (soft glow) and primary buttons.
- Defined via CSS variables so the palette is easy to adjust.

**Pin markers**
- Teardrop/dot markers with a soft glow; gentle hover state showing the pin title.
- Each marker is rendered in **its pin's chosen color** (fill + glow).

**Pin color picker**
- A row of ~7 preset color **swatches** shown in the side panel when creating or editing a
  pin (e.g. red, orange, yellow, green, blue, purple, pink). Tapping a swatch selects it;
  the selected swatch is clearly highlighted.
- A sensible **default color** is pre-selected for new pins.
- The palette is defined in one place (CSS variables / a constants list) so it's easy to
  adjust. In **view** mode the pin's color is shown (selected swatch highlighted, read-only).

## 11. User flows

**Add a pin**
1. User clicks an empty spot on the map.
2. A temporary pin drops at that location; the panel slides in in **new-pin** mode
   (empty Title, Description, color swatches with the default pre-selected, Add-photos).
   The temporary marker reflects the currently selected color live.
3. **Save** → pin is written to storage, becomes permanent, panel slides closed.
4. **Cancel / X** → temporary pin is discarded, panel closes, nothing saved.

**View a pin**
1. User clicks a saved pin.
2. Panel slides in in **view** mode: title, description, color (selected swatch), photo gallery.
3. Buttons: **Edit**, **Delete**, **Close**.

**Edit a pin**
1. From view mode, **Edit** makes fields editable (including the color swatches) and
   allows adding/removing photos. Changing the color updates the marker live.
2. **Save** updates storage and returns to **view** mode; **Cancel** discards changes and returns to view mode.

**Delete a pin**
1. **Delete** asks for confirmation.
2. On confirm, the pin and its images are removed from storage and the map.

**Backup**
1. **Backup** serializes all pins + images (images base64-encoded) into one JSON file.
2. Browser downloads `map-pins-backup-YYYYMMDD.json`.

**Restore**
1. **Restore** opens a file picker for a previously exported backup file.
2. App validates the file; on success it asks before **replacing** current data.
3. A corrupt/invalid file shows a friendly error and **leaves existing data untouched**.

## 12. Error handling & edge cases

- **Storage quota exceeded** → friendly message suggesting Backup + removing some photos.
- **Invalid/corrupt import file** → friendly error; current data preserved.
- **No pins yet** → a subtle hint ("Click anywhere on the map to add your first pin").
- **Clicking land vs ocean** → pins can be placed anywhere; placement is by coordinate.
- **Very large backup files** → expected (photos inline); export still produces one file.
- **Browsers without IndexedDB** (rare) → show a clear unsupported-browser message.

## 13. Testing strategy

- **Pure helpers are unit-testable:** projection math (lon/lat ↔ pixel round-trip) and
  backup serialize/deserialize are written as pure functions and covered by small tests.
  (Dev-time testing tools do not ship in the delivered file and do not affect the
  zero-dependency runtime for the end user.)
- **Manual test checklist** (the delivered-experience smoke test):
  1. Open file → map renders, zoom/pan work.
  2. Click map → panel opens → enter title/description, pick a color, add photos → Save →
     pin appears in the chosen color.
  3. Reload → pin and photos still present.
  4. Click pin → details show → Edit → change → Save → persists.
  5. Delete pin → confirm → gone after reload.
  6. Backup → file downloads.
  7. Clear data / different browser → Restore → everything returns.
  8. Restore a garbage file → friendly error, existing data intact.

## 14. Project layout

```
map-pinner/
  index.html                 # the entire app (delivered file)
  docs/superpowers/specs/    # this spec
  (dev-only build/test assets, if any, kept out of the delivered file)
```

The deliverable is exactly one file: `index.html`.

## 15. Future / optional (not in v1)

- **Host as a PWA** (installable app icon, auto-updates) — same code, no rewrite.
- **Named pin categories & filtering** (e.g. home / visited / want-to-go) — per-pin
  color is already supported in v1; this would add named groups and filtering on top.
- **Search & filter.**
- **Cross-device sync / sharing** (requires accounts + server — a separate project).
