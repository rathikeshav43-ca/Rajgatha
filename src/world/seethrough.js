// See-through buildings (called from depthDraw16, runtime/180).
// "Focus" = Shivaji plus every character within SEE_RADIUS45 tiles of him. A building (house, palace, temple, shop,
// granary, stable, barracks...) that is drawn after a focus (so it stands in front of it) and overlaps that focus on
// screen is drawn at SEE_ALPHA45, so nobody near the player can be hidden inside a town.
// Only buildings fade. Walls, gates, towers, trees, rocks, carts and props stay solid; when one of those hides
// Shivaji, his outline is drawn over it instead (rgCover in world/solids.js, used by the last render in runtime/580).
const SEE_RADIUS45 = 6, SEE_ALPHA45 = .3;
// Building kinds as they appear in draw items' rect[4] (z.buildings rows). Wells, stepwells, cave blocks, indoor
// furniture and wall pieces (rect[4] undefined / parapet44 / rock24 / caveRock49) are not buildings.
const SEE_BUILDING45 = /^(palace|stone|house|stable|stall30|ws35|hut33|home33|haveli33|chavdi33|temple33|shrine33|school33|barrack33|granary33|mosque33|godown33|chhatri33|temple70|vimana70|gopuram70)$/;
const seeBuilding45 = a => !!a.rect && typeof a.rect[4] === 'string' && SEE_BUILDING45.test(a.rect[4]);
// The fade is eased (about 0.15 s each way) per building, so walking past a house never makes it blink on and off.
const seeFade45 = new Map(), seeClock45 = {t: null, f: 1};
function seeThroughPlan45(ordered) {
  if (viewMode !== 'iso' || zone().indoor || !ordered.some(seeBuilding45)) return () => 1;
  const dt = seeClock45.t === null ? 1 : Math.min(.25, Math.max(0, (frameTime - seeClock45.t) / 1000));
  seeClock45.t = frameTime; const ease = 1 - Math.exp(-dt * 14);
  if (seeFade45.size > 400) for (const [k, v] of seeFade45) if (v > .999) seeFade45.delete(k);
  const focus = [];
  ordered.forEach((a, i) => {
    const who = a.player ? {x: state.x, y: state.y} : a.actor;
    if (!who || !Number.isFinite(who.x) || (!a.player && Math.hypot(who.x - state.x, who.y - state.y) > SEE_RADIUS45)) return;
    const p = project(who.x, who.y), w = 13 * zoom, h = (a.player ? 46 : 42) * zoom;
    focus.push({i, box: [p.x - w, p.y - h, p.x + w, p.y + 4]});
  });
  return (a, i) => {
    if (!seeBuilding45(a)) return 1; // only buildings ever fade
    let b = null, target = 1;
    for (const f of focus) {
      if (i <= f.i) continue; // drawn before the focus, so it cannot cover it
      b ??= bounds16(a);
      if (b[0] < f.box[2] && b[2] > f.box[0] && b[1] < f.box[3] && b[3] > f.box[1]) { target = SEE_ALPHA45; break; }
    }
    const key = state.zone + '|' + a.rect[0] + '|' + a.rect[1] + '|' + a.rect[2] + '|' + a.rect[3], old = seeFade45.get(key);
    if (old === undefined) { if (target < 1) seeFade45.set(key, target); return target; } // first seen: no fade-in from nothing
    const v = Math.abs(target - old) < .004 ? target : old + (target - old) * ease;
    seeFade45.set(key, v); return v;
  };
}
