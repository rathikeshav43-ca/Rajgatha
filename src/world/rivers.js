// World river network (Phase 2). Replaces the per-cell meanders of runtime/530, which started and stopped
// 7 tiles inside every cell. Rivers here are drawn in WORLD tile coordinates across cells, so they are continuous.
// Rule: every river starts at a spring pond and ends in the sea, in another river, or in a lake.
// Road tiles, cell ports, buildings and walls stay dry, so every road crossing becomes a bridge (world/terrain.js).
// Coordinates: X = col*128 + localX, Y = row*80 + localY (W25 × H25 cells). Hub cores sit in each cell's top-left
// corner, so routes through hub cells keep to their lower/right part.

const RIVERS45 = [
  // id, path [X,Y]..., start width, end width, end: 'sea' | 'lake' | 'merge', delta fan
  // ---- West-flowing Konkan rivers: Sahyadri crest → Arabian Sea through the delta cells ----
  {id: 'kundalika', pts: [[474, 510], [438, 524], [404, 530], [356, 522], [316, 520], [256, 525]], w0: 1.6, w1: 3, end: 'sea', fan: true},
  {id: 'savitri',   pts: [[464, 755], [432, 762], [404, 765], [360, 758], [326, 760], [256, 758]], w0: 1.6, w1: 3.2, end: 'sea', fan: true},
  {id: 'vashishti', pts: [[542, 910], [490, 922], [444, 930], [380, 926], [316, 925], [256, 922]], w0: 1.6, w1: 3.2, end: 'sea', fan: true},
  {id: 'shastri',   pts: [[552, 1080], [490, 1072], [434, 1070], [370, 1078], [316, 1080], [256, 1078]], w0: 1.6, w1: 3, end: 'sea', fan: true},
  // ---- East-flowing Deccan rivers ----
  {id: 'godavari', pts: [[612, 290], [700, 300], [832, 295], [960, 300], [1036, 314], [1104, 312], [1216, 295], [1334, 286]], w0: 1.8, w1: 4, end: 'lake'},
  {id: 'krishna',  pts: [[582, 855], [700, 860], [832, 855], [966, 870], [1084, 910], [1212, 920], [1334, 924]], w0: 1.8, w1: 4.2, end: 'lake'},
  {id: 'bhima',    pts: [[612, 460], [622, 500], [646, 548], [702, 554], [770, 546], [810, 540], [936, 600], [976, 680], [1074, 770], [1084, 840], [1084, 906]], w0: 1.6, w1: 3.2, end: 'merge'},
  {id: 'nira',     pts: [[700, 690], [760, 688], [828, 680], [900, 682], [972, 680]], w0: 1.4, w1: 2.2, end: 'merge'},
  {id: 'yamuna',   pts: [[936, 40], [1010, 52], [1088, 60], [1222, 62], [1290, 88], [1334, 108]], w0: 2.4, w1: 4, end: 'lake'},
];

function riverCells45() {
  const at = new Map(); for (const m of Object.values(meta25)) at.set(m.c + ',' + m.r, m);
  return (X, Y) => at.get(Math.floor(X / W25) + ',' + Math.floor(Y / H25));
}

// Catmull-Rom through the control points, plus a gentle meander, sampled every 0.4 tiles.
function riverLine45(r) {
  const P = r.pts, out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const n = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / .4);
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(P[P.length - 1].slice());
  // meander: offset perpendicular to the flow, strongest mid-river, zero at both ends (so merges and mouths line up)
  const seed = r.id.length * 97;
  return out.map((p, i) => {
    const a = out[Math.max(0, i - 3)], b = out[Math.min(out.length - 1, i + 3)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const s = i / (out.length - 1), env = Math.sin(Math.PI * s), m = (noiseField22(i * .018 + seed, seed * .3) - .5) * 9 * env;
    return [p[0] - dy / L * m, p[1] + dx / L * m, s];
  });
}

// Steer a river around towns: where the channel would hit a building, wall or quest point, shift it sideways
// (smallest clear shift, up to 22 tiles), spread that shift ±12 tiles along the river and smooth it, so the river
// bends early and gently like a real one skirting a settlement. The two end points never move.
// Settlement lots (runtime/390 plan33) get their buildings after the rivers are carved, so they are kept dry too —
// otherwise a workshop founded later on a vacant lot stands in the river (found by the plot audit, platform/45-plots.js).
const lots45 = id => (typeof plan33 !== 'undefined' && plan33[id]?.lots || []).map(l => l.r).filter(Boolean);
function routeAround45(line, r, cellAt) {
  const prot = new Map(), protOf = m => { if (!prot.has(m.id)) prot.set(m.id, [...(protected10(m.id, ZONES[m.id]) || [])]); return prot.get(m.id); };
  const lots = new Map(), lotsOf = m => { if (!lots.has(m.id)) lots.set(m.id, lots45(m.id)); return lots.get(m.id); };
  const hit = (X, Y, rad) => {
    const m = cellAt(X, Y); if (!m || m.sea) return false; const z = ZONES[m.id]; if (!z?.world25) return false;
    const x = X - m.c * W25, y = Y - m.r * H25, inR = b => x > b[0] - rad && x < b[0] + b[2] + rad && y > b[1] - rad && y < b[1] + b[3] + rad;
    return z.buildings.some(inR) || z.walls.some(inR) || lotsOf(m).some(inR) || protOf(m).some(p => Math.hypot(x - p[0], y - p[1]) < rad + 1.2);
  };
  const N = line.length, need = new Float32Array(N), nx = new Float32Array(N), ny = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = line[Math.max(0, i - 3)], b = line[Math.min(N - 1, i + 3)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    nx[i] = -dy / L; ny[i] = dx / L;
    if (i < 3 || i > N - 4) continue;
    const rad = (r.w0 + (r.w1 - r.w0) * line[i][2]) / 2 + .6, [X, Y] = line[i];
    if (!hit(X, Y, rad)) continue;
    for (let d = 1; d <= 22; d++) { if (!hit(X + nx[i] * d, Y + ny[i] * d, rad)) { need[i] = d; break; } if (!hit(X - nx[i] * d, Y - ny[i] * d, rad)) { need[i] = -d; break; } }
  }
  const W = 30, spread = new Float32Array(N); // 30 samples = 12 tiles
  for (let i = 0; i < N; i++) if (need[i]) for (let j = Math.max(0, i - W); j <= Math.min(N - 1, i + W); j++) {
    const v = need[i] * (1 - Math.abs(i - j) / (W + 1)); if (Math.abs(v) > Math.abs(spread[j])) spread[j] = v; }
  const out = [];
  for (let i = 0; i < N; i++) {
    let sum = 0, wsum = 0; for (let j = Math.max(0, i - 12); j <= Math.min(N - 1, i + 12); j++) { const w = 13 - Math.abs(i - j); sum += spread[j] * w; wsum += w; }
    const env = Math.min(1, i / 8, (N - 1 - i) / 8), off = (Math.abs(need[i]) > Math.abs(sum / wsum) ? need[i] : sum / wsum) * env;
    out.push([line[i][0] + nx[i] * off, line[i][1] + ny[i] * off, line[i][2]]);
  }
  return out;
}
const pathCache45 = new Map();
function riverPath45(r) { if (!pathCache45.has(r.id)) pathCache45.set(r.id, routeAround45(riverLine45(r), r, riverCells45())); return pathCache45.get(r.id); }

function buildRivers45() {
  const cellAt = riverCells45(), byZone = new Map(), stats = {tiles: 0, dryRoad: 0, dryOther: 0};
  const put = (X, Y) => {
    const m = cellAt(X, Y); if (!m || m.sea || m.island) return;
    const z = ZONES[m.id]; if (!z?.world25) return;
    const x = Math.floor(X - m.c * W25), y = Math.floor(Y - m.r * H25);
    if (x < 0 || y < 0 || x >= z.width || y >= z.height) return;
    let set = byZone.get(z); if (!set) byZone.set(z, set = {m, tiles: new Set()});
    set.tiles.add(y * z.width + x);
  };
  const disc = (X, Y, rad) => { for (let yy = Math.floor(Y - rad); yy <= Math.ceil(Y + rad); yy++) for (let xx = Math.floor(X - rad); xx <= Math.ceil(X + rad); xx++) if (Math.hypot(xx + .5 - X, yy + .5 - Y) <= rad) put(xx, yy); };
  const pond = (X, Y, rx, ry, seed) => { for (let yy = Math.floor(Y - ry - 1); yy <= Y + ry + 1; yy++) for (let xx = Math.floor(X - rx - 1); xx <= X + rx + 1; xx++) {
    const v = ((xx + .5 - X) / rx) ** 2 + ((yy + .5 - Y) / ry) ** 2; if (v < .88 + .2 * noise17(xx + seed, yy)) put(xx, yy); } };

  for (const r of RIVERS45) {
    const line = riverPath45(r);
    for (const [X, Y, s] of line) disc(X, Y, (r.w0 + (r.w1 - r.w0) * s) / 2);
    const [sx, sy] = r.pts[0]; pond(sx, sy, 4.2, 3.2, r.id.length);                          // spring pond at the source
    const [ex, ey] = r.pts[r.pts.length - 1];
    if (r.end === 'lake') pond(ex, ey, 9, 6.5, r.id.length * 3);                               // terminal lake
    if (r.end === 'sea') for (let X = ex; X >= ex - 2; X--) disc(X, ey, r.w1 / 2 + .5);          // reach the shoreline
    if (r.fan) for (const off of [-11, 11]) {                                                  // delta: two side channels to the sea
      const bx = ex + 58, by = ey; let px = bx, py = by;
      for (let t = 0; t <= 1; t += .01) { const X = bx + (ex - 1 - bx) * t, Y = by + off * Math.sin(t * Math.PI / 2) + Math.sin(t * 9) * 1.2; disc(X, Y, 1.1 + t * .5); px = X; py = Y; }
      disc(px - 1, py, 1.4);
    }
  }

  // Commit per zone: keep roads, ports, buildings and walls dry; merge rows into rectangles (as runtime/530 does).
  for (const [z, {m, tiles}] of byZone) {
    const w = z.width, ports = (m.ports || []).map(p => p.p), prot = protected10(m.id, z) || [], lots = lots45(m.id), rows = new Map();
    for (const k of tiles) {
      const x = k % w, y = Math.floor(k / w), cx = x + .5, cy = y + .5;
      if (roadAt14(z, cx, cy)) { stats.dryRoad++; continue; }
      if (ports.some(p => Math.hypot(cx - p[0], cy - p[1]) < 1.6) || [...z.buildings, ...z.walls, ...lots].some(r => boxHas(cx, cy, r)) ||
        prot.some(p => Math.hypot(cx - p[0], cy - p[1]) < 1.2) || z.water.some(r => boxHas(cx, cy, r))) { stats.dryOther++; continue; }
      if (!rows.has(y)) rows.set(y, []); rows.get(y).push(x); stats.tiles++;
    }
    const merged = [];
    for (const [y, xs] of rows) { xs.sort((a, b) => a - b); let a = xs[0], b = a; for (const x of xs.slice(1)) { if (x === b + 1) b = x; else { merged.push([a, y, b - a + 1, 1]); a = b = x; } } merged.push([a, y, b - a + 1, 1]); }
    if (!merged.length) continue;
    z.water.push(...merged); z.river21 = [...(z.river21 || []), ...merged];
    z.trees = z.trees.filter(([x, y]) => !merged.some(b => boxHas(x, y, b)));
    // banks for reeds (decor43) and the 'has a river' test (world/terrain.js)
    const wd = waterData43.get(z) || {merged: [], banks: []}; wd.merged = [...(wd.merged || []), ...merged];
    for (const b of merged) for (const [x, y] of [[b[0] - 1, b[1]], [b[0] + b[2], b[1]]]) if (x >= 0 && x < w) wd.banks.push([x, y]);
    waterData43.set(z, wd); z.rivers45 = true;
    navCache12.delete(z); reachable16.delete(z); natureCache21.delete(z); fpCache17.delete(z); decorCache43.delete(z);
  }
  return stats;
}
const riverStats45 = buildRivers45();
