// Drawn ground height (used by project/unproject in runtime/370 and the camera height).
// The terrain is drawn as a triangle mesh through relief31 at whole-tile corners (mesh31, runtime/380/460):
// each tile is split along its (x,y)-(x+1,y+1) diagonal. Everything standing on the ground (people, horses,
// carts, props) is placed on that same surface, interpolated inside the tile, instead of on the exact relief31
// value, which has sub-tile steps the mesh does not show. That kept feet sinking into or floating above slopes
// and made heights jump on terraces and stairs.
// `var` on purpose: project() runs during loading, before meshCache31 (a `let` in runtime/380) exists; until this
// file has run, groundLive45 is undefined and ground45 falls back to elevation30.
var groundLive45 = true;
function ground45(z, x, y) {
  if (!groundLive45 || !z) return elevation30(z, x, y);
  const m = meshCache31.get(z);
  if (!m || !(x >= 0 && y >= 0 && x < m.w && y < m.h)) return elevation30(z, x, y);
  const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, st = m.w + 1, i = yi * st + xi, v = m.verts;
  const h0 = v[i], h1 = v[i + 1], h2 = v[i + st], h3 = v[i + st + 1];
  return fx >= fy ? h0 + fx * (h1 - h0) + fy * (h3 - h1) : h0 + fy * (h2 - h0) + fx * (h3 - h2);
}

// Ground layer cache (overworld cells). The ground under everything — backdrop fill, neighbouring cells' terrain and,
// on hills, the current cell's terrain mesh — is static, but it used to be re-blitted every frame from dozens of
// overlapping chunk images (2-3x the screen's pixels). It is now painted once into a buffer a margin larger than the
// screen and blitted with one drawImage, shifted as the camera moves; it is repainted when the camera has moved
// past the margin, when zoom / screen / resolution changes, or while some ground was still a stand-in (a mesh chunk
// not built yet: every frame; a neighbouring cell still generating: every 250 ms — groundMisses45, counted in 460).
// Hooks: backdrop21 (runtime/380) paints through groundLayer45; when the current cell's mesh is in the buffer,
// groundMain45 tells paintTerrain22 (runtime/380) not to draw it again.
var groundMisses45 = 0, groundMain45 = false, groundGen45 = 0;
const groundBuf45 = {c: null, key: '', ox: 0, oy: 0, sx: 0, sy: 0, t: -1e9, complete: false, pending: 0};
function groundLayer45(z, paint, withMain) {
  const L = groundBuf45, dpr = size.dpr || 1, kx = TW * zoom / 2, ky = TH * zoom / 2;
  const ox = size.w / 2 - (cam.x - cam.y) * kx, oy = size.h * .53 - (cam.x + cam.y) * ky + camElevation45() * zoom;
  const M = Math.round(Math.max(64, Math.min(150, size.w * .14)));
  const base = state.zone + '|' + zoom.toFixed(4) + '|' + size.w + 'x' + size.h + '|' + dpr + '|' + !!withMain + '|' + (meshCache31.get(z) ? 1 : 0);
  const sun = withMain && typeof sunKey45 === 'function' ? sunKey45() : '', key = base + '|' + sun;
  let dx = ox - L.ox, dy = oy - L.oy;
  // a new sun step (world/light.js) relights the hill: keep the old picture and fade it out over 1.6 s, so light never pops
  if (L.c && L.key && L.key !== key && L.key.startsWith(base + '|')) {
    if (!L.prev) L.prev = document.createElement('canvas');
    if (L.prev.width !== L.c.width || L.prev.height !== L.c.height) { L.prev.width = L.c.width; L.prev.height = L.c.height; }
    const pg = L.prev.getContext('2d'); pg.setTransform(1, 0, 0, 1, 0, 0); pg.clearRect(0, 0, L.prev.width, L.prev.height); pg.drawImage(L.c, 0, 0);
    L.pox = L.ox; L.poy = L.oy; L.psx = L.sx; L.psy = L.sy; L.fade = frameTime;
  }
  // missing terrain chunks (count % 1000) are built a few per frame: repaint every frame until they are all in, so the
  // blocky stand-in ground is replaced quickly; a neighbouring cell still generating (x1000) is re-checked every 250 ms
  // (a neighbouring cell still generating: repaint only once some cell has actually finished, groundGen45 in runtime/460)
  const due = L.pending % 1000 ? frameTime !== L.t : L.pending && groundGen45 !== L.gen;
  if (L.key !== key || Math.abs(dx) > M || Math.abs(dy) > M || due) {
    const W = size.w + 2 * M, H = size.h + 2 * M, cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (!L.c) L.c = document.createElement('canvas');
    if (L.c.width !== cw || L.c.height !== ch) { L.c.width = cw; L.c.height = ch; }
    const g = L.c.getContext('2d'), keep = size;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    groundMisses45 = 0; size = {w: W, h: H, dpr}; // project() and the painters' culling see the larger buffer as the screen
    try { withCtx37(g, paint); } finally { size = keep; }
    // with the larger "screen", world points land (M, H*.53 - h*.53) further right/down than on the real screen
    L.key = key; L.ox = ox; L.oy = oy; L.sx = M; L.sy = H * .53 - size.h * .53; L.t = frameTime; L.pending = groundMisses45 || 0; L.gen = groundGen45; L.complete = !L.pending; dx = dy = 0;
  }
  ctx.drawImage(L.c, Math.round((dx - L.sx) * dpr) / dpr, Math.round((dy - L.sy) * dpr) / dpr, L.c.width / dpr, L.c.height / dpr);
  if (L.fade !== undefined) {
    const k = (frameTime - L.fade) / 1600;
    if (k >= 1 || k < 0 || L.key.split('|')[0] !== state.zone) L.fade = undefined;
    else { ctx.save(); ctx.globalAlpha = 1 - k * k * (3 - 2 * k); ctx.drawImage(L.prev, Math.round((ox - L.pox - L.psx) * dpr) / dpr, Math.round((oy - L.poy - L.psy) * dpr) / dpr, L.prev.width / dpr, L.prev.height / dpr); ctx.restore(); }
  }
  groundMain45 = !!withMain;
}
