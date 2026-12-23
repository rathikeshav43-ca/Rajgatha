// World terrain (Phase 2). Runs right after runtime/530 (regions + rivers are known by then).
// Each overworld wilderness cell gets ONE landform on top of its cultural region (BIO43):
//   dry · dense · shola (ridge-top forest, the Sahyadri's real "cold forest") · valley · pass · delta · plain
// A landform changes: ground palette, tree species and density, ground cover (decor43), and adds bridges
// where roads cross rivers. Towns (hub cells) keep their region look. Read by:
//   treeType43 / decor43 (530) · terrain painter (460) · minimap painter (580) · solids (world/solids.js)
var LAND45 = new WeakMap(); // zone -> landform key (var: safe to read before this file runs)

const LANDS45 = {
  plain:  {label: null},
  dry:    {label: 'dry thorn scrub', mix: .7, grass: '#ad9d62', dry: '#c3a46e', rock: '#7b6a59', density: .45,
           trees: ['babul43', 'babul43', 'neem43', 'tamarind43'], cover: {thorn43: .34, rock43: .2, euphorbia45: .12, boulder45: .05, grass43: .29}},
  dense:  {label: 'dense forest', mix: .5, grass: '#3e6835', dry: '#6d7845', rock: '#5c5e4f', density: 1.9,
           trees: null, extra: ['bamboo43', 'teak43'], cover: {fern45: .42, grass43: .18, scrub: .25, rock43: .07, boulder45: .03}},
  shola:  {label: 'shola ridge forest', mix: .55, grass: '#6f8956', dry: '#8d8f62', rock: '#6b6a64', density: .8, grove: true,
           trees: ['shola45', 'shola45', 'shola45', 'mango43'], cover: {grass43: .55, rock43: .17, boulder45: .08, fern45: .1}, mist: .32},
  valley: {label: 'river valley', mix: .45, grass: '#5d8e43', dry: '#9a9a5c', rock: '#6e6a5e', density: 1.15,
           trees: ['mango43', 'tamarind43', 'peepal43', 'banyan', 'bamboo43'], cover: {grass43: .5, fern45: .12, scrub: .25, rock43: .06}},
  pass:   {label: 'mountain pass', mix: .6, grass: '#787c55', dry: '#9b8f66', rock: '#57524c', density: .45,
           trees: ['teak43', 'shola45', 'palash43'], cover: {boulder45: .22, rock43: .38, grass43: .25, scrub: .1}, mist: .14},
  delta:  {label: 'river delta', mix: .5, grass: '#5b8650', dry: '#b09c6c', rock: '#857a62', water: '#4c7d78', density: .9,
           trees: ['coconut43', 'coconut43', 'mango43'], bank: 'mangrove45', cover: {reeds43: .45, grass43: .3, scrub: .15}},
};

function landKind45(m) {
  if (!m || m.sea || m.hub || m.island) return 'plain';
  const region = BIOZONE43.get(ZONES[m.id]), at = (c, r) => Object.values(meta25).find(q => q.c === c && q.r === r);
  const west = at(m.c - 1, m.r), portTo = c => m.ports?.some(p => meta25[p.to]?.c === c);
  const river = (waterData43.get(ZONES[m.id])?.merged?.length || 0) > 30;
  switch (region) {
    case 'konkan': return west?.sea && m.r % 3 === 0 ? 'delta' : west?.sea && river ? 'delta' : 'dense';
    case 'ghats':
      if (m.c === 3) return portTo(m.c - 1) && portTo(m.c + 1) ? 'pass' : 'shola';
      return (m.c + m.r) % 3 === 0 ? 'shola' : 'dense';
    case 'maval': return m.c === 3 ? 'pass' : 'valley';
    case 'deccan': return river ? 'valley' : 'dry';
    case 'karnatak': return river && m.r % 2 ? 'valley' : 'dry';
    case 'gujarat': return m.r <= 1 ? 'dry' : 'valley';
    case 'malwa': return 'dense';
    case 'yamuna': case 'coromandel': return 'valley';
  }
  return 'plain';
}
function land45(z) { return LANDS45[LAND45.get(z) || 'plain']; }

// Palette: blend the region colour toward the landform colour, so Konkan delta ≠ Coromandel valley.
const palCache45 = new WeakMap();
function pal45(z) {
  if (!LAND45 || !z) return biome43(z);
  let p = palCache45.get(z); if (p) return p;
  const B = biome43(z), L = land45(z);
  if (!L.mix) { palCache45.set(z, B); return B; }
  const mix = (a, b) => { const x = rgb17(a), y = rgb17(b || a); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * L.mix).toString(16).padStart(2, '0')).join(''); };
  p = {...B, grass: mix(B.grass, L.grass), dry: mix(B.dry, L.dry), rock: mix(B.rock, L.rock), water: mix(B.water, L.water)};
  palCache45.set(z, p); return p;
}

// Ground patches for the terrain painter (460 terrainGen38): c = broad patches on the low-frequency field,
// c2 = small outcrops on the high-frequency field. Thresholds are on noise in [0,1]; higher = rarer.
function landPaint45(z) {
  if (!LAND45 || !z || z.indoor) return null;
  const k = LAND45.get(z), P = pal45(z), c = rgb17;
  const dark = c(P.grass).map(v => v * .78);
  return ({
    dry:    {c: c(P.dry), t: .46, a: .8, c2: c(P.rock), t2: .74, a2: .55},
    pass:   {c: c(P.rock), t: .5, a: .6, c2: c(P.rock).map(v => v * 1.08), t2: .7, a2: .55},
    shola:  {c: c(P.dry), t: .62, a: .45, c2: c(P.rock), t2: .72, a2: .65},
    delta:  {c: c(P.dry), t: .56, a: .55, c2: c(P.water).map(v => v * 1.05), t2: .86, a2: .35},
    dense:  {c: dark, t: .40, a: .55, c2: dark.map(v => v * .85), t2: .70, a2: .4},
    valley: {c: c(P.grass).map(v => v * 1.06), t: .55, a: .35, c2: c(P.dry), t2: .9, a2: .3},
  })[k] || null;
}

// Tree species for a position (called from treeType43). Returns null to keep the region's own choice.
function landTree45(z, x, y, n, grove) {
  if (!LAND45) return null;
  const L = land45(z); if (!L.mix) return null;
  if (L.bank && nearWater45(z, x, y, 2.2)) return L.bank;
  if (L.extra && grove > .62) return L.extra[Math.floor(n * L.extra.length)];
  return L.trees ? L.trees[Math.min(L.trees.length - 1, Math.floor(n * L.trees.length))] : null;
}
// Ground cover kind for decor43 (n = smooth field, r = random). null keeps the old rule.
function landCover45(z, n, r) {
  if (!LAND45) return null;
  const L = land45(z); if (!L.cover) return null;
  let acc = 0, pick = (n * .35 + r * .65) % 1;
  for (const [k, w] of Object.entries(L.cover)) { acc += w; if (pick < acc) return k; }
  return 'grass43';
}
const waterMask45 = new WeakMap();
function waterAt45(z, x, y) {
  let m = waterMask45.get(z);
  if (!m) { const w = z.width, h = z.height; m = new Uint8Array(w * h); for (const r of z.water) for (let yy = Math.max(0, r[1]); yy < Math.min(h, r[1] + r[3]); yy++) m.fill(1, yy * w + Math.max(0, r[0]), yy * w + Math.min(w, r[0] + r[2])); waterMask45.set(z, m); }
  x = Math.floor(x); y = Math.floor(y);
  return x >= 0 && y >= 0 && x < z.width && y < z.height && m[y * z.width + x] === 1;
}
function nearWater45(z, x, y, r) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (waterAt45(z, x + dx, y + dy)) return true; return false; }

// Bridges: a road tile with water on both sides across the road = a crossing. Wooden deck, or stone in big valleys.
function bridges45(z) {
  if (!z.world25 || !z.water.length) return [];
  const out = [], w = z.width, h = z.height, used = new Set(), stone = LAND45.get(z) === 'valley' && BIOZONE43.get(z) === 'yamuna';
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (used.has(y * w + x) || waterAt45(z, x, y) || !roadAt14(z, x + .5, y + .5)) continue;
    const near = (dx, dy) => waterAt45(z, x + dx, y + dy) || waterAt45(z, x + dx * 2, y + dy * 2);
    const ns = near(0, -1) && near(0, 1), ew = !ns && near(-1, 0) && near(1, 0);
    if (!ns && !ew) continue;
    // walk along the road across the river to measure the crossing
    let len = 0, dx = ns ? 1 : 0, dy = ns ? 0 : 1;
    while (len < 8 && !waterAt45(z, x + dx * len, y + dy * len) && roadAt14(z, x + dx * len + .5, y + dy * len + .5) &&
      (ns ? near(len, -1) || near(len, 1) : near(-1, len) || near(1, len))) { used.add((y + dy * len) * w + x + dx * len); len++; }
    const kind = stone ? 'bridge45s' : 'bridge45', seg = dims42[kind][0], heading42 = ns ? 0 : Math.PI / 2;
    // deck runs ACROSS the water, i.e. along the road direction, centred on the crossing (a deck that started at the
    // first tile stuck out over dry land on the far bank like a pier)
    const n = Math.max(1, Math.round((len + 1) / seg)), mid = Math.max(1, len) / 2;
    for (let s = 0; s < n; s++) {
      const t = mid + (s - (n - 1) / 2) * seg, bx = x + dx * t + (ns ? 0 : .5), by = y + dy * t + (ns ? .5 : 0);
      // a road two or three tiles wide finds the same crossing on each lane: one deck per crossing, not a stack
      if (out.some(o => o.heading42 === heading42 && Math.abs(o.x - bx) < (ns ? seg * .8 : 1.6) && Math.abs(o.y - by) < (ns ? 1.6 : seg * .8))) continue;
      out.push({x: bx, y: by, kind, height: dims42[kind][2], heading42, variant43: 0, img: tree17, bridge45: true});
    }
  }
  return out;
}

// Wilderness tree cover: thin dry country, thicken forests, cluster shola groves, line delta banks with mangroves.
function retree45(m) {
  const z = ZONES[m.id], L = land45(z); if (!L.mix || !z.world25) return;
  const seed = m.c * 977 + m.r * 313 + 5, prot = protected10(m.id, z) || [], w = z.width, h = z.height;
  const ok = (x, y) => physicalFree(z, x, y) && !roadAt14(z, x, y) && !z.fields.some(r => boxHas(x, y, r)) &&
    prot.every(p => Math.hypot(x - p[0], y - p[1]) > 2.4) && !z.trees.some(t => Math.hypot(x - t[0], y - t[1]) < 1.5);
  if (L.density < 1) z.trees = z.trees.filter(([x, y]) => noise17(Math.floor(x * 23) + seed, Math.floor(y * 29)) < L.density ||
    (L.grove && noiseField22(x * .08 + seed, y * .08) > .6));
  const want = Math.round(w * h / 90 * Math.max(0, L.density - .4));
  for (let i = 0, added = 0; i < want * 4 && added < want; i++) {
    const x = 2 + noise17(seed, i * 5 + 1) * (w - 4), y = 2 + noise17(seed, i * 5 + 2) * (h - 4);
    if (L.grove && noiseField22(x * .08 + seed, y * .08) < .55) continue;
    if (L.bank && !nearWater45(z, x, y, 2)) { if (noise17(seed, i * 5 + 3) > .35) continue; }
    if (ok(x, y)) { z.trees.push([x, y]); added++; }
  }
}

for (const m of Object.values(meta25)) {
  const z = ZONES[m.id]; if (!z) continue;
  LAND45.set(z, landKind45(m)); retree45(m);
  const L = land45(z); if (L.label && !m.hub && !m.sea) z.name = biome43(z).label.split(' · ')[0] + ' · ' + L.label;
  if (!m.sea) atlasColors43[m.id] = rgb17(pal45(z).grass);
  navCache12.delete(z); reachable16.delete(z); natureCache21.delete(z); fpCache17.delete(z); decorCache43.delete(z);
}
terrainCache22.clear(); meshCache31 = new WeakMap(); terrainJobs38.clear(); atlasImage25 = null;

// Drifting mist over shola ridges and passes (a screen overlay; purely visual).
const mist45 = document.createElement('div'); mist45.id = 'mist45'; mist45.setAttribute('aria-hidden', 'true');
document.getElementById('game')?.append(mist45);
// Opacity eases over 2.5 s (platform.css). The drift animation repaints a full-screen layer every frame, so it is
// paused while the mist is invisible (most of the map) to save phone battery.
setInterval(() => { const L = land45(zone()), night = typeof darkness === 'function' ? darkness() : 0, op = zone().indoor ? 0 : (L.mist || 0) * (1 - night * .5);
  mist45.style.opacity = String(op); mist45.style.animationPlayState = op > .005 || parseFloat(getComputedStyle(mist45).opacity) > .005 ? 'running' : 'paused'; }, 600);
