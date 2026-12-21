// In-page audit (run via tools/audit.py): with solid scenery OFF vs ON, which quest/exit points stop being reachable?
(() => {
  const res = {zones: 0, points: 0, lost: [], spawnBlocked: [], solids: 0};
  const check = (z) => { navCache12.delete(z); reachable16.delete(z); const n = nav12(z), s = z.spawn || [5, 5], f = floodAgents12(n, nearest12(n, s[0], s[1])); return (x, y) => { const k = nearest12(n, x, y); return k != null && f.d[k] >= 0; }; };
  for (const [id, z] of Object.entries(ZONES)) {
    if (z.indoor || !z.width) continue;
    const pts = (protected10(id, z) || []).filter(p => Number.isFinite(p[0]));
    globalThis.rgSolidOff = true; const before = check(z); const okBefore = pts.map(p => before(p[0], p[1]));
    globalThis.rgSolidOff = false; const after = check(z);
    res.zones++; res.points += pts.length;
    pts.forEach((p, i) => { if (okBefore[i] && !after(p[0], p[1])) res.lost.push(id + '@' + p[0].toFixed(1) + ',' + p[1].toFixed(1)); });
    if (z.spawn && !physicalFree(z, z.spawn[0], z.spawn[1]) && (globalThis.rgSolidOff = true, physicalFree(z, z.spawn[0], z.spawn[1]))) res.spawnBlocked.push(id);
    globalThis.rgSolidOff = false;
  }
  return JSON.stringify(res);
})()
