export function worldToScreen(pt, t) {
  return { x: pt.x * t.scale + t.tx, y: pt.y * t.scale + t.ty };
}

export function screenToWorld(pt, t) {
  return { x: (pt.x - t.tx) / t.scale, y: (pt.y - t.ty) / t.scale };
}

export function clampScale(scale, min, max) {
  return Math.max(min, Math.min(max, scale));
}

export function zoomAtPoint(t, factor, screen, min, max) {
  const newScale = clampScale(t.scale * factor, min, max);
  const k = newScale / t.scale;
  return {
    scale: newScale,
    tx: screen.x - (screen.x - t.tx) * k,
    ty: screen.y - (screen.y - t.ty) * k,
  };
}

export function clampTranslate(t, viewportW, viewportH, mapW, mapH) {
  const pixW = mapW * t.scale;
  const pixH = mapH * t.scale;
  let tx;
  let ty;
  if (pixW <= viewportW) tx = (viewportW - pixW) / 2;
  else tx = Math.min(0, Math.max(viewportW - pixW, t.tx));
  if (pixH <= viewportH) ty = (viewportH - pixH) / 2;
  else ty = Math.min(0, Math.max(viewportH - pixH, t.ty));
  return { scale: t.scale, tx, ty };
}
