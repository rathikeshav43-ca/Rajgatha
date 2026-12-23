// In-page traffic audit (tools/playtest.py): returns a function sim(zone, seconds, minute) that puts Shivaji in a region,
// steps update(1/60) and reports movers (walkers, escorts, patrols, bullock carts, the caravan, horse carts, palanquins)
// whose footprints keep overlapping each other or Shivaji (> 0.3 s), that stop making progress along their route
// (stuck > 8 s while not resting), or that stand inside a building, wall or water. Footprints: people are circles,
// vehicles are oriented rectangles from dims42 (metres / M42) and heading42.
(() => {
  const ids = new WeakMap(); let next = 1;
  const idOf = a => { let i = ids.get(a); if (!i) ids.set(a, i = next++); return i; };
  const RECT = {bullockCart: 1, horseCart48: 1, palanquin48: 1, horse: 1};
  const shape = (a, kind, src) => {
    if (RECT[kind]) { const d = dims42[kind]; return {a, src, kind, x: a.x, y: a.y, rect: true, hl: d[0] / M42 / 2, hw: d[1] / M42 / 2, h: Number(a.heading42) || 0}; }
    return {a, src, kind, x: a.x, y: a.y, r: kind === 'cavalry' ? .45 : .25};
  };
  function movers() {
    const out = [], z = state.zone;
    if (typeof civilians30 !== 'undefined' && civilianZone30 === z) for (const a of civilians30) out.push(shape(a, 'person', 'walker'));
    if (agents12.zone === z) {
      for (const a of agents12.followers) out.push(shape(a, a.kind === 'cavalry' ? 'cavalry' : 'person', 'escort'));
      for (const a of agents12.patrols) out.push(shape(a, 'person', 'patrol'));
      for (const a of agents12.locals) out.push(shape(a, 'bullockCart', 'caravan'));
    }
    if (typeof carts35 !== 'undefined' && cartZone35 === z) for (const c of carts35) out.push(shape(c, 'bullockCart', 'cart'));
    for (const a of (civilVehicles48[z] || [])) out.push(shape(a, a.kind, a.kind === 'palanquin48' ? 'palanquin' : 'horsecart'));
    return out;
  }
  // separating-axis overlap depth between two footprints (circle/rect); > 0 means they overlap by that many tiles
  const axes = s => { const c = Math.cos(s.h), n = Math.sin(s.h); return [[c, n], [-n, c]]; };
  const proj = (s, ax) => { const p = s.x * ax[0] + s.y * ax[1]; if (!s.rect) return [p - s.r, p + s.r];
    const c = Math.cos(s.h), n = Math.sin(s.h), e = s.hl * Math.abs(c * ax[0] + n * ax[1]) + s.hw * Math.abs(-n * ax[0] + c * ax[1]); return [p - e, p + e]; };
  function depth(A, B) {
    if (!A.rect && !B.rect) return A.r + B.r - Math.hypot(A.x - B.x, A.y - B.y);
    let list = [...(A.rect ? axes(A) : []), ...(B.rect ? axes(B) : [])], best = Infinity;
    const R = A.rect ? B : A, Q = A.rect ? A : B;
    if (!R.rect) { // circle vs rect: also the axis from the rect's closest point to the circle
      const c = Math.cos(Q.h), n = Math.sin(Q.h), dx = R.x - Q.x, dy = R.y - Q.y, u = Math.max(-Q.hl, Math.min(Q.hl, dx * c + dy * n)), v = Math.max(-Q.hw, Math.min(Q.hw, -dx * n + dy * c));
      const px = Q.x + u * c - v * n, py = Q.y + u * n + v * c, d = Math.hypot(R.x - px, R.y - py); if (d > 1e-6) list.push([(R.x - px) / d, (R.y - py) / d]);
    }
    for (const ax of list) { const a = proj(A, ax), b = proj(B, ax), o = Math.min(a[1], b[1]) - Math.max(a[0], b[0]); if (o < best) best = o; }
    return best;
  }
  function inSolid(s) {
    const z = zone(), pts = s.rect ? [[0, 0], [s.hl * .8, 0], [-s.hl * .8, 0]].map(([u, v]) => [s.x + u * Math.cos(s.h), s.y + u * Math.sin(s.h)]) : [[s.x, s.y]];
    return pts.some(([x, y]) => [...z.buildings, ...z.walls, ...z.water].some(r => x > r[0] + .05 && x < r[0] + r[2] - .05 && y > r[1] + .05 && y < r[1] + r[3] - .05));
  }
  const resting = s => s.a.wait > 0 || !(s.a.path && s.a.path.length) || (s.src === 'escort') || (s.src === 'patrol');
  function sim(zid, seconds, minute) {
    try { if (typeof Cine50 !== 'undefined' && Cine50.playing) Cine50.stop?.(); } catch (e) {}
    while (modal) close();
    state.q = Math.max(state.q, STORY_BY_ID.raigad.qIndex);
    if (!sim.day) { sim.day = 1; try { simDay37(); } catch (e) {} } // one simulated day so workshops run and bullock carts appear
    enterRegion(zid, ...ZONES[zid].spawn); while (modal) close();
    if (minute != null) state.minute = minute;
    const res = {zone: zid, seconds, movers: {}, overlaps: 0, player: 0, stuck: 0, solid: 0, worst: [], touchMax: 0};
    const pairT = new Map(), seen = new Set(), track = new Map(), dt = 1 / 60, me = {x: state.x, y: state.y, r: .3, kind: 'player'};
    for (let f = 0; f < seconds * 60; f++) {
      update(dt); while (modal) close();
      const list = movers(); me.x = state.x; me.y = state.y;
      if (f === 0 || f % 600 === 0) for (const s of list) res.movers[s.src] = Math.max(res.movers[s.src] || 0, list.filter(o => o.src === s.src).length);
      const live = new Set();
      for (let i = 0; i < list.length; i++) {
        const A = list[i];
        for (let j = i + 1; j < list.length; j++) {
          const B = list[j]; if (Math.abs(A.x - B.x) > 5 || Math.abs(A.y - B.y) > 5) continue;
          if (depth(A, B) > .06) { const k = idOf(A.a) + ':' + idOf(B.a); live.add(k); const t = (pairT.get(k) || 0) + dt; pairT.set(k, t); res.touchMax = Math.max(res.touchMax, t);
            if (t > .3 && !seen.has(k)) { seen.add(k); res.overlaps++; if (res.worst.length < 6) res.worst.push(A.src + '×' + B.src + ' @' + A.x.toFixed(1) + ',' + A.y.toFixed(1)); } }
        }
        if (A.src !== 'escort' && depth(A, me) > .06) { const k = 'P:' + idOf(A.a); live.add(k); const t = (pairT.get(k) || 0) + dt; pairT.set(k, t);
          if (t > .3 && !seen.has(k)) { seen.add(k); res.player++; if (res.worst.length < 6) res.worst.push(A.src + '×Shivaji'); } }
        if (f % 30 === 0 && inSolid(A) && !seen.has('S:' + idOf(A.a))) { seen.add('S:' + idOf(A.a)); res.solid++; if (res.worst.length < 6) res.worst.push(A.src + ' in solid @' + A.x.toFixed(1) + ',' + A.y.toFixed(1)); }
        // stuck: has somewhere to go, is not resting, and has moved < 0.4 tiles in the last 8 s
        let t = track.get(A.a); if (!t) track.set(A.a, t = {x: A.x, y: A.y, since: 0});
        if (resting(A) || Math.hypot(A.x - t.x, A.y - t.y) > .4) { t.x = A.x; t.y = A.y; t.since = 0; }
        else if ((t.since += dt) > 8 && !seen.has('T:' + idOf(A.a))) { seen.add('T:' + idOf(A.a)); res.stuck++; if (res.worst.length < 6) res.worst.push(A.src + ' stuck @' + A.x.toFixed(1) + ',' + A.y.toFixed(1)); }
      }
      for (const k of pairT.keys()) if (!live.has(k)) pairT.delete(k);
    }
    res.touchMax = +res.touchMax.toFixed(2);
    return res;
  }
  return sim;
})()
