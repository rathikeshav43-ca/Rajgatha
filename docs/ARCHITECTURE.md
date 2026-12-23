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
| See-through around Shivaji (6-tile radius, buildings only; walls/trees/props stay solid and show his outline instead) | `world/seethrough.js` (called by `depthDraw16` in runtime/180) | `SEE_RADIUS45`, `SEE_ALPHA45`, `SEE_BUILDING45` |
| Ground height under people/props, camera height, cached ground layer | `world/ground.js`, runtime/370 (`project`, `camElevation45`) | `ground45`, `groundLayer45` |
| Frame pacing on phones (DPR cap 1.5, 30 fps when idle, adaptive resolution, 90 fps cap) | runtime/030 (`resize`, `loop`) | `phone45`, `perf45`, `idle45` |
| World place-name labels (drawn after the depth-sorted scene) | runtime/180 | `worldLabel45` |
| Device-specific help text (`'PC || mobile'`) | `config/features.js` | `isMobile45()`, `dv45()`; used by coach lessons, drill, controls dialog |
| Save folder (Android Documents / PC folder picker) | `platform/40-savefolder.js` | `SaveFolder45`, `rgSaveFolder.queue()` called from the last `save` |
| Quest prop retirement (training yard, dummies, flags) | `world/placement.js` | `RETIRE45`, `retireProps45()` called from the last `syncSites` |
| **Touch controls & PC/mobile mode** | `platform/10-touch.js`, `platform/20-device.js`, `platform/platform.css` | `TouchPad`, `DeviceMode`, `html[data-device]` |
| First-person view (**disabled** via `config/features.js`, code kept), weapons, mounting | `040`, `190` | `switchView`, `cycleWeapon`, `useWeapon`, `mount` |
| Old timing combat & encounters | `050`, `080` | `startEncounter`, `combat`, `timing`, `fortTiming` |
| Arena fights (full-screen) | `500` | `rt40`, `pressed40`, `strike40`, `dodge40` |
| World battles & direct field combat | `540`, `550` | `battle44`, `guard44`, `hold44`, `attackWorld44` |
| Skills / field arts | `480`, `490` (`TECH40`), `platform/10-touch.js` | `SKILL39`, `fieldArt39`, `loadout39()` (max `LOADOUT39`=3 equipped; only these get buttons/fight slots), skill point every 2nd level (`earnedArts39`) |
| Levels & attributes | `020` (`xpFloor26`: 250n+90n²), `090` | `levelFor26`, `earned8` (5 points every 5 levels: `ATTR_EVERY8`, `ATTR_STEP8`) |
| **Swarajya saga** (legends, errands, favours, companions) | `platform/60-saga.js`, `platform/saga.css` | `SAGA50` (data), `NPC50`, `COMP50`, `state.saga050` (`cleanSaga50`); hooks in 590 interact/handle, 580 panel, 500 endEncounter, 160 missionAccess15/unlockedZones, 600 validate13 |
| **Faith**: grand temples, darshan, festivals, saints, pilgrimage regions | `platform/70-faith.js`, `platform/faith.css`; regions `PILGRIM15` in `boot/data.js` (merged into 100 LAND10, 120 SCALE11, 150 ROAD_EDGES14, 160 OPEN15, 200 atlases, 280 hubPos25, 390 PLAN33/REGION33) | `TEMPLE70` (one Plots50 plot each, parts drawn via `RENDER33`, art cached in `SPR70`), `FEST70` (24-day year), `DEITY70` blessings via `Boons50`, `state.faith050` (`cleanFaith50`, 600 validate13) |
| **RPG depth**: companions in the party and in battle, Kirti & titles, talim (kusti bout, Mardani khel), Gaurav honours, codex of arms & customs | `platform/80-rpg.js`, `platform/rpg.css`; hooks in 540 (startBattle44, tickBattle44, endBattle44, snapshot44, soldier overlay, More menu), 550 (showEncounter, finishEncounter45), 210 (Character links), 030 (mounted speed), 600 validate13 | `PERK80`, `TALK80`, `rpgJoin80`/`rpgUnit80`/`rpgTick80`/`rpgBattleEnd80` (allies are battle units with `u.comp80`), `kirti80()`/`tier80()`/`TITLES80`, `AKHADA80`/`SITES80` (Plots50 plots; pit painted into the cached terrain), `GAURAV80`, `state.rpg050` (`cleanRpg80`) |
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

## World systems (Phase 2) — `src/world/`

| File | Runs | What it owns |
|---|---|---|
| `rivers.js` | after runtime/530 | One continuous river network in world coordinates (`RIVERS45`). Every river starts at a spring pond and ends in the sea (with delta channels), another river, or a lake. Rivers steer around towns (`routeAround45`); road tiles stay dry so crossings get bridges. Replaced the per-cell meanders of 530 and the seam streams of 280. |
| `terrain.js` | after rivers.js | Landform per wilderness cell (`LAND45`): dry · dense · shola · valley · pass · delta · plain. Drives ground palette (`pal45`) and patches (`landPaint45`, read by the painter in 460), tree species (`landTree45`, read by `treeType43`), ground cover (`landCover45`, read by `decor43`), tree density (`retree45`), bridges (`bridges45`) and mist. |
| `placement.js` | end (hoisted) | `wallGuns45`: cannons on the rampart walkway, facing out. `besideHall45`: elephants by the palace forecourt. `waterKind45`: water-site model follows its name (well / stepped tank / rock-cut cistern). |
| `solids.js` | end | Solid scenery index. Hooks: `rgSolid` (physicalFree, freeLocal25), `rgStamp` (fastNav33), `rgSlow` (update speed), `rgCover` (player silhouette). Nothing on a road or near a quest point is ever solid. Town bullock carts (`carts35`, runtime/420) are solid while present. |
| `ground.js` | last | `ground45`: height of the drawn terrain mesh (triangle-interpolated), used by `project`/`unproject` and the camera so feet sit on the visible ground. `groundLayer45`: backdrop + neighbouring terrain (+ the hill cell's own mesh) painted once into a margin buffer and blitted per frame (hooked from `backdrop21`/`paintTerrain22` in runtime/380; placeholders counted in 460 force repaint). |

To change a landform's look, edit its row in `LANDS45`. To add a river, add a row to `RIVERS45` (world tile coords), then run `npm test`; the river audit reports any break.

## Build
`node build.mjs` joins `src/shell.html` + CSS + boot scripts + runtime (ORDER.json) + platform files into
`dist/index.html`, and copies `public/` (PWA). The split was verified byte-identical to v049 before any edit.
