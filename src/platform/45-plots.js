// Plot registry ("bhumi abhilekh"): one map of who stands where, so nothing new overlaps anything else.
// Every fixed thing a platform system adds (temples, akhadas, shrines, saga people …) claims its footprint here
// instead of picking raw coordinates. The registry also gives every legacy building an address.
//   Plots50.claim(id, z, {w, h, near:[x,y], kind, label, pad, road, exact, maxR}) → plot {id,z,x,y,w,h,kind,label,addr} | null
//       w/h in tiles, x/y = top-left. Searches outward from `near` for a footprint that is clear of buildings, walls,
//       water, fields, roads (unless road:true), trees, rocks, carts, people, landmarks, signs and every other plot,
//       with `pad` tiles of margin, inside the map, and with a walkable tile beside it connected to the region's spawn.
//       Claiming the same id again returns the same plot (stable across reloads: placement is deterministic).
//   Plots50.point(id, z, near, r, opts) → {x, y} centre of a small (2r × 2r) plot — for people and markers.
//   Plots50.solid(id, building) → also adds the plot to z.buildings as [x,y,w,h,type,name] and refreshes navigation,
//       for footprints that must block movement (the renderer then draws z.buildings by type — only use for buildings).
//   Plots50.get(id) · Plots50.inZone(z) · Plots50.audit(zoneIds?) → [{z, a, b, why}] · Plots50.ledger() → rows
// The playtest runs Plots50.audit() over every outdoor region; docs/PLOTS.md is generated from Plots50.ledger().
const PLOTS50 = {}, PLOT_SEQ50 = {};
const KIND50 = {building: 'B', temple: 'T', shrine: 'S', akhada: 'A', npc: 'N', marker: 'M', camp: 'C', market: 'K', yard: 'Y'};
const outdoor50 = z => ZONES[z] && !ZONES[z].indoor && !String(z).startsWith('room_');
// Three-letter region codes, unique across regions (Panhala PAN, Pandharpur PND …); assigned in sorted order, so stable.
let ZCODE50 = null;
function zoneCode50(z) {
  if (!ZCODE50 || !(z in ZCODE50)) {
    ZCODE50 = {}; const used = new Set();
    for (const k of Object.keys(ZONES).sort()) {
      const a = String(k).replace(/[^a-z]/gi, '').toUpperCase().padEnd(3, 'X'), cands = [a.slice(0, 3), a[0] + a.slice(1).replace(/[AEIOU]/g, '').slice(0, 2).padEnd(2, 'X'), ...[...a.slice(1)].map(c => a.slice(0, 2) + c)];
      let c = cands.find(x => x.length === 3 && !used.has(x)); for (let i = 2; !c; i++) if (!used.has(a.slice(0, 2) + i)) c = a.slice(0, 2) + i;
      used.add(c); ZCODE50[k] = c;
    }
  }
  return ZCODE50[z] || 'XXX';
}
function ward50(Z, x, y) {
  const w = Z.width || W, h = Z.height || H, cx = x / w, cy = y / h;
  const ns = cy < .34 ? 'north' : cy > .66 ? 'south' : '', ew = cx < .34 ? 'west' : cx > .66 ? 'east' : '';
  return (ns && ew ? ns + '-' + ew : ns || ew || 'central') + ' ward';
}
const overlap50 = (a, b, pad = 0) => a[0] - pad < b[0] + b[2] && a[0] + a[2] + pad > b[0] && a[1] - pad < b[1] + b[3] && a[1] + a[3] + pad > b[1];
const inRect50 = (r, x, y, pad) => x > r[0] - pad && x < r[0] + r[2] + pad && y > r[1] - pad && y < r[1] + r[3] + pad;
const access50 = new Map(); // zone object → {n, d} flood from spawn, rebuilt when the nav grid changes
function reach50(Z) {
  const n = nav12(Z), c = access50.get(Z);
  if (c && c.n === n) return c;
  const start = nearest12(n, ...Z.spawn), f = floodAgents12(n, start), v = {n, d: f.d};
  access50.set(Z, v); return v;
}
// Point-like occupants of a region (people, landmarks, signs, props, trees, rocks, carts …) as [x, y, radius].
function occupants50(z, Z) {
  const pts = [];
  for (const t of Z.trees || []) pts.push([t[0], t[1], .9]);
  for (const n of Z.npcs || []) if (!String(n[0]).startsWith('saga50_')) pts.push([n[2], n[3], .7]);
  for (const a of Z.landmarks || []) pts.push([a.x, a.y, .8]);
  try { for (const a of signs27[z] || []) pts.push([a.x, a.y, .6]); } catch (e) {}
  try { for (const a of props48(z)) pts.push([a.x, a.y, a.clearance48 || 1.2]); } catch (e) {}
  try { for (const a of nature21(Z)) if (['cart', 'bullockCart', 'rock', 'rocks', 'well', 'tent24', 'cannon28', 'pots'].includes(a.kind)) pts.push([a.x, a.y, 1]); } catch (e) {}
  return pts;
}
const Plots50 = {
  get: id => PLOTS50[id] || null,
  inZone: z => Object.values(PLOTS50).filter(p => p.z === z),
  // Is rect [x,y,w,h] free in region z? `except` = plot id to ignore (re-checking itself).
  clear(z, r, {pad = .6, road = false, except = null, people = true, occ = null} = {}) {
    const Z = ZONES[z]; if (!Z) return false;
    const w = Z.width || W, h = Z.height || H;
    if (r[0] < 2 || r[1] < 2 || r[0] + r[2] > w - 2 || r[1] + r[3] > h - 2) return false;
    for (const b of [...Z.buildings, ...Z.walls, ...Z.water, ...(Z.fields || [])]) if (b.plot50 !== except && overlap50(r, b, pad)) return false; // a plot's own solids (b.plot50) never block it
    // settlement lots (runtime/390 plan33) get workshops and houses later in play: never claim on one, vacant or not
    for (const l of lots45(z)) if (overlap50(r, l, pad)) return false;
    for (const p of Object.values(PLOTS50)) if (p.z === z && p.id !== except && overlap50(r, [p.x, p.y, p.w, p.h], pad)) return false;
    if (!road) for (let y = Math.floor(r[1] - pad); y <= Math.floor(r[1] + r[3] + pad); y++) for (let x = Math.floor(r[0] - pad); x <= Math.floor(r[0] + r[2] + pad); x++) if (roadAt14(Z, x + .5, y + .5)) return false;
    if (people) for (const [x, y, rad] of occ || occupants50(z, Z)) if (inRect50(r, x, y, pad + rad * .6)) return false;
    // a walkable tile next to the footprint that connects to the spawn
    const {n, d} = reach50(Z);
    for (let y = Math.floor(r[1]) - 1; y <= Math.ceil(r[1] + r[3]); y++) for (let x = Math.floor(r[0]) - 1; x <= Math.ceil(r[0] + r[2]); x++) {
      if (x < 0 || y < 0 || x >= n.w || y >= n.h) continue;
      const inside = x >= r[0] && x + 1 <= r[0] + r[2] && y >= r[1] && y + 1 <= r[1] + r[3];
      if (!inside && d[y * n.w + x] >= 0) return true;
    }
    return false;
  },
  claim(id, z, {w = 1, h = 1, near = null, kind = 'marker', label = id, pad = .6, road = false, exact = false, maxR = 26, people = true} = {}) {
    if (PLOTS50[id]) return PLOTS50[id];
    const Z = ZONES[z]; if (!Z) return null;
    const [nx, ny] = near || [(Z.width || W) / 2, (Z.height || H) / 2];
    let found = null; const occ = people ? occupants50(z, Z) : null; // collected once per search, not per candidate
    // spiral of candidate top-left corners around `near`, half-tile steps, nearest first (deterministic)
    for (let d = 0; d <= (exact ? 0 : maxR) && !found; d += .5) {
      const steps = d ? Math.max(8, Math.round(d * 8)) : 1;
      for (let i = 0; i < steps && !found; i++) {
        const t = i / steps * Math.PI * 2, x = Math.round((nx + Math.cos(t) * d - w / 2) * 2) / 2, y = Math.round((ny + Math.sin(t) * d - h / 2) * 2) / 2;
        if (this.clear(z, [x, y, w, h], {pad, road, people, occ})) found = [x, y];
      }
    }
    if (!found) { console.warn('Plots50: no room for', id, 'in', z); return null; }
    const code = KIND50[kind] || 'M', seq = PLOT_SEQ50[z + code] = (PLOT_SEQ50[z + code] || 0) + 1;
    const p = {id, z, x: found[0], y: found[1], w, h, kind, label, code: zoneCode50(z) + '-' + code + String(seq).padStart(2, '0')};
    p.addr = `${p.code} · ${ZONES[z].name.split(' · ')[0]}, ${ward50(Z, p.x + w / 2, p.y + h / 2)} (${Math.round(p.x)}, ${Math.round(p.y)})`;
    return PLOTS50[id] = p;
  },
  point(id, z, near, r = .7, opts = {}) {
    const p = this.claim(id, z, {w: 2 * r, h: 2 * r, near, kind: 'npc', pad: .2, ...opts});
    return p ? {x: p.x + p.w / 2, y: p.y + p.h / 2} : null;
  },
  solid(id, type, name) {
    const p = PLOTS50[id]; if (!p) return null; const Z = ZONES[p.z];
    if (!Z.buildings.some(b => b.plot50 === id)) { const b = [p.x, p.y, p.w, p.h, type, name || p.label]; b.plot50 = id; Z.buildings.push(b); }
    try { navCache12.delete(Z); } catch (e) {} try { vehicleCache48.delete(Z); } catch (e) {} try { natureSolids48.delete(Z); } catch (e) {}
    return p;
  },
  // Overlap audit over regions: buildings vs buildings/water/roads, and every plot vs everything.
  audit(zones = Object.keys(ZONES).filter(outdoor50)) {
    const bad = [];
    for (const z of zones) {
      const Z = ZONES[z], B = Z.buildings || [];
      for (let i = 0; i < B.length; i++) {
        for (let j = i + 1; j < B.length; j++) if (overlap50(B[i], B[j], -.05)) bad.push({z, a: B[i][5] || B[i][4], b: B[j][5] || B[j][4], why: 'buildings overlap'});
        for (const wtr of Z.water) if (overlap50(B[i], wtr, -.05)) bad.push({z, a: B[i][5] || B[i][4], b: 'water', why: 'building in water'});
      }
      for (const p of Object.values(PLOTS50)) if (p.z === z) {
        const r = [p.x, p.y, p.w, p.h];
        for (const b of [...B, ...Z.walls, ...Z.water, ...(Z.fields || [])]) if (b.plot50 !== p.id && overlap50(r, b, -.05)) bad.push({z, a: p.code + ' ' + p.label, b: b[5] || b[4] || 'wall/water/field', why: 'plot overlaps'});
        if (p.kind !== 'npc') for (const l of lots45(z)) if (overlap50(r, l, -.05)) bad.push({z, a: p.code + ' ' + p.label, b: 'settlement lot', why: 'plot on a building lot'});
        for (const q of Object.values(PLOTS50)) if (q.z === z && q.id > p.id && overlap50(r, [q.x, q.y, q.w, q.h], -.05)) bad.push({z, a: p.code + ' ' + p.label, b: q.code + ' ' + q.label, why: 'plots overlap'});
      }
    }
    return bad;
  },
  // Address book of every fixed building and plot, region by region (docs/PLOTS.md is generated from this).
  ledger() {
    const rows = [];
    for (const z of Object.keys(ZONES).filter(outdoor50)) {
      const Z = ZONES[z];
      (Z.buildings || []).forEach((b, i) => { if (!b.plot50) rows.push({z, code: zoneCode50(z) + '-B' + String(i + 1).padStart(2, '0'), kind: b[4], label: b[5] || b[4], x: b[0], y: b[1], w: b[2], h: b[3], ward: ward50(Z, b[0] + b[2] / 2, b[1] + b[3] / 2)}); });
      for (const p of Object.values(PLOTS50)) if (p.z === z) rows.push({z, code: p.code, kind: p.kind, label: p.label, x: p.x, y: p.y, w: p.w, h: p.h, ward: ward50(Z, p.x + p.w / 2, p.y + p.h / 2)});
    }
    return rows;
  }
};

// Startup pass: a fixed building found standing in water moves to the nearest clear plot of the same size; landmarks
// at its doorstep (within 1.5 tiles) move with it. Runs once after the world is generated (platform files load last).
function settle50() {
  const moved = [];
  for (const z of Object.keys(ZONES).filter(outdoor50)) {
    const Z = ZONES[z];
    for (const b of Z.buildings) {
      if (!Z.water.some(w => overlap50(b, w, -.05))) continue;
      const i = Z.buildings.indexOf(b); Z.buildings.splice(i, 1);
      let spot = null;
      for (let d = .5; d <= 14 && !spot; d += .5) for (let k = 0; k < Math.max(8, d * 8) && !spot; k++) {
        const t = k / Math.max(8, d * 8) * Math.PI * 2, x = Math.round((b[0] + Math.cos(t) * d) * 2) / 2, y = Math.round((b[1] + Math.sin(t) * d) * 2) / 2;
        if (!Plots50.clear(z, [x, y, b[2], b[3]], {pad: .3, people: true})) continue;
        spot = [x, y];
      }
      Z.buildings.splice(i, 0, b);
      if (!spot) continue;
      const dx = spot[0] - b[0], dy = spot[1] - b[1];
      for (const a of Z.landmarks) if (inRect50(b, a.x, a.y, 1.5)) { a.x += dx; a.y += dy; }
      moved.push(z + ': ' + (b[5] || b[4]) + ' (' + b[0] + ',' + b[1] + ') → (' + spot + ')');
      b[0] = spot[0]; b[1] = spot[1];
      try { navCache12.delete(Z); } catch (e) {} try { access50.delete(Z); } catch (e) {}
    }
  }
  if (moved.length) console.info('settle50 moved', moved);
  return moved;
}
const settled50 = settle50();
