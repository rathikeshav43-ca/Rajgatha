// Underground of the Deccan: rock-cut caves, a natural bat cave, an iron adit and a stone quarry, with work and danger.
// - UNDER75: four sites. Each claims one hillside plot through Plots50 (platform/45-plots.js), chosen where the ground
//   rises behind it (relief31), and adds its parts to z.buildings (b.plot50 = plot id, b[6] = 'under75:<site>'), drawn
//   by RENDER33 (runtime/400 house dispatch) from cached sprites. The entrance is a 'roomDoor' landmark (runtime/070).
//     leni  · Shivneri (Junnar)  · Lenyadri rock-cut caves: chaitya with stupa, vihara with cells, Girijatmaj shrine
//     loha  · Pratapgad          · iron adit in the laterite: timbered drifts, ore faces, bloomery furnace outside
//     khan  · Raigad             · basalt quarry pit for the fort's buildings (daylight), fort-works overseer
//     shora · Purandar           · natural bat cave with nitre earth; leaching vats and boiling pan outside
// - Interiors are ROOMS zones built from a mask (shapeCave49) and drawn by the underground renderer (runtime/600 drawCave49).
// - Work: an ore face (landmark type 'under75face') can be worked once a day for 20 stamina; timber shoring (1 wood) cuts
//   the cave-in risk for 3 days; the iron adit and bat cave can bring an encounter (GROUPS under75_*). Yields: ironOre
//   (smith recipes, runtime/130), quarryStone (fort works) and saltpetre (darukhana → a gunpowder boon).
// - People in rooms (runtime/560 ROLE46, ids room46_<role>_…) and at the sites speak through INTERACT50 below.
// - Save: state.under075 = {dug:{face:day}, shored:{site:day}, ambush:{site:day}, rest:day, copy:0|1}, cleaned by
//   cleanUnder75 in the last validate13 (runtime/600).
ITEMS.quarryStone = ['Dressed basalt block', 'Stone for the fort works', 4];
ITEMS.saltpetre = ['Saltpetre (shora)', 'Refined nitre for gunpowder', 6];
ITEMS.inscriptionCopy = ['Copy of a cave inscription', 'A careful copy of Brahmi letters from Lenyadri', 1];
function cleanUnder75(raw) {
  const o = {dug: {}, shored: {}, ambush: {}, rest: -1, copy: 0}, r = raw && typeof raw === 'object' ? raw : {};
  for (const k of ['dug', 'shored', 'ambush']) if (r[k] && typeof r[k] === 'object') for (const [a, v] of Object.entries(r[k]).slice(0, 40)) if (/^[a-z0-9_]{1,30}$/.test(a) && Number.isInteger(v)) o[k][a] = v;
  if (Number.isInteger(r.rest)) o.rest = r.rest; o.copy = r.copy === 1 ? 1 : 0;
  return o;
}
const under75 = () => state.under075 = state.under075 && typeof state.under075 === 'object' && state.under075.dug ? state.under075 : cleanUnder75(null);

// ---- the sites ----------------------------------------------------------------------------------------------------
// plot w×h (tiles) · parts [dx, dy, w, h, kind] (solid) · door / npc offsets inside the plot · item and yields · risk of
// a cave-in per dig · encounter group · interior builder.
const SITE75 = {
  leni: {z: 'fort', name: 'Lenyadri · rock-cut caves', door: 'Enter the Lenyadri caves', w: 7, h: 4, kind: 'shrine', parts: [[0, 0, 7, 2.2, 'leni75']], doorAt: [3.5, 3.2], codex: 'leni75', style: 'rockcut'},
  loha: {z: 'pratapgad', name: 'Lohar iron workings', door: 'Enter the iron adit', w: 8, h: 5, kind: 'yard', parts: [[0, 0, 3.4, 2.4, 'adit75'], [4.8, .4, 1.6, 1.6, 'furnace75'], [5, 3.1, 1.8, 1.4, 'spoil75']], doorAt: [1.7, 3.4], npcAt: [3.8, 4.1], npc: 'lohar',
    item: 'ironOre', yield: [2, 3], risk: .12, ambush: 'under75_loha', codex: 'loha75', style: 'mine'},
  khan: {z: 'raigad', name: 'Raigad stone quarry', door: 'Descend into the quarry pit', w: 8, h: 5, kind: 'yard', parts: [[0, 0, 4.6, 2.4, 'quarry75'], [5.4, .3, 2.4, 1.6, 'blocks75']], doorAt: [2.3, 3.4], npcAt: [6.4, 3.6], npc: 'overseer',
    item: 'quarryStone', yield: [1, 2], risk: .08, codex: 'khan75', style: 'quarry'},
  shora: {z: 'purandar', name: 'Shora cave · saltpetre earth', door: 'Enter the bat cave', w: 8, h: 5, kind: 'yard', parts: [[0, 0, 3.4, 2.4, 'cavemouth75'], [4.6, .3, 2.8, 1.4, 'vats75'], [4.8, 2.6, 1.6, 1.2, 'pan75']], doorAt: [1.7, 3.4], npcAt: [6.9, 4.3], npc: 'shorewala',
    item: 'saltpetre', yield: [1, 2], risk: .06, ambush: 'under75_shora', codex: 'shora75', style: 'natural'}
};
GROUPS.under75_loha = {name: 'Ore thieves at the iron workings', foes: ['bandit', 'bandit'], coins: 10, xp: 50};
GROUPS.under75_shora = {name: 'Wild animals in the bat cave', foes: ['wolf', 'wolf'], coins: 0, xp: 40};
const PEOPLE75 = {
  lohar: ['Lohar ironsmith', 'worker', '#6e5a48', '#3a3a3a', '#8a7660'], overseer: ['Fort works overseer', 'elder', '#e2d3aa', '#6a5440', '#cdb790'],
  shorewala: ['Saltpetre worker', 'worker', '#b3a181', '#796349', '#d8cba8'], miner: ['Miner', 'worker', '#8a7a62', '#5a4a3a', '#a8946e'],
  vadar: ['Vadar stonecutter', 'worker', '#a89878', '#6a5a44', '#c8b48a'], gurav: ['Gurav of Girijatmaj', 'elder', '#f1e3c2', '#c06a2a', '#f1e3c2']
};
function cast75(id, look) { const L = PEOPLE75[look]; CAST[id] = {name: L[0], role: L[0], kind: L[1], cloth: L[2], accent: L[3], head: L[4], skin: '#a96c43', trim: '#e7bc62'}; return [id, L[0]]; }

// ---- interiors (32 × 28 masks; entrance at the bottom, spawn 16.5,21.5, exit 16.5,23) ------------------------------------
function mask75(fn) {
  const w = 32, h = 28, m = new Uint8Array(w * h);
  const rect = (x0, y0, x1, y1) => { for (let y = Math.max(1, y0); y < Math.min(h - 1, y1); y++) for (let x = Math.max(1, x0); x < Math.min(w - 1, x1); x++) m[y * w + x] = 1; };
  const oval = (cx, cy, rx, ry, j = .1) => { for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1 + j * Math.sin(x * .9 + y * .7)) m[y * w + x] = 1; };
  fn(rect, oval); rect(15, 20, 18, 25);
  return m;
}
// nearest back rock face to a point: where a wall decoration (ore face, cell, inscription) is painted
function face75(edges, x, y) {
  let best = null, bd = 1e9;
  for (const e of edges) { if (!(e.dx < 0 || e.dy < 0)) continue; const fx = e.dx < 0 ? e.x : e.x + .5, fy = e.dy < 0 ? e.y : e.y + .5, d = Math.hypot(fx - x, fy - y); if (d < bd) { bd = d; best = {x: fx, y: fy, face: e.dy < 0 ? 'y' : 'x'}; } }
  return best;
}
const INSIDE75 = {
  leni() {
    const mask = mask75((rect, oval) => { rect(6, 18, 27, 21); rect(7, 7, 14, 18); oval(10.5, 7.6, 3.6, 2.4, 0); rect(18, 9, 27, 18); rect(19, 7, 21, 9); rect(22, 7, 24, 9); rect(25, 7, 27, 9); rect(27, 11, 29, 13); rect(27, 14, 29, 16); });
    const props = [{x: 10.5, y: 9.2, kind: 'stupa'}, ...[11, 13, 15, 17].flatMap(y => [{x: 7.9, y, kind: 'rcpillar'}, {x: 13.1, y, kind: 'rcpillar'}]),
      ...[8.6, 12.4, 20.6, 24.4].map(x => ({x, y: 19.4, kind: 'rcpillar', c: '#a8906c'})), {x: 23, y: 7.8, kind: 'ganesh'}, {x: 20, y: 7.6, kind: 'oilLamp'}, {x: 26, y: 7.6, kind: 'oilLamp'},
      {x: 26.6, y: 16.6, kind: 'bench', w: .8, d: 1.6, c: '#a8906c'}, {x: 25.8, y: 19.6, kind: 'pool', r: .55, flat: true}, {x: 16.4, y: 18.4, kind: 'torch'}, {x: 22.5, y: 14.8, kind: 'torch'}, {x: 9.4, y: 17.2, kind: 'torch'}];
    return {mask, props, faces: [], walls: [[10.5, 6.2, 'arch'], [18, 12.4, 'inscription'], [28, 12, 'cellDoor'], [28, 15, 'cellDoor']],
      lore: [['chaitya', 10.5, 11.6, 'The chaitya and its stupa'], ['ganesh', 23, 9.6, 'Girijatmaj · Ganapati of the caves'], ['inscr', 19.3, 12.6, 'Brahmi inscription']], people: [[21.2, 11, 'gurav']], bats: 3, roost: [10.5, 9]};
  },
  loha() {
    const mask = mask75(rect => { rect(15, 6, 18, 24); rect(6, 16, 15, 19); rect(18, 11, 25, 14); rect(22, 6, 25, 11); rect(9, 7, 15, 10); });
    const props = [...[20.5, 17.5, 14.5, 11.5, 8.5].map(y => ({x: 16.5, y, kind: 'timberset', dir: 'y', span: 2.8})), ...[12.5, 9.5].map(x => ({x, y: 17.5, kind: 'timberset', dir: 'x', span: 2.8})), {x: 20.5, y: 12.5, kind: 'timberset', dir: 'x', span: 2.8},
      {x: 8.2, y: 16.6, kind: 'oreBasket', w: .7, d: .7}, {x: 22.8, y: 9.4, kind: 'oreBasket', w: .7, d: .7}, {x: 15.6, y: 7.2, kind: 'oreBasket', w: .7, d: .7}, {x: 24.3, y: 13.2, kind: 'pick'}, {x: 13.6, y: 18.4, kind: 'spoil', s: .7},
      {x: 9.8, y: 8.5, kind: 'ladder', dir: 'x', h: 46}, {x: 7.6, y: 18.5, kind: 'oilLamp'}, {x: 24.4, y: 7, kind: 'oilLamp'}, {x: 17.6, y: 6.8, kind: 'oilLamp'}, {x: 15.4, y: 21.6, kind: 'torch'}, {x: 17.6, y: 12.4, kind: 'oilLamp'},
      {x: 11.6, y: 8.2, kind: 'rubble', flat: true}];
    return {mask, props, faces: [[7.4, 17.5], [23.5, 7.4], [16.5, 7.3]], walls: [[9, 8.5, 'oreFace']], lore: [['timber', 16.5, 19.2, 'Timbering the adit']], people: [[17.2, 15.8, 'miner']]};
  },
  khan() {
    const mask = mask75(rect => { rect(5, 5, 28, 22); });
    const steps = []; for (let x = 6; x < 27; x += 2.3) steps.push({x: x + 1, y: 5.6, kind: 'block', w: 2.1, d: 1, h: 20 + (x * 3 % 5)}, {x: x + 1, y: 6.9, kind: 'block', w: 2.1, d: 1.2, h: 8});
    const props = [...steps.filter(s => !(s.x > 8 && s.x < 10.5) && !(s.x > 20.5 && s.x < 23.5)), {x: 9, y: 11.2, kind: 'block', w: 1.6, d: 1, wedges: 1}, {x: 12.4, y: 13.6, kind: 'block', w: 1.4, d: .9, h: 7},
      {x: 20.6, y: 15.4, kind: 'block', w: 1.8, d: 1.1, h: 10, wedges: 1}, {x: 23.4, y: 15.2, kind: 'block', w: 1.4, d: .9, h: 8}, {x: 23.3, y: 16.5, kind: 'block', w: 1.4, d: .9, h: 8}, {x: 19.4, y: 10.6, kind: 'tripod'},
      {x: 7.6, y: 17.6, kind: 'pool', r: 1.7, flat: true}, {x: 12, y: 9.4, kind: 'chips', flat: true}, {x: 24, y: 10.4, kind: 'chips', flat: true}, {x: 14.2, y: 16.4, kind: 'chips', flat: true}, {x: 25.4, y: 19.4, kind: 'pick'}, {x: 10.6, y: 19.6, kind: 'oreBasket', w: .7, d: .7}];
    return {mask, props, faces: [[9.3, 8.6], [22, 8.6]], walls: [], wallsAtFaces: 'none', lore: [['quarry', 17.6, 17.6, 'Stone for the forts']], people: [[13.4, 9.8, 'vadar'], [24.6, 12.6, 'vadar']], solid: [[5.9, 16.1, 3.4, 3]]};
  },
  shora() {
    const mask = mask75((rect, oval) => { oval(16.5, 19, 3.2, 3.4); oval(14, 13, 5.6, 4.2); oval(21, 9, 5, 3.6); oval(9.5, 8.4, 4, 3.2); rect(15, 15, 18, 19); rect(12, 9, 15, 12); rect(17, 9, 20, 12); });
    const props = [{x: 12, y: 15.2, kind: 'pool', r: 1, flat: true}, {x: 20.4, y: 11.4, kind: 'pool', r: .7, flat: true}, {x: 21.5, y: 8.6, kind: 'guano', r: 1.4, flat: true}, {x: 9.6, y: 8, kind: 'guano', r: 1, flat: true},
      {x: 8.6, y: 7.4, kind: 'nitre', flat: true}, {x: 22.4, y: 7.2, kind: 'nitre', flat: true}, {x: 10.4, y: 12.4, kind: 'drip'}, {x: 17.6, y: 13.8, kind: 'drip', s: .8}, {x: 23.6, y: 10.6, kind: 'drip', s: .6}, {x: 13.8, y: 10.4, kind: 'drip', s: .7},
      {x: 15.6, y: 16, kind: 'oreBasket', w: .7, d: .7}, {x: 11.4, y: 9.8, kind: 'rubble', flat: true}, {x: 15.6, y: 19.6, kind: 'torch'}, {x: 18.4, y: 10.2, kind: 'torch'}, {x: 10.6, y: 10.2, kind: 'oilLamp'}];
    return {mask, props, faces: [[9.4, 7.1], [21.8, 7.1]], walls: [], wallsAtFaces: 'nitreWall', lore: [['bats', 14.6, 13.2, 'Caves of the Sahyadri']], people: [[17.8, 17.4, 'shorewala']], bats: 7, roost: [21, 8.6]};
  }
};
const LORE75 = {
  chaitya: 'A chaitya is a hall of worship with a stupa at its rounded end, circled by a row of pillars so that the faithful can walk around it. Lenyadri’s caves were cut for Buddhist monks in the first centuries CE; the great chaitya at Karla near the Bor ghat is the largest of its kind.',
  ganesh: 'One vihara at Lenyadri became the temple of Girijatmaj, Ganapati as the son of Girija (Parvati), one of the eight Ashtavinayak shrines. Pilgrims climb the long stair cut into the hill to reach him.',
  inscr: 'Donors recorded their gifts in Brahmi letters cut into the rock: a cave, a cistern or a pillar given by a merchant, a monk or a lay family. Junnar has more rock-cut caves than any other place in India.',
  timber: 'Miners propped the roof of an adit with timber sets — two posts and a cap — and worked by the light of small oil lamps. Ore went out in baskets carried on the head; carts on rails belong to a much later age.',
  quarry: 'Forts were built from the hill’s own basalt. Stonecutters split blocks along rows of wedge holes and dressed them on the spot, and the pits they left were often lined to hold water. Raigad’s buildings were raised under the builder Hiroji Indulkar before the coronation of 1674.',
  bats: 'The Sahyadri is built of basalt laid down as lava flows. Water seeping along the joints hollows out caves, drips minerals from the roof and feeds pools that last into the dry season. Bats roost deep inside, and their droppings enrich the earth with nitre.'
};
const ZID75 = s => 'under75_' + s;
function buildInside75(s) {
  const S = SITE75[s], id = ZID75(s), I = INSIDE75[s](), room = ZONES[id];
  const edges = shapeCave49(room, I.mask, 32, 28);
  room.spawn = [16.5, 21.5];
  const props = I.props.map(p => ({...p}));
  for (const [x, y, kind] of I.walls) { const f = face75(edges, x, y); if (f) props.push({...f, kind, wall: true}); }
  room.cave49 = {mask: I.mask, props, torches: [], natural: S.style === 'natural', residents: [], edges, style: S.style, bats: I.bats || 0, roost: I.roost || null, ver: 1};
  propSolids49(room);
  for (const r of I.solid || []) room.buildings.push([...r, 'caveProp49']);
  const marks = [{id: 'roomExit', name: 'Return outside', x: 16.5, y: 23, type: 'roomExit'}];
  I.faces.forEach(([x, y], i) => { const f = I.wallsAtFaces === 'none' ? null : face75(edges, x, y - 1); if (f) props.push({...f, kind: I.wallsAtFaces || 'oreFace', wall: true}); marks.push({id: 'under75face_' + s + '_' + i, name: S.style === 'quarry' ? 'Quarry face' : s === 'shora' ? 'Nitre earth' : 'Iron ore face', x, y, type: 'under75face', site: s}); });
  for (const [key, x, y, name] of I.lore) marks.push({id: 'under75lore_' + s + '_' + key, name, x, y, type: 'under75lore', site: s, key});
  room.landmarks = marks; nativeSites[id] = marks.slice();
  room.npcs = I.people.map(([x, y, look], i) => { const [nid, name] = cast75('under75_in_' + s + '_' + i, look); return [nid, name, x, y, PEOPLE75[look][2], PEOPLE75[look][1]]; });
  originals[id] = room.npcs.slice(); extraSites[id] = [];
  navCache12.delete(room); reachable16.delete(room);
}

// ---- placement on a hillside --------------------------------------------------------------------------------------
function hillSpot75(s) {
  const S = SITE75[s], Z = ZONES[S.z], W = Z.width || 48, H = Z.height || 34, cands = [];
  for (let y = 4; y < H - S.h - 4; y++) for (let x = 4; x < W - S.w - 4; x++) {
    const cx = x + S.w / 2, cy = y + S.h / 2, back = Math.max(relief31(Z, cx, y - 1.5), relief31(Z, x - 1.5, cy)), front = relief31(Z, cx, y + S.h + 1), mid = relief31(Z, cx, cy + 1);
    const rise = back - front, d = Math.hypot(cx - Z.spawn[0], cy - Z.spawn[1]);
    if (rise < 14 || Math.abs(mid - front) > 28 || d < 14) continue;
    cands.push([Math.min(rise, 90) - Math.abs(d - 34) * .35 - Math.abs(mid - front) * .4, x, y]);
  }
  cands.sort((a, b) => b[0] - a[0]);
  const reach = reach50(Z), cliff = typeof onCliff45 === 'function';
  for (const [, x, y] of cands.slice(0, 400)) {
    const r = [x, y, S.w, S.h], door = [x + S.doorAt[0], y + S.doorAt[1]];
    if (!Plots50.clear(S.z, r, {pad: .6})) continue;
    const k = nearest12(reach.n, door[0], door[1]);
    if (k == null || reach.d[k] < 0 || (cliff && onCliff45(Z, door[0], door[1]))) continue;
    return [x, y];
  }
  return null;
}
const PLACED75 = {};
function placeSite75(s) {
  const S = SITE75[s], Z = ZONES[S.z], pid = 'under75_' + s; if (!Z) return null;
  let p = Plots50.get(pid);
  if (!p) { const at = hillSpot75(s); if (!at) { console.warn('under75: no hillside for', s); return null; } p = Plots50.claim(pid, S.z, {w: S.w, h: S.h, near: [at[0] + S.w / 2, at[1] + S.h / 2], kind: S.kind, label: S.name, exact: true}); }
  if (!p) return null;
  for (const [dx, dy, w, h, kind] of S.parts) { const b = [p.x + dx, p.y + dy, w, h, kind, S.name, 'under75:' + s]; b.plot50 = pid; Z.buildings.push(b); }
  const id = ZID75(s), door = [p.x + S.doorAt[0], p.y + S.doorAt[1]];
  ZONES[id] = {name: S.name, indoor: true, spawn: [16.5, 21.5], roads: [], buildings: [], walls: [], water: [], fields: [], trees: [], furniture: [], landmarks: [], npcs: [], under75: s};
  ROOMS[id] = {outer: S.z, door, name: S.name, kind: 'cave'};
  const a = {id: 'door_' + id, name: S.door, x: door[0], y: door[1], type: 'roomDoor', room: id};
  Z.landmarks.push(a); (nativeSites[S.z] ??= []).push(a);
  const okAt = (x, y) => physicalFree(Z, x, y) && !(typeof onCliff45 === 'function' && onCliff45(Z, x, y)), at = [[p.x + (S.npcAt?.[0] ?? 0), p.y + (S.npcAt?.[1] ?? 0)], [door[0] + 1.3, door[1]], [door[0] - 1.3, door[1]], [door[0], door[1] + 1.2]].find(q => okAt(...q));
  if (S.npc && at) { const [nid, name] = cast75('under75_npc_' + s, S.npc), n = [nid, name, at[0], at[1], PEOPLE75[S.npc][2], PEOPLE75[S.npc][1]]; (originals[S.z] ??= []).push(n); Z.npcs.push(n); }
  try { const nat = natureCache21.get(Z); if (nat) for (let i = nat.length - 1; i >= 0; i--) if (inRect50([p.x, p.y, p.w, p.h], nat[i].x, nat[i].y, .4)) nat.splice(i, 1); } catch (e) {}
  try { navCache12.delete(Z); reachable16.delete(Z); access50.delete(Z); vehicleCache48.delete(Z); natureSolids48.delete(Z); } catch (e) {}
  buildInside75(s);
  return PLACED75[s] = p;
}
for (const s of Object.keys(SITE75)) try { placeSite75(s); } catch (e) { console.warn('under75 site', s, e); }

// ---- outdoor art (cached per zoom, like platform/70-faith.js) ----------------------------------------------------------
const SPR75 = new Map(); let sprZone75 = '';
const SPRH75 = {adit75: 90, furnace75: 70, spoil75: 30, quarry75: 70, blocks75: 36, cavemouth75: 80, vats75: 24, pan75: 40, leni75: 110};
function rock75(x, y, w, d, h, seed, col = [92, 88, 78]) {
  for (let i = 0; i < 7; i++) { const u = noise17(seed + i, 3), v = noise17(seed, i + 7), bw = w * (.35 + u * .3), bd = d * (.4 + v * .3), bx = x + (w - bw) * noise17(i, seed + 1), by = y + (d - bd) * noise17(seed + 2, i), bh = h * (.5 + noise17(i, i + seed) * .5), t = (noise17(seed, i * 3) - .5) * 16;
    bx46(bx, by, bw, bd, 0, bh, rgb49(col[0] + t, col[1] + t, col[2] + t)); }
}
const DRAW75 = {
  adit75(b) { const [x, y, w, d] = b; rock75(x - .2, y - .2, w + .4, d * .6, 66, 11, [104, 86, 74]); rock75(x, y + .3, w, d * .5, 44, 17, [122, 78, 58]);
    const cx = x + w / 2, fy = y + d * .85; poly([project(cx - .55, fy, 0), project(cx + .55, fy, 0), project(cx + .55, fy, 30), project(cx - .55, fy, 30)], '#161210');
    for (const s of [-.62, .5]) bx46(cx + s, fy - .12, .12, .14, 0, 33, '#7a5432'); bx46(cx - .72, fy - .14, 1.44, .18, 31, 4, '#6b4426');
    FURN46.basket(x + .2, y + d - .5, .6, .6); },
  furnace75(b) { const [x, y, w, d] = b, cx = x + w / 2, cy = y + d / 2; cyl46(cx, cy, w * .45, 0, 26, '#8a4e32'); cyl46(cx, cy, w * .34, 26, 12, '#7a4430'); cyl46(cx, cy, w * .22, 38, 3, '#3a2a20');
    const p = project(cx, y + d, 5); ellipse(p.x, p.y, 3.2, 2.2, '#f08a2c'); bx46(x + w - .1, cy - .2, .6, .4, 2, 4, '#6b5038'); cyl46(x + w + .5, cy, .2, 0, 5, '#5a4a34'); },
  spoil75(b) { const [x, y, w, d] = b; for (let i = 0; i < 4; i++) cyl46(x + w / 2 + (i % 2) * .08, y + d / 2, (w * .5 - i * .16), i * 4, 4.5, i % 2 ? '#7a5a48' : '#8a6a52'); },
  quarry75(b) { const [x, y, w, d] = b; for (let i = 0; i < 3; i++) bx46(x, y + i * d / 3, w, d / 3, 0, 40 - i * 13, rgb49(132 - i * 8, 128 - i * 8, 118 - i * 8));
    for (let j = 1; j < 6; j++) ln46(x + j * w / 6, y + d, 2, x + j * w / 6, y + d, 12, '#6e6a60', .6); },
  blocks75(b) { const [x, y, w, d] = b; bx46(x, y, w * .48, d, 0, 9, '#9e9a8e'); bx46(x + w * .52, y, w * .48, d, 0, 9, '#a6a296'); bx46(x + w * .2, y + .2, w * .5, d - .4, 9, 8, '#aeaa9e'); },
  cavemouth75(b) { const [x, y, w, d] = b; rock75(x, y, w, d * .75, 58, 23); const cx = x + w / 2, fy = y + d * .85;
    ctx.fillStyle = '#141210'; ctx.beginPath(); for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12, q = project(cx - Math.cos(a) * .9, fy, Math.sin(a) * 26); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.closePath(); ctx.fill(); },
  vats75(b) { const [x, y, w, d] = b; for (let i = 0; i < 3; i++) { const vx = x + i * w / 3; bx46(vx + .05, y, w / 3 - .1, d, 0, 4, '#8a7258'); fl46(vx + .15, y + .1, w / 3 - .3, d - .2, 3.2, i === 1 ? '#6a7a74' : '#c9c2ae'); } },
  pan75(b) { const [x, y, w, d] = b, cx = x + w / 2, cy = y + d / 2; bx46(x, y, w, d, 0, 7, '#8a5a3a'); cyl46(cx, cy, w * .42, 7, 3, '#3a3a38'); fl46(cx - .3, cy - .2, .6, .4, 10.1, '#e9e4d6'); const p = project(cx, y + d, 3); ellipse(p.x, p.y, 3, 1.8, '#f08a2c'); },
  leni75(b) { const [x, y, w, d] = b; rock75(x - .2, y - .3, w + .4, .9, 96, 31, [150, 128, 98]); bx46(x, y, w, d, 0, 78, '#a8906c'); const fy = y + d;
    for (let i = 0; i < 4; i++) { const ox = x + .7 + i * 1.55; poly([project(ox, fy, 0), project(ox + .95, fy, 0), project(ox + .95, fy, 30), project(ox, fy, 30)], '#2a221a'); }
    for (let i = 0; i <= 4; i++) { const px = x + .45 + i * 1.55; bx46(px, fy - .05, .25, .12, 0, 34, '#b49c78'); }
    bx46(x + .2, fy - .08, w - .4, .14, 34, 4, '#9a8262'); ctx.strokeStyle = '#6e5a40'; ctx.lineWidth = 2 * zoom; ctx.beginPath();
    for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16, q = project(x + w / 2 - Math.cos(a) * 1.3, fy, 44 + Math.sin(a) * 22); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke(); }
};
function part75(b) {
  if (sprZone75 !== state.zone) { SPR75.clear(); sprZone75 = state.zone; }
  scoped42(1 / heightScale42, () => {
    const key = b[6] + ':' + b[4] + ':' + b[0] + ',' + b[1], a = project(b[0], b[1], 0); let s = SPR75.get(key);
    if (!s || s.zoom !== zoom || s.dpr !== size.dpr) {
      const [x, y, w, d] = b, L = project(x, y + d, 0), R = project(x + w, y, 0), B = project(x + w, y + d, 0), ox = Math.floor(Math.min(L.x, a.x) - 24 * zoom), oy = Math.floor(Math.min(a.y, R.y, L.y) - (SPRH75[b[4]] || 60) * zoom), cw = Math.ceil(Math.max(R.x, B.x) + 24 * zoom) - ox, ch = Math.ceil(Math.max(B.y, L.y, R.y) + 20 * zoom) - oy;
      if (cw <= 0 || ch <= 0 || cw * ch > 1200 * 1200) { DRAW75[b[4]](b); return; }
      const c = s?.c || document.createElement('canvas'); c.width = Math.ceil(cw * size.dpr); c.height = Math.ceil(ch * size.dpr);
      const g = c.getContext('2d'); g.setTransform(size.dpr, 0, 0, size.dpr, -ox * size.dpr, -oy * size.dpr);
      try { withCtx37(g, () => DRAW75[b[4]](b)); } catch (e) { console.warn('under75 sprite', e); }
      s = {zoom, dpr: size.dpr, c, dx: ox - a.x, dy: oy - a.y, w: cw, h: ch}; SPR75.set(key, s);
      if (SPR75.size > 16) SPR75.delete(SPR75.keys().next().value);
    }
    ctx.drawImage(s.c, a.x + s.dx, a.y + s.dy, s.w, s.h);
    if (b[4] === 'furnace75' || b[4] === 'pan75') { const t = frameTime / 700 + b[0], p = project(b[0] + b[2] / 2, b[1] + b[3] / 2, b[4] === 'pan75' ? 14 : 42); for (let i = 0; i < 3; i++) { const k = (t + i / 3) % 1; ellipse(p.x + Math.sin(t * 2 + i) * 4 * zoom, p.y - k * 34 * zoom, 3 + k * 5, 2 + k * 3, 'rgba(120,112,100,' + (.35 * (1 - k)).toFixed(2) + ')'); } }
  });
}
for (const k of Object.keys(DRAW75)) RENDER33[k] = part75;

// ---- work, danger and trade -------------------------------------------------------------------------------------------
function facePanel75(a) {
  const S = SITE75[a.site], u = under75(), done = u.dug[a.id.slice(12)] === state.days, shored = (u.shored[a.site] || 0) >= state.days;
  const what = {loha: 'Rust-red laterite streaked with ore. Break it loose with the pick and carry it out in a basket for the smelter.', khan: 'Sound grey basalt. Drive a row of wedges, split a block and dress its faces for the fort works.', shora: 'White nitre crusts the floor and walls under the roosting bats. Scrape the earth into baskets for the leaching vats.'}[a.site];
  open(`<div class="tag">${esc(S.name)}</div><h1>${esc(a.name)}</h1><p>${esc(what)}</p>
    <p class="note">${esc(shored ? 'The roof here is shored with fresh timber.' : 'Loose rock overhead. Shoring the roof with timber makes a cave-in less likely.')}</p>
    ${btn(done ? 'Worked for today' : a.site === 'khan' ? 'Split a block' : a.site === 'shora' ? 'Scrape nitre earth' : 'Dig ore', done ? 'Come back tomorrow.' : 'Costs 20 stamina. Once a day.', 'under75:dig:' + a.id, done || state.stamina < 20, true)}
    ${a.site === 'khan' ? '' : btn('Shore up the roof', 'Uses 1 wood. Safer for three days.', 'under75:shore:' + a.site, shored || !count('wood'))}${btn('Leave', '', 'close')}`);
}
function dig75(fid) {
  const a = getActor(fid); if (!a || a.type !== 'under75face' || dist(a) > 2.3) return;
  const S = SITE75[a.site], u = under75(), key = fid.slice(12);
  if (u.dug[key] === state.days || state.stamina < 20) return;
  state.stamina -= 20; u.dug[key] = state.days; close();
  if (S.ambush && u.ambush[a.site] !== state.days && count('woodSword') && Math.random() < .2) { u.ambush[a.site] = state.days; save(); notify(a.site === 'loha' ? 'Ore thieves come down the adit!' : 'Something stirs in the dark of the cave!'); startEncounter(S.ambush); return; }
  const risk = S.risk * ((u.shored[a.site] || 0) >= state.days ? .25 : 1);
  if (Math.random() < risk) { state.hp = Math.max(5, state.hp - 15); globalThis.Codex50?.unlock('timber75'); save(); refresh();
    open(`<div class="tag">${esc(S.name)}</div><h1>Rockfall</h1><p>Loose rock gives way above you. You throw yourself clear, bruised and covered in dust. Nothing can be worked here until tomorrow.</p>${btn('Continue', '', 'close', false, true)}`); return; }
  const n = S.yield[0] + Math.floor(Math.random() * (S.yield[1] - S.yield[0] + 1));
  state.items[S.item] = count(S.item) + n; state.xp += 12; globalThis.Codex50?.unlock(S.codex); save(); refresh();
  notify({ironOre: 'Iron ore added to your satchel.', quarryStone: 'A dressed block is ready for the fort works.', saltpetre: 'Nitre earth scraped and leached into saltpetre.'}[S.item]);
}
function talk75(id) {
  const n = zone().npcs.find(v => v[0] === id); if (!n) return false;
  const a = getActor(id); if (dist(a) > 2.05) { go(id); return true; }
  const look = id.startsWith('room46_') ? id.split('_')[1] : (id.startsWith('under75_npc_') ? SITE75[id.slice(12)]?.npc : INSIDE75_PEOPLE75(id));
  const line = LINES75[look] || 'They bow and return to their work.';
  let extra = '';
  if (id === 'under75_npc_khan') extra = btn('Deliver 3 dressed blocks', 'The works pay 15 coins and remember your help.', 'under75:deliver:khan', count('quarryStone') < 3, true);
  if (id === 'under75_npc_shora') extra = btn('Send 2 saltpetre to the darukhana', 'Dry powder for the garrison: harder blows for a day.', 'under75:deliver:shora', count('saltpetre') < 2, true);
  if (id === 'under75_npc_loha') extra = btn('Smelt 4 iron ore into wootz steel', 'The lohar fires the furnace for you.', 'under75:deliver:loha', count('ironOre') < 4, true);
  open(`<div class="dialogue-head">${portraitMarkup(id)}<div><div class="tag">${esc(zone().name)}</div><h1>${esc(n[1])}</h1></div></div><p class="reply27">${esc(line)}</p>${extra}${btn('Leave', '', 'close')}`);
  return true;
}
function INSIDE75_PEOPLE75(id) { const m = /^under75_in_([a-z]+)_(\d+)$/.exec(id); return m ? INSIDE75[m[1]]?.()?.people?.[+m[2]]?.[2] : null; }
const LINES75 = {
  guard: '“No one passes without the havaldar’s word, Raje. Every key here is counted morning and evening.”',
  clerk: '“Every order goes out under the Raje’s seal and is copied into the daftar before the ink is dry.”',
  storekeeper: '“Grain in, grain out, and every measure written down. A fort that forgets its stores starves in a siege.”',
  soldier: '“We sleep with our swords beside us. When the drum sounds, the bay is empty before the second beat.”',
  maid: '“Aaisaheb rises before dawn for the tulsi puja. The house follows her rhythm.”',
  vaidya: '“Turmeric, neem and rest for the wounded. Most battles are won again in rooms like this.”',
  keeper: '“Talwar, patta, bhala and dhal — and the matchlocks kept dry. A blunt blade is a broken promise.”',
  treasurer: '“Two keys, two officers, one ledger. The hon in these chests belongs to Swarajya, not to any man.”',
  syce: '“A Bhimthadi horse is small, but it will carry a rider over the ghats when bigger horses give up.”',
  cook: '“Jowar bhakri, pithla and onion for the garrison. What the Mavals eat, the Raje eats.”',
  prisoner: '“I was taken on the road with the raiders. They say the Raje judges fairly. I hope it is true.”',
  jailer: '“The Raje’s order is plain: prisoners are fed and kept from harm until judgment.”',
  lohar: '“The red rock of these hills is full of iron. Bring me ore and charcoal, and the bellows do the rest.”',
  overseer: '“Hiroji Indulkar wants a hundred blocks before the rains. Every block you bring goes into the walls.”',
  shorewala: '“The bats make the earth rich with nitre. We leach it, boil it and send the crystals to the darukhana.”',
  miner: '“Mind the roof, Raje. The timbers are new, but the rock does not care how brave you are.”',
  vadar: '“My father cut stone for temples. Now we cut it for walls. Basalt splits true if you read the grain.”',
  gurav: '“Girijatmaj has watched over this hill since long before any fort. Light a lamp and sit a while.”'
};
function lore75(a) {
  const u = under75(), S = SITE75[a.site];
  globalThis.Codex50?.unlock(S.codex); if (a.key === 'chaitya') globalThis.Codex50?.unlock('chaitya75'); if (a.key === 'bats') globalThis.Codex50?.unlock('cave75');
  let act = '';
  if (a.key === 'ganesh') act = btn(u.rest === state.days ? 'You have rested here today' : 'Light a lamp and rest', 'Stamina restored. Once a day.', 'under75:rest', u.rest === state.days, true);
  if (a.key === 'inscr') act = btn(u.copy ? 'You have copied the inscription' : 'Copy the inscription', 'A careful copy for the scholars.', 'under75:copy', !!u.copy, true);
  open(`<div class="tag">${esc(S.name)}</div><h1>${esc(a.name)}</h1><p>${esc(LORE75[a.key] || '')}</p>${act}${btn('Continue', '', 'close', false, !act)}`);
}
INTERACT50.push(id => {
  if (modal || busy || combat) return false;
  if (String(id).startsWith('room46_') || String(id).startsWith('under75_npc_') || String(id).startsWith('under75_in_')) return talk75(id);
  if (!String(id).startsWith('under75')) return false;
  const a = getActor(id); if (!a || !['under75face', 'under75lore'].includes(a.type)) return false;
  if (dist(a) > 2.05) { go(id); return true; }
  if (a.type === 'under75face') facePanel75(a); else lore75(a);
  return true;
});
ACT50.under75 = k => {
  const [, verb, arg] = String(k).split(':'), u = under75();
  if (verb === 'dig') return dig75(arg);
  if (verb === 'shore') { if (!count('wood')) return; state.items.wood--; u.shored[arg] = state.days + 3; save(); close(); notify('Fresh timber props the roof.'); return; }
  if (verb === 'rest') { if (u.rest === state.days) return; u.rest = state.days; state.stamina = 100; state.hp = Math.min(100, state.hp + 10); save(); refresh(); close(); notify('You rest in the cool of the cave and rise refreshed.'); return; }
  if (verb === 'copy') { if (u.copy) return; u.copy = 1; state.items.inscriptionCopy = count('inscriptionCopy') + 1; globalThis.Codex50?.unlock('leni75'); save(); close(); notify('You copy the Brahmi letters line by line.'); return; }
  if (verb === 'deliver') {
    if (arg === 'khan' && count('quarryStone') >= 3) { state.items.quarryStone -= 3; state.coins += 15; state.xp += 30; notify('The blocks go up the hill to the fort works.'); }
    else if (arg === 'shora' && count('saltpetre') >= 2) { state.items.saltpetre -= 2; state.xp += 20; globalThis.Boons50?.add('powder75', {name: 'Dry gunpowder', icon: '✸', src: 'Saltpetre works', days: 1, mods: {dmg: .06}}); notify('Fresh powder for the garrison’s matchlocks.'); }
    else if (arg === 'loha' && count('ironOre') >= 4) { state.items.ironOre -= 4; state.items.steelStock = count('steelStock') + 1; state.xp += 20; notify('The bloom is hammered into a bar of steel.'); }
    else return;
    save(); refresh(); close();
  }
};

// ---- codex ------------------------------------------------------------------------------------------------------------
if (typeof Codex50 !== 'undefined') {
  Codex50.define('leni75', {cat: 'temples', title: 'Lenyadri and the caves of Junnar', text: 'Junnar has the largest group of rock-cut caves in India, more than two hundred, cut mostly between the 1st century BCE and the 3rd century CE for Buddhist monks and paid for by merchants and lay donors. At Lenyadri, across the Kukadi river from Shivneri, about thirty caves include a chaitya hall with a stupa and a vihara that is now the temple of Girijatmaj, one of the eight Ashtavinayak shrines of Ganapati.', src: 'https://en.wikipedia.org/wiki/Lenyadri'});
  Codex50.define('chaitya75', {cat: 'temples', title: 'Chaitya and vihara', text: 'A chaitya is a hall of worship with a stupa at its apsidal end and a row of pillars for walking around it; a vihara is a monastery hall with small cells for monks. The great chaitya at Karla near the Bor ghat, cut around the 1st century BCE to the 1st century CE, is the largest rock-cut chaitya in India.', src: 'https://en.wikipedia.org/wiki/Karla_Caves'});
  Codex50.define('cave75', {cat: 'customs', title: 'Caves of the Sahyadri', text: 'The Sahyadri is built of Deccan basalt laid down as lava flows about 66 million years ago. Water seeping along the joints between flows hollows out caves and overhangs, drips minerals from the roof and feeds pools that last into the dry season. Shepherds, travellers, holy men and outlaws all used them, and bats roost in the deeper ones.'});
  Codex50.define('loha75', {cat: 'weapons', title: 'Iron of the ghats', text: 'Laterite, the rust-red rock that caps the Sahyadri plateaus, is rich in iron. Village iron-workers dug ore from shallow pits and adits, smelted it with charcoal in small clay furnaces blown by bellows, and hammered the spongy bloom into bars for the smith. Deccan steel had a high reputation, and the curved talwar was the Maratha soldier’s sword.'});
  Codex50.define('khan75', {cat: 'forts', title: 'Stone for the forts', text: 'The forts were built of the hill’s own basalt. Stonecutters, many of them of the Vadar community, split blocks along rows of wedge holes and dressed them on the spot, and quarry pits were often lined to become water tanks. Tradition names Hiroji Indulkar as the builder of Raigad’s citadel before the coronation of 1674.'});
  Codex50.define('shora75', {cat: 'weapons', title: 'Saltpetre and gunpowder', text: 'Gunpowder is saltpetre, charcoal and sulphur. Saltpetre (shora) forms in nitrogen-rich earth: old village sites, cattle sheds and the floors of bat caves. Workers scraped the earth, leached it with water in pits and boiled the liquor in iron pans until crystals formed. Bihar supplied most of India’s saltpetre trade, but forts also made powder for their matchlocks and cannon locally.'});
  Codex50.define('timber75', {cat: 'customs', title: 'Working a mine', text: 'Miners propped the roof of an adit with timber sets of two posts and a cap, worked by the light of small oil lamps, and carried ore out in baskets on the head. Wheeled ore carts on rails belong to a much later age.'});
  for (const [k, [title, text]] of Object.entries(LORE46)) Codex50.define('room46_' + k, {cat: ['council', 'treasury', 'barracks', 'armoury'].includes(k) ? 'forts' : 'customs', title, text});
}
let zone75 = '';
setInterval(() => {
  if (typeof state === 'undefined' || !state || loading13 || state.zone === zone75) return;
  zone75 = state.zone; const s = ZONES[zone75]?.under75; if (s) { globalThis.Codex50?.unlock(SITE75[s].codex); if (s === 'shora') globalThis.Codex50?.unlock('cave75'); }
}, 500);

// ---- missions -----------------------------------------------------------------------------------------------------------
if (typeof addSaga50 === 'function') {
  addNpc50('hiroji', ['Hiroji Indulkar', 'Builder of Raigad', 'elder', '#e8dcc0', '#7a5a3a', '#e6d3a6']);
  addSaga50({id: 'loha75', kind: 'errand', title: 'Iron for the Mavals', year: '1659', ch: 'pratapgad', stages: [
    ['talk', 'smith', 'pratapgad', 'The blacksmith wipes soot from his eyes. “Afzal Khan’s army climbs the ghats, and half the Mavals carry sickles. Iron, Raje. The Lohars dig it from the red hills nearby.”', 'I will bring iron'],
    ['bring', 'smith', 'pratapgad', 'The forge is roaring. “Four loads of ore and I will have blades by the new moon.”', {item: 'ironOre', n: 4}],
    ['talk', 'smith', 'pratapgad', '“Good red iron. Every blade I make from it will remember these hills.”', 'Return to the road']
  ], reward: {xp: 180, coins: 14}});
  addSaga50({id: 'khan75', kind: 'errand', title: 'The stones of Raigad', year: '1662–1674', ch: 'raigad', stages: [
    ['talk', 'hiroji', 'raigad', 'Hiroji Indulkar unrolls his plans on a block of basalt. “A capital needs walls, a market and a palace, and all of it must come out of this hill. Cut stone with the Vadars in the quarry.”', 'Show me the quarry'],
    ['bring', 'hiroji', 'raigad', '“Four dressed blocks for the steps of the Jagadishwar temple. Tradition says I asked for only one thing in return: my name on a step, where the devotees walk.”', {item: 'quarryStone', n: 4}],
    ['talk', 'hiroji', 'raigad', '“A builder’s name belongs under the feet of those who come to pray. Thank you, Raje.”', 'Walk the walls']
  ], reward: {xp: 220, coins: 20}});
  addSaga50({id: 'shora75', kind: 'errand', title: 'Powder for Purandar', year: '1665', ch: 'purandar', stages: [
    ['talk', 'murarbaji', 'purandar', 'Murarbaji Deshpande studies the Mughal camps below. “Jai Singh has brought cannon. Our matchlocks are only as good as our powder, and the powder is only as good as the saltpetre.”', 'Where is it found?'],
    ['bring', 'murarbaji', 'purandar', '“The bat cave under the hill is white with nitre. Three measures of saltpetre for the darukhana, Raje.”', {item: 'saltpetre', n: 3}],
    ['talk', 'murarbaji', 'purandar', '“Dry powder and steady hands. Purandar will make them pay for every step up this hill.”', 'Hold the walls']
  ], reward: {xp: 200, coins: 12, boon: {id: 'powder75', name: 'Dry gunpowder', icon: '✸', days: 1, mods: {dmg: .06}}}});
  addSaga50({id: 'leni75', kind: 'errand', title: 'Letters in the rock', year: 'c. 1640', ch: 'puneRebuild', stages: [
    ['talk', 'jijabai', 'fort', 'Jijabai points across the river to the caves of Lenyadri. “The old monks cut their names into the rock. A ruler should know who walked this land before him. Bring me a copy of their letters.”', 'I will go, Aaisaheb'],
    ['bring', 'jijabai', 'fort', '“Read it to me, slowly.”', {item: 'inscriptionCopy', n: 1, keep: true}],
    ['talk', 'jijabai', 'fort', '“Merchants and monks gave caves so that strangers could shelter. Swarajya must be such a gift too.”', 'Remember it']
  ], reward: {xp: 140, coins: 6}});
}
