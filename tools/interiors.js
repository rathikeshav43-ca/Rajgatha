// In-page audit of interiors, caves and mines (run by tools/playtest.py). For every ROOMS zone:
//  · every landmark and person can be reached from the room's spawn (within 1.7 tiles of a walkable cell), and so
//    can the entrance outside (the door, from the outer region's spawn);
//  · furniture (runtime/560 LAYOUT46): no two standing pieces overlap, no piece stands in a wall or partition or on a
//    landmark or person, and nothing leaves the room;
//  · underground (runtime/600 cave49 / platform/75-underground.js): every prop stands on open floor.
(() => {
  const out = {rooms: 0, caves: 0, issues: []}, bad = (id, why) => out.issues.length < 60 && out.issues.push(id + ': ' + why);
  const hit = (a, b, e = .02) => a[0] < b[0] + b[2] - e && a[0] + a[2] > b[0] + e && a[1] < b[1] + b[3] - e && a[1] + a[3] > b[1] + e;
  const reach = (z) => { navCache12.delete(z); reachable16.delete(z); const n = nav12(z), f = floodAgents12(n, nearest12(n, ...z.spawn)), cells = [];
    for (let j = 0; j < n.ok.length; j++) if (f.d[j] >= 0) cells.push(point12(n, j));
    return (x, y) => cells.some(([cx, cy]) => Math.hypot(cx - x, cy - y) < 1.7); };
  for (const [id, r] of Object.entries(ROOMS)) {
    const z = ZONES[id]; if (!z) { bad(id, 'room has no zone'); continue; }
    const ok = reach(z);
    for (const l of z.landmarks) if (!ok(l.x, l.y)) bad(id, 'unreachable ' + l.id);
    for (const n of z.npcs || []) if (!ok(n[2], n[3])) bad(id, 'unreachable person ' + n[0]);
    const O = ZONES[r.outer]; if (O && r.door) { const okO = reach(O); if (!okO(r.door[0], r.door[1])) bad(id, 'door unreachable outside in ' + r.outer); }
    if (z.room46) {
      out.rooms++;
      const items = z.room46.items.filter(i => !FLOOR46[i[4]]), pts = [...z.landmarks.map(l => [l.x, l.y, l.id]), ...(z.npcs || []).map(n => [n[2], n[3], n[0]])];
      for (let i = 0; i < items.length; i++) {
        const a = items[i];
        if (a[0] < 7.99 || a[1] < 6.99 || a[0] + a[2] > 24.01 || a[1] + a[3] > 21.01) bad(id, a[4] + ' leaves the room');
        for (let j = i + 1; j < items.length; j++) if (hit(a, items[j]) && ![a[4], items[j][4]].some(k => ['canopy', 'dais', 'dais2'].includes(k))) bad(id, a[4] + ' overlaps ' + items[j][4] + ' at ' + a[0] + ',' + a[1]);
        for (const w of z.walls) if (hit(a, w)) bad(id, a[4] + ' in a wall at ' + a[0] + ',' + a[1]);
        for (const [x, y, pid] of pts) if (x > a[0] - .25 && x < a[0] + a[2] + .25 && y > a[1] - .25 && y < a[1] + a[3] + .25) bad(id, a[4] + ' stands on ' + pid);
      }
    }
    if (z.cave49) {
      out.caves++;
      for (const p of z.cave49.props || []) if (!p.wall && !z.cave49.mask[Math.floor(p.y) * z.width + Math.floor(p.x)]) bad(id, 'prop ' + p.kind + ' in rock at ' + p.x.toFixed(1) + ',' + p.y.toFixed(1));
    }
  }
  // the mines: every site is placed, and working an ore face yields its item (no cave-in or ambush for this check)
  out.sites = typeof PLACED75 === 'object' ? Object.keys(PLACED75).length : 0;
  const f = ZONES.under75_loha?.landmarks.find(l => l.type === 'under75face');
  if (f) {
    const keep = {zone: state.zone, x: state.x, y: state.y, st: state.stamina, ore: count('ironOre'), r: Math.random};
    state.zone = 'under75_loha'; state.x = f.x; state.y = f.y + .5; state.stamina = 100; Math.random = () => .99;
    try { dig75(f.id); } finally { Math.random = keep.r; }
    out.mineOk = count('ironOre') > keep.ore && state.stamina === 80;
    delete under75().dug[f.id.slice(12)]; state.items.ironOre = keep.ore; Object.assign(state, {zone: keep.zone, x: keep.x, y: keep.y, stamina: keep.st});
  }
  return JSON.stringify(out);
})()
