// Sea & coast of the Konkan: the Arabian Sea, its shores, the Maratha fleet and the sea forts.
// - Sea info per overworld cell (info85): which water is open sea (not a river or tank), its depth (distance from land,
//   read across cell seams so the gradient never breaks at a seam), sandy beaches and rocky shores. The ground painter
//   (runtime/460 terrainGen38) bakes the depth gradient, wet sand, shore foam and rocky foreshore into the cached ground
//   texture, so the look costs nothing per frame.
// - Surf and swell (Sea85.fx, called from render in runtime/020): a few batched strokes per frame, near the camera only.
// - Ships (Sea85.near, called from nearObjects25 in runtime/380): gurabs, galbats, merchant pals and fishing hodis sail
//   fixed routes (position = f(time): no update cost), drawn from cached 8-direction sprites with a wake.
// - Harbours: a jetty at every ferry landing with boats moored to it; beached boats and Koli nets on the beaches (Plots50).
// - Sea forts (Sindhudurg, Khanderi, Janjira): curtain wall with buruj on the island shore, a sea gate (darwaja) at the
//   landing, cannons on the walls (wallGuns45), sweet-water wells, a claimed temple plot (for the faith system).
// - Sea passage (Sea85.sail, called from seaPanel28 in runtime/320): an animated crossing instead of the old chart; a
//   hostile galbat may intercept (exchange broadsides, then board her: startEncounter).
const SEA85 = {info: new WeakMap(), mask: new WeakMap(), zid: new Map(), built: 0, builtT: -1};
function zid85(z) { let k = SEA85.zid.get(z); if (k === undefined) { k = Object.keys(ZONES).find(i => ZONES[i] === z) || ''; SEA85.zid.set(z, k); } return k; }
// tile water mask of a region (1 = water), rebuilt if its water list changes
function wmask85(z) {
  const m = SEA85.mask.get(z); if (m && m.n === z.water.length) return m.a;
  const w = z.width || 48, h = z.height || 34, a = new Uint8Array(w * h);
  for (const r of z.water) {
    const x0 = Math.max(0, Math.floor(r[0])), x1 = Math.min(w, Math.ceil(r[0] + r[2])), y0 = Math.max(0, Math.floor(r[1])), y1 = Math.min(h, Math.ceil(r[1] + r[3]));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (boxHas(x + .5, y + .5, r)) a[y * w + x] = 1;
  }
  SEA85.mask.set(z, {n: z.water.length, a}); return a;
}
// water at a world tile (overworld coordinates); beyond the western edge of the map is open sea
function waterW85(wx, wy) {
  const c = Math.floor(wx / W25), r = Math.floor(wy / H25);
  if (c < 0) return 1; if (c >= C25 || r < 0 || r >= R25) return c < 2 ? 1 : 0;
  const z = ZONES[cell25(c, r)]; if (!z) return c < 2 ? 1 : 0;
  return wmask85(z)[Math.floor(wy - r * H25) * (z.width || W25) + Math.floor(wx - c * W25)];
}
// Sea info of an overworld cell (null inland). Window = the cell plus a 14-tile margin read from its neighbours.
function info85(z) {
  if (!z || !z.world25 || !z.worldOffset25 || z.indoor) return null;
  const I = SEA85.info.get(z); if (I && I.n === z.water.length) return I.v;
  const [ox, oy] = z.worldOffset25, put = v => (SEA85.info.set(z, {n: z.water.length, v}), v);
  if (ox >= 3 * W25) return put(null);
  const w = z.width || W25, h = z.height || H25, M = 14, WW = w + 2 * M, HH = h + 2 * M, N = WW * HH, own = wmask85(z), wat = new Uint8Array(N);
  let any = 0;
  for (let y = 0; y < HH; y++) for (let x = 0; x < WW; x++) {
    const lx = x - M, ly = y - M, v = lx >= 0 && ly >= 0 && lx < w && ly < h ? own[ly * w + lx] : waterW85(ox + lx + .5, oy + ly + .5);
    wat[y * WW + x] = v; any += v;
  }
  if (!any) return put(null);
  const q = new Int32Array(N), dist = new Uint8Array(N).fill(250); let qh = 0, qt = 0;
  const step = (i, d, ok, arr) => { const x = i % WW;
    if (x > 0 && ok(i - 1) && arr[i - 1] > d) { arr[i - 1] = d; q[qt++] = i - 1; }
    if (x < WW - 1 && ok(i + 1) && arr[i + 1] > d) { arr[i + 1] = d; q[qt++] = i + 1; }
    if (i >= WW && ok(i - WW) && arr[i - WW] > d) { arr[i - WW] = d; q[qt++] = i - WW; }
    if (i + WW < N && ok(i + WW) && arr[i + WW] > d) { arr[i + WW] = d; q[qt++] = i + WW; } };
  // distance of every water tile from the nearest land (250 = no land in the window)
  for (let i = 0; i < N; i++) if (!wat[i]) { dist[i] = 0; q[qt++] = i; }
  const isW = i => wat[i] === 1;
  while (qh < qt) { const i = q[qh++], d = dist[i] + 1; if (d < 41) step(i, d, isW, dist); }
  // open sea: wide water (>= 4 tiles from land) and everything joined to it at >= 3 tiles, then a 3-tile shallow fringe
  const sea = new Uint8Array(N); qh = qt = 0;
  for (let i = 0; i < N; i++) if (wat[i] && dist[i] >= 4) { sea[i] = 1; q[qt++] = i; }
  if (!qt) return put(null);
  while (qh < qt) { const i = q[qh++], x = i % WW;
    for (const j of [x > 0 ? i - 1 : -1, x < WW - 1 ? i + 1 : -1, i - WW, i + WW]) if (j >= 0 && j < N && !sea[j] && wat[j] && dist[j] >= 3) { sea[j] = 1; q[qt++] = j; } }
  for (let k = 0; k < 3; k++) { const add = [];
    for (let i = 0; i < N; i++) if (wat[i] && !sea[i]) { const x = i % WW; if ((x > 0 && sea[i - 1]) || (x < WW - 1 && sea[i + 1]) || (i >= WW && sea[i - WW]) || (i + WW < N && sea[i + WW])) add.push(i); }
    for (const i of add) sea[i] = 1; }
  // distance of land tiles from the sea (beaches are 1-2 tiles wide)
  const ld = new Uint8Array(N).fill(9); qh = qt = 0;
  for (let i = 0; i < N; i++) if (sea[i]) { ld[i] = 0; q[qt++] = i; }
  const isL = i => !wat[i];
  while (qh < qt) { const i = q[qh++], d = ld[i] + 1; if (d < 4) step(i, d, isL, ld); }
  const id = zid85(z), isle = islands24.has(id), depth = new Float32Array(w * h).fill(-1), shore = new Uint8Array(w * h);
  let seaTiles = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y + M) * WW + x + M, o = y * w + x;
    if (sea[i]) { depth[o] = Math.min(1, (dist[i] - 1) / 11); seaTiles++; continue; }
    if (wat[i] || ld[i] > 2) continue;
    const wx = ox + x, wy = oy + y, rocky = isle || noise17(Math.floor((wx + wy * .4) / 9), Math.floor(wy / 23) + 911) > .64;
    shore[o] = rocky ? (ld[i] <= 1 ? 2 : 0) : (ld[i] <= (noise17(Math.floor(wy / 5), 77) > .45 ? 2 : 1) ? 1 : 0);
  }
  // surf edges: land tile sides facing the sea, merged into runs of up to 4 tiles: [x0,y0,x1,y1,nx,ny,phase]
  const seg = [], landAt = (x, y) => !wat[(y + M) * WW + x + M], seaAt = (x, y) => sea[(y + M) * WW + x + M] === 1;
  for (const [nx, ny] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const horiz = ny !== 0, A = horiz ? h : w, B = horiz ? w : h;
    for (let a = 0; a < A; a++) { let run = -1;
      for (let b = 0; b <= B; b++) {
        const x = horiz ? b : a, y = horiz ? a : b, on = b < B && landAt(x, y) && seaAt(x + nx, y + ny);
        if (on && run < 0) run = b;
        if (run >= 0 && (!on || b - run >= 4)) {
          const e = horiz ? (ny < 0 ? y : y + 1) : (nx < 0 ? x : x + 1);
          if (horiz) seg.push(run, e, b, e, nx, ny, noise17(run * 7 + a, 31)); else seg.push(e, run, e, b, nx, ny, noise17(run * 7 + a, 37));
          run = on ? b : -1;
        }
      } }
  }
  // swell crests on deep water, a jittered 7-tile grid
  const swell = [];
  for (let gy = 2; gy < h; gy += 7) for (let gx = 2; gx < w; gx += 7) {
    const x = gx + noise17(gx, gy + 5) * 5, y = gy + noise17(gx + 3, gy) * 5, o = Math.floor(y) * w + Math.floor(x);
    if (o >= 0 && o < w * h && depth[o] > .3) swell.push(x, y, noise17(gx, gy));
  }
  return put({w, h, M, WW, ox, oy, wat, sea, dist, depth, shore, seaTiles, isle, seg: Float32Array.from(seg), swell: Float32Array.from(swell)});
}
// Sea colour by depth (0 = shallow over sand … 1 = deep), a 64-entry lookup for the ground painter
const SEALUT85 = (() => { const st = [[0, '#76b3a5'], [.16, '#4f9ea2'], [.4, '#33809a'], [.7, '#24638a'], [1, '#1b4c6d']], o = new Uint8Array(64 * 3);
  for (let i = 0; i < 64; i++) { const d = i / 63; let k = 0; while (k < st.length - 2 && d > st[k + 1][0]) k++;
    const a = rgb17(st[k][1]), b = rgb17(st[k + 1][1]), t = (d - st[k][0]) / (st[k + 1][0] - st[k][0]);
    for (let c = 0; c < 3; c++) o[i * 3 + c] = Math.round(a[c] + (b[c] - a[c]) * Math.max(0, Math.min(1, t))); }
  return o; })();

// ---- surf and swell, drawn every frame over the ground (batched, near the camera only) ----------------------------
const FX85 = {b: [0, 1, 2, 3, 4].map(() => new Float32Array(6 * 900)), n: new Int32Array(5), list: []};
function fx85(z) {
  if (viewMode !== 'iso' || !z || z.indoor || !z.world25 || !z.worldOffset25 || z.worldOffset25[0] + cam.x > 3 * W25 + 40) return; // inland: no sea in view
  const own = info85(z), kx = TW * zoom / 2, ky = TH * zoom / 2, ce = camElevation45() * zoom, cx0 = size.w / 2, cy0 = size.h * .53, t = frameTime / 1000;
  const L = FX85.list; L.length = 0; if (own) L.push(z, 0, 0);
  for (const o of nearby25(z, 40)) {
    let I = SEA85.info.get(o.z);
    if (!I || I.n !== o.z.water.length) { if (SEA85.builtT !== frameTime) { SEA85.builtT = frameTime; SEA85.built = 0; } if (SEA85.built++ > 0) continue; info85(o.z); I = SEA85.info.get(o.z); }
    if (I?.v) L.push(o.z, o.dx, o.dy);
  }
  if (!L.length) return;
  FX85.n.fill(0);
  const B = FX85.b, N = FX85.n, W = size.w + 60, H = size.h + 60;
  const put = (k, x0, y0, xc, yc, x1, y1) => { const n = N[k]; if (n >= 900) return; const a = B[k], i = n * 6; a[i] = x0; a[i + 1] = y0; a[i + 2] = xc; a[i + 3] = yc; a[i + 4] = x1; a[i + 5] = y1; N[k] = n + 1; };
  for (let li = 0; li < L.length; li += 3) {
    const S = info85(L[li]), dx = L[li + 1] - cam.x, dy = L[li + 2] - cam.y, s = S.seg, sw = S.swell;
    for (let i = 0; i < s.length; i += 7) {
      const ax = s[i] + dx, ay = s[i + 1] + dy, bx = s[i + 2] + dx, by = s[i + 3] + dy;
      const X0 = cx0 + (ax - ay) * kx, Y0 = cy0 + (ax + ay) * ky + ce; if (X0 < -60 || X0 > W || Y0 < -60 || Y0 > H) continue;
      const nx = s[i + 4], ny = s[i + 5], ph = s[i + 6];
      // two crests rolling in from ~0.8 tiles out, and the wash line on the sand
      for (let c = 0; c < 2; c++) {
        const u = (t * .19 + ph + c * .5) % 1, off = .82 - u * .74, al = Math.sin(u * Math.PI), k = al > .82 ? 3 : al > .55 ? 2 : al > .3 ? 1 : 0;
        if (al < .12) continue;
        const bend = .1 * Math.sin(t * .9 + ph * 9 + c), mx = (ax + bx) / 2 + nx * (off + bend), my = (ay + by) / 2 + ny * (off + bend);
        const px0 = ax + nx * off, py0 = ay + ny * off, px1 = bx + nx * off, py1 = by + ny * off;
        put(k, cx0 + (px0 - py0) * kx, cy0 + (px0 + py0) * ky + ce, cx0 + (mx - my) * kx, cy0 + (mx + my) * ky + ce, cx0 + (px1 - py1) * kx, cy0 + (px1 + py1) * ky + ce);
      }
      const wo = .05 + .05 * Math.sin(t * 1.3 + ph * 7), qx0 = ax + nx * wo, qy0 = ay + ny * wo, qx1 = bx + nx * wo, qy1 = by + ny * wo;
      put(4, cx0 + (qx0 - qy0) * kx, cy0 + (qx0 + qy0) * ky + ce, cx0 + ((qx0 + qx1) / 2 - (qy0 + qy1) / 2) * kx, cy0 + ((qx0 + qx1) / 2 + (qy0 + qy1) / 2) * ky + ce, cx0 + (qx1 - qy1) * kx, cy0 + (qx1 + qy1) * ky + ce);
    }
    // open-sea swell: crests drift east (towards the Konkan shore), fading in and out
    for (let i = 0; i < sw.length; i += 3) {
      const u = (t * .045 + sw[i + 2]) % 1, x = sw[i] + dx + u * 3.2, y = sw[i + 1] + dy, X = cx0 + (x - y) * kx, Y = cy0 + (x + y) * ky + ce;
      if (X < -80 || X > W + 20 || Y < -60 || Y > H) continue;
      const al = Math.sin(u * Math.PI); if (al < .3) continue;
      const k = al > .75 ? 1 : 0, y0 = y - 1.5, y1 = y + 1.5, xm = x + .35;
      put(k, cx0 + (x - y0) * kx, cy0 + (x + y0) * ky + ce, cx0 + (xm - y) * kx, cy0 + (xm + y) * ky + ce, cx0 + (x - y1) * kx, cy0 + (x + y1) * ky + ce);
    }
  }
  ctx.save(); ctx.lineCap = 'round';
  const style = ['rgba(236,246,244,.16)', 'rgba(240,248,246,.3)', 'rgba(244,250,248,.46)', 'rgba(248,252,250,.62)', 'rgba(250,250,240,.34)'];
  for (let k = 0; k < 5; k++) {
    const n = N[k]; if (!n) continue; const a = B[k];
    ctx.strokeStyle = style[k]; ctx.lineWidth = (k === 4 ? 2.4 : k >= 2 ? 1.7 : 1.3) * zoom; ctx.beginPath();
    for (let i = 0; i < n * 6; i += 6) { ctx.moveTo(a[i], a[i + 1]); ctx.quadraticCurveTo(a[i + 2], a[i + 3], a[i + 4], a[i + 5]); }
    ctx.stroke();
  }
  ctx.restore();
}

// open sea at a world tile
function seaW85(wx, wy) {
  const c = Math.floor(wx / W25), r = Math.floor(wy / H25); if (c < 0) return true; if (c >= C25 || r < 0 || r >= R25) return c < 2;
  const z = ZONES[cell25(c, r)], S = info85(z); if (!S) return false;
  return S.depth[Math.floor(wy - r * H25) * S.w + Math.floor(wx - c * W25)] >= 0;
}

// ---- ships --------------------------------------------------------------------------------------------------------
// Period vessels of the Konkan (models in metres; x towards the bow, y to starboard, z up from the waterline):
//   gurab  — two-masted, square-rigged warship with a long beak prow and a row of guns (the heavy ship of the Armar)
//   galbat — fast oared galley with one great lateen sail          pal — three-masted merchantman / large warship
//   machwa — coastal lateen boat (ferries, despatch)                hodi — small fishing boat of the Kolis
const SHIPS85 = {
  gurab: {len: 11.5, beam: 3.3, sheer: 1.45, beak: 2.3, hull: '#5b3f28', band: '#c49a52', deck: '#9c7650', guns: 4,
    masts: [{x: .5, h: 8.4, sq: [[7.9, 5.9, 3.8], [5.7, 3.5, 4.4]]}, {x: 3.4, h: 6.5, sq: [[6.1, 3.9, 3.2]]}], lat: [{x: -3.7, h: 5.4, L: 4.6}]},
  galbat: {len: 9, beam: 2.1, sheer: .85, beak: 1.4, hull: '#664629', band: '#8f3a28', deck: '#a07b52', oars: 8, lat: [{x: .9, h: 6.2, L: 8.6}]},
  pal: {len: 12.5, beam: 3.8, sheer: 1.75, beak: 1, hull: '#563b27', band: '#ddd3b8', deck: '#9d7a55', guns: 3,
    masts: [{x: -.2, h: 8.8, sq: [[8.3, 6.3, 4.2], [6.1, 3.8, 4.7]]}, {x: 3.7, h: 7, sq: [[6.6, 4.3, 3.5]]}, {x: -4, h: 6, sq: [[5.6, 3.8, 3]]}]},
  machwa: {len: 6.4, beam: 1.7, sheer: .7, beak: .6, hull: '#6f4e30', band: '#b8863a', deck: '#9a7650', lat: [{x: .5, h: 4.5, L: 6.2}]},
  hodi: {len: 4.4, beam: 1.05, sheer: .5, beak: .35, hull: '#7a5939', band: '#2e6b66', deck: '#8e6a44', lat: [{x: .3, h: 3.1, L: 4.1}]}
};
const FLAG85 = {maratha: ['#e8862a', '#f6b24c'], siddi: ['#2f6d3a', '#e6e1cc'], company: ['#eee8da', '#b8322a'], merchant: ['#e4d9be', '#3d6788']};
const SAIL85 = {maratha: '#ece2c6', siddi: '#ddd6c0', company: '#efe9da', merchant: '#e6dcc0', koli: '#d9c7a0'};
function model85(type, flag, furled) {
  const T = SHIPS85[type], P = [], L = T.len, B = T.beam, S = T.sheer, n = 10, st = [], sail = SAIL85[flag] || SAIL85.koli;
  const face = (p, col, k = 'o') => P.push({p, col, k}), line = (a, b, col, w) => P.push({l: [a, b], col, w});
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = (u - .5) * L;
    const b = B / 2 * (u < .45 ? .6 + .4 * Math.sin(u / .45 * Math.PI / 2) : Math.pow(Math.cos((u - .45) / .55 * Math.PI / 2), .75));
    st.push([x, Math.max(.03, b), S * (1 + .55 * Math.pow(1 - u, 3) + .3 * Math.pow(u, 4))]);
  }
  const at = x => { for (let i = 0; i < n; i++) if (x <= st[i + 1][0]) { const f = (x - st[i][0]) / (st[i + 1][0] - st[i][0]); return [st[i][1] + (st[i + 1][1] - st[i][1]) * f, st[i][2] + (st[i + 1][2] - st[i][2]) * f]; } return [st[n][1], st[n][2]]; };
  for (let i = 0; i < n; i++) { const [x0, b0, s0] = st[i], [x1, b1, s1] = st[i + 1];
    for (const sg of [1, -1]) {
      face([[x0, sg * b0 * .88, -.06], [x1, sg * b1 * .88, -.06], [x1, sg * b1, s1], [x0, sg * b0, s0]], T.hull);
      face([[x0, sg * b0 * 1.01, s0 * .66], [x1, sg * b1 * 1.01, s1 * .66], [x1, sg * b1 * 1.015, s1 * .86], [x0, sg * b0 * 1.015, s0 * .86]], T.band);
    } }
  const [xs, bs, ss] = st[0];
  face([[xs, -bs * .88, -.06], [xs, bs * .88, -.06], [xs, bs, ss], [xs, -bs, ss]], tint21(T.hull, -10));
  face([...st.map(([x, b, s]) => [x, b * .95, s - .05]), ...st.slice().reverse().map(([x, b, s]) => [x, -b * .95, s - .05])], T.deck, 'u');
  for (let i = 0; i < n; i++) for (const sg of [1, -1]) line([st[i][0], sg * st[i][1], st[i][2] + .12], [st[i + 1][0], sg * st[i + 1][1], st[i + 1][2] + .12], tint21(T.hull, -22), .09);
  if (type === 'gurab' || type === 'pal') { // raised poop cabin aft
    const x0 = st[0][0] + .2, x1 = x0 + L * .2, [b1, s1] = at(x1), hh = S * .75, by = Math.min(bs, b1) * .8;
    for (const sg of [1, -1]) face([[x0, sg * by, ss], [x1, sg * by, s1], [x1, sg * by, s1 + hh], [x0, sg * by, ss + hh]], tint21(T.hull, 8));
    face([[x1, -by, s1], [x1, by, s1], [x1, by, s1 + hh], [x1, -by, s1 + hh]], tint21(T.hull, 4));
    face([[x0, -by, ss + hh], [x1, -by, s1 + hh], [x1, by, s1 + hh], [x0, by, ss + hh]], tint21(T.deck, -6), 'u');
  }
  if (T.beak) { const x = L / 2, s = st[n][2]; // projecting prow
    for (const sg of [1, -1]) face([[x - .7, sg * .3, s * 1.05], [x + T.beak, 0, s * .92], [x - .7, sg * .26, s * .45]], T.band);
    face([[x - .7, -.3, s * 1.05], [x + T.beak, 0, s * .92], [x - .7, .3, s * 1.05]], tint21(T.band, 10), 'u'); }
  for (let g = 0; g < (T.guns || 0); g++) { const x = -L * .28 + g * L * .17, [b, s] = at(x); // gun ports with muzzles
    for (const sg of [1, -1]) { face([[x - .18, sg * b * 1.03, s * .42], [x + .18, sg * b * 1.03, s * .42], [x + .18, sg * b * 1.03, s * .62], [x - .18, sg * b * 1.03, s * .62]], '#231a14');
      line([x, sg * b, s * .52], [x, sg * (b + .32), s * .52], '#2b2b2b', .12); } }
  if (T.oars) for (let k = 0; k < T.oars; k++) { const x = -L * .3 + k * L * .6 / (T.oars - 1), [b, s] = at(x), sw = furled ? 0 : .35;
    for (const sg of [1, -1]) line([x, sg * b, s * .85], [x - .5 - sw, sg * (b + 2.1), -.05], '#5b4129', .07); }
  const sailCol = furled ? tint21(sail, -18) : sail, wood = '#4a3523', top = [];
  for (const m of T.masts || []) {
    const [, s] = at(m.x); line([m.x, 0, s], [m.x, 0, m.h], wood, .17); top.push([m.x, 0, m.h]);
    for (const [zt, zb, w] of m.sq) {
      line([m.x, -w / 2, zt], [m.x, w / 2, zt], wood, .1);
      if (furled) { line([m.x, -w * .45, zt - .12], [m.x, w * .45, zt - .12], sailCol, .3); continue; }
      const zm = (zt + zb) / 2, r0 = [[m.x, -w / 2, zt], [m.x, w / 2, zt]], r1 = [[m.x + .6, w / 2 * .97, zm], [m.x + .6, -w / 2 * .97, zm]], r2 = [[m.x + .34, w / 2 * .93, zb], [m.x + .34, -w / 2 * .93, zb]];
      face([r0[0], r0[1], r1[0], r1[1]], sailCol, 's'); face([r1[1], r1[0], r2[0], r2[1]], sailCol, 's');
      if (flag === 'maratha' && zb < 5) face([[m.x + .62, w * .14, zm + .3], [m.x + .62, -w * .14, zm + .3], [m.x + .55, -w * .14, zm - .5], [m.x + .55, w * .14, zm - .5]], '#e2893a', 's');
    }
  }
  for (const m of T.lat || []) {
    const [, s] = at(m.x), tack = [m.x + m.L * .46, 0, s + .4], peak = [m.x - m.L * .5, 0, m.h + 1.1], clew = [m.x - m.L * .38, 0, s + .7];
    line([m.x, 0, s], [m.x, 0, m.h], wood, .15); top.push([m.x, 0, m.h]);
    if (furled) { line([m.x + m.L * .4, 0, s + .55], [m.x - m.L * .42, 0, s + .95], wood, .09); line([m.x + m.L * .36, .05, s + .62], [m.x - m.L * .38, .05, s + 1], sailCol, .28); continue; }
    line(tack, peak, wood, .09);
    const mid = [(tack[0] + peak[0] + clew[0]) / 3, .7, (tack[2] + peak[2] + clew[2]) / 3];
    face([tack, peak, mid], sailCol, 's'); face([peak, clew, mid], tint21(sailCol, -4), 's'); face([clew, tack, mid], tint21(sailCol, -8), 's');
  }
  // standing rigging and the flag at the main masthead
  if (top.length) {
    const mt = top.reduce((a, b) => b[2] > a[2] ? b : a), bow = [L / 2 + (T.beak || 0) * .8, 0, S * 1.1], stern = [-L / 2 + .1, 0, ss + .2];
    line(mt, bow, '#3a2e22', .035); line(mt, stern, '#3a2e22', .035);
    for (const sg of [1, -1]) { const [b, s] = at(mt[0]); line([mt[0], 0, mt[2] * .82], [mt[0] - .4, sg * b, s], '#3a2e22', .03); }
    const F = FLAG85[flag];
    if (F) { const [x, , z] = mt; line([x, 0, z], [x, 0, z + .9], wood, .07);
      face([[x, 0, z + .9], [x, 0, z + .35], [x - 1.7, .2, z + .55]], F[0], 's');
      face([[x, 0, z + .9], [x - .9, .1, z + .78], [x - .9, .1, z + .62], [x, 0, z + .62]], F[1], 's'); }
  }
  return P;
}
// Draw a model into a canvas. view 'iso' = the world's isometric view at heading dir (0..7, eighths of a turn);
// view 'side' = seen from starboard, slightly from above (the sea-passage scene).
function render85(P, dir, view, scale) {
  const th = dir * Math.PI / 4, c = Math.cos(th), sn = Math.sin(th), kx = TW / (2 * M42), ky = TH / (2 * M42), it = [];
  const Lw = view === 'side' ? [-.42, .55, .72] : [-.52, -.38, .76];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const pr = ([x, y, z]) => {
    if (view === 'side') { const p = [x * 15.6, -z * 15.6 + y * 3.6, y * 1 + z * .02]; return p; }
    const X = x * c - y * sn, Y = x * sn + y * c; return [(X - Y) * kx, (X + Y) * ky - z * Z42, -X - Y - z * .68];
  };
  const rot = ([x, y, z]) => view === 'side' ? [x, y, z] : [x * c - y * sn, x * sn + y * c, z];
  for (const f of P) {
    if (f.l) { const a = pr(f.l[0]), b = pr(f.l[1]); it.push({l: [a, b], col: f.col, w: f.w * 15.6, d: view === 'side' ? (a[2] + b[2]) / 2 : (a[2] + b[2]) / 2});
      for (const q of [a, b]) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } continue; }
    const p = f.p, u = p[1].map((v, i) => v - p[0][i]), w = p[2].map((v, i) => v - p[0][i]);
    let nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0];
    const len = Math.hypot(nx, ny, nz) || 1; nx /= len; ny /= len; nz /= len;
    if (f.k === 'u') { nx = 0; ny = 0; nz = 1; }
    else if (f.k === 'o') { const cxm = p.reduce((s, q) => s + q[0], 0) / p.length, cym = p.reduce((s, q) => s + q[1], 0) / p.length; if (nx * cxm * .15 + ny * cym < 0) { nx = -nx; ny = -ny; nz = -nz; } }
    const [rx, ry, rz] = rot([nx, ny, nz]); let lit = rx * Lw[0] + ry * Lw[1] + rz * Lw[2];
    if (f.k === 's') lit = Math.abs(lit) * .85 + .1;
    const pts = p.map(pr); let d = 0;
    for (const q of pts) { d += q[2]; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    it.push({p: pts, col: tint21(f.col, Math.round(lit * 34 - 10)), d: d / pts.length});
  }
  view === 'side' ? it.sort((a, b) => a.d - b.d) : it.sort((a, b) => b.d - a.d);
  const pad = 3, ww = Math.ceil(x1 - x0 + 2 * pad), hh = Math.ceil(y1 - y0 + 2 * pad), cv = document.createElement('canvas');
  cv.width = Math.ceil(ww * scale); cv.height = Math.ceil(hh * scale);
  const g = cv.getContext('2d'); g.setTransform(scale, 0, 0, scale, (pad - x0) * scale, (pad - y0) * scale); g.lineJoin = 'round'; g.lineCap = 'round';
  for (const f of it) {
    g.beginPath();
    if (f.l) { g.moveTo(f.l[0][0], f.l[0][1]); g.lineTo(f.l[1][0], f.l[1][1]); g.strokeStyle = f.col; g.lineWidth = Math.max(.5, f.w); g.stroke(); continue; }
    f.p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fillStyle = f.col; g.fill(); g.strokeStyle = f.col; g.lineWidth = .45; g.stroke();
  }
  return {cv, ww, hh, dx: x0 - pad, dy: y0 - pad};
}
const SPR85 = new Map();
function shipSprite85(type, flag, furled, dir, view = 'iso', scale = Math.min(2, spriteRes46())) {
  const key = type + '|' + flag + '|' + (furled ? 1 : 0) + '|' + dir + '|' + view + '|' + scale;
  let s = SPR85.get(key); if (s) { SPR85.delete(key); SPR85.set(key, s); return s; }
  s = render85(model85(type, flag, furled), dir, view, scale); SPR85.set(key, s);
  while (SPR85.size > 28) SPR85.delete(SPR85.keys().next().value);
  return s;
}
// Routes are closed loops in world tiles; a ship's position is a function of the clock (no per-frame update).
function route85(pts) {
  const n = pts.length / 2, cum = new Float32Array(n + 1); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = pts[2 * i], ay = pts[2 * i + 1]; cum[i + 1] = cum[i] + Math.hypot(pts[2 * j] - ax, pts[2 * j + 1] - ay); x0 = Math.min(x0, ax); x1 = Math.max(x1, ax); y0 = Math.min(y0, ay); y1 = Math.max(y1, ay); }
  return {pts, n, cum, len: cum[n], box: [x0, y0, x1, y1]};
}
const clearSea85 = (x, y, r) => { if (!seaW85(x, y)) return false; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (!seaW85(x + Math.cos(a) * r, y + Math.sin(a) * r)) return false; } return true; };
function loop85(cx, cy, rx, ry, rev, clear) {
  for (let grow = 0; grow <= 12; grow += 2) {
    const pts = []; let good = true;
    for (let i = 0; i < 44 && good; i++) { const a = (rev ? -1 : 1) * i / 44 * Math.PI * 2, x = cx + Math.cos(a) * (rx + grow), y = cy + Math.sin(a) * (ry + grow * .8); if (!clearSea85(x, y, clear)) good = false; pts.push(x, y); }
    if (good) return route85(pts);
  }
  return null;
}
function fleet85() {
  if (SEA85.fleet) return SEA85.fleet;
  const F = SEA85.fleet = [], add = (type, flag, r, speed, phase) => { if (r) F.push({type, flag, r, speed, phase}); };
  const isle = id => { const m = meta25[id], s = oldSizes25[id] || [48, 34]; return m ? [m.c * W25 + s[0] / 2, m.r * H25 + s[1] / 2, s[0] / 2, s[1] / 2] : null; };
  const S = isle('sindhudurg'), K = isle('khanderi'), J = isle('janjira'), B = isle('bombay');
  if (S) { add('gurab', 'maratha', loop85(S[0], S[1], S[2] + 10, S[3] + 9, false, 3), 1.5, 0); add('galbat', 'maratha', loop85(S[0], S[1], S[2] + 19, S[3] + 16, true, 2.4), 1.9, .4); add('hodi', 'koli', loop85(S[0] + S[2] + 8, S[1] + 4, 3, 6, false, 1.2), .55, .2); }
  if (K) { add('gurab', 'maratha', loop85(K[0], K[1], K[2] + 9, K[3] + 8, true, 3), 1.4, .1); add('pal', 'company', loop85(K[0], K[1], K[2] + 24, K[3] + 20, false, 3), 1, .55); add('galbat', 'maratha', loop85(K[0], K[1], K[2] + 15, K[3] + 13, false, 2.4), 2, .8); }
  if (J) { add('galbat', 'siddi', loop85(J[0], J[1], J[2] + 10, J[3] + 9, false, 2.4), 1.8, .3); add('galbat', 'siddi', loop85(J[0], J[1], J[2] + 18, J[3] + 15, true, 2.4), 1.7, .75); add('hodi', 'koli', loop85(J[0] + J[2] + 9, J[1] - 6, 3, 5, true, 1.2), .5, .5); }
  if (B) { add('pal', 'company', loop85(B[0], B[1], B[2] + 12, B[3] + 10, false, 3), 1, .2); add('pal', 'merchant', loop85(B[0], B[1], B[2] + 20, B[3] + 17, true, 3), .9, .65); }
  // coastal lanes between the islands and the Konkan shore, and fishing boats off every stretch of beach
  for (let r = 0; r < R25; r += 2) {
    const y0 = r * H25 + 8, y1 = Math.min(R25 * H25 - 8, y0 + 150), pts = [];
    for (let y = y0; y <= y1; y += 10) pts.push(244.5, y); for (let y = y1; y >= y0; y -= 10) pts.push(234, y);
    let ok = true; for (let i = 0; i < pts.length && ok; i += 2) ok = clearSea85(pts[i], pts[i + 1], 2.6);
    if (ok) add(['pal', 'galbat', 'gurab', 'pal'][r / 2 % 4], ['merchant', 'maratha', 'maratha', 'company'][r / 2 % 4], route85(pts), r % 4 ? 1.7 : 1.1, noise17(r, 3));
  }
  for (let r = 0; r < R25; r++) { const id = cell25(2, r); if (!ZONES[id]) continue;
    for (let k = 0; k < 2; k++) { const cy = r * H25 + 14 + k * 44 + noise17(r, k) * 14; add('hodi', 'koli', loop85(250.5 - k * 2, cy, 2.2, 5, k === 1, 1.1), .45 + k * .1, noise17(r, k + 9)); } }
  return F;
}
const POS85 = {x: 0, y: 0, a: 0};
function shipAt85(sh, t) {
  const r = sh.r, s = ((sh.phase * r.len + sh.speed * t) % r.len + r.len) % r.len, p = r.pts;
  let i = 0; while (i < r.n - 1 && r.cum[i + 1] < s) i++;
  const j = (i + 1) % r.n, k = (j + 1) % r.n, f = (s - r.cum[i]) / Math.max(1e-6, r.cum[i + 1] - r.cum[i]);
  POS85.x = p[2 * i] + (p[2 * j] - p[2 * i]) * f; POS85.y = p[2 * i + 1] + (p[2 * j + 1] - p[2 * i + 1]) * f;
  let a = Math.atan2(p[2 * j + 1] - p[2 * i + 1], p[2 * j] - p[2 * i]);
  if (f > .6) { const b = Math.atan2(p[2 * k + 1] - p[2 * j + 1], p[2 * k] - p[2 * j]); let d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); a += d * (f - .6) / .8; }
  POS85.a = a; return POS85;
}
// screen point of a sea-level spot (no allocation), relative to the camera
const SP85 = {x: 0, y: 0};
function scr85(x, y) { const kx = TW * zoom / 2, ky = TH * zoom / 2, dx = x - cam.x, dy = y - cam.y; SP85.x = size.w / 2 + (dx - dy) * kx; SP85.y = size.h * .53 + (dx + dy) * ky + camElevation45() * zoom; return SP85; }
function drawShip85(type, flag, x, y, a, moving, furled, bobPh) {
  const T = SHIPS85[type], lt = T.len / M42, ux = Math.cos(a), uy = Math.sin(a), t = frameTime / 1000;
  if (moving) { // wake: a churned patch astern and a widening V, a bow wave in front
    const sx = x - ux * lt * .5, sy = y - uy * lt * .5, tx = sx - ux * lt * .9, ty = sy - uy * lt * .9, w = lt * .32, px = -uy, py = ux;
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(236,246,246,.42)'; ctx.lineWidth = 1.7 * zoom; ctx.beginPath();
    let p = scr85(sx + px * .3, sy + py * .3); ctx.moveTo(p.x, p.y); p = scr85(tx + px * w, ty + py * w); ctx.lineTo(p.x, p.y);
    p = scr85(sx - px * .3, sy - py * .3); ctx.moveTo(p.x, p.y); p = scr85(tx - px * w, ty - py * w); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(236,246,246,.22)'; ctx.lineWidth = 3.2 * zoom; ctx.beginPath(); p = scr85(sx, sy); ctx.moveTo(p.x, p.y); p = scr85(tx + ux * .2, ty + uy * .2); ctx.lineTo(p.x, p.y); ctx.stroke();
    const bx = x + ux * lt * .52, by = y + uy * lt * .52; ctx.strokeStyle = 'rgba(244,250,250,.5)'; ctx.lineWidth = 1.4 * zoom; ctx.beginPath();
    p = scr85(bx - ux * .5 + px * .55, by - uy * .5 + py * .55); ctx.moveTo(p.x, p.y); const q = scr85(bx + ux * .35, by + uy * .35), qx = q.x, qy = q.y; p = scr85(bx - ux * .5 - px * .55, by - uy * .5 - py * .55); ctx.quadraticCurveTo(qx, qy, p.x, p.y); ctx.stroke(); ctx.restore();
  }
  const dir = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8, r = shipSprite85(type, flag, furled, dir), p = project(x, y, 0);
  const bob = Math.sin(t * 1.5 + bobPh * 17) * (moving ? 1.1 : .6) * zoom, sh = T.beam / M42 * .55;
  void sh;
  ctx.drawImage(r.cv, p.x + r.dx * zoom, p.y + r.dy * zoom + bob, r.ww * zoom, r.hh * zoom);
}

// ---- harbours: a jetty at every ferry landing, the ferry boat moored to it ----------------------------------------
function jetties85() {
  if (SEA85.jet) return SEA85.jet;
  const J = SEA85.jet = [];
  for (const [id, f] of Object.entries(ferry25)) {
    if (f.board || !meta25[f.from]) continue;
    const [wx, wy] = worldPoint25(f.from, f.point[0], f.point[1]);
    let best = null;
    for (const [dx, dy] of [[-1, 0], [0, 1], [0, -1], [1, 0]]) for (let k = 1; k <= 9; k++) {
      const x = Math.floor(wx) + dx * k + .5, y = Math.floor(wy) + dy * k + .5;
      if (seaW85(x, y)) { if (!best || k < best.k) best = {dx, dy, k}; break; }
      if (waterW85(x, y)) break;
    }
    if (!best) continue;
    const ex = Math.floor(wx) + .5 + best.dx * (best.k - .5), ey = Math.floor(wy) + .5 + best.dy * (best.k - .5);
    let len = 0; while (len < 7 && seaW85(ex + best.dx * (len + .5), ey + best.dy * (len + .5))) len++;
    if (len < 3) continue;
    J.push({id, from: f.from, to: f.to, x: ex, y: ey, dx: best.dx, dy: best.dy, len, foot: Math.max(0, best.k - 1)});
  }
  return J;
}
function drawJetty85(j, ox, oy) {
  const x0 = j.x - ox, y0 = j.y - oy, px = -j.dy, py = j.dx, hw = .62, H = 13, L = j.len;
  const key = j.id, a = project(x0, y0, 0), ends = [[x0 - px * hw, y0 - py * hw], [x0 + px * hw, y0 + py * hw], [x0 + j.dx * L + px * hw, y0 + j.dy * L + py * hw], [x0 + j.dx * L - px * hw, y0 + j.dy * L - py * hw]];
  let l = 0, t = 0, r = 0, b = 0; for (const [x, y] of ends) { const p = project(x, y, 0); l = Math.max(l, a.x - p.x); r = Math.max(r, p.x - a.x); t = Math.max(t, a.y - p.y); b = Math.max(b, p.y - a.y); }
  const draw = () => {
    const deck = ends.map(([x, y]) => project(x, y, H));
    for (let k = .3; k < L; k += 1.4) for (const s of [-1, 1]) { const x = x0 + j.dx * k + px * hw * .85 * s, y = y0 + j.dy * k + py * hw * .85 * s; line(project(x, y, -6), project(x, y, H), '#3b2c1f', 2.4); }
    for (let k = .3; k < L; k += 2.8) { const x = x0 + j.dx * k, y = y0 + j.dy * k; line(project(x - px * hw, y - py * hw, 4), project(x + px * hw, y + py * hw, 4), '#4a3826', 1.2); }
    poly(deck, '#8a6a46', '#4b3826');
    for (let k = .35; k < L; k += .38) line(project(x0 + j.dx * k - px * hw, y0 + j.dy * k - py * hw, H), project(x0 + j.dx * k + px * hw, y0 + j.dy * k + py * hw, H), '#6e5236', .6);
    for (const s of [-1, 1]) { const ex = x0 + j.dx * (L - .3) + px * hw * .7 * s, ey = y0 + j.dy * (L - .3) + py * hw * .7 * s; line(project(ex, ey, H), project(ex, ey, H + 7), '#2f241a', 2.6); }
    const lx = x0 + j.dx * (L - .2) + px * hw, ly = y0 + j.dy * (L - .2) + py * hw; line(project(lx, ly, H), project(lx, ly, H + 30), '#3a2b1e', 1.6);
    const lp = project(lx, ly, H + 31); ellipse(lp.x, lp.y, 3, 3, '#e8b45a');
  };
  const hit = cachedAt38('jetty85', key, x0, y0, [l + 8 * zoom, t + 46 * zoom, r + 8 * zoom, b + 10 * zoom], draw, 60);
  if (hit) ctx.drawImage(hit.s.c, hit.a.x + hit.s.dx, hit.a.y + hit.s.dy, hit.s.w, hit.s.h); else draw();
}

// ---- sea forts ----------------------------------------------------------------------------------------------------
// The island's shore gets a curtain wall (z.walls, type 'seawall85': solid, cannons on it) with buruj along it and two
// tall gate bastions flanking the sea gate at the ferry landing. Built once at load; every site stays reachable.
const FORTS85 = {
  sindhudurg: {side: 'maratha', guns: 8, name: 'Sindhudurg'},
  khanderi: {side: 'maratha', guns: 5, name: 'Khanderi'},
  janjira: {side: 'siddi', guns: 8, name: 'Janjira'}
};
const BURUJ85 = {};
function navReset85(z) {
  try { navCache12.delete(z); } catch (e) {} try { reachable16.delete(z); } catch (e) {} try { vehicleCache48.delete(z); } catch (e) {}
  try { natureSolids48.delete(z); } catch (e) {} try { solidCache38.delete(z); } catch (e) {} try { access50.delete(z); } catch (e) {}
}
function reachSet85(z, pts) { const {n, d} = reach50(z); return pts.map(([x, y]) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = Math.floor(x) + dx, Y = Math.floor(y) + dy; if (X >= 0 && Y >= 0 && X < n.w && Y < n.h && d[Y * n.w + X] >= 0) return true; } return false; }); }
function seaFort85(id) {
  const z = ZONES[id], S = info85(z); if (!z || !S || z.walls.some(b => b[4] === 'seawall85')) return null;
  const w = S.w, h = S.h, f = Object.values(ferry25).find(f => f.from === id && !f.board), prot = protected10(id, z) || [];
  const land = (x, y) => !S.wat[(y + S.M) * S.WW + x + S.M];
  const nearSea = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && S.sea[(y + dy + S.M) * S.WW + x + dx + S.M]) return true; return false; };
  const blocks = [...z.buildings, ...z.walls, ...(z.fields || []), ...Plots50.inZone(id).map(p => [p.x, p.y, p.w, p.h])];
  const cand = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!land(x, y) || !nearSea(x, y)) continue;
    const cx = x + .5, cy = y + .5;
    if (roadAt14(z, cx, cy) || (f && Math.hypot(cx - f.point[0], cy - f.point[1]) < 2.9)) continue;
    if (prot.some(p => Math.hypot(cx - p[0], cy - p[1]) < 1.9) || z.trees.some(t => Math.hypot(t[0] - cx, t[1] - cy) < .9)) continue;
    if (blocks.some(b => overlap50([x, y, 1, 1], b, .05))) continue;
    cand[y * w + x] = 1;
  }
  const used = new Uint8Array(w * h), walls = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w;) { if (!cand[y * w + x]) { x++; continue; } let e = x; while (e < w && cand[y * w + e]) e++; if (e - x >= 2) { const b = [x, y, e - x, 1, 'seawall85']; walls.push(b); for (let k = x; k < e; k++) used[y * w + k] = 1; } x = e; }
  for (let x = 0; x < w; x++) for (let y = 0; y < h;) { if (!cand[y * w + x] || used[y * w + x]) { y++; continue; } let e = y; while (e < h && cand[e * w + x] && !used[e * w + x]) e++; walls.push([x, y, 1, e - y, 'seawall85']); y = e; }
  if (!walls.length) return null;
  const check = [...prot, ...Plots50.inZone(id).map(p => [p.x + p.w / 2, p.y + p.h / 2])], before = reachSet85(z, check);
  z.walls.push(...walls); navReset85(z);
  let after = reachSet85(z, check);
  if (before.some((v, i) => v && !after[i])) { // open the wall around any site it cut off, then re-check
    const lost = check.filter((_, i) => before[i] && !after[i]);
    for (let i = z.walls.length - 1; i >= 0; i--) { const b = z.walls[i]; if (b[4] === 'seawall85' && lost.some(p => overlap50(b, [p[0] - 3, p[1] - 3, 6, 6], 0))) z.walls.splice(i, 1); }
    navReset85(z); after = reachSet85(z, check);
    if (before.some((v, i) => v && !after[i])) { z.walls = z.walls.filter(b => b[4] !== 'seawall85'); navReset85(z); console.warn('sea85: fort wall skipped for', id); return null; }
  }
  // buruj: wall ends, corners and every ~9 tiles; the two nearest the landing are the gate bastions
  const mine = z.walls.filter(b => b[4] === 'seawall85'), pts = [];
  for (const b of mine) { const n = Math.max(b[2], b[3]), hz = b[2] >= b[3];
    for (let k = 0; k < n; k += 9) pts.push([b[0] + (hz ? k : 0) + .5, b[1] + (hz ? 0 : k) + .5]);
    if (n > 1) pts.push([b[0] + (hz ? n - 1 : 0) + .5, b[1] + (hz ? 0 : n - 1) + .5]); }
  const keep = [];
  if (f) { const byD = pts.slice().sort((p, q) => Math.hypot(p[0] - f.point[0], p[1] - f.point[1]) - Math.hypot(q[0] - f.point[0], q[1] - f.point[1]));
    for (const p of byD) { if (keep.length >= 2) break; if (Math.hypot(p[0] - f.point[0], p[1] - f.point[1]) > 7) break; if (keep.every(k => Math.hypot(k[0] - p[0], k[1] - p[1]) > 2.5)) keep.push([...p, 1]); } }
  for (const p of pts) if (keep.every(k => Math.hypot(k[0] - p[0], k[1] - p[1]) > 5.5)) keep.push([...p, 0]);
  BURUJ85[id] = keep.slice(0, 26);
  const arr = extraMilitary28[id] ??= [];
  arr.push(...wallGuns45(z, id, FORTS85[id].guns - arr.filter(a => a.kind === 'cannon28').length, arr));
  return mine.length;
}
// curtain-wall piece: dark weathered laterite on a battered plinth, a wet band at the waterline, merlons (kanguras)
function seaWallPiece85(x, y, w, d) {
  const H = 50, hz = w >= d, n = Math.max(1, Math.round(Math.max(w, d) / .5)), sd = (x * 7 + y * 13) % 5;
  block31(x - .08, y - .08, w + .16, d + .16, -2, 13, '#4f4a42', '#3a3631', '#45403a'); // battered plinth, wet at the waterline
  block31(x, y, w, d, 11, H, '#7d6c59', tint21('#5a4e42', sd - 2), tint21('#6a5b4b', sd - 2));
  for (let k = 17; k < H; k += 8) { line(project(x, y + d + .004, k), project(x + w, y + d + .004, k), '#3a332b70', .6); line(project(x + w + .004, y, k), project(x + w + .004, y + d, k), '#3a332b60', .6); }
  for (let k = 17, r = 0; k < H - 4; k += 8, r++) for (let s = (r % 2) * .35 + .2; s < Math.max(w, d); s += .7) { const px = hz ? x + s : x + w + .004, py = hz ? y + d + .004 : y + s; line(project(px, py, k), project(px, py, k + 8), '#3a332b45', .5); }
  line(project(x - .08, y + d + .08, 2), project(x + w + .08, y + d + .08, 2), '#e9f2ee55', 1.4);
  for (let i = 0; i < n; i++) { // kanguras: merlons with pointed caps, loopholes between them
    const s = (i + .22) / n, mw = Math.max(w, d) / n * .56, bx = hz ? x + s * w : x + .1, by = hz ? y + .1 : y + s * d, ww = hz ? mw : w - .2, dd = hz ? d - .2 : mw;
    block31(bx, by, ww, dd, H, H + 7, '#8c7a63', '#5f5244', '#6e5f4e');
    const c = project(bx + ww / 2, by + dd / 2, H + 11);
    poly([project(bx, by + dd, H + 7), project(bx + ww, by + dd, H + 7), c], '#66584a'); poly([project(bx + ww, by, H + 7), project(bx + ww, by + dd, H + 7), c], '#76664f');
  }
}
function seaWall85(b) {
  const [x, y, w, d] = b;
  if (Math.max(w, d) > 1.01) { for (let k = 0; k < Math.max(w, d); k++) seaWall85([x + (w > d ? k : 0), y + (w > d ? 0 : k), w > d ? Math.min(1, w - k) : w, w > d ? d : Math.min(1, d - k), b[4]]); return; }
  const hit = cachedAt38('seawall85', x + ',' + y + ',' + w + ',' + d, x, y, [(d * TW / 2 + 8) * zoom, 76 * zoom, (w * TW / 2 + 8) * zoom, ((w + d) * TH / 2 + 8) * zoom], () => seaWallPiece85(x, y, w, d), 700);
  if (hit) ctx.drawImage(hit.s.c, hit.a.x + hit.s.dx, hit.a.y + hit.s.dy, hit.s.w, hit.s.h); else seaWallPiece85(x, y, w, d);
}
function burujDraw85(x, y, gate, side) {
  const r = gate ? 1.05 : .9, H = gate ? 70 : 60, n = 18, low = [], top = [];
  for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n; low.push(project(x + Math.cos(a) * r * 1.12, y + Math.sin(a) * r * 1.12, 0)); top.push(project(x + Math.cos(a) * r, y + Math.sin(a) * r, H)); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = 2 * Math.PI * (i + .5) / n, lit = Math.cos(a - 2.4); if (Math.sin(a + Math.PI / 4) < -.2) continue;
    poly([low[i], low[j], top[j], top[i]], tint21('#76664f', Math.round(lit * 16)), null); }
  for (let k = 12; k < H; k += 10) for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n, b2 = 2 * Math.PI * (i + 1) / n; if (Math.sin(a + Math.PI / 4) < -.1) continue; line(project(x + Math.cos(a) * r * (1.12 - k / H * .12), y + Math.sin(a) * r * (1.12 - k / H * .12), k), project(x + Math.cos(b2) * r * (1.12 - k / H * .12), y + Math.sin(b2) * r * (1.12 - k / H * .12), k), '#3e352b55', .7); }
  poly(top, '#8f7d66', '#5a4d3f');
  for (const far of [true, false]) for (let i = 0; i < 10; i++) { const a = 2 * Math.PI * i / 10; if ((Math.sin(a + Math.PI / 4) < 0) !== far) continue; const xx = x + Math.cos(a) * (r - .16), yy = y + Math.sin(a) * (r - .16); block31(xx - .13, yy - .13, .26, .26, H, H + 8, '#937f67', '#5e5244', '#706150'); }
  if (gate) { const F = FLAG85[side] || FLAG85.maratha, p = project(x, y, H + 8), q = project(x, y, H + 46); line(p, q, '#3a2b1e', 1.5);
    const t = frameTime / 1000, wv = Math.sin(t * 3 + x) * 2 * zoom; ctx.fillStyle = F[0]; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.quadraticCurveTo(q.x - 9 * zoom, q.y + 3 * zoom + wv, q.x - 19 * zoom, q.y + 5 * zoom + wv); ctx.lineTo(q.x - 8 * zoom, q.y + 7 * zoom); ctx.lineTo(q.x - 17 * zoom, q.y + 11 * zoom + wv); ctx.quadraticCurveTo(q.x - 8 * zoom, q.y + 12 * zoom, q.x, q.y + 13 * zoom); ctx.closePath(); ctx.fill(); }
}
function buruj85(x, y, gate, side) {
  if (gate) { burujDraw85(x, y, gate, side); return; } // gate towers carry a live flag
  const R = 1.2 * TW * zoom * .62 + 10 * zoom, hit = cachedAt38('buruj85', x + ',' + y, x, y, [R, 92 * zoom, R, 1.2 * TH * zoom * .62 + 10 * zoom], () => burujDraw85(x, y, false, side), 120);
  if (hit) ctx.drawImage(hit.s.c, hit.a.x + hit.s.dx, hit.a.y + hit.s.dy, hit.s.w, hit.s.h); else burujDraw85(x, y, false, side);
}

// ---- world objects for the depth-sorted scene (nearObjects25 hook) -------------------------------------------------
function near85(z, out) {
  if (viewMode !== 'iso' || !z || !z.world25 || z.indoor || !z.worldOffset25) return;
  const [ox, oy] = z.worldOffset25, cwx = ox + cam.x, cwy = oy + cam.y, t = frameTime / 1000, R = Math.max(36, size.w / (TW * zoom) + 6);
  if (cwx > 3 * W25 + 40) return; // inland: no sea in view
  for (const sh of fleet85()) {
    const b = sh.r.box; if (cwx < b[0] - R || cwx > b[2] + R || cwy < b[1] - R || cwy > b[3] + R) continue;
    const P = shipAt85(sh, t), x = P.x - ox, y = P.y - oy, a = P.a; if (Math.abs(x - cam.x) > R || Math.abs(y - cam.y) > R) continue;
    if (!SEA85.seen[sh.type] && Math.abs(x - state.x) + Math.abs(y - state.y) < 22) { SEA85.seen[sh.type] = 1; try { Codex50.unlock('sea85_' + (sh.type === 'hodi' || sh.type === 'machwa' ? 'boats' : sh.type)); } catch (e) {} }
    out.push({d: x + y, point: [x, y], f: () => drawShip85(sh.type, sh.flag, x, y, a, true, false, sh.phase)});
  }
  for (const j of jetties85()) {
    const x = j.x - ox, y = j.y - oy; if (Math.abs(x - cam.x) > R || Math.abs(y - cam.y) > R) continue;
    const x2 = x + j.dx * j.len, y2 = y + j.dy * j.len, rect = [Math.min(x, x2) - .62 * Math.abs(j.dy), Math.min(y, y2) - .62 * Math.abs(j.dx), Math.abs(x2 - x) + 1.24 * Math.abs(j.dy), Math.abs(y2 - y) + 1.24 * Math.abs(j.dx)];
    out.push({d: rect[0] + rect[1] + rect[2] + rect[3], rect, height: 20, f: () => drawJetty85(j, ox, oy)});
    const px = -j.dy, py = j.dx, bx = x + j.dx * (j.len - 2.4) + px * 1.75, by = y + j.dy * (j.len - 2.4) + py * 1.75, ang = Math.atan2(j.dy, j.dx), isl = islands24.has(j.from) || islands24.has(j.to);
    const side = FORTS85[j.from]?.side || FORTS85[j.to]?.side || 'maratha';
    out.push({d: bx + by, point: [bx, by], f: () => drawShip85(isl ? 'machwa' : 'hodi', side === 'siddi' ? 'siddi' : 'maratha', bx, by, ang, false, true, bx)});
  }
  const id = zid85(z), bur = BURUJ85[id];
  if (bur) for (const [x, y, gate] of bur) if (Math.abs(x - cam.x) < R && Math.abs(y - cam.y) < R) out.push({d: x + y + .02, point: [x, y], f: () => buruj85(x, y, gate, FORTS85[id].side)});
  for (const p of beach85(z)) { const x = p.x, y = p.y; if (Math.abs(x - cam.x) < R && Math.abs(y - cam.y) < R) out.push({d: x + y, point: [x, y], f: () => beachDraw85(p)}); }
  if (FORTS85[id] && !SEA85.fortSeen[id] && Math.hypot(state.x - z.spawn[0], state.y - z.spawn[1]) < 60) { SEA85.fortSeen[id] = 1; try { Codex50.unlock('sea85_' + id); } catch (e) {} }
}
SEA85.seen = {}; SEA85.fortSeen = {};

// ---- beaches: boats drawn up on the sand, Koli nets drying on bamboo frames (claimed plots) ------------------------
const NET85 = asset21(200, 130, g => {
  for (const x of [14, 100, 186]) path21(g, [[x, 126], [x + 2, 14]], null, '#7b6038', 5);
  path21(g, [[10, 18], [190, 16]], null, '#6b5432', 4);
  g.strokeStyle = '#8f8a74'; g.lineWidth = 1.1;
  for (let i = 0; i < 26; i++) { const x = 16 + i * 6.8; g.beginPath(); g.moveTo(x, 18); g.quadraticCurveTo(x + 3, 70, x - 2 + Math.sin(i) * 3, 112 + (i % 3) * 3); g.stroke(); }
  for (let j = 0; j < 9; j++) { g.beginPath(); g.moveTo(16, 26 + j * 10); g.quadraticCurveTo(100, 34 + j * 11, 186, 25 + j * 10); g.stroke(); }
  g.fillStyle = '#b9935a'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(22 + i * 20, 116 + (i % 2) * 4, 3, 4, 0, 0, 7); g.fill(); }
});
function beach85(z) {
  let L = SEA85.beach?.get(z); if (L) return L;
  (SEA85.beach ??= new WeakMap()).set(z, L = []);
  const S = info85(z), id = zid85(z); if (!S || meta25[id]?.sea || FORTS85[id]) return L;
  const spots = [];
  for (let y = 4; y < S.h - 4; y++) for (let x = 3; x < S.w - 3; x++) if (S.shore[y * S.w + x] === 1 && noise17(x * 13 + S.ox, y * 7 + S.oy) > .93) spots.push([x + .5, y + .5]);
  let k = 0;
  for (const [x, y] of spots) {
    if (k >= 4 || L.some(p => Math.hypot(p.x - x, p.y - y) < 10)) continue;
    const boat = k % 2 === 0, pl = Plots50.claim('sea85_' + (boat ? 'boat' : 'nets') + '_' + id + '_' + k, id, {w: boat ? 2.6 : 2.2, h: boat ? 2.6 : 1.4, near: [x, y], kind: 'yard', label: boat ? 'Beached fishing boat' : 'Koli nets drying', maxR: 3, pad: .3});
    if (!pl) continue;
    // the boat lies with its bow towards the sea
    let a = 0, bestD = 9; for (const [dx, dy, ang] of [[-1, 0, Math.PI], [1, 0, 0], [0, -1, -Math.PI / 2], [0, 1, Math.PI / 2]]) for (let s = 1; s < 6; s++) if (S.depth[Math.floor(pl.y + pl.h / 2 + dy * s) * S.w + Math.floor(pl.x + pl.w / 2 + dx * s)] >= 0) { if (s < bestD) { bestD = s; a = ang; } break; }
    L.push({x: pl.x + pl.w / 2, y: pl.y + pl.h / 2, boat, a: a + .35, plot: pl.id}); k++;
  }
  return L;
}
function beachDraw85(p) {
  if (p.boat) { const pt = project(p.x, p.y, 0); ellipse(pt.x, pt.y + 2 * zoom, 22 * zoom, 8 * zoom, '#2a2a2030'); drawShip85('hodi', 'koli', p.x, p.y, p.a, false, true, 0); return; }
  const pt = project(p.x, p.y, 0), h = 1.25 * 37 * zoom, w = h * NET85.width / NET85.height; ellipse(pt.x, pt.y + 2 * zoom, w * .4, 6 * zoom, '#2a2a2030'); ctx.drawImage(NET85, pt.x - w / 2, pt.y - h, w, h);
}
// claim every beach plot now (the map audit in the playtest calls this so lazy claims are audited too)
function claimAll85() { for (const [id, m] of Object.entries(meta25)) if (m.c <= 2 && !m.sea) beach85(ZONES[id]); return Object.keys(PLOTS50).filter(k => k.startsWith('sea85_')).length; }

const Sea85 = {
  info: info85, fx: fx85, near: near85, wall: seaWall85, fleet: fleet85, jetties: jetties85, claimAll: claimAll85, sail: (...a) => sail85(...a),
  // the ground painter asks for the sea info of a cell it is about to paint
  paint: z => info85(z),
  // true for a water rectangle the sea layer draws (the old per-rectangle glint strokes are skipped for it)
  owns(z, b) { const S = info85(z); if (!S) return false; const x = Math.floor(b[0] + b[2] / 2), y = Math.floor(b[1] + b[3] / 2); return x >= 0 && y >= 0 && x < S.w && y < S.h && S.depth[y * S.w + x] >= 0; },
  ship: (type, flag, furled, dir, view, scale) => shipSprite85(type, flag, furled, dir, view, scale)
};
globalThis.Sea85 = Sea85;
for (const id of Object.keys(FORTS85)) try { seaFort85(id); } catch (e) { console.warn('sea85 fort', id, e); }
// Sweet-water wells of Sindhudurg (Dudh, Dahi and Sakhar Bav) and a plot kept for the fort's Shivrajeshwar temple
try {
  const z = ZONES.sindhudurg, wb = z?.buildings.find(b => b[4] === 'wellBlock48'), c = wb ? [wb[0] + 1, wb[1] + 3] : [22, 10];
  for (const [k, name] of [['dahi', 'Dahi Bav · sweet-water well'], ['sakhar', 'Sakhar Bav · sweet-water well']]) {
    if (Plots50.claim('sea85_well_' + k, 'sindhudurg', {w: 2, h: 2, near: c, kind: 'yard', label: name, maxR: 14})) Plots50.solid('sea85_well_' + k, 'well33', name);
  }
  Plots50.claim('sea85_temple_sindhudurg', 'sindhudurg', {w: 4, h: 4, near: [30, 15], kind: 'temple', label: 'Shivrajeshwar temple (plot kept for the shrine of Shivaji Maharaj)', maxR: 18});
} catch (e) { console.warn('sea85 wells', e); }
// ---- sea passage --------------------------------------------------------------------------------------------------
// The crossing plays as a short animated scene instead of the old chart (seaPanel28 calls Sea85.sail). The voyage record
// is unchanged: life28().voyage {route, x, y, angle, hull, enemy, mounted}; x runs 8 → 94 during the crossing, so a saved
// voyage resumes where it stopped, and arrival follows the old rule (enterRegion at the ferry's arrival point).
// A hostile galbat (enemy > 0) heaves to mid-crossing: exchange broadsides, make for the landing, or board her
// (a fight through startEncounter; the crossing resumes when it is won: Sea85.fightEnd from endEncounter, runtime/500).
const VOY85 = {el: null, cv: null, raf: 0, last: 0, t: 0, fx: [], shot: 0, mode: 'sail', key: null};
const T85 = s => (typeof tr47 === 'function' ? tr47(s) : s);
function voyShip85(v) { return state.q >= (STORY_BY_ID.sindhudurg?.qIndex ?? 1e9) ? 'gurab' : 'machwa'; }
function sail85() {
  const l = life28(), v = l.voyage; if (!v) return; const f = ferry25[v.route]; if (!f) { l.voyage = null; save(); return; }
  if (modal) close();
  if (!VOY85.el) {
    const el = VOY85.el = document.createElement('div'); el.id = 'sea85'; el.className = 'sea85';
    el.innerHTML = '<canvas class="sea85-cv"></canvas><div class="sea85-top"><span class="sea85-tag"></span><b class="sea85-to"></b><small class="sea85-hull"></small></div><div class="sea85-bar"></div><div class="sea85-hint"></div>';
    VOY85.cv = el.querySelector('canvas');
    el.addEventListener('click', e => { const b = e.target.closest('button[data-sea85]'); if (b) voyAct85(b.dataset.sea85); });
    VOY85.key = e => { if (!VOY85.el?.isConnected) return; if ([' ', 'Enter', 'Escape'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); voyAct85(VOY85.mode === 'enemy' ? 'fire' : 'skip'); } };
  }
  if (!VOY85.el.isConnected) { document.body.append(VOY85.el); addEventListener('keydown', VOY85.key, true); }
  busy = true; document.body.classList.add('sea85-on');
  VOY85.el.querySelector('.sea85-tag').textContent = T85('Konkan sea passage');
  VOY85.el.querySelector('.sea85-to').textContent = T85(f.label || ZONES[f.to]?.name.split(' · ')[0] || '');
  VOY85.el.querySelector('.sea85-hint').textContent = T85(dv45('Space: skip the crossing || Tap Skip to land at once'));
  VOY85.mode = v.enemy > 0 && v.x >= 46 ? 'enemy' : 'sail'; VOY85.fx.length = 0; VOY85.last = 0; voyBar85();
  try { Codex50.unlock('sea85_navy'); } catch (e) {}
  if (!VOY85.raf) VOY85.raf = requestAnimationFrame(voyTick85);
}
function voyBar85() {
  const v = life28().voyage; if (!v || !VOY85.el) return;
  const b = (k, label) => `<button data-sea85="${k}">${esc(T85(label))}</button>`;
  VOY85.el.querySelector('.sea85-hull').textContent = T85('Hull') + ' ' + Math.round(v.hull) + ' / 100' + (v.enemy > 0 && VOY85.mode === 'enemy' ? ' · ' + T85('Hostile galbat') + ' ' + v.enemy + ' / 60' : '');
  VOY85.el.querySelector('.sea85-bar').innerHTML = VOY85.mode === 'enemy'
    ? b('fire', 'Fire the broadside') + b('board', 'Board her') + b('run', 'Make for the landing')
    : VOY85.mode === 'done' ? '' : b('skip', 'Skip');
}
function voyClose85() {
  cancelAnimationFrame(VOY85.raf); VOY85.raf = 0; busy = false; document.body.classList.remove('sea85-on');
  if (VOY85.el?.isConnected) { VOY85.el.remove(); removeEventListener('keydown', VOY85.key, true); }
}
function voyArrive85() {
  const l = life28(), v = l.voyage, f = v && ferry25[v.route]; voyClose85(); if (!v || !f) return;
  if (!allowed25(f.to) || !allowed25(f.island)) { notify('This coastal region is not accessible yet.'); return; }
  l.voyage = null; enterRegion(f.to, ...f.arrival); state.horse = v.mounted; clockAdd(90);
  if (hub25(f.to) && !storyState().visited.includes(f.to)) storyState().visited.push(f.to);
  try { if (FORTS85[f.to]) Codex50.unlock('sea85_' + f.to); } catch (e) {}
  save(); notify(T85('Landed at') + ' ' + T85(ZONES[f.to]?.name.split(' · ')[0] || ''));
}
function voyAct85(k) {
  const l = life28(), v = l.voyage; if (!v) { voyClose85(); return; }
  if (VOY85.mode === 'done') return;
  if (k === 'skip') { if (v.enemy > 0 && v.x < 46) { v.x = 46; return; } VOY85.mode = 'done'; voyArrive85(); return; }
  if (VOY85.mode !== 'enemy') return;
  if (k === 'fire') { if (frameTime - VOY85.shot < 900) return; VOY85.shot = frameTime; voyBang85(true); v.enemy = Math.max(0, v.enemy - 20); if (v.enemy > 0) { v.hull = Math.max(0, v.hull - 10); setTimeout(() => voyBang85(false), 450); } clockAdd(10); }
  else if (k === 'run') { v.hull = Math.max(0, v.hull - 12); v.enemy = 0; voyBang85(false); notify(T85('You run past her guns and make for the landing.')); }
  else if (k === 'board') {
    GROUPS.sea85_board = {name: T85('Boarding the raiders’ galbat'), foes: ['seaRaider85', 'seaRaider85', 'pirate50', 'seaCaptain85'], coins: 35, xp: 110};
    voyClose85(); VOY85.boarding = v.route; save(); startEncounter('sea85_board');
    if (!combat && !battle44 && !(typeof rt40 !== 'undefined' && rt40)) { VOY85.boarding = null; sail85(); }
    return;
  }
  if (v.hull <= 0) { voyClose85(); l.voyage = null; state.hp = 45; checkpoints20().pending = true; save(); checkpointPanel20(true); return; }
  if (v.enemy <= 0) { VOY85.mode = 'sail'; notify(T85('The galbat strikes her colours and falls away astern.')); }
  save(); voyBar85();
}
function fightEnd85(g, won) {
  if (g !== 'sea85_board' || !VOY85.boarding) return; const v = life28().voyage; VOY85.boarding = null;
  if (!v) return;
  if (won) { v.enemy = 0; save(); setTimeout(() => { if (!combat && life28().voyage) sail85(); }, 600); }
}
function voyBang85(ours) { VOY85.fx.push({t: 0, ours, kind: 'shot'}); }
function voyTick85(now) {
  VOY85.raf = 0; const el = VOY85.el; if (!el?.isConnected) return;
  const l = life28(), v = l.voyage; if (!v) { voyClose85(); return; }
  const dt = VOY85.last ? Math.min(.05, (now - VOY85.last) / 1000) : 0; VOY85.last = now; VOY85.t += dt;
  if (VOY85.mode === 'sail') { v.x = Math.min(94, v.x + dt * 12.5); if (v.enemy > 0 && v.x >= 46) { v.x = 46; VOY85.mode = 'enemy'; save(); voyBar85(); } else if (v.x >= 90) { VOY85.mode = 'done'; voyBar85(); setTimeout(voyArrive85, 450); } }
  voyDraw85(v, dt);
  VOY85.raf = requestAnimationFrame(voyTick85);
}
function voyDraw85(v, dt) {
  const cv = VOY85.cv, dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth || innerWidth, H = cv.clientHeight || innerHeight;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'), t = VOY85.t, p = Math.max(0, Math.min(1, (v.x - 8) / 86)), f = ferry25[v.route], to = f?.to, night = typeof darkness === 'function' ? darkness() : 0;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const hz = H * .44, sky = g.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, night > .4 ? '#1d2840' : '#8fb7c6'); sky.addColorStop(1, night > .4 ? '#4a5470' : '#efe0bd');
  g.fillStyle = sky; g.fillRect(0, 0, W, hz);
  g.fillStyle = night > .4 ? '#f2efd8' : '#fff1c8'; g.beginPath(); g.arc(W * .78, hz * .38, Math.min(W, H) * .045, 0, 7); g.fill();
  // far coasts: the departure shore recedes to the left, the destination rises on the right
  const land = (x0, w, h, col, fort, side) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(x0, hz + 1);
    for (let i = 0; i <= 24; i++) { const x = x0 + w * i / 24, y = hz - h * (.35 + .65 * Math.sin(Math.PI * i / 24) * (.75 + .25 * Math.sin(i * 1.7 + x0 * .01))); g.lineTo(x, y); }
    g.lineTo(x0 + w, hz + 1); g.closePath(); g.fill();
    if (!fort) return;
    const fx = x0 + w * .22, fw = w * .56, fh = h * .5, base = hz - h * .32;
    g.fillStyle = '#6e5e4b'; g.fillRect(fx, base - fh, fw, fh + 2);
    for (let i = 0; i < 6; i++) { const bx = fx + fw * i / 5; g.beginPath(); g.ellipse(bx, base - fh * .55, fw * .05, fh * .62, 0, Math.PI, 0); g.lineTo(bx + fw * .05, base + 1); g.lineTo(bx - fw * .05, base + 1); g.fill(); }
    g.fillStyle = '#7e6c56'; for (let x = fx; x < fx + fw; x += fw / 34) g.fillRect(x, base - fh - fh * .12, fw / 70, fh * .12);
    const F = FLAG85[side] || FLAG85.maratha; g.strokeStyle = '#3a2b1e'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(fx + fw * .4, base - fh * 1.15); g.lineTo(fx + fw * .4, base - fh * 2.1); g.stroke();
    g.fillStyle = F[0]; g.beginPath(); g.moveTo(fx + fw * .4, base - fh * 2.1); g.lineTo(fx + fw * .4 + fw * .12, base - fh * 1.95 + Math.sin(t * 4) * 2); g.lineTo(fx + fw * .4, base - fh * 1.78); g.fill();
  };
  const isl = to && islands24.has(to), from = f?.from && islands24.has(f.from);
  land(-W * .1 - p * W * .9, W * .55, H * .16, '#4f6455', from, FORTS85[f?.from]?.side);
  land(W * (1.05 - p * .62), W * .6, H * (isl ? .1 : .19), isl ? '#5a6a5a' : '#46604c', isl && FORTS85[to], FORTS85[to]?.side);
  // sea: deepening bands and rolling crests that slide past
  const sea = g.createLinearGradient(0, hz, 0, H); sea.addColorStop(0, night > .4 ? '#2b4a5c' : '#5d9aa6'); sea.addColorStop(.35, night > .4 ? '#1d3a4c' : '#2f7187'); sea.addColorStop(1, night > .4 ? '#0f2230' : '#1b4c6d');
  g.fillStyle = sea; g.fillRect(0, hz, W, H - hz);
  g.lineCap = 'round';
  for (let row = 0; row < 14; row++) {
    const k = row / 13, y = hz + (H - hz) * (k * k * .95 + .02), sp = 18 + k * 120, gap = 40 + k * 140, a = .12 + k * .28;
    g.strokeStyle = `rgba(232,244,244,${a.toFixed(2)})`; g.lineWidth = .8 + k * 2.2; g.beginPath();
    for (let x = -((t * sp + row * 37) % gap); x < W + gap; x += gap) { const yy = y + Math.sin(x * .02 + t * 1.3 + row) * (1 + k * 4); g.moveTo(x, yy); g.quadraticCurveTo(x + gap * .18, yy - 2 - k * 5, x + gap * .36, yy); }
    g.stroke();
  }
  // our vessel, pitching gently, with spray at the bow and a foaming wake
  const type = voyShip85(v), side = 'maratha', S = shipSprite85(type, side, false, 0, 'side', dpr), sc = W * .36 / S.ww, cx = W * .4, cy = H * .7, pitch = Math.sin(t * 1.4) * .025, heave = Math.sin(t * 1.4 + 1) * H * .008;
  const wake = g.createLinearGradient(cx - W * .45, 0, cx, 0); wake.addColorStop(0, 'rgba(240,248,248,0)'); wake.addColorStop(1, 'rgba(240,248,248,.55)');
  g.fillStyle = wake; g.beginPath(); g.moveTo(cx - W * .14, cy - H * .005); g.quadraticCurveTo(cx - W * .3, cy + H * .01, cx - W * .5, cy + H * .03); g.lineTo(cx - W * .5, cy + H * .045); g.quadraticCurveTo(cx - W * .3, cy + H * .03, cx - W * .1, cy + H * .02); g.fill();
  g.save(); g.translate(cx, cy + heave); g.rotate(pitch); g.drawImage(S.cv, S.dx * sc, S.dy * sc, S.ww * sc, S.hh * sc); g.restore();
  g.fillStyle = 'rgba(245,250,250,.7)'; for (let i = 0; i < 7; i++) { const a = (t * 2.2 + i * .37) % 1, bx = cx + S.ww * sc * .45 + a * W * .03, by = cy + heave - a * H * .03 + Math.sin(i * 3) * 4; g.globalAlpha = 1 - a; g.beginPath(); g.arc(bx, by, 2 + a * 5, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  // a hostile galbat, flying the Siddi green, hove to across our bow
  if (v.enemy > 0 || VOY85.fx.some(e => e.kind === 'shot')) {
    const E = shipSprite85('galbat', 'siddi', false, 0, 'side', dpr), es = W * .27 / E.ww, ex = W * .8 + (VOY85.mode === 'enemy' ? 0 : W * .25), ey = H * .62 + Math.sin(t * 1.2) * H * .006;
    g.save(); g.translate(ex, ey); g.scale(-1, 1); g.rotate(Math.sin(t * 1.2 + 2) * .02); g.drawImage(E.cv, E.dx * es, E.dy * es, E.ww * es, E.hh * es); g.restore();
    for (const e of VOY85.fx) {
      e.t += dt; const k = Math.min(1, e.t / 1.6), sx = e.ours ? cx + W * .05 : ex - W * .03, sy = e.ours ? cy - H * .02 : ey - H * .015, tx = e.ours ? ex : cx, ty = e.ours ? ey : cy;
      g.fillStyle = `rgba(222,218,206,${(.75 * (1 - k)).toFixed(2)})`; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(sx + (e.ours ? 1 : -1) * (i * 9 + k * 40), sy - i * 3 - k * 20, 6 + k * 22 + i * 2, 0, 7); g.fill(); }
      if (e.t > .35 && e.t < 1.4) { const s = (e.t - .35) / 1.05; g.fillStyle = `rgba(240,248,248,${(.8 * (1 - s)).toFixed(2)})`; g.beginPath(); g.ellipse(tx + (e.ours ? -1 : 1) * W * .04, ty + H * .02, 6 + s * 10, 4 + s * 26, 0, 0, 7); g.fill(); }
    }
    for (let i = VOY85.fx.length - 1; i >= 0; i--) if (VOY85.fx[i].t > 1.8) VOY85.fx.splice(i, 1);
  }
  // gulls over the water
  g.strokeStyle = '#2d3a3a'; g.lineWidth = 1.4; g.beginPath();
  for (let i = 0; i < 4; i++) { const gx = (W * (.2 + i * .21) + t * (14 + i * 5)) % W, gy = hz * (.55 + .25 * Math.sin(i * 2.1 + t * .3)), s = 5 + i, fl = Math.sin(t * 6 + i) * 2.5; g.moveTo(gx - s, gy - fl); g.quadraticCurveTo(gx - s * .4, gy - s * .5, gx, gy); g.quadraticCurveTo(gx + s * .4, gy - s * .5, gx + s, gy - fl); }
  g.stroke();
  // progress along the crossing
  g.fillStyle = 'rgba(20,14,8,.55)'; g.fillRect(W * .2, H - 14, W * .6, 5); g.fillStyle = '#e8b45a'; g.fillRect(W * .2, H - 14, W * .6 * p, 5);
}

// ---- encyclopedia, foes and a mission of the sea ------------------------------------------------------------------
try {
  const W50 = t => 'https://en.wikipedia.org/wiki/' + t;
  for (const [id, cat, title, text, src] of [
    ['sea85_navy', 'events', 'The Maratha navy (Armar)', 'Shivaji Maharaj began building warships at Kalyan and Bhiwandi on the Konkan creeks in the late 1650s, so that the Siddis of Janjira, the Portuguese and the English could no longer command his coast. By the 1670s the Armar counted hundreds of vessels — gurabs, galbats, pals and smaller craft — under admirals such as Mainak Bhandari and Daulat Khan, with Koli and Bhandari seamen as their crews.', W50('Maratha_Navy')],
    ['sea85_gurab', 'weapons', 'Gurab', 'The gurab (ghurab) was the heavy warship of the Konkan: a broad, two- or three-masted, square-rigged ship with a long projecting prow and a row of cannon along each side. It could stand off and bombard, while lighter craft closed in.', W50('Grab_(ship)')],
    ['sea85_galbat', 'weapons', 'Galbat', 'The galbat (gallivat) was a fast galley of the Maratha fleet: rowed by oarsmen and driven by one or two great lateen sails, lightly gunned and shallow in draught. Galbats swarmed larger ships in calms and slipped through creeks where no big ship could follow.', W50('Gallivat')],
    ['sea85_pal', 'weapons', 'Pal', 'The pal was the largest Maratha vessel, three-masted and square-rigged, used both as a warship and to carry cargo along the coast. Merchant ships of the Portuguese and the English East India Company plied the same lanes.', W50('Maratha_Navy')],
    ['sea85_boats', 'customs', 'Koli fishermen and their boats', 'The Koli and Bhandari communities of the Konkan fished these waters long before the Armar was built, and many of Shivaji’s sailors came from their villages. Boats drawn up on the sand and nets drying on bamboo frames are still the look of a Konkan beach.', W50('Koli_people')],
    ['sea85_sindhudurg', 'forts', 'Sindhudurg', 'Shivaji Maharaj had Sindhudurg built in 1664–1667 on the rock of Kurte island off Malvan, with Hiroji Indulkar as master builder. Its long curtain wall of dark stone carries some forty bastions; inside are sweet-water wells (Dudh, Dahi and Sakhar Bav), impressions said to be the Maharaj’s own hand and foot in lime, and the Shivrajeshwar temple raised in his memory by his son Rajaram.', W50('Sindhudurg_Fort')],
    ['sea85_khanderi', 'forts', 'Khanderi (1679)', 'In 1679 the Marathas began fortifying Khanderi, a rocky island at the mouth of Bombay harbour. The English East India Company and the Siddis tried to blockade it, but Maratha galbats under Mainak Bhandari kept slipping supplies through, and the fort stood. The Siddis answered by fortifying the neighbouring island of Underi.', W50('Khanderi')],
    ['sea85_janjira', 'forts', 'Janjira', 'Murud-Janjira, the island fortress of the Siddi admirals, was never taken by storm. Shivaji Maharaj’s forces besieged it more than once; to watch over it he built the sea fort of Padmadurg (Kasa) on a nearby rock.', W50('Murud-Janjira')],
    ['sea85_seaforts', 'forts', 'The sea forts of the Konkan', 'Besides Sindhudurg, Shivaji Maharaj took and strengthened Suvarnadurg off Harnai and Vijaydurg on its headland with triple walls, and began Kolaba off Alibag in 1680. Together with Khanderi and Padmadurg they guarded the creeks and harbours of the Swarajya coast; after him Kanhoji Angre made them the bases of a great Maratha fleet.', W50('Vijaydurg_Fort')]
  ]) Codex50.define(id, {cat, title, text, src});
  Object.assign(FOES, {
    seaRaider85: {name: 'Galbat raider', art: 'bandit', hp: 52, rank: 2, power: 12},
    seaCaptain85: {name: 'Raider captain', art: 'chief', hp: 96, rank: 3, power: 14},
    marine85: {name: 'Company marine', art: 'bandit', hp: 62, rank: 3, power: 13}
  });
  addNpc50('indulkar', ['Hiroji Indulkar', 'Master builder of Sindhudurg', 'elder', '#e4d6b4', '#7a5a3a', '#e8d8b0']);
  addSaga50({id: 'khanderi1679', kind: 'legend', act: 'VII · The sea frontier', title: 'The Rock at the Harbour Mouth', year: '1679', ch: 'khanderi', after: ['sindhudurg'], stages: [
    tk50('maynak', 'khanderi', 'Maynak Bhandari points across the water at Khanderi. “The English at Bombay and the Siddi both want this rock. Raje ordered it fortified — and their ships sit at the harbour mouth to starve us out.”', 'Run the blockade'),
    br50('maynak', 'khanderi', 'The masons on the rock are short of food. The night boats can carry it past the big ships.', 'food', 3),
    ft50('maynak', 'khanderi', 'A Company longboat lands marines on the rocks in the dark.', ['marine85', 'marine85', 'seaRaider85'], 'Hold the landing'),
    ch50('maynak', 'khanderi', 'At dawn the shallow galbats slip between the English ships, out of reach of their guns. What word goes back to Raigad?', [
      ['Khanderi stands — the walls rise every night', '“Tell Raje the rock is ours.”', {xp: 60, favor: {company: -6}}],
      ['Offer the English safe trade if they lift the blockade', 'The Company’s factors grumble, but they sign.', {favor: {company: 10}}]])
  ], reward: {xp: 420, coins: 60}});
  addSaga50({id: 'sweetwater', kind: 'errand', title: 'Sweet Water in the Sea', year: '1667', ch: 'sindhudurg', after: ['sindhudurg'], stages: [
    tk50('indulkar', 'sindhudurg', 'Hiroji Indulkar wipes lime from his hands. “A fort in the sea is a prison without water, Raje. The well-diggers swear they have struck a sweet seam under the rock.”', 'Go and see'),
    br50('indulkar', 'sindhudurg', 'The diggers work in shifts day and night. Bring them food.', 'food', 2),
    ch50('indulkar', 'sindhudurg', 'Three wells now give sweet water in the middle of the sea. The masons want names for them.', [
      ['Dudh, Dahi and Sakhar — milk, curd and sugar', 'The names stick; sailors still draw water from the three wells.', {xp: 40}]])
  ], reward: {xp: 200, coins: 30}});
} catch (e) { console.warn('sea85 codex/saga', e); }
// Saga people on the island forts stand inside the walls: their spots are claimed near the island's middle (spot50 would
// search around the middle of the whole 128 x 80 cell, which is open sea for an island).
try {
  for (const m of SAGA50) for (const s of m.stages) {
    const [, npc, zid] = s; if (!FORTS85[zid] && !islands24.has(zid)) continue;
    const sz = oldSizes25[zid] || [48, 34];
    Plots50.point('npc:' + npc + '@' + zid, zid, [sz[0] * (.35 + noise17(npc.length, 3) * .3), sz[1] * (.35 + noise17(npc.length, 5) * .3)], .7, {label: npcName50(npc), maxR: 20});
  }
} catch (e) { console.warn('sea85 saga spots', e); }

Object.assign(Sea85, {fightEnd: fightEnd85});
// ground textures painted before this file loaded have no sea yet: let them be painted again
try { terrainCache22.clear(); terrainJobs38.clear(); groundBuf45.key = ''; chunkLRU38.clear(); chunkPx38 = 0; } catch (e) {}
