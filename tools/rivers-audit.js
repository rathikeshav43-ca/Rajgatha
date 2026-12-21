// In-page: walk every river centre line; a sample that is neither water nor a road (bridge) is a break.
(() => {
  const at = new Map(); for (const m of Object.values(meta25)) at.set(m.c + ',' + m.r, m);
  const out = {};
  for (const r of RIVERS45) {
    let breaks = 0, n = 0, where = [];
    for (const [X, Y] of riverPath45(r)) {
      const m = at.get(Math.floor(X / W25) + ',' + Math.floor(Y / H25)); if (!m || m.sea) continue;
      const z = ZONES[m.id], x = X - m.c * W25, y = Y - m.r * H25; n++;
      if (!waterAt45(z, x, y) && !roadAt14(z, Math.floor(x) + .5, Math.floor(y) + .5)) { breaks++; if (where.length < 3) where.push(m.id + '@' + x.toFixed(0) + ',' + y.toFixed(0)); }
    }
    out[r.id] = breaks + '/' + n + (where.length ? ' ' + where.join(' ') : '');
  }
  return JSON.stringify(out);
})()
