// Floating touch controls for mobile mode (landscape).
// Left thumb: the existing joystick. Right thumb: an arc of action buttons.
// Every new button sends the SAME key event as the PC key, so exploration, world battles (b044/b045)
// and arena fights (b040) respond exactly as they do on a keyboard. No game logic is duplicated here.
//   Attack F (hold) · Guard G (hold) · Dodge Space · Skill K · Interact E · Weapon X · Mount H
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
      e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (_) {} b.classList.add('down50');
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

  // Guard/Dodge/Skill are dimmed outside a fight; the whole pad hides while a panel is open.
  setInterval(() => {
    if (!active) return;
    const fight = !!(battle44 || rt40 || combat || timing || fortTiming);
    document.documentElement.classList.toggle('fight50', fight);
    document.documentElement.classList.toggle('panel50', !!modal);
    if (modal && held.size) releaseAll();
  }, 200);
  addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => document.hidden && releaseAll());

  return {setActive, releaseAll, press, release};
})();
