# Working on Rajgatha (read this first)

The game is ~1.2 MB of JavaScript. **Never read whole files.** Find the exact spot, read only that, edit in place.

## Find before you read
- `python3 tools/find.py 'REGEX' [before] [after] [max]` prints a short window around each match (works on very long lines; `grep` choke on them).
- `docs/SYMBOLS.md`: every function that is redefined later. **The last entry in a chain is the version that runs.** Edit that one (or flatten the chain, below).
- `docs/FILES.md`: every source file with its header comment, in run order.
- `docs/ARCHITECTURE.md`: where each topic lives (input, combat, terrain, dialogue…).

## Rules
1. **Edit in place. Never add a wrapper** (`const old=fn; fn=function(){…old()…}`). That pattern is why there are 143 redefined functions and 400+ redefinitions. If a change needs a function that is already redefined, flatten it:
   merge the chain into the last definition, delete the earlier ones, run `npm run symbols` and `npm test`.
2. New systems go in `src/platform/` (one topic per file, loaded after the runtime) or in a new topic file listed at the end of `src/runtime/ORDER.json`.
3. Every runtime file shares one script scope: top-level `let`/`const`/`function` are globals to later files. A file can't use a `const` from a file that comes after it (TDZ).
4. Keep save compatibility: never rename quest IDs, action strings, item keys or save fields (see `validate13` / `applyState13`).
5. The runtime sits inside `<script type="text/plain">`, so source must never contain the literal text `</script`.
6. Help text that differs by device is written `'PC text || mobile text'` and shown through `dv45()`.
   Inside the Android app (`DeviceMode.native`) the game is always in mobile mode and never asks.
7. World rules that tests enforce: no quest/exit point may become unreachable; rivers end only in sea, river or lake;
   cannons stand on walls; a water site's model must match its name. `npm test` checks all of them.
8. After editing: `npm test` (build + headless playtest), then `npm run symbols` if functions were added, removed or redefined.

## Layout
```
src/shell.html          page markup with {{inc …}} slots
src/config/features.js  feature switches (first-person view is OFF; its code is kept)
src/css/                legacy CSS (core, loader, scale)
src/boot/               data.js (zones, quests, cast) · art.js · music.js · loader.js
src/runtime/            the game, one file per legacy build section, run in ORDER.json order
src/world/              Phase 2 world systems: rivers, terrain (landforms), placement rules, solids
src/platform/           new code: touch controls, device mode, platform.css
public/                 PWA manifest, service worker, icons (copied to dist/)
tools/                  find.py · symbols.mjs · playtest.py · reach.js · rivers-audit.js · watermap.py
dist/                   build output (never edit)
```
