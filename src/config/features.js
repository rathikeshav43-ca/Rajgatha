// Feature switches. Runs first, so every later file can read FEATURES.
// firstPerson: the first-person (FPV) view. Off for now: elevation and visual errors (Dec 2026).
//   All FPV code stays in place (runtime/040, 190, 560 …). To bring it back, set this to true and run `npm test`.
const FEATURES = {firstPerson: false};
document.documentElement.classList.toggle('no-first-person', !FEATURES.firstPerson);

// Device-specific text. Write help as 'PC text || mobile text'; dv45() returns the half for the current device.
// The device comes from the PC/Mobile choice (platform/20-device.js); before it is made, the pointer type decides.
function isMobile45() { const d = document.documentElement.dataset.device; return d ? d === 'mobile' : matchMedia('(pointer:coarse)').matches; }
function dv45(s) { if (typeof s !== 'string' || !s.includes('||')) return s; const [pc, m] = s.split('||'); return (isMobile45() ? m : pc).trim(); }
