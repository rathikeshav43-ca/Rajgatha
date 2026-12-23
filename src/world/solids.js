// Solid scenery (Phase 2). Trees, rocks, boulders, wells, carts, cannons, tents and big animals block movement.
// Grass, ferns and reeds are passable; thorn scrub and reeds slow you down.
// Hooks (all guarded with globalThis so boot code never sees a half-built module):
//   physicalFree (boot/data.js) + freeLocal25 (runtime/280)  → rgSolid(z,x,y)      collision for player & animals
//   fastNav33 (runtime/390)                                   → rgStamp(ok,w,h,z)  tap-to-walk and NPC pathfinding
//   update (runtime/030)                                      → rgSlow(z,x,y)      speed factor
//   renderOcclusion47 (runtime/580)                           → rgCover(z,x,y)     draw the player's silhouette when hidden
// Never solid: anything on a road, or within reach of a quest/exit point (so no route can ever be blocked).
// Cliffs: on hill forts the ground rises steeply (relief31) and is painted as a rock face. Those steep tiles are
// impassable except along roads and fort stairways, and everything that stood on them is moved to flat ground
// (otherwise people, wells, flags and posts appear to float halfway up the cliff).

const SOLID45 = { // collision radius in tiles (trunk or footprint, not canopy)
  tree: .38, banyan: .62, palm: .26, teak43: .36, neem43: .38, babul43: .30, palash43: .32, mango43: .45, bamboo43: .42,
  coconut43: .26, tamarind43: .50, peepal43: .45, mahua43: .42, mangrove45: .50, shola45: .36,
  rock43: .34, boulder45: .72, euphorbia45: .30, well: .85, cart: .60, cart35: .70, bullockCart: .75, pots: .28,
  cannon28: .62, elephant28: 1.0, tent24: 1.15, tank45: 1.6, tank45s: 1.0, cistern45: 1.0,
};
const SLOW45 = {thorn43: .55, reeds43: .7, scrub: .8, fern45: .9}; // speed multipliers inside the plant
const TALL45 = 2.2; // objects at least this tall can hide the player

const solidIndex45 = new WeakMap(), building45 = new Set(), CELL45 = 2;
function solidList45(z) {
  let ix = solidIndex45.get(z); if (ix) return ix;
  if (building45.has(z)) return null; // nature21 asks physicalFree while it is being generated
  building45.add(z);
  try {
    const id = Object.keys(ZONES).find(k => ZONES[k] === z), prot = (id && protected10(id, z)) || [];
    const solid = [], slow = [], grid = new Map();
    const blocked = (x, y, r) => roadAt14(z, x, y) || roadAt14(z, x + r, y) || roadAt14(z, x - r, y) || roadAt14(z, x, y + r) || roadAt14(z, x, y - r) ||
      prot.some(p => Math.hypot(x - p[0], y - p[1]) < r + 1.3);
    const add = (x, y, kind, h) => {
      const r = SOLID45[kind];
      if (r) { if (blocked(x, y, r)) return; const o = {x, y, r, h: h || dims42[kind]?.[2] || 1, kind}; solid.push(o);
        for (let gy = Math.floor((y - r) / CELL45); gy <= Math.floor((y + r) / CELL45); gy++) for (let gx = Math.floor((x - r) / CELL45); gx <= Math.floor((x + r) / CELL45); gx++) {
          const k = gx + ',' + gy; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o); } }
      else if (SLOW45[kind]) slow.push({x, y, f: SLOW45[kind]});
    };
    if (!z.indoor) {
      for (const [x, y] of z.trees) { const k = treeType43(z, x, y); add(x, y, SOLID45[k] ? k : 'tree', dims42[k]?.[2]); }
      for (const a of nature21(z)) if (!a.move && !a.boat && !a.placed45) add(a.x, a.y, a.kind, a.height);
      if (typeof decor43 === 'function') for (const a of decor43(z)) if (!a.bridge45) add(a.x, a.y, a.kind, a.height);
    }
    ix = {solid, slow, grid}; solidIndex45.set(z, ix); return ix;
  } finally { building45.delete(z); }
}
function near45(ix, x, y) { return ix.grid.get(Math.floor(x / CELL45) + ',' + Math.floor(y / CELL45)) || []; }

// The drawn fort approach (zigzag / dogleg / switchback flights from runtime/540) is graded in 3.6 px treads, so it is
// never a cliff even where it cuts across the rock face. APPROACH45 = tiles whose centre lies within this many tiles
// beyond the tread edge stay walkable, which keeps a 4-connected band along diagonal flights.
const cliffGrid45 = new WeakMap(), CLIFF45 = 18, APPROACH45 = .3; // px of rise per tile; a person is ~35 px tall
function cliffs45(z) {
  if (!z?.world25 || typeof relief31 !== 'function') return null;
  if (cliffGrid45.has(z)) return cliffGrid45.get(z);
  if (!hillNear31(z)) { cliffGrid45.set(z, null); return null; }
  const w = z.width, h = z.height, id = Object.keys(ZONES).find(k => ZONES[k] === z), stairs = ((id && corridors38(id)) || []).map(r => [r[0], r[1] + .9, r[2], r[3] - 1.8]); // drawn stair band only, not the 3.4-wide corridor
  const e = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) e[y * w + x] = relief31(z, x + .5, y + .5);
  const g = new Uint8Array(w * h); let any = false;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = e[y * w + x]; let d = 0;
    if (x > 0) d = Math.max(d, Math.abs(v - e[y * w + x - 1])); if (x < w - 1) d = Math.max(d, Math.abs(v - e[y * w + x + 1]));
    if (y > 0) d = Math.max(d, Math.abs(v - e[(y - 1) * w + x])); if (y < h - 1) d = Math.max(d, Math.abs(v - e[(y + 1) * w + x]));
    if (d > CLIFF45 && !roadAt14(z, x + .5, y + .5) && !stairs.some(r => boxHas(x + .5, y + .5, r)) && !onApproach44(z, x + .5, y + .5, APPROACH45)) { g[y * w + x] = 1; any = true; }
  }
  cliffGrid45.set(z, any ? g : null); return any ? g : null;
}
const onCliff45 = (z, x, y) => { const g = cliffs45(z); if (!g) return false; const xi = Math.floor(x), yi = Math.floor(y);
  return xi >= 0 && yi >= 0 && xi < z.width && yi < z.height && g[yi * z.width + xi] === 1; };

globalThis.rgSolid = (z, x, y, r = .25) => {
  if (globalThis.rgSolidOff) return false;
  if (onCliff45(z, x, y)) return true;
  // Bullock carts, the caravan, horse carts and palanquins are solid (their oriented footprint, platform/56-traffic.js),
  // so Shivaji on foot or on horseback cannot pass through them. Nav grids never include them (fastNav33 does not ask here).
  if (z === zone() && moverAt56(x, y, r)) return true;
  const ix = solidList45(z); if (!ix) return false;
  for (const o of near45(ix, x, y)) if (Math.hypot(x - o.x, y - o.y) < o.r + r) return true;
  return false;
};
globalThis.rgSlow = (z, x, y) => {
  const ix = solidList45(z); if (!ix) return 1;
  let f = 1; for (const s of ix.slow) if (Math.abs(s.x - x) < .6 && Math.abs(s.y - y) < .6) f = Math.min(f, s.f);
  return f;
};
// Mark nav tiles whose centre is too close to pass a person between them (tile centre within r + 0.3).
globalThis.rgStamp = (ok, w, h, z) => {
  if (globalThis.rgSolidOff) return;
  const cg = cliffs45(z); if (cg && z.width === w) for (let i = 0; i < cg.length; i++) if (cg[i]) ok[i] = 0;
  const ix = solidList45(z); if (!ix) return;
  for (const o of ix.solid) {
    const R = o.r + .3;
    for (let y = Math.max(1, Math.floor(o.y - R)); y <= Math.min(h - 2, Math.floor(o.y + R)); y++)
      for (let x = Math.max(1, Math.floor(o.x - R)); x <= Math.min(w - 2, Math.floor(o.x + R)); x++)
        if (Math.hypot(x + .5 - o.x, y + .5 - o.y) < R) ok[y * w + x] = 0;
  }
};
// Is a tall object standing between the camera and the player? (iso view: depth = x+y, screen x = x-y)
// (Walls and buildings are handled by the second pass of depthDraw16, runtime/180, which redraws him at .58 alpha
// whenever a wall or building hull covers him; walls never fade, see world/seethrough.js.)
globalThis.rgCover = (z, x, y) => {
  const ix = solidList45(z); if (!ix) return false;
  for (let gy = Math.floor(y / CELL45); gy <= Math.floor((y + 4) / CELL45); gy++) for (let gx = Math.floor(x / CELL45); gx <= Math.floor((x + 4) / CELL45); gx++)
    for (const o of ix.grid.get(gx + ',' + gy) || []) {
      if (o.h < TALL45) continue;
      const depth = (o.x + o.y) - (x + y), side = Math.abs((o.x - o.y) - (x - y));
      if (depth > .2 && depth < Math.min(4.5, o.h * .55) && side < Math.max(1.2, o.r * 3.2)) return true;
    }
  return false;
};

// Paths and NPC routes were cached before collision existed; rebuild them lazily.
for (const z of Object.values(ZONES)) { navCache12.delete(z); reachable16.delete(z); }

// One pass over hill zones: take everything off the cliff faces.
const cliffMoves45 = {trees: 0, anchors: 0, props: 0};
for (const [id, z] of Object.entries(ZONES)) {
  if (!cliffs45(z)) continue;
  const before = z.trees.length; z.trees = z.trees.filter(([x, y]) => !onCliff45(z, x, y)); cliffMoves45.trees += before - z.trees.length;
  const fix = (x, y, set) => { if (!onCliff45(z, x, y)) return; set(safePoint16(z, x, y)); cliffMoves45.anchors++; };
  for (const a of new Set([...(originals[id] || []), ...z.npcs])) fix(a[2], a[3], p => { [a[2], a[3]] = p; });
  for (const a of z.landmarks) fix(a.x, a.y, p => { [a.x, a.y] = p; if (a.type === 'roomDoor' && ROOMS[a.room]) ROOMS[a.room].door = p; });
  for (const a of [...(props48(id) || []), ...(nativeSites[id] || [])]) if (onCliff45(z, a.x, a.y)) { [a.x, a.y] = safePoint16(z, a.x, a.y); cliffMoves45.props++; }
  natureCache21.delete(z); decorCache43.delete(z); solidIndex45.delete(z); fpCache17.delete(z);
}
for (const c of Object.values(STORY_BY_ID)) { const z = ZONES[c.z]; if (!z || !cliffs45(z)) continue;
  for (const a of c.actors) if (onCliff45(z, a[2], a[3])) { [a[2], a[3]] = safePoint16(z, a[2], a[3]); cliffMoves45.anchors++; } }

// Safety net: if anything ever leaves the player inside a solid object (old save, regrowth, a moved prop),
// step them to the nearest free spot instead of trapping them.
setInterval(() => {
  if (modal || battle44 || rt40) return;
  const z = zone(); if (physicalFree(z, state.x, state.y)) return;
  for (let r = .5; r <= 4; r += .5) for (let a = 0; a < 16; a++) {
    const x = state.x + Math.cos(a * Math.PI / 8) * r, y = state.y + Math.sin(a * Math.PI / 8) * r;
    if (physicalFree(z, x, y)) { state.x = x; state.y = y; path = []; return; }
  }
}, 1000);
