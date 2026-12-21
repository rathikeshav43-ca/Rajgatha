// See-through objects (called from depthDraw16, runtime/180).
// "Focus" = Shivaji plus every character within SEE_RADIUS45 tiles of him. Any building, wall, tree or prop that is
// drawn after a focus (so it stands in front of it) and overlaps that focus on screen is drawn at SEE_ALPHA45, so
// nobody near the player can be hidden by a gate, a wall or a house.
const SEE_RADIUS45 = 6, SEE_ALPHA45 = .3;
function seeThroughPlan45(ordered) {
  if (viewMode !== 'iso') return () => 1;
  const focus = [];
  ordered.forEach((a, i) => {
    const who = a.player ? {x: state.x, y: state.y} : a.actor;
    if (!who || !Number.isFinite(who.x) || (!a.player && Math.hypot(who.x - state.x, who.y - state.y) > SEE_RADIUS45)) return;
    const p = project(who.x, who.y), w = 13 * zoom, h = (a.player ? 46 : 42) * zoom;
    focus.push({i, box: [p.x - w, p.y - h, p.x + w, p.y + 4]});
  });
  if (!focus.length) return () => 1;
  return (a, i) => {
    if (a.player || a.actor) return 1; // never fade people
    let b = null;
    for (const f of focus) {
      if (i <= f.i) continue; // drawn before the focus, so it cannot cover it
      b ??= bounds16(a);
      if (b[0] < f.box[2] && b[2] > f.box[0] && b[1] < f.box[3] && b[3] > f.box[1]) return SEE_ALPHA45;
    }
    return 1;
  };
}
