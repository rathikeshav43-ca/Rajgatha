// Solid scenery (Phase 2). Trees, rocks, boulders, wells, carts, cannons, tents and big animals block movement.
// Grass, ferns and reeds are passable; thorn scrub and reeds slow you down.
// Hooks (all guarded with globalThis so boot code never sees a half-built module):
//   physicalFree (boot/data.js) + freeLocal25 (runtime/280)  → rgSolid(z,x,y)      collision for player & animals
//   fastNav33 (runtime/390)                                   → rgStamp(ok,w,h,z)  tap-to-walk and NPC pathfinding
//   update (runtime/030)                                      → rgSlow(z,x,y)      speed factor
//   renderOcclusion47 (runtime/580)                           → rgCover(z,x,y)     draw the player's silhouette when hidden
// Never solid: anything on a road, or within reach of a quest/exit point (so no route can ever be blocked).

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

globalThis.rgSolid = (z, x, y, r = .25) => {
  if (globalThis.rgSolidOff) return false;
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
  const ix = solidList45(z); if (!ix) return;
  for (const o of ix.solid) {
    const R = o.r + .3;
    for (let y = Math.max(1, Math.floor(o.y - R)); y <= Math.min(h - 2, Math.floor(o.y + R)); y++)
      for (let x = Math.max(1, Math.floor(o.x - R)); x <= Math.min(w - 2, Math.floor(o.x + R)); x++)
        if (Math.hypot(x + .5 - o.x, y + .5 - o.y) < R) ok[y * w + x] = 0;
  }
};
// Is a tall object standing between the camera and the player? (iso view: depth = x+y, screen x = x-y)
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
