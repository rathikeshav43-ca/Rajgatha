// Theme pass for dialog contents. Dozens of legacy builds paint panel cards with hard-coded dark greens.
// Whenever a dialog's content changes, convert any dark-green background (plain or gradient) to the same-lightness
// maroon. Static HUD colours live in platform/theme.css. Stamina bars stay green on purpose (green = stamina).
const Theme45 = (() => {
  const HUE = 8 / 360, SKIP = '.sp, .sp *, #battleSp40, canvas, svg, svg *';
  function hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1));
    const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [((h * 60) + 360) % 360, s, l];
  }
  function rgb(h, s, l) {
    const k = n => (n + h * 12) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return [f(0), f(8), f(4)].map(v => Math.round(v * 255));
  }
  // dark-to-mid greens and teal-greens only; leaves gold, red, blue and light colours alone
  const swap = (r, g, b) => { const [h, s, l] = hsl(+r, +g, +b); if (h < 70 || h > 200 || l > .5 || s < .04) return null;
    return rgb(HUE, Math.min(.62, s + .18), l * 1.04); };
  const re = /rgba?\((\d+),\s*(\d+),\s*(\d+)(,\s*[\d.]+)?\)/g;
  const recolour = css => { let hit = false; const out = css.replace(re, (m, r, g, b, a) => { const c = swap(r, g, b); if (!c) return m; hit = true;
    return a ? `rgba(${c.join(',')}${a})` : `rgb(${c.join(',')})`; }); return hit ? out : null; };
  function tint(root) {
    if (!root) return;
    for (const el of root.querySelectorAll('*')) {
      if (el.matches(SKIP) || el.dataset.theme45) continue;
      const s = getComputedStyle(el), bg = recolour(s.backgroundColor), im = s.backgroundImage !== 'none' && recolour(s.backgroundImage), bd = recolour(s.borderTopColor);
      if (bg) el.style.setProperty('background-color', bg, 'important');
      if (im) el.style.setProperty('background-image', im, 'important');
      if (bd) el.style.setProperty('border-color', bd, 'important');
      el.dataset.theme45 = '1';
    }
  }
  let queued = false;
  const run = () => { queued = false; tint(document.getElementById('overlay')); tint(document.getElementById('battle40')); };
  const obs = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(run); } });
  for (const id of ['overlay', 'battle40']) { const el = document.getElementById(id); if (el) obs.observe(el, {subtree: true, childList: true}); }
  run();
  return {tint, run};
})();
