// In-world character animation: articulated figures from the cinematic rig (50-cinema.js) drawn as cached sprites.
// Each person's frame is keyed by (look, pose, frame, facing, size bucket) and kept in an LRU canvas cache, so a figure's
// paths are built once per frame of its cycle, never per person per frame. Walk/run cycles (10 frames) advance with the
// screen distance actually covered, so feet stay planted; idle breathing (4 frames); facing follows the heading on screen.
// Fights: strike / guard / dodge / bow draw; companions knocked down and getting up; riding with the horse gait cycle.
// At the default camera (figures under 52 px) foot people keep the old sprite art for readability and gain motion by transforms;
// close-up figures and all riders use the articulated rig. Hooks (surgical): runtime/510 foot people and runtime/540 mounted
// people call Rig56.draw / Rig56.ride and fall back to the old sprites when these return false.
const Rig56 = (() => {
  const TAU = Math.PI * 2, MAX = 900, BUILDS = 8, MIN_PX = 26, RIG_PX = 52, WALK = 10;
  const cache = new Map(), looks = new Map(), mem = new WeakMap(), horses = new Map();
  let builds = 0, frameMark = -1, playerMem = null, misses = 0, hits = 0;
  const rig = () => (typeof Cine50 === 'object' && Cine50.rig) || null;
  const now = () => (typeof frameTime === 'number' && frameTime) || performance.now();
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };
  const isEnemy = a => !!a.enemy44 || /bandit|milEnemy|enemy|raider|mughal|adil/i.test((a.id || '') + ' ' + (a.group || ''));
  const isGuard = a => !!a.battle44 || /guard|captain|soldier|chief|milFriendly|milCavalry|maval/i.test((a.id || '') + ' ' + (a.group || ''));

  // ---- look: CAST colours and role -> rig look (cached per id) ----
  function lookOf(a, player) {
    const id = player ? 'shivaji' : (a.id || 'villager'), raw = a.raw || [], d = (typeof CAST === 'object' && CAST[id]) || {};
    const k = id + '|' + (d.kind || '') + '|' + (d.cloth || raw[4] || '') + '|' + (isEnemy(a) ? 'e' : '') + (isGuard(a) ? 'g' : '');
    let L = looks.get(k); if (L) return L;
    const R = rig(), sh = R.shade, hv = hash(id), pick = (arr, o) => arr[Math.floor(hash(id + o) * arr.length)];
    const cloth = d.cloth || (raw[4] && raw[4][0] === '#' && raw[4].length === 7 ? raw[4] : pick(['#c9b48c', '#a8452c', '#e6dac0', '#5a6a8c', '#8a5a3a', '#d6c49a', '#6a7a4a', '#b07a4a'], 'c'));
    const acc = d.accent || pick(['#b0262c', '#d68a1a', '#2c4a7a', '#7a2a4a', '#3a6a3a', '#c9a34a'], 'a'), head = d.head || pick(['#c0392b', '#ece4d4', '#d68a1a', '#7a2a4a', '#2a5a8a', '#e2b23a'], 'h');
    const skin = d.skin || pick(['#a8724a', '#b8845a', '#9c6842', '#c49066'], 's'), kind = d.kind || (hv < .22 ? 'woman' : hv < .3 ? 'elder' : hv < .36 ? 'merchant' : '');
    if (id === 'shivaji') L = {tur: 'pheta', tc: '#f08a1a', robe: '#f2e8d0', sash: acc, leg: '#e6dac0', skin, beard: kind === 'child' ? 'none' : 'goatee', plume: 1, pearls: 1, hem: .45};
    else if (/woman|widow|healer|jija/i.test(kind + id)) L = {kind: 'woman', saree: cloth, border: d.trim || '#d9a83a', blouse: acc, skin, grey: kind === 'royalWoman' && id !== 'jijabai' ? 0 : 0};
    else if (isEnemy(a)) L = {tur: hash(id) < .5 ? 'helmet' : 'mughal', tc: hash(id) < .5 ? '#8a9098' : '#ece8dc', robe: hash(id + 'r') < .5 ? '#4a5e42' : '#6a5a48', sash: '#a08040', leg: '#a89878', skin, beard: 'full', hem: .5, mail: 1};
    else if (isGuard(a) || kind === 'guard' || kind === 'captain') L = {tur: 'pheta', tc: head, robe: cloth, sash: acc, leg: sh(cloth, -.1), skin, beard: kind === 'captain' ? 'big' : 'mous', hem: .3, shield: 1};
    else if (kind === 'elder') L = {tur: 'pheta', tc: head, robe: cloth, sash: acc, leg: sh(cloth, -.08), skin, beard: 'full', beardC: '#d8d4cc', hem: .6};
    else if (kind === 'merchant' || kind === 'scribe') L = {tur: 'pagadi', tc: head, robe: cloth, sash: acc, leg: sh(cloth, -.08), skin, beard: 'mous', hem: .7};
    else if (kind === 'child') L = {tur: 'pheta', tc: head, robe: cloth, sash: acc, leg: sh(cloth, -.08), skin, beard: 'none', hem: .3};
    else L = {tur: 'pheta', tc: head, robe: cloth, sash: acc, leg: sh(cloth, -.1), skin, beard: 'mous', hem: .2};
    // game-scale readability: the old sprites' weight and contrast (thicker limbs, wider torso, accent vest, dark trousers)
    L.chunk = 1.6; L.wide = (L.wide || 1) * 1.2; if (L.kind !== 'woman' && L.kind !== 'priest') { L.vest = L.vest || (id === 'shivaji' ? acc : sh(acc, -.05)); L.leg = sh(L.leg || cloth, -.32); }
    L.key = k; looks.set(k, L); return L;
  }
  function itemOf(a, player, fighting) {
    if (player) { const w = typeof state === 'object' ? state.weapon : 'none'; return w === 'bow' ? (fighting ? 'bow' : null) : w === 'sword' ? (fighting ? 'sword' : 'sheath') : null; }
    const d = (typeof CAST === 'object' && CAST[a.id]) || {};
    if (a.battle44) return isEnemy(a) ? 'sword' : (hash(a.id || '') < .4 ? 'spear' : 'sword');
    if (d.kind === 'guard' || /guard/.test(a.id || '')) return 'spear';
    if (d.kind === 'captain') return 'sheath';
    if (d.kind === 'scribe') return 'scroll';
    return null;
  }

  // ---- per-actor motion memory (WeakMap: never written into save data) ----
  function memOf(a, player) {
    if (player) return playerMem || (playerMem = {face: 1, ph: 0, lx: null, ly: null, t: 0, v: 0, down: 0, rise: 0});
    let m = mem.get(a); if (!m) { m = {face: hash(String(a.id) + (a.x | 0)) < .5 ? 1 : -1, ph: hash(String(a.id)), lx: null, ly: null, t: 0, v: 0, down: 0, rise: 0}; mem.set(a, m); }
    return m;
  }
  // advance the gait phase by the screen distance covered (feet stay planted) and turn to face the movement
  function step(m, x, y, cycleH) {
    const t = now(), dt = m.t ? Math.min(.2, (t - m.t) / 1000) : 0; m.t = t;
    if (m.lx == null || Math.hypot(x - m.lx, y - m.ly) > 4) { m.lx = x; m.ly = y; return 0; }
    const dx = x - m.lx, dy = y - m.ly; m.lx = x; m.ly = y;
    const tw = typeof TW === 'number' ? TW : 64, th = typeof TH === 'number' ? TH : 32, mm = typeof M42 === 'number' ? M42 : 1;
    const sx = (dx - dy) * tw / (2 * mm), sy = (dx + dy) * th / (2 * mm), px = Math.hypot(sx, sy);
    if (Math.abs(sx) > .02) m.face = sx > 0 ? 1 : -1;
    m.ph = (m.ph + px / cycleH) % 1;
    const v = dt > 0 ? Math.hypot(dx, dy) / dt : 0; m.v += (v - m.v) * Math.min(1, dt * 6);
    return px;
  }
  function humanH() { return (typeof Z42 === 'number' ? Z42 : 40) * 1.74; }

  // ---- poses ----
  const pose = (R, name) => ({...(R.POSE[name] || R.POSE.stand)});
  function walkPose(R, f, run) {
    const p = pose(R, 'stand'), ph = f / WALK * TAU, s = Math.sin(ph), c = Math.cos(ph), st = run ? .55 : .38;
    p.tF = st * s; p.tB = -st * s; p.sF = -.08 - (run ? .9 : .6) * Math.max(0, c); p.sB = -.08 - (run ? .9 : .6) * Math.max(0, -c);
    p.uF = .1 - (run ? .55 : .35) * s; p.uB = -.1 + (run ? .55 : .35) * s; p.fF = run ? -.9 : -.15 - .1 * s; p.fB = run ? 1.0 : .18; p.l = run ? .22 : .06;
    return p;
  }
  function choose(a, player, m) {
    const t = now(), moving = player ? (typeof playerMoving49 !== 'undefined' && playerMoving49) : a.moving;
    if (!player && a.down80) { m.down = 1; return ['lie', 0]; }
    if (!player && m.down) { m.down = 0; m.rise = t + 900; }
    if (m.rise > t) return [m.rise - t > 450 ? 'kneelSword' : 'kneel', 0];
    if (player) {
      const b = typeof battle44 !== 'undefined' && battle44, atk = typeof attackUntil === 'number' && performance.now() < attackUntil;
      if (atk) return [state.weapon === 'bow' ? 'bowDraw' : 'strike', 0];
      if (b && typeof guard44 !== 'undefined' && guard44) return ['guard', 0];
      if (b && b.guard > .35) return ['dodge', 0];
    } else if (a.battle44 && !moving && !a.down80) {
      const k = Math.floor(t / 420 + m.ph * 7) % 6; return [['guard', 'guard', 'strike', 'guard', 'slash', 'guard'][k], 0];
    }
    if (moving) return [m.v > 4.2 ? 'run' : 'walk', Math.floor(m.ph * WALK) % WALK];
    const d = (typeof CAST === 'object' && CAST[a.id]) || {};
    if (!player && d.kind === 'worker' && hash(String(a.id)) < .6) return [(Math.floor(t / 650 + m.ph * 3) % 3) === 1 ? 'work' : 'stand', Math.floor(t / 650 + m.ph * 3) % 3 === 1 ? 1 : 0];
    return ['idle', Math.floor(t / 520 + m.ph * 4) % 4];
  }

  // ---- LRU sprite cache ----
  // game-scale styling, applied once when a frame is cached: a sturdier build (wider) and a dark 1px outline like the world art
  let tmp = null;
  function outline(cv) {
    if (!tmp) tmp = document.createElement('canvas');
    tmp.width = cv.width; tmp.height = cv.height; const o = tmp.getContext('2d'), g = cv.getContext('2d');
    o.drawImage(cv, 0, 0); o.globalCompositeOperation = 'source-in'; o.fillStyle = 'rgba(30,18,10,.9)'; o.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'destination-over'; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(tmp, dx, dy); g.globalCompositeOperation = 'source-over';
  }
  function sprite(key, w, h, paint, sx = 1) {
    let cv = cache.get(key);
    if (cv) { cache.delete(key); cache.set(key, cv); hits++; return cv; }
    const t = now(); if (t !== frameMark) { frameMark = t; builds = 0; }
    if (builds >= BUILDS) return null; builds++; misses++;
    cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.save(); g.scale(sx, 1); rig().renderTo(g, paint); g.restore(); outline(cv);
    cache.set(key, cv); if (cache.size > MAX) cache.delete(cache.keys().next().value);
    return cv;
  }
  const bucket = px => Math.max(MIN_PX, Math.round(px / 6) * 6);
  const fig = (R, L, x, y, hb, face, cur, item, extra) => ({sp: {noShadow: 1, ...(extra || {})}, L, x, y, s: hb / 230, face, item, cur, ph: 0, sil: false, ride: false});

  // small figures (default camera): keep the old sprite's silhouette, colour and weight, and only add motion — step frames
  // locked to distance, bob, lean into the movement, facing, breathing, and fight / knock-down poses as cheap transforms
  function animOld(a, player, m, pn, px, py, hPx) {
    if (typeof actor21 !== 'function') return false;
    const id = player ? 'shivaji' : a.id, t = now(), moving = pn === 'walk' || pn === 'run', run = pn === 'run';
    const art = actor21(id, moving ? 1 + (Math.floor(m.ph * 4) & 1) : 0, true), w = hPx * .72, f = m.face;
    let rot = 0, dx = 0, dy = 0, sx = 1, sy = 1;
    if (moving) { const b = Math.abs(Math.sin(m.ph * TAU * 2)); dy = -b * hPx * (run ? .06 : .035); rot = f * (run ? .13 : .05); }
    else if (pn === 'idle') { const br = Math.sin(t / 700 + m.ph * 9); sy = 1 + .014 * br; sx = 1 - .007 * br; }
    else if (pn === 'strike' || pn === 'slash') { const q = Math.sin(Math.min(1, ((t / 330) + m.ph) % 1) * Math.PI); rot = f * .24 * q; dx = f * hPx * .09 * q; }
    else if (pn === 'guard') { rot = -f * .08; sx = 1.04; sy = .95; }
    else if (pn === 'dodge') { dx = -f * hPx * .12; sx = 1.1; sy = .84; rot = -f * .12; }
    else if (pn === 'bowDraw') { rot = -f * .06; sx = 1.03; }
    else if (pn === 'work') { rot = f * .18; sy = .96; }
    else if (pn === 'lie') { rot = f * Math.PI / 2; dy = -hPx * .02; }
    else if (pn === 'kneel' || pn === 'kneelSword') { rot = f * Math.PI / 2 * Math.max(0, (m.rise - t) / 900); sy = .9; }
    ctx.save(); ctx.translate(px + dx, py + dy); if (rot) ctx.rotate(rot); ctx.scale(sx * (f < 0 ? -1 : 1), sy);
    ctx.drawImage(art, -w / 2, -hPx, w, hPx); ctx.restore();
    return true;
  }
  // foot people: returns true when drawn
  function draw(a, player, px, py, hPx) {
    const R = rig(); if (!R || !(hPx >= 8)) return false;
    const m = memOf(a, player), x = player ? state.x : a.x, y = player ? state.y : a.y, H0 = humanH();
    if (!player) { const hd = typeof heading42 === 'function' && a.moving ? heading42(a) : null; if (hd != null && Number.isFinite(hd)) { const sx = Math.cos(hd) - Math.sin(hd); if (Math.abs(sx) > .2) m.face = sx > 0 ? 1 : -1; } }
    const run0 = m.v > 4.2; step(m, x, y, H0 * (run0 ? 1.7 : 1.24));
    if (player && typeof state === 'object' && Number.isFinite(state.yaw) && (performance.now() < (typeof attackUntil === 'number' ? attackUntil : 0) || (typeof battle44 !== 'undefined' && battle44))) { const sx = Math.cos(state.yaw) - Math.sin(state.yaw); if (Math.abs(sx) > .15) m.face = sx > 0 ? 1 : -1; }
    const [pn, f] = choose(a, player, m);
    if (hPx < RIG_PX) return animOld(a, player, m, pn, px, py, hPx);
    const fighting = /strike|guard|slash|dodge|bowDraw/.test(pn), L = lookOf(a, player), item = itemOf(a, player, fighting);
    const SX = 1.1, hb = bucket(hPx), lie = pn === 'lie', w = Math.ceil(hb * (lie ? 1.5 : 1.3) * SX), h = Math.ceil(hb * (lie ? .7 : 1.5)), base = h - Math.ceil(hb * .04);
    const key = L.key + '|' + pn + '|' + f + '|' + m.face + '|' + hb + '|' + item;
    const cv = sprite(key, w, h, () => {
      const cur = pn === 'walk' || pn === 'run' ? walkPose(R, f, pn === 'run') : pose(R, lie ? 'stand' : pn === 'idle' ? 'stand' : pn);
      const fa = fig(R, L, (lie ? w * (m.face > 0 ? .78 : .22) : w / 2) / SX, base, hb, m.face, cur, lie ? null : item, lie ? {lie: 1} : null);
      R.figure(fa, pn === 'idle' ? f * .83 : 0, 1);
    }, SX);
    if (!cv) return animOld(a, player, m, pn, px, py, hPx);
    const k = hPx / hb; ctx.drawImage(cv, px - w * k / 2, py - base * k, w * k, h * k);
    return true;
  }
  // mounted people (player on his horse, cavalry): horse gait walk / trot / gallop from speed, phase from distance
  function ride(a, player, px, py) {
    const R = rig(), z = typeof zoom === 'number' ? zoom : 1, H0 = humanH(), hPx = H0 * z * .92; if (!R || !(hPx >= MIN_PX)) return false;
    const m = memOf(a, player), x = player ? state.x : a.x, y = player ? state.y : a.y, moving = player ? (typeof playerMoving49 !== 'undefined' && playerMoving49) : a.moving;
    const gait = !moving ? 'stand' : m.v > 5.5 ? 'gallop' : m.v > 2.8 ? 'trot' : 'walk', g = R.GAIT[gait === 'stand' ? 'walk' : gait];
    if (!player) { const hd = typeof heading42 === 'function' ? heading42(a) : null; if (hd != null && Number.isFinite(hd)) { const sx = Math.cos(hd) - Math.sin(hd); if (Math.abs(sx) > .2) m.face = sx > 0 ? 1 : -1; } }
    else if (Number.isFinite(state.yaw)) { const sx = Math.cos(state.yaw) - Math.sin(state.yaw); if (Math.abs(sx) > .15) m.face = sx > 0 ? 1 : -1; }
    step(m, x, y, H0 * .92 * g.stride);
    const atk = player && typeof attackUntil === 'number' && performance.now() < attackUntil, f = gait === 'stand' ? 0 : Math.floor(m.ph * WALK) % WALK;
    const L = lookOf(a, player), rp = atk ? (state.weapon === 'bow' ? 'bowDraw' : 'rideCharge') : (a.battle44 && !player ? (Math.floor(now() / 500 + m.ph * 5) % 3 === 0 ? 'rideSword' : 'ride') : 'ride');
    const item = player ? (state.weapon === 'bow' ? (atk ? 'bow' : null) : state.weapon === 'sword' ? (atk ? 'sword' : 'sheath') : null) : (a.battle44 ? 'sword' : 'spear');
    const coat = player ? 'white' : ['bay', 'black', 'grey', 'chestnut'][Math.floor(hash(String(a.id)) * 4)];
    const SX = 1.15, hb = bucket(hPx), w = Math.ceil(hb * 2.3 * SX), h = Math.ceil(hb * 2.35), base = h - Math.ceil(hb * .05);
    const key = 'H|' + L.key + '|' + coat + '|' + gait + '|' + f + '|' + m.face + '|' + hb + '|' + rp + '|' + item;
    const cv = sprite(key, w, h, () => {
      let hs = horses.get(coat + player); if (!hs) { hs = R.makeActor({animal: 'horse', x: 0, y: 0, coat, plume: player ? 1 : 0, cloth: player ? '#f08a1a' : undefined, noShadow: 1, rider: {who: 'maval', pose: 'ride'}}); horses.set(coat + player, hs); }
      hs.x = w / 2 / SX; hs.y = base; hs.s = hb / 230; hs.face = m.face; hs.sil = false; hs.g = g; hs.mv = gait === 'stand' ? 0 : 1; hs.phase = f / WALK; hs.rear = 0; hs.graze = 0;
      hs.rider.L = L; hs.rider.cur = pose(R, rp); hs.rider.item = item; hs.rider.sp = {ride: 1, noShadow: 1};
      R.drawAnimal(hs, f * .3, 1);
    }, SX);
    if (!cv) return false;
    const k = hPx / hb; ctx.drawImage(cv, px - w * k / 2, py - base * k, w * k, h * k);
    return true;
  }
  return {draw, ride, stats: () => ({cached: cache.size, hits, misses}), clear: () => cache.clear()};
})();
