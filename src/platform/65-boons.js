// Blessings and boons: timed bonuses from temples (darshan), festivals, companions and feats.
// One shared API so every system adds bonuses the same way and they all save, expire and show on the HUD.
//   Boons50.add(id, {name, icon, src, days, mods})   replaces an active boon with the same id
//   Boons50.mod(key) → summed bonus of active boons for: dmg (fraction, .1 = +10% damage), def (flat defence),
//                       regen (HP per in-game hour), stam (stamina per in-game hour), xp (fraction of XP gained),
//                       crit (fraction added to critical chance), coin (fraction added to coin rewards, informational)
//   Boons50.active() → [{id,name,icon,src,until,mods}]     Boons50.has(id)     Boons50.remove(id)
// Effects: damage8 (runtime/130) and defense8 (runtime/480) read dmg/def; focus8 reads crit (runtime/480);
// regen/stam/xp are applied here from the game clock. Saved as state.boons050, cleaned by cleanBoons50 (validate13).
const BOON_KEYS50 = ['dmg', 'def', 'regen', 'stam', 'xp', 'crit', 'coin'];
const nowDay50 = () => (state?.days || 0) + (state?.minute || 0) / 1440;
function cleanBoons50(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 24).filter(b => b && typeof b.id === 'string' && Number.isFinite(b.until)).map(b => ({
    id: b.id.slice(0, 40), name: String(b.name || b.id).slice(0, 60), icon: String(b.icon || '✦').slice(0, 4), src: String(b.src || '').slice(0, 60),
    until: b.until, mods: Object.fromEntries(BOON_KEYS50.filter(k => Number.isFinite(b.mods?.[k])).map(k => [k, Math.max(-1, Math.min(50, b.mods[k]))]))
  }));
}
const Boons50 = {
  list() { return state.boons050 = Array.isArray(state.boons050) ? state.boons050 : []; },
  active() { const t = nowDay50(); return this.list().filter(b => b.until > t); },
  has(id) { return this.active().some(b => b.id === id); },
  add(id, {name, icon = '✦', src = '', days = 1, mods = {}} = {}) {
    const l = this.list().filter(b => b.id !== id);
    l.push({id, name: name || id, icon, src, until: nowDay50() + days, mods: {...mods}});
    state.boons050 = cleanBoons50(l); if (typeof save === 'function') save(); paintBoons50(true);
  },
  remove(id) { state.boons050 = this.list().filter(b => b.id !== id); paintBoons50(true); },
  mod(key) { if (typeof state === 'undefined' || !state) return 0; let s = 0; for (const b of this.active()) s += b.mods[key] || 0; return s; }
};
// ---- clock-driven effects ----
let boonClock50 = null, boonXp50 = null, boonRef50 = null;
function tickBoons50() {
  if (typeof state === 'undefined' || !state || loading13) return;
  if (boonRef50 !== state) { boonRef50 = state; boonClock50 = nowDay50(); boonXp50 = state.xp; }
  const t = nowDay50(), hours = Math.max(0, Math.min(6, (t - boonClock50) * 24)); boonClock50 = t;
  if (hours > 0 && !combat) {
    const r = Boons50.mod('regen'), s = Boons50.mod('stam');
    if (r) state.hp = Math.min(100, state.hp + r * hours);
    if (s) state.stamina = Math.min(100, state.stamina + s * hours);
  }
  const gained = state.xp - boonXp50, x = Boons50.mod('xp');
  if (gained > 0 && x > 0) state.xp += Math.round(gained * x);
  boonXp50 = state.xp;
  const before = Boons50.list().length; state.boons050 = Boons50.list().filter(b => b.until > t - 1); // keep expired a day for the HUD fade
  paintBoons50(before !== state.boons050.length);
}
// ---- HUD: small icons under the profile ----
const boonBar50 = document.createElement('div'); boonBar50.id = 'boons50';
document.querySelector('#game .status')?.append(boonBar50);
let boonSig50 = '';
function paintBoons50(force) {
  const a = Boons50.active(), sig = a.map(b => b.id + Math.ceil((b.until - nowDay50()) * 24)).join();
  if (!force && sig === boonSig50) return; boonSig50 = sig;
  boonBar50.innerHTML = a.map(b => { const h = Math.max(0, (b.until - nowDay50()) * 24); const fx = Object.entries(b.mods).map(([k, v]) => boonText50(k, v)).join(', ');
    return `<span title="${esc(b.name)}${b.src ? ' · ' + esc(b.src) : ''} · ${fx} · ${h >= 24 ? Math.ceil(h / 24) + ' days' : Math.ceil(h) + ' h'} left">${esc(b.icon)}</span>`; }).join('');
  boonBar50.hidden = !a.length;
}
function boonText50(k, v) {
  return k === 'dmg' ? `+${Math.round(v * 100)}% damage` : k === 'def' ? `+${v} defence` : k === 'regen' ? `+${v} health/hour` : k === 'stam' ? `+${v} stamina/hour` :
    k === 'xp' ? `+${Math.round(v * 100)}% XP` : k === 'crit' ? `+${Math.round(v * 100)}% critical` : `+${Math.round(v * 100)}% coins`;
}
boonBar50.addEventListener('click', e => { e.stopPropagation(); if (modal || combat || busy) return; const a = Boons50.active();
  open(`<div class="tag">Blessings & boons</div><h1>Active blessings</h1>${a.map(b => `<div class="saga50-row"><div><b>${esc(b.icon + ' ' + b.name)}</b><small>${esc(b.src)} · ${Object.entries(b.mods).map(([k, v]) => boonText50(k, v)).join(' · ')}</small></div><span>${Math.max(0, Math.ceil((b.until - nowDay50()) * 24))} h</span></div>`).join('') || '<p>No blessings. Visit a temple for darshan, or celebrate a festival.</p>'}${btn('Close', '', 'close')}`); });
setInterval(() => { try { tickBoons50(); } catch (e) { console.warn('boons50', e); } }, 1000);
