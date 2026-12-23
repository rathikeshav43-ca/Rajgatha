// In-page language + device-text audit (run by tools/playtest.py and tools/i18n-crawl.py, after the language and the
// PC/Mobile choice). Visits the main screens: the HUD, every bottom-bar/header button and up to two levels of the
// buttons inside what they open, conversations (and their topics) with people in a few regions, the saga journal,
// codex, settings and controls help, and a world fight with the drill. Returns JSON:
//   english: visible text that still has untranslated English words (only when the language is hi or mr)
//   device:  visible instructions that name the other device's controls (joystick/tap on PC; keys/mouse/click on mobile)
// Strings passed to tr47 outside the DOM pass (toasts, canvas labels) are checked too (where: 'tr47').
(async () => {
  const lang = globalThis.rajLang47 || 'en', mobile = isMobile45();
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // words that may stay in Latin script: key names (PC help), units/abbreviations, brands, roman numerals
  const ALLOW = new Set(('XP Lv HP OK AM PM JSON HTML KB MB IndexedDB English APK PWA PC GPS Android iOS Chrome Rajgatha WASD Space Enter Esc Shift Tab Ctrl Alt ' +
    'II III IV VI VII VIII IX XI XII km kg cm px fps vs').split(' '));
  const english = new Map(), device = new Map();
  const PC_WORDS = /\b(joystick|tap|taps|tapping|tapped|swipe|drag|pinch|touch controls|on-screen buttons?)\b|जॉयस्टिक|टैप|टॅप/i;
  const MOBILE_WORDS = /\b(WASD|click|clicks|clicking|mouse|keyboard|arrow keys|Esc|Space(bar)?|Shift|Enter key|press [A-Z]\b|key [A-Z]\b)\b|\([A-Z]\)|^[A-Z] · |क्लिक|माउस|माऊस|कीबोर्ड/;
  const words = t => (t.match(/[A-Za-z][A-Za-z’'-]*/g) || []).filter(w => w.length > 1 && !ALLOW.has(w) && !/^[A-Z]$/.test(w));
  let where = 'start';
  function check(t, el, src, orig) { // t: the text as shown; orig: its English source (tr47 input), the report key
    t = String(t).replace(/\s+/g, ' ').trim(); orig = orig == null ? t : String(orig).replace(/\s+/g, ' ').trim();
    if (!t) return;
    if (lang !== 'en') { const w = words(t); if (w.length && !english.has(orig)) english.set(orig, {shown: t, where: src || where, el: el ? (el.id || el.className || el.tagName).toString().slice(0, 40) : ''}); }
    const bad = mobile ? MOBILE_WORDS : PC_WORDS;
    if (bad.test(t) && !device.has(t)) device.set(t, {where: src || where});
  }
  const shown = el => el && el.getClientRects().length && (el.checkVisibility ? el.checkVisibility({opacityProperty: true, visibilityProperty: true}) : true);
  // tr47 calls that are not the DOM pass: toasts, canvas labels, prompts
  let domPass = 0;
  const tr0 = window.tr47, dom0 = window.translateDOM47;
  if (typeof tr0 === 'function') window.tr47 = v => { const r = tr0(v); if (!domPass && typeof r === 'string') check(r, null, 'tr47 · ' + where, v); return r; };
  if (typeof dom0 === 'function') window.translateDOM47 = root => { domPass++; try { return dom0(root); } finally { domPass--; } };
  function collect(w) {
    if (w) where = w;
    try { window.translateDOM47(document.body); } catch (e) {}
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      const p = n.parentElement;
      if (!p || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'OPTION', 'TITLE'].includes(p.tagName) || !n.data.trim() || !shown(p)) continue;
      let o = n.data; try { const r = oldText47.get(n); if (r && n.data === r.display) o = r.original; } catch (e) {}
      check(n.data, p, null, o);
    }
    for (const i of document.querySelectorAll('input[placeholder]')) if (shown(i) && !i.value) check(i.placeholder, i);
  }
  const SKIP = /^(close|reset|import|export|save|folder45|language47|device50|apk45|toggleCinema|sfx13|fpQuality|scene|showCinema|new|restart|cp(Load|Delete|Restore)|load|delete|wipe|quit|travel|storyTravel|fast|adventureGo|saga50:(travel|accept|go|choose|after)|buy|sell|bagUse|use|learn|equip|unequip|drop|craft|build|hire|recruit|pay|donate|give|worldZoom|worldFocus|worldFit|jump|teleport|rest|sleep|wait)/i;
  const act = el => el.dataset.action || '';
  const visibleActs = () => [...document.querySelectorAll('#overlay [data-action], #game [data-action]')].filter(shown);
  const settle = async () => { await sleep(60); };
  const closeAll = () => { for (let i = 0; i < 4 && modal; i++) { try { close(); } catch (e) {} } };
  const done = new Set();
  async function crawl(reopen, label, depth) {
    closeAll(); await reopen(); await settle(); collect(label);
    if (depth <= 0) return;
    const acts = [...new Set(visibleActs().map(act))].filter(a => a && !SKIP.test(a) && !done.has(a));
    for (const a of acts.slice(0, 30)) {
      done.add(a);
      closeAll(); await reopen(); await settle();
      const el = visibleActs().find(e => act(e) === a);
      try { el ? el.click() : handle(a); } catch (e) { continue; }
      await settle(); collect(label + ' > ' + a);
      if (depth > 1) { // one more level inside
        const inner = [...new Set(visibleActs().map(act))].filter(b => b && !SKIP.test(b) && !done.has(b)).slice(0, 12);
        for (const b of inner) { done.add(b); const e2 = visibleActs().find(e => act(e) === b); if (!e2) continue; try { e2.click(); } catch (e) { continue; } await settle(); collect(label + ' > ' + a + ' > ' + b); }
      }
    }
  }
  try {
    closeAll(); collect('HUD');
    // header and bottom-bar buttons (the screens a player opens)
    const SKIPBTN = /^(distance21|music|close|fullscreen|status)$/;
    const roots = [...document.querySelectorAll('#game button')].filter(b => shown(b) && !SKIPBTN.test(b.id) && !b.closest('#overlay') && !act(b).startsWith('scene') && !/^(⤢|♫)$/.test(b.textContent.trim()));
    for (const b of roots.slice(0, 24)) {
      const name = (b.id || b.textContent.trim()).slice(0, 24);
      await crawl(async () => { b.click(); }, 'button ' + name, 2);
    }
    for (const p of ['quests', 'inventory', 'character', 'map', 'realm', 'settings', 'journal', 'skills']) await crawl(async () => panel(p), 'panel ' + p, 2);
    for (const [k, f] of [['saga journal', () => handle('saga50:panel')], ['codex', () => window.Codex50 ? Codex50.open() : 0], ['controls help', () => showControls13(false)]]) await crawl(async () => f(), k, 1);
    // conversations in a few regions
    for (const z of ['raireshwar', 'pune', 'rajgad', 'fort']) {
      if (!ZONES[z]) continue;
      closeAll();
      try { enterRegion(z, ...ZONES[z].spawn); } catch (e) { continue; }
      await sleep(400); if (typeof syncPeople50 === 'function') syncPeople50(); collect('region ' + z);
      for (const n of (zone().npcs || []).slice(0, 10)) {
        const id = n[0], a = getActor(id); if (!a) continue;
        await crawl(async () => { state.x = a.x + 1.2; state.y = a.y; interact(id); }, `talk ${z}/${id}`, 2);
      }
    }
    // a world fight with the drill panel
    closeAll(); startEncounter('training'); await sleep(1500); collect('fight · drill');
    await sleep(1500); collect('fight · drill (later)');
  } catch (e) { english.set('AUDIT ERROR ' + e.message, {where}); }
  finally { if (tr0) window.tr47 = tr0; if (dom0) window.translateDOM47 = dom0; }
  const list = m => [...m].map(([text, v]) => ({text, ...v}));
  return JSON.stringify({lang, device: mobile ? 'mobile' : 'pc', screens: done.size, english: list(english), deviceText: list(device)});
})()
