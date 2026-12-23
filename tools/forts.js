// In-page fort climb audit (run by tools/playtest.py). For every fort map, starting at the foot of the fort approach
// (or the spawn where a fort has no approach), flood the map with the game's own movement rules and report what
// cannot be reached:
//   walk  = WASD / joystick / mounted rule: physicalFree at every 0.12-tile sample of a step (what segment16 checks)
//   nav   = tap-to-move rule: nav12 grid + floodAgents12 (what route() and NPCs use)
// Targets: the approach stair walked from bottom to top, both sides of every gateway, every quest/exit point
// (landmarks, people, story actors, fort-op sites, fortField, fortClaim, banner sites, room doors) and the highest
// walkable terrace. Returns {forts, checked, fails: ['zone: what']}.
(() => {
  const res = {forts: [], checked: 0, fails: []};
  const zones = new Set([...Object.keys(fortProfiles31), ...Object.keys(typeof FORT_OPS === 'object' ? FORT_OPS : {}), ...Object.keys(typeof MIL9 === 'object' ? MIL9 : {}),
    ...Object.values({...FORT_SITES, ...FORT_FIELD, ...FORT_CLAIM}).map(o => o.z)]);
  const seg = (z, x, y, tx, ty) => { const n = Math.max(1, Math.ceil(Math.hypot(tx - x, ty - y) / .12)); for (let i = 0; i <= n; i++) if (!physicalFree(z, x + (tx - x) * i / n, y + (ty - y) * i / n)) return false; return true; };
  for (const id of zones) {
    const z = ZONES[id]; if (!z || z.indoor || !z.width) continue;
    const w = z.width, h = z.height, fail = m => res.fails.push(id + ': ' + m), a = z._approach44;
    navCache12.delete(z); reachable16.delete(z);
    const entry = a ? a.points.at(-1) : z.spawn;
    // walk flood (8 directions, every step sampled like segment16)
    const free = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) free[y * w + x] = physicalFree(z, x + .5, y + .5) ? 1 : 0;
    const walk = new Int8Array(w * h); let s0 = -1, best = 1e9;
    for (let y = Math.max(0, Math.floor(entry[1]) - 3); y <= Math.min(h - 1, Math.floor(entry[1]) + 3); y++) for (let x = Math.max(0, Math.floor(entry[0]) - 3); x <= Math.min(w - 1, Math.floor(entry[0]) + 3); x++) {
      const d = Math.hypot(x + .5 - entry[0], y + .5 - entry[1]); if (free[y * w + x] && d < best) { best = d; s0 = y * w + x; } }
    if (s0 < 0) { fail('no walkable tile at the fort entry ' + entry.map(v => v.toFixed(1))); continue; }
    const q = [s0]; walk[s0] = 1;
    for (let i = 0; i < q.length; i++) { const k = q[i], x = k % w, y = (k - x) / w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = x + dx, ny = y + dy, j = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || walk[j] || !free[j] || !seg(z, x + .5, y + .5, nx + .5, ny + .5)) continue; walk[j] = 1; q.push(j); } }
    // nav flood (tap-to-move)
    const n = nav12(z), nf = floodAgents12(n, nearest12(n, entry[0], entry[1]));
    const near = (x, y, r, ok) => { for (let yy = Math.floor(y - r); yy <= Math.floor(y + r); yy++) for (let xx = Math.floor(x - r); xx <= Math.floor(x + r); xx++)
      if (xx >= 0 && yy >= 0 && xx < w && yy < h && Math.hypot(xx + .5 - x, yy + .5 - y) <= r && ok(yy * w + xx)) return true; return false; };
    const walkOk = (x, y, r = 1.5) => near(x, y, r, k => walk[k]), navOk = (x, y, r = 1.5) => n.w === w && near(x, y, r, k => nf.d[k] >= 0);
    const pts = [];
    const add = (name, x, y) => { if (Number.isFinite(x) && Number.isFinite(y)) pts.push([name, x, y]); };
    // the approach stair, walked tread by tread from the foot to the gate
    if (a) { let prev = null, stuck = null;
      for (let t = a.len; t >= 0; t -= .2) { const [x, y] = pathPoint44(a, Math.max(0, t)); if (prev && !seg(z, prev[0], prev[1], x, y)) { stuck = [x, y]; break; } prev = [x, y]; }
      res.checked++; if (stuck) fail(a.pattern + ' approach stair blocked at ' + stuck.map(v => v.toFixed(1)).join(',')); }
    for (const g of (typeof fortGates31 === 'object' && fortGates31[id]) || []) { const yc = g.y + g.len / 2;
      add(g.name + ' (outside)', g.x + .5 + 1.6 * g.side, yc); add(g.name + ' (inside)', g.x + .5 - 1.6 * g.side, yc); }
    add('spawn', ...z.spawn);
    for (const l of z.landmarks) add(l.name || l.id, l.x, l.y);
    for (const p of z.npcs) add(p[1] || p[0], p[2], p[3]);
    for (const c of Object.values(STORY_BY_ID)) if (c.z === id) for (const p of c.actors) add('story ' + (p[1] || p[0]), p[2], p[3]);
    for (const o of Object.values({...STORY_OBJECTS, ...FORT_SITES, ...FORT_FIELD, ...FORT_CLAIM})) if (o.z === id) add(o.type + ' ' + (o.name || o.id), o.x, o.y);
    for (const r of Object.values(ROOMS)) if (r.outer === id) add('door ' + (r.name || r.id), ...r.door);
    if (MIL9[id]) { add('fort command flag', 21.5, 14.5); }
    for (const [name, x, y] of pts) { res.checked++;
      const wk = walkOk(x, y), nv = navOk(x, y);
      if (!wk || !nv) fail(name + ' @' + x.toFixed(1) + ',' + y.toFixed(1) + ' unreachable by ' + [!wk && 'walking', !nv && 'tap-to-move'].filter(Boolean).join(' and ')); }
    // highest walkable terrace
    if (typeof relief31 === 'function' && hillNear31(z)) { let top = -1, got = -1;
      for (let k = 0; k < w * h; k++) if (free[k]) { const x = k % w, y = (k - x) / w, v = relief31(z, x + .5, y + .5); if (v > top) top = v; if (walk[k] && v > got) got = v; }
      res.checked++; if (got < top - 6) fail('highest terrace (' + top.toFixed(0) + ' px) unreachable, best ' + got.toFixed(0)); }
    res.forts.push(id);
  }
  return JSON.stringify(res);
})()
