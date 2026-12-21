# Rajgatha: The Rise of Swarajya

A historical role-playing game set in the Maratha country. It runs in any modern browser and installs on Android
as an app. The whole game builds into one HTML file.

## Play
- **Browser:** open `dist/index.html`, or the GitHub Pages link once deployed.
- **PC:** keyboard and mouse. WASD/arrows move · E interact · F attack · G guard · Space dodge · K skill ·
  X weapon · H mount · V view · Z camera · 1–4 belt · C character · M map · Esc close.
- **Mobile:** the game asks *PC or Mobile* after the language. Mobile plays in landscape with a joystick (left
  thumb) and action buttons (right thumb). Change it anytime in Settings → Controls.

## World
Landforms follow the real geography of the Deccan: Konkan deltas and dense coastal forest, Sahyadri passes and shola ridges, Maval valleys, dry Deccan and Karnatak scrub. Nine rivers run continuously from spring ponds to the sea, to another river or to a lake, with bridges where roads cross. Trees, rocks, wells, carts and cannons are solid; you stay visible as a silhouette behind them.

## Saves
Progress autosaves in the browser. It is also written to a folder automatically:
- **Android app:** `Documents/Rajgatha/rajgatha-save.json`, no setup. The folder survives uninstalling, and the app offers to restore it.
- **Chrome / Edge on PC:** Settings → *Save folder* → pick a folder once. Browsers ask to allow it once per session.
- **Other browsers:** no folder access exists; use More → Saved games → Export for a backup file.

## Install on Android
**APK (recommended):** [Download Rajgatha.apk](https://github.com/rathikeshav43-ca/Rajgatha/releases/latest/download/Rajgatha.apk)
(built automatically by `.github/workflows/android.yml` on every push; plays offline, in landscape). On the phone,
open the file and allow "install from this source". Android browsers also show this link in Settings.

**Or as a web app:**
1. Push this repo to GitHub, then go to **Settings → Pages → Source: GitHub Actions**. Every push to `main` builds
   and publishes the game (`.github/workflows/deploy.yml`).
2. On the phone, open the Pages link in Chrome → menu → **Install app**. It opens fullscreen, landscape, and
   works offline.
3. For a Play Store APK/AAB, put the Pages link into PWABuilder (pwabuilder.com → Android). It wraps the same
   game as a Trusted Web Activity; nothing in this repo changes.

## Develop
Requires Node 18+ (no npm packages needed).
```
node build.mjs        # → dist/index.html (+ manifest, service worker, icons)
npm run symbols       # refresh docs/SYMBOLS.md and docs/FILES.md
npm test              # build + headless playtest (needs Python + Playwright + Chrome)
```
Read **CLAUDE.md** before editing, and **docs/ARCHITECTURE.md** to find the files for a topic.

Bump `version` in `package.json` for each release; the service worker uses it to refresh installed copies.
