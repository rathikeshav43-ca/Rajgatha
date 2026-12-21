// Placement rules (Phase 2): where military and civic props may stand.
// Function declarations only: they are hoisted, so runtime/320 and runtime/370 can call them during boot.
//   wallGuns45 — cannons stand ON the rampart walkway (wall centre line, raised to wall-top height at draw time),
//                barrel facing out over the outer edge. Never in open ground.
//   besideHall45 — elephants and similar stand beside the palace/hall forecourt, not in the middle of nowhere.

function fortCentre45(z) {
  const inner = z.buildings.length ? z.buildings : z.walls;
  if (!inner.length) return [(z.width || 48) / 2, (z.height || 34) / 2];
  let sx = 0, sy = 0, n = 0;
  for (const b of inner) { const a = b[2] * b[3]; sx += (b[0] + b[2] / 2) * a; sy += (b[1] + b[3] / 2) * a; n += a; }
  return [sx / n, sy / n];
}

// Up to `count` cannon positions along the INNER face of the fort walls, spaced >= 5 tiles apart and from `taken`.
function wallGuns45(z, id, count, taken = []) {
  if (!z?.walls?.length || count <= 0) return [];
  const [cx, cy] = fortCentre45(z), prot = protected10(id, z) || [], cand = [];
  for (const r of z.walls) {
    const horiz = r[2] >= r[3], len = horiz ? r[2] : r[3];
    if (len < 3) continue; // short stubs are gate jambs and towers, not gun platforms
    for (let t = 1.5; t < len - 1; t += 2.5) {
      const wx = horiz ? r[0] + t : r[0] + r[2] / 2, wy = horiz ? r[1] + r[3] / 2 : r[1] + t;
      if (r[4] === 'rock24') continue; // natural cliff, not masonry
      // the gun faces away from the fort centre, across the wall
      const sx = horiz ? 0 : Math.sign(cx - wx) || 1, sy = horiz ? Math.sign(cy - wy) || 1 : 0, x = wx, y = wy;
      if (roadAt14(z, x, y) || prot.some(p => Math.hypot(x - p[0], y - p[1]) < 3)) continue;
      // outer walls first: farther from the centre = on the perimeter
      cand.push({x, y, heading42: Math.atan2(-sy, -sx), score: Math.hypot(x - cx, y - cy), wall: r[4] || ''});
    }
  }
  cand.sort((a, b) => b.score - a.score);
  const out = [], all = taken.slice();
  for (const c of cand) {
    if (out.length >= count) break;
    if (all.some(a => Math.hypot(a.x - c.x, a.y - c.y) < 5)) continue;
    const gun = {x: c.x, y: c.y, height: 1.15, kind: 'cannon28', img: art21.cannon28, heading42: c.heading42, placed45: 'wall', wall45: c.wall};
    out.push(gun); all.push(gun);
  }
  return out;
}

// A spot in front of the largest palace/hall/court building (its forecourt), for ceremonial animals and props.
function besideHall45(z, id, taken = []) {
  const halls = z.buildings.filter(b => /palace|hall|court|darbar|sadar/i.test(b[5] || '')).sort((a, b) => b[2] * b[3] - a[2] * a[3]);
  const prot = protected10(id, z) || [];
  for (const b of halls) for (const [x, y] of [[b[0] - 1.6, b[1] + b[3] * .5], [b[0] + b[2] + 1.6, b[1] + b[3] * .5], [b[0] + b[2] * .2, b[1] + b[3] + 1.8], [b[0] + b[2] * .8, b[1] + b[3] + 1.8]]) {
    if (!freeLocal25(z, x, y) || roadAt14(z, x, y) || prot.some(p => Math.hypot(x - p[0], y - p[1]) < 3)) continue;
    if (taken.some(a => Math.hypot(a.x - x, a.y - y) < 3)) continue;
    return {x, y, heading42: Math.atan2(b[1] + b[3] / 2 - y, b[0] + b[2] / 2 - x) + Math.PI / 2};
  }
  return null;
}

// Height (projection px) of the rampart walkway a wall-mounted prop stands on. Matches the wall painters:
// parapets (runtime/540) 17 · profiled hill forts (380/540) 54–78 · ordinary walls (020 × 520 scale) ≈ 50.
function wallTop45(a) {
  if (a.wall45 === 'parapet44') return 17;
  if (typeof fortProfiles31 !== 'undefined' && fortProfiles31[state.zone]) return state.zone === 'fort' ? 69 : state.zone === 'panhala' ? 54 : 78;
  return 50;
}

// Water sites: the drawn model and collision footprint follow the site's name, so a "pond" is never a well.
// Returns options, largest first; the placer takes the first that fits (a smaller tank is still a tank).
function waterKind45(name = '') {
  const well = {kind: 'well', w: 1.2, d: 1.2, r: .85}, cistern = {kind: 'cistern45', w: 2.4, d: 1.8, r: 1.5},
    tank = {kind: 'tank45', w: 3.2, d: 3.2, r: 2.0}, smallTank = {kind: 'tank45s', w: 2.0, d: 2.0, r: 1.3};
  if (/well|water stop|vihir/i.test(name)) return [well];
  if (/cistern|storage|rock-cut|tanke/i.test(name)) return [cistern, smallTank];
  return [tank, smallTank]; // tank, pond, pool, basin, reservoir, sagar, moat
}

// Temporary quest props are removed once the quest that needs them is finished, so training rings, dummies,
// targets and checkpoint flags do not litter the world for the rest of the game. Read by syncSites (runtime/590).
//   zone: [[quest id that must be complete, [landmark ids]], …]
const RETIRE45 = {
  fort: [['lesson', ['ring', 'dummy', 'target1', 'target2', 'target3']], // "The first lesson": training yard, dummy, targets
         ['road', ['gate']]],                                            // "Master the road": riding checkpoint flag
};
function questDone45(id) { const i = QUESTS.findIndex(q => q.id === id); return i >= 0 && state.q > i; }
function retired45(zoneId, landmarkId) {
  for (const [quest, ids] of RETIRE45[zoneId] || []) if (ids.includes(landmarkId) && questDone45(quest)) return true;
  return false;
}
function retireProps45() {
  for (const id of Object.keys(RETIRE45)) { const z = ZONES[id]; if (z) z.landmarks = z.landmarks.filter(l => !retired45(id, l.id)); }
}
