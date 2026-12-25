// Particles and physics feel. One pooled particle system (typed arrays, swap-remove, no per-frame allocation of
// particles) drawn in one batched pass after the world (normal blend, then additive), world-anchored with project(),
// culled off-screen, capped at 300 live particles on phones (fewer when the adaptive resolution steps down, perf45.cap)
// and 600 on PC. Plus ballistic projectiles (arrows, cannonballs) with ground shadows, knockback/stagger on hits,
// horse inertia (state in ride50, used by update in runtime/030) and a shared wind value (wind50, read by flag33).
//   FX50.burst(kind, x, y, {n, z, speed, up, spread, size})   kinds: spark flash dust smoke fire ember incense splash ripple petal firefly trail
//   FX50.shoot(x0, y0, z0, x1, y1, z1, kind, onLand)          kind 'arrow' | 'ball'; onLand 'dust' | 'flash' | 'smoke' | null
// Hooks (one line each, guarded): runtime/540 update wrapper → fxTick50(dt), render wrapper → fxDraw50(),
//   tickBattle44 unit hits → fxUnitHit50; runtime/550 strikeEncounter45 → fxHit50, enemyStrike45 → fxPlayerHit50;
//   runtime/030 update (horse inertia, ride50); runtime/390 flag33 (wind50).
globalThis.wind50 = {s: .35};
globalThis.ride50 = {x: 0, y: 0, r: 0};
const FXN50 = 600;
const fxX = new Float32Array(FXN50), fxY = new Float32Array(FXN50), fxZ = new Float32Array(FXN50), fxVX = new Float32Array(FXN50), fxVY = new Float32Array(FXN50),
  fxVZ = new Float32Array(FXN50), fxL = new Float32Array(FXN50), fxM = new Float32Array(FXN50), fxS = new Float32Array(FXN50), fxK = new Uint8Array(FXN50);
let fxN50 = 0;
// kind: [blend 0 normal / 1 additive, gravity px/s², drag per s, grow per s, alpha, draw 0 sprite / 1 streak / 2 ring / 3 petal, sprite colour]
const FXK50 = {
  spark: [1, 260, 1.5, 0, 1, 1, '#ffd36b'], flash: [1, 0, 0, 1.2, .65, 0, '#fff1c0'], dust: [0, -6, 2.2, 1.6, .38, 0, '#b88a5e'],
  smoke: [0, -14, 1.2, 1.1, .34, 0, '#8e8a84'], fire: [1, -40, 2, -.6, .85, 0, '#ff8a2a'], ember: [1, -22, .6, -.4, 1, 0, '#ffb347'],
  incense: [0, -12, .4, .9, .22, 0, '#d8d2c8'], splash: [0, 300, .5, 0, .7, 0, '#cfe3ea'], ripple: [0, 0, 0, 2.2, .55, 2, '#d9ecf0'],
  petal: [0, 18, .2, 0, .95, 3, '#e8608a'], firefly: [1, 0, .3, 0, 1, 0, '#d8ff7a'], trail: [1, 0, 3, 0, .5, 0, '#fff4d0']
};
const FXNAME50 = Object.keys(FXK50), FXI50 = Object.fromEntries(FXNAME50.map((k, i) => [k, i])), FXT50 = FXNAME50.map(k => FXK50[k]);
const fxSprite50 = FXT50.map(([, , , , , , col]) => {
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, col); r.addColorStop(.45, col + 'cc'); r.addColorStop(1, col + '00'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return c;
});
function fxCap50() { return typeof phone45 !== 'undefined' && phone45 ? Math.round(300 * (perf45.cap >= 1.5 ? 1 : perf45.cap >= 1.25 ? .6 : .4)) : FXN50; }
function fxAdd50(k, x, y, z, vx, vy, vz, life, size) {
  if (fxN50 >= fxCap50()) return -1;
  const i = fxN50++; fxK[i] = k; fxX[i] = x; fxY[i] = y; fxZ[i] = z; fxVX[i] = vx; fxVY[i] = vy; fxVZ[i] = vz; fxL[i] = life; fxM[i] = life; fxS[i] = size; return i;
}
const FX50 = {
  burst(kind, x, y, o = {}) {
    const k = FXI50[kind]; if (k === undefined || !Number.isFinite(x)) return;
    const n = o.n ?? 6, z = o.z ?? 6, sp = o.speed ?? 1, up = o.up ?? 40, size = o.size ?? 6, life = o.life ?? .7;
    for (let j = 0; j < n; j++) {
      const a = Math.random() * 6.283, v = sp * (.4 + Math.random() * .8);
      fxAdd50(k, x + (Math.random() - .5) * (o.spread ?? .2), y + (Math.random() - .5) * (o.spread ?? .2), z, Math.cos(a) * v, Math.sin(a) * v, up * (.5 + Math.random()), life * (.7 + Math.random() * .6), size * (.7 + Math.random() * .6));
    }
  },
  shoot(x0, y0, z0, x1, y1, z1, kind = 'arrow', onLand = 'dust') { shoot50(x0, y0, z0, x1, y1, z1, kind === 'ball' ? 1 : 0, onLand); },
  count: () => fxN50
};
globalThis.FX50 = FX50;
// ---- projectiles: ballistic arc u∈[0,1]: position lerp, height lerp + peak·4u(1−u); shadow on the ground ----
const PJN50 = 48, pj50 = {x0: new Float32Array(PJN50), y0: new Float32Array(PJN50), z0: new Float32Array(PJN50), x1: new Float32Array(PJN50), y1: new Float32Array(PJN50),
  z1: new Float32Array(PJN50), t: new Float32Array(PJN50), d: new Float32Array(PJN50), pk: new Float32Array(PJN50), k: new Uint8Array(PJN50), land: new Uint8Array(PJN50)};
let pjN50 = 0; const PJA50 = Object.values(pj50);
const LAND50 = {dust: 1, flash: 2, smoke: 3};
function shoot50(x0, y0, z0, x1, y1, z1, k, onLand) {
  if (pjN50 >= PJN50) return;
  const i = pjN50++, dist = Math.hypot(x1 - x0, y1 - y0);
  pj50.x0[i] = x0; pj50.y0[i] = y0; pj50.z0[i] = z0; pj50.x1[i] = x1; pj50.y1[i] = y1; pj50.z1[i] = z1; pj50.t[i] = 0;
  pj50.d[i] = k ? .55 + dist * .08 : .12 + dist * .055; pj50.pk[i] = k ? 18 + dist * 5 : 6 + dist * 2.2; pj50.k[i] = k; pj50.land[i] = LAND50[onLand] || 0;
}
function pjPos50(i, u, out) {
  out.x = pj50.x0[i] + (pj50.x1[i] - pj50.x0[i]) * u; out.y = pj50.y0[i] + (pj50.y1[i] - pj50.y0[i]) * u;
  out.z = pj50.z0[i] + (pj50.z1[i] - pj50.z0[i]) * u + pj50.pk[i] * 4 * u * (1 - u);
}
const pjA50 = {x: 0, y: 0, z: 0}, pjB50 = {x: 0, y: 0, z: 0};
// ---- per-frame update ----
let fxEnvZone50 = '', fxSites50 = [], fxCannons50 = [], fxAcc50 = {rain: 0, step: 0, gallop: 0, site: 0, fly: 0, petal: 0, horse: 0, cannon: 2}, fxKB50 = {x: 0, y: 0, t: 0};
function fxTick50(dt) {
  if (!dt || typeof state === 'undefined' || !state) return;
  if (modal && !battle44) return;
  // particles
  for (let i = 0; i < fxN50; i++) {
    const T = FXT50[fxK[i]], dr = Math.max(0, 1 - T[2] * dt);
    fxL[i] -= dt;
    if (fxL[i] <= 0) { const j = --fxN50; fxK[i] = fxK[j]; fxX[i] = fxX[j]; fxY[i] = fxY[j]; fxZ[i] = fxZ[j]; fxVX[i] = fxVX[j]; fxVY[i] = fxVY[j]; fxVZ[i] = fxVZ[j]; fxL[i] = fxL[j]; fxM[i] = fxM[j]; fxS[i] = fxS[j]; i--; continue; }
    fxVX[i] *= dr; fxVY[i] *= dr; fxVZ[i] -= T[1] * dt;
    if (fxK[i] === FXI50.petal) { fxVX[i] += Math.sin(fxL[i] * 3 + i) * .9 * dt + wind50.s * .25 * dt; fxVZ[i] = Math.max(fxVZ[i], -22); }
    if (fxK[i] === FXI50.firefly) { fxVX[i] += (Math.random() - .5) * 2 * dt; fxVY[i] += (Math.random() - .5) * 2 * dt; fxVZ[i] = Math.sin(fxL[i] * 2 + i) * 6; }
    fxX[i] += fxVX[i] * dt; fxY[i] += fxVY[i] * dt; fxZ[i] += fxVZ[i] * dt;
    if (fxZ[i] < 0) { fxZ[i] = 0; if (fxK[i] === FXI50.splash || fxK[i] === FXI50.spark) fxL[i] = Math.min(fxL[i], .05); if (fxK[i] === FXI50.petal) { fxVX[i] = fxVY[i] = 0; } }
  }
  // projectiles
  for (let i = 0; i < pjN50; i++) {
    pj50.t[i] += dt;
    const u = pj50.t[i] / pj50.d[i];
    if (pj50.k[i] === 0 && fxN50 < fxCap50() * .8) { pjPos50(i, Math.min(1, u), pjA50); fxAdd50(FXI50.trail, pjA50.x, pjA50.y, pjA50.z, 0, 0, 0, .14, 3); }
    if (u >= 1) {
      const x = pj50.x1[i], y = pj50.y1[i], L = pj50.land[i];
      if (L === 1) FX50.burst('dust', x, y, {n: pj50.k[i] ? 10 : 3, z: 2, speed: pj50.k[i] ? 1.4 : .5, up: 16, size: pj50.k[i] ? 12 : 6, life: .9});
      if (L === 2) { FX50.burst('flash', x, y, {n: 1, z: 22, speed: 0, up: 0, size: 14, life: .16}); FX50.burst('spark', x, y, {n: 3, z: 22, speed: 1.2, up: 40, size: 2, life: .3}); }
      if (pj50.k[i] === 1) FX50.burst('smoke', x, y, {n: 4, z: 4, speed: .4, up: 10, size: 14, life: 1.6});
      const j = --pjN50; for (const a of PJA50) a[i] = a[j]; i--;
    }
  }
  // knockback (units and the player) — short slides that respect walls
  const Z = zone();
  if (fxKB50.t > 0) { const s = Math.min(dt, fxKB50.t); fxKB50.t -= s; const nx = state.x + fxKB50.x * s, ny = state.y + fxKB50.y * s; if (segment16(Z, state.x, state.y, nx, ny)) { state.x = nx; state.y = ny; } else fxKB50.t = 0; }
  if (battle44) for (const u of battle44.units) if (u.kbt50 > 0) { const s = Math.min(dt, u.kbt50); u.kbt50 -= s; const nx = u.x + u.kbx50 * s, ny = u.y + u.kby50 * s; if (segment16(Z, u.x, u.y, nx, ny)) { u.x = nx; u.y = ny; } else u.kbt50 = 0; }
  // environment
  let Wx = null; try { Wx = env37.weather ? weather37() : null; } catch (e) {}
  wind50.s = Math.max(.1, Math.min(1, Wx ? .25 + Wx.wind * .75 : .35));
  if (viewMode !== 'iso' || Z.indoor) return;
  fxEnv50(dt, Z, Wx);
}
function fxEnv50(dt, Z, Wx) {
  if (fxEnvZone50 !== state.zone) {
    fxEnvZone50 = state.zone;
    fxSites50 = Z.landmarks.filter(a => a.type === 'faith70' || a.type === 'camp');
    let cs = []; try { cs = (extraMilitary28[state.zone] || []).filter(o => o.kind === 'cannon28'); } catch (e) {}
    fxCannons50 = cs;
  }
  const A = fxAcc50, R = 9 / zoom, night = darkness(), rain = Wx ? Wx.rain : 0, cap = fxCap50();
  // rain: splashes on the ground, rings on water
  if (rain > .15) {
    A.rain += dt * rain * (cap > 200 ? 40 : 18);
    while (A.rain >= 1) {
      A.rain--;
      const x = cam.x + (Math.random() - .5) * R * 2.2, y = cam.y + (Math.random() - .5) * R * 2.2;
      if (x < 0 || y < 0 || x > (Z.width || W) || y > (Z.height || H)) continue;
      let wet = false; for (const b of Z.water) if (x >= b[0] && x < b[0] + b[2] && y >= b[1] && y < b[1] + b[3]) { wet = true; break; }
      if (wet) fxAdd50(FXI50.ripple, x, y, 0, 0, 0, 0, .7, 3);
      else fxAdd50(FXI50.splash, x, y, 1, (Math.random() - .5) * .3, (Math.random() - .5) * .3, 30 + Math.random() * 30, .35, 2);
    }
  }
  // Shivaji: gallop dust, footstep puffs on dry ground, rings and spray when wading a ford
  if (playerMoving49) {
    let inWater = false; for (const b of Z.water) if (state.x >= b[0] && state.x < b[0] + b[2] && state.y >= b[1] && state.y < b[1] + b[3]) { inWater = true; break; }
    const bx = state.x - Math.cos(state.yaw || 0) * .5, by = state.y - Math.sin(state.yaw || 0) * .5;
    if (inWater) {
      A.step += dt * (state.horse ? 8 : 4);
      while (A.step >= 1) { A.step--; fxAdd50(FXI50.ripple, state.x, state.y, 0, 0, 0, 0, .8, 4); FX50.burst('splash', bx, by, {n: 3, z: 3, speed: .6, up: 60, size: 3, life: .45}); }
    } else if (rain < .15) {
      const rate = state.horse ? (gallopActive() ? 20 : 11) : sprinting30 ? 3.4 : 2.2;
      A.step += dt * rate;
      while (A.step >= 1) { A.step--; FX50.burst('dust', bx, by, {n: state.horse ? 2 : 1, z: 2, speed: .35, up: 8, size: state.horse ? 9 : 5, life: state.horse ? 1 : .6}); }
    }
  }
  // horses of the army and of escorts
  if (rain < .15 && cap > 120) {
    A.horse += dt * 5;
    if (A.horse >= 1) {
      A.horse = 0;
      const list = battle44?.z === state.zone ? battle44.units : (typeof agents12 !== 'undefined' && agents12.zone === state.zone ? agents12.followers : null);
      if (list) for (const u of list) if (u.moving && (u.riding44 || u.kind === 'cavalry') && Math.abs(u.x - cam.x) < R && Math.abs(u.y - cam.y) < R) FX50.burst('dust', u.x, u.y, {n: 1, z: 2, speed: .3, up: 8, size: 8, life: .9});
    }
  }
  // temples (incense, deepmala embers at night) and camps (smoke, embers at night)
  A.site += dt * 3;
  if (A.site >= 1) {
    A.site = 0;
    for (const s of fxSites50) {
      if (Math.abs(s.x - cam.x) > R * 1.3 || Math.abs(s.y - cam.y) > R * 1.3) continue;
      if (s.type === 'faith70') { fxAdd50(FXI50.incense, s.x + (Math.random() - .5) * .3, s.y - .6, 10, wind50.s * .15, 0, 10, 2.4, 5); if (night > .3) fxAdd50(FXI50.ember, s.x + (Math.random() - .5) * 1.4, s.y - .8, 14, 0, 0, 14, 1.4, 3); }
      else { fxAdd50(FXI50.smoke, s.x, s.y, 8, wind50.s * .2, 0, 14, 2.2, 9); if (night > .3) { fxAdd50(FXI50.ember, s.x, s.y, 6, (Math.random() - .5) * .3, (Math.random() - .5) * .3, 26, 1.2, 3); fxAdd50(FXI50.fire, s.x, s.y, 3, 0, 0, 8, .5, 7); } }
    }
  }
  // fireflies at night in wooded country
  if (night > .45 && Z.world25 && cap > 120) {
    const L = LAND45.get(Z);
    if (L === 'dense' || L === 'shola' || L === 'valley' || L === 'pass') {
      A.fly += dt * 3;
      if (A.fly >= 1) { A.fly = 0; let n = 0; for (let i = 0; i < fxN50; i++) if (fxK[i] === FXI50.firefly) n++; if (n < 26) fxAdd50(FXI50.firefly, cam.x + (Math.random() - .5) * R * 2, cam.y + (Math.random() - .5) * R * 2, 10 + Math.random() * 14, 0, 0, 0, 4 + Math.random() * 3, 4); }
    }
  }
  // falling petals: a festival in town, or the days of the coronation at Raigad
  let fest = false; try { fest = typeof fest70 === 'function' && !!fest70() && !!(typeof plan33 !== 'undefined' && plan33[state.zone]); } catch (e) {}
  if (!fest && state.zone === 'raigad') { try { fest = (Codex50.book().ev_coronation || -9) >= state.days - 1; } catch (e) {} }
  if (fest) {
    A.petal += dt * (cap > 200 ? 9 : 4);
    while (A.petal >= 1) { A.petal--; fxAdd50(FXI50.petal, cam.x + (Math.random() - .5) * R * 2, cam.y + (Math.random() - .5) * R * 2 - 2, 70 + Math.random() * 40, (Math.random() - .5) * .2, (Math.random() - .5) * .2, -10, 6, 3); }
  }
  // fort cannons fire over the walls during a battle: muzzle fire and smoke, a ball in a high arc landing in dust
  if (battle44?.z === state.zone && fxCannons50.length) {
    A.cannon -= dt;
    if (A.cannon <= 0) {
      A.cannon = 2.5 + Math.random() * 3;
      const near = fxCannons50.filter(c => Math.abs(c.x - cam.x) < R * 1.6 && Math.abs(c.y - cam.y) < R * 1.6);
      const c = near[Math.floor(Math.random() * near.length)];
      if (c) {
        const top = typeof wallTop45 === 'function' ? wallTop45(c) : 20, h = c.heading42 ?? Math.random() * 6.28;
        FX50.burst('fire', c.x, c.y, {n: 3, z: top + 6, speed: .6, up: 10, size: 10, life: .25});
        FX50.burst('smoke', c.x, c.y, {n: 6, z: top + 6, speed: .5, up: 12, size: 14, life: 2});
        const foes = battle44.units.filter(u => u.enemy44 && u.hp > 0), f = foes[Math.floor(Math.random() * foes.length)];
        const tx = f ? f.x + (Math.random() - .5) * 3 : c.x + Math.cos(h) * 7, ty = f ? f.y + (Math.random() - .5) * 3 : c.y + Math.sin(h) * 7;
        shoot50(c.x, c.y, top + 6, tx, ty, 0, 1, 'dust');
      }
    }
  }
}
// ---- draw: normal-blend sprites, then additive sprites; streaks, rings and petals in batched paths ----
function fxDraw50() {
  if ((!fxN50 && !pjN50) || viewMode !== 'iso' || zone().indoor) return;
  const zm = zoom, w = size.w, h = size.h;
  ctx.save();
  for (let pass = 0; pass < 2; pass++) {
    ctx.globalCompositeOperation = pass ? 'lighter' : 'source-over';
    for (let i = 0; i < fxN50; i++) {
      const T = FXT50[fxK[i]]; if (T[0] !== pass || T[5] !== 0) continue;
      const p = project(fxX[i], fxY[i], fxZ[i]); if (p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) continue;
      const age = 1 - fxL[i] / fxM[i], s = Math.max(1, fxS[i] * (1 + T[3] * age) * zm);
      let a = T[4] * (age < .15 ? age / .15 : 1 - (age - .15) / .85);
      if (fxK[i] === FXI50.firefly) a = .5 + .5 * Math.sin(fxL[i] * 5 + i);
      if (fxK[i] === FXI50.ember) a *= .6 + .4 * Math.sin(fxL[i] * 20 + i);
      ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.drawImage(fxSprite50[fxK[i]], p.x - s, p.y - s, s * 2, s * 2);
    }
  }
  ctx.globalAlpha = 1;
  // sparks: short additive streaks along their motion
  ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 1.6 * zm; ctx.beginPath();
  for (let i = 0; i < fxN50; i++) if (fxK[i] === FXI50.spark) { const p = project(fxX[i], fxY[i], fxZ[i]); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (fxVX[i] - fxVY[i]) * 5 * zm, p.y - (fxVX[i] + fxVY[i]) * 2.5 * zm + fxVZ[i] * .03 * zm); }
  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
  // ripples
  ctx.strokeStyle = 'rgba(225,240,245,.55)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = 0; i < fxN50; i++) if (fxK[i] === FXI50.ripple) { const p = project(fxX[i], fxY[i], 0), r = fxS[i] * (1 + 2.2 * (1 - fxL[i] / fxM[i])) * zm; if (p.x < -20 || p.x > w + 20 || p.y < -20 || p.y > h + 20) continue; ctx.moveTo(p.x + r, p.y); ctx.ellipse(p.x, p.y, r, r * .45, 0, 0, 6.283); }
  ctx.stroke();
  // petals: pink and marigold, turning as they fall
  for (let c = 0; c < 2; c++) {
    ctx.fillStyle = c ? '#f2a516' : '#e8608a'; ctx.beginPath();
    for (let i = c; i < fxN50; i++) if (fxK[i] === FXI50.petal && (i & 1) === c) { const p = project(fxX[i], fxY[i], fxZ[i]); if (p.x < -10 || p.x > w + 10 || p.y < -10 || p.y > h + 10) continue; const r = 2.6 * zm; ctx.moveTo(p.x + r, p.y); ctx.ellipse(p.x, p.y, r, Math.max(.4, r * Math.abs(Math.sin(fxL[i] * 4 + i))), fxL[i] + i, 0, 6.283); }
    ctx.fill();
  }
  // projectiles: ground shadow, then the arrow shaft or the ball
  for (let i = 0; i < pjN50; i++) {
    const u = Math.min(1, pj50.t[i] / pj50.d[i]); pjPos50(i, u, pjA50); pjPos50(i, Math.max(0, u - .07), pjB50);
    const sh = project(pjA50.x, pjA50.y, 0), p = project(pjA50.x, pjA50.y, pjA50.z);
    if (p.x < -40 || p.x > w + 40 || p.y < -60 || p.y > h + 40) continue;
    ctx.fillStyle = 'rgba(20,28,20,.28)'; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, (pj50.k[i] ? 4 : 3) * zm, (pj50.k[i] ? 2 : 1) * zm, 0, 0, 6.283); ctx.fill();
    if (pj50.k[i]) { ctx.fillStyle = '#2a2622'; ctx.beginPath(); ctx.arc(p.x, p.y, 3 * zm, 0, 6.283); ctx.fill(); }
    else { const q = project(pjB50.x, pjB50.y, pjB50.z); ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 1.5 * zm; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
  }
  ctx.restore();
}
// ---- combat feel (called from runtime/550 and 540) ----
function fxPush50(u, fromX, fromY, dist, time) {
  const dx = u.x - fromX, dy = u.y - fromY, d = Math.hypot(dx, dy) || 1;
  u.kbx50 = dx / d * dist / time; u.kby50 = dy / d * dist / time; u.kbt50 = time;
}
// Shivaji's blow lands on u: sparks and a flash for steel, an arrow in flight for the bow; knockback and stagger.
function fxHit50(r, u, bow, critical, dmg) {
  try {
    if (bow) { shoot50(state.x, state.y, 26, u.x, u.y, 22, 0, 'flash'); return; }
    const mx = (u.x + state.x) / 2 + (u.x - state.x) * .25, my = (u.y + state.y) / 2 + (u.y - state.y) * .25;
    FX50.burst('spark', mx, my, {n: critical ? 9 : 5, z: 24, speed: critical ? 2.2 : 1.6, up: 70, size: 2, life: .35});
    FX50.burst('flash', mx, my, {n: 1, z: 24, speed: 0, up: 0, size: critical ? 16 : 11, life: .14});
    FX50.burst('dust', u.x, u.y, {n: 2, z: 2, speed: .5, up: 8, size: 6, life: .6});
    if (u.kind !== 'boar' && u.kind !== 'wolf' || dmg > 8) { fxPush50(u, state.x, state.y, critical ? .55 : .3, .14); u.cool = Math.max(u.cool, critical ? .55 : .3); }
  } catch (e) {}
}
// A foe's blow lands on Shivaji: a ringing clash when guarded, a shove when it hurts.
function fxPlayerHit50(u, hurt) {
  try {
    const mx = (u.x + state.x) / 2, my = (u.y + state.y) / 2;
    FX50.burst('spark', mx, my, {n: hurt ? 3 : 7, z: 24, speed: 1.6, up: 60, size: 2, life: .3});
    if (hurt >= 8) { const dx = state.x - u.x, dy = state.y - u.y, d = Math.hypot(dx, dy) || 1; fxKB50.x = dx / d * .3 / .12; fxKB50.y = dy / d * .3 / .12; fxKB50.t = .12; FX50.burst('dust', state.x, state.y, {n: 2, z: 2, speed: .5, up: 8, size: 6, life: .6}); }
  } catch (e) {}
}
// Unit against unit in a battle: archers loose an arrow in an arc; steel strikes spark and shove a little.
function fxUnitHit50(u, t) {
  try {
    if (Math.abs(t.x - cam.x) > 16 || Math.abs(t.y - cam.y) > 16) return;
    if (u.kind === 'archers') { shoot50(u.x, u.y, 24, t.x, t.y, 20, 0, 'flash'); return; }
    if (fxN50 < fxCap50() * .7) FX50.burst('spark', (u.x + t.x) / 2, (u.y + t.y) / 2, {n: 3, z: 22, speed: 1.3, up: 50, size: 2, life: .28});
    if (!t.kbt50) fxPush50(t, u.x, u.y, .15, .1);
  } catch (e) {}
}
