# Architecture: where things live

The runtime was written as 49 builds stacked on top of each other: later builds redefine earlier functions
instead of replacing them. Restructure step 1 (done) split that single file into source files without changing
behaviour, and moved input into a clean platform layer. The topics below are listed by file, so a change
only needs the files named here.

## Topic map

| Topic | Files (runtime/ unless noted) | Key globals / functions |
|---|---|---|
| Core state, quests, actors, iso drawing primitives | `020` core | `state`, `ZONES`, `QUESTS`, `handle`, `interact`, `panel`, `render`, `house`, `wall`, `tree`, `person` |
| Keyboard, joystick, minimap | `030` | `keys`, `joy`, `nearActor` |
| **Touch controls & PC/mobile mode** | `platform/10-touch.js`, `platform/20-device.js`, `platform/platform.css` | `TouchPad`, `DeviceMode`, `html[data-device]` |
| First-person view, weapons, mounting | `040`, `190` | `switchView`, `cycleWeapon`, `useWeapon`, `mount` |
| Old timing combat & encounters | `050`, `080` | `startEncounter`, `combat`, `timing`, `fortTiming` |
| Arena fights (full-screen) | `500` | `rt40`, `pressed40`, `strike40`, `dodge40` |
| World battles & direct field combat | `540`, `550` | `battle44`, `guard44`, `hold44`, `attackWorld44` |
| Skills / field arts | `480` | `SKILL39`, `fieldArt39` |
| Dialogue & narrative | `070`, `160`, `170`, `310` | `dialogue`, dialogue graph (015) |
| Save / load / validation | `140`, `480`, `500` | `save`, `validate13`, `applyState13` |
| Regional layouts, precincts | `120`, `130` | `LAND10`, `landscape10`, agents (012) |
| Overworld, travel, atlas | `150`, `200`, `270`, `280`, `290` | road graph (014), cells (025) |
| Art direction, terrain painting | `240`, `250`, `260`, `440` | `sprites21`, `paintTerrain22`, `scene17` |
| Depth order, occlusion | `180`, `490`, `570`, `580` (player silhouette) | footprint depth (016) |
| Placement integrity, forts, terraces | `380`, `460`, `470`, `540` | `addPad38`, `approach44` |
| Regional ecology (biomes so far) | `530`, `580` | biome transitions (048) |
| Settlements, economy, production | `340`–`430`, `450` | towns (033), population (034), production (035) |
| Interiors, caves | `560`, `600` | rooms (046), caves (049) |
| Localisation (en/hi/mr) | `580` | `lang47`, `tr47`, `localize47`, `setLanguage47` |

## Phase 2 starting points (regions, solid objects, sensible placement)
- Biomes: `530` (regional ecology) and `580` (biome transitions) define the current regional palettes. New biomes
  (dry, tundra/alpine forest, dense forest, valley, pass, delta, bridges) should become **one data table + one module**,
  replacing those layers instead of adding to them.
- Collision: the flood-fill/navigation in `130`, footprints in `180`, placement checks in `460`. Make every scenery
  object declare `solid | slow | passable` in one place.
- Placement rules (cannons on walls, not open ground): props come from `110`, `240`, `540` (fort approaches).
- Player-behind-object silhouette: `570` + `580` (`renderOcclusion47`) already exist; keep them.

## Build
`node build.mjs` joins `src/shell.html` + CSS + boot scripts + runtime (ORDER.json) + platform files into
`dist/index.html`, and copies `public/` (PWA). The split was verified byte-identical to v049 before any edit.
