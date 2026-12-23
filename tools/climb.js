// In-page stair-climb flicker audit (run by tools/playtest.py). Shivaji walks each listed fort's approach stair from the
// foot to the gate inside the game's real frame loop (update/render are wrapped for the duration). Every 2nd frame the
// canvas is read (every 4th pixel): mean luminance, luminance spread, share of near-black pixels, and the mean per-pixel
// luminance change since the previous capture. Fails on:
//   - a brightness flash or pump: mean luminance changing by more than 3 (of 255) between captures;
//   - a local flash (something blinking on/off, a fade toggling): a capture whose per-pixel change is more than 2.2x the
//     climb's median (the median is the normal change from scrolling) and above 5;
//   - a blank frame (no detail: spread under 12) or a mostly black one.
// Returns a Promise of JSON {forts: {id: {frames, maxStep, pixMed, pixMax, minSpread, maxBlack}}, fails: [...]}.
(async (ids = ['torna', 'rajgad']) => {
  const res = {forts: {}, fails: []}, keep = {zone: state.zone, x: state.x, y: state.y, horse: state.horse};
  const lum = (d, i) => .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2];
  try {
    for (const id of ids) {
      const z = ZONES[id], a = z?._approach44; if (!a) { res.fails.push(id + ': no approach stair'); continue; }
      try { close(); } catch (e) {}
      enterRegion(id, ...z.spawn); try { close(); } catch (e) {}
      const pts = []; for (let t = a.len; t >= 0; t -= .05) { const p = pathPoint44(a, Math.max(0, t)); pts.push([p[0], p[1]]); }
      state.horse = false; [state.x, state.y] = pts[0]; cam.x = state.x; cam.y = state.y; path = []; keys.clear();
      await new Promise(r => setTimeout(r, 1500)); // let the ground and its neighbours settle, as on arrival
      const rows = [], oU = update, oR = render; let k = 0, f = 0, prev = null;
      await new Promise(done => {
        const stop = setTimeout(() => { update = oU; render = oR; done(); }, 30000);
        update = function (dt) { k = Math.min(pts.length - 1, k + 3.8 * dt / .05); [state.x, state.y] = pts[Math.floor(k)]; return oU.apply(this, arguments); };
        render = function () {
          const r = oR.apply(this, arguments); if (++f % 2) return r;
          const W = canvas.width, H = canvas.height, d = ctx.getImageData(0, 0, W, H).data, cur = [];
          let s = 0, s2 = 0, n = 0, black = 0, diff = 0;
          for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const l = lum(d, (y * W + x) * 4); cur.push(l); s += l; s2 += l * l; if (l < 8) black++; if (prev && n < prev.length) diff += Math.abs(l - prev[n]); n++; }
          const m = s / n; rows.push([m, Math.sqrt(Math.max(0, s2 / n - m * m)), black / n, prev && prev.length === n ? diff / n : null]); prev = cur;
          if (k >= pts.length - 1) { clearTimeout(stop); update = oU; render = oR; done(); }
          return r;
        };
      });
      let maxStep = 0; for (let i = 1; i < rows.length; i++) maxStep = Math.max(maxStep, Math.abs(rows[i][0] - rows[i - 1][0]));
      const px = rows.map(r => r[3]).filter(v => v !== null).sort((a, b) => a - b), pixMed = px[px.length >> 1] || 0, pixMax = px.at(-1) || 0;
      const minSpread = Math.min(...rows.map(r => r[1])), maxBlack = Math.max(...rows.map(r => r[2]));
      res.forts[id] = {frames: rows.length, maxStep: +maxStep.toFixed(2), pixMed: +pixMed.toFixed(2), pixMax: +pixMax.toFixed(2), minSpread: +minSpread.toFixed(1), maxBlack: +maxBlack.toFixed(3)};
      if (rows.length < 10) res.fails.push(id + ': only ' + rows.length + ' frames captured');
      if (maxStep > 3) res.fails.push(id + ': brightness jumps ' + maxStep.toFixed(2) + ' between frames');
      if (pixMax > Math.max(5, pixMed * 2.2)) res.fails.push(id + ': local flash (pixel change ' + pixMax.toFixed(1) + ' vs typical ' + pixMed.toFixed(1) + ')');
      if (minSpread < 12) res.fails.push(id + ': a blank frame (luminance spread ' + minSpread.toFixed(1) + ')');
      if (maxBlack > .25) res.fails.push(id + ': a mostly black frame (' + (maxBlack * 100).toFixed(0) + '%)');
    }
  } finally {
    state.horse = keep.horse; try { close(); enterRegion(keep.zone, keep.x, keep.y); close(); } catch (e) {}
  }
  return JSON.stringify(res);
})()
