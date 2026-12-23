// Floating touch controls for mobile mode (landscape).
// Left thumb: the existing joystick. Right thumb: an arc of action buttons.
// Every new button sends the SAME key event as the PC key, so exploration, world battles (b044/b045)
// and arena fights (b040) respond exactly as they do on a keyboard. No game logic is duplicated here.
//   Attack F (hold) · Guard G (hold) · Dodge Space · Skill K · Interact E · Weapon X · Mount H
// Skills: the big Skill button fires the active skill and is inactive until one is learned. The other skills of the
// 3-slot loadout (loadout39, runtime/480) get a small button above it; tapping one makes it active and fires it (K path).
const TouchPad = (() => {
  const held = new Set();
  const code = k => k === ' ' ? 'Space' : 'Key' + k.toUpperCase();
  const send = (key, type) => document.body.dispatchEvent(new KeyboardEvent(type, {key, code: code(key), bubbles: true, cancelable: true}));
  const press = k => { if (!held.has(k)) { held.add(k); send(k, 'keydown'); } };
  const release = k => { if (held.delete(k)) send(k, 'keyup'); };
  const releaseAll = () => [...held].forEach(release);

  // New buttons (ids end in 50). Existing #attackBtn/#interact/#mount/#weaponToggle/#gallopBtn are reused.
  const NEW = [['guard50', '⬟', 'Guard', 'g', true], ['dodge50', '↝', 'Dodge', ' ', false], ['skill50', '✦', 'Skill', 'k', false]];
  const actions = document.querySelector('.controls .actions');
  for (const [id, icon, name, key, hold] of NEW) {
    const b = document.createElement('button');
    b.id = id; b.dataset.key50 = key; b.dataset.hold50 = hold ? '1' : '';
    b.title = `${name} (${key === ' ' ? 'Space' : key.toUpperCase()})`;
    b.innerHTML = `${icon}<small>${name}</small>`;
    actions?.append(b);
  }

  // Attack becomes a hold-able F key in mobile mode (world battles use "hold F" for repeated strikes).
  const attack = document.getElementById('attackBtn');
  if (attack) { attack.dataset.key50 = 'f'; attack.dataset.hold50 = '1'; }
  const attackClick = attack?.onclick;

  function bind(b) {
    const k = b.dataset.key50, hold = b.dataset.hold50 === '1';
    b.addEventListener('pointerdown', e => {
      if (!active) return;
      e.preventDefault(); e.stopPropagation();
      if (b.classList.contains('off50')) { notify(b.dataset.why50 || 'Learn a combat skill first (Character → Skills).'); return; }
      if (b.dataset.art50) { arts39().equipped = b.dataset.art50; if (typeof save === 'function' && !loading13) save(); } try { b.setPointerCapture(e.pointerId); } catch (_) {} b.classList.add('down50');
      press(k); if (!hold) setTimeout(() => release(k), 60);
    });
    const up = () => { b.classList.remove('down50'); if (hold) release(k); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, up));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  document.querySelectorAll('[data-key50]').forEach(bind);

  let active = false;
  function setActive(on) {
    active = on;
    if (attack) attack.onclick = on ? null : attackClick; // the F key handler already calls useWeapon()
    if (!on) releaseAll();
  }

  // ---- learned skills ----
  const face = id => { const a = SKILL39[id] || {}; return `${a.icon || '✦'}<small>${a.short || (a.name || 'Skill').split(' ').at(-1)}</small>`; };
  const skillBtn = document.getElementById('skill50'), stack = document.createElement('div');
  stack.id = 'skills50'; actions?.append(stack);
  let skillSig = '';
  function refreshSkills() {
    if (typeof arts39 !== 'function' || !skillBtn) return;
    const A = arts39(), learned = loadout39(); // only equipped skills (max 3) get buttons
    const eq = A.equipped, why = id => level8() < SKILL39[id].level ? `${SKILL39[id].name} needs level ${SKILL39[id].level}.` :
      SKILL39[id].weapon && SKILL39[id].weapon !== syncGear8().slots.sword ? `${SKILL39[id].name} needs a different weapon.` : '';
    const usable = id => typeof usableArt40 === 'function' ? usableArt40(id) || (id === 'volley' && !!syncGear8().slots.bow) : true;
    const sig = learned.join() + '|' + eq + '|' + learned.map(usable).join() + '|' + state.weapon;
    if (sig === skillSig) return; skillSig = sig;
    skillBtn.classList.toggle('off50', !eq);
    skillBtn.dataset.why50 = Object.keys(A.learned).length ? 'Equip up to 3 learned skills in Character → Skills.' : 'No skill learned yet. Skill points arrive every second level (Character → Skills).';
    skillBtn.innerHTML = eq ? face(eq) : '✦<small>Skill</small>';
    skillBtn.title = eq ? `${SKILL39[eq].name} (K)` : 'Skill (K) · none learned yet';
    stack.innerHTML = '';
    for (const id of learned.filter(id => id !== eq)) {
      const b = document.createElement('button'), ok = usable(id);
      b.dataset.key50 = 'k'; b.dataset.art50 = id; b.title = SKILL39[id].name + ' · tap to switch and use';
      b.innerHTML = face(id);
      if (!ok) { b.classList.add('off50'); b.dataset.why50 = why(id) || `${SKILL39[id].name} is not usable right now.`; }
      stack.append(b); bind(b);
    }
  }

  // Guard/Dodge/Skill are dimmed outside a fight; the whole pad hides while a panel is open.
  setInterval(() => {
    if (!active) return;
    refreshSkills();
    const fight = !!(battle44 || rt40 || combat || timing || fortTiming);
    document.documentElement.classList.toggle('fight50', fight);
    document.documentElement.classList.toggle('panel50', !!modal);
    if (modal && held.size) releaseAll();
  }, 200);
  addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => document.hidden && releaseAll());

  return {setActive, releaseAll, press, release};
})();
