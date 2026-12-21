// Device mode: 'pc' (keyboard + mouse) or 'mobile' (touch buttons, landscape only).
// Sets <html data-device="pc|mobile">; all layout differences live in platform.css.
// Shown once after the language picker; changeable in Settings → Controls.
const DeviceMode = (() => {
  const KEY = 'rajgatha-device';
  const T = {
    title: ['How will you play?', 'आप कैसे खेलेंगे?', 'तुम्ही कसे खेळणार?'],
    pc: ['PC / Laptop', 'पीसी / लैपटॉप', 'पीसी / लॅपटॉप'],
    pcSub: ['Keyboard and mouse', 'कीबोर्ड और माउस', 'कीबोर्ड आणि माउस'],
    mobile: ['Mobile / Tablet', 'मोबाइल / टैबलेट', 'मोबाइल / टॅबलेट'],
    mobileSub: ['Touch buttons, landscape screen', 'टच बटन, आड़ी स्क्रीन', 'टच बटणे, आडवी स्क्रीन'],
    rec: ['Recommended for this device', 'इस डिवाइस के लिए सुझाया गया', 'या डिव्हाइससाठी सुचवलेले'],
    change: ['Change anytime in Settings → Controls', 'सेटिंग्स → नियंत्रण में कभी भी बदलें', 'सेटिंग्ज → नियंत्रणे मध्ये कधीही बदला'],
    rotate: ['Rotate your phone', 'अपना फ़ोन घुमाएँ', 'तुमचा फोन आडवा करा'],
    rotateSub: ['Rajgatha plays in landscape. Turn your phone sideways to continue.',
      'राजगाथा आड़ी स्क्रीन में खेला जाता है। जारी रखने के लिए फ़ोन को आड़ा करें।',
      'राजगाथा आडव्या स्क्रीनवर खेळला जातो. पुढे जाण्यासाठी फोन आडवा करा.'],
    switchPc: ['Switch to PC controls', 'पीसी नियंत्रण पर जाएँ', 'पीसी नियंत्रणे वापरा'],
  };
  const t = k => T[k][{en: 0, hi: 1, mr: 2}[typeof lang47 === 'function' ? lang47() : 'en'] || 0];
  // Inside the Android app (Capacitor) the answer is always 'mobile': never ask, never offer to switch.
  const native = !!window.Capacitor?.isNativePlatform?.();
  const touchFirst = () => matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1 && !matchMedia('(pointer:fine)').matches;
  const stored = () => { try { const m = localStorage.getItem(KEY); return m === 'pc' || m === 'mobile' ? m : null; } catch (e) { return null; } };
  const get = () => native ? 'mobile' : stored() || (touchFirst() ? 'mobile' : 'pc');
  const label = () => get() === 'mobile' ? t('mobile') : t('pc');
  const portrait = () => matchMedia('(orientation:portrait)').matches;
  const standalone = () => matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches;

  function apply(m) {
    document.documentElement.dataset.device = m;
    keys?.clear?.();
    if (typeof TouchPad !== 'undefined') TouchPad.setActive(m === 'mobile');
    checkOrientation();
  }
  function set(m) {
    try { localStorage.setItem(KEY, m); } catch (e) {}
    document.getElementById('device50')?.remove();
    apply(m);
    if (m === 'mobile') landscapeLock();
  }
  // Android Chrome can lock rotation only in fullscreen; iOS cannot lock at all (rotate screen covers it).
  function landscapeLock() {
    if (native || standalone() || !document.documentElement.requestFullscreen) return;
    document.documentElement.requestFullscreen({navigationUI: 'hide'})
      .then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  }
  function choose() {
    if (native || document.getElementById('device50')) return;
    const rec = touchFirst() ? 'mobile' : 'pc', el = document.createElement('div');
    el.id = 'device50';
    el.innerHTML = `<section><div class="langSeal47">र</div><h1>${t('title')}</h1><div class="device50-row">` +
      ['pc', 'mobile'].map(m => `<button data-device50="${m}" class="${m === rec ? 'rec50' : ''}"><span>${m === 'pc' ? '⌨' : '📱'}</span><b>${t(m)}</b><small>${t(m + 'Sub')}</small>${m === rec ? `<em>${t('rec')}</em>` : ''}</button>`).join('') +
      `</div><small>${t('change')}</small></section>`;
    document.body.append(el);
    el.querySelectorAll('[data-device50]').forEach(b => b.onclick = () => set(b.dataset.device50));
  }
  // Portrait phone in mobile mode: cover the game and pause any live fight.
  function checkOrientation() {
    let cover = document.getElementById('rotate50');
    const need = get() === 'mobile' && portrait() && !document.getElementById('language47') && !document.getElementById('device50');
    if (need && !cover) {
      cover = document.createElement('div'); cover.id = 'rotate50';
      cover.innerHTML = `<div class="phone50"></div><h1>${t('rotate')}</h1><p>${t('rotateSub')}</p><button>${t('switchPc')}</button>`;
      cover.querySelector('button').onclick = () => set('pc');
      document.body.append(cover);
      keys?.clear?.(); TouchPad?.releaseAll?.();
      if (rt40 && !rt40.paused) pauseArena40(true);
      else if (battle44) document.getElementById('withdraw44')?.click();
    } else if (!need && cover) cover.remove();
  }

  apply(get());
  addEventListener('rajgatha:language', () => { if (!stored()) choose(); checkOrientation(); });
  if (!stored() && !document.getElementById('language47')) choose();
  matchMedia('(orientation:portrait)').addEventListener('change', checkOrientation);
  addEventListener('resize', checkOrientation);
  // Re-enter fullscreen/landscape on the first touch of each session (browser tab only, not the installed app).
  addEventListener('pointerdown', function once() { if (get() === 'mobile' && stored()) landscapeLock(); removeEventListener('pointerdown', once, true); }, true);
  return {get, set, choose, label, native};
})();
