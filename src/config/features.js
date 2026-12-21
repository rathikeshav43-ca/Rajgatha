// Feature switches. Runs first, so every later file can read FEATURES.
// firstPerson: the first-person (FPV) view. Off for now: elevation and visual errors (Dec 2026).
//   All FPV code stays in place (runtime/040, 190, 560 …). To bring it back, set this to true and run `npm test`.
const FEATURES = {firstPerson: false};
document.documentElement.classList.toggle('no-first-person', !FEATURES.firstPerson);
