// Lighting and terrain materials (Phase 2).
//  - Sun: sunAt45(minute) is the same sun as sun37 (runtime/440) as a light vector. Terrain is lit in steps of 25 in-game
//    minutes (sunKey45): terrain chunks (runtime/460) are re-lit for the new step and the cached ground layer
//    (world/ground.js) crossfades from the old picture, so the light never pops.
//  - lightVertex45: per terrain vertex, Lambert sun shading by slope (lit faces warm at golden hour, faces turned away cool)
//    and materials by slope and altitude: grass on flats (the ground texture), red Deccan laterite on slopes, dark basalt
//    on steep faces, drier straw-coloured ground high up, all varied by noise17. Baked once per chunk; costs nothing per frame.
//  - castShadow45: trees and tall props (drawSprite21, runtime/510) cast a soft shadow away from the sun, long at dawn and
//    dusk, short at noon, none at night. Buildings and walls cast theirs in shadows37 (runtime/440).
//  - nightShade45: the night shade (runtime/040) is a low-resolution light map: a dark tint with soft holes punched by
//    lamps, torches, campfires, lit windows, temple deepmalas and Shivaji's torch, plus a warm glow, gently flickering.
// `var` on purpose: these are read by runtime files that may run before this file has (see ground.js).
var lightLive45 = true, lights45 = [];
function sunAt45(min) {
  const h = min / 60; if (h < 5.6 || h > 18.6) return null;
  const u = clamp((h - 6) / 12, 0, 1), el = Math.max(.12, Math.sin(Math.PI * u) * 1.15), az = Math.PI * (.15 + .7 * u),
    dx = Math.cos(az) * 1.1, dy = (1 - Math.sin(az)) * .55 + .35, n = Math.hypot(dx, dy);
  return {lx: -dx / n * Math.cos(el), ly: -dy / n * Math.cos(el), lz: Math.sin(el), warm: 1 - Math.min(1, Math.sin(Math.PI * u) * 2.2)};
}
function sunKey45() { if (!lightLive45) return '-'; const m = Math.round(state.minute / 25) * 25; return sunAt45(m) ? 's' + m : 'n'; }
function sunNow45() { const k = sunKey45(); return k[0] === 's' ? sunAt45(+k.slice(1)) : null; }

// Per terrain vertex (called from vattr38, runtime/460, whose [r,g,b,a] attribute is drawn as a smooth gradient over each
// triangle, so neighbouring triangles never show seams): v = the vertex's rock colour/alpha; gx,gy: rise (px) per tile along
// x and y; hh: height; x,y: vertex. Layers composited over v: red laterite on slopes, darker basalt where it is rock,
// straw-coloured dry heights, then the sun (faces turned away darker and cooler, faces toward it warm at golden hour).
function lightVertex45(v, gx, gy, hh, x, y) {
  const S = 1 / 30, nx = -gx * S, ny = -gy * S, nl = Math.hypot(nx, ny, 1), slope = Math.hypot(gx, gy), sn = sunNow45();
  const nz = .7 + .6 * noise17(x * 3 + 11, y * 3 + 7); // natural variation, 0.7..1.3
  let [r, g, b, a] = v;
  if (a > 0) { const k = Math.min(1, a) * .45; r -= (r - 70) * k; g -= (g - 66) * k; b -= (b - 60) * k; a = Math.min(.92, a * 1.08); } // basalt
  const over = (R, G, B, A) => { if (A <= .004) return; const o = A + a * (1 - A); r = (R * A + r * a * (1 - A)) / o; g = (G * A + g * a * (1 - A)) / o; b = (B * A + b * a * (1 - A)) / o; a = o; };
  if (slope > 4) over(160, 88, 54, Math.min(.28, (slope - 4) / 20) * (slope < 22 ? 1 : Math.max(0, 1 - (slope - 22) / 16)) * nz); // laterite
  if (hh > 170) over(186, 168, 112, Math.min(.14, (hh - 170) / 700) * nz); // dry heights
  if (sn) { const lam = Math.max(0, (nx * sn.lx + ny * sn.ly + sn.lz) / nl), d = (lam - sn.lz) * (1 + sn.warm * .4);
    if (d < -.01) over(30, 34, 52, Math.min(.32, -d * .5)); else if (d > .01) sn.warm > .3 ? over(255, 186, 110, Math.min(.2, d * .4)) : over(255, 244, 220, Math.min(.14, d * .3)); }
  return [r, g, b, a];
}
// Soft cast shadow of a tall sprite standing at screen point p (feet), height hpx (projection px), shadow half-width rx/ry (px).
// Returns false when there is no sun (the caller then draws its round contact shadow).
function castShadow45(p, hpx, rx, ry) {
  if (!lightLive45 || viewMode !== 'iso') return false;
  const s = sun37(), n = darkness(); if (!s || n > .5) return false;
  const W = env37.weather ? weather37() : {cloud: 0}, a = (1 - n * 2) * (1 - W.cloud * .7); if (a < .08) return false;
  const L = Math.min(4.5, hpx / 26 * s.len), vx = (s.dx - s.dy) * TW * zoom / 2, vy = (s.dx + s.dy) * TH * zoom / 2, len = Math.hypot(vx, vy) * L;
  ctx.save(); ctx.translate(p.x, p.y + 2 * zoom); ctx.rotate(Math.atan2(vy, vx)); ctx.globalAlpha *= a;
  ctx.drawImage(shadow45, -rx * .5, -ry, len + rx, ry * 2);
  ctx.restore(); return true;
}

// ---- night light map ------------------------------------------------------------------------------------------------
const lightMap45 = {c: null, blob: null, warm: null};
function lightBlob45(warm) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (warm) { r.addColorStop(0, 'rgba(255,170,80,.55)'); r.addColorStop(.45, 'rgba(255,140,60,.18)'); r.addColorStop(1, 'rgba(255,120,40,0)'); }
  else { r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(.5, 'rgba(0,0,0,.65)'); r.addColorStop(1, 'rgba(0,0,0,0)'); }
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c;
}
function lightAt45(x, y, r, s = .8) { if (lightLive45 && lights45.length < 120) lights45.push([x, y, r, s]); }
// Called from the night shade in runtime/040 with n = darkness(). Returns false when it does not apply (indoors, first person).
function nightShade45(n) {
  if (!lightLive45) return false;
  if (viewMode !== 'iso' || zone().indoor) { lights45.length = 0; return false; }
  const L = lightMap45, sc = 1 / 3, w = Math.max(1, Math.ceil(size.w * sc)), h = Math.max(1, Math.ceil(size.h * sc)), t = frameTime / 1000, z = zone();
  if (!L.c) { L.c = document.createElement('canvas'); L.blob = lightBlob45(false); L.warm = lightBlob45(true); }
  if (L.c.width !== w || L.c.height !== h) { L.c.width = w; L.c.height = h; }
  const g = L.c.getContext('2d'), fl = (x, k) => .93 + .07 * Math.sin(t * k + x);
  // light sources (screen px)
  if (n > .3 && !state.horse) { const p = project(state.x, state.y); lightAt45(p.x, p.y - 18 * zoom, 150 * zoom * fl(1, 11), .85); }
  else if (n > .3) { const p = project(state.x, state.y); lightAt45(p.x, p.y - 30 * zoom, 120 * zoom * fl(1, 11), .7); }
  for (const a of z.landmarks) if (a.type === 'camp' || a.type === 'exit') { const p = project(a.x, a.y, 12); lightAt45(p.x, p.y, 85 * zoom * fl(a.x, 9), .75); }
  const R = 22;
  for (const b of z.buildings) {
    const cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2; if (Math.abs(cx - cam.x) > R || Math.abs(cy - cam.y) > R) continue;
    const k = b[4], hs = (b._g37 ??= hash33(b[0] * 7 + ':' + b[1] * 11)) % 100, civic = /^(temple|mosque|chavdi|rest|school)33$/.test(k) || k === 'palace';
    if (!((typeof resid37 === 'function' && resid37(k, b[5])) || civic || k === 'ws35' || k === 'stall30')) continue; if (!civic && hs > 68) continue;
    const p = project(b[0] + b[2] * (.3 + (hs % 40) / 100), b[1] + b[3] + .03, 14); lightAt45(p.x, p.y, (civic ? 95 : 58) * zoom * fl(hs, 7), civic ? .7 : .55);
  }
  if (typeof PARTS70 === 'object' && PARTS70[state.zone]) for (const b of PARTS70[state.zone]) {
    if (Math.abs(b[0] - cam.x) > 30 || Math.abs(b[1] - cam.y) > 30) continue; const k = b[4];
    if (k === 'deepmala70') { const p = project(b[0] + b[2] / 2, b[1] + b[2] / 2, 60); lightAt45(p.x, p.y, 170 * zoom * fl(b[0], 9), .95); }
    else if (k === 'temple70' || k === 'vimana70' || k === 'gopuram70') { const p = project(b[0] + b[2] / 2, b[1] + b[3] - 1, 16); lightAt45(p.x, p.y, 115 * zoom * fl(b[1], 8), .8); }
  }
  // dark tint with soft holes
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, w, h);
  g.fillStyle = `rgba(19,31,66,${(n * .52).toFixed(3)})`; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';
  for (const [x, y, r, s] of lights45) { if (x < -r || y < -r || x > size.w + r || y > size.h + r) continue; g.globalAlpha = s; g.drawImage(L.blob, (x - r) * sc, (y - r) * sc, 2 * r * sc, 2 * r * sc); }
  ctx.save(); ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(L.c, 0, 0, size.w, size.h);
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, s] of lights45) { if (x < -r || y < -r || x > size.w + r || y > size.h + r) continue; ctx.globalAlpha = Math.min(1, n * s * .55); ctx.drawImage(L.warm, x - r * .7, y - r * .7, r * 1.4, r * 1.4); }
  ctx.restore(); lights45.length = 0; return true;
}
