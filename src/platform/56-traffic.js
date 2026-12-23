// Street traffic: people and vehicles share the road without walking through each other or getting stuck.
// Everything that moves in the current region goes into one spatial hash, rebuilt once per frame with no allocations
// (begin56, called from the agents update in runtime/130): Shivaji, escorts, garrison patrols, townspeople
// (runtime/410), bullock carts (runtime/420), the caravan, horse carts and palanquins (runtime/590), and standing
// story people and vendors as fixed obstacles. Movers step with walk56 (people) or drive56 (vehicles):
//  - a step that would push a footprint further into another one is refused. People then steer round, left first,
//    looking half a tile ahead; vehicles wait a gap behind, keep left of oncoming vehicles as on Indian roads, and
//    swing wide of people or carts standing in the lane;
//  - a vehicle held up by a person asks them to step aside (away56); resting people make way for walkers too;
//  - after a few seconds blocked, a mover re-paths with the blocker's cells closed (at most two searches a frame).
//    Two vehicles nose to nose: the later one turns back. A vehicle that still cannot pass gives up the trip so its
//    owner picks another; anything stuck off-screen for 8 s skips ahead along its route;
//  - people who still overlap (pushed by Shivaji, met in a doorway) are eased apart. Shivaji is never pushed.
// Vehicles are solid to Shivaji as oriented rectangles (moverAt56, asked by rgSolid in world/solids.js), and a tapped
// route waits for passing traffic instead of being cancelled (trafficOnly56, runtime/030).
// Footprints: people are circles (R56 tiles); vehicles are dims42 length x width (metres / M42) along heading42.
// Runtime code calls in here before this file's top level has run, so the state is created lazily (t56) and only
// `var` is used at top level.

var T56 = null, NONE56 = [], R56 = .27, LANE56 = .78;
var STEER56 = [0, .55, -.55, 1.1, -1.1, 1.6, -1.6]; // radians off the route, + = to the walker's left
var SC56 = STEER56.map(Math.cos), SS56 = STEER56.map(Math.sin);

function t56() {
  if (T56) return T56;
  const N = 220;
  return T56 = {zone: null, z: null, n: 0, N, clock: 0, budget: 2,
    x: new Float64Array(N), y: new Float64Array(N), h: new Float64Array(N), hl: new Float64Array(N), hw: new Float64Array(N),
    cls: new Uint8Array(N), box: new Uint8Array(N), ref: new Array(N).fill(null), next: new Int32Array(N),
    veh: new Int32Array(40), nv: 0, head: new Int32Array(1), cols: 1, rows: 1,
    fine: null, fineNav: null, fw: 0, fh: 0, bfs: null, off: false};
}
// classes: 0 townsperson · 1 escort/patrol · 2 Shivaji · 3 standing person (vendor, story people) · 4 vehicle
function add56(T, a, cls, x, y, h, hl, hw, box) {
  if (T.n >= T.N) return -1;
  const i = T.n++; T.x[i] = x; T.y[i] = y; T.h[i] = h; T.hl[i] = hl; T.hw[i] = hw; T.cls[i] = cls; T.box[i] = box ? 1 : 0; T.ref[i] = a;
  if (a) a.i56 = i;
  if (cls === 4 && T.nv < 40) T.veh[T.nv++] = i;
  return i;
}
function addVeh56(T, a, kind) { const d = dims42[kind] || dims42.bullockCart; return add56(T, a, 4, a.x, a.y, Number(a.heading42) || 0, d[0] / M42 / 2, d[1] / M42 / 2, true); }
function idx56(T, a) { const i = a.i56; return T.zone === state.zone && i >= 0 && i < T.n && T.ref[i] === a ? i : -1; }
function cell56(T, x, y) {
  let cx = Math.floor(x / 2) + 1, cy = Math.floor(y / 2) + 1;
  cx = cx < 0 ? 0 : cx >= T.cols ? T.cols - 1 : cx; cy = cy < 0 ? 0 : cy >= T.rows ? T.rows - 1 : cy;
  return cy * T.cols + cx;
}

// Once per frame, before anyone moves.
function begin56(dt) {
  const T = t56(), z = zone(), id = state.zone;
  if (T.z !== z) { T.z = z; T.cols = Math.ceil((z.width || 48) / 2) + 3; T.rows = Math.ceil((z.height || 34) / 2) + 3; T.head = new Int32Array(T.cols * T.rows); T.fine = null; T.fineNav = null; }
  T.zone = id; T.n = 0; T.nv = 0; T.budget = 2; T.clock += dt;
  const horse = !!state.horse;
  add56(T, null, 2, state.x, state.y, agents12.heading || 0, horse ? .8 : .3, .3, horse);
  if (agents12.zone === id) {
    for (const a of agents12.followers) { if (a.kind === 'cavalry') add56(T, a, 1, a.x, a.y, Number(a.heading42) || 0, .8, .3, true); else add56(T, a, 1, a.x, a.y, 0, R56, R56, false); }
    for (const a of agents12.patrols) add56(T, a, 1, a.x, a.y, 0, R56, R56, false);
    for (const a of agents12.locals) addVeh56(T, a, 'bullockCart');
  }
  if (civilianZone30 === id) for (const a of civilians30) add56(T, a, 0, a.x, a.y, 0, R56, R56, false);
  if (cartZone35 === id) for (const c of carts35) addVeh56(T, c, 'bullockCart');
  for (const a of civilVehicles48[id] || NONE56) addVeh56(T, a, a.kind);
  const skip = caravanRoutes12[id]?.key;
  for (const n of z.npcs) { if (n[0] === skip) continue; const p = npcPositions[n[0]]; add56(T, null, 3, p ? p[0] : n[2], p ? p[1] : n[3], 0, R56, R56, false); }
  T.head.fill(-1);
  for (let i = 0; i < T.n; i++) { const c = cell56(T, T.x[i], T.y[i]); T.next[i] = T.head[c]; T.head[c] = i; }
  separate56(T, dt);
}

// ---- footprint geometry (no allocations) ----
function boxDist56(dx, dy, h, hl, hw) { // signed distance from a point (relative to the box centre) to an oriented box
  const c = Math.cos(h), s = Math.sin(h), lx = Math.abs(dx * c + dy * s) - hl, ly = Math.abs(dy * c - dx * s) - hw;
  return lx > 0 || ly > 0 ? Math.hypot(lx > 0 ? lx : 0, ly > 0 ? ly : 0) : (lx > ly ? lx : ly);
}
function ext56(ux, uy, h, hl, hw) { const c = Math.cos(h), s = Math.sin(h); return hl * Math.abs(c * ux + s * uy) + hw * Math.abs(c * uy - s * ux); }
// How far mover i, standing at (x, y, h), would reach into j's footprint (> 0 = overlap), with an extra gap.
function depth56(T, i, x, y, h, j, gap) {
  const bi = T.box[i], bj = T.box[j];
  if (!bi && !bj) return T.hw[i] + T.hw[j] + gap - Math.hypot(x - T.x[j], y - T.y[j]);
  if (!bi) return T.hw[i] + gap - boxDist56(x - T.x[j], y - T.y[j], T.h[j], T.hl[j], T.hw[j]);
  if (!bj) return T.hw[j] + gap - boxDist56(T.x[j] - x, T.y[j] - y, h, T.hl[i], T.hw[i]);
  const dx = T.x[j] - x, dy = T.y[j] - y, c1 = Math.cos(h), s1 = Math.sin(h), c2 = Math.cos(T.h[j]), s2 = Math.sin(T.h[j]);
  let o = T.hl[i] + ext56(c1, s1, T.h[j], T.hl[j], T.hw[j]) + gap - Math.abs(dx * c1 + dy * s1), best = o;
  o = T.hw[i] + ext56(-s1, c1, T.h[j], T.hl[j], T.hw[j]) + gap - Math.abs(dy * c1 - dx * s1); if (o < best) best = o;
  o = T.hl[j] + ext56(c2, s2, h, T.hl[i], T.hw[i]) + gap - Math.abs(dx * c2 + dy * s2); if (o < best) best = o;
  o = T.hw[j] + ext56(-s2, c2, h, T.hl[i], T.hw[i]) + gap - Math.abs(dy * c2 - dx * s2); if (o < best) best = o;
  return best;
}
// First mover whose footprint i would push further into by standing at (x, y, h); -1 if the step is clear.
function hit56(T, i, x, y, h, gap, squeeze) {
  const R = T.hl[i] + 2.4 + gap, x0 = cell56(T, x - R, y - R), x1 = cell56(T, x + R, y + R), c0 = x0 % T.cols, c1 = x1 % T.cols, r0 = (x0 - c0) / T.cols, r1 = (x1 - c1) / T.cols;
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) for (let j = T.head[r * T.cols + c]; j >= 0; j = T.next[j]) {
    if (j === i) continue;
    const g = squeeze && !T.box[j] && !T.box[i] && T.cls[j] !== 2 ? gap - .1 : gap, dn = depth56(T, i, x, y, h, j, g);
    if (dn > 0 && dn > depth56(T, i, T.x[i], T.y[i], T.h[i], j, g) + 1e-4) return j;
  }
  return -1;
}
// Is a vehicle of this kind free to appear here (no mover within its length)?
function clear56(x, y, kind) {
  const T = T56; if (!T || T.zone !== state.zone) return true;
  const d = dims42[kind] || dims42.bullockCart, r = d[0] / M42 / 2 + .4;
  for (let j = 0; j < T.n; j++) if ((T.box[j] ? boxDist56(x - T.x[j], y - T.y[j], T.h[j], T.hl[j], T.hw[j]) : Math.hypot(x - T.x[j], y - T.y[j]) - T.hw[j]) < r) return false;
  for (const o of agents12.locals) if (Math.hypot(x - o.x, y - o.y) < r + 2.1) return false; // the caravan may appear after this frame's index
  for (const o of carts35) if (Math.hypot(x - o.x, y - o.y) < r + 2.1) return false;
  return true;
}

// ---- static ground: a lazily filled quarter-tile grid of physicalFree (movers excluded), per nav build ----
function fine56(T) { // (re)start the grid whenever the region's nav grid was rebuilt (construction, caves)
  const z = T.z, nav = nav12(z);
  if (T.fineNav !== nav) { T.fineNav = nav; T.fw = (z.width || 48) * 4; T.fh = (z.height || 34) * 4; T.fine = new Uint8Array(T.fw * T.fh); }
}
function free56(T, n, x, y) { // a person may stand here: static ground clear and a walkable nav tile
  if (!T.z) return false;
  fine56(T);
  return sfree56(T, x, y) && nok56(n, x, y);
}
function sfree56(T, x, y) { // static ground only (buildings, walls, water, trees, rocks, cliffs), physicalFree's .25 margin
  const fx = Math.floor(x * 4), fy = Math.floor(y * 4); if (fx < 0 || fy < 0 || fx >= T.fw || fy >= T.fh) return false;
  const k = fy * T.fw + fx; let v = T.fine[k];
  if (!v) { T.off = true; try { v = physicalFree(T.z, (fx + .5) / 4, (fy + .5) / 4) ? 1 : 2; } finally { T.off = false; } T.fine[k] = v; }
  return v === 1;
}
function boxFree56(T, x, y, h, hl, hw) { // a vehicle body clear of static ground (sampled round its outline)
  fine56(T);
  const c = Math.cos(h), s = Math.sin(h);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b += 2) { const u = a * hl * .9, v = b * hw * .75; if (!sfree56(T, x + u * c - v * s, y + u * s + v * c)) return false; }
  return true;
}
function nok56(n, x, y) { const ix = Math.floor(x), iy = Math.floor(y); return ix >= 0 && iy >= 0 && ix < n.w && iy < n.h && n.ok[iy * n.w + ix] === 1; }
function los56(T, n, x0, y0, x1, y1, veh) {
  const m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .25)), shut = T.shut;
  for (let k = 1; k <= m; k++) {
    const x = x0 + (x1 - x0) * k / m, y = y0 + (y1 - y0) * k / m;
    if (veh ? !nok56(n, x, y) : !free56(T, n, x, y)) return false;
    if (shut && shut.mark[Math.floor(y) * n.w + Math.floor(x)] === shut.gen) return false; // cells closed by a re-route
  }
  return true;
}
// String-pull a grid route in place: keep only corners, so people and carts walk straight lines, not staircases.
function smooth56(T, n, p, a, veh) {
  if (p.length < 2) return;
  let w = 0, k = 0, cx = a.x, cy = a.y;
  while (k < p.length) {
    let far = k;
    for (let j = k + 1; j < p.length && j <= k + 24; j++) { if (los56(T, n, cx, cy, p[j][0], p[j][1], veh)) far = j; else break; }
    if (far === k && !los56(T, n, cx, cy, p[k][0], p[k][1], veh)) { while (k < p.length) p[w++] = p[k++]; break; }
    p[w++] = p[far]; cx = p[far][0]; cy = p[far][1]; k = far + 1;
  }
  p.length = w;
}
function onScreen56(x, y) { const q = project(x, y); return q.x > -80 && q.x < size.w + 80 && q.y > -120 && q.y < size.h + 80; }

// ---- people ----
function moved56(T, i, a, nx, ny, vx, vy, s, dt) {
  a.x = nx; a.y = ny; a.moving = true; a.stride46 = (a.stride46 || 0) + s;
  const t = Math.atan2(vy, vx), h = Number.isFinite(a.heading42) ? a.heading42 : t;
  a.heading42 = h + Math.atan2(Math.sin(t - h), Math.cos(t - h)) * Math.min(1, dt * 9);
  if (i >= 0) { T.x[i] = nx; T.y[i] = ny; if (T.box[i]) T.h[i] = a.heading42; }
}
function ask56(o, vx, vy, fromX, fromY) { // ask a person to step aside from a line through (fromX, fromY) along (vx, vy)
  if (!o || o.away56 > .3) return;
  const side = (o.x - fromX) * vy - (o.y - fromY) * vx >= 0 ? 1 : -1;
  o.away56 = .9; o.awx56 = vy * side; o.awy56 = -vx * side;
}
function aside56(T, i, a, dt) {
  const n = nav12(T.z), s = 1.8 * dt;
  for (let k = 0; k < 3; k++) { // straight aside, then angled forward/back along the road
    const t = k === 0 ? 0 : k === 1 ? .6 : -.6, c = Math.cos(t), sn = Math.sin(t), vx = a.awx56 * c - a.awy56 * sn, vy = a.awy56 * c + a.awx56 * sn, nx = a.x + vx * s, ny = a.y + vy * s;
    if (free56(T, n, nx, ny) && hit56(T, i, nx, ny, T.h[i], 0, true) < 0) { moved56(T, i, a, nx, ny, vx, vy, s, dt); return true; }
  }
  return false;
}
// Follow a.path on nav n at `speed` tiles/s, avoiding everyone else. Returns true if the person moved.
function walk56(a, dt, speed, n) {
  const T = t56(), i = idx56(T, a);
  a.moving = false;
  if (a.away56 > 0) { a.away56 -= dt; if (i >= 0 && aside56(T, i, a, dt)) return true; }
  const p = a.path;
  if (!p || !p.length) { a.wait56 = 0; a.stall56 = 0; return false; }
  if (a.pref56 !== p) { a.pref56 = p; a.wait56 = 0; a.stall56 = 0; a.best56 = 1e9; smooth56(T, n, p, a, false); if (!p.length) return false; }
  a.stall56 = (a.stall56 || 0) + dt; progress56(a); // seconds without getting half a tile nearer the goal
  let tx = p[0][0], ty = p[0][1], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
  if (d < .02) { p.shift(); if (!p.length) return false; tx = p[0][0]; ty = p[0][1]; dx = tx - a.x; dy = ty - a.y; d = Math.hypot(dx, dy); if (d < .02) return false; }
  const s = Math.min(d, speed * dt), look = Math.max(s, .45), ux = dx / d, uy = dy / d, sq = (a.wait56 || 0) > 1.2;
  let first = -1;
  for (let k = 0; k < 7; k++) {
    const c = SC56[k], sn = SS56[k], vx = ux * c + uy * sn, vy = uy * c - ux * sn, nx = a.x + vx * s, ny = a.y + vy * s;
    if (!free56(T, n, nx, ny)) continue;
    if (i >= 0) { const b = hit56(T, i, a.x + vx * look, a.y + vy * look, T.h[i], 0, sq); if (b >= 0 && hit56(T, i, nx, ny, T.h[i], 0, sq) >= 0 || b >= 0 && k < 5) { if (first < 0) first = b; continue; } }
    moved56(T, i, a, nx, ny, vx, vy, s, dt);
    if (k ? Math.hypot(tx - nx, ty - ny) < .45 : s >= d - 1e-6) p.shift();
    a.wait56 = 0; if (a.stall56 > 3) stalled56(T, a, i, n, -1, false); return true;
  }
  a.wait56 = (a.wait56 || 0) + dt;
  if (first >= 0) { const o = T.ref[first]; if (o && T.cls[first] <= 1 && !(o.path && o.path.length) && a.wait56 > .4) ask56(o, ux, uy, a.x, a.y); }
  if (d < .75 && p.length > 1) p.shift();
  else if (p.length === 1 && d < 1.1 && a.wait56 > .5) p.length = 0;
  else if (a.wait56 > 2.2) reroute56(T, a, i, n, first, false);
  return stalled56(T, a, i, n, first, false);
}
function progress56(a) { // progress = half a tile nearer the route's end than ever, or 1.2 tiles from where it last counted (weaving on the spot is not)
  const g = a.path[a.path.length - 1], d = Math.hypot(g[0] - a.x, g[1] - a.y);
  if (!(d > (a.best56 ?? 1e9) - .5) || !(Math.hypot(a.x - (a.rx56 ?? 1e9), a.y - (a.ry56 ?? 1e9)) < 1.2)) { a.best56 = Math.min(d, a.best56 ?? 1e9); a.rx56 = a.x; a.ry56 = a.y; a.stall56 = 0; }
}
// Weaving without getting anywhere: re-route, then (off-screen) skip ahead, then settle where it is.
function stalled56(T, a, i, n, b, veh) {
  const st = a.stall56 || 0;
  if (st > 2.5) reroute56(T, a, i, n, b, veh);
  if (st > 5) unstick56(T, a, i, n, veh);
  if (st > 7) { a.path.length = 0; a.stall56 = 0; a.wait56 = 0; a.lane56 = 0; }
  return false;
}

// ---- vehicles ----
// Lateral offset (+ = left of the leg) wanted now: keep left of an oncoming vehicle; pass anything standing in the lane
// (a vendor, a parked cart, Shivaji) on whichever side needs the smaller swing, if the cart body fits there.
function laneOk56(T, i, ux, uy, x, y, tx, ty, lane, ahead) {
  const h = Math.atan2(uy, ux), ox = uy * lane, oy = -ux * lane, hl = T.hl[i], hw = T.hw[i];
  return boxFree56(T, x + ox, y + oy, h, hl, hw) && boxFree56(T, x + ux * ahead + ox, y + uy * ahead + oy, h, hl, hw) && boxFree56(T, tx + ox, ty + oy, h, hl, hw);
}
function lane56(T, i, ux, uy, n, tx, ty, sx, sy) { // leg (sx, sy) -> (tx, ty); lateral positions are measured off that line
  const along = (T.x[i] - sx) * ux + (T.y[i] - sy) * uy, x = sx + ux * along, y = sy + uy * along, hw = T.hw[i], hu = Math.atan2(uy, ux), leg = (tx - x) * ux + (ty - y) * uy;
  let best = -1, bestA = 1e9, oncoming = false;
  for (let k = 0; k < T.n; k++) {
    if (k === i) continue;
    const dx = T.x[k] - x, dy = T.y[k] - y, ahead = dx * ux + dy * uy; if (ahead > 9 || ahead >= bestA) continue;
    const lat = dx * uy - dy * ux, ext = T.box[k] ? ext56(uy, -ux, T.h[k], T.hl[k], T.hw[k]) : T.hw[k], need = hw + ext + .35;
    if (ahead < -(T.hl[i] + (T.box[k] ? ext56(ux, uy, T.h[k], T.hl[k], T.hw[k]) : T.hw[k]) + .2)) continue; // already passed it, tail too
    if (Math.abs(lat) >= need + 1.2) continue;
    const o = T.ref[k], go = !!(o && o.path && o.path.length && (o.wait56 || 0) < .5);
    if (T.cls[k] === 4 && go) { if (Math.cos(T.h[k] - hu) < -.4) { best = k; bestA = ahead; oncoming = true; } continue; } // same way: follow at a gap
    if (T.cls[k] <= 1 && go) continue; // walking people steer for themselves
    if (Math.abs(lat) < need) { best = k; bestA = ahead; oncoming = false; }
  }
  if (best < 0) return 0;
  const look = Math.max(0, Math.min(bestA, leg));
  if (oncoming) return laneOk56(T, i, ux, uy, x, y, tx, ty, LANE56, look) ? LANE56 : laneOk56(T, i, ux, uy, x, y, tx, ty, LANE56 / 2, look) ? LANE56 / 2 : 0;
  const lat = (T.x[best] - x) * uy - (T.y[best] - y) * ux, ext = T.box[best] ? ext56(uy, -ux, T.h[best], T.hl[best], T.hw[best]) : T.hw[best], need = hw + ext + .35;
  const a = lat - need, b = lat + need, first = Math.abs(a) <= Math.abs(b) ? a : b, second = first === a ? b : a;
  if (Math.abs(first) <= 1.3 && laneOk56(T, i, ux, uy, x, y, tx, ty, first, look)) return first;
  if (Math.abs(second) <= 1.3 && laneOk56(T, i, ux, uy, x, y, tx, ty, second, look)) return second;
  return 0;
}
// Drive a.path on vehicle nav n at `speed` tiles/s: pure pursuit of a point 1.8 tiles ahead on the current leg (shifted by
// the lane offset), smooth turns (heading42), slower in turns, never pushing into anyone.
function drive56(a, dt, speed, n) {
  const T = t56(), i = idx56(T, a), p = a.path;
  a.moving = false;
  if (!p || !p.length) { a.wait56 = 0; a.lane56 = 0; a.stall56 = 0; return false; }
  if (a.pref56 !== p) { a.pref56 = p; a.wait56 = 0; a.stall56 = 0; a.best56 = 1e9; a.sx56 = a.x; a.sy56 = a.y; smooth56(T, n, p, a, true); if (!p.length) return false; }
  a.stall56 = (a.stall56 || 0) + dt; progress56(a);
  let tx = 0, ty = 0, ux = 0, uy = 0, ul = 0, along = 0;
  for (let g = 0; ; g++) { // current leg from (sx56, sy56) to p[0]; corners already passed are dropped
    if (!p.length || g > 3) return false;
    tx = p[0][0]; ty = p[0][1]; ux = tx - a.sx56; uy = ty - a.sy56; ul = Math.hypot(ux, uy);
    if (ul < .05) { a.sx56 = a.x; a.sy56 = a.y; ux = tx - a.x; uy = ty - a.y; ul = Math.hypot(ux, uy); }
    if (ul >= .05) { ux /= ul; uy /= ul; along = (a.x - a.sx56) * ux + (a.y - a.sy56) * uy; if (along < ul - .12) break; }
    a.sx56 = tx; a.sy56 = ty; p.shift();
  }
  const want = i >= 0 ? lane56(T, i, ux, uy, n, tx, ty, a.sx56, a.sy56) : 0, lane = a.lane56 || 0;
  a.lane56 = lane + Math.max(-dt * .9, Math.min(dt * .9, want - lane));
  const off = p.length === 1 && ul - along < 2.2 ? 0 : a.lane56, t = Math.min(ul, Math.max(0, along) + 1.8);
  const dx = a.sx56 + ux * t + uy * off - a.x, dy = a.sy56 + uy * t - ux * off - a.y, d = Math.hypot(dx, dy);
  if (d < .02) return false;
  const vx = dx / d, vy = dy / d, th = Math.atan2(vy, vx);
  const h0 = Number.isFinite(a.heading42) ? a.heading42 : th, dd = Math.atan2(Math.sin(th - h0), Math.cos(th - h0)), hn = h0 + Math.max(-dt * 2.6, Math.min(dt * 2.6, dd));
  const s = Math.min(d, speed * dt * Math.max(.25, Math.cos(Math.min(Math.abs(dd), 1.45)))), nx = a.x + vx * s, ny = a.y + vy * s;
  if (i >= 0) { const b = hit56(T, i, nx, ny, hn, .3, false); if (b >= 0) return blocked56(T, a, i, n, b, dt, vx, vy, speed, th); }
  a.x = nx; a.y = ny; a.heading42 = hn; a.moving = true; a.stride46 = (a.stride46 || 0) + s; a.wait56 = 0; a.blk56 = null; a.back56 = Math.max(0, (a.back56 || 0) - s * .5);
  if (i >= 0) { T.x[i] = nx; T.y[i] = ny; T.h[i] = hn; }
  if (a.stall56 > 3) stalled56(T, a, i, n, -1, true);
  return true;
}
function blocked56(T, a, i, n, b, dt, vx, vy, speed, th) {
  a.wait56 = (a.wait56 || 0) + dt;
  const o = T.ref[b], c = T.cls[b]; a.blk56 = o;
  if (c <= 1 && o) ask56(o, vx, vy, a.x, a.y); // people step out of the cart's way
  if (c === 4 && o && o.blk56 === a && b < i && a.wait56 > 1.2) { a.path.length = 0; a.wait56 = 0; a.lane56 = 0; return false; } // nose to nose: the later one turns back
  const still = c === 2 || c === 3 || !(o && o.moving), following = c === 4 && o && o.moving && Math.cos(T.h[b] - T.h[i]) > .5;
  if (still && a.wait56 > .8 && (a.back56 || 0) < 2) { // nosed up to something standing: back and turn (a three-point turn) to get round it
    const h0 = T.h[i], dd = Math.atan2(Math.sin(th - h0), Math.cos(th - h0)), s = speed * .45 * dt, bx = a.x - Math.cos(h0) * s, by = a.y - Math.sin(h0) * s;
    for (let k = 0; k < 2; k++) { const h = k ? h0 : h0 + Math.max(-dt * 1.4, Math.min(dt * 1.4, dd));
      if (boxFree56(T, bx, by, h, T.hl[i], T.hw[i]) && hit56(T, i, bx, by, h, .3, false) < 0) { a.x = bx; a.y = by; a.heading42 = h; T.x[i] = bx; T.y[i] = by; T.h[i] = h; a.back56 = (a.back56 || 0) + s; a.moving = true; a.stride46 = (a.stride46 || 0) + s; break; } }
  }
  if (following) { a.stall56 = Math.min(a.stall56, 2); return false; } // queueing behind a moving cart is not being stuck
  if (a.wait56 > 2.5) reroute56(T, a, i, n, b, true);
  return stalled56(T, a, i, n, b, true);
}

// ---- getting unstuck ----
// Breadth-first search on nav n from the mover to its goal with the blocker's footprint (grown by the mover's own width) closed.
function reroute56(T, a, i, n, b, veh) {
  if ((a.re56 || 0) > T.clock || T.budget <= 0 || !a.path.length) return false;
  a.re56 = T.clock + 2.5; T.budget--;
  const w = n.w, size = w * n.h, goal = a.path[a.path.length - 1], gi = Math.floor(goal[1]) * w + Math.floor(goal[0]);
  let si = Math.floor(a.y) * w + Math.floor(a.x);
  if (si < 0 || si >= size || !n.ok[si]) si = nearest12(n, a.x, a.y);
  if (si < 0 || gi < 0 || gi >= size || !n.ok[gi] || si === gi) return false;
  let B = T.bfs; if (!B || B.size !== size) B = T.bfs = {size, d: new Int32Array(size), prev: new Int32Array(size), q: new Int32Array(size), mark: new Int32Array(size), gen: 0};
  const gen = ++B.gen;
  if (b >= 0) { // close the blocker's cells
    const m = (veh && i >= 0 ? T.hw[i] : R56) + .3, R = T.hl[b] + m + 1, X0 = Math.max(0, Math.floor(T.x[b] - R)), X1 = Math.min(w - 1, Math.floor(T.x[b] + R)), Y0 = Math.max(0, Math.floor(T.y[b] - R)), Y1 = Math.min(n.h - 1, Math.floor(T.y[b] + R));
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const dd = T.box[b] ? boxDist56(x + .5 - T.x[b], y + .5 - T.y[b], T.h[b], T.hl[b], T.hw[b]) : Math.hypot(x + .5 - T.x[b], y + .5 - T.y[b]) - T.hw[b];
      if (dd < m) B.mark[y * w + x] = gen;
    }
    if (B.mark[gi] === gen) return false;
  }
  B.d.fill(-1); let end = 0; B.q[end++] = si; B.d[si] = 0; B.prev[si] = -1;
  for (let head = 0; head < end && B.d[gi] < 0; head++) {
    const k = B.q[head], kx = k % w;
    for (let e = 0; e < 4; e++) {
      const j = e === 0 ? (kx > 0 ? k - 1 : -1) : e === 1 ? (kx < w - 1 ? k + 1 : -1) : e === 2 ? k - w : k + w;
      if (j < 0 || j >= size || !n.ok[j] || B.d[j] >= 0 || (B.mark[j] === gen && j !== si)) continue;
      B.d[j] = B.d[k] + 1; B.prev[j] = k; B.q[end++] = j;
    }
  }
  if (B.d[gi] < 0 || B.d[gi] > 2 * (Math.abs(gi % w - si % w) + Math.abs(Math.floor(gi / w) - Math.floor(si / w))) + 30) return false; // no sensible detour
  const out = new Array(B.d[gi] + 1);
  for (let k = gi, m = B.d[gi]; k >= 0; k = B.prev[k], m--) out[m] = [k % w + .5, Math.floor(k / w) + .5];
  a.path = out; a.pref56 = out; a.sx56 = a.x; a.sy56 = a.y; a.wait56 = 0;
  T.shut = B; try { smooth56(T, n, out, a, veh); } finally { T.shut = null; }
  return true;
}
// Off-screen and stuck: skip ahead to the first point of the route where the mover fits.
function unstick56(T, a, i, n, veh) {
  if (i < 0 || onScreen56(a.x, a.y)) return false;
  const p = a.path;
  for (let k = 0; k < p.length; k++) {
    const x = p[k][0], y = p[k][1], h = k + 1 < p.length ? Math.atan2(p[k + 1][1] - y, p[k + 1][0] - x) : T.h[i];
    if (onScreen56(x, y)) continue;
    let ok = true;
    for (let j = 0; j < T.n && ok; j++) if (j !== i && depth56(T, i, x, y, h, j, veh ? .3 : 0) > 0) ok = false;
    if (!ok) continue;
    a.x = x; a.y = y; T.x[i] = x; T.y[i] = y; if (veh) { a.heading42 = h; T.h[i] = h; a.sx56 = x; a.sy56 = y; }
    p.splice(0, k + 1); a.wait56 = 0; return true;
  }
  return false;
}

// ---- easing apart people who overlap anyway ----
function nudge56(T, k, dx, dy) {
  const a = T.ref[k], nx = T.x[k] + dx, ny = T.y[k] + dy;
  if (!a || !free56(T, nav12(T.z), nx, ny)) return false;
  T.x[k] = nx; T.y[k] = ny; a.x = nx; a.y = ny; return true;
}
function separate56(T, dt) {
  const push = Math.min(.07, dt * 2.6);
  for (let i = 0; i < T.n; i++) {
    if (T.cls[i] > 1 || T.box[i] || !T.ref[i]) continue;
    const R = 2.4, x0 = cell56(T, T.x[i] - R, T.y[i] - R), x1 = cell56(T, T.x[i] + R, T.y[i] + R), c0 = x0 % T.cols, c1 = x1 % T.cols, r0 = (x0 - c0) / T.cols, r1 = (x1 - c1) / T.cols;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) for (let j = T.head[r * T.cols + c]; j >= 0; j = T.next[j]) {
      if (j === i) continue;
      const dx = T.x[i] - T.x[j], dy = T.y[i] - T.y[j];
      if (T.box[j]) { // inside a cart or a horse: step out through the nearest side
        const h = T.h[j], cs = Math.cos(h), sn = Math.sin(h), lx = dx * cs + dy * sn, ly = dy * cs - dx * sn, pen = T.hw[i] - .02 - boxDist56(dx, dy, h, T.hl[j], T.hw[j]);
        if (pen <= 0) continue;
        const qx = T.hl[j] - Math.abs(lx), qy = T.hw[j] - Math.abs(ly), m = Math.min(pen, push * 1.5);
        let ox, oy; if (qy <= qx) { const sy = ly >= 0 ? 1 : -1; ox = -sn * sy; oy = cs * sy; } else { const sx = lx >= 0 ? 1 : -1; ox = cs * sx; oy = sn * sx; }
        nudge56(T, i, ox * m, oy * m) || nudge56(T, i, -ox * m, -oy * m);
        continue;
      }
      const d = Math.hypot(dx, dy), need = T.hw[i] + T.hw[j] - .04;
      if (d >= need) continue;
      const mov = T.cls[j] <= 1 && !T.box[j] && T.ref[j];
      if (mov && j < i) continue; // each pair once
      const ux = d > 1e-4 ? dx / d : Math.cos(i * 2.4), uy = d > 1e-4 ? dy / d : Math.sin(i * 2.4), m = Math.min(need - d, push) * (mov ? .5 : 1);
      const k = nudge56(T, i, ux * m, uy * m) ? 1 : 2;
      if (mov) nudge56(T, j, -ux * m * k, -uy * m * k);
    }
  }
}

// ---- Shivaji and traffic ----
// Vehicles are solid to Shivaji (and to anything else asking physicalFree in this region); a horse adds its length.
function moverAt56(x, y, r) {
  const T = T56; if (!T || T.off || T.zone !== state.zone) return false;
  const m = r + (state.horse ? .3 : 0);
  for (let k = 0; k < T.nv; k++) { const j = T.veh[k]; if (boxDist56(x - T.x[j], y - T.y[j], T.h[j], T.hl[j], T.hw[j]) < m) return true; }
  return false;
}
// True when a segment is blocked only by moving traffic, so a tapped route waits (up to 4 s) instead of being cancelled.
function trafficOnly56(z, x0, y0, x1, y1) {
  const T = T56; if (!T || T.zone !== state.zone) return false;
  if (T.clock - (T.pwAt || 0) > .25) T.pw = 0;
  T.pw += T.clock - (T.pwAt || 0); T.pwAt = T.clock; if (T.pw > 4) return false;
  T.off = true; try { return segment16(z, x0, y0, x1, y1); } finally { T.off = false; }
}
