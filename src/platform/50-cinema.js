// Animated, voiced cinematics drawn procedurally on a canvas (no external assets, works offline).
// API (used by the story system):  Cine50.play(id, onDone[, opts]) · Cine50.has(id) · Cine50.playing · Cine50.list()
//   play() shows scene `id` full-screen, blocks game input, narrates each shot with speechSynthesis in the game
//   language (subtitles always on), plays a soft WebAudio drone/drum bed (respects the music mute), and calls onDone()
//   exactly once when the scene ends or is skipped.  opts = {voice:false, shot:n, t:seconds, hold:true} is for testing.
// Scenes are declarative data (SCENES at the bottom): shots with a set (sky/time of day + layered props),
// actors (look, pose timeline, walk), camera move, narration {en,hi,mr}, captions, title cards and sound cues.
const Cine50 = (() => {
  const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => { t = clamp(t, 0, 1); return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const lang = () => { try { const l = typeof lang47 === 'function' ? lang47() : globalThis.rajLang47; return l === 'hi' || l === 'mr' ? l : 'en'; } catch (e) { return 'en'; } };
  const tx = o => o == null ? '' : typeof o === 'string' ? o : (o[lang()] || o.en || '');
  const SERIF = '"Noto Serif Devanagari","Noto Serif","Kohinoor Devanagari","Mangal",Georgia,"Times New Roman",serif';

  // ---------- colour helpers (cached) ----------
  const rgbC = new Map();
  const rgb = h => { let v = rgbC.get(h); if (!v) { const n = parseInt(h.slice(1), 16); v = [n >> 16 & 255, n >> 8 & 255, n & 255]; rgbC.set(h, v); } return v; };
  const hx = a => '#' + a.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  const mixC = new Map();
  const mix = (a, b, t) => { const k = a + b + t; let v = mixC.get(k); if (!v) { const x = rgb(a), y = rgb(b); v = hx([lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)]); mixC.set(k, v); } return v; };
  const shade = (h, f) => f < 0 ? mix(h, '#000000', -f) : mix(h, '#ffffff', f);
  let GRADE = '#ffffff'; const gC = new Map();
  const G = h => { const k = h + GRADE; let v = gC.get(k); if (!v) { const x = rgb(h), y = rgb(GRADE); v = hx([x[0] * y[0] / 255, x[1] * y[1] / 255, x[2] * y[2] / 255]); gC.set(k, v); } return v; };
  const rgba = (h, a) => { const x = rgb(h); return `rgba(${x[0]},${x[1]},${x[2]},${a})`; };

  // ---------- palettes for time of day ----------
  const PAL = {
    night:   {sky: ['#02040c', '#0a1430', '#1c2c50'], far: '#34466e', near: '#060a14', rim: '#8ea4dc', grade: '#7484b8', mist: '#5a6c9a', ground: '#0c1018', glow: '#9fb6ff'},
    predawn: {sky: ['#0b1130', '#3a3866', '#b4787a'], far: '#6e6688', near: '#15121d', rim: '#f2b2a2', grade: '#a898bc', mist: '#a898b8', ground: '#1c1820', glow: '#ffb48a'},
    dawn:    {sky: ['#28306a', '#c76e5c', '#ffd496'], far: '#b48a90', near: '#20162a', rim: '#ffd08c', grade: '#f6d8c4', mist: '#f2cab4', ground: '#2a2026', glow: '#ffc070'},
    sunrise: {sky: ['#4a70b0', '#f0a26c', '#ffe9b4'], far: '#c8a49c', near: '#2a1f28', rim: '#ffe2a4', grade: '#fff0de', mist: '#ffe6cc', ground: '#352a2a', glow: '#ffd890'},
    day:     {sky: ['#4a7cc0', '#9ec2e2', '#ece8d8'], far: '#9cb0b8', near: '#2c4030', rim: '#fff8e2', grade: '#ffffff', mist: '#eef2f2', ground: '#4c5a36', glow: '#fff2c8'},
    dusk:    {sky: ['#191536', '#8a3848', '#f2945c'], far: '#8e5a68', near: '#190f18', rim: '#ffb474', grade: '#eec4b6', mist: '#d89c92', ground: '#26161c', glow: '#ffa060'},
    storm:   {sky: ['#04080b', '#101a22', '#24323a'], far: '#2a3840', near: '#05080b', rim: '#7c8c9a', grade: '#6a7a8a', mist: '#4c5c66', ground: '#080c10', glow: '#ffb070'},
    golden:  {sky: ['#3a64a8', '#e8a870', '#fff0c0'], far: '#c4a898', near: '#2e2422', rim: '#fff0b0', grade: '#fff4e2', mist: '#fff0d8', ground: '#4a3a2a', glow: '#ffe0a0'},
    hall:    {sky: ['#2a1a12', '#4a2e1c', '#6a4426'], far: '#6a4a30', near: '#1a100a', rim: '#ffd8a0', grade: '#f8dcc0', mist: '#c8a080', ground: '#3a2418', glow: '#ffc080'},
    memory:  {sky: ['#140c06', '#2e1c0e', '#4a3018'], far: '#5a4028', near: '#120a06', rim: '#ffd8a0', grade: '#e2bc8c', mist: '#a88060', ground: '#24160c', glow: '#ffc070'}
  };
  const palMix = (a, b, t) => { if (!b || t <= 0) return a; const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((c, i) => mix(c, b[k][i], t)) : mix(a[k], b[k], t); return o; };

  // ---------- canvas state ----------
  let root, cv, c, subEl, capEl, skipBtn, voiceBtn, hintEl;
  let RT = false;   // true while the in-world rig (56-rig.js) renders into its sprite cache
  let W = 0, H = 0, DPR = 1, K = 1, BT = 0, BH = 0, BAR = 0, CAM = {x: 800, y: 450, z: 1}, SHAKE = 0, ST = null;
  const sprites = {};
  function sprite(key, w, h, draw) { if (sprites[key]) return sprites[key]; const s = document.createElement('canvas'); s.width = w; s.height = h; draw(s.getContext('2d'), w, h); return sprites[key] = s; }
  const mistSprite = col => sprite('mist' + col, 256, 64, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); r.addColorStop(0, rgba(col, .9)); r.addColorStop(.5, rgba(col, .35)); r.addColorStop(1, rgba(col, 0)); g.setTransform(1, 0, 0, h / w, 0, h / 2 - h * h / w / 2); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const glowSprite = col => sprite('glow' + col, 128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, rgba(col, .85)); r.addColorStop(.25, rgba(col, .35)); r.addColorStop(.6, rgba(col, .08)); r.addColorStop(1, rgba(col, 0)); g.fillStyle = r; g.fillRect(0, 0, w, w); });

  function resize() {
    if (!cv) return;
    W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.5 : 2);
    if (W * H * DPR * DPR > 2.2e6) DPR = Math.max(1, Math.sqrt(2.2e6 / (W * H)));
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    BH = Math.min(H, W / 1.25); BT = (H - BH) / 2;            // image band (full height in landscape, a 5:4 band in portrait)
    K = Math.max(W / 1600, BH / 900);
    BAR = BH === H ? Math.round(Math.max(24, H * .075)) : 0;  // cinematic bars in landscape
    const top = Math.max(BT, 0), portrait = BH < H - 4;
    root.classList.toggle('cine50-portrait', portrait);
    root.style.setProperty('--cine50-bar', (portrait ? Math.min(Math.max(BT, 44), 56) : BAR) + 'px');
    if (subEl) { subEl.style.bottom = portrait ? '' : '6px'; subEl.style.top = portrait ? (top + BH + 12) + 'px' : ''; }
    if (capEl) capEl.style.top = (portrait ? top + 10 : BAR + 10) + 'px';
  }
  // world (stage 1600x900) -> screen transform for parallax depth p (0 = sky, 1 = actors, >1 = foreground)
  function layer(p) {
    const z = 1 + (CAM.z - 1) * Math.min(p, 1.3), cx = 800 + (CAM.x - 800) * p, cy = 450 + (CAM.y - 450) * p;
    const sx = SHAKE ? (Math.random() - .5) * SHAKE * p : 0, sy = SHAKE ? (Math.random() - .5) * SHAKE * p : 0;
    const a = K * z * DPR;
    c.setTransform(a, 0, 0, a, DPR * (W / 2 - K * z * cx + sx), DPR * (BT + BH / 2 - K * z * cy + sy));
  }
  // screen position (css px) of a stage point at depth p
  function toScreen(x, y, p) {
    const z = 1 + (CAM.z - 1) * Math.min(p, 1.3), cx = 800 + (CAM.x - 800) * p, cy = 450 + (CAM.y - 450) * p;
    return [W / 2 + K * ((x - cx) * z), BT + BH / 2 + K * ((y - cy) * z)];
  }

  // ---------- ridges (Sahyadri mesas: flat tops, steep basalt scarps) ----------
  const ridgeCache = new Map();
  function ridgePts(seed, base, amp, mesa = 4, rough = 10) {
    const key = [seed, base, amp, mesa, rough].join(); let pts = ridgeCache.get(key); if (pts) return pts;
    const r = rng(seed * 977 + 13), N = 97, v = Array.from({length: N}, r);
    const vn = x => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return lerp(v[((i % N) + N) % N], v[(((i + 1) % N) + N) % N], s); };
    pts = []; const th = Math.tanh(mesa * .5);
    for (let x = -1100; x <= 2700; x += 8) {
      const n = vn(x / 300 + seed * 3.1) * .62 + vn(x / 120 + 40) * .26 + vn(x / 45 + 80) * .12;
      const m = clamp(Math.tanh((n - .5) * mesa * 2.4) / th, -1, 1);
      let hh = amp * (m * .5 + .5); const step = amp / 6, q = Math.floor(hh / step), fr = hh / step - q;
      hh = q * step + step * (fr < .7 ? fr * .25 : .175 + (fr - .7) / .3 * .825);   // flat treads, steep risers (Deccan trap steps)
      pts.push(x, base - hh - rough * (vn(x / 13 + 120) - .5) - rough * .4 * (vn(x / 5 + 200) - .5));
    }
    ridgeCache.set(key, pts); return pts;
  }
  const ridgeAt = (pts, x) => { const i = clamp(Math.floor((x + 1100) / 8), 0, pts.length / 2 - 2), f = (x + 1100) / 8 - i; return lerp(pts[i * 2 + 1], pts[i * 2 + 3], clamp(f, 0, 1)); };
  function drawRidge(L, pal) {
    const pts = ridgePts(L.seed, L.base, L.amp, L.mesa, L.rough);
    const col = L.col || mix(pal.far, pal.near, clamp(Math.pow(L.p / .5, .8) + (L.dark || 0), 0, 1));
    const top = L.base - L.amp;
    const g = c.createLinearGradient(0, top, 0, L.base + 260);
    g.addColorStop(0, shade(col, .06)); g.addColorStop(.45, col); g.addColorStop(1, shade(col, -.35));
    c.beginPath(); c.moveTo(-1100, 2200); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.lineTo(2700, 2200); c.closePath();
    c.fillStyle = g; c.fill();
    if (L.rim !== 0) { c.beginPath(); for (let i = 0; i < pts.length; i += 2) c[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1] + 1); c.strokeStyle = rgba(pal.rim, (L.rim || .35) * (1 - L.p * .5)); c.lineWidth = 1.6; c.stroke(); }
    // haze at the foot of each ridge
    const hz = c.createLinearGradient(0, L.base - L.amp * .2, 0, L.base + 60);
    hz.addColorStop(0, rgba(pal.mist, 0)); hz.addColorStop(1, rgba(pal.mist, .18 * (1 - L.p * .6)));
    c.fillStyle = hz; c.fillRect(-1100, L.base - L.amp * .2, 3800, 260);
  }

  // ---------- sky ----------
  const STARS = (() => { const r = rng(7), a = []; for (let i = 0; i < 220; i++) a.push([r() * 1800 - 100, r() * 620 - 60, r() * 1.6 + .3, r() * TAU, r()]); return a; })();
  function drawSky(set, pal, t, u) {
    layer(0);
    const g = c.createLinearGradient(0, -300, 0, set.horizon || 640);
    g.addColorStop(0, pal.sky[0]); g.addColorStop(.55, pal.sky[1]); g.addColorStop(1, pal.sky[2]);
    c.fillStyle = g; c.fillRect(-1200, -1200, 4000, 4000);
    if (set.stars) {
      const a0 = typeof set.stars === 'number' ? set.stars : 1;
      for (const s of STARS) { const tw = .55 + .45 * sin(t * (1.5 + s[4] * 2) + s[3]); c.fillStyle = `rgba(255,248,230,${(a0 * tw * (s[2] > 1.4 ? .95 : .6)).toFixed(3)})`; c.fillRect(s[0], s[1], s[2], s[2]); }
    }
    if (set.moon) { layer(.02); const [mx, my, mr] = set.moon; c.drawImage(glowSprite('#cfd8ff'), mx - mr * 7, my - mr * 7, mr * 14, mr * 14); c.fillStyle = '#f4f0dc'; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill(); c.fillStyle = 'rgba(160,150,130,.25)'; c.beginPath(); c.arc(mx - mr * .3, my - mr * .2, mr * .25, 0, TAU); c.arc(mx + mr * .35, my + mr * .3, mr * .18, 0, TAU); c.fill(); }
    if (set.sun) {
      layer(.03); const s = set.sun, sy = lerp(s[1], s[2] ?? s[1], ease(u)), sr = s[3] || 46;
      c.globalCompositeOperation = 'lighter';
      c.drawImage(glowSprite(pal.glow), s[0] - sr * 14, sy - sr * 14, sr * 28, sr * 28);
      c.drawImage(glowSprite('#fff4d0'), s[0] - sr * 4, sy - sr * 4, sr * 8, sr * 8);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#fff6e0'; c.beginPath(); c.arc(s[0], sy, sr, 0, TAU); c.fill();
      ST.sunPos = [s[0], sy];
    }
    if (set.clouds) { layer(.05); const cs = mistSprite(set.cloudCol || pal.rim); for (let i = 0; i < 7; i++) { const x = ((i * 337 + t * 6) % 2200) - 300, y = 120 + (i * 53) % 230; c.globalAlpha = .22 + (i % 3) * .06; c.drawImage(cs, x, y, 520 + (i % 3) * 180, 34 + (i % 2) * 16); } c.globalAlpha = 1; }
  }
  function drawRays(pal, t) {
    if (!ST.sunPos) return; layer(.03); const [x, y] = ST.sunPos;
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * .26 + sin(t * .15 + i) * .04, w = .05 + (i % 3) * .02, L = 1500;
      const g = c.createLinearGradient(x, y, x + cos(a) * L, y + sin(a) * L); g.addColorStop(0, rgba(pal.glow, .13)); g.addColorStop(1, rgba(pal.glow, 0));
      c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a - w) * L, y + sin(a - w) * L); c.lineTo(x + cos(a + w) * L, y + sin(a + w) * L); c.closePath(); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  }

  // ---------- small shared shapes ----------
  function flag(x, y, len, h, t, seed = 0, col = '#f07a12') {  // Bhagwa jhenda: forked saffron pennant, waving (pole top at x,y)
    const n = 10, wave = (q, o) => sin(q * 3.2 - t * 4.2 + seed + o) * h * .16 * q;
    c.beginPath(); c.moveTo(x, y);
    for (let i = 1; i <= n; i++) { const q = i / n; c.lineTo(x + len * q, y + h * .5 * q * .5 + wave(q, 0)); }
    c.lineTo(x + len * .74, y + h * .5 + wave(.74, .4));
    for (let i = n; i >= 0; i--) { const q = i / n; c.lineTo(x + len * q, y + h - h * .5 * q * .5 + wave(q, .8)); }
    c.closePath();
    const g = c.createLinearGradient(x, y, x + len, y + h); g.addColorStop(0, G(shade(col, -.1))); g.addColorStop(.5, G(col)); g.addColorStop(1, G(shade(col, -.25)));
    c.fillStyle = g; c.fill();
  }
  function flame(x, y, s, t, seed, a = 1) {  // drawn in light pass ('lighter')
    const fl = 1 + .18 * sin(t * 13 + seed) + .1 * sin(t * 23 + seed * 2), sw = sin(t * 7 + seed) * s * .22;
    const tongue = (w, hh, col, al) => { c.fillStyle = col; c.globalAlpha = al * a; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 1.1, y - hh * .45, x + sw, y - hh * fl); c.quadraticCurveTo(x + w * 1.1, y - hh * .45, x + w, y); c.quadraticCurveTo(x, y + w * .7, x - w, y); c.fill(); };
    tongue(s * .55, s * 1.9, '#ff5a14', .75); tongue(s * .4, s * 1.45, '#ffa024', .85); tongue(s * .22, s * .95, '#fff0b0', .95);
    c.globalAlpha = 1;
  }
  function addLight(x, y, p, r, s, kind = 'flame', seed = Math.random() * 9) { if (ST && !RT) ST.lights.push({x, y, p, r, s, kind, seed}); }

  // ---------- structures ----------
  function stoneFill(x, y, w, h, col) { const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, G(shade(col, .12))); g.addColorStop(1, G(shade(col, -.25))); c.fillStyle = g; c.fillRect(x, y, w, h); }
  const STRUCT = {
    temple(o, t) {   // Raireshwar: small stone temple — pillared mandapa, curvilinear shikhara, lamp-lit doorway
      const {x, y} = o, s = o.s, st = o.col || '#8a7866';
      c.save(); c.translate(x, y); c.scale(s, s);
      stoneFill(-190, -26, 380, 26, shade(st, -.1));                       // plinth
      stoneFill(-180, -40, 360, 14, st);
      stoneFill(-170, -150, 165, 110, st);                                  // mandapa
      c.fillStyle = G('#1a120c'); for (let i = 0; i < 3; i++) c.fillRect(-160 + i * 52, -132, 34, 92);
      c.fillStyle = G(shade(st, .2)); c.fillRect(-182, -162, 189, 14); c.fillRect(-176, -170, 177, 8);
      stoneFill(0, -170, 140, 130, shade(st, .04));                         // sanctum
      c.fillStyle = G('#120a06'); c.beginPath(); c.moveTo(42, -40); c.lineTo(42, -118); c.quadraticCurveTo(70, -140, 98, -118); c.lineTo(98, -40); c.fill();
      c.fillStyle = rgba('#ffb050', .55 + .1 * sin(t * 9)); c.beginPath(); c.ellipse(70, -64, 16, 20, 0, 0, TAU); c.fill();
      // shikhara — tiers drawn as a curved spire
      for (let i = 0; i < 6; i++) { const w = 150 - i * 22, yy = -182 - i * 30; c.fillStyle = G(shade(st, .1 - i * .03)); c.beginPath(); c.moveTo(70 - w / 2, yy + 14); c.quadraticCurveTo(70 - w / 2 + 4, yy - 12, 70 - w / 2 + 12, yy - 16); c.lineTo(70 + w / 2 - 12, yy - 16); c.quadraticCurveTo(70 + w / 2 - 4, yy - 12, 70 + w / 2, yy + 14); c.fill(); c.fillStyle = G(shade(st, -.28)); c.fillRect(70 - w / 2 + 6, yy + 4, w - 12, 3); }
      c.fillStyle = G(shade(st, .05)); c.beginPath(); c.ellipse(70, -362, 26, 9, 0, 0, TAU); c.fill();   // amalaka
      c.fillStyle = G('#d8a640'); c.beginPath(); c.arc(70, -378, 9, 0, TAU); c.fill(); c.fillRect(68, -400, 4, 18);   // kalash
      c.strokeStyle = G('#3a2a1a'); c.lineWidth = 3; c.beginPath(); c.moveTo(80, -372); c.lineTo(80, -470); c.stroke();
      flag(80, -470, 70, 40, t, 1);
      // rim light from the east
      c.fillStyle = rgba(o.rimCol || '#ffd090', .18); c.fillRect(126, -170, 14, 130); c.fillRect(-12, -150, 7, 110);
      c.restore();
      addLight(x + 70 * s, y - 64 * s, o.p, 120 * s, 0, 'glow');
    },
    shrine(o, t) {   // close view of the temple door with the Shiva linga and a lamp inside
      const {x, y} = o, s = o.s, st = o.col || '#7c6a58';
      c.save(); c.translate(x, y); c.scale(s, s);
      stoneFill(-420, -1100, 840, 1100, st);
      c.fillStyle = G(shade(st, -.12)); for (let i = 0; i < 14; i++) c.fillRect(-420, -1100 + i * 80, 840, 3);
      for (const dx of [-330, 230]) { stoneFill(dx, -1100, 100, 1100, shade(st, .06)); c.fillStyle = G(shade(st, -.2)); for (let i = 0; i < 18; i++) c.fillRect(dx + 8, -1080 + i * 60, 84, 6); }
      stoneFill(-440, -640, 880, 40, shade(st, .14)); c.fillStyle = G(shade(st, -.3)); for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(-420 + i * 54 + 10, -560); c.lineTo(-420 + i * 54 + 10, -590); c.quadraticCurveTo(-420 + i * 54 + 27, -606, -420 + i * 54 + 44, -590); c.lineTo(-420 + i * 54 + 44, -560); c.fill(); }
      stoneFill(-440, -560, 880, 14, shade(st, .1));
      const eg = c.createLinearGradient(380, 0, 420, 0); eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = eg; c.fillRect(380, -1100, 40, 1100);
      // carved door frame
      stoneFill(-200, -470, 400, 470, shade(st, .1));
      c.fillStyle = G(shade(st, -.25)); for (let i = 0; i < 4; i++) c.fillRect(-190 + i * 10, -460 + i * 10, 380 - i * 20, 6);
      c.fillStyle = G('#0d0805'); c.beginPath(); c.moveTo(-145, 0); c.lineTo(-145, -330); c.quadraticCurveTo(0, -420, 145, -330); c.lineTo(145, 0); c.fill();
      // inner glow from the lamp
      const lg = c.createRadialGradient(-40, -70, 5, -40, -70, 230); lg.addColorStop(0, 'rgba(255,170,80,.55)'); lg.addColorStop(1, 'rgba(255,140,60,0)'); c.fillStyle = lg; c.fillRect(-145, -380, 290, 380);
      // linga on its yoni pedestal
      c.fillStyle = '#2a2420'; c.beginPath(); c.ellipse(20, -34, 92, 22, 0, 0, TAU); c.fill(); c.fillRect(-72, -34, 184, 26);
      c.beginPath(); c.moveTo(100, -40); c.lineTo(150, -30); c.lineTo(150, -16); c.lineTo(100, -14); c.fill();
      c.fillStyle = '#16120f'; c.beginPath(); c.moveTo(-18, -40); c.lineTo(-18, -120); c.quadraticCurveTo(20, -170, 58, -120); c.lineTo(58, -40); c.fill();
      c.fillStyle = 'rgba(255,190,120,.35)'; c.fillRect(38, -124, 8, 80);
      c.fillStyle = '#f2ead8'; for (let i = 0; i < 3; i++) c.fillRect(-12, -112 + i * 10, 64, 3);
      c.fillStyle = '#c0242a'; c.beginPath(); c.arc(20, -96, 4, 0, TAU); c.fill();
      c.fillStyle = '#f08a1a'; for (let i = 0; i < 14; i++) { const a = Math.PI * (i / 13); c.beginPath(); c.arc(20 - cos(a) * 44, -60 + sin(a) * 6 - 10, 6, 0, TAU); c.fill(); }   // marigold garland
      c.fillStyle = '#3c7a2c'; for (const [lx, ly] of [[-40, -44], [-28, -48], [76, -46]]) { c.beginPath(); c.ellipse(lx, ly, 10, 5, .4, 0, TAU); c.fill(); }
      // brass lamp
      c.fillStyle = '#c89a3a'; c.fillRect(-98, -60, 8, 54); c.beginPath(); c.ellipse(-94, -62, 20, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-94, -6, 22, 6, 0, 0, TAU); c.fill();
      // bell
      c.strokeStyle = '#6a5a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(110, -330); c.lineTo(110 + sin(t * 1.3) * 3, -250); c.stroke(); c.fillStyle = '#b8902e'; c.beginPath(); c.moveTo(96 + sin(t * 1.3) * 3, -228); c.quadraticCurveTo(110, -268, 124 + sin(t * 1.3) * 3, -228); c.fill();
      c.restore();
      addLight(x - 94 * s, y - 66 * s, o.p, 260 * s, 16 * s, 'flame');
    },
    fort(o, t) {   // fort walls with rounded bastions along a ridge top
      const {x, y, w} = o, s = o.s || 1, st = o.col || '#5a4c40', hh = 46 * s, n = o.n || 4;
      const pts = o.on ? ridgePts(o.on.seed, o.on.base, o.on.amp, o.on.mesa, o.on.rough) : null;
      const gy = xx => pts ? ridgeAt(pts, xx) + 6 : y;
      c.fillStyle = G(st);
      c.beginPath(); c.moveTo(x, gy(x) + 10);
      for (let i = 0; i <= 24; i++) { const xx = x + w * i / 24; c.lineTo(xx, gy(xx) - hh); }
      c.lineTo(x + w, gy(x + w) + 10); c.closePath(); c.fill();
      c.fillStyle = G(shade(st, -.2)); for (let i = 0; i <= 24; i++) { const xx = x + w * i / 24; if (i % 2 === 0) c.fillRect(xx - 4 * s, gy(xx) - hh - 8 * s, 8 * s, 8 * s); }
      for (let i = 0; i <= n; i++) {
        const xx = x + w * i / n, gg = gy(xx), bw = 30 * s, bh = hh * 1.35;
        const g = c.createLinearGradient(xx - bw, 0, xx + bw, 0); g.addColorStop(0, G(shade(st, -.25))); g.addColorStop(.6, G(shade(st, .12))); g.addColorStop(1, G(shade(st, -.1)));
        c.fillStyle = g; c.beginPath(); c.moveTo(xx - bw, gg + 10); c.lineTo(xx - bw * .9, gg - bh); c.quadraticCurveTo(xx, gg - bh - 10 * s, xx + bw * .9, gg - bh); c.lineTo(xx + bw, gg + 10); c.fill();
        c.fillStyle = G(shade(st, -.35)); c.fillRect(xx - 3 * s, gg - bh * .6, 6 * s, 9 * s);
      }
      if (o.gate != null) { const gx = x + w * o.gate, gg = gy(gx); c.fillStyle = G('#120c08'); c.beginPath(); c.moveTo(gx - 13 * s, gg + 4); c.lineTo(gx - 13 * s, gg - hh * .55); c.quadraticCurveTo(gx, gg - hh * .85, gx + 13 * s, gg - hh * .55); c.lineTo(gx + 13 * s, gg + 4); c.fill(); }
      if (o.flag != null) { const fx = x + w * o.flag, fg = gy(fx) - hh * 1.35; c.strokeStyle = G('#2a1c10'); c.lineWidth = 2.2 * s; c.beginPath(); c.moveTo(fx, fg); c.lineTo(fx, fg - 70 * s); c.stroke(); flag(fx, fg - 70 * s, 44 * s, 26 * s, t, o.p * 9, o.flagCol); }
      if (o.lit) for (let i = 0; i < o.lit; i++) { const xx = x + w * (i + .5) / o.lit; addLight(xx, gy(xx) - hh * .7, o.p, 34 * s, 4 * s, 'flame', i); }
    },
    massif(o, t, pal) {   // a flat-topped Sahyadri hill with stepped basalt scarps (a fort's hill)
      if (!o._pts) {
        const r = rng(o.seed || 7), top = o.y - o.h, half = o.w / 2, h = o.h;
        const side = dir => {   // tall summit cliff, a ledge, a second scarp, then a long concave talus slope
          const a = [[o.x + dir * half, top]]; let x = o.x + dir * half, y = top;
          const seg = (dx, dy, n) => { for (let i = 1; i <= n; i++) a.push([x + dir * dx * i / n + (r() - .5) * 6, y + dy * i / n + (r() - .5) * 4]); x += dir * dx; y += dy; };
          seg(h * (.06 + r() * .05), h * (.36 + r() * .1), 4);
          seg(h * (.18 + r() * .2), h * .03, 2);
          seg(h * (.05 + r() * .05), h * (.16 + r() * .08), 3);
          const rest = o.y + 20 - y, spread = h * (.9 + r() * .5);
          for (let i = 1; i <= 8; i++) { const q = i / 8; a.push([x + dir * spread * q, y + rest * (1 - Math.pow(1 - q, 2.2)) + (r() - .5) * 5]); }
          a.push([x + dir * (spread + 600), o.y + 40]); return a; };
        const L = side(-1).reverse(), Rr = side(1), topPts = []; for (let i = 1; i < 12; i++) topPts.push([o.x - half + o.w * i / 12, top - (r() - .5) * 8]);
        o._pts = [...L, ...topPts, ...Rr]; o._top = top;
      }
      const col = o.col || pal.near, P = o._pts;
      const g = c.createLinearGradient(0, o._top, 0, o.y + 60); g.addColorStop(0, G(shade(col, .16))); g.addColorStop(.5, G(col)); g.addColorStop(1, G(shade(col, -.3)));
      c.beginPath(); c.moveTo(P[0][0], P[0][1] + 600); for (const q of P) c.lineTo(q[0], q[1]); c.lineTo(P[P.length - 1][0], P[P.length - 1][1] + 600); c.closePath(); c.fillStyle = g; c.fill();
      c.strokeStyle = rgba(pal.rim, .4); c.lineWidth = 2; c.beginPath(); P.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1] + 1)); c.stroke();
      c.strokeStyle = rgba('#000000', .16); c.lineWidth = 2; c.beginPath(); const r2 = rng((o.seed || 7) + 5);
      for (let i = 0; i < 18; i++) { const xx = o.x + (r2() - .5) * o.w * .95, yy = o._top + 8 + r2() * o.h * .3; c.moveTo(xx, yy); c.lineTo(xx + (r2() - .5) * 4, yy + 14 + r2() * 30); }
      c.stroke();
      const hz = c.createLinearGradient(0, o.y - o.h * .35, 0, o.y + 40); hz.addColorStop(0, rgba(pal.mist, 0)); hz.addColorStop(1, rgba(pal.mist, .3)); c.fillStyle = hz; c.fillRect(o.x - o.w * 2, o.y - o.h * .35, o.w * 4, o.h * .35 + 60);
    },
    trees(o, t) {   // forest canopy band
      const r = rng(o.seed || 5), col = o.col || '#1e2a1c';
      c.fillStyle = G(col);
      const pts = o.on ? ridgePts(o.on.seed, o.on.base, o.on.amp, o.on.mesa, o.on.rough) : null;
      c.beginPath(); const bases = [];
      for (let i = 0; i < o.n; i++) {
        const xx = o.x0 + (o.x1 - o.x0) * r(), base = pts ? ridgeAt(pts, xx) + 8 : o.ya != null ? lerp(o.ya, o.yb, (xx - o.x0) / (o.x1 - o.x0)) + r() * 20 : o.y + r() * (o.dy || 0), sz = o.sz * (.6 + r() * .7), sw = sin(t * .8 + i) * sz * .03;
        bases.push([xx, base - sz * .5]);
        c.moveTo(xx + sz, base - sz * .9); c.arc(xx + sw, base - sz * 1.05, sz, 0, TAU);
        c.moveTo(xx + sz * .7 + sz * .55, base - sz * .55); c.arc(xx + sz * .55, base - sz * .55, sz * .7, 0, TAU);
        c.moveTo(xx - sz * .55 + sz * .7, base - sz * .5); c.arc(xx - sz * .55, base - sz * .5, sz * .7, 0, TAU);
      }
      if (o.ya != null) { bases.sort((a, b) => a[0] - b[0]); c.moveTo(bases[0][0], 1600); for (const b of bases) c.lineTo(b[0], b[1]); c.lineTo(bases[bases.length - 1][0], 1600); c.closePath(); }
      c.fill();
      c.fillRect(o.x0 - 50, (o.y || 700) - (o.fillTop || 0), o.x1 - o.x0 + 100, o.fillTop != null ? 900 : 0);
    },
    ground(o, t, pal) {   // a gently rolling plateau / field reaching to the bottom of the frame
      const pts = ridgePts(o.seed || 3, o.y, o.amp || 16, 1.5, 6), col = o.col || pal.ground;
      const g = c.createLinearGradient(0, o.y - (o.amp || 16), 0, o.y + 260); g.addColorStop(0, G(shade(col, .14))); g.addColorStop(.25, G(col)); g.addColorStop(1, G(shade(col, -.45)));
      c.beginPath(); c.moveTo(-1100, 2200); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.lineTo(2700, 2200); c.closePath(); c.fillStyle = g; c.fill();
      c.strokeStyle = rgba(pal.rim, .25); c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1] + 1); c.stroke();
      if (o.grass !== 0) {   // grass tufts and stones
        const r = rng(o.seed || 3); c.strokeStyle = G(shade(col, -.3)); c.lineWidth = 2; c.beginPath();
        for (let i = 0; i < (o.grass || 70); i++) { const xx = r() * 2400 - 400, yy = ridgeAt(pts, xx) + 6 + r() * 200, hh = 6 + r() * 14, sw = sin(t * 1.3 + i) * 2; c.moveTo(xx, yy); c.lineTo(xx - 4 + sw, yy - hh); c.moveTo(xx, yy); c.lineTo(xx + 3 + sw, yy - hh * .8); c.moveTo(xx, yy); c.lineTo(xx + sw, yy - hh * 1.1); }
        c.stroke();
        c.fillStyle = G(shade(col, -.2)); for (let i = 0; i < 16; i++) { const xx = r() * 2200 - 300, yy = ridgeAt(pts, xx) + 20 + r() * 180; c.beginPath(); c.ellipse(xx, yy, 8 + r() * 16, 4 + r() * 6, 0, Math.PI, TAU); c.fill(); }
      }
    },
    slope(o, t, pal) {   // a steep hillside rising to the right (climbing shots)
      const col = o.col || pal.near, r = rng(o.seed || 4);
      c.fillStyle = G(col); c.beginPath(); c.moveTo(-600, 1400);
      for (let i = 0; i <= 40; i++) { const xx = -600 + i * 70, yy = lerp(o.y0, o.y1, i / 40) + (r() - .5) * 18; c.lineTo(xx, yy); }
      c.lineTo(2300, 1400); c.closePath(); c.fill();
      c.strokeStyle = rgba(pal.rim, .2); c.lineWidth = 2; c.beginPath(); c.moveTo(-600, o.y0); c.lineTo(2200, o.y1); c.stroke();
      c.fillStyle = G(shade(col, .08)); for (let i = 0; i < 26; i++) { const xx = r() * 2200 - 300, yy = lerp(o.y0, o.y1, (xx + 600) / 2800) + 30 + r() * 300; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + 30 + r() * 40, yy - 10 - r() * 20); c.lineTo(xx + 70 + r() * 40, yy); c.fill(); }
    },
    walls(o, t, pal) {  // a narrow rocky pass: cliffs on both sides
      const col = o.col || pal.near, r = rng(o.seed || 8);
      for (const side of [-1, 1]) {
        const ex = side < 0 ? o.x0 : o.x1, sd = (o.seed || 3) + side, edge = y => ex + side * (sin(y * .009 + sd) * 46 + sin(y * .031 + sd * 2) * 18 + (y > 760 ? -(y - 760) * .5 : 0) + (y < 200 ? (200 - y) * .25 : 0));
        const g = c.createLinearGradient(ex, 0, ex + side * 500, 0); g.addColorStop(0, G(shade(col, .14))); g.addColorStop(.25, G(col)); g.addColorStop(1, G(shade(col, -.3)));
        c.fillStyle = g; c.beginPath(); c.moveTo(ex + side * 1500, -500); c.lineTo(ex + side * 1500, 1400);
        for (let y = 1400; y >= -500; y -= 25) c.lineTo(edge(y), y);
        c.closePath(); c.fill();
        c.strokeStyle = rgba(pal.rim, .22); c.lineWidth = 2.5; c.beginPath(); for (let y = 1400; y >= -500; y -= 25) c[y === 1400 ? 'moveTo' : 'lineTo'](edge(y) - side * 2, y); c.stroke();
        c.strokeStyle = rgba('#000000', .22); c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 9; i++) { const yy = 60 + i * 95 + r() * 30, x0 = edge(yy) + side * 20; c.moveTo(x0, yy); c.quadraticCurveTo(x0 + side * 80, yy + 8, x0 + side * (140 + r() * 160), yy + 26); } c.stroke();
      }
    },
    tent(o, t) {   // shamiana: striped canopy on poles with a scalloped valance
      const {x, y} = o, s = o.s;
      c.save(); c.translate(x, y); c.scale(s, s);
      c.fillStyle = G('#5a1a1e'); c.beginPath(); c.moveTo(-430, 0); c.lineTo(-380, -60); c.lineTo(380, -60); c.lineTo(430, 0); c.fill();   // carpet
      c.fillStyle = G('#c9a24a'); c.fillRect(-370, -52, 740, 6);
      c.fillStyle = G('#3a1418'); c.fillRect(-360, -420, 720, 360);   // shadowed interior back cloth
      for (let i = 0; i < 12; i++) { c.fillStyle = G(i % 2 ? '#7a1e24' : '#e8d29a'); c.fillRect(-360 + i * 60, -420, 60, 360); }
      c.fillStyle = 'rgba(20,8,6,.45)'; c.fillRect(-360, -420, 720, 360);
      c.fillStyle = G('#2a1a10'); for (const px of [-400, 400]) c.fillRect(px - 5, -470, 10, 470);
      c.fillStyle = G('#b8282c'); c.beginPath(); c.moveTo(-470, -440); c.quadraticCurveTo(0, -560, 470, -440); c.lineTo(470, -420); c.lineTo(-470, -420); c.fill();
      for (let i = 0; i < 16; i++) { c.fillStyle = G(i % 2 ? '#e0b048' : '#9a1e22'); c.beginPath(); c.arc(-440 + i * 58.6, -420, 29, 0, Math.PI); c.fill(); }
      c.restore();
      addLight(x - 300 * s, y - 330 * s, o.p, 220 * s, 0, 'glow'); addLight(x + 300 * s, y - 330 * s, o.p, 220 * s, 0, 'glow');
    },
    hall(o, t) {   // Mughal hall of audience: cusped arches on columns, raised jharokha throne
      const {x, y} = o, s = o.s, st = o.col || '#b8604a', mar = '#ebe2d0';
      c.save(); c.translate(x, y); c.scale(s, s);
      stoneFill(-1300, -900, 2600, 900, shade(st, -.35));
      for (let i = -6; i <= 6; i++) {
        const ax = i * 210; stoneFill(ax - 22, -620, 44, 620, mar);
        c.fillStyle = G('#2a1610'); c.beginPath(); c.moveTo(ax + 30, 0); c.lineTo(ax + 30, -420);
        for (let k = 0; k <= 6; k++) { const a = Math.PI + k * Math.PI / 6, rx = 75; c.quadraticCurveTo(ax + 105 + cos(a - .26) * rx * 1.12, -440 + sin(a - .26) * rx * 1.4, ax + 105 + cos(a) * rx, -440 + sin(a) * rx * 1.25); }
        c.lineTo(ax + 180, 0); c.fill();
        c.fillStyle = G(shade(mar, -.15)); c.fillRect(ax - 30, -640, 60, 22);
      }
      c.fillStyle = G(shade(st, -.1)); c.fillRect(-1300, -700, 2600, 60); c.fillStyle = G('#d4a84a'); c.fillRect(-1300, -648, 2600, 6);
      // jharokha throne balcony
      stoneFill(-170, -520, 340, 250, mar); c.fillStyle = G('#3a2214'); c.fillRect(-130, -500, 260, 160);
      c.fillStyle = G('#d4a84a'); c.fillRect(-180, -280, 360, 14); c.beginPath(); c.moveTo(-190, -520); c.quadraticCurveTo(0, -660, 190, -520); c.fill();
      c.fillStyle = G('#e8c45a'); c.beginPath(); c.arc(0, -655, 12, 0, TAU); c.fill();
      // floor and carpet
      c.fillStyle = G('#6e2a24'); c.fillRect(-1300, -10, 2600, 400); c.fillStyle = G('#d4a84a'); c.fillRect(-1300, -10, 2600, 5);
      c.restore();
      for (let i = -2; i <= 2; i++) addLight(x + i * 420 * s, y - 520 * s, o.p, 260 * s, 0, 'glow');
    },
    room(o, t) {   // a lamp-lit room with a window (memory / house arrest)
      const {x, y} = o, s = o.s, st = o.col || '#6a4a32';
      c.save(); c.translate(x, y); c.scale(s, s);
      stoneFill(-1200, -900, 2400, 900, st);
      c.fillStyle = G(shade(st, -.18)); for (let i = 0; i < 6; i++) c.fillRect(-1200, -880 + i * 150, 2400, 4);
      // window with night sky and a fort on a hill
      const wx = o.win != null ? o.win - x : 260; c.fillStyle = '#0d1630'; c.fillRect(wx - 110, -620, 220, 280);
      c.fillStyle = '#f2ecd4'; c.beginPath(); c.arc(wx + 50, -560, 16, 0, TAU); c.fill();
      c.fillStyle = '#05070e'; c.beginPath(); c.moveTo(wx - 110, -340); c.lineTo(wx - 110, -420); c.lineTo(wx - 40, -470); c.lineTo(wx + 30, -470); c.lineTo(wx + 110, -400); c.lineTo(wx + 110, -340); c.fill();
      c.fillRect(wx - 50, -486, 70, 16);
      c.fillStyle = G('#3a2414'); c.fillRect(wx - 122, -632, 244, 14); c.fillRect(wx - 122, -346, 244, 14); c.fillRect(wx - 122, -632, 14, 300); c.fillRect(wx + 108, -632, 14, 300); c.fillRect(wx - 4, -620, 8, 280);
      c.fillStyle = G(shade(st, -.4)); c.fillRect(-1200, -4, 2400, 400);
      if (o.bed != null) { const bx = o.bed - x; c.fillStyle = G('#4a2e1a'); c.fillRect(bx - 230, -120, 460, 24); c.fillRect(bx - 220, -96, 14, 96); c.fillRect(bx + 206, -96, 14, 96); c.fillStyle = G('#e8e0cc'); c.fillRect(bx - 226, -128, 452, 10); }
      c.restore();
    },
    lamp(o, t) {   // standing oil lamp (samai)
      const {x, y} = o, s = o.s;
      c.fillStyle = G('#b8862e'); c.fillRect(x - 4 * s, y - 120 * s, 8 * s, 120 * s); c.beginPath(); c.ellipse(x, y - 2 * s, 26 * s, 7 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x, y - 122 * s, 22 * s, 6 * s, 0, 0, TAU); c.fill();
      addLight(x, y - 128 * s, o.p, 300 * s, 13 * s, 'flame', 3);
    },
    fire(o, t) {   // sacred fire / campfire: logs, fire light
      const {x, y} = o, s = o.s;
      if (o.kund) { c.fillStyle = G('#7a5a40'); c.beginPath(); c.moveTo(x - 60 * s, y); c.lineTo(x - 48 * s, y - 30 * s); c.lineTo(x + 48 * s, y - 30 * s); c.lineTo(x + 60 * s, y); c.fill(); c.fillStyle = G('#5a3e2a'); c.fillRect(x - 48 * s, y - 34 * s, 96 * s, 6 * s); }
      c.strokeStyle = G('#3a2010'); c.lineWidth = 8 * s; c.beginPath(); c.moveTo(x - 30 * s, y - (o.kund ? 30 : 0) * s); c.lineTo(x + 26 * s, y - (o.kund ? 44 : 14) * s); c.moveTo(x + 30 * s, y - (o.kund ? 30 : 0) * s); c.lineTo(x - 24 * s, y - (o.kund ? 44 : 14) * s); c.stroke();
      addLight(x, y - (o.kund ? 34 : 6) * s, o.p, 420 * s, 26 * s, 'fire', o.seed || 1);
    },
    camps(o, t) {  // a besieging army's campfires scattered over the plain
      const r = rng(o.seed || 9); for (let i = 0; i < o.n; i++) { const xx = o.x0 + r() * (o.x1 - o.x0), yy = o.y + r() * o.dy; addLight(xx, yy, o.p, 16 + r() * 10, 2.2 + r() * 1.5, 'ember', i); }
      if (o.tents) { c.fillStyle = G(o.tentCol || '#3a3428'); const r2 = rng((o.seed || 9) + 1); for (let i = 0; i < o.tents; i++) { const xx = o.x0 + r2() * (o.x1 - o.x0), yy = o.y + r2() * o.dy, w = 14 + r2() * 12; c.beginPath(); c.moveTo(xx - w, yy); c.lineTo(xx, yy - w * .9); c.lineTo(xx + w, yy); c.fill(); } }
    },
    mansion(o, t) {   // Lal Mahal, Pune: a two-storey wada with lit windows and a gate
      const {x, y} = o, s = o.s, st = o.col || '#7a3a2a';
      c.save(); c.translate(x, y); c.scale(s, s);
      stoneFill(-640, -90, 1280, 90, '#5a4436');    // compound wall
      stoneFill(-460, -420, 920, 340, st);
      c.fillStyle = G('#3a1c12'); c.fillRect(-480, -436, 960, 20); c.fillRect(-480, -250, 960, 16);
      c.fillStyle = G('#2a120c'); c.beginPath(); c.moveTo(-500, -436); c.lineTo(-420, -500); c.lineTo(420, -500); c.lineTo(500, -436); c.fill();
      for (let i = 0; i < 7; i++) { const wx = -390 + i * 130; for (const wy of [-390, -210]) { const lit = (i * 3 + (wy > -300 ? 1 : 0)) % 4 !== 0; c.fillStyle = lit ? '#e8a24a' : G('#1a0c08'); c.beginPath(); c.moveTo(wx - 26, wy + 90); c.lineTo(wx - 26, wy + 20); c.quadraticCurveTo(wx, wy - 4, wx + 26, wy + 20); c.lineTo(wx + 26, wy + 90); c.fill(); c.fillStyle = G('#2a140c'); c.fillRect(wx - 2, wy + 10, 4, 80); if (lit) addLight(x + wx * s, y + (wy + 50) * s, o.p, 90 * s, 0, 'glow'); } }
      c.fillStyle = G('#1a0c08'); c.beginPath(); c.moveTo(-70, 0); c.lineTo(-70, -130); c.quadraticCurveTo(0, -190, 70, -130); c.lineTo(70, 0); c.fill();
      c.strokeStyle = G('#2a1c10'); c.lineWidth = 4; c.beginPath(); c.moveTo(400, -500); c.lineTo(400, -640); c.stroke(); flag(400, -640, 80, 44, t, 4, o.flagCol || '#2e6a3a');
      c.restore();
    },
    city(o, t) {   // distant rooftops of Pune with a few lights
      const r = rng(o.seed || 21); c.fillStyle = G(o.col || '#120e14'); c.beginPath(); c.moveTo(-1000, o.y + 300);
      for (let xx = -1000; xx < 2600; xx += 40 + r() * 60) { const hh = 20 + r() * 50; c.lineTo(xx, o.y - hh); c.lineTo(xx + 30, o.y - hh - 16 * r()); c.lineTo(xx + 60, o.y - hh); }
      c.lineTo(2600, o.y + 300); c.fill();
      for (let i = 0; i < (o.lights || 0); i++) addLight(-200 + r() * 2000, o.y - 10 - r() * 40, o.p, 18, 0, 'glow', i);
    },
    throne(o, t) {   // coronation dais: steps, golden throne, meghdambari canopy, flags
      const {x, y} = o, s = o.s;
      c.save(); c.translate(x, y); c.scale(s, s);
      for (let i = 0; i < 4; i++) stoneFill(-260 + i * 24, -24 * (i + 1), 520 - i * 48, 24, '#8a7a6a');
      c.fillStyle = G('#a8242a'); c.fillRect(-120, -96, 240, 10);
      c.fillStyle = G('#d6a640'); c.fillRect(-90, -250, 180, 18); c.fillRect(-100, -170, 200, 74); c.fillRect(-90, -250, 14, 100); c.fillRect(76, -250, 14, 100);
      c.fillStyle = G('#8a1c22'); c.fillRect(-76, -232, 152, 62);
      c.fillStyle = G('#e8c050'); c.beginPath(); c.arc(0, -262, 22, Math.PI, TAU); c.fill();
      // canopy on four posts
      c.fillStyle = G('#c89a38'); for (const px of [-200, 200]) c.fillRect(px - 6, -470, 12, 374);
      c.fillStyle = G('#d6a640'); c.beginPath(); c.moveTo(-240, -460); c.quadraticCurveTo(-180, -600, 0, -620); c.quadraticCurveTo(180, -600, 240, -460); c.fill();
      c.fillStyle = G('#a8242a'); c.fillRect(-244, -470, 488, 18);
      for (let i = 0; i < 13; i++) { c.fillStyle = G(i % 2 ? '#e8c050' : '#a8242a'); c.beginPath(); c.arc(-228 + i * 38, -452, 13, 0, Math.PI); c.fill(); }
      c.fillStyle = G('#f0d060'); c.beginPath(); c.arc(0, -630, 14, 0, TAU); c.fill(); c.fillRect(-2, -664, 4, 30);
      c.restore();
      for (const px of [-1, 1]) { const fx = x + px * 330 * s; c.strokeStyle = G('#2a1c10'); c.lineWidth = 5 * s; c.beginPath(); c.moveTo(fx, y); c.lineTo(fx, y - 620 * s); c.stroke(); flag(fx, y - 620 * s, 130 * s, 76 * s, t, px * 3); }
    },
    baskets(o, t) {   // two porters' sweet baskets on a pole (drawn at a moving x)
      const x = o.x, y = o.y, s = o.s;
      for (const dx of [-70, 70]) { c.fillStyle = G('#9a7038'); c.beginPath(); c.ellipse(x + dx * s, y - 80 * s, 62 * s, 50 * s, 0, 0, TAU); c.fill(); c.strokeStyle = G('#6a4a20'); c.lineWidth = 3 * s; for (let k = -2; k <= 2; k++) { c.beginPath(); c.ellipse(x + dx * s, y - 80 * s, 62 * s, 50 * s * (1 - abs(k) * .3), 0, 0, TAU); c.stroke(); } c.fillStyle = G('#c8302c'); c.beginPath(); c.ellipse(x + dx * s, y - 126 * s, 50 * s, 12 * s, 0, 0, TAU); c.fill(); }
    },
    palkhi(o, t) {   // palanquin carried on a long pole
      const x = o.x, y = o.y, s = o.s;
      c.strokeStyle = G('#3a2414'); c.lineWidth = 7 * s; c.beginPath(); c.moveTo(x - 190 * s, y - 150 * s); c.lineTo(x + 190 * s, y - 150 * s); c.stroke();
      c.fillStyle = G('#6a2a1a'); c.fillRect(x - 60 * s, y - 170 * s, 120 * s, 70 * s);
      c.fillStyle = G('#8a3020'); c.beginPath(); c.moveTo(x - 70 * s, y - 170 * s); c.quadraticCurveTo(x, y - 230 * s, x + 70 * s, y - 170 * s); c.fill();
    },
    cannon(o, t) {   // flashes from a far fort's guns (Vishalgad) every few seconds
      const per = o.per || 2.2; for (let i = 0; i < (o.n || 2); i++) { const ph = ((t - (o.at || 0) - i * per * .37) % per + per) % per; if (t > (o.at || 0) && ph < .4) addLight(o.x + i * 40, o.y, o.p, 140 * (1 - ph / .4) + 20, 0, 'flash'); }
    },
    birds(o, t) {   // a flock gliding across
      c.strokeStyle = G(o.col || '#1a1414'); c.lineWidth = 2; c.beginPath();
      for (let i = 0; i < (o.n || 7); i++) { const x = o.x + t * (o.v || 40) + (i % 4) * 34 + i * 18, y = o.y + ((i * 37) % 60) + sin(t * 2 + i) * 4, f = sin(t * 9 + i * 1.7) * 5, w = 9; c.moveTo(x - w, y - f); c.quadraticCurveTo(x - w / 2, y - 3, x, y); c.quadraticCurveTo(x + w / 2, y - 3, x + w, y - f); }
      c.stroke();
    },
    mist(o, t, pal) { const sp = mistSprite(o.col || pal.mist); c.globalAlpha = o.a ?? .3; for (let i = 0; i < (o.n || 5); i++) { const w = o.w || 900, xx = ((i * 520 + t * (o.v ?? 9) * (i % 2 ? 1 : .6)) % (2600 + w)) - 700 - w * .3; c.drawImage(sp, xx, o.y - (o.h || 80) / 2 + (i % 3) * 14, w, o.h || 80); } c.globalAlpha = 1; },
    ridge(o, t, pal) { drawRidge(o, pal); },
    flagpole(o, t) { c.strokeStyle = G('#2a1c10'); c.lineWidth = 4 * o.s; c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.x, o.y - 260 * o.s); c.stroke(); flag(o.x, o.y - 260 * o.s, 120 * o.s, 70 * o.s, t, o.seed || 2); },
    seat(o) { const {x, y, s} = o; c.fillStyle = G('#5a3418'); c.fillRect(x - 70 * s, y - 70 * s, 130 * s, 12 * s); c.fillStyle = G('#3a200e'); c.fillRect(x - 64 * s, y - 58 * s, 10 * s, 58 * s); c.fillRect(x + 44 * s, y - 58 * s, 10 * s, 58 * s); c.fillStyle = G('#8a2a24'); c.fillRect(x - 70 * s, y - 76 * s, 130 * s, 7 * s); },
    sheet(o) { c.fillStyle = G('#efe6d2'); c.beginPath(); c.moveTo(o.x0, o.y); c.quadraticCurveTo(o.x0 + 10, o.y - o.h, o.x0 + 60, o.y - o.h * 1.05); c.lineTo(o.x1 - 30, o.y - o.h * .8); c.quadraticCurveTo(o.x1 + 6, o.y - o.h * .6, o.x1 + 10, o.y); c.closePath(); c.fill(); c.strokeStyle = G('#c8bca4'); c.lineWidth = 2; c.beginPath(); for (let i = 1; i < 4; i++) { const xx = lerp(o.x0, o.x1, i / 4); c.moveTo(xx, o.y - o.h * .9); c.quadraticCurveTo(xx + 14, o.y - o.h * .45, xx + 4, o.y); } c.stroke(); },
    petals(o, t) { const cols = ['#f08a1a', '#e8c040', '#c0242a']; for (let i = 0; i < o.n; i++) { const x = ((i * 211.3) % 1900) - 150 + sin(t * .8 + i) * 40, y = ((i * 97.1 + t * (55 + (i % 5) * 12)) % 1050) - 120, r = t * 2 + i; c.fillStyle = G(cols[i % 3]); c.beginPath(); c.ellipse(x, y, 6, 3 + 2 * abs(sin(r)), r, 0, TAU); c.fill(); } },
    rope(o) { c.strokeStyle = G('#8a6a40'); c.lineWidth = 3; c.beginPath(); c.moveTo(o.x0, o.y0); c.quadraticCurveTo((o.x0 + o.x1) / 2 + 20, (o.y0 + o.y1) / 2, o.x1, o.y1); c.stroke(); },
    rocks(o, t, pal) { const r = rng(o.seed || 31); c.fillStyle = G(o.col || shade(pal.near, -.2)); for (let i = 0; i < (o.n || 6); i++) { const xx = o.x0 + r() * (o.x1 - o.x0), w = 60 + r() * 140, hh = 30 + r() * 90; c.beginPath(); c.moveTo(xx - w, o.y + 40); c.quadraticCurveTo(xx - w * .7, o.y - hh, xx, o.y - hh * 1.1); c.quadraticCurveTo(xx + w * .8, o.y - hh * .8, xx + w, o.y + 40); c.fill(); } },
    crowd(o, t) { drawCrowd(o, t); }
  };

  // ---------- figures ----------
  const POSE = {
    stand: {l: 0, h: 0, uF: .12, fF: -.14, uB: -.1, fB: .18, tF: .07, sF: -.05, tB: -.07, sB: .03, w: .55},
    hilt: {l: 0, h: 0, uF: .4, fF: -1.05, uB: -.1, fB: .2, tF: .07, sF: -.05, tB: -.07, sB: .03, w: .5},
    raise: {l: -.07, h: .3, uF: 2.95, fF: .1, uB: -.3, fB: .35, tF: .2, sF: -.1, tB: -.14, sB: .04, w: .02},
    hand: {l: -.03, h: .15, uF: 2.55, fF: .4, uB: -.1, fB: .2, tF: .07, sF: -.05, tB: -.07, sB: .03, w: .5},
    point: {l: .05, h: 0, uF: 1.5, fF: .06, uB: -.1, fB: .2, tF: .22, sF: -.1, tB: -.16, sB: .05, w: .2},
    pray: {l: .04, h: -.12, uF: .42, fF: 1.85, uB: .38, fB: 1.9, tF: .07, sF: -.05, tB: -.07, sB: .03, w: .55},
    kneel: {l: .06, h: -.12, uF: .42, fF: 1.85, uB: .38, fB: 1.9, tF: 1.45, sF: -1.45, tB: .12, sB: -1.72, w: .55},
    offer: {l: .12, h: -.05, uF: 1.1, fF: .45, uB: .9, fB: .6, tF: 1.45, sF: -1.45, tB: .12, sB: -1.72, w: .55},
    kneelSword: {l: .02, h: .1, uF: .7, fF: 2.0, uB: -.05, fB: .3, tF: 1.45, sF: -1.45, tB: .12, sB: -1.72, w: .05},
    sit: {l: -.04, h: 0, uF: .55, fF: .95, uB: .35, fB: .9, tF: 1.5, sF: -1.48, tB: 1.42, sB: -1.4, w: .5},
    sitSword: {l: -.04, h: .05, uF: .55, fF: 2.2, uB: .35, fB: .9, tF: 1.5, sF: -1.48, tB: 1.42, sB: -1.4, w: .05},
    floor: {l: .02, h: 0, uF: .45, fF: .9, uB: .3, fB: .8, tF: 1.45, sF: -2.55, tB: 1.35, sB: -2.6, w: .5},
    embrace: {l: .14, h: -.05, uF: 1.45, fF: .6, uB: 1.35, fB: .7, tF: .12, sF: -.05, tB: -.12, sB: .03, w: .5},
    grip: {l: .2, h: -.1, uF: 1.7, fF: .9, uB: 1.25, fB: .2, tF: .25, sF: -.1, tB: -.2, sB: .05, w: .5},
    strike: {l: .18, h: .05, uF: 1.62, fF: .1, uB: -.45, fB: .55, tF: .5, sF: -.22, tB: -.38, sB: .1, w: -.05},
    slash: {l: -.05, h: .15, uF: 2.6, fF: .6, uB: .9, fB: .5, tF: .4, sF: -.25, tB: -.3, sB: .05, w: .3},
    guard: {l: .06, h: 0, uF: 1.05, fF: 1.1, uB: 1.0, fB: .55, tF: .38, sF: -.28, tB: -.32, sB: .05, w: .35},
    recoil: {l: -.25, h: .25, uF: 1.0, fF: 1.25, uB: .6, fB: 1.0, tF: -.05, sF: -.1, tB: -.28, sB: .1, w: .5},
    fall: {l: .5, h: -.45, uF: .3, fF: .1, uB: .5, fB: .55, tF: 1.45, sF: -1.45, tB: .12, sB: -1.72, w: .05},
    carry: {l: .04, h: 0, uF: 2.55, fF: 1.05, uB: -.12, fB: .2, tF: .07, sF: -.05, tB: -.07, sB: .03, w: .5},
    bow: {l: .3, h: -.35, uF: .35, fF: .25, uB: .25, fB: .25, tF: .07, sF: -.05, tB: -.07, sB: .03, w: .5},
    turn: {l: -.04, h: .2, uF: .2, fF: -.6, uB: -.2, fB: .3, tF: .07, sF: -.05, tB: -.07, sB: .03, w: .5},
    climb: {l: .38, h: .25, uF: 2.25, fF: .25, uB: 1.6, fB: .35, tF: .95, sF: -.95, tB: -.1, sB: .1, w: .5},
    tell: {l: .03, h: .06, uF: .85, fF: 1.15, uB: -.06, fB: .25, tF: .07, sF: -.05, tB: -.07, sB: .03, w: .5},
    sitTell: {l: .02, h: .05, uF: .9, fF: 1.15, uB: .35, fB: .9, tF: 1.5, sF: -1.48, tB: 1.42, sB: -1.4, w: .5},
    sitTell2: {l: .05, h: -.02, uF: 1.15, fF: .7, uB: .35, fB: .9, tF: 1.5, sF: -1.48, tB: 1.42, sB: -1.4, w: .5},
    ride: {l: -.04, h: 0, uF: .5, fF: 1.0, uB: .45, fB: 1.05, tF: 1.05, sF: -1.3, tB: 1.05, sB: -1.3, w: .55},
    rideSword: {l: -.08, h: .25, uF: 2.95, fF: .1, uB: .45, fB: 1.05, tF: 1.05, sF: -1.3, tB: 1.05, sB: -1.3, w: .02},
    rideCharge: {l: .18, h: .05, uF: 1.55, fF: .12, uB: .55, fB: .9, tF: 1.1, sF: -1.4, tB: 1.1, sB: -1.4, w: -.05},
    rideWave: {l: -.04, h: .12, uF: 2.5, fF: .4, uB: .45, fB: 1.05, tF: 1.05, sF: -1.3, tB: 1.05, sB: -1.3, w: .5},
    sitWave: {l: -.02, h: .12, uF: 2.5, fF: .4, uB: .35, fB: .9, tF: 1.5, sF: -1.48, tB: 1.42, sB: -1.4, w: .5},
    dodge: {l: -.22, h: .12, uF: .7, fF: 1.2, uB: .5, fB: 1.0, tF: .65, sF: -1.0, tB: -.45, sB: -.35, w: .4},
    bowDraw: {l: .02, h: .05, uF: 1.55, fF: 0, uB: 1.45, fB: 2.9, tF: .3, sF: -.1, tB: -.25, sB: .05, w: .5},
    work: {l: .3, h: -.2, uF: .7, fF: .5, uB: .55, fB: .55, tF: .2, sF: -.2, tB: -.1, sB: -.08, w: .5},
    look: {l: -.05, h: .28, uF: 2.2, fF: 1.5, uB: -.1, fB: .2, tF: .07, sF: -.05, tB: -.07, sB: .03, w: .5}
  };
  const KEYS = ['l', 'h', 'uF', 'fF', 'uB', 'fB', 'tF', 'sF', 'tB', 'sB', 'w'];
  // looks: tur = headwear, tc = its colour, robe/sash/leg colours, beard style, hem (0 = knee tunic, 1 = long robe)
  const SK = '#c08a5e';
  const LOOK = {
    shivaji: {tur: 'pheta', tc: '#f08a1a', robe: '#f2e8d0', sash: '#b0262c', leg: '#e6dac0', skin: SK, beard: 'goatee', plume: 1, hem: .55, pearls: 1},
    shivajiYoung: {tur: 'pheta', tc: '#f08a1a', robe: '#f2e8d0', sash: '#b0262c', leg: '#e6dac0', skin: SK, beard: 'young', plume: 1, hem: .45, pearls: 1},
    shivajiKing: {tur: 'pheta', tc: '#f08a1a', robe: '#fbf3dc', sash: '#d6a640', leg: '#efe4c8', skin: SK, beard: 'goatee', plume: 1, hem: .7, pearls: 1, crown: 1},
    boy: {tur: 'pheta', tc: '#f08a1a', robe: '#f2e8d0', sash: '#b0262c', leg: '#e6dac0', skin: SK, beard: 'none', hem: .3, size: .62},
    tanaji: {tur: 'pheta', tc: '#b5222b', robe: '#ece4d0', sash: '#e08a1e', leg: '#d8ccb0', skin: '#b47a4e', beard: 'big', hem: .3, shield: 1},
    suryaji: {tur: 'pheta', tc: '#7a1c2c', robe: '#e2d8c2', sash: '#c9a34a', leg: '#d2c6aa', skin: '#b07650', beard: 'mous', hem: .3, shield: 1},
    yesaji: {tur: 'pheta', tc: '#e2b23a', robe: '#e8dfca', sash: '#8a2430', leg: '#d6caae', skin: '#a86e46', beard: 'mous', hem: .3, shield: 1, size: 1.04},
    pasalkar: {tur: 'pheta', tc: '#962a20', robe: '#dcd2bc', sash: '#3c4a7a', leg: '#ccc0a4', skin: '#b07a52', beard: 'full', beardC: '#d8d4cc', hem: .35},
    dadaji: {tur: 'pagadi', tc: '#a8232a', robe: '#f4efe2', sash: '#d6a640', leg: '#e8e0cc', skin: '#c49066', beard: 'mous', hem: .75},
    bajiprabhu: {tur: 'pheta', tc: '#c43a1f', robe: '#e4dac4', sash: '#f08a1e', leg: '#d6caae', skin: '#a87048', beard: 'big', hem: .3, size: 1.06},
    maval: {tur: 'pheta', tc: '#efe8d8', robe: '#d8cdb4', sash: '#7a2a24', leg: '#cdbfa2', skin: '#a8724a', beard: 'mous', hem: .2},
    maval2: {tur: 'pheta', tc: '#c8402a', robe: '#cfc2a6', sash: '#2c3a5a', leg: '#c4b698', skin: '#9c6842', beard: 'mous', hem: .2, shield: 1},
    jijabai: {kind: 'woman', saree: '#7d1b2c', border: '#d9a83a', blouse: '#3c5a2e', skin: '#c48c62'},
    jijabaiOld: {kind: 'woman', saree: '#ece4d2', border: '#9a2030', blouse: '#ece4d2', skin: '#c08a62', grey: 1},
    afzal: {tur: 'mughal', tc: '#f2efe6', robe: '#2f5a3c', sash: '#c9a34a', leg: '#e6dcc8', skin: '#c49a72', beard: 'full', beardC: '#1a1410', hem: .8, size: 1.24, wide: 1.3},
    adil: {tur: 'mughal', tc: '#ece8dc', robe: '#3e5a40', sash: '#a08040', leg: '#d0c8b0', skin: '#b88a62', beard: 'full', hem: .5},
    mughal: {tur: 'helmet', tc: '#8a9098', robe: '#6a5a48', sash: '#2e6a3a', leg: '#a89878', skin: '#b88a62', beard: 'full', hem: .5, mail: 1},
    noble: {tur: 'mughal', tc: '#f4f0e4', robe: '#5a3a6a', sash: '#d6a640', leg: '#e6dcc8', skin: '#c49a72', beard: 'full', hem: .85, aigrette: 1},
    noble2: {tur: 'mughal', tc: '#e8dcc0', robe: '#2a4a6a', sash: '#d6a640', leg: '#e6dcc8', skin: '#c09068', beard: 'full', hem: .85},
    aurangzeb: {tur: 'mughal', tc: '#ffffff', robe: '#f6f2e6', sash: '#c9a34a', leg: '#f0ead8', skin: '#d0a47c', beard: 'full', beardC: '#bcb6ac', hem: .85, aigrette: 1},
    jaisingh: {tur: 'mughal', tc: '#e9c46a', robe: '#f3ead8', sash: '#a8232a', leg: '#ece2cc', skin: '#c49a72', beard: 'side', hem: .8, aigrette: 1},
    shaista: {tur: 'mughal', tc: '#f4f0e4', robe: '#6a2a4a', sash: '#d6a640', leg: '#e6dcc8', skin: '#c8a07a', beard: 'full', beardC: '#5a4a40', hem: .8, size: 1.08, wide: 1.15},
    kartalab: {tur: 'mughal', tc: '#f0e8d8', robe: '#4a3e6a', sash: '#d6a640', leg: '#e0d6c0', skin: '#c49a72', beard: 'full', hem: .8, aigrette: 1},
    priest: {kind: 'priest', robe: '#f6f0e0', sash: '#f08a1a', leg: '#f6f0e0', skin: '#c8946a', beard: 'full', beardC: '#e6e2da', hem: .7},
    priest2: {kind: 'priest', robe: '#f6f0e0', sash: '#d0242a', leg: '#f6f0e0', skin: '#bc8a60', beard: 'none', hem: .7},
    sadhu: {tur: 'bun', tc: '#2a1a12', robe: '#e07a1e', sash: '#b85a14', leg: '#e07a1e', skin: '#b07a52', beard: 'full', beardC: '#2a2018', hem: .8},
    sambhaji: {tur: 'pheta', tc: '#d0302a', robe: '#f2e8d0', sash: '#f08a1a', leg: '#e6dac0', skin: SK, beard: 'none', hem: .35, size: .66},
    hiroji: {tur: 'none', robe: '#f2e8d0', sash: '#b0262c', leg: '#e6dac0', skin: '#b07650', beard: 'mous', hem: .5},
    villager: {tur: 'pheta', tc: '#f2ece0', robe: '#e6dcc6', sash: '#b85a2a', leg: '#ded2b8', skin: '#a8724a', beard: 'mous', hem: .25},
    woman: {kind: 'woman', saree: '#2e6a4a', border: '#e0b040', blouse: '#8a2030', skin: '#b88058'},
    woman2: {kind: 'woman', saree: '#b03a2a', border: '#e8c050', blouse: '#2a3a6a', skin: '#b0784e'}
  };
  // what a crowd member looks like, by army
  const CROWD = {maval: ['maval', 'maval2', 'maval'], mughal: ['mughal', 'mughal', 'adil'], adil: ['adil', 'adil', 'mughal'], court: ['noble', 'noble2', 'adil'], people: ['villager', 'woman', 'maval', 'woman2', 'villager']};

  function poseOf(name) { return POSE[name] || POSE.stand; }
  function makeActor(sp) {
    if (sp.animal) return makeAnimal(sp);
    const L = LOOK[sp.who] || LOOK.maval, p0 = poseOf(sp.pose || 'stand');
    return {sp, L, ride: !!sp.ride, x: sp.walk ? sp.walk[0] : sp.x, y: sp.walk && sp.walk[4] != null ? sp.walk[4] : sp.y, s: sp.s || 1, face: sp.face || 1, item: sp.item, cur: {...p0}, ph: (sp.x || 0) * .013 + (sp.y || 0) * .007, sil: sp.sil, silC: sp.silC, tag: sp.tag, tagAt: sp.tagAt, moving: false, dist: 0};
  }
  function updateActor(a, t, dt, D) {
    if (a.animal) return updateAnimal(a, t, dt, D);
    const sp = a.sp; let pn = sp.pose || 'stand';
    if (sp.acts) for (const [tt, p] of sp.acts) if (t >= (tt <= 1 && tt > 0 && sp.frac ? tt * D : tt)) pn = p;
    const tgt = poseOf(pn); let mv = false;
    if (sp.walk) {
      const [x0, x1, t0, t1, y0, y1] = sp.walk, u = clamp((t - t0) / (t1 - t0), 0, 1), nx = lerp(x0, x1, u);
      if (y0 != null) a.y = lerp(y0, y1 ?? y0, u);
      mv = u > 0 && u < 1; a.dist += abs(nx - a.x); a.x = nx;
    }
    const k = Math.min(1, dt * (sp.snap || 5.5));
    for (const key of KEYS) a.cur[key] += (tgt[key] - a.cur[key]) * k;
    if (mv) {
      const S = a.s * 230 * (a.L.size || 1), ph = a.dist / (S * .62) * Math.PI, sF = sin(ph), cF = cos(ph), st = sp.stride || .38;
      a.cur.tF = st * sF; a.cur.tB = -st * sF; a.cur.sF = -.08 - .6 * Math.max(0, cF); a.cur.sB = -.08 - .6 * Math.max(0, -cF);
      if (!a.item || a.item === 'sword' || a.item === 'sheath') { a.cur.uF = .1 - .35 * sF; a.cur.uB = -.1 + .35 * sF; a.cur.fF = -.15 - .1 * sF; }
      else a.cur.uB = -.1 + .3 * sF;
      a.cur.l = Math.max(a.cur.l, .06);
    }
    a.moving = mv;
  }

  // figure drawn in unit space (height 1, facing +x, feet at 0,0)
  function figure(a, t, p) {
    const L = a.L, P = a.cur, S = a.s * 230 * (L.size || 1), sil = a.sil, wd = L.wide || 1;
    const col = h => sil ? a.silC : G(h), out = sil ? a.silC : G('#1c120c');
    const kF = [.25 * sin(P.tF), .25 * cos(P.tF)], aF = [kF[0] + .25 * sin(P.tF + P.sF), kF[1] + .25 * cos(P.tF + P.sF)];
    const kB = [.25 * sin(P.tB), .25 * cos(P.tB)], aB = [kB[0] + .25 * sin(P.tB + P.sB), kB[1] + .25 * cos(P.tB + P.sB)];
    const drop = a.ride ? 0 : Math.max(kF[1], aF[1], kB[1], aB[1]) + .022, hip = [0, -drop];
    const add = (q, d) => [q[0] + d[0], q[1] + d[1]];
    const KF = add(hip, kF), AF = add(hip, aF), KB = add(hip, kB), AB = add(hip, aB);
    const br = 1 + sin(t * 1.9 + a.ph) * .007, up = [sin(P.l), -cos(P.l)], fw = [cos(P.l), sin(P.l)];
    const at = (b, u, f) => [b[0] + up[0] * u + fw[0] * f, b[1] + up[1] * u + fw[1] * f];
    const NB = at(hip, .318 * br, .005), SF = at(hip, .292 * br, .02 * wd), SB = at(hip, .29 * br, -.035 * wd);
    const HC = at(NB, .072, .008 + P.h * .02);
    const arm = (sh, u, f) => { const A = u + P.l, E = [sh[0] + .155 * sin(A), sh[1] + .155 * cos(A)], B = A + f; return [E, [E[0] + .148 * sin(B), E[1] + .148 * cos(B)], B]; };
    const [EF, HF, AFa] = arm(SF, P.uF, P.fF), [EB, HB] = arm(SB, P.uB, P.fB);
    const CH = L.chunk || 1, ln = (pts, w, cl, o = true) => { w *= CH; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); if (o && !sil) { c.strokeStyle = out; c.lineWidth = w + .014; c.stroke(); } c.strokeStyle = cl; c.lineWidth = w; c.stroke(); };
    const dot = (q, r, cl) => { c.fillStyle = cl; c.beginPath(); c.arc(q[0], q[1], r, 0, TAU); c.fill(); };
    c.save(); c.translate(a.x, a.y); c.scale(S * a.face, S);
    if (a.sp.lie) { c.translate(0, -.1); c.rotate(-Math.PI / 2); }
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (!a.sp.lie && !a.sp.noShadow && !a.ride) { c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(.02, 0, .2 * wd, .028, 0, 0, TAU); c.fill(); }
    const woman = L.kind === 'woman', priest = L.kind === 'priest';
    const robe = woman ? L.saree : L.robe, sleeve = woman || priest ? L.skin : robe;
    // pheta tail and shield on the back
    if (L.tur === 'pheta' && !sil) { const sw = sin(t * 2.2 + a.ph) * .015; c.strokeStyle = col(shade(L.tc, -.12)); c.lineWidth = .034; c.beginPath(); c.moveTo(HC[0] - .05, HC[1] - .03); c.quadraticCurveTo(HC[0] - .1 + sw, HC[1] + .05, HC[0] - .085 + sw * 2, HC[1] + .14); c.stroke(); }
    if (L.shield && !['guard'].includes(a.sp.pose) && a.item !== 'shield') { c.fillStyle = col('#2a1a12'); c.beginPath(); c.ellipse(SB[0] - .045, SB[1] + .1, .035, .085, P.l, 0, TAU); c.fill(); if (!sil) { c.strokeStyle = G('#b08a3a'); c.lineWidth = .008; c.stroke(); } }
    if ((a.item === 'sheath' || L.sheath) && !sil) { c.strokeStyle = G('#5a1a14'); c.lineWidth = .026; c.beginPath(); const s0 = at(hip, .03, .05); c.moveTo(s0[0], s0[1]); c.quadraticCurveTo(s0[0] - .1, s0[1] + .06, s0[0] - .24, s0[1] + .16); c.stroke(); c.strokeStyle = G('#d6a640'); c.lineWidth = .03; c.beginPath(); c.moveTo(s0[0] + .02, s0[1] - .01); c.lineTo(s0[0] + .05, s0[1] - .03); c.stroke(); }
    // back arm, back leg
    ln([SB, EB, HB], .046 * wd, col(shade(sleeve, -.22)));
    if (!woman) { ln([hip, KB, AB], .058, col(shade(L.leg, -.22))); dot(add(AB, [.022, -.004]), .024, col('#3a1c12')); }
    if (!woman) { ln([hip, KF, AF], .06, col(L.leg)); dot(add(AF, [.024, -.004]), .025, col('#4a2414')); }
    // robe / angarkha / saree
    const hemT = woman ? .95 : L.hem ?? .4, flare = woman ? .03 : .02 + (L.hem || 0) * .03;
    let hF = [lerp(KF[0], AF[0], hemT) + .05 * wd, lerp(KF[1], AF[1], hemT) + .02], hB = [lerp(KB[0], AB[0], hemT) - .05 * wd, lerp(KB[1], AB[1], hemT) + .02];
    if (hemT < .05) { hF = add(KF, [.04, -.02]); hB = add(KB, [-.04, -.02]); }
    hF[0] = Math.max(hF[0], hip[0] + (.08 + flare) * wd); hB[0] = Math.min(hB[0], hip[0] - (.08 + flare) * wd);
    const wF = at(hip, .06, .058 * wd), wB = at(hip, .06, -.06 * wd), ch = at(hip, .2, .075 * wd), sF2 = at(SF, 0, .02), sB2 = at(SB, .01, -.02);
    c.beginPath(); c.moveTo(sB2[0], sB2[1]); c.quadraticCurveTo(NB[0], NB[1] - .015, sF2[0], sF2[1]);
    c.quadraticCurveTo(ch[0] + .015 * wd, ch[1], wF[0], wF[1]);
    if (priest) { c.lineTo(wB[0], wB[1]); }
    else { c.lineTo(hF[0], hF[1]); c.quadraticCurveTo((hF[0] + hB[0]) / 2, Math.max(hF[1], hB[1]) + .03, hB[0], hB[1]); c.lineTo(wB[0], wB[1]); }
    c.quadraticCurveTo(sB2[0] - .02, (sB2[1] + wB[1]) / 2, sB2[0], sB2[1]); c.closePath();
    c.fillStyle = col(priest ? L.skin : robe); c.fill(); if (!sil) { c.strokeStyle = out; c.lineWidth = .01; c.stroke(); }
    if (priest) {   // dhoti and the uparna across the chest
      c.beginPath(); c.moveTo(wB[0], wB[1]); c.lineTo(wF[0], wF[1]); c.lineTo(hF[0], hF[1]); c.quadraticCurveTo((hF[0] + hB[0]) / 2, Math.max(hF[1], hB[1]) + .02, hB[0], hB[1]); c.closePath(); c.fillStyle = col(L.robe); c.fill(); if (!sil) { c.strokeStyle = out; c.lineWidth = .01; c.stroke(); }
      if (!sil) { ln([sB2, at(hip, .1, .05)], .03, G(L.sash), false); }
    }
    if (!sil && !priest) {
      if (!woman) { c.strokeStyle = G(shade(robe, -.18)); c.lineWidth = .008; c.beginPath(); const n0 = at(NB, -.02, .02); c.moveTo(n0[0], n0[1]); c.quadraticCurveTo(ch[0] - .01, ch[1], wF[0] - .02, wF[1] + .01); c.stroke(); c.beginPath(); c.moveTo((wF[0] + hF[0]) / 2 - .02, (wF[1] + hF[1]) / 2); c.lineTo(hF[0] - .06, hF[1] - .01); c.stroke(); }
      if (L.vest && !woman) { c.fillStyle = G(L.vest); c.beginPath(); c.moveTo(sB2[0], sB2[1]); c.lineTo(sF2[0], sF2[1]); c.quadraticCurveTo(ch[0] + .01, ch[1], wF[0], wF[1]); c.lineTo(wB[0], wB[1]); c.closePath(); c.fill(); }
      if (L.mail) { c.fillStyle = G('#9aa0a8'); c.beginPath(); c.moveTo(sB2[0], sB2[1]); c.lineTo(sF2[0], sF2[1]); c.lineTo(ch[0], ch[1] + .04); c.lineTo(wB[0], wB[1] - .05); c.fill(); }
      if (woman) { c.strokeStyle = G(L.border); c.lineWidth = .018; c.beginPath(); c.moveTo(hB[0], hB[1] - .01); c.quadraticCurveTo((hF[0] + hB[0]) / 2, Math.max(hF[1], hB[1]) + .015, hF[0], hF[1] - .01); c.stroke(); c.beginPath(); c.moveTo(sF2[0], sF2[1] + .02); c.lineTo(wB[0] + .02, wB[1] + .04); c.stroke(); }
      else { const sw = sin(t * 2 + a.ph) * .01, s0 = at(hip, .07, .045 * wd); c.strokeStyle = G(L.sash); c.lineWidth = .034; c.beginPath(); c.moveTo(wB[0] + .004, wB[1] + .01); c.lineTo(wF[0] - .004, wF[1] + .01); c.stroke(); c.lineWidth = .02; c.beginPath(); c.moveTo(s0[0], s0[1] + .01); c.quadraticCurveTo(s0[0] + .02 + sw, s0[1] + .07, s0[0] + .01 + sw, s0[1] + .14); c.stroke(); }
      if (L.crown) { c.fillStyle = G('#f0d060'); for (let i = 0; i < 5; i++) dot(at(NB, -.04 - i * .02, .03 + i * .004), .008, G('#f4ecd4')); }
    }
    // neck and head
    ln([NB, HC], .036, col(L.skin), !sil);
    c.save(); c.translate(HC[0], HC[1]); c.rotate(-P.h * .55 + P.l * .3);
    const hr = .056;
    if (woman) {   // pallu over the head (back part)
      c.fillStyle = col(robe); c.beginPath(); c.moveTo(.04, -.055); c.quadraticCurveTo(-.02, -.1, -.078, -.02); c.quadraticCurveTo(-.1, .08, -.08, .16); c.lineTo(-.01, .14); c.quadraticCurveTo(-.03, .05, .01, .04); c.closePath(); c.fill();
    }
    dot([0, 0], hr, col(L.skin)); if (!sil) { c.strokeStyle = out; c.lineWidth = .008; c.stroke(); }
    if (!sil) {
      c.fillStyle = G(L.skin); c.beginPath(); c.moveTo(.05, -.012); c.lineTo(.074, .016); c.lineTo(.052, .022); c.fill();
      dot([.03, -.008], .0065, '#140c08');
      c.fillStyle = G(shade(L.skin, -.15)); c.beginPath(); c.ellipse(-.012, .004, .011, .016, 0, 0, TAU); c.fill();
      const bc = G(L.beardC || '#1c1410');
      if (L.tur !== 'none' && L.tur !== 'helmet' && !woman) { c.fillStyle = G('#1a120c'); c.beginPath(); c.arc(-.02, -.005, .045, Math.PI * .55, Math.PI * 1.1); c.fill(); }
      if (L.beard === 'goatee') { c.fillStyle = bc; c.beginPath(); c.moveTo(-.005, .028); c.quadraticCurveTo(.03, .05, .05, .045); c.lineTo(.045, .07); c.quadraticCurveTo(.04, .1, .03, .118); c.quadraticCurveTo(.01, .08, -.02, .045); c.fill(); c.strokeStyle = bc; c.lineWidth = .011; c.beginPath(); c.moveTo(.03, .03); c.quadraticCurveTo(.06, .036, .075, .022); c.stroke(); }
      if (L.beard === 'young') { c.strokeStyle = bc; c.lineWidth = .006; c.beginPath(); c.moveTo(.035, .03); c.quadraticCurveTo(.055, .034, .068, .026); c.stroke(); }
      if (L.beard === 'mous' || L.beard === 'big' || L.beard === 'side') { c.strokeStyle = bc; c.lineWidth = L.beard === 'mous' ? .011 : .017; c.beginPath(); c.moveTo(.022, .03); c.quadraticCurveTo(.065, .042, L.beard === 'mous' ? .078 : .088, L.beard === 'mous' ? .02 : .0); c.stroke(); if (L.beard !== 'mous') { c.beginPath(); c.moveTo(.03, .032); c.quadraticCurveTo(-.0, .05, -.03, .02); c.stroke(); } }
      if (L.beard === 'side') { c.fillStyle = bc; c.beginPath(); c.moveTo(-.03, -.01); c.quadraticCurveTo(-.04, .05, .0, .06); c.lineTo(.01, .03); c.fill(); }
      if (L.beard === 'full') { c.fillStyle = bc; c.beginPath(); c.moveTo(-.035, .0); c.quadraticCurveTo(-.03, .07, .015, .105); c.quadraticCurveTo(.055, .09, .066, .03); c.quadraticCurveTo(.04, .045, .02, .03); c.quadraticCurveTo(0, .02, -.035, .0); c.fill(); c.strokeStyle = bc; c.lineWidth = .012; c.beginPath(); c.moveTo(.03, .03); c.lineTo(.075, .026); c.stroke(); }
    }
    // headwear
    const tc = L.tc;
    if (L.tur === 'pheta' || (L.tur && sil && L.tur !== 'helmet' && L.tur !== 'none')) {
      c.fillStyle = col(tc); c.beginPath(); c.ellipse(-.006, -.032, .068, .047, -.12, 0, TAU); c.fill();
      if (!sil) {
        c.strokeStyle = out; c.lineWidth = .007; c.stroke();
        c.strokeStyle = G(shade(tc, -.22)); c.lineWidth = .006; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-.06 + i * .02, -.005 - i * .006); c.quadraticCurveTo(0, -.065 + i * .012, .055, -.03 + i * .004); c.stroke(); }
        c.strokeStyle = G(shade(tc, .18)); c.lineWidth = .012; c.beginPath(); c.moveTo(-.058, -.014); c.quadraticCurveTo(.0, .004, .06, -.012); c.stroke();
        if (L.pearls) { c.fillStyle = '#f8f2e4'; for (let i = 0; i < 7; i++) { const q = i / 6; dot([-.05 + q * .1, -.012 - sin(q * Math.PI) * .03], .0055, '#f8f2e4'); } }
        if (L.plume) { c.strokeStyle = G('#f8f4ea'); c.lineWidth = .014; c.beginPath(); c.moveTo(.03, -.07); c.quadraticCurveTo(.03, -.14, -.03 + sin(t * 2.4) * .01, -.17); c.stroke(); c.lineWidth = .006; c.strokeStyle = G('#e8c050'); c.stroke(); dot([.045, -.045], .014, G('#e8c050')); dot([.045, -.045], .007, '#c0242a'); }
      }
    } else if (L.tur === 'pagadi') {
      c.fillStyle = col(tc); c.beginPath(); c.ellipse(-.004, -.036, .066, .05, -.05, 0, TAU); c.fill(); dot([.035, -.075], .022, col(tc));
      if (!sil) { c.strokeStyle = G('#d6a640'); c.lineWidth = .01; c.beginPath(); c.moveTo(-.06, -.016); c.quadraticCurveTo(0, -.002, .062, -.018); c.stroke(); c.strokeStyle = out; c.lineWidth = .006; c.beginPath(); c.ellipse(-.004, -.036, .066, .05, -.05, 0, TAU); c.stroke(); }
    } else if (L.tur === 'mughal') {
      c.fillStyle = col(tc); c.beginPath(); c.ellipse(-.004, -.046, .074, .058, 0, 0, TAU); c.fill();
      if (!sil) { c.strokeStyle = G(shade(tc, -.2)); c.lineWidth = .006; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-.07, -.03 - i * .014); c.quadraticCurveTo(0, -.012 - i * .02, .07, -.05 - i * .01); c.stroke(); } dot([0, -.1], .014, G(shade(tc, -.1))); }
      if (L.aigrette && !sil) { c.strokeStyle = G('#f8f4ea'); c.lineWidth = .01; c.beginPath(); c.moveTo(.03, -.09); c.quadraticCurveTo(.05, -.15, .02, -.18); c.stroke(); dot([.034, -.088], .011, G('#e8c050')); }
    } else if (L.tur === 'helmet') {
      c.fillStyle = col(tc); c.beginPath(); c.moveTo(-.066, -.008); c.quadraticCurveTo(-.064, -.088, 0, -.094); c.quadraticCurveTo(.064, -.088, .066, -.008); c.closePath(); c.fill(); c.fillRect(-.005, -.135, .01, .045);
      c.fillStyle = col(shade(tc, -.25)); c.beginPath(); c.moveTo(-.066, -.01); c.lineTo(-.07, .06); c.lineTo(-.02, .07); c.lineTo(-.03, -.01); c.fill();
    } else if (L.tur === 'bun') { dot([-.01, -.06], .032, col(tc)); dot([-.01, -.03], .05, col(tc)); }
    if (L.kind === 'priest' && !sil) { c.fillStyle = '#1a1410'; c.beginPath(); c.ellipse(-.035, -.05, .012, .018, .4, 0, TAU); c.fill(); c.fillStyle = '#f4efe0'; c.fillRect(.035, -.045, .016, .004); c.fillRect(.035, -.037, .016, .004); dot([.044, -.026], .005, '#c0242a'); }
    if (woman) {   // pallu front edge frames the face
      c.fillStyle = col(robe); c.beginPath(); c.moveTo(.045, -.05); c.quadraticCurveTo(.0, -.085, -.05, -.06); c.quadraticCurveTo(-.06, -.02, -.055, .02); c.lineTo(-.03, .02); c.quadraticCurveTo(-.035, -.04, .045, -.045); c.fill();
      if (!sil) { c.strokeStyle = G(L.border); c.lineWidth = .01; c.beginPath(); c.moveTo(.046, -.048); c.quadraticCurveTo(-.0, -.07, -.04, -.035); c.quadraticCurveTo(-.05, .0, -.035, .03); c.stroke(); dot([.042, -.03], .006, '#b0141e'); if (L.grey) { c.strokeStyle = G('#d0ccc4'); c.lineWidth = .008; c.beginPath(); c.arc(0, 0, .055, -2.1, -1.2); c.stroke(); } }
    }
    c.restore();
    // shield carried in front (guard pose)
    if (a.item === 'shield' || (L.shield && a.sp.pose === 'guard')) { dot(HB, .085, col('#2a1a12')); if (!sil) { c.strokeStyle = G('#b08a3a'); c.lineWidth = .01; c.beginPath(); c.arc(HB[0], HB[1], .085, 0, TAU); c.stroke(); for (let i = 0; i < 4; i++) dot([HB[0] + cos(i * 1.57 + .78) * .035, HB[1] + sin(i * 1.57 + .78) * .035], .009, G('#d6a640')); } }
    // front arm
    ln([SF, EF, HF], .048 * wd, col(sleeve));
    if (woman && !sil) { dot(HF, .021, G(L.skin)); c.strokeStyle = G('#d6a640'); c.lineWidth = .008; c.beginPath(); c.arc(HF[0], HF[1], .022, 0, TAU); c.stroke(); }
    else dot(HF, .022, col(L.skin));
    // held items
    const it = a.item, wA = AFa + P.w;
    const blade = (len, wdt, curve) => { const dx = sin(wA), dy = cos(wA), px = -dy, py = dx, ex = HF[0] + dx * len, ey = HF[1] + dy * len; c.strokeStyle = sil ? a.silC : '#e2e6ec'; c.lineWidth = wdt; c.beginPath(); c.moveTo(HF[0] + dx * .03, HF[1] + dy * .03); c.quadraticCurveTo(HF[0] + dx * len * .55 - px * curve, HF[1] + dy * len * .55 - py * curve, ex, ey); c.stroke(); if (!sil) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = wdt * .3; c.stroke(); c.strokeStyle = G('#d6a640'); c.lineWidth = .016; c.beginPath(); c.moveTo(HF[0] + dx * .02 - px * .035, HF[1] + dy * .02 - py * .035); c.lineTo(HF[0] + dx * .02 + px * .035, HF[1] + dy * .02 + py * .035); c.stroke(); dot([HF[0] - dx * .028, HF[1] - dy * .028], .012, G('#d6a640')); } };
    if (it === 'sword') blade(.42, .02, .04);
    if (it === 'dagger') blade(.13, .016, .0);
    if (it === 'bow' && !sil) { const cx0 = HF[0] - .18, cy0 = HF[1]; c.strokeStyle = G('#6a3a1a'); c.lineWidth = .016; c.beginPath(); c.arc(cx0, cy0, .2, -1.05, 1.05); c.stroke(); c.strokeStyle = 'rgba(240,235,220,.85)'; c.lineWidth = .005; c.beginPath(); c.moveTo(cx0 + cos(-1.05) * .2, cy0 + sin(-1.05) * .2); c.lineTo(HB[0], HB[1]); c.lineTo(cx0 + cos(1.05) * .2, cy0 + sin(1.05) * .2); c.stroke(); }
    if (it === 'claws' && !sil) { c.strokeStyle = '#e8eaee'; c.lineWidth = .006; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(HF[0] + .01, HF[1] - .015 + i * .01); c.quadraticCurveTo(HF[0] + .04, HF[1] - .02 + i * .01, HF[0] + .05, HF[1] - .005 + i * .01); c.stroke(); } }
    if (it === 'spear' || it === 'flag') {
      const sa = a.sp.spear ?? 0, dx = sin(sa), dy = -cos(sa), b0 = [HF[0] - dx * .3, HF[1] - dy * .3], b1 = [HF[0] + dx * (it === 'flag' ? 1.0 : .8), HF[1] + dy * (it === 'flag' ? 1.0 : .8)];
      c.strokeStyle = col('#6b4a2a'); c.lineWidth = .016; c.beginPath(); c.moveTo(b0[0], b0[1]); c.lineTo(b1[0], b1[1]); c.stroke();
      if (it === 'spear') { c.fillStyle = sil ? a.silC : '#d8dce2'; c.beginPath(); c.moveTo(b1[0] - .018, b1[1]); c.lineTo(b1[0] + dx * .09, b1[1] + dy * .09); c.lineTo(b1[0] + .018, b1[1]); c.fill(); if (!sil) dot([b1[0], b1[1] + .01], .012, G('#b0242a')); }
      else flag(b1[0], b1[1], .5, .3, t, a.ph);
    }
    if (it === 'torch') { const tp = [HF[0] + .03, HF[1] - .22]; c.strokeStyle = col('#4a2c18'); c.lineWidth = .02; c.beginPath(); c.moveTo(HF[0] - .01, HF[1] + .05); c.lineTo(tp[0], tp[1]); c.stroke(); dot(tp, .016, col('#2a1a10')); addLight(a.x + a.face * S * tp[0], a.y + S * tp[1], p, S * 1.6, S * .055, 'flame', a.ph * 7); }
    if (it === 'lamp') { c.fillStyle = col('#c89a3a'); c.beginPath(); c.ellipse(HF[0] + .02, HF[1] - .01, .04, .014, 0, 0, Math.PI); c.fill(); addLight(a.x + a.face * S * (HF[0] + .03), a.y + S * (HF[1] - .02), p, S * 1.4, S * .03, 'flame', 5); }
    if (it === 'scroll' && !sil) { c.fillStyle = G('#efe2c0'); c.save(); c.translate(HF[0], HF[1]); c.rotate(.3); c.fillRect(-.012, -.07, .024, .12); c.fillStyle = G('#a8242a'); c.fillRect(-.014, -.01, .028, .012); c.restore(); }
    if (it === 'plate' && !sil) { c.fillStyle = G('#d6a640'); c.beginPath(); c.ellipse(HF[0] + .03, HF[1] - .02, .06, .014, 0, 0, TAU); c.fill(); addLight(a.x + a.face * S * (HF[0] + .03), a.y + S * (HF[1] - .035), p, S * .9, S * .022, 'flame', 2); }
    if (it === 'white' && !sil) { c.strokeStyle = G('#5a3a20'); c.lineWidth = .014; c.beginPath(); c.moveTo(HF[0], HF[1] + .1); c.lineTo(HF[0], HF[1] - .5); c.stroke(); c.fillStyle = G('#f4f0e4'); c.beginPath(); c.moveTo(HF[0], HF[1] - .5); c.quadraticCurveTo(HF[0] + .12, HF[1] - .46 + sin(t * 4) * .02, HF[0] + .22, HF[1] - .48); c.lineTo(HF[0] + .22, HF[1] - .34); c.quadraticCurveTo(HF[0] + .12, HF[1] - .32 + sin(t * 4 + 1) * .02, HF[0], HF[1] - .36); c.fill(); }
    if (it === 'drum' && !sil) { c.fillStyle = G('#8a3a1a'); c.beginPath(); c.ellipse(hip[0] + .09, hip[1] - .02, .05, .08, 0, 0, TAU); c.fill(); }
    c.restore();
  }
  function drawCrowd(o, t) {
    if (!o._m) {
      const r = rng(o.seed || 17), looks = CROWD[o.look] || CROWD.maval; o._m = [];
      for (let i = 0; i < o.n; i++) {
        const who = looks[Math.floor(r() * looks.length)], it = o.items ? o.items[Math.floor(r() * o.items.length)] : (r() < .6 ? 'spear' : 'sword');
        if (o.animal) {
          const coats = o.coats || ['bay', 'black', 'grey', 'chestnut', 'bay'], ele = o.animal === 'elephant', hd = ele && o.howdah ? (o.howdah === true ? 'gold' : o.howdah) : null;
          o._m.push(makeActor({animal: o.animal, x: o.x0 + (o.x1 - o.x0) * (i + r() * .7) / o.n, y: o.y + (r() - .5) * (o.dy || 0), s: o.s * (.9 + r() * .2), face: o.face || 1, sil: o.sil !== false, silC: o.silC, coat: coats[Math.floor(r() * coats.length)], cloth: o.cloth,
            graze: o.graze && r() < o.graze, howdah: hd, rider: ele ? (hd ? {who: o.rideWho || 'adil', pose: 'sit'} : null) : o.rider ? {who, item: it, pose: o.rpose || 'ride', spear: (r() - .5) * .3} : null, mahout: ele ? (o.mahout ?? true) : null}));
          continue;
        }
        const sp = {who, x: o.x0 + (o.x1 - o.x0) * (i + r() * .8) / o.n, y: o.y + (r() - .5) * (o.dy || 0), s: o.s * (.85 + r() * .3), face: o.face || 1, item: it, pose: o.poses ? o.poses[Math.floor(r() * o.poses.length)] : 'stand', sil: o.sil !== false, silC: o.silC, acts: o.acts ? o.acts.map(([tt, p]) => [tt + r() * (o.jit || .6), p]) : null, spear: (r() - .5) * .25};
        o._m.push(makeActor(sp));
      }
      o._m.sort((a, b) => a.y - b.y);
    }
    for (const a of o._m) {
      if (a.animal) { if (o.v) a.x = a.sp.x + o.v * t; updateActor(a, t, ST.dt, ST.D); a.silC = o.silC || G(o.col || '#1a1416'); drawAnimal(a, t, o.p); continue; }
      if (o.v) { a.sp.walk = null; a.x = a.sp.x + o.v * t; a.dist = abs(o.v * t) + a.ph * 40; a.moving = true; updateActor(a, t, ST.dt, ST.D); const S = a.s * 230, ph = a.dist / (S * .62) * Math.PI; a.cur.tF = .36 * sin(ph); a.cur.tB = -.36 * sin(ph); a.cur.sF = -.08 - .6 * Math.max(0, cos(ph)); a.cur.sB = -.08 - .6 * Math.max(0, -cos(ph)); a.cur.uB = -.1 + .3 * sin(ph); }
      else updateActor(a, t, ST.dt, ST.D);
      a.silC = o.silC || G(o.col || '#1a1416');
      figure(a, t, o.p);
    }
  }


  // ---------- animals: Bhimthadi horse and Indian elephant (side view; static shapes cached as Path2D, legs by 2-bone IK) ----------
  // Gait phase advances with distance travelled, and a planted hoof moves back exactly as far as the body moves forward,
  // so feet never slide. A rider is an ordinary figure whose origin is the hip (a.ride), placed on the saddle each frame.
  const HORSE = {
    bay: {coat: '#7a4a2a', dark: '#563220', mane: '#1e140e', pt: '#2a1a12', cloth: '#b0262c', trim: '#e0b040'},
    white: {coat: '#ebe5da', dark: '#bdb5a8', mane: '#d6cfc2', pt: '#cfc6b8', cloth: '#f08a1a', trim: '#f0d060'},
    black: {coat: '#2e2622', dark: '#1c1714', mane: '#120e0c', pt: '#141010', cloth: '#2c3a6a', trim: '#d6a640'},
    grey: {coat: '#948e88', dark: '#6e6964', mane: '#3c3834', pt: '#4a4540', cloth: '#3e5a40', trim: '#c9a34a'},
    chestnut: {coat: '#93522a', dark: '#66381c', mane: '#5a2c14', pt: '#5a3018', cloth: '#7a1c2c', trim: '#e0b040'}
  };
  const ELE = {skin: '#77716d', dark: '#5a5552', pink: '#a68e88', cloth: '#a8242a', trim: '#e0b040'};
  // leg order: near fore, far fore, near hind, far hind; off = phase offsets; stride in figure heights per cycle
  const GAIT = {
    walk: {duty: .62, stride: .9, off: [.25, .75, 0, .5], lift: .07, bob: .01, pitch: 0, neck: .05},
    trot: {duty: .45, stride: 1.4, off: [0, .5, .5, 0], lift: .12, bob: .02, pitch: 0, neck: .03},
    gallop: {duty: .36, stride: 2.0, off: [.5, .4, .1, 0], lift: .15, bob: .035, pitch: .06, neck: .1},
    ewalk: {duty: .7, stride: .95, off: [.25, .75, 0, .5], lift: .09, bob: .014, pitch: 0, neck: 0}
  };
  let HP = null;
  function paths() {
    if (HP) return HP; HP = {};
    const P = (fn) => { const q = new Path2D(); fn(q); return q; };
    HP.hBody = P(b => { b.moveTo(-.47, -.75); b.bezierCurveTo(-.40, -.85, -.22, -.84, -.12, -.80); b.bezierCurveTo(-.02, -.77, .10, -.78, .20, -.84); b.lineTo(.30, -.83); b.lineTo(.43, -.70); b.bezierCurveTo(.49, -.62, .45, -.52, .36, -.49); b.bezierCurveTo(.26, -.46, .18, -.45, .12, -.45); b.bezierCurveTo(-.05, -.43, -.20, -.45, -.28, -.48); b.bezierCurveTo(-.36, -.47, -.43, -.43, -.45, -.38); b.bezierCurveTo(-.54, -.47, -.54, -.65, -.47, -.75); b.closePath(); });
    HP.hHi = P(b => { b.moveTo(-.44, -.77); b.bezierCurveTo(-.36, -.84, -.20, -.83, -.12, -.79); b.bezierCurveTo(-.02, -.76, .10, -.77, .20, -.83); b.lineTo(.21, -.78); b.bezierCurveTo(.08, -.72, -.10, -.73, -.22, -.76); b.bezierCurveTo(-.34, -.78, -.40, -.74, -.44, -.77); b.closePath(); });
    HP.hSh = P(b => { b.moveTo(.30, -.50); b.bezierCurveTo(.12, -.455, -.12, -.445, -.30, -.49); b.bezierCurveTo(-.14, -.52, .12, -.53, .30, -.50); b.closePath(); });
    HP.hMus = P(b => { b.moveTo(.20, -.80); b.quadraticCurveTo(.30, -.66, .26, -.52); b.moveTo(-.30, -.78); b.quadraticCurveTo(-.22, -.64, -.32, -.50); });
    HP.hCloth = P(b => { b.moveTo(-.17, -.80); b.lineTo(.15, -.84); b.lineTo(.20, -.60); b.quadraticCurveTo(.01, -.55, -.19, -.60); b.closePath(); });
    HP.hFringe = P(b => { for (let i = 0; i <= 12; i++) { const q = i / 12, x = lerp(-.19, .20, q), y = -.60 + sin(q * Math.PI) * .045; b.moveTo(x, y); b.lineTo(x, y + .03); } });
    HP.hSaddle = P(b => { b.moveTo(-.10, -.82); b.quadraticCurveTo(-.02, -.80, .09, -.85); b.lineTo(.11, -.81); b.quadraticCurveTo(-.01, -.76, -.10, -.78); b.closePath(); });
    HP.hTack = P(b => { b.moveTo(.18, -.80); b.quadraticCurveTo(.42, -.70, .40, -.56); b.moveTo(-.16, -.79); b.quadraticCurveTo(-.34, -.82, -.46, -.76); });
    HP.hNeck = P(b => { b.moveTo(-.16, -.07); b.quadraticCurveTo(.04, -.25, .24, -.30); b.lineTo(.28, -.30); b.quadraticCurveTo(.34, -.27, .40, -.17); b.quadraticCurveTo(.45, -.07, .48, -.02); b.quadraticCurveTo(.51, .02, .47, .035); b.lineTo(.41, .03); b.quadraticCurveTo(.34, .0, .32, -.08); b.quadraticCurveTo(.29, -.13, .24, -.12); b.quadraticCurveTo(.15, -.02, .11, .10); b.lineTo(-.06, .12); b.closePath(); });
    HP.hEar = P(b => { b.moveTo(.245, -.285); b.lineTo(.235, -.375); b.lineTo(.295, -.295); b.closePath(); });
    HP.hBridle = P(b => { b.moveTo(.27, -.27); b.lineTo(.33, -.255); b.moveTo(.30, -.25); b.lineTo(.415, .015); b.moveTo(.44, -.07); b.lineTo(.39, .025); b.moveTo(.29, -.225); b.lineTo(.25, -.13); });
    HP.eBody = P(b => { b.moveTo(-.80, -.95); b.bezierCurveTo(-.85, -1.25, -.62, -1.49, -.30, -1.53); b.bezierCurveTo(-.05, -1.57, .20, -1.56, .40, -1.51); b.bezierCurveTo(.50, -1.49, .56, -1.53, .60, -1.59); b.bezierCurveTo(.66, -1.71, .78, -1.73, .84, -1.65); b.bezierCurveTo(.90, -1.59, .98, -1.51, .99, -1.37); b.bezierCurveTo(1.0, -1.27, .98, -1.19, .94, -1.13); b.lineTo(.86, -1.05); b.bezierCurveTo(.80, -.99, .70, -.97, .60, -.96); b.bezierCurveTo(.52, -.87, .46, -.81, .40, -.75); b.bezierCurveTo(.20, -.66, -.20, -.64, -.48, -.70); b.bezierCurveTo(-.62, -.72, -.76, -.78, -.80, -.95); b.closePath(); });
    HP.eHi = P(b => { b.moveTo(-.70, -1.22); b.bezierCurveTo(-.55, -1.45, -.20, -1.55, .20, -1.54); b.bezierCurveTo(.45, -1.52, .60, -1.62, .72, -1.70); b.bezierCurveTo(.62, -1.56, .40, -1.46, .15, -1.46); b.bezierCurveTo(-.25, -1.46, -.55, -1.36, -.70, -1.22); b.closePath(); });
    HP.eSh = P(b => { b.moveTo(.38, -.78); b.bezierCurveTo(.15, -.69, -.25, -.67, -.55, -.74); b.bezierCurveTo(-.25, -.80, .15, -.80, .38, -.78); b.closePath(); });
    HP.eWr = P(b => { for (const [x, y] of [[.50, -1.30], [.47, -1.18], [-.62, -1.10], [-.66, -.98], [.62, -1.30]]) { b.moveTo(x, y); b.quadraticCurveTo(x + .03, y + .04, x + .01, y + .09); } });
    HP.eCloth = P(b => { b.moveTo(-.62, -1.38); b.bezierCurveTo(-.40, -1.55, .0, -1.59, .40, -1.52); b.lineTo(.47, -1.06); b.quadraticCurveTo(-.08, -.93, -.67, -1.03); b.closePath(); });
    HP.eFringe = P(b => { for (let i = 0; i <= 16; i++) { const q = i / 16, x = lerp(-.67, .47, q), y = lerp(-1.03, -1.06, q) + sin(q * Math.PI) * .12; b.moveTo(x, y); b.lineTo(x, y + .05); } });
    HP.ePlate = P(b => { b.moveTo(.93, -1.6); b.quadraticCurveTo(.99, -1.5, .985, -1.42); b.quadraticCurveTo(.95, -1.44, .93, -1.5); b.quadraticCurveTo(.9, -1.56, .93, -1.6); b.closePath(); });
    HP.eEar = P(b => { b.moveTo(.02, -.02); b.bezierCurveTo(-.18, -.07, -.31, .12, -.27, .32); b.bezierCurveTo(-.23, .47, -.08, .51, .02, .43); b.bezierCurveTo(.06, .31, .05, .10, .02, -.02); b.closePath(); });
    HP.eEarIn = P(b => { b.moveTo(-.04, .06); b.bezierCurveTo(-.16, .06, -.22, .20, -.19, .32); b.bezierCurveTo(-.14, .40, -.06, .40, -.02, .34); b.closePath(); });
    HP.hdBox = P(b => { b.rect(-.50, -1.82, .70, .30); });
    HP.hdDome = P(b => { b.moveTo(-.55, -2.20); b.bezierCurveTo(-.50, -2.42, -.30, -2.50, -.15, -2.50); b.bezierCurveTo(.0, -2.50, .20, -2.42, .25, -2.20); b.closePath(); });
    return HP;
  }
  let _pc = 1, _ps = 0, _bob = 0, _pvx = 0, _silC = null;
  const bxf = (x, y) => _pvx + (x - _pvx) * _pc - y * _ps, byf = (x, y) => (x - _pvx) * _ps + y * _pc + _bob;
  const AC = h => _silC || G(h);
  const _k = [0, 0], _tr = new Float32Array(30);
  function ik(ax, ay, tx2, ty2, l1, l2, bend) {
    let dx = tx2 - ax, dy = ty2 - ay, d = Math.hypot(dx, dy) || 1e-6; const mx = (l1 + l2) * .999;
    if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; }
    const a0 = Math.atan2(dy, dx), o = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), aa = a0 - o * bend;
    _k[0] = ax + cos(aa) * l1; _k[1] = ay + sin(aa) * l1;
  }
  function limb(jx, jy, hx, hy, l1, l2, bend, w1, w2, c1, c2, foot) {
    ik(jx, jy, hx, hy, l1, l2, bend); const kx = _k[0], ky = _k[1];
    let ex = hx - kx, ey = hy - ky; const el = Math.hypot(ex, ey) || 1; ex = kx + ex / el * l2; ey = ky + ey / el * l2;
    if (!_silC) { c.strokeStyle = G('#1c120c'); c.lineWidth = w1 + .014; c.beginPath(); c.moveTo(jx, jy); c.lineTo(kx, ky); c.stroke(); c.lineWidth = w2 + .014; c.beginPath(); c.moveTo(kx, ky); c.lineTo(ex, ey); c.stroke(); }
    c.strokeStyle = c1; c.lineWidth = w1; c.beginPath(); c.moveTo(jx, jy); c.lineTo(kx, ky); c.stroke();
    c.strokeStyle = c2; c.lineWidth = w2; c.beginPath(); c.moveTo(kx, ky); c.lineTo(ex, ey); c.stroke();
    if (foot === 1) { c.fillStyle = _silC || '#1e1612'; c.beginPath(); c.moveTo(ex - .03, ey + .004); c.lineTo(ex + .036, ey + .004); c.lineTo(ex + .022, ey - .036); c.lineTo(ex - .022, ey - .036); c.closePath(); c.fill(); }
    else if (foot === 2) { c.fillStyle = c2; c.beginPath(); c.ellipse(ex + .01, ey - .025, .14, .04, 0, 0, TAU); c.fill(); if (!_silC) { c.fillStyle = G('#d8d0c2'); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(ex + .05 + i * .035, ey - .02, .015, .011, 0, 0, TAU); c.fill(); } } }
  }
  function gaitFoot(a, i, nx) {   // target foot (x, y) for leg i: planted on the ground in stance, arcing forward in swing
    const g = a.g, m = a.mv, q = (a.phase + g.off[i]) % 1, rel = g.stride * g.duty;
    if (q < g.duty) { _k[0] = nx + rel * (.5 - q / g.duty) * m; _k[1] = 0; }
    else { const u = (q - g.duty) / (1 - g.duty); _k[0] = nx + rel * (-.5 + sm(u)) * m; _k[1] = -sin(Math.PI * u) * g.lift * m; }
  }
  function horseLeg(a, i, t, c1, c2) {
    const fore = i < 2, far = i & 1, tx0 = (fore ? .30 : -.36) - far * .035, ty0 = fore ? -.50 : -.53;
    const jx = bxf(tx0, ty0), jy = byf(tx0, ty0);
    gaitFoot(a, i, (fore ? .33 : -.37) - far * .05); let hx = _k[0], hy = _k[1];
    if (fore && a.rear > .01) { const r = sm(a.rear), fx = .42 + sin(t * 7 + i * 2) * .06 - far * .05, fy = -.27 + cos(t * 7 + i * 2) * .04; hx = lerp(hx, bxf(fx, fy), r); hy = lerp(hy, byf(fx, fy), r); }
    limb(jx, jy, hx, hy, fore ? .25 : .31, fore ? .28 : .25, fore ? 1 : -1, fore ? .078 : .095, .04, c1, c2, 1);
  }
  function eleLeg(a, i, c1) {
    const fore = i < 2, far = i & 1, tx0 = (fore ? .28 : -.52) - far * .07, ty0 = -.78;
    gaitFoot(a, i, (fore ? .30 : -.52) - far * .08);
    limb(tx0, ty0 + _bob, _k[0], _k[1], .42, .38, 1, .27, .235, c1, c1, 2);
  }
  function makeAnimal(sp) {
    const a = {sp, animal: sp.animal, L: {size: sp.size || 1}, x: sp.walk ? sp.walk[0] : sp.x, y: sp.walk && sp.walk[4] != null ? sp.walk[4] : sp.y, s: sp.s || 1, face: sp.face || 1, sil: sp.sil, silC: sp.silC, tag: sp.tag, tagAt: sp.tagAt,
      seed: ((sp.x || (sp.walk && sp.walk[0]) || 0) * .0137) % 7, phase: 0, mv: 0, lastX: null, speed: 0, rear: 0, graze: sp.graze ? 1 : 0, trunk: 0, g: GAIT.walk, st: '', rider: null, mahout: null};
    a.phase = abs(a.seed * .31) % 1;
    a.H = sp.animal === 'horse' ? (HORSE[sp.coat] || HORSE.bay) : ELE;
    if (sp.rider) a.rider = makeActor({...sp.rider, ride: 1});
    if (sp.mahout) a.mahout = makeActor({who: sp.mahout === true ? 'maval' : sp.mahout, pose: 'ride', ride: 1, item: null});
    return a;
  }
  function updateAnimal(a, t, dt, D) {
    const sp = a.sp; let st = sp.state || 'stand';
    if (sp.acts) for (const [tt, s2] of sp.acts) if (t >= (sp.frac && tt <= 1 ? tt * D : tt)) st = s2;
    if (st !== a.st) { if (st === 'trumpet') Snd.cue('trumpet'); if (st === 'rear') Snd.cue('neigh'); a.st = st; }
    if (sp.walk) { const [x0, x1, t0, t1, y0, y1] = sp.walk, u = clamp((t - t0) / (t1 - t0), 0, 1); a.x = lerp(x0, x1, u); if (y0 != null) a.y = lerp(y0, y1 ?? y0, u); }
    const S = a.s * 230 * (sp.size || 1), dx = a.lastX == null ? 0 : abs(a.x - a.lastX); a.lastX = a.x;
    const v = dt > 0 ? dx / dt / S : 0, k = Math.min(1, dt * 3);
    a.speed += (v - a.speed) * Math.min(1, dt * 5);
    a.mv += ((dx > 1e-3 ? 1 : 0) - a.mv) * Math.min(1, dt * (dx > 1e-3 ? 10 : 3));
    a.g = a.animal === 'elephant' ? GAIT.ewalk : GAIT[sp.gait] || (a.speed > 2.1 ? GAIT.gallop : a.speed > 1.05 ? GAIT.trot : GAIT.walk);
    a.phase = (a.phase + dx / (a.g.stride * S)) % 1;
    a.rear += ((st === 'rear' ? 1 : 0) - a.rear) * k;
    a.graze += ((st === 'graze' || (sp.graze && st === 'stand') ? 1 : 0) - a.graze) * Math.min(1, dt * 1.5);
    a.trunk += ((st === 'trumpet' ? 1 : 0) - a.trunk) * Math.min(1, dt * 2.2);
    if (a.rider) updateActor(a.rider, t, dt, D);
    if (a.mahout) updateActor(a.mahout, t, dt, D);
  }
  function seat(r, a, S, x, y, p, t) { r.x = a.x + a.face * S * x; r.y = a.y + S * y; r.face = a.face; r.s = a.s; r.sil = a.sil; r.silC = a.silC; figure(r, t, p); }
  function drawHorse(a, t, p) {
    const C = a.H, S = a.s * 230 * (a.sp.size || 1), g = a.g, m = a.mv, ph = a.phase * TAU, hp = paths(), gal = g === GAIT.gallop, rear = sm(a.rear);
    _silC = a.sil ? a.silC : null; _pvx = -.38;
    _bob = -(gal ? sin(ph) * .5 + .5 : abs(sin(ph))) * g.bob * m + sin(t * 1.6 + a.seed) * .004 * (1 - m);
    const pitch = (gal ? g.pitch * sin(ph + 1.2) : 0) * m - .62 * rear; _pc = cos(pitch); _ps = sin(pitch);
    const neckA = (gal ? sin(ph + 2.2) : sin(ph * 2 + .5)) * g.neck * m + 1.0 * sm(a.graze) * (1 - rear) - .3 * rear + sin(t * .9 + a.seed) * .025 * (1 - m);
    c.save(); c.translate(a.x, a.y); c.scale(S * a.face, S); c.lineCap = 'round'; c.lineJoin = 'round';
    if (!_silC && !a.sp.noShadow) { c.fillStyle = 'rgba(0,0,0,.26)'; c.beginPath(); c.ellipse(-.03, 0, .52, .035, 0, 0, TAU); c.fill(); }
    horseLeg(a, 1, t, AC(C.dark), AC(shade(C.pt, -.1))); horseLeg(a, 3, t, AC(C.dark), AC(shade(C.pt, -.1)));
    c.save(); c.translate(_pvx, _bob); c.rotate(pitch); c.translate(-_pvx, 0);
    const stream = (gal ? 1 : .25) * m, sway = sin(t * 1.7 + a.seed) * .03 * (1 - m) + sin(ph) * .03 * m, tx2 = -.57 - stream * .2 + sway, ty2 = -.30 - stream * .2;
    c.fillStyle = AC(C.mane); c.beginPath(); c.moveTo(-.455, -.79); c.quadraticCurveTo(-.58 + sway * .5, -.72 + stream * .05, tx2 - .035, ty2); c.lineTo(tx2 + .05, ty2 + .015); c.quadraticCurveTo(-.50, -.58 + stream * .06, -.44, -.71); c.closePath(); c.fill();
    c.fillStyle = AC(C.coat); c.fill(hp.hBody);
    if (!_silC) { c.strokeStyle = G('#1c120c'); c.lineWidth = .008; c.stroke(hp.hBody); c.fillStyle = G(shade(C.coat, .14)); c.fill(hp.hHi); c.fillStyle = G(shade(C.coat, -.2)); c.fill(hp.hSh); c.strokeStyle = G(shade(C.coat, -.25)); c.lineWidth = .007; c.stroke(hp.hMus); }
    if (a.sp.tack !== 0) {
      c.fillStyle = AC(a.sp.cloth || C.cloth); c.fill(hp.hCloth);
      if (!_silC) { c.strokeStyle = G(C.trim); c.lineWidth = .014; c.stroke(hp.hCloth); c.lineWidth = .01; c.stroke(hp.hFringe); c.fillStyle = G('#3a2014'); c.fill(hp.hSaddle); c.strokeStyle = G('#6a1c14'); c.lineWidth = .016; c.stroke(hp.hTack); c.fillStyle = G(C.trim); c.beginPath(); c.arc(.40, -.60, .022, 0, TAU); c.fill(); }
    }
    c.save(); c.translate(.33, -.74); c.rotate(neckA);
    c.fillStyle = AC(C.dark); c.beginPath(); c.moveTo(.22, -.28); c.lineTo(.205, -.36); c.lineTo(.26, -.29); c.fill();
    c.fillStyle = AC(C.coat); c.fill(hp.hNeck); c.fill(hp.hEar);
    if (!_silC) {
      c.strokeStyle = G('#1c120c'); c.lineWidth = .008; c.stroke(hp.hNeck);
      c.strokeStyle = G(C.mane); c.lineWidth = .05; c.beginPath(); c.moveTo(-.14, -.085); c.quadraticCurveTo(.04, -.26, .25, -.305); c.stroke(); c.lineWidth = .02; c.beginPath(); c.moveTo(.27, -.3); c.quadraticCurveTo(.31, -.27, .32, -.21); c.stroke();
      c.fillStyle = '#140c08'; c.beginPath(); c.arc(.33, -.2, .012, 0, TAU); c.fill(); c.beginPath(); c.arc(.465, .0, .008, 0, TAU); c.fill();
      if (a.sp.tack !== 0) { c.strokeStyle = G('#7a1c1c'); c.lineWidth = .012; c.stroke(hp.hBridle); c.strokeStyle = G('#c0242a'); c.lineWidth = .026; c.beginPath(); c.moveTo(.25, -.13); c.lineTo(.245 + sin(t * 2 + a.seed) * .01, -.05); c.stroke(); c.fillStyle = G(C.trim); c.beginPath(); c.arc(.25, -.135, .012, 0, TAU); c.fill(); }
      if (a.sp.plume) { c.strokeStyle = G('#f4efe4'); c.lineWidth = .018; c.beginPath(); c.moveTo(.27, -.3); c.quadraticCurveTo(.24, -.4, .18 + sin(t * 2.5) * .01, -.44); c.stroke(); c.strokeStyle = G('#f08a1a'); c.lineWidth = .008; c.stroke(); }
    }
    c.restore();
    if (!_silC && a.sp.tack !== 0) { const bx2 = .33 + .42 * cos(neckA) - .02 * sin(neckA), by2 = -.74 + .42 * sin(neckA) + .02 * cos(neckA); c.strokeStyle = G('#5a1c14'); c.lineWidth = .009; c.beginPath(); c.moveTo(bx2, by2); a.rider ? c.quadraticCurveTo(.30, -.78, .24, -.96) : c.quadraticCurveTo(.30, -.62, .22, -.80); c.stroke(); }
    c.restore();
    horseLeg(a, 0, t, AC(C.coat), AC(C.pt)); horseLeg(a, 2, t, AC(C.coat), AC(C.pt));
    c.restore();
    if (a.rider) seat(a.rider, a, S, bxf(-.01, -.84), byf(-.01, -.84), p, t);
  }
  function eT(a, S) { c.save(); c.translate(a.x, a.y); c.scale(S * a.face, S); c.lineCap = 'round'; c.lineJoin = 'round'; }
  function drawElephant(a, t, p) {
    const E = ELE, S = a.s * 230 * (a.sp.size || 1), hp = paths(), m = a.mv, ph = a.phase * TAU, hd = a.sp.howdah, cloth = a.sp.cloth || E.cloth;
    _silC = a.sil ? a.silC : null; _pvx = 0; _pc = 1; _ps = 0;
    _bob = -abs(sin(ph)) * a.g.bob * m + sin(t * 1.2 + a.seed) * .005 * (1 - m);
    eT(a, S);
    if (!_silC && !a.sp.noShadow) { c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(-.1, 0, .9, .05, 0, 0, TAU); c.fill(); }
    eleLeg(a, 1, AC(E.dark)); eleLeg(a, 3, AC(E.dark));
    c.save(); c.translate(0, _bob);
    const sw = sin(t * 1.3 + a.seed) * .04;
    c.strokeStyle = AC(E.dark); c.lineWidth = .025; c.beginPath(); c.moveTo(-.79, -1.12); c.quadraticCurveTo(-.86 + sw, -.9, -.84 + sw * 1.5, -.62); c.stroke(); c.fillStyle = AC('#2a2420'); c.beginPath(); c.ellipse(-.84 + sw * 1.5, -.6, .02, .045, 0, 0, TAU); c.fill();
    c.fillStyle = AC(E.skin); c.fill(hp.eBody);
    if (!_silC) { c.strokeStyle = G('#1c120c'); c.lineWidth = .009; c.stroke(hp.eBody); c.fillStyle = G(shade(E.skin, .12)); c.fill(hp.eHi); c.fillStyle = G(shade(E.skin, -.2)); c.fill(hp.eSh); c.strokeStyle = G(shade(E.skin, -.25)); c.lineWidth = .008; c.stroke(hp.eWr); }
    if (a.sp.jhool !== 0) {
      c.fillStyle = AC(cloth); c.fill(hp.eCloth);
      if (!_silC) { c.strokeStyle = G(E.trim); c.lineWidth = .03; c.stroke(hp.eCloth); c.lineWidth = .014; c.stroke(hp.eFringe); c.fillStyle = G(E.trim); for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(-.5 + i * .11, -1.22 + sin(i * .7) * .02, .018, 0, TAU); c.fill(); } c.fillStyle = G('#f4efe0'); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-.4 + i * .22, -1.35, .03, 0, TAU); c.fill(); } }
    }
    if (!_silC) {
      if (a.sp.paint !== 0) {   // painted forehead: arcs of dots, a gold tikka and painted trunk bands
        c.fillStyle = G('#d6a640'); c.fill(hp.ePlate); const pc = ['#f08a1a', '#f4efe0', '#c0242a', '#3a8a4a'];
        for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const an = -1.9 + i * .3, rr = .1 + r * .055; c.fillStyle = G(pc[(i + r) % 4]); c.beginPath(); c.arc(.87 + cos(an) * rr, -1.52 - sin(an) * rr * .9, .011, 0, TAU); c.fill(); }
        c.strokeStyle = G('#f4efe0'); c.lineWidth = .01; c.beginPath(); c.moveTo(.83, -1.66); c.quadraticCurveTo(.95, -1.6, .97, -1.48); c.stroke();
      }
      c.fillStyle = '#140c08'; c.beginPath(); c.arc(.835, -1.41, .013, 0, TAU); c.fill();
      if (a.sp.tusk !== 0) { c.strokeStyle = G('#efe8d8'); c.lineWidth = .035; c.beginPath(); c.moveTo(.86, -1.07); c.quadraticCurveTo(.98, -1.0, 1.06, -.93); c.stroke(); }
    }
    // trunk: hanging and swaying, curling up to trumpet
    const up = sm(a.trunk), n = 12, L = .088; let x = .955, y = -1.17; _tr[0] = x; _tr[1] = y;
    for (let i = 0; i < n; i++) { const q = i / n, hang = lerp(.22, -.08, q) + (i > 8 ? (i - 8) * .3 : 0) + sin(t * 1.1 + a.seed + i * .3) * .07 * q, rise = 1.9 + i * .115 + (i > 8 ? (i - 8) * .32 : 0) + sin(t * 3) * .04, an = lerp(hang, rise, up); x += sin(an) * L; y += cos(an) * L; _tr[i * 2 + 2] = x; _tr[i * 2 + 3] = y; }
    for (let pass = _silC ? 1 : 0; pass < 3; pass++) for (let i = 0; i < n; i++) {
      if (pass === 2) { if (_silC || a.sp.paint === 0 || i % 3 !== 1 || i > 7) continue; c.strokeStyle = G(i % 2 ? '#f08a1a' : '#f4efe0'); c.lineWidth = .02; c.beginPath(); const dx = _tr[i * 2 + 2] - _tr[i * 2], dy = _tr[i * 2 + 3] - _tr[i * 2 + 1], ll = Math.hypot(dx, dy) || 1, w = lerp(.06, .03, i / n); c.moveTo(_tr[i * 2] - dy / ll * w, _tr[i * 2 + 1] + dx / ll * w); c.lineTo(_tr[i * 2] + dy / ll * w, _tr[i * 2 + 1] - dx / ll * w); c.stroke(); continue; } c.strokeStyle = pass ? AC(E.skin) : G('#1c120c'); c.lineWidth = lerp(.17, .05, i / n) + (pass ? 0 : .014); c.beginPath(); c.moveTo(_tr[i * 2], _tr[i * 2 + 1]); c.lineTo(_tr[i * 2 + 2], _tr[i * 2 + 3]); c.stroke(); }
    if (!_silC) { c.strokeStyle = G(shade(E.skin, -.25)); c.lineWidth = .006; for (let i = 1; i < n - 1; i += 2) { const dx = _tr[i * 2 + 2] - _tr[i * 2], dy = _tr[i * 2 + 3] - _tr[i * 2 + 1], ll = Math.hypot(dx, dy) || 1, w = lerp(.06, .02, i / n); c.beginPath(); c.moveTo(_tr[i * 2] - dy / ll * w, _tr[i * 2 + 1] + dx / ll * w); c.lineTo(_tr[i * 2] + dy / ll * w, _tr[i * 2 + 1] - dx / ll * w); c.stroke(); } }
    if (hd) { c.fillStyle = AC('#6a4a1a'); c.fillRect(-.48, -2.22, .025, .42); }
    c.restore();
    eleLeg(a, 0, AC(E.skin)); eleLeg(a, 2, AC(E.skin));
    c.restore();
    if (hd && a.rider) seat(a.rider, a, S, -.15, -1.7 + _bob, p, t);
    if (hd) {
      eT(a, S); c.translate(0, _bob);
      const gold = AC(hd === 'mughal' ? '#e0c070' : '#d6a640');
      c.fillStyle = gold; c.fill(hp.hdBox);
      if (!_silC) { c.fillStyle = G(hd === 'mughal' ? '#6a2a4a' : '#a8242a'); c.fillRect(-.46, -1.77, .62, .2); c.strokeStyle = G('#8a5a20'); c.lineWidth = .01; c.stroke(hp.hdBox); c.fillStyle = G('#f0d060'); for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-.42 + i * .11, -1.67, .02, 0, TAU); c.fill(); } }
      c.fillStyle = AC('#8a6a2a'); c.fillRect(.16, -2.22, .025, .42);
      c.fillStyle = gold; c.fill(hp.hdDome); if (!_silC) { c.strokeStyle = G('#8a5a20'); c.lineWidth = .01; c.stroke(hp.hdDome); c.fillStyle = G('#a8242a'); for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(-.53 + i * .097, -2.2, .03, 0, Math.PI); c.fill(); } }
      c.fillStyle = gold; c.beginPath(); c.arc(-.15, -2.52, .03, 0, TAU); c.fill(); c.fillRect(-.158, -2.62, .016, .1);
      c.restore();
    }
    if (a.mahout) seat(a.mahout, a, S, .5, -1.6 + _bob, p, t);
    // ear over the mahout's legs, then neck bells
    eT(a, S); c.translate(0, _bob);
    c.save(); c.translate(.66, -1.44); c.scale(.8 + .2 * sin(t * 1.3 + a.seed), 1); c.fillStyle = AC(E.skin); c.fill(hp.eEar);
    if (!_silC) { c.strokeStyle = G('#1c120c'); c.lineWidth = .008; c.stroke(hp.eEar); c.fillStyle = G(E.pink); c.globalAlpha = .45; c.fill(hp.eEarIn); c.globalAlpha = 1; }
    c.restore();
    if (!_silC && a.sp.bells !== 0) { c.strokeStyle = G('#6a1c14'); c.lineWidth = .015; c.beginPath(); c.moveTo(.6, -1.0); c.quadraticCurveTo(.55, -.9, .46, -.82); c.stroke(); c.fillStyle = G('#d6a640'); for (let i = 0; i < 3; i++) { const bx2 = .58 - i * .05, by2 = -.95 + i * .055 + sin(t * 3 + i) * .006; c.beginPath(); c.arc(bx2, by2 + .03, .022, 0, TAU); c.fill(); } }
    c.restore();
  }
  function drawAnimal(a, t, p) { if (a.animal === 'elephant') drawElephant(a, t, p); else drawHorse(a, t, p); _silC = null; }

  // ---------- light pass ----------
  function drawLights(t) {
    c.globalCompositeOperation = 'lighter';
    for (const L of ST.lights) {
      layer(L.p); const fl = .85 + .15 * sin(t * 11 + L.seed) * sin(t * 7.3 + L.seed * 2);
      if (L.kind === 'flash') { c.drawImage(glowSprite('#ffe8b0'), L.x - L.r, L.y - L.r, L.r * 2, L.r * 2); continue; }
      const col = L.kind === 'glow' ? '#ffb060' : '#ff9a40', r = L.r * (L.kind === 'glow' ? 1 : fl);
      c.globalAlpha = L.kind === 'glow' ? .55 : .7; c.drawImage(glowSprite(col), L.x - r, L.y - r, r * 2, r * 2); c.globalAlpha = 1;
      if (L.kind === 'flame' || L.kind === 'fire') flame(L.x, L.y, L.s, t, L.seed);
      if (L.kind === 'ember') { c.fillStyle = `rgba(255,${150 + 60 * fl | 0},70,${.8 * fl})`; c.beginPath(); c.arc(L.x, L.y, L.s, 0, TAU); c.fill(); }
      if (L.kind === 'fire') { // rising embers
        for (let i = 0; i < 14; i++) { const ph = (t * .45 + i * .137 + L.seed) % 1, ex = L.x + sin(i * 2.3 + t * 1.5) * L.s * (.6 + ph * 2.4), ey = L.y - L.s * .5 - ph * L.s * 9; c.fillStyle = `rgba(255,${160 + i * 5},80,${(1 - ph) * .9})`; c.fillRect(ex, ey, 2.2, 2.2); }
      }
    }
    c.globalCompositeOperation = 'source-over';
  }
  // ---------- rain / lightning ----------
  const DROPS = (() => { const r = rng(99), a = []; for (let i = 0; i < 190; i++) a.push([r(), r(), .6 + r() * .8]); return a; })();
  function drawRain(t, k) {
    c.setTransform(DPR, 0, 0, DPR, 0, 0); c.strokeStyle = `rgba(190,205,220,${.28 * k})`; c.lineWidth = 1; c.beginPath();
    for (const d of DROPS) { const sp = 900 * d[2], y = ((d[1] * (H + 200) + t * sp) % (H + 200)) - 100, x = ((d[0] * (W + 200) - t * sp * .22) % (W + 200) + W + 200) % (W + 200) - 100, l = 16 * d[2]; c.moveTo(x, y); c.lineTo(x - l * .22, y + l); }
    c.stroke();
  }

  // ---------- frame ----------
  function frame(now) {
    if (!ST) return;
    const dt = Math.min(.05, (now - (ST.last || now)) / 1000); ST.last = now; ST.dt = dt;
    if (!ST.hold) ST.t += dt;
    const sh = ST.scene.shots[ST.i], t = ST.t, D = ST.D;
    // fades
    let fade = 0; if (ST.phase === 'in') { ST.ft += dt; fade = 1 - clamp(ST.ft / .7, 0, 1); if (ST.ft >= .7) ST.phase = 'run'; }
    else if (ST.phase === 'out') { ST.ft += dt; fade = clamp(ST.ft / ST.outDur, 0, 1); if (ST.ft >= ST.outDur) { nextShot(); return requestFrame(); } }
    if (ST.phase === 'run' && !ST.hold) autoAdvance();
    drawFrame(sh, t, D, dt, fade);
    requestFrame();
  }
  function requestFrame() { if (ST) ST.raf = requestAnimationFrame(frame); }
  function drawFrame(sh, t, D, dt, fade) {
    const set = sh.set, u = clamp(t / D, 0, 1);
    const pal = palMix(PAL[set.sky] || PAL.dawn, set.skyTo && PAL[set.skyTo], set.skyTo ? sm((t - (set.skyAt || 0) * D) / ((set.skyDur || 1) * D)) : 0);
    GRADE = set.grade || pal.grade;
    const cm = sh.cam || [800, 450, 1, 800, 450, 1.07], e = ease(u);
    CAM.x = lerp(cm[0], cm[3], e); CAM.y = lerp(cm[1], cm[4], e); CAM.z = lerp(cm[2], cm[5], e);
    SHAKE = sh.shake ? sh.shake.reduce((m, [a, b, amp]) => t >= a && t <= b ? Math.max(m, amp * (1 - (t - a) / (b - a))) : m, 0) : 0;
    ST.lights.length = 0; ST.sunPos = null;
    c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); c.rect(0, BT, W, BH); c.clip();
    drawSky(set, pal, t, u);
    // layered set pieces and actors, back to front
    const items = ST.items;
    if (set.rays) drawRays(pal, t);
    for (const it of items) {
      layer(it.p);
      if (it.actor) { updateActor(it.actor, t, dt, D); if (it.actor.animal) drawAnimal(it.actor, t, it.p); else figure(it.actor, t, it.p); }
      else if (it.k === 'baskets' || it.k === 'palkhi') { const o = it; const ww = o.walk; const x = ww ? lerp(ww[0], ww[1], clamp((t - ww[2]) / (ww[3] - ww[2]), 0, 1)) : o.x0; (STRUCT[it.k])({...o, x}, t, pal); }
      else if (STRUCT[it.k]) STRUCT[it.k](it, t, pal);
    }
    drawLights(t);
    if (set.rain) drawRain(t, set.rain);
    if (set.lightning) { const ph = (t + 1.3) % set.lightning; if (ph < .35) { c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = `rgba(200,215,255,${(ph < .08 ? .55 : ph < .16 ? .1 : ph < .22 ? .35 : 0)})`; c.fillRect(0, 0, W, H); if (!ST.thunder || t - ST.thunder > set.lightning * .8) { ST.thunder = t; Snd.cue('thunder'); } } }
    if (set.tint) { c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = set.tint; c.fillRect(0, 0, W, H); }
    // vignette
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const vg = c.createRadialGradient(W / 2, BT + BH / 2, Math.min(W, BH) * .35, W / 2, BT + BH / 2, Math.max(W, BH) * .75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${set.vignette ?? .55})`); c.fillStyle = vg; c.fillRect(0, BT, W, BH);
    if (set.memory) { c.fillStyle = 'rgba(70,40,10,.18)'; c.fillRect(0, BT, W, BH); }
    labels(sh, t, D);
    if (sh.card) card(sh.card, t, D);
    c.restore();
    // letterbox and fades
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const bars = BAR * (ST.barIn = Math.min(1, (ST.barIn || 0) + dt * 1.2));
    if (bars) { c.fillStyle = '#000'; c.fillRect(0, 0, W, bars); c.fillRect(0, H - bars, W, bars); }
    if (fade > 0) { c.fillStyle = `rgba(0,0,0,${fade})`; c.fillRect(0, 0, W, H); }
    caption(sh, t);
  }
  function labels(sh, t, D) {
    const placed = [];
    for (const it of ST.items) {
      const a = it.actor; if (!a || !a.tag || a.tagAt == null) continue;
      const t0 = a.tagAt * D; if (t < t0) continue; const al = clamp((t - t0) / .6, 0, 1) * (a.sp.tagHold ? 1 : 1 - clamp((t - t0 - 3.6) / .6, 0, 1)); if (al <= 0) continue;
      const S = a.s * 230 * (a.L.size || 1), [sx, sy] = toScreen(a.x, a.y + S * .07, 1);
      const fs = clamp(Math.round(BH * .03), 11, 19); c.setTransform(DPR, 0, 0, DPR, 0, 0);
      c.font = `600 ${fs}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const txt = tx(NAMES[a.tag]) || a.tag, w = c.measureText(txt).width + fs * 1.2;
      const lim = Math.min(BT + BH - BAR, subEl.classList.contains('cine50-subOn') && BH === H ? subEl.offsetTop - 4 : 1e9) - fs * 1.1; let yy = Math.min(sy + fs * 1.1 + (a.tagDy || 0), lim);
      for (let k = 0; k < 6; k++) { const hit = placed.find(r => abs(r[1] - yy) < fs * 1.7 && abs(r[0] - sx) < (r[2] + w) / 2 + 4); if (!hit) break; yy = hit[1] - fs * 1.8; }
      placed.push([sx, yy, w]);
      c.globalAlpha = al; c.fillStyle = 'rgba(14,8,4,.72)'; c.beginPath(); c.roundRect ? c.roundRect(sx - w / 2, yy - fs * .8, w, fs * 1.6, fs * .4) : c.rect(sx - w / 2, yy - fs * .8, w, fs * 1.6); c.fill();
      c.strokeStyle = 'rgba(230,184,100,.7)'; c.lineWidth = 1; c.stroke(); c.fillStyle = '#f4dca0'; c.fillText(txt, sx, yy + 1); c.globalAlpha = 1;
    }
  }
  function card(cd, t, D) {
    const t0 = (cd.at ?? 0) * D, al = clamp((t - t0) / 1.4, 0, 1) * (cd.out ? 1 - clamp((t - cd.out * D) / 1, 0, 1) : 1); if (al <= 0) return;
    c.setTransform(DPR, 0, 0, DPR, 0, 0); const cx = W / 2, cy = BT + BH * (cd.y ?? .42), big = clamp(BH * .13, 30, 110);
    c.globalAlpha = al * .55; const bg = c.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W * .45, big * 4)); bg.addColorStop(0, 'rgba(10,4,0,.75)'); bg.addColorStop(1, 'rgba(10,4,0,0)'); c.fillStyle = bg; c.fillRect(0, BT, W, BH);
    c.globalAlpha = al; c.textAlign = 'center'; c.textBaseline = 'middle';
    const title = tx(cd.big); c.font = `700 ${big}px ${SERIF}`;
    if ('letterSpacing' in c && lang() === 'en') c.letterSpacing = Math.round(big * .14) + 'px';
    const g = c.createLinearGradient(0, cy - big / 2, 0, cy + big / 2); g.addColorStop(0, '#fff1c4'); g.addColorStop(.5, '#f0c060'); g.addColorStop(1, '#b97a24');
    c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = big * .25; c.fillStyle = g; c.fillText(title, cx + (lang() === 'en' ? big * .07 : 0), cy - big * (1 - sm(al)) * .1);
    c.shadowBlur = 0; if ('letterSpacing' in c) c.letterSpacing = '0px';
    const sw = Math.min(W * .32, big * 4) * sm(al); c.strokeStyle = 'rgba(240,192,96,.85)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx - sw, cy + big * .62); c.lineTo(cx - 10, cy + big * .62); c.moveTo(cx + 10, cy + big * .62); c.lineTo(cx + sw, cy + big * .62); c.stroke();
    c.fillStyle = '#f0c060'; c.beginPath(); c.moveTo(cx, cy + big * .62 - 6); c.lineTo(cx + 6, cy + big * .62); c.lineTo(cx, cy + big * .62 + 6); c.lineTo(cx - 6, cy + big * .62); c.fill();
    if (cd.small) { const fs = clamp(big * .3, 13, 32); c.font = `500 ${fs}px ${SERIF}`; if ('letterSpacing' in c && lang() === 'en') c.letterSpacing = Math.round(fs * .25) + 'px'; c.fillStyle = '#f6e6c0'; c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 8; c.fillText(tx(cd.small), cx, cy + big * 1.05); c.shadowBlur = 0; if ('letterSpacing' in c) c.letterSpacing = '0px'; }
    c.globalAlpha = 1;
  }
  function caption(sh, t) {
    const txt = tx(sh.cap); if (capEl.textContent !== txt) capEl.textContent = txt;
    capEl.style.opacity = txt ? String(clamp((t - .5) / 1, 0, 1) * (ST.phase === 'out' ? 0 : 1)) : '0';
  }

  // ---------- audio bed (tanpura-like drone, slow pakhawaj-like drum) and cues ----------
  const Snd = {
    ac: null, bus: null, timer: 0, next: 0, slot: 0, mood: 'calm', noise: null, rainG: null,
    on() { try { return typeof musicOn === 'undefined' ? true : !!musicOn; } catch (e) { return true; } },
    vol() { try { return typeof musicVolume === 'number' ? musicVolume : .55; } catch (e) { return .55; } },
    start(mood) {
      this.stop(true); this.mood = mood || 'calm'; if (!this.on()) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        const ac = this.ac = new AC(); this.bus = ac.createGain(); this.bus.gain.value = .0001;
        const dl = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(), wet = ac.createGain();
        dl.delayTime.value = .31; fb.gain.value = .32; lp.type = 'lowpass'; lp.frequency.value = 1600; wet.gain.value = .35;
        this.bus.connect(ac.destination); this.bus.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(ac.destination);
        const n = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = n;
        ac.resume && ac.resume();
        this.bus.gain.setValueAtTime(.0001, ac.currentTime); this.bus.gain.exponentialRampToValueAtTime(Math.max(.02, this.vol() * .95), ac.currentTime + 2.5);
        this.next = ac.currentTime + .15; this.slot = 0; this.timer = setInterval(() => this.tick(), 90); this.tick();
      } catch (e) { this.ac = null; }
    },
    stop(now) {
      clearInterval(this.timer); this.timer = 0; const ac = this.ac; if (!ac) return; this.ac = null; this.rainG = null;
      try { this.bus.gain.cancelScheduledValues(ac.currentTime); this.bus.gain.setTargetAtTime(.0001, ac.currentTime, now ? .05 : .35); } catch (e) {}
      setTimeout(() => { try { ac.close(); } catch (e) {} }, now ? 200 : 1600);
    },
    env(g, t, a, peak, dur) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); },
    pluck(f, t, amp) { const ac = this.ac, flt = ac.createBiquadFilter(), g = ac.createGain(); flt.type = 'lowpass'; flt.Q.value = 7; flt.frequency.setValueAtTime(f * 9, t); flt.frequency.exponentialRampToValueAtTime(f * 2.5, t + 2.2); for (const dt of [1, 1.004]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * dt; o.connect(flt); o.start(t); o.stop(t + 3.2); } flt.connect(g); g.connect(this.bus); this.env(g, t, .02, amp, 3.1); },
    drum(t, f, amp, slap) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 2.2, t); o.frequency.exponentialRampToValueAtTime(f, t + .09); o.connect(g); g.connect(this.bus); this.env(g, t, .005, amp, slap ? .25 : .7); o.start(t); o.stop(t + .8);
      if (slap) { const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), sg = ac.createGain(); s.buffer = this.noise; bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 1.4; s.connect(bp); bp.connect(sg); sg.connect(this.bus); this.env(sg, t, .002, amp * .5, .08); s.start(t); s.stop(t + .1); } },
    hoof(t, amp) { const ac = this.ac, s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), og = ac.createGain(); s.buffer = this.noise; bp.type = 'bandpass'; bp.frequency.value = 520 + Math.random() * 160; bp.Q.value = 1.3; s.connect(bp); bp.connect(g); g.connect(this.bus); this.env(g, t, .002, amp, .075); s.start(t, Math.random() * .5); s.stop(t + .09);
      o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(55, t + .06); o.connect(og); og.connect(this.bus); this.env(og, t, .002, amp * .7, .09); o.start(t); o.stop(t + .1); },
    flute(f, t, dur, amp) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(); o.type = 'sine'; o.frequency.value = f; v.frequency.value = 5; vg.gain.value = f * .006; v.connect(vg); vg.connect(o.frequency); o.connect(g); g.connect(this.bus); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + .12); g.gain.setValueAtTime(amp, t + dur * .7); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.start(t); v.start(t); o.stop(t + dur + .05); v.stop(t + dur + .05); },
    tick() {
      const ac = this.ac; if (!ac) return; const SA = 146.83, m = this.mood, slotLen = m === 'battle' ? .2 : m === 'tense' ? .24 : .28;
      while (this.next < ac.currentTime + .3) {
        const s = this.slot++, t = this.next, b = s % 16;
        if (s % 4 === 0) { const k = (s / 4) % 4; this.pluck(k === 0 ? SA * .75 : k === 3 ? SA / 2 : SA, t, .045); }
        const deep = m === 'battle' ? [0, 3, 6, 8, 11, 14] : m === 'tense' ? [0, 6, 8] : m === 'triumph' ? [0, 4, 8, 10, 12] : [0, 10];
        const soft = m === 'battle' ? [2, 4, 10, 12, 15] : m === 'tense' ? [4, 12, 14] : m === 'triumph' ? [2, 6, 14] : [8, 12];
        if (deep.includes(b)) this.drum(t, 52, m === 'calm' ? .32 : .42, false);
        if (soft.includes(b)) this.drum(t, 110, .14, true);
        if ((m === 'calm' || m === 'triumph') && s % 8 === 4) { const ph = [0, 2, 4, null, 7, 4, 2, null, 4, 7, 9, 7, 4, null, 2, 0, null, null][(s / 8 | 0) % 18]; if (ph != null) this.flute(SA * 2 * Math.pow(2, ph / 12), t, slotLen * 7, .03); }
        this.next += slotLen;
      }
    },
    cue(k) {
      const ac = this.ac; if (!ac) return; const t = ac.currentTime + .02;
      try {
        if (k === 'bell') for (const [r, a] of [[1, .12], [2.76, .05], [5.4, .03], [8.9, .015]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 520 * r; o.connect(g); g.connect(this.bus); this.env(g, t, .004, a, 3.5 / Math.sqrt(r)); o.start(t); o.stop(t + 3.6); }
        if (k === 'conch') { const o = ac.createOscillator(), bp = ac.createBiquadFilter(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(226, t); o.frequency.linearRampToValueAtTime(233, t + .6); v.frequency.value = 5.5; vg.gain.value = 2.5; v.connect(vg); vg.connect(o.frequency); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.2; o.connect(bp); bp.connect(g); g.connect(this.bus); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .5); g.gain.setValueAtTime(.16, t + 2); g.gain.exponentialRampToValueAtTime(.0001, t + 2.9); o.start(t); v.start(t); o.stop(t + 3); v.stop(t + 3); }
        if (k === 'boom' || k === 'thunder') { const s = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.noise; s.loop = true; lp.type = 'lowpass'; lp.frequency.value = k === 'boom' ? 260 : 180; s.connect(lp); lp.connect(g); g.connect(this.bus); this.env(g, t, k === 'boom' ? .01 : .25, k === 'boom' ? .9 : .6, k === 'boom' ? 1.6 : 3.2); s.start(t); s.stop(t + 3.4); if (k === 'boom') this.drum(t, 40, .6, false); }
        if (k === 'clash') for (const f of [1800, 2650, 3900]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f; o.connect(g); g.connect(this.bus); this.env(g, t, .002, .025, .35); o.start(t); o.stop(t + .4); }
        if (k === 'cheer') { const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.noise; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = .7; s.connect(bp); bp.connect(g); g.connect(this.bus); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .8); g.gain.exponentialRampToValueAtTime(.0001, t + 3.5); s.start(t); s.stop(t + 3.6); }
        if (k === 'rain' && !this.rainG) { const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.noise; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = .5; s.connect(bp); bp.connect(g); g.connect(this.bus); g.gain.value = .0001; g.gain.exponentialRampToValueAtTime(.07, t + 1.5); s.start(t); this.rainG = g; }
        if (k === 'norain' && this.rainG) { this.rainG.gain.setTargetAtTime(.0001, t, .5); this.rainG = null; }
        if (k === 'gallop' || k === 'hooves') { const gal = k === 'gallop', per = gal ? .42 : .62, beats = gal ? [0, .07, .15] : [0, .31]; for (let i = 0; i < (gal ? 13 : 10); i++) for (const b of beats) this.hoof(t + i * per + b + Math.random() * .01, gal ? (b === .15 ? .2 : .13) : .08); }
        if (k === 'trumpet') { const o = ac.createOscillator(), o2 = ac.createOscillator(), bp = ac.createBiquadFilter(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(); o.type = 'sawtooth'; o2.type = 'square';
          for (const [os, f] of [[o, 1], [o2, 1.502]]) { os.frequency.setValueAtTime(360 * f, t); os.frequency.linearRampToValueAtTime(660 * f, t + .22); os.frequency.linearRampToValueAtTime(590 * f, t + .9); os.frequency.linearRampToValueAtTime(430 * f, t + 1.4); }
          v.frequency.value = 23; vg.gain.value = 28; v.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency); bp.type = 'bandpass'; bp.frequency.value = 1250; bp.Q.value = .8; o.connect(bp); o2.connect(bp); bp.connect(g); g.connect(this.bus);
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.14, t + .09); g.gain.setValueAtTime(.12, t + 1.0); g.gain.exponentialRampToValueAtTime(.0001, t + 1.55); for (const os of [o, o2, v]) { os.start(t); os.stop(t + 1.6); } }
        if (k === 'neigh') { const o = ac.createOscillator(), bp = ac.createBiquadFilter(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(650, t); o.frequency.linearRampToValueAtTime(1150, t + .18); o.frequency.linearRampToValueAtTime(820, t + .7); o.frequency.linearRampToValueAtTime(520, t + 1.1);
          v.frequency.value = 11; vg.gain.value = 70; v.connect(vg); vg.connect(o.frequency); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 1.6; o.connect(bp); bp.connect(g); g.connect(this.bus); this.env(g, t, .06, .07, 1.15); o.start(t); v.start(t); o.stop(t + 1.2); v.stop(t + 1.2); }
        if (k.startsWith('mood:')) this.mood = k.slice(5);
      } catch (e) {}
    }
  };

  // ---------- narration (Web Speech API) ----------
  const Voice = {
    muted: (() => { try { return localStorage.getItem('rajgatha-cine-voice') === 'off'; } catch (e) { return false; } })(),
    ok: () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined',
    pick(l) {
      if (!this.ok()) return null; const vs = speechSynthesis.getVoices() || []; if (!vs.length) return null;
      const want = {en: ['en-in', 'en-gb', 'en-us', 'en'], hi: ['hi-in', 'hi'], mr: ['mr-in', 'mr', 'hi-in', 'hi']}[l];
      for (const w of want) {
        const cs = vs.filter(v => String(v.lang).replace('_', '-').toLowerCase().startsWith(w)); if (!cs.length) continue;
        return cs.find(v => /male|rishi|hemant|madhur|ravi|prabhat|aarav/i.test(v.name) && !/female/i.test(v.name)) || cs.find(v => /google/i.test(v.name)) || cs.find(v => v.localService) || cs[0];
      }
      return null;
    },
    say(textByLang, done) {   // returns false when nothing will be spoken
      this.cancel(); if (this.muted || !this.ok()) return false;
      let l = lang(), v = this.pick(l), text = tx(textByLang);
      if (!v && l !== 'en' && speechSynthesis.getVoices().length) { v = this.pick('en'); text = textByLang.en; l = 'en'; }   // no Hindi/Marathi voice installed: narrate the English line
      const parts = (text.match(/[^.!?।]+[.!?।]*["'”’]?\s*/g) || [text]).map(s => s.trim()).filter(Boolean);
      const tok = this.tok = {started: false}; let i = 0;
      const next = () => {
        if (tok !== this.tok) return; if (i >= parts.length) { done(); return; }
        const u = new SpeechSynthesisUtterance(parts[i++]); u.lang = v ? v.lang : {en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN'}[l]; if (v) u.voice = v;
        u.rate = l === 'en' ? .9 : .88; u.pitch = .78; u.volume = 1;
        u.onstart = () => { tok.started = true; };
        u.onend = () => setTimeout(next, 120); u.onerror = e => { if (tok === this.tok && e.error !== 'interrupted' && e.error !== 'canceled') { tok.failed = true; done(); } };
        this.u = u; try { speechSynthesis.resume(); speechSynthesis.speak(u); } catch (e) { tok.failed = true; }
      };
      next(); return true;
    },
    cancel() { this.tok = null; try { if (this.ok()) speechSynthesis.cancel(); } catch (e) {} }
  };
  try { if (Voice.ok()) { speechSynthesis.getVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', () => {}); } } catch (e) {}

  // ---------- shot flow ----------
  function est(sh) { const txt = tx(sh.line); const per = lang() === 'en' ? .068 : .082; return Math.max(sh.min || 5.5, txt.length * per + 2); }
  function startShot(i) {
    const sh = ST.scene.shots[i]; ST.i = i; ST.t = ST.seekT || 0; ST.seekT = 0; ST.phase = 'in'; ST.ft = 0; ST.D = est(sh); ST.spoken = false; ST.speechDone = false; ST.speechEndT = 0; ST.voiceTried = false; ST.cues = (sh.sfx || []).map(q => ({t: q[0], k: q[1], done: false}));
    // items sorted by depth; actors at p = 1 unless given
    const items = (sh.set.L || []).map(o => ({...o}));
    for (const sp of sh.actors || []) items.push({p: sp.p ?? 1, actor: makeActor(sp)});
    items.sort((a, b) => a.p - b.p || (a.actor && b.actor ? a.actor.y - b.actor.y : 0));
    ST.items = items;
    if (sh.set.rain) Snd.cue('rain'); else Snd.cue('norain');
    if (sh.mood) Snd.cue('mood:' + sh.mood);
    subEl.textContent = tx(sh.line); subEl.classList.toggle('cine50-subOn', !!subEl.textContent);
    subEl.lang = lang();
  }
  function speakNow() {
    const sh = ST.scene.shots[ST.i]; ST.voiceTried = true;
    if (!sh.line || ST.opts.voice === false) return;
    const me = ST; ST.spoken = Voice.say(sh.line, () => { if (ST === me) { ST.speechDone = true; ST.speechEndT = ST.t; } });
  }
  function autoAdvance() {
    const t = ST.t, D = ST.D;
    for (const q of ST.cues) if (!q.done && t >= q.t * (q.t <= 1 ? D : 1)) { q.done = true; Snd.cue(q.k); }
    if (!ST.voiceTried && t > .45) speakNow();
    const tok = Voice.tok, started = tok && tok.started, failed = !ST.spoken || (tok && tok.failed) || (ST.spoken && !started && t > 3);
    let end;
    if (ST.speechDone) end = t >= Math.max(ST.speechEndT + .9, Math.min(D, 4.5));
    else if (failed) end = t >= D;
    else end = t >= D * 1.7 + 2;   // speaking, but some engines never fire onend
    if (end) advance(.55);
  }
  function advance(outDur = .45) { if (!ST || ST.phase === 'out') return; ST.phase = 'out'; ST.ft = 0; ST.outDur = outDur; Voice.cancel(); }
  function nextShot() { if (ST.i + 1 >= ST.scene.shots.length) { finish(); return; } startShot(ST.i + 1); }

  // ---------- overlay, input blocking, lifecycle ----------
  const UI = {
    skip: {en: 'Skip cinematic ›', hi: 'दृश्य छोड़ें ›', mr: 'दृश्य वगळा ›'},
    von: {en: 'Voice on', hi: 'आवाज़ चालू', mr: 'आवाज चालू'}, voff: {en: 'Voice off', hi: 'आवाज़ बंद', mr: 'आवाज बंद'},
    hint: {en: 'Tap or press Space for the next scene', hi: 'अगले दृश्य के लिए टैप करें या Space दबाएँ', mr: 'पुढील दृश्यासाठी टॅप करा किंवा Space दाबा'},
    hintPc: {en: 'Space / Enter: next scene · Esc: skip', hi: 'Space / Enter: अगला दृश्य · Esc: छोड़ें', mr: 'Space / Enter: पुढील दृश्य · Esc: वगळा'}
  };
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 'cine50'; root.className = 'cine50'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Cinematic');
    root.innerHTML = '<canvas class="cine50-cv"></canvas><div class="cine50-cap"></div><div class="cine50-top"><button type="button" class="cine50-voice"></button><button type="button" class="cine50-skip"></button></div><div class="cine50-sub" aria-live="polite"></div><div class="cine50-hint"></div>';
    cv = root.querySelector('canvas'); c = cv.getContext('2d', {alpha: false}) || cv.getContext('2d');
    subEl = root.querySelector('.cine50-sub'); capEl = root.querySelector('.cine50-cap'); skipBtn = root.querySelector('.cine50-skip'); voiceBtn = root.querySelector('.cine50-voice'); hintEl = root.querySelector('.cine50-hint');
    skipBtn.addEventListener('click', e => { e.stopPropagation(); finish(); });
    voiceBtn.addEventListener('click', e => { e.stopPropagation(); Voice.muted = !Voice.muted; try { localStorage.setItem('rajgatha-cine-voice', Voice.muted ? 'off' : 'on'); } catch (er) {} if (Voice.muted) Voice.cancel(); else if (ST) { ST.voiceTried = false; } labelsUI(); });
    root.addEventListener('click', e => { if (!ST || e.target.closest('button')) return; advance(); });
    for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'wheel', 'contextmenu']) root.addEventListener(ev, e => e.stopPropagation(), {passive: true});
  }
  function labelsUI() {
    skipBtn.textContent = tx(UI.skip); voiceBtn.textContent = tx(Voice.muted ? UI.voff : UI.von); voiceBtn.setAttribute('aria-pressed', String(!Voice.muted));
    voiceBtn.hidden = !Voice.ok();
    const touch = (typeof isMobile45 === 'function' ? (() => { try { return isMobile45(); } catch (e) { return false; } })() : matchMedia('(pointer:coarse)').matches);
    hintEl.textContent = tx(touch ? UI.hint : UI.hintPc);
  }
  function onKey(e) {
    if (!ST) return; e.stopImmediatePropagation();
    if (e.type !== 'keydown') return; const k = e.key;
    if (k === ' ' || k === 'Enter' || k === 'ArrowRight') { e.preventDefault(); if (!e.repeat) advance(); }
    else if (k === 'Escape') { e.preventDefault(); finish(); }
    else if (k !== 'Tab') e.preventDefault();
  }
  let blockSaved = null, pausedRender = null;
  function blockGame() {
    // the world is hidden under the overlay: pause its renderer (restored in unblockGame) so phones spend the frame on the film
    try { const g = globalThis; if (typeof g.render === 'function' && !pausedRender) { pausedRender = g.render; g.render = function cine50Paused() {}; } } catch (e) { pausedRender = null; }
    try { blockSaved = {modal: typeof modal !== 'undefined' ? modal : false}; modal = true; } catch (e) {}
    try { keys.clear(); } catch (e) {} try { joyReset(); } catch (e) {} try { pressed40.clear(); } catch (e) {} try { path = []; pending = null; } catch (e) {}
    try { if (typeof TouchPad !== 'undefined' && TouchPad.releaseAll) TouchPad.releaseAll(); } catch (e) {}
    try { if (musicBus && audioCtx) musicBus.gain.setTargetAtTime(.0001, audioCtx.currentTime, .3); } catch (e) {}
    document.body.classList.add('cine50-on');
    addEventListener('keydown', onKey, true); addEventListener('keyup', onKey, true);
  }
  function unblockGame() {
    try { if (pausedRender) globalThis.render = pausedRender; } catch (e) {} pausedRender = null;
    removeEventListener('keydown', onKey, true); removeEventListener('keyup', onKey, true);
    document.body.classList.remove('cine50-on');
    try { keys.clear(); } catch (e) {} try { joyReset(); } catch (e) {} try { pressed40.clear(); } catch (e) {}
    try { const ov = document.getElementById('overlay'); modal = !!(blockSaved && blockSaved.modal) || !!(ov && !ov.classList.contains('hidden')); } catch (e) {}
    try { if (musicBus && audioCtx) musicBus.gain.setTargetAtTime(musicVolume, audioCtx.currentTime, .6); } catch (e) {}
  }
  function play(id, onDone, opts = {}) {
    const scene = SCENES[id]; let called = false; const done = () => { if (called) return; called = true; try { onDone && onDone(); } catch (e) { console.error(e); } };
    if (!scene) { setTimeout(done, 0); return false; }
    if (ST) finish(true);
    build(); document.body.appendChild(root); root.classList.remove('cine50-out'); root.style.pointerEvents = '';
    ST = {scene, id, i: 0, t: 0, lights: [], opts, done, last: 0, hold: !!opts.hold, seekT: opts.t || 0, barIn: opts.shot != null ? 1 : 0};
    resize(); labelsUI(); blockGame(); markSeen(id);
    hintEl.classList.remove('cine50-hide'); clearTimeout(play.ht); play.ht = setTimeout(() => hintEl.classList.add('cine50-hide'), 6000);
    if (opts.music !== false) Snd.start(scene.mood);
    startShot(opts.shot || 0); if (opts.shot != null || opts.t) { ST.phase = 'run'; }
    ST.raf = requestAnimationFrame(frame);
    return true;
  }
  function finish(silent) {
    if (!ST) return; const st = ST; ST = null; cancelAnimationFrame(st.raf); Voice.cancel(); Snd.stop(); unblockGame();
    root.style.pointerEvents = 'none'; root.classList.add('cine50-out'); clearTimeout(finish.tm); finish.tm = setTimeout(() => { if (!ST && root.parentNode) root.remove(); }, 450);
    if (!silent) st.done(); else setTimeout(st.done, 0);
  }
  addEventListener('resize', () => { if (ST) resize(); });
  addEventListener('orientationchange', () => setTimeout(() => { if (ST) resize(); }, 250));
  document.addEventListener('visibilitychange', () => { if (!ST) return; try { if (document.hidden) { speechSynthesis.pause(); Snd.ac && Snd.ac.suspend(); } else { speechSynthesis.resume(); Snd.ac && Snd.ac.resume(); } } catch (e) {} });

  // ---------- seen list and the Story theatre entry ----------
  const SEEN = 'rajgatha-cine-seen';
  const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch (e) { return []; } };
  function markSeen(id) { try { const s = seen(); if (!s.includes(id)) { s.push(id); localStorage.setItem(SEEN, JSON.stringify(s)); } } catch (e) {} }
  const LIST_T = {title: {en: 'Animated cinematics', hi: 'एनिमेटेड सिनेमैटिक', mr: 'ॲनिमेटेड चित्रफिती'}, sub: {en: 'Voiced story scenes. More unlock as the story reaches them.', hi: 'आवाज़ सहित कथा-दृश्य। कहानी आगे बढ़ने पर और खुलते हैं।', mr: 'आवाजासह कथा-दृश्ये. कथा पुढे गेल्यावर आणखी उघडतात.'}, locked: {en: 'Locked', hi: 'बंद', mr: 'बंद'}};
  function injectList() {
    const ct = document.getElementById('content'); if (!ct || ct.querySelector('.cine50-list') || !ct.querySelector('[data-action="scene:prologue"]')) return;
    const s = seen(), esc = v => String(v).replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[ch]);
    const html = `<div class="realm-card cine50-list" data-theme45="1"><h3>${esc(tx(LIST_T.title))}</h3><small>${esc(tx(LIST_T.sub))}</small><div class="cine50-grid">${ORDER.map(id => { const ok = id === 'oath' || s.includes(id); return `<button type="button" class="choice${id === 'oath' ? ' primary' : ''}" data-cine50="${id}" ${ok ? '' : 'disabled'}><b>${esc(tx(SCENES[id].title))}</b><small>${esc(SCENES[id].year)}${ok ? '' : ' · ' + esc(tx(LIST_T.locked))}</small></button>`; }).join('')}</div></div>`;
    const anchor = ct.querySelector('[data-action="scene:prologue"]'); anchor.insertAdjacentHTML('beforebegin', html);
  }
  function hookStory() {
    const ct = document.getElementById('content'); if (!ct) return;
    new MutationObserver(() => injectList()).observe(ct, {childList: true});
    ct.addEventListener('click', e => { const b = e.target.closest('[data-cine50]'); if (!b || b.disabled) return; e.stopPropagation(); try { close(); } catch (er) {} play(b.dataset.cine50, () => { try { if (typeof panel === 'function') panel('cinema'); } catch (er) {} }); }, true);
  }
  hookStory();

  // ---------- names ----------
  const NAMES = {
    shivaji: {en: 'Shivaji', hi: 'शिवाजी', mr: 'शिवाजी'}, tanaji: {en: 'Tanaji Malusare', hi: 'तानाजी मालुसरे', mr: 'तानाजी मालुसरे'}, suryaji: {en: 'Suryaji Malusare', hi: 'सूर्याजी मालुसरे', mr: 'सूर्याजी मालुसरे'},
    yesaji: {en: 'Yesaji Kank', hi: 'येसाजी कंक', mr: 'येसाजी कंक'}, pasalkar: {en: 'Baji Pasalkar', hi: 'बाजी पासलकर', mr: 'बाजी पासलकर'}, dadaji: {en: 'Dadaji Narsprabhu Deshpande', hi: 'दादाजी नरसप्रभु देशपांडे', mr: 'दादाजी नरसप्रभू देशपांडे'},
    jijabai: {en: 'Jijabai', hi: 'जीजाबाई', mr: 'जिजाबाई'}, bajiprabhu: {en: 'Baji Prabhu Deshpande', hi: 'बाजीप्रभु देशपांडे', mr: 'बाजीप्रभू देशपांडे'}, afzal: {en: 'Afzal Khan', hi: 'अफ़ज़ल ख़ान', mr: 'अफझलखान'},
    shaista: {en: 'Shaista Khan', hi: 'शाइस्ता ख़ान', mr: 'शाहिस्तेखान'}, jaisingh: {en: 'Mirza Raja Jai Singh', hi: 'मिर्ज़ा राजा जयसिंह', mr: 'मिर्झाराजे जयसिंह'}, aurangzeb: {en: 'Aurangzeb', hi: 'औरंगज़ेब', mr: 'औरंगजेब'},
    hiroji: {en: 'Hiroji Farzand', hi: 'हिरोजी फ़र्ज़ंद', mr: 'हिरोजी फर्जंद'}, gagabhatt: {en: 'Gaga Bhatt', hi: 'गागा भट्ट', mr: 'गागाभट्ट'}, kartalab: {en: 'Kartalab Khan', hi: 'कारतलब ख़ान', mr: 'कारतलबखान'},
    sambhaji: {en: 'Sambhaji', hi: 'संभाजी', mr: 'संभाजी'}
  };

  // ---------- set builders ----------
  const R = (seed, base, amp, p, o = {}) => ({k: 'ridge', seed, base, amp, p, mesa: 4, rough: 6, ...o});
  const M = (y, p, a = .28, o = {}) => ({k: 'mist', y, p, a, ...o});
  const hills = (o = {}) => [R(11 + (o.s || 0), 470 + (o.dy || 0), 170, .05, {mesa: 3.5}), M(500 + (o.dy || 0), .07, .3, {h: 70}), R(23 + (o.s || 0), 545 + (o.dy || 0), 190, .14, {mesa: 4.5}), M(575 + (o.dy || 0), .16, .28), R(37 + (o.s || 0), 610 + (o.dy || 0), 170, .26, {mesa: 5})];
  const SCENES = {};
  const T = (en, hi, mr) => ({en, hi, mr});

  // ===== OATH AT RAIRESHWAR (new-game prologue) =====
  const oathGroup = (acts = {}, x0 = 0, extra = {}) => [
    {who: 'tanaji', x: 330 + x0, y: 742, s: 1, face: 1, item: 'sword', tag: 'tanaji', ...(acts.tanaji || {})},
    {who: 'suryaji', x: 455 + x0, y: 722, s: .95, face: 1, item: 'sword', tag: 'suryaji', ...(acts.suryaji || {})},
    {who: 'yesaji', x: 575 + x0, y: 736, s: 1, face: 1, item: 'sword', tag: 'yesaji', ...(acts.yesaji || {})},
    {who: 'pasalkar', x: 700 + x0, y: 720, s: .96, face: 1, item: 'spear', tag: 'pasalkar', ...(acts.pasalkar || {})},
    {who: 'dadaji', x: 815 + x0, y: 734, s: .97, face: 1, item: 'sheath', tag: 'dadaji', ...(acts.dadaji || {})},
    {who: 'shivajiYoung', x: 990 + x0, y: 748, s: 1.03, face: 1, item: 'sheath', tag: 'shivaji', tagHold: 1, ...(acts.shivaji || {})}
  ];
  SCENES.oath = {title: T('The oath at Raireshwar', 'रायरेश्वर की शपथ', 'रायरेश्वराची शपथ'), year: 'c. 1645', mood: 'calm', shots: [
    {set: {sky: 'night', stars: 1, moon: [1240, 170, 22], L: [...hills({dy: 40}), M(660, .3, .35), {k: 'camps', n: 9, x0: 300, x1: 1300, y: 690, dy: 30, p: .32, seed: 4}, R(51, 760, 110, .45, {mesa: 3}), M(720, .5, .25)]},
      cam: [700, 430, 1.04, 900, 440, 1.0], cap: T('The Deccan · c. 1645', 'दक्कन · लगभग 1645', 'दख्खन · सुमारे 1645'),
      line: T('The Deccan, around the year 1645. For three hundred years this land had bowed to distant sultans. Its farmers toiled, but the harvest belonged to others.',
        'दक्कन, लगभग सन 1645। तीन सौ वर्षों से यह धरती दूर बैठे सुल्तानों के आगे झुकी हुई थी। किसान खेतों में पसीना बहाते, पर फ़सल किसी और की होती।',
        'दख्खन, इसवी सन 1645 च्या सुमारास. तीनशे वर्षे ही भूमी दूरच्या सुलतानांपुढे झुकलेली होती. शेतकरी घाम गाळत, पण पीक मात्र दुसऱ्यांच्या घरी जाई.')},
    {set: {sky: 'predawn', stars: .4, L: [...hills(), M(640, .3, .3), {k: 'temple', x: 1290, y: 668, s: .42, p: .62}, {k: 'ground', y: 672, p: .62, amp: 10, seed: 5, grass: 0}, {k: 'ground', y: 760, p: .9, amp: 26, seed: 8}]},
      actors: [
        {who: 'tanaji', walk: [180, 900, 0, 12, 792], s: .62, item: 'torch'}, {who: 'shivajiYoung', walk: [70, 790, .3, 12.3, 798], s: .64, item: 'sheath'},
        {who: 'yesaji', walk: [-40, 680, .6, 12.6, 792], s: .62, item: 'spear'}, {who: 'pasalkar', walk: [-150, 570, .8, 12.8, 796], s: .6, item: 'spear'},
        {who: 'suryaji', walk: [-260, 460, 1, 13, 792], s: .61, item: 'torch'}, {who: 'dadaji', walk: [-370, 350, 1.2, 13.2, 798], s: .6, item: 'sheath'}],
      cam: [520, 470, 1.08, 760, 450, 1.02], cap: T('Raireshwar plateau, Sahyadri', 'रायरेश्वर पठार, सह्याद्रि', 'रायरेश्वर पठार, सह्याद्री'),
      line: T('Before dawn, a youth of fifteen climbed to the temple of Raireshwar, on the high plateau above the Maval valleys. His dearest friends climbed with him.',
        'भोर होने से पहले, पंद्रह वर्ष का एक युवक मावल की घाटियों के ऊपर ऊँचे पठार पर बसे रायरेश्वर मंदिर की ओर चढ़ा। उसके सबसे प्रिय मित्र उसके साथ थे।',
        'पहाट होण्यापूर्वी, पंधरा वर्षांचा एक तरुण मावळ खोऱ्यांवरील उंच पठारावरच्या रायरेश्वराच्या मंदिराकडे चढून गेला. त्याचे जिवलग सवंगडी त्याच्यासोबत होते.')},
    {set: {sky: 'predawn', skyTo: 'dawn', skyDur: 1.4, L: [...hills({s: 3}), M(640, .3, .25), {k: 'ground', y: 700, p: .5, amp: 12, seed: 6, grass: 0}, {k: 'temple', x: 1250, y: 742, s: 1.05, p: .92}, {k: 'ground', y: 752, p: .95, amp: 8, seed: 2}]},
      actors: [...oathGroup({tanaji: {tagAt: .04, item: 'torch'}, suryaji: {tagAt: .15}, yesaji: {tagAt: .27}, pasalkar: {tagAt: .37}, dadaji: {tagAt: .49}, shivaji: {tagAt: .74, frac: 1, acts: [[.74, 'hilt']]}}, -10),
        {animal: 'horse', x: 70, y: 716, s: .9, face: 1, coat: 'bay', graze: 1, p: .96}],
      cam: [680, 470, 1.06, 760, 460, 1.0],
      line: T('Tanaji Malusare and his brother Suryaji. Yesaji Kank. Baji Pasalkar. Dadaji Narsprabhu Deshpande. Sons of the Maval hills. And among them, Shivaji — son of Shahaji Raje and Jijabai.',
        'तानाजी मालुसरे और उनके भाई सूर्याजी। येसाजी कंक। बाजी पासलकर। दादाजी नरसप्रभु देशपांडे। मावल की पहाड़ियों के बेटे। और उनके बीच शिवाजी — शहाजी राजे और जीजाबाई के पुत्र।',
        'तानाजी मालुसरे आणि त्यांचे बंधू सूर्याजी. येसाजी कंक. बाजी पासलकर. दादाजी नरसप्रभू देशपांडे. मावळच्या डोंगरदऱ्यांचे सुपुत्र. आणि त्यांच्यामध्ये शिवाजी — शहाजीराजे आणि जिजाबाईंचे पुत्र.')},
    {set: {sky: 'memory', grade: '#e8c08e', memory: 1, vignette: .85, L: [{k: 'room', x: 800, y: 780, s: 1, p: .9, win: 1130}, {k: 'lamp', x: 815, y: 800, s: .8, p: .95}, {k: 'seat', x: 672, y: 800, s: 1.05, p: .99}]},
      actors: [{who: 'jijabai', x: 680, y: 800, s: 1.05, face: 1, pose: 'sitTell', acts: [[2.2, 'sitTell2'], [4.4, 'sitTell'], [6.8, 'sitTell2']], tag: 'jijabai', tagAt: .1, snap: 2.5}, {who: 'boy', x: 940, y: 806, s: 1.08, face: -1, pose: 'floor'}],
      cam: [800, 520, 1.02, 820, 540, 1.12], cap: T('A memory · Shivneri', 'एक स्मृति · शिवनेरी', 'एक आठवण · शिवनेरी'),
      line: T("He remembered his mother Jijabai's voice by the lamplight — stories of Rama and of the Pandavas, of kings who protect the weak and bow only to justice.",
        'उसे दीये की रोशनी में माँ जीजाबाई की आवाज़ याद आई — राम और पांडवों की कथाएँ, उन राजाओं की कथाएँ जो दुर्बलों की रक्षा करते हैं और केवल न्याय के आगे झुकते हैं।',
        'त्याला दिव्याच्या उजेडातला आई जिजाबाईंचा आवाज आठवला — राम आणि पांडवांच्या कथा, दुर्बलांचे रक्षण करणाऱ्या आणि फक्त न्यायापुढे झुकणाऱ्या राजांच्या कथा.')},
    {set: {sky: 'dawn', L: [...hills({s: 3, dy: 140}), M(700, .3, .3), {k: 'shrine', x: 560, y: 820, s: 1.08, p: .9}, {k: 'ground', y: 812, p: .95, amp: 4, seed: 9, grass: 0, col: '#4a3a30'}]},
      actors: [{who: 'shivajiYoung', x: 905, y: 832, s: 1.12, face: -1, pose: 'kneel', acts: [[.45, 'offer'], [.7, 'kneel']], frac: 1, item: null},
        {who: 'tanaji', x: 1110, y: 822, s: 1.05, face: -1, pose: 'pray'}, {who: 'yesaji', x: 1245, y: 818, s: 1.0, face: -1, pose: 'pray'}, {who: 'dadaji', x: 1375, y: 826, s: 1.02, face: -1, pose: 'pray'}],
      cam: [860, 520, 1.0, 760, 540, 1.14], sfx: [[.6, 'bell']],
      line: T('Before the Shiva linga, by the light of a single lamp, Shivaji made his vow. This land will be free. Hindavi Swarajya shall rise — for it is the will of Shri.',
        'शिवलिंग के सामने, एक दीये की लौ में, शिवाजी ने प्रण लिया। यह धरती स्वतंत्र होगी। हिंदवी स्वराज्य स्थापित होगा — यह राज्य हो, यही श्री की इच्छा है।',
        'शिवलिंगासमोर, एका निरांजनाच्या प्रकाशात, शिवाजीराजांनी शपथ घेतली. ही भूमी स्वतंत्र होईल. हिंदवी स्वराज्य उभे राहील — हे राज्य व्हावे, ही तो श्रींची इच्छा!')},
    {set: {sky: 'dawn', skyTo: 'sunrise', skyAt: .3, sun: [800, 640, 560, 54], rays: 1, L: [...hills({s: 5, dy: 30}), M(650, .3, .3), {k: 'ground', y: 760, p: .95, amp: 10, seed: 12}, {k: 'temple', x: 1400, y: 770, s: .9, p: .93}]},
      actors: [
        {who: 'tanaji', x: 330, y: 790, s: 1, face: 1, item: 'sword', acts: [[.42, 'raise']], frac: 1}, {who: 'suryaji', x: 455, y: 776, s: .95, face: 1, item: 'sword', acts: [[.47, 'raise']], frac: 1},
        {who: 'yesaji', x: 580, y: 786, s: 1, face: 1, item: 'sword', acts: [[.44, 'raise']], frac: 1},
        {who: 'shivajiYoung', x: 800, y: 800, s: 1.08, face: -1, item: 'sword', acts: [[.18, 'hand'], [.38, 'raise']], frac: 1},
        {who: 'pasalkar', x: 1010, y: 778, s: .96, face: -1, item: 'sword', acts: [[.46, 'raise']], frac: 1}, {who: 'dadaji', x: 1140, y: 790, s: .97, face: -1, item: 'sword', acts: [[.5, 'raise']], frac: 1}],
      cam: [800, 560, 1.12, 800, 500, 1.0], sfx: [[.4, 'conch']], mood: 'triumph',
      line: T('One by one, his companions laid their hands upon his and raised their swords to the brightening sky. Har Har Mahadev!',
        'एक-एक कर साथियों ने अपने हाथ उसके हाथ पर रखे, और उजलते आकाश की ओर तलवारें उठा दीं। हर हर महादेव!',
        'एकेक करून सवंगड्यांनी आपले हात त्याच्या हातावर ठेवले, आणि उजळणाऱ्या आकाशाकडे तलवारी उंचावल्या. हर हर महादेव!')},
    {set: {sky: 'sunrise', sun: [620, 540, 330, 50], rays: 1, clouds: 1, L: [...hills({s: 7}), M(600, .2, .35), {k: 'birds', x: 200, y: 260, p: .3, v: 34, n: 8}, M(690, .35, .3), {k: 'ground', y: 730, p: .55, amp: 14, seed: 15, grass: 0}, {k: 'temple', x: 1040, y: 734, s: .36, p: .55},
      {k: 'crowd', animal: 'horse', n: 3, x0: 1110, x1: 1200, y: 735, dy: 4, s: .15, p: .55, col: '#1c1418', graze: .6, seed: 71},
      {k: 'crowd', n: 6, x0: 905, x1: 985, y: 735, s: .16, p: .55, sil: true, col: '#1c1418', poses: ['raise'], items: ['sword'], seed: 3}, M(770, .7, .25)]},
      cam: [1000, 640, 1.55, 820, 470, 1.0], mood: 'triumph',
      line: T('The sun rose over the Sahyadri. On that mountain top a promise was born — one that would one day crown a king, and change the history of India.',
        'सह्याद्रि पर सूरज उगा। उस पहाड़ की चोटी पर एक वचन जन्मा — जो एक दिन एक राजा का राज्याभिषेक करेगा, और भारत का इतिहास बदल देगा।',
        'सह्याद्रीवर सूर्य उगवला. त्या डोंगरमाथ्यावर एक वचन जन्मले — जे एके दिवशी एका राजाचा राज्याभिषेक घडवणार होते, आणि भारताचा इतिहास बदलणार होते.')},
    {set: {sky: 'sunrise', sun: [620, 330, 300, 50], rays: 1, clouds: 1, L: [...hills({s: 7}), M(600, .2, .35), {k: 'birds', x: 900, y: 130, p: .3, v: 30, n: 6}, M(690, .35, .3), {k: 'ground', y: 730, p: .55, amp: 14, seed: 15, grass: 0}, {k: 'temple', x: 1040, y: 734, s: .36, p: .55}, M(770, .7, .25)]},
      cam: [820, 470, 1.0, 800, 460, 1.04], card: {big: T('RAJGATHA', 'राजगाथा', 'राजगाथा'), small: T('The Rise of Swarajya', 'स्वराज्य का उदय', 'स्वराज्याचा उदय'), at: .02, y: .36}, min: 9,
      line: T('But every oath has a beginning. Ours lies years earlier, at the fort of Shivneri, where a boy first learned what freedom means. From here, the journey begins.',
        'पर हर प्रण की एक शुरुआत होती है। हमारी कहानी बरसों पहले शिवनेरी किले से शुरू होती है, जहाँ एक बालक ने पहली बार स्वतंत्रता का अर्थ सीखा। यहीं से यात्रा आरंभ होती है।',
        'पण प्रत्येक शपथेला एक सुरुवात असते. आपली कथा कित्येक वर्षे आधी, शिवनेरी किल्ल्यावर सुरू होते, जिथे एका बालकाने स्वातंत्र्याचा अर्थ पहिल्यांदा जाणला. इथूनच प्रवास सुरू होतो.')}
  ]};

  // ===== TORNA 1646 =====
  SCENES.torna = {title: T('Torna: the first fort', 'तोरणा: पहला किला', 'तोरणा: पहिला किल्ला'), year: '1646', mood: 'tense', shots: [
    {set: {sky: 'predawn', stars: .5, L: [...hills({s: 9, dy: 40}), M(600, .2, .3), {k: 'massif', x: 640, y: 760, w: 560, h: 330, p: .4, seed: 3, col: '#241c2a'}, {k: 'fort', x: 380, w: 520, y: 432, s: .9, p: .4, n: 5, gate: .3, lit: 3, flag: .8, col: '#2e2630'}, M(680, .5, .4),
      {k: 'ground', y: 738, p: .54, amp: 6, seed: 4, grass: 0, col: '#1a1620'}, {k: 'crowd', animal: 'horse', n: 5, x0: -250, x1: 420, y: 744, dy: 8, s: .32, p: .55, v: 46, rider: true, look: 'maval', items: ['spear', 'torch', 'spear', 'torch'], col: '#0e0c12', seed: 12}, M(760, .7, .3)]},
      cam: [900, 420, 1.1, 900, 400, 1.0], sfx: [[.1, 'hooves']], cap: T('Torna (Prachandagad) · 1646', 'तोरणा (प्रचंडगड) · 1646', 'तोरणा (प्रचंडगड) · 1646'),
      line: T('1646. High above the Velvand valley stood Torna — a fort so vast it was called Prachandagad, the mighty fort. Its garrison had grown careless — and a band of young Mavals was riding towards it.',
        'सन 1646। वेळवंड घाटी के ऊपर तोरणा खड़ा था — इतना विशाल कि उसे प्रचंडगड कहा जाता था। उसकी चौकी लापरवाह हो चुकी थी — और युवा मावलों की एक टुकड़ी घोड़ों पर उसकी ओर बढ़ रही थी।',
        'इसवी सन 1646. वेळवंड खोऱ्यावर तोरणा उभा होता — इतका विशाल की त्याला प्रचंडगड म्हणत. त्याची शिबंदी गाफील झाली होती — आणि तरुण मावळ्यांची एक तुकडी घोड्यांवरून त्याच्याकडे निघाली होती.')},
    {set: {sky: 'night', stars: 1, L: [...hills({s: 2}), {k: 'slope', y0: 980, y1: 430, p: .95, seed: 4}]},
      actors: [{who: 'shivajiYoung', walk: [380, 860, 0, 10, 790, 696], s: .82, pose: 'climb', item: 'sword', stride: .5},
        {who: 'tanaji', walk: [240, 720, .5, 10.5, 818, 723], s: .82, pose: 'climb', item: 'torch', stride: .5}, {who: 'yesaji', walk: [100, 580, 1, 11, 845, 751], s: .82, pose: 'climb', item: 'spear', spear: .4, stride: .5},
        {who: 'maval', walk: [-40, 440, 1.4, 11.4, 873, 778], s: .8, pose: 'climb', item: 'spear', spear: .4, stride: .5}],
      cam: [600, 520, 1.05, 760, 470, 1.0],
      line: T('Shivaji, only sixteen, led his Mavals up the steep slopes in the dark, as silent as the mist.',
        'केवल सोलह वर्ष के शिवाजी अपने मावलों को अँधेरे में, कोहरे की तरह चुपचाप, खड़ी ढलानों पर ऊपर ले गए।',
        'अवघ्या सोळा वर्षांचे शिवाजीराजे आपल्या मावळ्यांना अंधारात, धुक्यासारखे निःशब्द, उभ्या कड्यांवरून वर घेऊन गेले.')},
    {set: {sky: 'night', stars: .6, L: [...hills({s: 2}), {k: 'fort', x: 200, w: 1200, s: 3.2, p: .8, y: 760, n: 3, gate: .5, lit: 4, col: '#4a3c34'}, {k: 'ground', y: 770, p: .95, amp: 6, seed: 3, grass: 20}]},
      actors: [{who: 'adil', x: 900, y: 790, s: .95, face: -1, pose: 'stand', item: 'spear', acts: [[.35, 'hand']], frac: 1}, {who: 'adil', x: 1050, y: 780, s: .92, face: -1, pose: 'stand', item: 'sword', acts: [[.4, 'bow']], frac: 1},
        {who: 'shivajiYoung', x: 600, y: 800, s: 1, face: 1, item: 'sword', pose: 'guard'}, {who: 'tanaji', x: 440, y: 790, s: .98, face: 1, item: 'torch'}, {who: 'yesaji', x: 330, y: 800, s: .98, face: 1, item: 'spear'}],
      cam: [760, 500, 1.0, 760, 520, 1.1],
      line: T('With hardly a blow struck, the fort was theirs. Legend says they found buried treasure inside — wealth that would help build Rajgad.',
        'लगभग बिना लड़े ही किला उनका हो गया। कहते हैं, भीतर उन्हें गड़ा हुआ ख़ज़ाना मिला — जिससे आगे चलकर राजगड बना।',
        'जवळजवळ लढाईशिवायच किल्ला त्यांचा झाला. असे सांगतात की आत त्यांना पुरलेला खजिना सापडला — ज्यातून पुढे राजगड उभा राहिला.')},
    {set: {sky: 'dawn', skyTo: 'sunrise', sun: [1200, 640, 520, 46], rays: 1, L: [...hills({s: 4, dy: 50}), M(650, .3, .35), {k: 'fort', x: -200, w: 2000, s: 2.4, p: .9, y: 820, n: 4, col: '#5a4a40'}]},
      actors: [{who: 'shivajiYoung', x: 760, y: 700, s: 1.05, face: 1, item: 'flag', pose: 'carry', acts: [[.3, 'raise']], frac: 1, spear: 0},
        {who: 'tanaji', x: 560, y: 706, s: 1, face: 1, item: 'sword', acts: [[.45, 'raise']], frac: 1}, {who: 'yesaji', x: 990, y: 704, s: 1, face: -1, item: 'sword', acts: [[.5, 'raise']], frac: 1}],
      cam: [780, 500, 1.1, 780, 450, 1.0], sfx: [[.3, 'conch']], mood: 'triumph',
      line: T('At sunrise the saffron flag rose over Torna — the first fort of Swarajya.',
        'सूर्योदय के साथ तोरणा पर भगवा ध्वज लहराया — स्वराज्य का पहला किला।',
        'सूर्योदयाबरोबर तोरण्यावर भगवा ध्वज फडकला — स्वराज्याचा पहिला किल्ला.')}
  ]};

  // ===== AFZAL KHAN AT PRATAPGAD 1659 =====
  SCENES.afzal = {title: T('Pratapgad: Afzal Khan', 'प्रतापगड: अफ़ज़ल ख़ान', 'प्रतापगड: अफझलखान'), year: '1659', mood: 'tense', shots: [
    {set: {sky: 'dusk', clouds: 1, L: [...hills({s: 12, dy: 60}), M(640, .3, .3), {k: 'ground', y: 720, p: .6, amp: 10, seed: 2, grass: 0},
      {k: 'crowd', animal: 'elephant', n: 3, x0: -500, x1: 1300, y: 716, dy: 6, s: .27, p: .595, v: 22, howdah: true, col: '#1e1418', seed: 23},
      {k: 'crowd', n: 20, x0: -300, x1: 1500, y: 730, dy: 20, s: .28, p: .6, look: 'adil', v: 22, col: '#1e1418', seed: 5},
      {k: 'crowd', animal: 'horse', n: 7, x0: -400, x1: 1500, y: 740, dy: 10, s: .28, p: .605, v: 22, rider: true, look: 'adil', items: ['spear', 'sword'], col: '#1e1418', seed: 24}, {k: 'ground', y: 820, p: .95, amp: 8, seed: 3}]},
      actors: [{animal: 'elephant', walk: [100, 680, 0, 13], y: 842, s: .6, howdah: 'gold', cloth: '#2e5a3a', rider: {who: 'afzal', pose: 'sit'}, mahout: 'adil', tag: 'afzal', tagAt: .3, acts: [[.42, 'trumpet'], [.58, 'walk']], frac: 1}],
      cam: [640, 480, 1.0, 720, 480, 1.05], cap: T('Wai · 1659', 'वाई · 1659', 'वाई · 1659'),
      line: T('1659. The Adilshahi court sent its mightiest general, Afzal Khan, with a vast army of cavalry and war elephants to crush Swarajya. Temples and villages suffered on his path.',
        'सन 1659। आदिलशाही दरबार ने अपने सबसे बलशाली सेनापति अफ़ज़ल ख़ान को घुड़सवारों और युद्ध-हाथियों की विशाल सेना के साथ स्वराज्य को कुचलने भेजा। उसकी राह में मंदिर और गाँव उजड़ते गए।',
        'इसवी सन 1659. आदिलशाही दरबाराने आपला सर्वात बलाढ्य सरदार अफझलखान घोडदळ आणि युद्धहत्तींच्या प्रचंड सैन्यासह स्वराज्य चिरडायला पाठवला. त्याच्या वाटेवर देवळे आणि गावे उद्ध्वस्त होत गेली.')},
    {set: {sky: 'night', moon: [420, 160, 18], stars: .7, L: [...hills({s: 13}), M(600, .2, .35), {k: 'massif', x: 840, y: 800, w: 330, h: 400, p: .45, seed: 5, col: '#141c16', tread: 90}, {k: 'fort', x: 690, w: 300, y: 402, s: .85, p: .45, n: 3, flag: .5, lit: 2, col: '#2a2a28'},
      {k: 'trees', n: 70, x0: -500, x1: 2200, y: 820, sz: 46, p: .7, col: '#0c140e', seed: 3, fillTop: 0}, M(760, .75, .35)]},
      cam: [820, 440, 1.12, 820, 420, 1.0], cap: T('Pratapgad, Jawali forest', 'प्रतापगड, जावली का जंगल', 'प्रतापगड, जावळीचे जंगल'),
      line: T('Shivaji waited in Pratapgad, deep in the forests of Jawali. He agreed to meet the Khan below the fort, each with only a few attendants — but under his robe he wore armour.',
        'शिवाजी जावली के घने जंगलों में प्रतापगड पर प्रतीक्षा कर रहे थे। वे किले के नीचे ख़ान से मिलने को तैयार हुए, दोनों के साथ गिने-चुने लोग — पर अपने अंगरखे के नीचे उन्होंने कवच पहना था।',
        'शिवाजीराजे जावळीच्या घनदाट जंगलात प्रतापगडावर वाट पाहत होते. किल्ल्याखाली खानाची भेट घ्यायचे ठरले, दोघांसोबत मोजकीच माणसे — पण अंगरख्याखाली राजांनी चिलखत घातले होते.')},
    {set: {sky: 'day', grade: '#f4e6d4', L: [{k: 'trees', n: 40, x0: -500, x1: 2200, y: 560, sz: 70, p: .5, col: '#28402a', seed: 7, fillTop: 0}, {k: 'ground', y: 760, p: .8, amp: 4, seed: 4, grass: 0, col: '#4a5a34'}, {k: 'tent', x: 800, y: 790, s: 1.0, p: .85}]},
      actors: [{who: 'afzal', x: 690, y: 800, s: 1.0, face: 1, pose: 'stand', acts: [[.2, 'embrace'], [.5, 'grip']], frac: 1, item: 'dagger', tag: 'afzal', tagAt: .02},
        {who: 'shivaji', walk: [1040, 775, 0, 3.4], y: 804, s: 1.0, face: -1, pose: 'stand', acts: [[.24, 'embrace'], [.55, 'recoil']], frac: 1, tag: 'shivaji', tagAt: .02}],
      cam: [780, 560, 1.05, 760, 580, 1.2], sfx: [[.52, 'clash']],
      line: T('In the richly decorated tent, the towering Khan embraced Shivaji — then gripped his neck and struck with a dagger. The hidden armour turned the blade.',
        'सजे हुए शामियाने में विशालकाय ख़ान ने शिवाजी को गले लगाया — फिर उनकी गर्दन दबोचकर कटार से वार किया। छिपे कवच ने वार रोक लिया।',
        'सजवलेल्या शामियान्यात धिप्पाड खानाने शिवाजीराजांना आलिंगन दिले — आणि मान दाबून कट्यारीने वार केला. छुप्या चिलखताने तो वार अडवला.')},
    {set: {sky: 'day', grade: '#f0d8c4', L: [{k: 'trees', n: 40, x0: -500, x1: 2200, y: 560, sz: 70, p: .5, col: '#28402a', seed: 7, fillTop: 0}, {k: 'ground', y: 760, p: .8, amp: 4, seed: 4, grass: 0, col: '#4a5a34'}, {k: 'tent', x: 800, y: 790, s: 1.0, p: .85}]},
      actors: [{who: 'afzal', x: 700, y: 800, s: 1.0, face: 1, pose: 'grip', acts: [[.3, 'recoil'], [.55, 'bow']], frac: 1, walk: [700, 560, 2.2, 4.5], item: 'dagger'},
        {who: 'shivaji', x: 790, y: 804, s: 1.0, face: -1, pose: 'recoil', acts: [[.12, 'strike'], [.55, 'guard']], frac: 1, item: 'claws', walk: [790, 860, 2.6, 4.2]}],
      cam: [760, 580, 1.2, 760, 560, 1.12], sfx: [[.15, 'clash'], [.3, 'clash']], shake: [[2, 2.6, 10]],
      line: T('Shivaji struck back with the tiger claws, the wagh nakh, hidden in his hand. The Khan staggered out of the tent and fell.',
        'शिवाजी ने हथेली में छिपे बाघनख से पलटवार किया। ख़ान लड़खड़ाता हुआ शामियाने से बाहर गिरा।',
        'शिवाजीराजांनी मुठीत लपवलेल्या वाघनखांनी प्रतिहल्ला केला. खान झोकांड्या खात शामियान्याबाहेर कोसळला.')},
    {set: {sky: 'day', grade: '#e8dcc8', L: [...hills({s: 14}), {k: 'trees', n: 60, x0: -500, x1: 2200, y: 600, sz: 60, p: .4, col: '#22361f', seed: 9, fillTop: 0}, {k: 'ground', y: 740, p: .6, amp: 10, seed: 5, grass: 0, col: '#4a5a34'},
      {k: 'crowd', n: 12, x0: 1000, x1: 1700, y: 770, dy: 20, s: .5, p: .65, look: 'adil', v: 70, col: '#3a3028', seed: 8, poses: ['recoil']},
      {k: 'crowd', n: 16, x0: -700, x1: 500, y: 830, dy: 40, s: .78, p: .8, look: 'maval', v: 110, col: '#1a1412', seed: 2, poses: ['slash', 'raise'], items: ['sword', 'spear']},
      {k: 'trees', n: 30, x0: -600, x1: 2200, y: 960, sz: 80, p: 1.15, col: '#0a120a', seed: 13, fillTop: 0}]},
      cam: [700, 560, 1.12, 900, 560, 1.05], sfx: [[.1, 'boom'], [.3, 'conch']], mood: 'battle', shake: [[0, .8, 8]],
      line: T('At the boom of a cannon, Maratha soldiers hidden in the forest fell upon the Adilshahi camp. The great army was routed.',
        'तोप की गर्जना होते ही जंगल में छिपे मराठा सैनिक आदिलशाही छावनी पर टूट पड़े। विशाल सेना तितर-बितर हो गई।',
        'तोफेचा आवाज होताच जंगलात दडलेले मराठा सैनिक आदिलशाही छावणीवर तुटून पडले. ते प्रचंड सैन्य दाणादाण उडून पळाले.')},
    {set: {sky: 'sunrise', sun: [1150, 560, 460, 42], rays: 1, L: [...hills({s: 13}), M(600, .2, .35), {k: 'massif', x: 840, y: 800, w: 330, h: 400, p: .45, seed: 5, col: '#2a2622', tread: 90}, {k: 'fort', x: 690, w: 300, y: 402, s: .85, p: .45, n: 3, flag: .5, col: '#4a4038'}, {k: 'trees', n: 70, x0: -500, x1: 2200, y: 820, sz: 46, p: .7, col: '#16200f', seed: 3, fillTop: 0}, M(760, .75, .3), {k: 'ground', y: 796, p: .88, amp: 5, seed: 7, grass: 30, col: '#3a3020'}]},
      actors: [{animal: 'elephant', walk: [380, 1060, 0, 13], y: 806, s: .5, mahout: 'maval', cloth: '#2e5a3a', p: .9}, {animal: 'horse', walk: [60, 740, 0, 13], y: 816, s: .7, coat: 'black', cloth: '#2e5a3a', p: .91}, {who: 'maval', walk: [150, 830, 0, 13], y: 824, s: .72, item: 'spear', p: .915},
        {animal: 'horse', walk: [-230, 450, 0, 13], y: 812, s: .68, coat: 'grey', cloth: '#2e5a3a', p: .905}, {who: 'maval2', walk: [-140, 540, 0, 13], y: 822, s: .7, item: 'spear', p: .912}],
      cam: [640, 470, 1.04, 800, 450, 1.0], mood: 'triumph', sfx: [[.15, 'hooves']],
      line: T('Sixty-five elephants and four thousand horses passed into Swarajya. And Pratapgad — the fort of valour — became a name the Deccan would never forget.',
        'पैंसठ हाथी और चार हज़ार घोड़े स्वराज्य के हाथ आए। और प्रतापगड — पराक्रम का किला — एक ऐसा नाम बन गया जिसे दक्कन कभी नहीं भूला।',
        'पासष्ट हत्ती आणि चार हजार घोडे स्वराज्यात आले. आणि प्रतापगड — पराक्रमाचा किल्ला — हे नाव दख्खन कधीच विसरला नाही.')}
  ]};

  // ===== PAVAN KHIND 1660 =====
  SCENES.pavankhind = {title: T('Pavan Khind', 'पावनखिंड', 'पावनखिंड'), year: '1660', mood: 'tense', shots: [
    {set: {sky: 'storm', rain: 1, lightning: 6.5, L: [...hills({s: 15, dy: 30}), {k: 'massif', x: 820, y: 760, w: 720, h: 260, p: .4, seed: 9, col: '#121a1e'}, {k: 'fort', x: 480, w: 680, y: 502, s: .9, p: .4, n: 6, lit: 3, col: '#20262a'}, {k: 'camps', n: 60, x0: -200, x1: 1800, y: 740, dy: 120, p: .6, seed: 5, tents: 40}, M(720, .5, .3),
      {k: 'crowd', animal: 'horse', n: 4, x0: -100, x1: 1400, y: 784, dy: 10, s: .26, p: .62, v: 16, rider: true, look: 'adil', items: ['spear', 'torch'], col: '#06080a', seed: 61}]},
      cam: [800, 430, 1.0, 800, 440, 1.08], cap: T('Panhala · July 1660', 'पन्हाला · जुलाई 1660', 'पन्हाळा · जुलै 1660'),
      line: T("1660. Panhala was surrounded by Siddi Jauhar's army. For months the siege held. Then the monsoon came.",
        'सन 1660। पन्हाला को सिद्दी जौहर की सेना ने घेर रखा था। महीनों घेरा पड़ा रहा। फिर वर्षा ऋतु आई।',
        'इसवी सन 1660. पन्हाळ्याला सिद्दी जौहरच्या सैन्याने वेढा घातला होता. महिनोन्महिने वेढा पडून होता. मग पावसाळा आला.')},
    {set: {sky: 'storm', rain: 1.2, lightning: 7, L: [...hills({s: 16}), {k: 'trees', n: 50, x0: -500, x1: 2200, y: 700, sz: 60, p: .55, col: '#0a1010', seed: 4, fillTop: 0}, {k: 'ground', y: 800, p: .9, amp: 12, seed: 6, col: '#0c1012'},
      {k: 'palkhi', walk: [-100, 820, 0, 12], y: 830, s: 1, p: .91}]},
      actors: [{who: 'maval', walk: [-280, 640, 0, 12], y: 830, s: .9, item: 'spear', pose: 'carry'}, {who: 'maval2', walk: [80, 1000, 0, 12], y: 830, s: .9, item: 'sword', pose: 'carry'},
        {who: 'bajiprabhu', walk: [-480, 440, 0, 12], y: 840, s: .95, item: 'sword', tag: 'bajiprabhu', tagAt: .5}, {who: 'maval', walk: [220, 1140, 0, 12], y: 836, s: .88, item: 'spear'}],
      cam: [500, 500, 1.05, 700, 500, 1.0], mood: 'tense',
      line: T('On a stormy night, Shivaji slipped out with six hundred Mavals, racing through rain and darkness towards Vishalgad. A brave barber, Shiva Kashid, rode out in a decoy palanquin and gave his life to buy them time.',
        'एक तूफ़ानी रात शिवाजी छह सौ मावलों के साथ चुपके से निकले और बारिश व अँधेरे में विशालगड की ओर दौड़ पड़े। वीर शिवा काशीद नकली पालकी में बैठकर निकले और उन्होंने समय दिलाने के लिए अपने प्राण दे दिए।',
        'एका वादळी रात्री शिवाजीराजे सहाशे मावळ्यांसह गुपचूप निसटले आणि पावसा-अंधारातून विशाळगडाकडे धावले. शूर शिवा काशिद तोतया पालखीत बसून निघाले आणि वेळ मिळवून देण्यासाठी त्यांनी प्राणार्पण केले.')},
    {set: {sky: 'storm', rain: 1, grade: '#8090a0', L: [...hills({s: 17}), {k: 'walls', x0: 420, x1: 1180, p: .85, seed: 3, col: '#141c20'}, {k: 'ground', y: 820, p: .9, amp: 6, seed: 7, col: '#0e1214', grass: 10}]},
      actors: [{who: 'bajiprabhu', x: 760, y: 840, s: 1.12, face: -1, item: 'sword', pose: 'guard', acts: [[.55, 'raise']], frac: 1, tag: 'bajiprabhu', tagAt: .05},
        {who: 'shivaji', walk: [880, 1300, .5, 6], y: 800, s: .82, face: 1, item: 'sheath', tag: 'shivaji', tagAt: .05}, {who: 'maval', x: 600, y: 830, s: .95, face: -1, item: 'spear', pose: 'guard'}],
      cam: [800, 520, 1.0, 760, 540, 1.1],
      line: T("At the narrow pass of Ghodkhind, Baji Prabhu Deshpande turned to face the pursuers. 'Go, Raje. Not one of them will pass while I live.'",
        "घोडखिंड के संकरे दर्रे पर बाजीप्रभु देशपांडे पीछा करने वालों के सामने डट गए। 'आप जाइए, राजे। मेरे जीते-जी इनमें से एक भी आगे नहीं जाएगा।'",
        "घोडखिंडीच्या अरुंद खिंडीत बाजीप्रभू देशपांडे पाठलाग करणाऱ्यांपुढे उभे ठाकले. 'राजे, तुम्ही जा. माझ्या प्राणात प्राण असेपर्यंत यातला एकही पुढे जाणार नाही.'")},
    {set: {sky: 'storm', rain: 1.1, L: [...hills({s: 17}), {k: 'walls', x0: 300, x1: 1300, p: .85, seed: 3, col: '#141c20'}, {k: 'ground', y: 820, p: .9, amp: 6, seed: 7, col: '#0e1214', grass: 10},
      {k: 'crowd', n: 12, x0: -400, x1: 420, y: 800, dy: 30, s: .78, p: .95, look: 'adil', col: '#141416', seed: 4, poses: ['strike', 'guard', 'slash'], items: ['sword', 'spear']}]},
      actors: [{who: 'bajiprabhu', x: 760, y: 840, s: 1.1, face: -1, item: 'sword', pose: 'slash', acts: [[1.2, 'strike'], [2.2, 'slash'], [3.4, 'strike'], [4.6, 'guard'], [5.8, 'slash'], [7, 'strike']], snap: 9},
        {who: 'maval2', x: 610, y: 826, s: 1.0, face: -1, item: 'sword', pose: 'guard', acts: [[1.6, 'strike'], [2.8, 'guard'], [4.2, 'strike'], [5.4, 'guard']], snap: 9}, {who: 'maval', x: 930, y: 822, s: .98, face: -1, item: 'spear', pose: 'guard', spear: -.9}],
      cam: [700, 540, 1.08, 760, 540, 1.0], sfx: [[1.2, 'clash'], [2.2, 'clash'], [3.4, 'clash'], [5.8, 'clash'], [7, 'clash']], mood: 'battle',
      line: T('For hours a few hundred Mavals held the pass against thousands. Wounded again and again, Baji Prabhu fought on.',
        'कई घंटों तक कुछ सौ मावलों ने हज़ारों के सामने दर्रा थामे रखा। बार-बार घायल होकर भी बाजीप्रभु लड़ते रहे।',
        'कित्येक तास काही शे मावळ्यांनी हजारोंसमोर खिंड रोखून धरली. पुन्हा पुन्हा जखमी होऊनही बाजीप्रभू लढत राहिले.')},
    {set: {sky: 'storm', rain: .7, grade: '#8a98a8', L: [...hills({s: 18}), {...R(91, 600, 260, .3, {mesa: 7}), col: '#1a2228'}, {k: 'cannon', x: 1320, y: 360, p: .3, at: 1.2, per: 2.6, n: 2}, {k: 'walls', x0: 260, x1: 1340, p: .85, seed: 5, col: '#141c20'}, {k: 'ground', y: 820, p: .9, amp: 6, seed: 7, col: '#0e1214', grass: 10}]},
      actors: [{who: 'bajiprabhu', x: 760, y: 840, s: 1.12, face: 1, item: 'sword', pose: 'stand', acts: [[.35, 'look'], [.62, 'kneelSword'], [.85, 'fall']], frac: 1, snap: 2.2}],
      cam: [780, 500, 1.0, 760, 560, 1.16], sfx: [[1.3, 'boom'], [3.9, 'boom'], [6.5, 'boom']], mood: 'calm',
      line: T('Then, from Vishalgad, the cannons thundered — Shivaji was safe. Only then did Baji Prabhu lay down his life.',
        'तभी विशालगड से तोपें गरजीं — शिवाजी सुरक्षित पहुँच गए थे। तभी बाजीप्रभु ने अपने प्राण त्यागे।',
        'तेवढ्यात विशाळगडावरून तोफा धडाडल्या — राजे सुखरूप पोहोचले होते. तेव्हाच बाजीप्रभूंनी देह ठेवला.')},
    {set: {sky: 'dawn', grade: '#e8d0c8', L: [...hills({s: 18}), M(620, .3, .4), {k: 'walls', x0: 260, x1: 1340, p: .85, seed: 5, col: '#2a2a30'}, {k: 'ground', y: 820, p: .9, amp: 6, seed: 7, col: '#2a2626', grass: 30}, {k: 'flagpole', x: 800, y: 822, s: 1.1, p: .9}, M(800, 1.05, .3)]},
      cam: [800, 470, 1.08, 800, 440, 1.0], mood: 'calm',
      line: T('The pass sanctified by his blood is remembered to this day as Pavan Khind — the hallowed pass.',
        'उनके रक्त से पवित्र हुआ वह दर्रा आज भी पावनखिंड — पावन दर्रा — के नाम से याद किया जाता है।',
        'त्यांच्या रक्ताने पावन झालेली ती खिंड आजही पावनखिंड म्हणून ओळखली जाते.')}
  ]};

  // ===== UMBERKHIND 1661 =====
  SCENES.umberkhind = {title: T('Umberkhind', 'उंबरखिंड', 'उंबरखिंड'), year: '1661', mood: 'tense', shots: [
    {set: {sky: 'day', grade: '#f4ece0', L: [...hills({s: 20}), M(620, .2, .35), {k: 'ground', y: 740, p: .6, amp: 12, seed: 3, grass: 0, col: '#6a6a40'},
      {k: 'crowd', n: 20, x0: -500, x1: 1300, y: 752, dy: 24, s: .36, p: .62, look: 'mughal', v: 26, col: '#2a2622', seed: 6},
      {k: 'crowd', animal: 'horse', n: 6, x0: -600, x1: 1200, y: 762, dy: 14, s: .34, p: .63, v: 26, rider: true, look: 'mughal', items: ['spear', 'flag', 'spear'], col: '#2a2622', seed: 14}, {k: 'ground', y: 840, p: .95, amp: 6, seed: 4, col: '#4a4a2a'}]},
      actors: [{animal: 'horse', walk: [380, 860, 0, 12], y: 834, s: .95, coat: 'grey', cloth: '#4a3e6a', rider: {who: 'kartalab', pose: 'ride', item: 'sheath'}, tag: 'kartalab', tagAt: .35}],
      cam: [700, 480, 1.0, 780, 490, 1.06], cap: T('Umberkhind · 1661', 'उंबरखिंड · 1661', 'उंबरखिंड · 1661'),
      line: T('1661. The Mughal general Kartalab Khan marched over the Sahyadri with a large army, to seize the Konkan.',
        'सन 1661। मुग़ल सेनापति कारतलब ख़ान बड़ी सेना लेकर कोंकण पर क़ब्ज़ा करने सह्याद्रि पार करने निकला।',
        'इसवी सन 1661. मोगल सरदार कारतलबखान मोठे सैन्य घेऊन कोकण जिंकायला सह्याद्री ओलांडू लागला.')},
    {set: {sky: 'day', grade: '#e8eadc', L: [R(24, 420, 160, .05), M(450, .08, .3), {k: 'trees', n: 70, x0: -800, x1: 700, ya: 420, yb: 800, sz: 46, p: .5, col: '#2c4428', seed: 1}, {k: 'trees', n: 70, x0: 900, x1: 2400, ya: 800, yb: 420, sz: 46, p: .5, col: '#284024', seed: 2},
      {k: 'ground', y: 780, p: .55, amp: 6, seed: 6, grass: 0, col: '#5a5a38'}, {k: 'crowd', n: 18, x0: 500, x1: 1000, y: 780, dy: 20, s: .26, p: .56, look: 'mughal', v: 12, col: '#2a2622', seed: 9},
      {k: 'trees', n: 40, x0: -800, x1: 2400, y: 1000, sz: 90, p: 1.1, col: '#0e180c', seed: 5, fillTop: 0}]},
      cam: [800, 480, 1.0, 800, 500, 1.1],
      line: T('Shivaji let them march deep into the narrow, thickly wooded valley of Umberkhind, where an army had no room to turn.',
        'शिवाजी ने उन्हें उंबरखिंड की संकरी, घनी जंगली घाटी में भीतर तक आने दिया, जहाँ सेना के मुड़ने की भी जगह नहीं थी।',
        'शिवाजीराजांनी त्यांना उंबरखिंडीच्या अरुंद, घनदाट जंगलाच्या खोऱ्यात खोलवर येऊ दिले, जिथे सैन्याला वळायलाही जागा नव्हती.')},
    {set: {sky: 'day', grade: '#e0e2d4', L: [R(24, 420, 160, .05), {k: 'massif', x: 800, y: 700, w: 1500, h: 360, p: .35, seed: 17, col: '#2a3a26'}, {k: 'crowd', n: 16, x0: 120, x1: 1480, y: 342, dy: 0, s: .2, p: .35, look: 'maval', col: '#141a12', seed: 11, poses: ['raise', 'hand', 'stand'], items: ['spear', 'sword', 'flag']},
      {k: 'ground', y: 800, p: .7, amp: 8, seed: 6, grass: 0, col: '#4a4a30'}, {k: 'crowd', n: 14, x0: 200, x1: 1400, y: 820, dy: 30, s: .55, p: .75, look: 'mughal', col: '#262220', seed: 12, poses: ['recoil', 'look', 'guard']}]},
      cam: [800, 520, 1.12, 800, 440, 1.0], sfx: [[.15, 'conch'], [.55, 'conch']], mood: 'battle',
      line: T('Then the hills came alive. The Mavals sealed both ends of the pass and struck from the forest.',
        'तभी पहाड़ जाग उठे। मावलों ने दर्रे के दोनों छोर बंद कर दिए और जंगल से वार किया।',
        'तेवढ्यात डोंगर जागे झाले. मावळ्यांनी खिंडीची दोन्ही टोके बंद केली आणि जंगलातून हल्ला चढवला.')},
    {set: {sky: 'day', grade: '#f0e6d6', L: [...hills({s: 21}), {k: 'trees', n: 60, x0: -600, x1: 2200, y: 640, sz: 60, p: .5, col: '#2c4428', seed: 3, fillTop: 0}, {k: 'ground', y: 800, p: .9, amp: 6, seed: 9, col: '#5a5a38'}]},
      actors: [{animal: 'horse', x: 1010, y: 826, s: 1.0, face: -1, coat: 'white', plume: 1, cloth: '#f08a1a', rider: {who: 'shivaji', pose: 'ride', item: 'sheath'}, tag: 'shivaji', tagAt: .02}, {who: 'tanaji', x: 1230, y: 818, s: 1, face: -1, item: 'spear'},
        {who: 'adil', walk: [300, 700, 0, 4], y: 840, s: 1, face: 1, item: 'white', acts: [[.45, 'bow']], frac: 1}],
      cam: [800, 540, 1.04, 820, 560, 1.1], mood: 'calm',
      line: T('Trapped and without water, the Khan surrendered on the advice of his commander Raibagan. Shivaji let them go — but their arms and baggage stayed behind.',
        'फँसे हुए और प्यासे ख़ान ने अपनी सेनानायिका रायबाघन की सलाह पर आत्मसमर्पण किया। शिवाजी ने उन्हें जाने दिया — पर उनके हथियार और सामान वहीं रह गए।',
        'कोंडीत सापडलेल्या, पाण्याविना हैराण खानाने आपल्या सेनानायिका रायबागनच्या सल्ल्याने शरणागती पत्करली. शिवाजीराजांनी त्यांना जाऊ दिले — पण त्यांची शस्त्रे आणि सामान तिथेच ठेवून.')},
    {set: {sky: 'golden', sun: [1250, 420, 400, 40], rays: 1, L: [...hills({s: 22}), M(620, .25, .3), {k: 'trees', n: 60, x0: -600, x1: 2200, y: 700, sz: 60, p: .5, col: '#1e2a18', seed: 3, fillTop: 0}, {k: 'flagpole', x: 760, y: 740, s: .9, p: .6}, {k: 'ground', y: 772, p: .69, amp: 6, seed: 5, grass: 24, col: '#7a6640'},
      {k: 'crowd', animal: 'horse', n: 6, x0: -1150, x1: -150, y: 792, dy: 14, s: .42, p: .7, v: 260, rider: true, look: 'maval', rpose: 'rideCharge', items: ['spear', 'flag', 'sword'], sil: false, cloth: '#b0262c', seed: 44}, M(760, .7, .25)]},
      cam: [800, 450, 1.08, 800, 450, 1.0], mood: 'triumph', sfx: [[.12, 'gallop']],
      line: T('In Umberkhind, the Sahyadri itself had fought for Swarajya.',
        'उंबरखिंड में स्वयं सह्याद्रि स्वराज्य के लिए लड़ा था।',
        'उंबरखिंडीत प्रत्यक्ष सह्याद्रीच स्वराज्यासाठी लढला होता.')}
  ]};

  // ===== LAL MAHAL 1663 =====
  SCENES.lalmahal = {title: T('The raid on Lal Mahal', 'लाल महल पर छापा', 'लाल महालावरील छापा'), year: '1663', mood: 'tense', shots: [
    {set: {sky: 'night', stars: 1, moon: [1300, 150, 14], L: [...hills({s: 25, dy: 60}), {k: 'city', y: 700, p: .5, lights: 20, col: '#0e0c12'}, {k: 'mansion', x: 800, y: 790, s: .9, p: .8}, {k: 'ground', y: 795, p: .9, amp: 4, seed: 2, grass: 0, col: '#141014'}]},
      actors: [{who: 'mughal', x: 640, y: 812, s: .7, face: 1, item: 'spear'}, {who: 'mughal', x: 960, y: 812, s: .7, face: -1, item: 'spear'},
        {animal: 'elephant', x: 290, y: 826, s: .5, face: 1, cloth: '#6a2a4a', paint: 0, p: .86}, {animal: 'horse', x: 1400, y: 818, s: .62, face: -1, coat: 'black', cloth: '#2e5a3a', graze: 1, p: .86}, {animal: 'horse', x: 1490, y: 826, s: .6, face: -1, coat: 'chestnut', cloth: '#2e5a3a', p: .87}],
      cam: [800, 470, 1.0, 800, 500, 1.1], cap: T('Pune · April 1663', 'पुणे · अप्रैल 1663', 'पुणे · एप्रिल 1663'),
      line: T('1663. The Mughal governor Shaista Khan had occupied Pune for three years. His camp, with its horses and elephants, filled the city — and he lived in Lal Mahal, the very house where Shivaji had grown up.',
        'सन 1663। मुग़ल सूबेदार शाइस्ता ख़ान तीन वर्षों से पुणे पर क़ाबिज़ था। उसकी छावनी के घोड़ों और हाथियों से शहर भरा था — और वह लाल महल में रह रहा था, उसी घर में जहाँ शिवाजी पले-बढ़े थे।',
        'इसवी सन 1663. मोगल सुभेदार शाहिस्तेखान तीन वर्षे पुण्यात तळ ठोकून होता. त्याच्या छावणीतील घोडे-हत्तींनी शहर गजबजले होते — आणि तो लाल महालात राहत होता, त्याच वाड्यात जिथे शिवाजीराजे लहानाचे मोठे झाले.')},
    {set: {sky: 'night', stars: .6, L: [{k: 'city', y: 640, p: .4, lights: 30, col: '#120e14'}, {k: 'ground', y: 800, p: .9, amp: 4, seed: 5, grass: 0, col: '#1a1416'}]},
      actors: [{who: 'villager', walk: [-150, 900, 0, 14], y: 820, s: .9, item: 'torch'}, {who: 'maval', walk: [-300, 750, 0, 14], y: 826, s: .9, item: 'drum'}, {who: 'villager', walk: [-450, 600, 0, 14], y: 818, s: .9, item: 'torch'},
        {who: 'shivaji', walk: [-620, 430, 0, 14], y: 830, s: .95, item: 'sheath', tag: 'shivaji', tagAt: .45}, {who: 'maval2', walk: [-780, 270, 0, 14], y: 822, s: .9, item: 'torch'}, {who: 'woman', walk: [-920, 130, 0, 14], y: 826, s: .86}],
      cam: [480, 520, 1.05, 620, 520, 1.0], sfx: [[.1, 'mood:tense']],
      line: T("On a night in Ramzan, Shivaji's men slipped into the city — some walking with a wedding procession, hidden by the music of the drums.",
        'रमज़ान की एक रात शिवाजी के लोग शहर में घुस आए — कुछ एक बारात के साथ चलते हुए, ढोल-नगाड़ों की आवाज़ में छिपे।',
        'रमजानच्या एका रात्री शिवाजीराजांची माणसे शहरात शिरली — काही एका वरातीसोबत, ढोल-ताशांच्या गजरात लपून.')},
    {set: {sky: 'night', grade: '#a89cc0', L: [{k: 'room', x: 800, y: 800, s: 1, p: .9, col: '#5a3a26', win: 1200}, {k: 'lamp', x: 1000, y: 800, s: .9, p: .92}]},
      actors: [{who: 'shivaji', walk: [-100, 640, 0, 4], y: 820, s: 1.05, item: 'sword', pose: 'guard', acts: [[4.2, 'raise']]}, {who: 'tanaji', walk: [-260, 450, .4, 4.4], y: 812, s: 1, item: 'sword', pose: 'guard'}, {who: 'maval2', walk: [-420, 280, .8, 4.8], y: 816, s: .98, item: 'sword', pose: 'guard'}],
      cam: [600, 540, 1.1, 600, 540, 1.0],
      line: T('Shivaji knew every corner of that house. Through a walled-up door near the kitchen, they broke in.',
        'शिवाजी उस घर का कोना-कोना जानते थे। रसोई के पास चुनी हुई दीवार तोड़कर वे भीतर घुस गए।',
        'त्या वाड्याचा कोपरा न् कोपरा शिवाजीराजांना ठाऊक होता. मुदपाकखान्याजवळची चिणलेली भिंत फोडून ते आत घुसले.')},
    {set: {sky: 'night', grade: '#b0a4c4', L: [{k: 'room', x: 800, y: 800, s: 1, p: .9, col: '#5a3a26', win: 1150}, {k: 'lamp', x: 380, y: 800, s: .9, p: .92}]},
      actors: [{who: 'shaista', walk: [880, 1080, 0, 2.4], y: 810, s: 1, face: 1, pose: 'recoil', acts: [[2.4, 'hand'], [3.1, 'recoil']], tag: 'shaista', tagAt: .02}, {who: 'shivaji', walk: [520, 760, 0, 2.4], y: 822, s: 1.05, face: 1, item: 'sword', pose: 'guard', acts: [[2.4, 'raise'], [3.1, 'strike']]}],
      cam: [780, 540, 1.15, 840, 540, 1.05], sfx: [[3.1, 'clash']], shake: [[3.1, 3.5, 8]], mood: 'battle',
      line: T("In the confusion Shaista Khan leapt for a window. Shivaji's sword struck off his fingers as he fled.",
        'अफ़रा-तफ़री में शाइस्ता ख़ान खिड़की से कूदकर भागा। भागते हुए शिवाजी की तलवार ने उसकी उँगलियाँ काट दीं।',
        'गोंधळात शाहिस्तेखानाने खिडकीतून उडी घेतली. पळताना शिवाजीराजांच्या तलवारीने त्याची बोटे छाटली.')},
    {set: {sky: 'predawn', L: [...hills({s: 26}), {k: 'massif', x: 900, y: 720, w: 400, h: 300, p: .4, seed: 15, col: '#1a1620'}, {k: 'fort', x: 715, w: 370, y: 422, s: .8, p: .4, n: 3, flag: .5, col: '#2a2430'}, {k: 'city', y: 790, p: .7, lights: 26, col: '#0e0c12'}, M(760, .8, .3)]},
      cam: [800, 440, 1.0, 860, 420, 1.08], mood: 'calm',
      line: T("Before dawn the raiders were gone, back to Sinhagad. The empire's governor had been humbled in the heart of his own camp.",
        'भोर से पहले छापामार सिंहगड लौट चुके थे। साम्राज्य का सूबेदार अपनी ही छावनी के बीच अपमानित हो चुका था।',
        'पहाटेपूर्वी छापा घालणारे सिंहगडावर परतले होते. साम्राज्याचा सुभेदार आपल्याच छावणीच्या मधोमध नामोहरम झाला होता.')}
  ]};

  // ===== PURANDAR 1665 =====
  SCENES.purandar = {title: T('The Treaty of Purandar', 'पुरंदर की संधि', 'पुरंदरचा तह'), year: '1665', mood: 'tense', shots: [
    {set: {sky: 'dusk', clouds: 1, L: [...hills({s: 30, dy: 40}), {k: 'massif', x: 820, y: 740, w: 440, h: 330, p: .4, seed: 11, col: '#24161c'}, {k: 'fort', x: 610, w: 420, y: 412, s: .9, p: .4, n: 4, flag: .4, col: '#3a2a2a'}, {k: 'cannon', x: 300, y: 700, p: .5, per: 1.9, n: 3, at: .5},
      {k: 'camps', n: 40, x0: -200, x1: 1800, y: 760, dy: 80, p: .6, seed: 8, tents: 50, tentCol: '#2a1e1e'}, M(740, .6, .3),
      {k: 'crowd', animal: 'elephant', n: 4, x0: -150, x1: 1500, y: 776, dy: 8, s: .2, p: .62, v: 9, howdah: true, rideWho: 'noble', col: '#1a1014', seed: 51},
      {k: 'crowd', animal: 'horse', n: 8, x0: -200, x1: 1600, y: 792, dy: 10, s: .22, p: .63, v: 9, rider: true, look: 'mughal', items: ['spear', 'flag'], col: '#1a1014', seed: 52}]},
      cam: [800, 460, 1.0, 800, 440, 1.06], sfx: [[1, 'boom'], [2.9, 'boom'], [4.8, 'boom'], [6, 'trumpet']], cap: T('Purandar · 1665', 'पुरंदर · 1665', 'पुरंदर · 1665'),
      line: T('1665. Aurangzeb sent Mirza Raja Jai Singh with an immense army of cavalry, artillery and elephants. Purandar was besieged, and its brave commander Murarbaji Deshpande fell defending it.',
        'सन 1665। औरंगज़ेब ने मिर्ज़ा राजा जयसिंह को घुड़सवारों, तोपख़ाने और हाथियों की विशाल सेना के साथ भेजा। पुरंदर घेर लिया गया, और उसके वीर किलेदार मुरारबाजी देशपांडे उसकी रक्षा करते हुए वीरगति को प्राप्त हुए।',
        'इसवी सन 1665. औरंगजेबाने मिर्झाराजे जयसिंहांना घोडदळ, तोफखाना आणि हत्तींच्या प्रचंड सैन्यासह पाठवले. पुरंदरला वेढा पडला, आणि त्याचे शूर किल्लेदार मुरारबाजी देशपांडे तो लढवताना धारातीर्थी पडले.')},
    {set: {sky: 'dusk', L: [...hills({s: 31}), {k: 'ground', y: 760, p: .7, amp: 6, seed: 4, grass: 0}, {k: 'tent', x: 1250, y: 770, s: .55, p: .7}, {k: 'ground', y: 830, p: .95, amp: 6, seed: 5}]},
      actors: [{who: 'shivaji', walk: [200, 820, 0, 10], y: 850, s: 1, item: 'sheath', tag: 'shivaji', tagAt: .1}, {who: 'maval', walk: [40, 660, .2, 10.2], y: 840, s: .95, item: 'spear'}],
      cam: [500, 500, 1.06, 760, 500, 1.0],
      line: T('To save his people from ruin, Shivaji went himself to the Mughal camp to negotiate.',
        'अपनी प्रजा को विनाश से बचाने के लिए शिवाजी स्वयं संधि की बात करने मुग़ल छावनी में गए।',
        'आपल्या रयतेला विनाशापासून वाचवण्यासाठी शिवाजीराजे स्वतः तह करायला मोगल छावणीत गेले.')},
    {set: {sky: 'hall', grade: '#f4dcc4', L: [{k: 'tent', x: 800, y: 820, s: 1.25, p: .85}, {k: 'lamp', x: 380, y: 820, s: .9, p: .9}]},
      actors: [{who: 'jaisingh', x: 640, y: 830, s: 1, face: 1, item: 'scroll', pose: 'point', acts: [[.5, 'stand']], frac: 1, tag: 'jaisingh', tagAt: .05}, {who: 'shivaji', x: 960, y: 834, s: 1.02, face: -1, pose: 'stand', acts: [[.55, 'bow']], frac: 1}],
      cam: [800, 560, 1.0, 800, 570, 1.12],
      line: T('By the Treaty of Purandar he gave up twenty-three forts and their lands, keeping only twelve.',
        'पुरंदर की संधि में उन्होंने तेईस किले और उनकी ज़मीनें सौंप दीं, और केवल बारह अपने पास रखे।',
        'पुरंदरच्या तहात त्यांनी तेवीस किल्ले आणि त्यांचा मुलूख देऊन टाकला, आणि फक्त बारा किल्ले आपल्याकडे ठेवले.')},
    {set: {sky: 'dusk', L: [...hills({s: 32}), M(620, .25, .35), {k: 'fort', x: -300, w: 2200, s: 2.2, p: .9, y: 840, n: 4, col: '#3a2a2a'}]},
      actors: [{who: 'shivaji', x: 760, y: 728, s: 1.05, face: 1, pose: 'stand', item: 'sheath', acts: [[.5, 'bow']], frac: 1}],
      cam: [780, 480, 1.0, 780, 500, 1.12], mood: 'calm',
      line: T('It was a bitter day. But Swarajya was not lost — it was only waiting for its moment.',
        'वह कड़वा दिन था। पर स्वराज्य खोया नहीं था — वह बस अपने समय की प्रतीक्षा कर रहा था।',
        'तो कटू दिवस होता. पण स्वराज्य हरवले नव्हते — ते फक्त योग्य वेळेची वाट पाहत होते.')}
  ]};

  // ===== AGRA 1666 =====
  SCENES.agra = {title: T('Escape from Agra', 'आगरा से मुक्ति', 'आग्र्याहून सुटका'), year: '1666', mood: 'tense', shots: [
    {set: {sky: 'day', grade: '#fff0dc', clouds: 1, L: [...hills({s: 33, dy: 80}), M(640, .25, .3), {k: 'fort', x: -300, w: 2200, y: 700, s: 2.3, p: .6, n: 5, gate: .64, flag: .64, flagCol: '#2e6a3a', col: '#a8503a'}, {k: 'ground', y: 772, p: .8, amp: 5, seed: 6, grass: 0, col: '#9a7a56'}]},
      actors: [{animal: 'horse', walk: [720, 1320, 0, 14], y: 806, s: .74, coat: 'grey', cloth: '#2e6a3a', rider: {who: 'mughal', pose: 'ride', item: 'spear'}, p: .86},
        {animal: 'elephant', walk: [300, 900, 0, 14], y: 790, s: .5, howdah: 'mughal', cloth: '#6a2a4a', rider: {who: 'noble', pose: 'sit'}, mahout: 'adil', p: .82},
        {animal: 'horse', walk: [-200, 400, 0, 14], y: 830, s: .84, coat: 'white', plume: 1, rider: {who: 'shivaji', pose: 'ride', item: 'sheath'}, tag: 'shivaji', tagAt: .35, p: .95},
        {animal: 'horse', walk: [-460, 140, 0, 14], y: 822, s: .78, coat: 'chestnut', rider: {who: 'sambhaji', pose: 'ride'}, tag: 'sambhaji', tagAt: .5, p: .93}],
      cam: [460, 500, 1.06, 640, 480, 1.0], cap: T('Agra · May 1666', 'आगरा · मई 1666', 'आग्रा · मे 1666'), sfx: [[.05, 'hooves']],
      line: T("1666. Shivaji came to Agra, the glittering capital of the Mughal empire, to attend Aurangzeb's court on the emperor's birthday.",
        'सन 1666। बादशाह के जन्मदिन पर औरंगज़ेब के दरबार में उपस्थित होने शिवाजी मुग़ल साम्राज्य की चमचमाती राजधानी आगरा पहुँचे।',
        'इसवी सन 1666. बादशहाच्या वाढदिवशी औरंगजेबाच्या दरबारात हजर राहण्यासाठी शिवाजीराजे मोगल साम्राज्याची झगमगती राजधानी आग्रा येथे पोहोचले.')},
    {set: {sky: 'hall', L: [{k: 'hall', x: 800, y: 790, s: 1, p: .7}, {k: 'crowd', n: 12, x0: 100, x1: 1500, y: 800, dy: 10, s: .62, p: .78, look: 'court', sil: false, poses: ['stand', 'bow'], items: ['sheath'], seed: 4}]},
      actors: [{who: 'aurangzeb', x: 800, y: 446, s: .55, face: 1, pose: 'sit', p: .7, tag: 'aurangzeb', tagAt: .2, noShadow: 1}],
      cam: [800, 420, 1.12, 800, 470, 1.0],
      line: T('In the great hall of audience, the emperor sat high above his assembled nobles.',
        'दीवान-ए-आम के विशाल दरबार में बादशाह अपने सरदारों से ऊँचे आसन पर विराजमान था।',
        'दिवाण-ए-आमच्या भव्य दरबारात बादशहा जमलेल्या सरदारांपेक्षा उंच आसनावर बसला होता.')},
    {set: {sky: 'hall', L: [{k: 'hall', x: 800, y: 790, s: 1, p: .7}, {k: 'crowd', n: 8, x0: 200, x1: 1400, y: 800, dy: 10, s: .78, p: .9, look: 'court', sil: false, items: ['sheath'], seed: 6, face: 1}]},
      actors: [{who: 'aurangzeb', x: 800, y: 446, s: .55, face: 1, pose: 'sit', p: .7, noShadow: 1}, {who: 'shivaji', x: 900, y: 860, s: 1.1, face: 1, pose: 'stand', acts: [[.35, 'point'], [.62, 'turn']], frac: 1, item: 'sheath'}, {who: 'sambhaji', x: 1050, y: 870, s: 1, face: 1, acts: [[.62, 'turn']], frac: 1}],
      cam: [880, 560, 1.15, 880, 540, 1.05], sfx: [[.62, 'mood:tense']],
      line: T('He was made to stand behind lesser nobles. Insulted before the whole court, Shivaji protested openly and turned away.',
        'उन्हें कम दर्जे के सरदारों के पीछे खड़ा कर दिया गया। भरे दरबार में अपमानित शिवाजी ने खुला विरोध किया और मुँह फेर लिया।',
        'त्यांना कमी दर्जाच्या सरदारांच्या मागे उभे केले गेले. भर दरबारात झालेल्या अपमानाने संतापून शिवाजीराजांनी उघड निषेध केला आणि पाठ फिरवली.')},
    {set: {sky: 'night', grade: '#a09cb8', L: [{k: 'room', x: 800, y: 800, s: 1, p: .9, col: '#5a4030', win: 820}, {k: 'lamp', x: 1150, y: 800, s: .9, p: .92}]},
      actors: [{who: 'shivaji', x: 600, y: 820, s: 1.05, face: 1, pose: 'stand', acts: [[.4, 'bow']], frac: 1, snap: 2}, {who: 'mughal', x: 1380, y: 820, s: 1.0, face: -1, item: 'spear'}, {who: 'mughal', x: 210, y: 820, s: 1.0, face: 1, item: 'spear'}],
      cam: [800, 540, 1.0, 700, 540, 1.1],
      line: T('He was placed under house arrest, surrounded by guards, a thousand miles from home.',
        'उन्हें नज़रबंद कर दिया गया — चारों ओर पहरेदार, और घर हज़ार कोस दूर।',
        'त्यांना नजरकैदेत ठेवले गेले — भोवती पहारेकरी, आणि घर शेकडो कोस दूर.')},
    {set: {sky: 'night', grade: '#9a90a8', L: [{k: 'room', x: 800, y: 800, s: 1, p: .9, col: '#4a3428', win: 1300, bed: 400}, {k: 'baskets', walk: [700, 1500, 3, 14], y: 820, s: 1, p: .95}, {k: 'sheet', x0: 250, x1: 520, y: 676, h: 34, p: 1.01}]},
      actors: [{who: 'hiroji', x: 520, y: 690, s: .95, face: 1, lie: 1, tag: 'hiroji', tagAt: .55, noShadow: 1}, {who: 'maval', walk: [610, 1410, 3, 14], y: 822, s: 1, pose: 'carry'}, {who: 'maval2', walk: [790, 1590, 3, 14], y: 822, s: 1, pose: 'carry'}],
      cam: [700, 540, 1.05, 820, 540, 1.0],
      line: T('Feigning illness, he sent out great baskets of sweets as offerings. One evening Shivaji and young Sambhaji left hidden inside them, while the loyal Hiroji Farzand lay in his bed, wearing his ring.',
        'बीमारी का बहाना कर वे दान के लिए मिठाई के बड़े-बड़े पिटारे बाहर भेजते रहे। एक शाम शिवाजी और बालक संभाजी उन्हीं में छिपकर निकल गए, और स्वामिभक्त हिरोजी फ़र्ज़ंद उनकी अँगूठी पहनकर उनके पलंग पर लेटे रहे।',
        'आजारपणाचे सोंग करून ते दानासाठी मिठाईचे मोठे पेटारे बाहेर पाठवत राहिले. एका सायंकाळी शिवाजीराजे आणि बाल संभाजी त्याच पेटाऱ्यांत लपून निसटले, आणि स्वामिनिष्ठ हिरोजी फर्जंद त्यांची अंगठी घालून त्यांच्या पलंगावर झोपून राहिले.')},
    {set: {sky: 'night', stars: 1, moon: [1200, 170, 20], L: [...hills({s: 34, dy: 60}), M(660, .3, .3), {k: 'ground', y: 704, p: .45, amp: 5, seed: 12, grass: 0, col: '#141c2c'},
      {k: 'crowd', animal: 'horse', n: 3, x0: 1250, x1: 1650, y: 708, dy: 4, s: .2, p: .46, v: -42, face: -1, rider: true, look: 'mughal', items: ['torch'], col: '#0c1018', seed: 31}, {k: 'ground', y: 780, p: .8, amp: 10, seed: 8}]},
      actors: [{who: 'sadhu', walk: [200, 900, 0, 12], y: 806, s: .9, item: 'spear', spear: .1, tag: 'shivaji', tagAt: .3}, {who: 'sambhaji', walk: [80, 780, 0, 12], y: 812, s: .9}],
      cam: [500, 480, 1.04, 760, 470, 1.0], mood: 'calm',
      line: T('When the trick was discovered, Mughal horsemen scoured every road — but they were long gone. Disguised as wandering ascetics, they reached Rajgad months later.',
        'जब चाल का पता चला, मुग़ल घुड़सवारों ने हर रास्ता छान मारा — पर वे बहुत दूर जा चुके थे। साधुओं के वेश में, महीनों बाद वे राजगड पहुँचे।',
        'डाव उघडकीस आला तेव्हा मोगल घोडेस्वारांनी प्रत्येक वाट पिंजून काढली — पण ते खूप दूर गेले होते. गोसाव्यांच्या वेशात, महिन्यांनंतर ते राजगडावर पोहोचले.')}
  ]};

  // ===== CORONATION 1674 =====
  SCENES.coronation = {title: T('The coronation at Raigad', 'रायगड पर राज्याभिषेक', 'रायगडावरील राज्याभिषेक'), year: '1674', mood: 'triumph', shots: [
    {set: {sky: 'dawn', skyTo: 'sunrise', sun: [1250, 560, 430, 46], rays: 1, clouds: 1, L: [...hills({s: 40, dy: 40}), M(600, .2, .35), {k: 'massif', x: 800, y: 760, w: 780, h: 320, p: .42, seed: 13, col: '#2a2026'}, {k: 'fort', x: 420, w: 760, y: 442, s: 1, p: .42, n: 6, flag: .5, col: '#4a3a36'},
      {k: 'birds', x: 100, y: 300, p: .3, v: 30, n: 9}, M(700, .6, .35)]},
      cam: [760, 440, 1.1, 780, 420, 1.0], cap: T('Raigad · 6 June 1674', 'रायगड · 6 जून 1674', 'रायगड · 6 जून 1674'),
      line: T('The sixth of June, 1674. On the fort of Raigad, thousands gathered from every corner of Swarajya.',
        '6 जून 1674। रायगड किले पर स्वराज्य के कोने-कोने से हज़ारों लोग जुटे।',
        '6 जून 1674. रायगड किल्ल्यावर स्वराज्याच्या कानाकोपऱ्यातून हजारो लोक जमले.')},
    {set: {sky: 'golden', grade: '#fff0dc', L: [...hills({s: 41}), {k: 'fort', x: -300, w: 2200, s: 2, p: .6, y: 700, n: 5, col: '#6a5446'}, {k: 'ground', y: 820, p: .9, amp: 4, seed: 2, grass: 0, col: '#6a4a36'}, {k: 'fire', x: 800, y: 822, s: 1, p: .91, kund: 1}]},
      actors: [{who: 'priest', x: 600, y: 836, s: 1.0, face: 1, pose: 'floor', tag: 'gagabhatt', tagAt: .1}, {who: 'priest2', x: 1000, y: 836, s: .96, face: -1, pose: 'floor'}, {who: 'priest2', x: 460, y: 820, s: .9, face: 1, pose: 'pray'}, {who: 'priest2', x: 1150, y: 820, s: .9, face: -1, pose: 'pray'}],
      cam: [800, 560, 1.12, 800, 540, 1.0], sfx: [[.2, 'bell'], [.6, 'bell']],
      line: T('The great scholar Gaga Bhatt of Varanasi conducted the ancient Vedic rites of consecration.',
        'वाराणसी के महान विद्वान गागा भट्ट ने प्राचीन वैदिक विधि से अभिषेक संपन्न कराया।',
        'वाराणसीचे थोर विद्वान गागाभट्ट यांनी प्राचीन वैदिक विधीने राज्याभिषेक संपन्न केला.')},
    {set: {sky: 'golden', grade: '#fff2e0', L: [...hills({s: 42}), {k: 'fort', x: -300, w: 2200, s: 2, p: .55, y: 680, n: 5, col: '#6a5446'}, {k: 'ground', y: 800, p: .8, amp: 4, seed: 3, grass: 0, col: '#6a4a36'}, {k: 'throne', x: 800, y: 800, s: 1.2, p: .85},
      {k: 'crowd', n: 16, x0: -200, x1: 1800, y: 900, dy: 20, s: .75, p: 1.1, look: 'people', sil: true, col: '#1e1410', poses: ['hand', 'raise', 'pray', 'stand'], items: ['flag', 'spear', null, null], seed: 7}]},
      actors: [{who: 'shivajiKing', x: 800, y: 688, s: 1.0, face: 1, pose: 'sitSword', item: 'sword', p: .86, tag: 'shivaji', tagAt: .5}],
      cam: [800, 470, 1.18, 800, 480, 1.0], sfx: [[.45, 'conch'], [.55, 'cheer']],
      line: T('Shivaji ascended the throne and was crowned Chhatrapati — sovereign of Hindavi Swarajya.',
        'शिवाजी सिंहासन पर आरूढ़ हुए और छत्रपति के रूप में उनका राज्याभिषेक हुआ — हिंदवी स्वराज्य के सार्वभौम।',
        'शिवाजीराजे सिंहासनावर आरूढ झाले आणि छत्रपती म्हणून त्यांचा राज्याभिषेक झाला — हिंदवी स्वराज्याचे सार्वभौम.')},
    {set: {sky: 'golden', grade: '#fff2e2', L: [...hills({s: 44}), {k: 'fort', x: -300, w: 2200, s: 2, p: .6, y: 700, n: 5, col: '#6a5446', flag: .3}, {k: 'ground', y: 820, p: .9, amp: 4, seed: 2, grass: 0, col: '#6a4a36'},
      {k: 'crowd', animal: 'horse', n: 4, x0: 640, x1: 1180, y: 832, dy: 8, s: .6, p: .92, v: 40, rider: true, look: 'maval', items: ['flag', 'spear', 'flag'], sil: false, coats: ['white', 'bay', 'chestnut', 'black'], seed: 41},
      {k: 'petals', n: 46, p: 1.05},
      {k: 'crowd', n: 16, x0: -200, x1: 1800, y: 935, dy: 20, s: .72, p: 1.12, look: 'people', sil: true, col: '#1e1410', poses: ['hand', 'raise', 'pray', 'hand'], items: ['flag', null, null], seed: 9}]},
      actors: [{animal: 'elephant', walk: [150, 860, 0, 14], y: 850, s: .6, howdah: 'gold', cloth: '#b0242a', mahout: 'maval', rider: {who: 'shivajiKing', pose: 'sitWave'}, tag: 'shivaji', tagAt: .35, acts: [[.12, 'trumpet'], [.26, 'walk']], frac: 1, p: .95}],
      cam: [600, 500, 1.08, 800, 480, 1.0], sfx: [[.08, 'cheer'], [.2, 'hooves'], [.6, 'cheer']], mood: 'triumph',
      line: T('Then the Chhatrapati rode in procession through Raigad on a decorated elephant, with cavalry, banners and cheering crowds.',
        'फिर छत्रपति सजे हुए हाथी पर बैठकर घुड़सवारों, ध्वजों और जय-जयकार करती भीड़ के साथ रायगड में शोभायात्रा में निकले।',
        'मग छत्रपती सजवलेल्या हत्तीवरून घोडदळ, ध्वज आणि जयजयकार करणाऱ्या जनसमुदायासह रायगडावर मिरवणुकीने निघाले.')},
    {set: {sky: 'golden', grade: '#fff0dc', L: [...hills({s: 43}), {k: 'fort', x: -300, w: 2200, s: 2, p: .6, y: 700, n: 5, col: '#6a5446'}, {k: 'ground', y: 820, p: .9, amp: 4, seed: 2, grass: 0, col: '#6a4a36'}]},
      actors: [{who: 'jijabaiOld', x: 760, y: 850, s: 1.1, face: 1, pose: 'pray', acts: [[.55, 'tell']], frac: 1, snap: 2, tag: 'jijabai', tagAt: .05}, {who: 'woman', x: 560, y: 836, s: .95, face: 1, pose: 'stand'}, {who: 'villager', x: 1100, y: 800, s: .8, face: -1, pose: 'pray', sil: 1, silC: '#3a2a22'}, {who: 'maval', x: 1250, y: 806, s: .82, face: -1, item: 'spear', sil: 1, silC: '#3a2a22'}],
      cam: [760, 560, 1.06, 760, 600, 1.22], mood: 'calm',
      line: T('Jijabai, now aged, watched the dream she had nurtured come true. She passed away just twelve days later.',
        'वृद्ध हो चुकीं जीजाबाई ने अपना सँजोया सपना साकार होते देखा। केवल बारह दिन बाद उन्होंने देह त्याग दी।',
        'वृद्ध झालेल्या जिजाबाईंनी आपले जपलेले स्वप्न साकार होताना पाहिले. अवघ्या बारा दिवसांनी त्यांनी देह ठेवला.')},
    {set: {sky: 'sunrise', sun: [1250, 430, 400, 46], rays: 1, clouds: 1, L: [...hills({s: 40, dy: 40}), M(600, .2, .35), {k: 'massif', x: 800, y: 760, w: 780, h: 320, p: .42, seed: 13, col: '#3a2a2a'}, {k: 'fort', x: 420, w: 760, y: 442, s: 1, p: .42, n: 6, flag: .5, col: '#5a4a40'}, {k: 'birds', x: 300, y: 260, p: .3, v: 30, n: 9}, M(700, .6, .35)]},
      cam: [780, 420, 1.0, 780, 430, 1.06], card: {big: T('CHHATRAPATI', 'छत्रपति', 'छत्रपती'), small: T('Hindavi Swarajya · 1674', 'हिंदवी स्वराज्य · 1674', 'हिंदवी स्वराज्य · 1674'), at: .05, y: .38}, mood: 'triumph', sfx: [[.1, 'cheer']],
      line: T('The oath of Raireshwar was fulfilled. Swarajya had a king of its own.',
        'रायरेश्वर की शपथ पूरी हुई। स्वराज्य को अपना राजा मिल गया।',
        'रायरेश्वराची शपथ पूर्ण झाली. स्वराज्याला आपला राजा मिळाला.')}
  ]};

  const ORDER = ['oath', 'torna', 'afzal', 'pavankhind', 'umberkhind', 'lalmahal', 'purandar', 'agra', 'coronation'];
  // new-game hook: play the oath once for a fresh game, then the existing illustrated prologue
  function intro(then) {
    let fresh = true; try { fresh = !(state && (state.q > 0 || state.step > 0)); } catch (e) {}
    if (!fresh) { then && then(); return; }
    play('oath', then);
  }
  // the cinematic rig, for the in-world characters (56-rig.js): draw a figure or a horse into any 2D context
  function renderTo(ctx2, fn) { const oc = c, og = GRADE; c = ctx2; GRADE = '#ffffff'; RT = true; try { fn(); } finally { c = oc; GRADE = og; RT = false; _silC = null; } }
  const rig = {renderTo, figure, drawAnimal, makeActor, POSE, LOOK, GAIT, HORSE, shade};
  return {
    rig, play, has: id => !!SCENES[id], get playing() { return !!ST; }, list: () => ORDER.slice(), intro,
    stop: () => finish(), title: id => SCENES[id] ? tx(SCENES[id].title) : ''
  };
})();
