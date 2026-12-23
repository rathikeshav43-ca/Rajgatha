// Faith of the Maratha country: grand temples, darshan, saints, pilgrimages and the festival year.
// - TEMPLE70: the great shrines (Raireshwar, Kasba Ganapati, Bhavani of Pratapgad and Tuljapur, Jagadishwar, Ambabai,
//   Khandoba of Jejuri, the Jyotirlingas, Vitthal of Pandharpur, the Dravidian temples of Vellore, Gingee, Srisailam).
//   Each complex claims one plot through Plots50 (platform/45-plots.js) and adds its parts to z.buildings as solid rects
//   tagged b.plot50 = plot id, b[6] = 'faith70:<temple id>'. Parts are drawn by RENDER33 (runtime/400 house dispatch):
//   temple70 (Hemadpanti/Nagara temple), vimana70 + gopuram70 (Dravidian), deepmala70 (lamp tower), vahana70, kund70.
//   Static art is cached per zoom in offscreen canvases (SPR70); flags, lamps and glows are drawn live (cheap).
// - Darshan: the landmark 'faith70_<id>' at each entrance (INTERACT50) opens offerings → Boons50 blessing per deity,
//   once per temple per day; aarti at dawn and dusk (state.minute) gives a stronger, longer blessing. Codex50 entries.
// - Festivals: FEST70 on a compressed 24-day year (state.days; one season = 6 days, see season30 in runtime/440).
// - Saints & pilgrimages: Sant Tukaram (Dehu), Samarth Ramdas (Sajjangad) and pilgrimage missions via addSaga50.
// - Ambience: bells and conch near temples on the music bus (boot/music.js), only when music is on.
// - Save: state.faith050 (cleanFaith50, called from the last validate13 in runtime/600).
// Pilgrimage regions themselves (Dehu, Bhimashankar, Sajjangad, Pandharpur, Tuljapur, Srisailam) are data in boot/data.js (PILGRIM15).

// ---- deities and their blessings --------------------------------------------------------------------------------
// key: [name, icon, blessing name, mods, short description of the blessing]
const DEITY70 = {
  shiva: ['Shiva', '🔱', 'Blessing of Mahadev', {regen: 4, def: 1}, 'Steady strength: health returns faster and blows land softer.'],
  jyotirlinga: ['Shiva of the Jyotirlinga', '🔱', 'Grace of the Jyotirlinga', {regen: 6, def: 1}, 'A Jyotirlinga’s grace: health returns much faster.'],
  ganapati: ['Ganapati', '🐘', 'Blessing of Ganapati', {xp: .1}, 'Remover of obstacles: every lesson is learned faster (+XP).'],
  bhavani: ['Bhavani', '⚔', 'Blessing of Bhavani', {dmg: .1}, 'The Mother who gave the sword: your blows strike harder.'],
  tulja: ['Tulja Bhavani', '⚔', 'Blessing of Tulja Bhavani', {dmg: .12, def: 1}, 'Kuldevi of the Bhosales: harder blows and a steadier guard.'],
  khandoba: ['Khandoba', '✺', 'Bhandara of Khandoba', {crit: .08}, 'The warrior god of Jejuri: more critical strikes.'],
  vitthal: ['Vitthal', '🚩', 'Grace of Vitthal', {stam: 8}, 'The god of the warkaris: stamina returns on the longest road.'],
  ambabai: ['Ambabai (Mahalakshmi)', '🪷', 'Grace of Mahalakshmi', {coin: .15, regen: 2}, 'The goddess of Kolhapur: prosperity (+coins) and well-being.'],
  ram: ['Shri Ram', '🏹', 'Blessing of Shri Ram', {def: 2, dmg: .05}, 'Rama and Maruti of Samarth’s math: strength in the service of dharma.'],
  vishnu: ['Venkataramana (Vishnu)', '🐚', 'Grace of Venkataramana', {def: 2, stam: 4}, 'The preserver: a firm guard and a steady breath.']
};
// ---- the temples ------------------------------------------------------------------------------------------------
// layout: grand | mid | small | dravida.  pal: [stone, shikhara/tower, accent].  vahana: nandi | simha | kasav | mushak | garuda | maruti
const TEMPLE70 = [
  {id: 'raireshwar', z: 'raireshwar', name: 'Raireshwar temple', deity: 'shiva', layout: 'small', near: [84, 30], pal: ['#6c675d', '#7a746a', '#e2781c'], vahana: 'nandi',
    codex: ['Raireshwar (Rohideshwar) temple', 'A small stone Shiva temple on the Raireshwar plateau above the Maval valleys. Maratha tradition holds that here, around 1645, the young Shivaji and his companions swore to found Hindavi Swarajya, offering their blood before the linga.', 'https://en.wikipedia.org/wiki/Raireshwar']},
  {id: 'kasba', z: 'pune', name: 'Kasba Ganapati', deity: 'ganapati', layout: 'small', near: [34, 30], pal: ['#7b6f60', '#e9e0cb', '#e0632c'], vahana: 'mushak',
    codex: ['Kasba Ganapati, Pune', 'The gramdaivat (presiding deity) of Pune. Tradition says Jijabai had the shrine built in the 1630s when the ruined town was resettled, near the Lal Mahal; it is still the first Ganapati honoured in Pune’s festival.', 'https://en.wikipedia.org/wiki/Kasba_Ganapati']},
  {id: 'pratapgad', z: 'pratapgad', name: 'Bhavani temple of Pratapgad', deity: 'bhavani', layout: 'mid', near: [72, 60], pal: ['#5f5b55', '#ece4d0', '#e2781c'], vahana: 'simha',
    codex: ['Bhavani of Pratapgad', 'After the victory of 1659 Shivaji installed an image of the goddess Bhavani at Pratapgad (1661), it is said carved from a stone brought from the Gandaki river, since the road to Tuljapur was closed to him.', 'https://en.wikipedia.org/wiki/Pratapgad']},
  {id: 'jagadishwar', z: 'raigad', name: 'Jagadishwar temple', deity: 'shiva', layout: 'mid', near: [100, 60], pal: ['#6e6a62', '#8a857a', '#e2781c'], vahana: 'nandi',
    codex: ['Jagadishwar temple, Raigad', 'The Shiva temple on the summit of Raigad, built for Shivaji’s capital by the architect Hiroji Indulkar. Shivaji worshipped here, and his samadhi stands close by.', 'https://en.wikipedia.org/wiki/Raigad_Fort']},
  {id: 'ambabai', z: 'panhala', name: 'Mahalakshmi (Ambabai) of Kolhapur', deity: 'ambabai', layout: 'grand', near: [108, 62], pal: ['#4f4b45', '#e8e1ce', '#c0532c'], vahana: 'simha', kund: true,
    codex: ['Mahalakshmi (Ambabai) of Kolhapur', 'The great Chalukya-era temple of Mahalakshmi below Panhala is one of the Shakti Peethas. The black-stone temple was built in the 7th–9th centuries; its white shikhara was added later.', 'https://en.wikipedia.org/wiki/Mahalakshmi_Temple,_Kolhapur']},
  {id: 'jejuri', z: 'purandar', name: 'Khandoba of Jejuri', deity: 'khandoba', layout: 'grand', near: [104, 64], pal: ['#7a6a52', '#d9b04a', '#e8a33a'], vahana: 'kasav', kund: true,
    codex: ['Khandoba of Jejuri', 'On a hill near Purandar, Jejuri is the chief shrine of Khandoba (Malhari Martand), the warrior god of the Deccan. Devotees shower bhandara — turmeric powder — until the steps turn gold; tall stone deepmalas line the approach.', 'https://en.wikipedia.org/wiki/Jejuri']},
  {id: 'grishneshwar', z: 'aurangabad', name: 'Grishneshwar Jyotirlinga', deity: 'jyotirlinga', layout: 'grand', near: [110, 28], pal: ['#8a5a48', '#93604c', '#e2781c'], vahana: 'nandi', kund: true,
    codex: ['Grishneshwar Jyotirlinga', 'The last of the twelve Jyotirlingas, near the caves of Ellora. The red-stone temple was rebuilt in the 16th century by Shivaji’s grandfather Maloji Bhosale, and later restored by Ahilyabai Holkar in the 18th century.', 'https://en.wikipedia.org/wiki/Grishneshwar_Temple']},
  {id: 'jalakandeswarar', z: 'vellore', name: 'Jalakandeswarar temple', deity: 'shiva', layout: 'dravida', near: [96, 24], pal: ['#a8926e', '#cdbb98', '#c8553d'], vahana: 'nandi',
    codex: ['Jalakandeswarar temple, Vellore', 'A Vijayanagara-era Shiva temple inside Vellore fort, famed for its carved kalyana mandapa and tall gopuram. Vellore came under Maratha control during Shivaji’s southern campaign of 1677–78.', 'https://en.wikipedia.org/wiki/Jalakandeswarar_Temple,_Vellore']},
  {id: 'venkataramana', z: 'gingee', name: 'Venkataramana temple', deity: 'vishnu', layout: 'dravida', near: [108, 28], pal: ['#a6906c', '#d2c09c', '#c8553d'], vahana: 'garuda',
    codex: ['Venkataramana temple, Gingee', 'The largest temple of Gingee, built by the Nayaks in the 16th century below the Rajagiri hill, with a towering gopuram. Shivaji took Gingee in 1677; it became the Maratha refuge in the south a decade later.', 'https://en.wikipedia.org/wiki/Gingee_Fort']},
  {id: 'tuljapur', z: 'tuljapur', name: 'Tulja Bhavani temple', deity: 'tulja', layout: 'grand', near: [76, 34], pal: ['#5d5952', '#ede6d3', '#e2781c'], vahana: 'simha', kund: true,
    codex: ['Tulja Bhavani, Tuljapur', 'The goddess of Tuljapur is the kuldevi of the Bhosales and the patron of Maratha arms. Tradition holds that she gave Shivaji the sword Bhavani. Bakhars record that Afzal Khan’s army desecrated the shrine in 1659.', 'https://en.wikipedia.org/wiki/Tulja_Bhavani_Temple']},
  {id: 'vitthal', z: 'pandharpur', name: 'Vitthal–Rukmini temple', deity: 'vitthal', layout: 'grand', near: [84, 36], pal: ['#6a655c', '#efe8d6', '#e8902c'], vahana: 'garuda', kund: true,
    codex: ['Vitthal–Rukmini temple, Pandharpur', 'On the bank of the Bhima, called the Chandrabhaga here, stands the temple of Vitthal, the god of the Varkari saints. Every Ashadhi and Kartiki Ekadashi hundreds of thousands walk here in the wari, singing the abhangs of Dnyaneshwar and Tukaram.', 'https://en.wikipedia.org/wiki/Vithoba_Temple,_Pandharpur']},
  {id: 'bhimashankar', z: 'bhimashankar', name: 'Bhimashankar Jyotirlinga', deity: 'jyotirlinga', layout: 'mid', near: [70, 28], pal: ['#57534c', '#635e56', '#e2781c'], vahana: 'nandi', kund: true,
    codex: ['Bhimashankar Jyotirlinga', 'A Jyotirlinga at the source of the Bhima river, deep in the Sahyadri forest. The Nagara-style stone shrine is old; the sabhamandap was added in the 18th century by Nana Phadnavis.', 'https://en.wikipedia.org/wiki/Bhimashankar_Temple']},
  {id: 'dehu', z: 'dehu', name: 'Vitthal temple of Dehu', deity: 'vitthal', layout: 'small', near: [66, 26], pal: ['#77705f', '#eee6d2', '#e8902c'], vahana: 'garuda',
    codex: ['Dehu', 'The village of Sant Tukaram on the Indrayani river, with the Vitthal shrine of his family. From here his paduka set out each year with the wari to Pandharpur.', 'https://en.wikipedia.org/wiki/Dehu']},
  {id: 'sajjangad', z: 'sajjangad', name: 'Shri Ram mandir of Sajjangad', deity: 'ram', layout: 'small', near: [66, 26], pal: ['#6e675a', '#e7dcc4', '#e2781c'], vahana: 'maruti',
    codex: ['Sajjangad', 'The hill fort of Parli near Satara, renamed Sajjangad — “the fort of the good” — when Samarth Ramdas made it his home. His samadhi lies beneath the Ram mandir there.', 'https://en.wikipedia.org/wiki/Sajjangad']},
  {id: 'mallikarjuna', z: 'srisailam', name: 'Mallikarjuna Jyotirlinga', deity: 'jyotirlinga', layout: 'dravida', near: [76, 28], pal: ['#a08a66', '#cfbd98', '#d8b24a'], vahana: 'nandi', gilt: true,
    codex: ['Mallikarjuna, Srisailam', 'Srisailam in the Nallamala hills is both a Jyotirlinga and a Shakti Peetha. Shivaji came here on pilgrimage in 1677 during the southern campaign; tradition credits him with building one of its gopurams.', 'https://en.wikipedia.org/wiki/Mallikarjuna_Temple,_Srisailam']}
];
const T70 = Object.fromEntries(TEMPLE70.map(t => [t.id, t]));
// Complex layouts in local tiles: plot size, parts [dx, dy, w, h, kind], entrance (darshan point) and people.
const LAYOUT70 = {
  grand: {w: 17, h: 16, parts: [[4, 1, 7, 10, 'temple70'], [2.6, 12, 1, 1, 'deepmala70'], [11.4, 12, 1, 1, 'deepmala70'], [6.75, 13.1, 1.5, 1.6, 'vahana70'], [12.6, 1.6, 3.6, 4.4, 'kund70']],
    door: [7.5, 11.75], priest: [9.4, 12.3], seller: [4.2, 14.6], pilgrims: [[10.4, 14.8], [13.6, 8.8], [1.8, 9.4]]},
  mid: {w: 13, h: 14, parts: [[3.5, 1, 6, 8.6, 'temple70'], [2.2, 10.4, 1, 1, 'deepmala70'], [9.8, 10.4, 1, 1, 'deepmala70'], [5.75, 11.4, 1.5, 1.5, 'vahana70']],
    door: [6.5, 10.25], priest: [8.3, 10.6], seller: [3.6, 12.8], pilgrims: [[9.2, 12.9], [11.6, 6.4]]},
  small: {w: 10, h: 11, parts: [[2.5, 1, 5, 6.6, 'temple70'], [1.1, 8.2, .9, .9, 'deepmala70'], [4.25, 9.1, 1.5, 1.2, 'vahana70']],
    door: [5, 8.15], priest: [7, 8.6], seller: [2.4, 10.1], pilgrims: [[8.6, 6.4]]},
  dravida: {w: 15, h: 19, parts: [[4, 1, 7, 9.6, 'vimana70'], [6.75, 11.9, 1.5, 1.5, 'vahana70'], [3.5, 14.8, 8, 3.2, 'gopuram70']],
    door: [7.5, 11.25], priest: [9.6, 12.2], seller: [12.6, 16.4], pilgrims: [[5.2, 13.2], [1.8, 8.6], [13.2, 9.2]]},
  dravidaS: {w: 12, h: 15, parts: [[2.5, 1, 7, 7.2, 'vimana70'], [5.25, 9.5, 1.5, 1.3, 'vahana70'], [2.5, 11.6, 7, 2.8, 'gopuram70']],
    door: [6, 8.8], priest: [7.9, 9.2], seller: [10.3, 13.4], pilgrims: [[1.2, 9.8], [10.6, 5.4]]}
};
const PART_H70 = {temple70: 160, vimana70: 110, gopuram70: 165, deepmala70: 90, vahana70: 26, kund70: 4}; // depth-sort heights (HEIGHT33 scale)
Object.assign(HEIGHT33, PART_H70);

// ---- placement: one Plots50 plot per complex ----------------------------------------------------------------------
const SITE70 = {}, PARTS70 = {}; // temple id → {plot, door:[x,y], z} · zone id → the temple parts standing in it
function flat70(Z, r) {
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    const x = r[0] + r[2] * i / 4, y = r[1] + r[3] * j / 4, v = relief31(Z, x, y);
    if (v < lo) lo = v; if (v > hi) hi = v;
    if (typeof onCliff45 === 'function' && onCliff45(Z, x, y)) return -1;
  }
  return hi - lo;
}
function quickClear70(Z, r) {
  const w = Z.width || W, h = Z.height || H;
  if (r[0] < 2.5 || r[1] < 2.5 || r[0] + r[2] > w - 2.5 || r[1] + r[3] > h - 2.5) return false;
  for (const b of Z.buildings) if (overlap50(r, b, .8)) return false;
  for (const b of Z.walls) if (overlap50(r, b, .8)) return false;
  for (const b of Z.water) if (overlap50(r, b, .8)) return false;
  for (const b of Z.fields || []) if (overlap50(r, b, .8)) return false;
  for (let y = Math.floor(r[1] - .6); y <= Math.floor(r[1] + r[3] + .6); y++) for (let x = Math.floor(r[0] - .6); x <= Math.floor(r[0] + r[2] + .6); x++) if (roadAt14(Z, x + .5, y + .5)) return false;
  return true;
}
// Like Plots50's occupant test, except that trees may stand there (the precinct is cleared of them).
function peopleClear70(z, Z, r) {
  for (const n of Z.npcs || []) if (!String(n[0]).startsWith('saga50_') && inRect50(r, n[2], n[3], 1)) return false;
  for (const a of Z.landmarks || []) if (inRect50(r, a.x, a.y, 1.1)) return false;
  try { for (const a of signs27[z] || []) if (inRect50(r, a.x, a.y, 1)) return false; } catch (e) {}
  try { for (const a of props48(z)) if (inRect50(r, a.x, a.y, a.clearance48 || 1.2)) return false; } catch (e) {}
  return true;
}
const FALLBACK70 = {grand: ['grand', 'mid', 'small'], mid: ['mid', 'small'], small: ['small'], dravida: ['dravida', 'dravidaS'], dravidaS: ['dravidaS']};
function seat70(T) {
  const Z = ZONES[T.z];
  if (!Z || !LAYOUT70[T.layout]) return null;
  const id = 'temple70_' + T.id;
  let p = Plots50.get(id), L = LAYOUT70[T.layout];
  if (!p) {
    // nearest clear, level, road-free footprint around the anchor; a grand complex steps down to a smaller one if it must
    let found = null;
    for (const lay of FALLBACK70[T.layout]) {
      L = LAYOUT70[lay];
      for (let d = 0; d <= (T.maxR || 70) && !found; d++) {
        const steps = d ? Math.max(8, Math.round(d * 6)) : 1;
        for (let i = 0; i < steps && !found; i++) {
          const t = i / steps * Math.PI * 2, x = Math.round(T.near[0] + Math.cos(t) * d - L.w / 2), y = Math.round(T.near[1] + Math.sin(t) * d - L.h / 2), r = [x, y, L.w, L.h];
          if (!quickClear70(Z, r)) continue;
          const f = flat70(Z, r); if (f < 0 || f > 10) continue;
          if (peopleClear70(T.z, Z, r) && Plots50.clear(T.z, r, {pad: .6, people: false})) found = r;
        }
      }
      if (found) { T.layout = lay; break; }
    }
    if (!found) { console.warn('faith70: no room for', T.id); return null; }
    p = Plots50.claim(id, T.z, {w: L.w, h: L.h, near: [found[0] + L.w / 2, found[1] + L.h / 2], kind: 'temple', label: T.name, exact: true, people: false});
    if (!p) return null;
    // the precinct is cleared of trees (people, markers and props were never allowed inside it)
    Z.trees = Z.trees.filter(t => !inRect50([p.x, p.y, p.w, p.h], t[0], t[1], .5));
  } else T.layout = Object.keys(LAYOUT70).find(k => LAYOUT70[k].w === p.w && LAYOUT70[k].h === p.h) || T.layout, L = LAYOUT70[T.layout];
  // level terrace on hills
  const rr = [p.x - .4, p.y - .4, p.w + .8, p.h + .8], f = flat70(Z, rr);
  if (f > .6 && Z.world25 && typeof addPad38 === 'function') { addPad38(Z, rr, median38(Z, [p.x, p.y, p.w, p.h]), 2.4, null, [p.x, p.y, p.w, p.h]); seat70.pads = (seat70.pads || 0) + 1; }
  const style = region33(T.z), own = PARTS70[T.z] ??= [];
  for (const [dx, dy, w, h, kind] of L.parts) {
    if (kind === 'kund70' && !T.kund) continue;
    const b = [p.x + dx, p.y + dy, w, h, kind, partName70(T, kind), 'faith70:' + T.id, style];
    b.plot50 = id; Z.buildings.push(b); own.push(b);
  }
  // darshan point, temple priest, flower seller and devotees, all inside the plot
  const door = [p.x + L.door[0], p.y + L.door[1]];
  const site = {id: 'faith70_' + T.id, name: 'Darshan · ' + T.name, x: door[0], y: door[1], type: 'faith70', temple: T.id};
  (nativeSites[T.z] ??= []).push(site); Z.landmarks.push(site);
  const people = [['faith70_priest_' + T.id, priestName70(T), L.priest, 'priest'], ['faith70_seller_' + T.id, 'Flower seller', L.seller, 'seller'],
    ...L.pilgrims.map((q, i) => ['faith70_pil_' + T.id + '_' + i, PILGRIM_LOOK70[(i + T.id.length) % PILGRIM_LOOK70.length][0], q, 'pil' + ((i + T.id.length) % PILGRIM_LOOK70.length)])];
  for (const [nid, name, q, look] of people) {
    const n = [nid, name, p.x + q[0], p.y + q[1], LOOK70[look]?.cloth || '#c9a15c', 'man'];
    CAST[nid] = {...LOOK70[look], name, role: look === 'priest' ? 'Temple priest · ' + T.name : look === 'seller' ? 'Garlands, flowers and lamp oil' : 'Pilgrim'};
    (originals[T.z] ??= []).push(n); Z.npcs.push(n);
  }
  SITE70[T.id] = {plot: p, door, z: T.z};
  // keep scenery props (animals, scrub, rocks, ground cover) out of the precinct; they are generated once per region
  const inPlot = a => inRect50([p.x, p.y, p.w, p.h], a.x, a.y, .4);
  try { nature21(Z); const nat = natureCache21.get(Z); if (nat) for (let i = nat.length - 1; i >= 0; i--) if (inPlot(nat[i])) nat.splice(i, 1); } catch (e) {}
  try { const dec = decor43(Z); for (let i = dec.length - 1; i >= 0; i--) if (inPlot(dec[i])) dec.splice(i, 1); } catch (e) {}
  try { solidIndex45.delete(Z); } catch (e) {}
  // paved precinct (drawn with the town ground plan, runtime/400 drawGround33)
  if (typeof ground33 !== 'undefined') (ground33[T.z] ??= []).push({k: 'chowk', r: [p.x + .3, p.y + .3, p.w - .6, p.h - .6], faith70: T.id});
  try { navCache12.delete(Z); reachable16.delete(Z); access50.delete(Z); } catch (e) {}
  try { vehicleCache48.delete(Z); } catch (e) {} try { natureSolids48.delete(Z); } catch (e) {}
  return SITE70[T.id];
}
function partName70(T, kind) {
  return kind === 'deepmala70' ? 'Deepmala · lamp tower' : kind === 'kund70' ? 'Temple kund' : kind === 'gopuram70' ? 'Gopuram · ' + T.name :
    kind === 'vahana70' ? ({nandi: 'Nandi', simha: 'Lion of the goddess', kasav: 'Brass tortoise', mushak: 'Mushak, Ganapati’s mouse', garuda: 'Garuda stambha', maruti: 'Maruti shrine'}[T.vahana] || 'Vahana') : T.name;
}
function priestName70(T) { return T.id === 'tuljapur' ? 'Bhope of Tulja Bhavani' : T.id === 'jejuri' ? 'Gurav of Jejuri' : T.layout === 'dravida' ? 'Archaka' : 'Pujari'; }
const LOOK70 = {
  priest: {kind: 'elder', cloth: '#f1e3c2', accent: '#c06a2a', head: '#f1e3c2', skin: '#a96c43', trim: '#e7bc6a'},
  seller: {kind: 'woman', cloth: '#2f7a5a', accent: '#d9a23a', head: '#2f7a5a', skin: '#b8794c', trim: '#e9c46a'},
  pil0: {kind: 'woman', cloth: '#8e2f4a', accent: '#e2a93b', head: '#8e2f4a', skin: '#b8794c', trim: '#e9c46a'},
  pil1: {kind: 'elder', cloth: '#efe7d2', accent: '#e8902c', head: '#ffffff', skin: '#a96c43', trim: '#e7bc6a'},
  pil2: {kind: 'worker', cloth: '#d9cdb0', accent: '#b5462d', head: '#c0532c', skin: '#a96c43', trim: '#e7bc6a'},
  pil3: {kind: 'woman', cloth: '#355f8a', accent: '#e07b2a', head: '#355f8a', skin: '#b8794c', trim: '#e9c46a'}
};
const PILGRIM_LOOK70 = [['Devotee'], ['Warkari pilgrim'], ['Pilgrim from the villages'], ['Devotee']];

// ---- drawing primitives -------------------------------------------------------------------------------------------
const P70 = (x, y, z) => project(x, y, z);
function quad70(a, b, c, d, col) { poly([a, b, c, d], col); }
// axis-aligned prism from z0 to z1: right (+x) face, front (+y) face, top
function prism70(x, y, w, d, z0, z1, top, left, right) {
  const a0 = P70(x + w, y, z0), b0 = P70(x + w, y + d, z0), c0 = P70(x, y + d, z0), a1 = P70(x + w, y, z1), b1 = P70(x + w, y + d, z1), c1 = P70(x, y + d, z1);
  if (right) quad70(a1, b1, b0, a0, right);
  if (left) quad70(b1, c1, c0, b0, left);
  if (top) quad70(P70(x, y, z1), a1, b1, c1, top);
}
// rectangular frustum centred on (cx,cy): half sizes (rx0,ry0) at z0 → (rx1,ry1) at z1
function frust70(cx, cy, rx0, ry0, rx1, ry1, z0, z1, top, left, right) {
  const A0 = P70(cx + rx0, cy - ry0, z0), B0 = P70(cx + rx0, cy + ry0, z0), C0 = P70(cx - rx0, cy + ry0, z0);
  const A1 = P70(cx + rx1, cy - ry1, z1), B1 = P70(cx + rx1, cy + ry1, z1), C1 = P70(cx - rx1, cy + ry1, z1);
  if (right) quad70(A1, B1, B0, A0, right);
  if (left) quad70(B1, C1, C0, B0, left);
  if (top) quad70(P70(cx - rx1, cy - ry1, z1), A1, B1, C1, top);
}
// a line on the two visible faces of a box at height z (moulding)
function band70(x, y, w, d, z, col, wd = .7) { line(P70(x, y + d, z), P70(x + w, y + d, z), col, wd); line(P70(x + w, y + d, z), P70(x + w, y, z), col, wd); }
const sh70 = (c, n) => tint21(c, n);
function kalash70(x, y, z, s = 1, gold = '#d9b25c') {
  const p = P70(x, y, z);
  ellipse(p.x, p.y - 1.5 * s * zoom, 3.2 * s, 1.4 * s, sh70(gold, -30));
  circle(p.x, p.y - 4.2 * s * zoom, 3 * s, gold);
  circle(p.x - .9 * s * zoom, p.y - 5 * s * zoom, 1.1 * s, '#fff2c0');
  line({x: p.x, y: p.y - 7 * s * zoom}, {x: p.x, y: p.y - 11 * s * zoom}, sh70(gold, -10), 1.4 * s);
  circle(p.x, p.y - 11.5 * s * zoom, 1.4 * s, gold);
}
// ribbed amalaka disc + kalash on top of a shikhara
function amalaka70(cx, cy, z, rho, col) {
  const p = P70(cx, cy, z), rx = rho * 33 * zoom, h = Math.max(4, rho * 26) * zoom;
  ctx.fillStyle = sh70(col, -18); ctx.beginPath(); ctx.ellipse(p.x, p.y - h * .5, rx, h * .62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sh70(col, 8); ctx.beginPath(); ctx.ellipse(p.x - rx * .12, p.y - h * .62, rx * .86, h * .44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = sh70(col, -40) + 'aa'; ctx.lineWidth = .8 * zoom;
  for (let i = -3; i <= 3; i++) { const u = i / 3.6; ctx.beginPath(); ctx.moveTo(p.x + u * rx, p.y - h * .5 - h * .55 * Math.sqrt(1 - u * u)); ctx.lineTo(p.x + u * rx, p.y - h * .5 + h * .55 * Math.sqrt(1 - u * u)); ctx.stroke(); }
  ctx.fillStyle = sh70(col, 14); ctx.beginPath(); ctx.ellipse(p.x, p.y - h * 1.08, rx * .5, h * .22, 0, 0, Math.PI * 2); ctx.fill();
  return {x: p.x, y: p.y - h * 1.15};
}
// curvilinear Nagara shikhara over a square base of half size R, from z0 rising H
function shikhara70(cx, cy, R, z0, H, col, bands = 9, mini = true) {
  const r = t => R * (1 - .64 * Math.pow(t, 1.45)), zz = t => z0 + H * (1 - Math.pow(1 - t, 1.12));
  const top = sh70(col, 22), left = sh70(col, -36), right = sh70(col, -4);
  for (let i = 0; i < bands; i++) {
    const t0 = i / bands, t1 = (i + 1) / bands, k = i % 2 ? -7 : 0;
    frust70(cx, cy, r(t0), r(t0), r(t1), r(t1), zz(t0), zz(t1), i === bands - 1 ? top : null, sh70(left, k), sh70(right, k));
    // central latā (spine) on both visible faces
    const e = .1 + .04 * (1 - t0), k0 = .26, a = r(t0), b = r(t1);
    quad70(P70(cx + a + e, cy - k0 * a, zz(t0)), P70(cx + a + e, cy + k0 * a, zz(t0)), P70(cx + b + e, cy + k0 * b, zz(t1)), P70(cx + b + e, cy - k0 * b, zz(t1)), sh70(right, 12 + k));
    quad70(P70(cx + a, cy + k0 * a, zz(t0)), P70(cx + a + e, cy + k0 * a, zz(t0)), P70(cx + b + e, cy + k0 * b, zz(t1)), P70(cx + b, cy + k0 * b, zz(t1)), sh70(left, -6));
    quad70(P70(cx - k0 * a, cy + a + e, zz(t0)), P70(cx + k0 * a, cy + a + e, zz(t0)), P70(cx + k0 * b, cy + b + e, zz(t1)), P70(cx - k0 * b, cy + b + e, zz(t1)), sh70(left, 10 + k));
    quad70(P70(cx + k0 * a, cy + a, zz(t0)), P70(cx + k0 * a, cy + a + e, zz(t0)), P70(cx + k0 * b, cy + b + e, zz(t1)), P70(cx + k0 * b, cy + b, zz(t1)), sh70(right, -10));
    if (i % 2 === 1) { // bhumi-amalakas at the corners and a gavaksha on each spine
      for (const [dx, dy] of [[1, -1], [1, 1], [-1, 1]]) { const q = P70(cx + dx * (b + .03), cy + dy * (b + .03), zz(t1)); ellipse(q.x, q.y, 2.6, 1.3, sh70(col, 16)); }
      const g1 = P70(cx + (a + b) / 2 + e, cy, (zz(t0) + zz(t1)) / 2), g2 = P70(cx, cy + (a + b) / 2 + e, (zz(t0) + zz(t1)) / 2);
      ellipse(g1.x, g1.y, 1.6, 2, sh70(col, -45) + '99'); ellipse(g2.x, g2.y, 1.6, 2, sh70(col, -50) + '99');
    }
  }
  if (mini) { // urushringas: half-height spires against the right and front faces
    const m = .4 * R, Hm = H * .42;
    shikhara70(cx + R * .74, cy, m, z0, Hm, col, 5, false);
    shikhara70(cx, cy + R * .74, m, z0, Hm, col, 5, false);
  }
  const t = 1, rt = r(t);
  frust70(cx, cy, rt * 1.05, rt * 1.05, rt * .8, rt * .8, zz(t), zz(t) + 3, top, left, right);
  const q = amalaka70(cx, cy, zz(t) + 3, rt * 1.15, col);
  if (mini) kalash70(cx, cy, zz(t) + 3 + Math.max(4, rt * 1.15 * 26) * 1.15, 1.15);
  return zz(t) + 3 + Math.max(4, rt * 1.15 * 26) * 1.15 + 12;
}
// stepped pyramidal mandap roof (samvarana) with a bell finial
function samvarana70(x0, y0, x1, y1, z, col, tiers = 3) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let hx = (x1 - x0) / 2, hy = (y1 - y0) / 2;
  for (let i = 0; i < tiers; i++) {
    const nx = hx * .78, ny = hy * .78, h = 8 - i;
    frust70(cx, cy, hx, hy, nx, ny, z, z + h, sh70(col, 16), sh70(col, -26), sh70(col, -2));
    frust70(cx, cy, nx + .14, ny + .14, nx, ny, z + h, z + h + 2.5, sh70(col, 20), sh70(col, -34), sh70(col, -12));
    hx = nx * .92; hy = ny * .92; z += h + 2.5;
  }
  frust70(cx, cy, hx, hy, hx * .2, hy * .2, z, z + 10, null, sh70(col, -18), sh70(col, 6));
  kalash70(cx, cy, z + 9, .9);
  return z + 22;
}

// ---- the Hemadpanti / Nagara temple ------------------------------------------------------------------------------
function temple70(b, T) {
  const [x, y, w, d] = b, [st, up] = T.pal, small = T.layout === 'small', grand = T.layout === 'grand';
  const pl = small ? 9 : 12, cx = x + w / 2, fd = y + d - 1; // plinth front edge
  // jagati: plinth with mouldings, then steps at the front
  prism70(x, y, w, d - 1, 0, pl, sh70(st, 26), sh70(st, -20), sh70(st, 2));
  band70(x, y, w, d - 1, 3, sh70(st, -38)); band70(x, y, w, d - 1, pl - 2.5, sh70(st, 34), .9);
  const s = Math.min(w * .5, grand ? 3.6 : 3), sx = cx - s / 2, sy = y + .55, scy = sy + s / 2;
  // garbhagriha walls with the right-hand bhadra projection and niche
  const Hw = small ? 40 : 54;
  prism70(sx, sy, s, s, pl, pl + Hw, sh70(st, 16), sh70(st, -22), st);
  prism70(sx + s, scy - s * .22, .16, s * .44, pl + 3, pl + Hw - 2, sh70(st, 14), sh70(st, -30), sh70(st, 8));
  const n0 = P70(sx + s + .17, scy - .3, pl + 14), n1 = P70(sx + s + .17, scy + .3, pl + 14), n2 = P70(sx + s + .17, scy + .3, pl + 30), n3 = P70(sx + s + .17, scy - .3, pl + 30);
  quad70(n0, n1, n2, n3, '#2c241e'); band70(sx, sy, s, s, pl + 8, sh70(st, -36)); band70(sx, sy, s, s, pl + Hw - 6, sh70(st, 30));
  frust70(sx + s / 2, scy, s / 2 + .22, s / 2 + .22, s / 2 + .04, s / 2 + .04, pl + Hw, pl + Hw + 4, sh70(st, 24), sh70(st, -30), sh70(st, -6));
  // shikhara
  const H = small ? 84 : grand ? 124 : 108;
  T._top = shikhara70(sx + s / 2, scy, s / 2 + .02, pl + Hw + 4, H, up, small ? 7 : 9, true);
  // sabha mandap: kakshasana wall, pillars over a dark interior, chhajja and stepped roof
  const mx0 = x + .5, mx1 = x + w - .5, my0 = sy + s - .15, my1 = fd - (small ? 1.2 : 1.6);
  prism70(mx0, my0, mx1 - mx0, my1 - my0, pl, pl + 5, sh70(st, 12), sh70(st, -24), sh70(st, 2));
  prism70(mx0 + .08, my0, mx1 - mx0 - .16, my1 - my0 - .08, pl + 5, pl + 19, sh70(st, 18), sh70(st, -18), sh70(st, 6));
  band70(mx0 + .08, my0, mx1 - mx0 - .16, my1 - my0 - .08, pl + 12, sh70(st, -34));
  const Hp = small ? 40 : 50;
  prism70(mx0 + .3, my0, mx1 - mx0 - .6, my1 - my0 - .3, pl + 19, pl + Hp, null, '#2a221c', '#30271f');
  const nx = Math.max(2, Math.round((mx1 - mx0) / 1.05)), ny = Math.max(2, Math.round((my1 - my0) / 1.05)), pc = sh70(st, 22);
  for (let j = 0; j <= ny; j++) { const py = my0 + .2 + j * (my1 - my0 - .5) / ny; prism70(mx1 - .34, py - .1, .2, .2, pl + 19, pl + Hp, null, sh70(pc, -22), pc); }
  for (let i = 0; i <= nx; i++) { const px = mx0 + .1 + i * (mx1 - mx0 - .42) / nx; prism70(px, my1 - .34, .2, .2, pl + 19, pl + Hp, null, sh70(pc, -16), sh70(pc, 6)); prism70(px - .06, my1 - .4, .32, .32, pl + Hp - 4, pl + Hp, sh70(pc, 12), sh70(pc, -20), pc); }
  const mcx = (mx0 + mx1) / 2, mcy = (my0 + my1) / 2, hx = (mx1 - mx0) / 2, hy = (my1 - my0) / 2;
  frust70(mcx, mcy, hx + .42, hy + .42, hx + .02, hy + .02, pl + Hp, pl + Hp + 6, sh70(st, 20), sh70(st, -30), sh70(st, -8));
  samvarana70(mx0 + .2, my0 + .2, mx1 - .2, my1 - .2, pl + Hp + 6, st, small ? 2 : 3);
  // mukha mandap (porch) with two pillars and a small roof
  const px0 = cx - (small ? .8 : 1.05), px1 = cx + (small ? .8 : 1.05), Hq = Hp - 6;
  prism70(px0, my1 - .1, px1 - px0, fd - my1 + .1, pl, pl + 2, sh70(st, 22), sh70(st, -20), st);
  for (const qx of [px0 + .08, px1 - .3]) prism70(qx, fd - .34, .22, .22, pl + 2, pl + Hq, null, sh70(pc, -16), sh70(pc, 6));
  prism70(px0 - .12, my1 - .1, px1 - px0 + .24, fd - my1 + .2, pl + Hq, pl + Hq + 4, sh70(st, 22), sh70(st, -28), sh70(st, -4));
  frust70(cx, (my1 + fd) / 2, (px1 - px0) / 2 + .1, (fd - my1) / 2 + .1, .15, .15, pl + Hq + 4, pl + Hq + 14, null, sh70(st, -22), sh70(st, 4));
  // steps
  for (let i = 0; i < 3; i++) prism70(cx - .9, fd + i * .33, 1.8, .34, 0, pl * (3 - i) / 3.4, sh70(st, 30 - i * 4), sh70(st, -14), sh70(st, 4));
}
// lamp tower: tapering shaft ringed with brackets
function deepmalaShape70(b, lit) {
  const [x, y, w] = b, cx = x + w / 2, cy = y + w / 2, st = '#615c54', H = w < 1 ? 92 : 128;
  prism70(x + .06, y + .06, w - .12, w - .12, 0, 7, sh70(st, 24), sh70(st, -22), st);
  prism70(x + .18 * w, y + .18 * w, w * .64, w * .64, 7, 13, sh70(st, 28), sh70(st, -18), sh70(st, 6));
  const b0 = P70(cx, cy, 13), b1 = P70(cx, cy, H), r0 = .25 * w * 33 * zoom, r1 = .15 * w * 33 * zoom;
  const g = ctx.createLinearGradient(b0.x - r0, 0, b0.x + r0, 0); g.addColorStop(0, sh70(st, -26)); g.addColorStop(.62, sh70(st, 16)); g.addColorStop(1, sh70(st, -6));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(b0.x - r0, b0.y); ctx.lineTo(b1.x - r1, b1.y); ctx.lineTo(b1.x + r1, b1.y); ctx.lineTo(b0.x + r0, b0.y); ctx.closePath(); ctx.fill();
  const rows = Math.floor((H - 26) / 8.5);
  for (let k = 0; k < rows; k++) {
    const z = 22 + k * 8.5, t = (z - 13) / (H - 13), rho = (.25 - .1 * t) * w;
    for (let j = 0; j < 7; j++) {
      const phi = (-40 + j * 28 + (k % 2) * 14) * Math.PI / 180, ox = Math.cos(phi), oy = Math.sin(phi);
      const a = P70(cx + ox * rho, cy + oy * rho, z), e = P70(cx + ox * (rho + .17 * w), cy + oy * (rho + .17 * w), z + 1.5);
      line(a, e, sh70(st, -20), 2.1); ellipse(e.x, e.y - .4 * zoom, 1.5, .8, sh70(st, 30));
      if (lit) { circle(e.x, e.y - 2 * zoom, 1.5, '#ffb847'); circle(e.x, e.y - 2.3 * zoom, .75, '#fff3c4'); }
    }
  }
  const top = P70(cx, cy, H);
  ctx.fillStyle = sh70(st, 10); ctx.beginPath(); ctx.ellipse(top.x, top.y, r1 * 1.7, r1 * .7, 0, 0, Math.PI * 2); ctx.fill();
  dome33(cx, cy, H + 1, 4.2 * w, sh70(st, 14), false); kalash70(cx, cy, H + 6, .7);
}
// the vahana in front of the sanctum, facing it (−y)
function vahana70(b, T) {
  const [x, y, w, d] = b, cx = x + w / 2, cy = y + d / 2, st = T.pal[0], kind = T.vahana;
  prism70(x + .08, y + .08, w - .16, d - .16, 0, 5, sh70(st, 26), sh70(st, -20), sh70(st, 2));
  const c = P70(cx, cy, 5), ang = Math.atan2(-TH, TW);
  if (kind === 'garuda') { // garuda stambha
    prism70(cx - .16, cy - .16, .32, .32, 5, 58, null, sh70(st, -18), sh70(st, 10));
    const p = P70(cx, cy, 60); circle(p.x, p.y - 3 * zoom, 4.2, '#c8963c'); ellipse(p.x - 4 * zoom, p.y - 4 * zoom, 4, 1.6, '#a8742a'); ellipse(p.x + 4 * zoom, p.y - 4 * zoom, 4, 1.6, '#a8742a'); circle(p.x, p.y - 8 * zoom, 2.1, '#d9a64a'); return;
  }
  if (kind === 'maruti') { // a small open Maruti shrine: four pillars, a dome, and the sindoor-red Hanuman within
    const pc = sh70(st, 18), r = Math.min(w, d) / 2 - .2;
    for (const [px, py] of [[-1, -1], [1, -1]]) prism70(cx + px * r - .07, cy + py * r - .07, .14, .14, 5, 30, null, sh70(pc, -18), pc);
    const p = P70(cx, cy, 6); ctx.fillStyle = '#c4501c'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 8 * zoom, 4.2 * zoom, 7 * zoom, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0662a'; ctx.beginPath(); ctx.arc(p.x + .5 * zoom, p.y - 17 * zoom, 3 * zoom, 0, Math.PI * 2); ctx.fill();
    line({x: p.x + 3 * zoom, y: p.y - 9 * zoom}, {x: p.x + 7 * zoom, y: p.y - 19 * zoom}, '#7a4a1a', 1.6); circle(p.x + 7.4 * zoom, p.y - 20 * zoom, 2.2, '#d9b25c');
    for (const [px, py] of [[-1, 1], [1, 1]]) prism70(cx + px * r - .07, cy + py * r - .07, .14, .14, 5, 30, null, sh70(pc, -18), pc);
    frust70(cx, cy, r + .14, r + .14, r - .02, r - .02, 30, 34, sh70(st, 24), sh70(st, -26), sh70(st, -4));
    dome33(cx, cy, 34, r * 24, sh70(st, 12), false); kalash70(cx, cy, 34 + r * 24 * 1.05, .6); return;
  }
  ctx.save(); ctx.translate(c.x, c.y); if (kind === 'simha' || kind === 'mushak') ctx.scale(1.45, 1.45);
  if (kind === 'kasav') { // the great brass tortoise of Jejuri
    ctx.rotate(ang); ctx.fillStyle = '#8a6424'; ctx.beginPath(); ctx.ellipse(0, -2 * zoom, 15 * zoom, 9 * zoom, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9963e'; ctx.beginPath(); ctx.ellipse(-1 * zoom, -4 * zoom, 13 * zoom, 7.5 * zoom, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a5520'; ctx.lineWidth = .8 * zoom; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 5 * zoom, -10 * zoom); ctx.lineTo(i * 5 * zoom, 2 * zoom); ctx.stroke(); }
    ctx.fillStyle = '#b5853a'; ctx.beginPath(); ctx.ellipse(16 * zoom, -3 * zoom, 3.4 * zoom, 2.6 * zoom, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return;
  }
  if (kind === 'simha') { // seated lion
    ctx.fillStyle = '#b8873e'; ctx.beginPath(); ctx.ellipse(0, -9 * zoom, 6 * zoom, 9 * zoom, -.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7d4f22'; ctx.beginPath(); ctx.arc(3 * zoom, -18 * zoom, 6 * zoom, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c8964a'; ctx.beginPath(); ctx.arc(4.4 * zoom, -18.6 * zoom, 3.6 * zoom, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2b866'; ctx.beginPath(); ctx.ellipse(-3 * zoom, -4 * zoom, 3 * zoom, 2 * zoom, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return;
  }
  if (kind === 'mushak') {
    ctx.fillStyle = '#3e3a35'; ctx.beginPath(); ctx.ellipse(0, -5 * zoom, 7 * zoom, 4.6 * zoom, ang, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6 * zoom, -8 * zoom, 3.4 * zoom, 2.6 * zoom, ang, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8a33a'; ctx.beginPath(); ctx.arc(2 * zoom, -10.5 * zoom, 2 * zoom, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return;
  }
  // Nandi, couchant, polished black stone, garlanded
  ctx.fillStyle = '#2f2c28'; ctx.beginPath(); ctx.ellipse(-1 * zoom, -6 * zoom, 12 * zoom, 6.4 * zoom, ang, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a4640'; ctx.beginPath(); ctx.ellipse(-2 * zoom, -8.5 * zoom, 9 * zoom, 3.4 * zoom, ang, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#34312c'; ctx.beginPath(); ctx.ellipse(5 * zoom, -11 * zoom, 4.6 * zoom, 4.2 * zoom, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(10 * zoom, -10 * zoom, 3.6 * zoom, 2.7 * zoom, ang, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a3630'; ctx.lineWidth = 1.3 * zoom; ctx.beginPath(); ctx.moveTo(9 * zoom, -12 * zoom); ctx.lineTo(8 * zoom, -16 * zoom); ctx.moveTo(12 * zoom, -12 * zoom); ctx.lineTo(13 * zoom, -16 * zoom); ctx.stroke();
  ctx.fillStyle = '#e8902c'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc((5 + i * 1.1) * zoom, (-7 + Math.sin(i) * 1.2) * zoom, 1.1 * zoom, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#ffffff22'; ctx.beginPath(); ctx.ellipse(-3 * zoom, -10 * zoom, 6 * zoom, 1.6 * zoom, ang, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// stepped kund (temple tank), sunk below the ground
function kund70(b) {
  const [x, y, w, d] = b, st = '#7a7468';
  prism70(x, y, w, d, 0, 3, null, sh70(st, -16), sh70(st, 4));
  // levels from the rim (0) down to the water (n); drawn deepest first so the near ledges cover what lies below them
  const n = 5, E = i => .2 + i * .26, Z = i => 3 - i * 5.5, R = (e, z) => [P70(x + e, y + e, z), P70(x + w - e, y + e, z), P70(x + w - e, y + d - e, z), P70(x + e, y + d - e, z)];
  const wq = R(E(n), Z(n)); quad70(...wq, '#3f6f72');
  const m = P70(x + w / 2, y + d / 2, Z(n)); ellipse(m.x, m.y, (w - 2 * E(n)) * 9, (d - 2 * E(n)) * 3.6, '#5d9093');
  for (let i = n - 1; i >= 0; i--) {
    const e = E(i), e2 = E(i + 1), z = Z(i), z2 = Z(i + 1), c = sh70(st, 26 - i * 8);
    quad70(P70(x + e2, y + e2, z), P70(x + w - e2, y + e2, z), P70(x + w - e2, y + e2, z2), P70(x + e2, y + e2, z2), sh70(c, -4));
    quad70(P70(x + e2, y + e2, z), P70(x + e2, y + d - e2, z), P70(x + e2, y + d - e2, z2), P70(x + e2, y + e2, z2), sh70(c, -22));
    const [a, b2, c2, d2] = R(e, z), [A, B, C, D] = R(e2, z);
    quad70(a, b2, B, A, c); quad70(a, A, D, d2, sh70(c, -6)); quad70(d2, D, C, c2, sh70(c, 8)); quad70(b2, c2, C, B, sh70(c, 4));
  }
}
// ---- Dravidian: vimana with its mandapa, and the gopuram gateway ----------------------------------------------------
function kutaRow70(x0, y0, x1, y1, z, n, col) { // little pavilion-cubes along a parapet edge
  for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u; prism70(x - .14, y - .14, .28, .28, z, z + 4.5, sh70(col, 22), sh70(col, -20), sh70(col, 2)); }
}
function vimana70(b, T) {
  const [x, y, w, d] = b, [st, up] = T.pal, gilt = T.gilt, cx = x + w / 2, pl = 10;
  prism70(x, y, w, d - .9, 0, pl, sh70(st, 24), sh70(st, -20), sh70(st, 2));
  band70(x, y, w, d - .9, 3, sh70(st, -36)); band70(x, y, w, d - .9, pl - 2.5, sh70(st, 30), .9);
  const s = 3.6, sx = cx - s / 2, sy = y + .5, scy = sy + s / 2;
  // sanctum walls with pilasters and a kapota cornice
  prism70(sx, sy, s, s, pl, pl + 44, sh70(st, 16), sh70(st, -22), st);
  for (let i = 1; i < 4; i++) { line(P70(sx + s, sy + i * s / 4, pl + 2), P70(sx + s, sy + i * s / 4, pl + 42), sh70(st, -30), 1); }
  frust70(sx + s / 2, scy, s / 2 + .26, s / 2 + .26, s / 2, s / 2, pl + 44, pl + 50, sh70(st, 22), sh70(st, -34), sh70(st, -10));
  // three talas, each with a parapet of kutas, then griva and dome-shaped shikhara
  let z = pl + 50, h = s / 2;
  for (let t = 0; t < 3; t++) {
    const nh = h * .78;
    frust70(sx + s / 2, scy, h - .05, h - .05, nh, nh, z, z + 15, null, sh70(up, -22 - t * 3), sh70(up, 4 - t * 3));
    kutaRow70(sx + s / 2 - h + .2, scy + h - .2, sx + s / 2 + h - .2, scy + h - .2, z, 3, up);
    kutaRow70(sx + s / 2 + h - .2, scy - h + .2, sx + s / 2 + h - .2, scy + h - .2, z, 3, up);
    z += 15; h = nh;
  }
  const dc = gilt ? '#d4a93e' : sh70(up, 6);
  frust70(sx + s / 2, scy, h * .62, h * .62, h * .55, h * .55, z, z + 8, sh70(up, 14), sh70(up, -20), up);
  dome33(sx + s / 2, scy, z + 8, h * 26, dc, false); kalash70(sx + s / 2, scy, z + 8 + h * 26 * 1.05, 1.1, gilt ? '#f0cd62' : '#d9b25c');
  T._top = z + 8 + h * 26 * 1.05 + 12;
  // mandapa: pillared hall with flat roof and parapet
  const mx0 = x + .45, mx1 = x + w - .45, my0 = sy + s - .1, my1 = y + d - 1.7, Hp = 40;
  prism70(mx0, my0, mx1 - mx0, my1 - my0, pl, pl + 6, sh70(st, 14), sh70(st, -24), sh70(st, 2));
  prism70(mx0 + .3, my0, mx1 - mx0 - .6, my1 - my0 - .3, pl + 6, pl + Hp, null, '#2a221c', '#30271f');
  const pc = sh70(st, 18), nx = Math.round((mx1 - mx0) / 1), ny = Math.round((my1 - my0) / 1);
  for (let j = 0; j <= ny; j++) prism70(mx1 - .34, my0 + .2 + j * (my1 - my0 - .5) / ny - .1, .22, .22, pl + 6, pl + Hp, null, sh70(pc, -22), pc);
  for (let i = 0; i <= nx; i++) prism70(mx0 + .1 + i * (mx1 - mx0 - .42) / nx, my1 - .34, .22, .22, pl + 6, pl + Hp, null, sh70(pc, -16), sh70(pc, 6));
  prism70(mx0 - .1, my0, mx1 - mx0 + .2, my1 - my0 + .1, pl + Hp, pl + Hp + 6, sh70(st, 20), sh70(st, -30), sh70(st, -6));
  kutaRow70(mx0 + .1, my1, mx1 - .1, my1, pl + Hp + 6, Math.round((mx1 - mx0) / 1.2), up);
  kutaRow70(mx1, my0 + .2, mx1, my1, pl + Hp + 6, Math.round((my1 - my0) / 1.2), up);
  for (let i = 0; i < 3; i++) prism70(cx - .9, my1 + i * .3 + .05, 1.8, .32, 0, pl * (3 - i) / 3.2, sh70(st, 28 - i * 4), sh70(st, -14), sh70(st, 4));
}
function gopuram70(b, T) {
  const [x, y, w, d] = b, [st, up] = T.pal, cx = x + w / 2, cy = y + d / 2;
  prism70(x, y, w, d, 0, 6, sh70(st, 24), sh70(st, -20), sh70(st, 2));
  prism70(x + .15, y + .15, w - .3, d - .3, 6, 44, sh70(st, 16), sh70(st, -22), st);
  band70(x + .15, y + .15, w - .3, d - .3, 16, sh70(st, -34)); band70(x + .15, y + .15, w - .3, d - .3, 38, sh70(st, 28));
  // doorway with a lighter frame
  const dx0 = cx - .62, dx1 = cx + .62, fy = y + d - .14;
  quad70(P70(dx0 - .18, fy, 0), P70(dx1 + .18, fy, 0), P70(dx1 + .18, fy, 36), P70(dx0 - .18, fy, 36), sh70(st, 20));
  quad70(P70(dx0, fy + .01, 0), P70(dx1, fy + .01, 0), P70(dx1, fy + .01, 32), P70(dx0, fy + .01, 32), '#2a211a');
  frust70(cx, cy, w / 2 + .1, d / 2 + .1, w / 2 - .12, d / 2 - .12, 44, 49, sh70(st, 20), sh70(st, -34), sh70(st, -8));
  // storeys of painted stucco, each narrower, with niches and a cornice
  let z = 49, hx = w / 2 - .25, hy = d / 2 - .2;
  const tiers = 7;
  for (let t = 0; t < tiers; t++) {
    const nx = hx - w * .04, ny = hy - d * .028, hz = 21 - t * 1.1;
    frust70(cx, cy, hx, hy, nx, ny, z, z + hz, null, sh70(up, -20 - t * 2), sh70(up, 6 - t * 2));
    frust70(cx, cy, nx + .14, ny + .14, nx, ny, z + hz - 3, z + hz, sh70(up, 20), sh70(up, -34), sh70(up, -12));
    const cnt = Math.max(3, Math.round(nx * 2.2));
    for (let i = 0; i < cnt; i++) {
      const u = (i + .5) / cnt, px = cx - nx + 2 * nx * u, q = P70(px, cy + ny + .02, z + hz * .45);
      ellipse(q.x, q.y, 1.5, 2.6, (i + t) % 3 === 0 ? '#8e3b2c' : '#3a2f27');
      if ((i + t) % 4 === 1) circle(q.x, q.y - 4 * zoom, .9, '#c8553d');
    }
    for (let i = 0; i < Math.max(2, Math.round(ny * 2)); i++) { const q = P70(cx + nx + .02, cy - ny + (i + .5) * 2 * ny / Math.max(2, Math.round(ny * 2)), z + hz * .45); ellipse(q.x, q.y, 1.3, 2.4, '#3a2f27'); }
    z += hz; hx = nx; hy = ny;
  }
  // shala barrel-vault roof with a row of kalashas
  const L = hx * .95, ry = hy * .85, segs = 6;
  for (let k = 0; k < segs; k++) {
    const a0 = Math.PI * k / segs, a1 = Math.PI * (k + 1) / segs, y0 = cy + Math.cos(a0) * ry, y1 = cy + Math.cos(a1) * ry, z0 = z + Math.sin(a0) * 13, z1 = z + Math.sin(a1) * 13;
    if (y1 > cy - .01 || k < segs / 2) quad70(P70(cx - L, y0, z0), P70(cx + L, y0, z0), P70(cx + L, y1, z1), P70(cx - L, y1, z1), sh70(up, k < segs / 2 ? -14 + k * 8 : 14 - k * 3));
  }
  const ends = []; for (let k = 0; k <= segs; k++) { const a = Math.PI * k / segs; ends.push(P70(cx + L, cy + Math.cos(a) * ry, z + Math.sin(a) * 13)); }
  poly(ends, sh70(up, 8)); const ec = P70(cx + L + .01, cy, z + 5); ellipse(ec.x, ec.y, 3.4, 4.2, '#3a2f27');
  for (let i = 0; i < 7; i++) kalash70(cx - L + (i + .5) * 2 * L / 7, cy, z + 13, .8, '#d9b25c');
  T._gtop = z + 22;
}
// ---- live layer: flags, bells, lamp glow and festival dressing ------------------------------------------------------
function lamps70() { const n = darkness(); return n > .35 || (n > .08 && !!festLamps70()); }
function live70(b, T, lit) {
  const [x, y, w, d] = b, k = b[4], t = frameTime / 1000, n = darkness();
  if (k === 'temple70' || k === 'vimana70') {
    const s = Math.min(w * .5, T.layout === 'grand' ? 3.6 : 3), cx = x + w / 2, scy = y + .55 + (k === 'vimana70' ? 1.8 : s / 2);
    if (T._top) flag33(cx + .05, scy - .05, T._top - 8, 30, T.pal[2]);
    const fy = y + d - 1, pz = T.layout === 'small' ? 40 : 52, bell = P70(cx, fy - .2, pz - 6), sw = Math.sin(t * 2.2 + x) * 1.2 * zoom;
    line({x: bell.x, y: bell.y - 6 * zoom}, {x: bell.x + sw, y: bell.y}, '#5a4630', .8);
    ctx.fillStyle = '#c99a3e'; ctx.beginPath(); ctx.moveTo(bell.x + sw - 2.6 * zoom, bell.y + 4 * zoom); ctx.quadraticCurveTo(bell.x + sw, bell.y - 3 * zoom, bell.x + sw + 2.6 * zoom, bell.y + 4 * zoom); ctx.closePath(); ctx.fill();
    if (fest70()) { // toran of mango leaves and marigolds across the porch
      const a = P70(cx - 1.1, fy, pz - 4), c = P70(cx + 1.1, fy, pz - 4);
      for (let i = 0; i <= 10; i++) { const u = i / 10, px = a.x + (c.x - a.x) * u, py = a.y + (c.y - a.y) * u + Math.sin(u * Math.PI) * 4 * zoom; circle(px, py, 1.4, i % 2 ? '#3f7a34' : '#f0a030'); }
    }
    if (n > .25 || festLamps70()) { // diyas along the plinth (their glow is added after the night shade, see post70)
      if (festLamps70()) for (let i = 0; i < 9; i++) { const p = P70(x + .3 + i * (w - .6) / 8, fy + .02, T.layout === 'small' ? 9 : 12); circle(p.x, p.y - 1.5 * zoom, 1.3, '#ffcf6a'); }
    }
  } else if (k === 'gopuram70' && T._gtop) {
    flag33(x + w / 2, y + d / 2, T._gtop - 4, 22, T.pal[2]);
  }
}
// Lamp light is added after the whole scene (and its night shade) is drawn: one extra animation-frame callback that
// runs only on frames the game actually rendered, only at night or on lamp festivals, and only for temples in view.
// (Re-queued from a 0 ms timer so this callback always follows the game loop's own requestAnimationFrame.)
let postFrame70 = -1;
const queuePost70 = () => requestAnimationFrame(post70);
function post70() {
  setTimeout(queuePost70, 0);
  if (typeof state === 'undefined' || !state || loading13 || frameTime === postFrame70) return;
  postFrame70 = frameTime;
  const n = darkness(), fest = festLamps70();
  if (!PARTS70[state.zone] || (n < .3 && !(fest && n > .08)) || viewMode !== 'iso' || zone().indoor || combat || document.body.classList.contains('cinematic-active')) return;
  const a = Math.max(n, fest ? .55 : 0), t = frameTime / 1000;
  ctx.save(); ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0); ctx.globalCompositeOperation = 'lighter';
  const parts = PARTS70[state.zone]; if (!parts) return;
  for (const b of parts) {
    if (Math.abs(b[0] - cam.x) > 30 || Math.abs(b[1] - cam.y) > 30) continue;
    const k = b[4], fl = .82 + .18 * Math.sin(t * 9 + b[0] * 3);
    if (k === 'deepmala70') { const H = b[2] < 1 ? 92 : 128, c = b[0] + b[2] / 2, e = b[1] + b[2] / 2; glowAt70(c, e, H * .55, H * .55, a * .45 * fl); glowAt70(c, e, H * .28, H * .36, a * .3 * fl); }
    else if (k === 'temple70' || k === 'vimana70') glowAt70(b[0] + b[2] / 2, b[1] + b[3] - 1.2, 18, 34, a * .5 * fl);
    else if (k === 'gopuram70') glowAt70(b[0] + b[2] / 2, b[1] + b[3], 14, 30, a * .4 * fl);
  }
  ctx.restore();
}
function glowAt70(x, y, z, r, al) { const p = P70(x, y, z); ctx.globalAlpha = Math.min(1, al); ctx.drawImage(glow37, p.x - r * zoom, p.y - r * zoom, 2 * r * zoom, 2 * r * zoom); }
setTimeout(queuePost70, 0);

// ---- sprite cache: static art is drawn once per zoom level, then blitted ---------------------------------------------
const SPR70 = new Map(); // b[6]+':'+kind+':'+lit → {zoom, dpr, c, dx, dy, w, h}
const DRAW70 = {temple70, vimana70, gopuram70, vahana70, kund70: (b) => kund70(b), deepmala70: (b, T, lit) => deepmalaShape70(b, lit)};
const SPRH70 = {temple70: 300, vimana70: 210, gopuram70: 280, deepmala70: 150, vahana70: 80, kund70: 30};
let sprZone70 = '';
function key70(b, lit) { if (!b._k70) { b._k70 = b[6] + ':' + b[4] + ':' + b[0] + ',' + b[1]; b._k70l = b._k70 + '+'; } return lit ? b._k70l : b._k70; }
function blit70(b, T, lit) {
  if (sprZone70 !== state.zone) { SPR70.clear(); sprZone70 = state.zone; }
  const key = key70(b, lit);
  const a = P70(b[0], b[1], 0); let s = SPR70.get(key);
  if (!s || s.zoom !== zoom || s.dpr !== size.dpr) {
    const [x, y, w, d] = b, L = P70(x, y + d, 0), R = P70(x + w, y, 0), B = P70(x + w, y + d, 0);
    const ox = Math.floor(Math.min(L.x, a.x) - 24 * zoom), ex = Math.ceil(Math.max(R.x, B.x) + 24 * zoom);
    const oy = Math.floor(Math.min(a.y, R.y, L.y) - SPRH70[b[4]] * zoom), ey = Math.ceil(Math.max(B.y, L.y, R.y) + 24 * zoom), cw = ex - ox, ch = ey - oy;
    if (cw <= 0 || ch <= 0 || cw * ch > 1400 * 1400) { DRAW70[b[4]](b, T, lit); return; }
    const c = s?.c || document.createElement('canvas'); c.width = Math.ceil(cw * size.dpr); c.height = Math.ceil(ch * size.dpr);
    const g = c.getContext('2d'); g.setTransform(size.dpr, 0, 0, size.dpr, -ox * size.dpr, -oy * size.dpr);
    try { withCtx37(g, () => DRAW70[b[4]](b, T, lit)); } catch (e) { console.warn('faith70 sprite', e); }
    s = {zoom, dpr: size.dpr, c, dx: ox - a.x, dy: oy - a.y, w: cw, h: ch}; SPR70.set(key, s);
    if (SPR70.size > 24) SPR70.delete(SPR70.keys().next().value);
  }
  ctx.drawImage(s.c, a.x + s.dx, a.y + s.dy, s.w, s.h);
}
// RENDER33 entry for every part: cached art, then the live layer (flags, lamps, glow)
function part70(b) {
  const T = T70[String(b[6]).slice(8)]; if (!T) return;
  const lit = b[4] === 'deepmala70' && lamps70();
  const hs = heightScale42; heightScale42 = 1; // art is authored at true pixel heights (runtime/520 scales houses)
  try { blit70(b, T, lit); live70(b, T, lit); } finally { heightScale42 = hs; }
}
for (const k of Object.keys(DRAW70)) RENDER33[k] = part70;

// ---- the festival year ------------------------------------------------------------------------------------------
// The game year is 24 days: Sowing (days 1–6, June–July), Monsoon growth (7–12), Ripening (13–18), Harvest/fallow (19–24).
// Festivals sit where they fall in the Marathi calendar. where = temple ids where the festival is kept with special honour.
const FEST70 = [
  {id: 'ashadhi', day: 3, name: 'Ashadhi Ekadashi', icon: '🚩', where: ['vitthal', 'dehu'], boon: {stam: 8, regen: 2}, text: 'The wari reaches Pandharpur: the dindis of the saints arrive singing, and the town fills with warkaris for darshan of Vitthal.'},
  {id: 'ganesh', day: 8, name: 'Ganesh Chaturthi', icon: '🐘', where: ['kasba'], boon: {xp: .08}, text: 'Ganapati is welcomed into every home with modak, durva grass and aarti; in Pune the Kasba Ganapati is honoured first.'},
  {id: 'navratri', day: 12, name: 'Navratri', icon: '🪔', where: ['tuljapur', 'pratapgad', 'ambabai'], lamps: true, boon: {dmg: .06, def: 1}, text: 'Nine nights of the Goddess. Lamps burn before Bhavani at Tuljapur and Pratapgad, and the ghat is kept with songs and gondhal.'},
  {id: 'dussehra', day: 13, name: 'Dussehra · Simollanghan', icon: '⚔', where: ['tuljapur', 'pratapgad'], boon: {dmg: .1, crit: .04}, text: 'Weapons and horses are worshipped, apta leaves are exchanged as “gold”, and the army crosses the boundary (simollanghan): campaigns traditionally began after Dussehra.'},
  {id: 'diwali', day: 15, name: 'Diwali', icon: '🪔', lamps: true, boon: {coin: .15, xp: .05}, text: 'Rows of lamps on every sill and deepmala; fresh rangoli, faral sweets and new accounts for the merchants.'},
  {id: 'kartiki', day: 16, name: 'Kartiki Ekadashi · Tripurari Purnima', icon: '🪔', where: ['vitthal', 'dehu'], lamps: true, boon: {stam: 6, regen: 2}, text: 'The second great wari to Pandharpur, and on the full moon every deepmala is lit for Tripurari.'},
  {id: 'champa', day: 18, name: 'Champa Shashti', icon: '✺', where: ['jejuri'], boon: {crit: .06}, text: 'The festival of Khandoba at Jejuri, ending six days of worship; the hill turns gold with bhandara.'},
  {id: 'sankranti', day: 19, name: 'Makar Sankranti', icon: '🌞', boon: {regen: 3}, text: '“Til-gul ghya, god god bola” — take sesame and jaggery, and speak sweetly. Old quarrels are let go.'},
  {id: 'shivratri', day: 20, name: 'Mahashivratri', icon: '🔱', where: ['raireshwar', 'jagadishwar', 'grishneshwar', 'bhimashankar', 'mallikarjuna', 'jalakandeswarar'], lamps: true, boon: {regen: 5, def: 1}, text: 'The night of Shiva: fasting, bel leaves and a night-long vigil at the Jyotirlingas.'},
  {id: 'shimga', day: 21, name: 'Shimga (Holi)', icon: '🔥', boon: {stam: 6}, text: 'The spring festival of the Konkan: a bonfire for Holika, palkhis of the village deities dancing through the lanes, and colours the day after.'},
  {id: 'padwa', day: 22, name: 'Gudi Padwa', icon: '🎋', boon: {xp: .05, coin: .05}, text: 'The Marathi new year: a gudi — a cloth, neem and a brass pot raised on a pole — at every door.'},
  {id: 'ramnavami', day: 23, name: 'Ram Navami', icon: '🏹', where: ['sajjangad'], boon: {def: 2, dmg: .04}, text: 'The birth of Shri Ram, kept with special devotion at the maths of Samarth Ramdas.'}
];
const yearDay70 = () => ((Math.max(1, state.days) - 1) % 24 + 24) % 24, yearNo70 = () => Math.floor((Math.max(1, state.days) - 1) / 24);
let festMemo70 = -1, festNow70 = null;
function fest70() { if (state.days !== festMemo70) { festMemo70 = state.days; const d = yearDay70(); festNow70 = FEST70.find(f => f.day === d) || null; } return festNow70; }
function festLamps70() { const f = fest70(); return !!(f && f.lamps); }
function daysTo70(f) { return (f.day - yearDay70() + 24) % 24; }

// ---- state ------------------------------------------------------------------------------------------------------
// state.faith050 = {seen: {temple: day}, last: {temple: day}, fest: {festival: year}, told: day, n: offerings}
function cleanFaith50(r) {
  const o = {seen: {}, last: {}, fest: {}, told: 0, n: 0}, num = v => Number.isFinite(v) ? Math.max(0, Math.floor(v)) : null;
  if (!r || typeof r !== 'object') return o;
  for (const k of ['seen', 'last', 'fest']) if (r[k] && typeof r[k] === 'object') for (const [id, v] of Object.entries(r[k]).slice(0, 200)) if (typeof id === 'string' && id.length < 40 && num(v) !== null) o[k][id] = num(v);
  o.told = num(r.told) || 0; o.n = num(r.n) || 0;
  return o;
}
function faith70() { return state.faith050 ??= cleanFaith50(null); }

// ---- darshan ----------------------------------------------------------------------------------------------------
const aarti70 = () => { const m = state.minute; return m >= 330 && m < 450 ? 'Kakad aarti at dawn' : m >= 1080 && m < 1200 ? 'Sandhya aarti at dusk' : ''; };
const LEAF70 = {shiva: 'bel leaves', jyotirlinga: 'bel leaves', ganapati: 'durva grass', vitthal: 'tulsi leaves', vishnu: 'tulsi leaves', ram: 'tulsi leaves', khandoba: 'bel leaves', bhavani: 'kumkum and green bangles', tulja: 'kumkum and green bangles', ambabai: 'kumkum and green bangles'};
function boonOf70(T, strong) {
  const [, icon, bname, mods] = DEITY70[T.deity], m = {};
  for (const [k, v] of Object.entries(mods)) m[k] = strong ? (k === 'def' || k === 'regen' || k === 'stam' ? Math.round(v * 1.5) : Math.round(v * 150) / 100) : v;
  return {name: bname, icon, src: T.name + (strong ? ' · aarti' : ''), days: strong ? 2 : 1, mods: m};
}
function darshan70(tid, note = '') {
  const T = T70[tid]; if (!T) return;
  const F = faith70(), done = F.last[tid] === state.days, [dname, , bname, , bdesc] = DEITY70[T.deity], aa = aarti70(), f = fest70();
  if (!F.seen[tid]) { F.seen[tid] = state.days || 1; Codex50.unlock('tm_' + tid); Codex50.unlock('dv_' + ({jyotirlinga: 'shiva', tulja: 'bhavani'}[T.deity] || T.deity)); Codex50.unlock('cu_darshan'); if (T.vahana === 'nandi' || T.layout !== 'dravida') Codex50.unlock('cu_deepmala'); if (T.layout === 'dravida') Codex50.unlock('cu_gopuram'); if (T.deity === 'jyotirlinga') Codex50.unlock('cu_jyotirlinga'); save(); }
  const offers = done ? btn('Darshan received today', 'Return tomorrow for another blessing', '', true) :
    (aa ? btn('Join the ' + aa.toLowerCase(), 'Lamps circle the deity, conch and bells · a stronger, longer blessing', 'faith70:offer:' + tid + ':aarti', false, true) : '') +
    btn('Offer a marigold garland', count('garland') ? 'From your satchel' : '2 coins to the flower seller', 'faith70:offer:' + tid + ':garland', !count('garland') && state.coins < 2, !aa) +
    btn('Offer ' + (LEAF70[T.deity] || 'flowers'), count('herb') ? '1 medicinal herb from your satchel' : 'Needs 1 medicinal herb', 'faith70:offer:' + tid + ':herb', count('herb') < 1) +
    btn('Pour oil for the lamps', count('lampOil') ? 'From your satchel' : '3 coins for oil from the flower seller', 'faith70:offer:' + tid + ':oil', !count('lampOil') && state.coins < 3) +
    btn('Give dakshina', '5 coins for the temple and the poor', 'faith70:offer:' + tid + ':coin', state.coins < 5);
  const festLine = f ? `<p class="faith70-fest"><b>${esc(f.icon + ' ' + f.name)}</b> <span>${f.where?.includes(tid) ? 'Kept here with special honour today.' : 'A festival today.'}</span> <span>${esc(f.text)}</span></p>` : '';
  open(`<div class="tag"><span>Darshan</span> · <span>${esc(dname)}</span> · <span>${esc(name14(T.z))}</span></div><h1>${esc(T.name)}</h1>${note ? `<p class="reply27">${esc(note)}</p>` : ''}
    <p>${esc(T.codex[1])}</p>${festLine}
    <div class="faith70-boon"><b>${esc(DEITY70[T.deity][1] + ' ' + bname)}</b><small>${esc(bdesc)} · ${Object.entries(DEITY70[T.deity][3]).map(([k, v]) => boonText50(k, v)).join(', ')}</small></div>
    <p class="note">${aa ? esc(aa === 'Kakad aarti at dawn' ? 'The kakad aarti is being sung now.' : 'The evening aarti is being sung now.') : 'Aarti is sung at dawn (5:30–7:30) and at dusk (18:00–20:00); come then for a stronger blessing.'}</p>
    ${btn('Ring the temple bell', 'Announce yourself to the deity', 'faith70:bell:' + tid)}${offers}${btn('Close', '', 'close')}`);
}
function offer70(tid, kind) {
  const T = T70[tid], F = faith70(); if (!T || F.last[tid] === state.days) return;
  const site = SITE70[tid]; if (!site || state.zone !== T.z || Math.hypot(state.x - site.door[0], state.y - site.door[1]) > 4.5) { notify('Stand before the temple to offer darshan.'); return; }
  const aa = aarti70();
  if (kind === 'aarti' && !aa) return;
  if (kind === 'garland') { if (count('garland')) state.items.garland--; else if (state.coins >= 2) state.coins -= 2; else return; }
  if (kind === 'herb') { if (count('herb') < 1) return; state.items.herb--; }
  if (kind === 'oil') { if (count('lampOil')) state.items.lampOil--; else if (state.coins >= 3) state.coins -= 3; else return; }
  if (kind === 'coin') { if (state.coins < 5) return; state.coins -= 5; }
  F.last[tid] = state.days; F.n++;
  const strong = kind === 'aarti' || (!!aa && kind !== 'coin');
  Boons50.add('darshan_' + T.deity, boonOf70(T, strong));
  if (strong) { Codex50.unlock('cu_aarti'); chime70('conch'); } else chime70('bell');
  let extra = '';
  const f = fest70();
  if (f && F.fest[f.id] !== yearNo70() + 1) { // festival blessing once per festival a year (stored as year + 1)
    F.fest[f.id] = yearNo70() + 1; const home = f.where?.includes(tid);
    Boons50.add('fest_' + f.id, {name: f.name + ' blessing', icon: f.icon, src: 'Festival' + (home ? ' · ' + T.name : ''), days: home ? 3 : 2, mods: f.boon});
    Codex50.unlock('fe_' + f.id); extra = ' The festival blessing of ' + f.name + ' is upon you' + (home ? ', doubly so in this temple.' : '.');
  }
  const seenAll = TEMPLE70.filter(t => SITE70[t.id]).every(t => F.seen[t.id]);
  if (seenAll && !Boons50.has('tirtha')) { Boons50.add('tirtha', {name: 'Tirtha-yatri', icon: '🕉', src: 'Every great temple of the realm', days: 10, mods: {regen: 3, stam: 3, xp: .05}}); extra += ' You have taken darshan at every great temple of the realm — a true tirtha-yatri.'; }
  log('Darshan · ' + T.name); save(); refresh();
  const lines = {aarti: 'You stand with the devotees as the lamps circle the deity. The conch sounds; bells ring from every pillar.', garland: 'The marigolds are placed at the deity’s feet; the priest returns a flower and a pinch of prasad.',
    herb: 'You lay the ' + (LEAF70[T.deity] || 'leaves') + ' before the deity and touch your forehead to the threshold.', oil: 'You pour oil into the great lamp; its flame steadies and brightens.', coin: 'You place the dakshina in the priest’s plate; the temple feeds the poor at noon.'};
  darshan70(tid, lines[kind] + extra);
}

// ---- people at the temples ----------------------------------------------------------------------------------------
const PIL_LINES70 = ['“Since dawn I have waited in the line. One glimpse of the deity, and the whole road was worth it.”',
  '“Vitthala, Vitthala! We walked from Alandi with the dindi — twenty days, and not one blister I remember.”',
  '“My grandmother made this pilgrimage, and her mother before her. Now it is my turn.”',
  '“Ring the bell as you enter, Raje — so the deity knows a guest has come.”',
  '“They say the deepmalas here are lit on Tripurari Purnima. Hundreds of flames, like a tree of stars.”',
  '“Ram Krishna Hari! The saints say God lives wherever the poor are fed.”'];
function faithInteract70(id) {
  if (!String(id).startsWith('faith70_') || modal || busy || combat) return false;
  const a = getActor(id); if (!a) return false;
  if (dist(a) > 2.05) { go(id); return true; }
  const [, role, ...rest] = id.split('_');
  if (a.type === 'faith70') { darshan70(a.temple); return true; }
  const tid = role === 'pil' ? rest.slice(0, -1).join('_') : rest.join('_'), T = T70[tid]; if (!T) return false;
  if (role === 'priest') { darshan70(tid, `${priestName70(T)}: “Welcome to the house of ${DEITY70[T.deity][0]}. Ring the bell, and come before the deity.”`); return true; }
  if (role === 'seller') {
    open(`<div class="dialogue-head">${portraitMarkup(id)}<div><div class="tag">Flowers · ${esc(T.name)}</div><h1>Flower seller</h1></div></div><p class="reply27">“Fresh marigolds, Raje, and oil for the lamps. Every offering is a little kindness to the deity.”</p>
      ${btn('Buy a marigold garland', '2 coins', 'faith70:buy:' + tid + ':garland', state.coins < 2, true)}${btn('Buy lamp oil', '3 coins', 'faith70:buy:' + tid + ':lampOil', state.coins < 3)}${btn('Close', '', 'close')}`);
    return true;
  }
  if (role === 'pil') {
    const f = fest70(), line = f && Math.random() < .5 ? `“${f.name} today! ${f.text}”` : PIL_LINES70[(state.days + id.length + Math.floor(state.minute / 60)) % PIL_LINES70.length];
    open(`<div class="dialogue-head">${portraitMarkup(id)}<div><div class="tag">Pilgrim · ${esc(T.name)}</div><h1>${esc(a.name)}</h1></div></div><p class="reply27">${esc(line)}</p>${btn('Continue', '', 'close', false, true)}`);
    return true;
  }
  return false;
}
INTERACT50.push(faithInteract70);
ACT50.faith70 = k => {
  const [, verb, a, b] = String(k).split(':');
  if (verb === 'panel') return faithPanel70();
  if (verb === 'offer') return offer70(a, b);
  if (verb === 'bell') { chime70('bell'); notify('The bell rings out over the courtyard.'); return; }
  if (verb === 'buy') { const price = b === 'garland' ? 2 : 3; if (state.coins < price || !ITEMS[b]) return; state.coins -= price; state.items[b] = count(b) + 1; save(); refresh(); notify('Bought · ' + ITEMS[b][0]); return; }
  if (verb === 'travel') { close(); storyTravel(a); return; }
  if (verb === 'codex') return Codex50.open('temples');
};
ITEMS.garland = ['Marigold garland', 'An offering for darshan at a temple', 2];
ITEMS.lampOil = ['Lamp oil', 'Oil for the temple lamps', 3];

// ---- Temples & pilgrimage panel (More menu) ---------------------------------------------------------------------
function faithPanel70() {
  const F = faith70(), f = fest70(), list = TEMPLE70.filter(t => SITE70[t.id]);
  const row = T => { const seen = F.seen[T.id], [dname, icon, bname] = DEITY70[T.deity], open = unlockedZones().includes(T.z);
    return `<div class="saga50-row ${seen ? 'done' : ''}"><div><b>${seen ? esc(icon) + ' ' : '◇ '}${esc(seen || open ? T.name : 'Unknown shrine')}</b><small><span>${esc(name14(T.z))}</span> · <span>${esc(dname)}</span> · <span>${seen ? esc(bname) : open ? 'Not yet visited' : 'Region not yet open'}</span>${seen && F.last[T.id] === state.days ? ' · <span>Darshan received today</span>' : ''}</small></div>${open && T.z !== state.zone ? `<button data-action="faith70:travel:${T.z}">Travel</button>` : ''}</div>`; };
  const cal = FEST70.slice().sort((a, b) => daysTo70(a) - daysTo70(b)).map(x => `<div class="saga50-row ${x === f ? 'active' : ''}"><div><b>${esc(x.icon + ' ' + x.name)}</b><small>${esc(x.text)}</small></div><span>${x === f ? 'today' : daysTo70(x) === 1 ? 'tomorrow' : 'in ' + daysTo70(x) + ' days'}</span></div>`).join('');
  const act = Boons50.active().filter(b => /^(darshan_|fest_|tirtha)/.test(b.id));
  open(`<div class="tag">Faith of the Maratha country</div><h1>Temples & pilgrimage</h1>
    <p>Take darshan at the great temples for a deity’s blessing — once a day at each temple, stronger at the dawn and dusk aarti. Festivals follow the year: one season lasts six days.</p>
    ${f ? `<p class="faith70-fest"><b>${esc(f.icon + ' ' + f.name)}</b> <span>${esc(f.text)}</span> <span>Take darshan at any temple for the festival blessing.</span></p>` : ''}
    <h3>Temples · ${list.filter(t => F.seen[t.id]).length} / ${list.length} visited</h3>${list.map(row).join('')}
    <h3>Blessings now</h3>${act.map(b => `<div class="saga50-row"><div><b>${esc(b.icon + ' ' + b.name)}</b><small>${esc(b.src)} · ${Object.entries(b.mods).map(([k, v]) => boonText50(k, v)).join(' · ')}</small></div><span>${Math.max(0, Math.ceil((b.until - nowDay50()) * 24))} h</span></div>`).join('') || '<p class="note">No temple blessing at present.</p>'}
    <h3>Festival calendar · day ${yearDay70() + 1} of 24</h3>${cal}
    ${btn('Temples in the Codex', 'History of every shrine you have visited', 'faith70:codex')}${btn('Close', '', 'close')}`);
}
more10.addEventListener('click', () => { if (modal && /More|Adventure menu/.test($('content')?.querySelector('h1')?.textContent || '')) $('content').insertAdjacentHTML('beforeend', btn('Temples & pilgrimage', 'Darshan, blessings and the festival calendar', 'faith70:panel')); });

// ---- bells and conch (music bus; only when music is on and the player is near a temple) ---------------------------
function chime70(kind) {
  if (!musicOn || !audioCtx || !musicBus || audioCtx.state !== 'running') return;
  const ac = audioCtx, t = ac.currentTime + .02;
  try {
    if (kind === 'bell') {
      for (const [m, a, dur] of [[1, .055, 2.6], [2.76, .025, 1.6], [5.4, .014, 1.1], [8.93, .008, .7]]) {
        const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = 612 * m;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(a, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
        o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + .05);
      }
    } else { // shankh: a rising, breathy horn tone
      const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o2.type = 'triangle'; o.frequency.setValueAtTime(218, t); o.frequency.linearRampToValueAtTime(236, t + .5); o2.frequency.setValueAtTime(436, t); o2.frequency.linearRampToValueAtTime(472, t + .5);
      f.type = 'lowpass'; f.frequency.value = 1100; f.Q.value = 2;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.045, t + .45); g.gain.setValueAtTime(.045, t + 1.6); g.gain.exponentialRampToValueAtTime(.0001, t + 2.3);
      o.connect(f); o2.connect(f); f.connect(g); g.connect(musicBus); o.start(t); o2.start(t); o.stop(t + 2.4); o2.stop(t + 2.4);
    }
  } catch (e) {}
}
let ambient70 = 0, conchDone70 = '';
function nearTemple70() { for (const T of TEMPLE70) { const s = SITE70[T.id]; if (s && s.z === state.zone && Math.hypot(state.x - s.door[0], state.y - s.door[1]) < 16) return T; } return null; }

// ---- festival announcements, crowds and ambience (one slow timer) ---------------------------------------------------
let festDay70 = -1;
// festival rangoli before every temple door (a ground feature, drawn with the town plan; nothing solid)
function rangoli70(on) {
  if (typeof ground33 === 'undefined') return;
  for (const [tid, s] of Object.entries(SITE70)) {
    const g = ground33[s.z] ??= [], i = g.findIndex(e => e.rangoli70 === tid);
    if (on && i < 0) g.push({k: 'court', r: [s.door[0] - 1.1, s.door[1] - .2, 2.2, 1.1], rangoli70: tid}); else if (!on && i >= 0) g.splice(i, 1);
  }
}
setInterval(() => {
  if (typeof state === 'undefined' || !state || loading13 || document.hidden) return;
  try {
    const F = faith70();
    if (state.days !== festDay70) {
      const first = festDay70 < 0; festDay70 = state.days; const f = fest70(); rangoli70(!!f);
      if (f && F.told !== state.days && !first) { F.told = state.days; notify(f.icon + ' ' + f.name); log('Festival · ' + f.name); Codex50.unlock('fe_' + f.id); }
      else if (f && first) F.told = state.days;
    }
    const T = !modal && !combat && nearTemple70();
    if (T && ++ambient70 % 7 === 0 && Math.random() < .55) chime70('bell');
    const aa = aarti70(), key = state.days + ':' + (aa ? aa[0] : '') + ':' + (T ? T.id : '');
    if (T && aa && conchDone70 !== key) { conchDone70 = key; chime70('conch'); }
  } catch (e) { console.warn('faith70', e); }
}, 1000);

// ---- Codex ------------------------------------------------------------------------------------------------------
for (const T of TEMPLE70) Codex50.define('tm_' + T.id, {cat: 'temples', title: T.codex[0], text: T.codex[1], src: T.codex[2]});
for (const f of FEST70) Codex50.define('fe_' + f.id, {cat: 'festivals', title: f.name, text: f.text, src: 'https://en.wikipedia.org/wiki/' + ({ashadhi: 'Shayani_Ekadashi', ganesh: 'Ganesh_Chaturthi', navratri: 'Navaratri', dussehra: 'Vijayadashami', diwali: 'Diwali', kartiki: 'Prabodhini_Ekadashi', champa: 'Champa_Shashti', sankranti: 'Makar_Sankranti', shivratri: 'Maha_Shivaratri', shimga: 'Holi', padwa: 'Gudi_Padwa', ramnavami: 'Rama_Navami'}[f.id])});
for (const [id, title, text, src] of [
  ['cu_darshan', 'Darshan', 'To “see and be seen by” the deity: the devotee rings the bell, bows at the threshold of the sanctum and makes a small offering — flowers, leaves, a lamp or coins.', 'https://en.wikipedia.org/wiki/Darśana'],
  ['cu_aarti', 'Aarti', 'Lamps are waved before the deity while a hymn is sung, with bells and the conch. Maharashtra’s temples keep the kakad aarti before dawn and the evening aarti at dusk.', 'https://en.wikipedia.org/wiki/Arti_(Hinduism)'],
  ['cu_deepmala', 'Deepmala', 'The tall stone lamp towers in front of Maharashtra’s temples, ringed with brackets for oil lamps. On Tripurari Purnima and at Diwali every bracket holds a flame.', 'https://en.wikipedia.org/wiki/Deepastambha'],
  ['cu_gopuram', 'Gopuram', 'The towering gateway of a south Indian temple, rising in storeys of carved and painted stucco to a barrel-vaulted crown lined with kalashas.', 'https://en.wikipedia.org/wiki/Gopuram'],
  ['cu_jyotirlinga', 'The Jyotirlingas', 'Twelve shrines where Shiva is worshipped as a pillar of light. Three stand in this land: Bhimashankar in the Sahyadri, Grishneshwar near Ellora and Mallikarjuna at Srisailam.', 'https://en.wikipedia.org/wiki/Jyotirlinga'],
  ['cu_wari', 'The wari', 'The walking pilgrimage of the Varkari tradition to Pandharpur, more than seven centuries old. Dindis carry the paduka of the saints — Dnyaneshwar from Alandi, Tukaram from Dehu — singing abhangs all the way.', 'https://en.wikipedia.org/wiki/Pandharpur_Wari'],
  ['cu_kirtan', 'Kirtan and abhang', 'Devotional singing led by a kirtankar with veena and cymbals. The abhangs of Tukaram, in plain Marathi, were sung by farmers, potters and kings alike.', 'https://en.wikipedia.org/wiki/Abhanga'],
  ['cu_bhandara', 'Bhandara', 'Turmeric powder showered on Khandoba and his devotees at Jejuri, so that the steps, the deepmalas and the pilgrims all turn gold.', 'https://en.wikipedia.org/wiki/Jejuri'],
  ['cu_respect', 'Respect for every faith', 'Khafi Khan, a Mughal historian hostile to Shivaji, recorded that he forbade harm to mosques, the Quran and women, and that any Quran that came into his hands was given respectfully to a Muslim. He also endowed shrines and supported Sufi and Hindu holy men alike.', 'https://en.wikipedia.org/wiki/Shivaji#Religious_policy']
]) Codex50.define(id, {cat: id === 'cu_darshan' || id === 'cu_aarti' || id === 'cu_jyotirlinga' || id === 'cu_gopuram' || id === 'cu_deepmala' ? 'temples' : 'customs', title, text, src});

for (const [k, title, text, src] of [
  ['shiva', 'Shiva (Mahadev)', 'Worshipped in the Shaiva tradition as the linga in the sanctum; the bull Nandi sits facing every Shiva shrine. Most hill-fort temples of the Sahyadri are Shiva’s.', 'https://en.wikipedia.org/wiki/Shiva'],
  ['ganapati', 'Ganapati (Ganesha)', 'The elephant-headed remover of obstacles, invoked first in every rite and venture; his vahana is the mouse (mushak). Pune’s Kasba Ganapati is the town’s presiding deity.', 'https://en.wikipedia.org/wiki/Ganesha'],
  ['bhavani', 'Bhavani', 'A form of the great goddess, worshipped as Tulja Bhavani at Tuljapur. She was the kuldevi (family goddess) of the Bhosales, and Shivaji’s famous sword was named Bhavani after her.', 'https://en.wikipedia.org/wiki/Bhavani'],
  ['khandoba', 'Khandoba (Malhari Martand)', 'A warrior form of Shiva shown on horseback with a sword, the family god of many Deccan households, worshipped with bhandara (turmeric) at Jejuri.', 'https://en.wikipedia.org/wiki/Khandoba'],
  ['vitthal', 'Vitthal (Vithoba)', 'A form of Krishna standing on a brick with his hands on his hips, the beloved god of the Varkari saints Dnyaneshwar, Namdev, Janabai and Tukaram.', 'https://en.wikipedia.org/wiki/Vithoba'],
  ['ambabai', 'Mahalakshmi (Ambabai)', 'The goddess of fortune and well-being, worshipped at Kolhapur as Ambabai, one of the Shakti Peethas.', 'https://en.wikipedia.org/wiki/Lakshmi'],
  ['ram', 'Shri Ram and Maruti', 'Rama, hero of the Ramayana, and his devotee Hanuman (Maruti), patron of strength and of the wrestling akhadas. Samarth Ramdas founded Maruti shrines across Maharashtra.', 'https://en.wikipedia.org/wiki/Hanuman'],
  ['vishnu', 'Venkataramana (Vishnu)', 'Vishnu as Venkateswara, widely worshipped in the south; his vahana Garuda stands on a pillar before the shrine.', 'https://en.wikipedia.org/wiki/Venkateswara']
]) Codex50.define('dv_' + k, {cat: 'temples', title, text, src});

// ---- saints and pilgrimage missions -------------------------------------------------------------------------------
addNpc50('tukaram', ['Sant Tukaram', 'Varkari saint-poet of Dehu', 'elder', '#f2ead4', '#c98a3a', '#ffffff']);
addNpc50('ramdas', ['Samarth Ramdas', 'Saint of Sajjangad · author of the Dasbodh', 'elder', '#d9792b', '#8a3a1a', '#d9792b']);
addNpc50('warkari', ['Warkari elder', 'Pilgrim of the Pandharpur wari', 'elder', '#efe7d2', '#e8902c', '#ffffff']);
addNpc50('tuljabhope', ['Bhope of Tulja Bhavani', 'Hereditary servant of the goddess', 'elder', '#e9dcc0', '#b5462d', '#c0532c']);
addNpc50('jejurigurav', ['Gurav of Jejuri', 'Priest of Khandoba', 'elder', '#f0d26a', '#c9902a', '#f0d26a']);
addNpc50('shahaji', ['Shahaji Raje Bhosale', 'Father of Shivaji Maharaj · Bijapur noble', 'captain', '#7a5a3a', '#c9a24a', '#e8dcc0']);
addNpc50('archaka', ['Archaka of Srisailam', 'Priest of Mallikarjuna', 'elder', '#f1e3c2', '#c8553d', '#f1e3c2']);
addNpc50('qazi', ['Qazi of the quarter', 'Keeper of the mosque', 'elder', '#e8e0cf', '#3d8b4a', '#f0ece0']);
const tkf = (n, z, t, l) => ['talk', n, z, t, l], brf = (n, z, t, item, k) => ['bring', n, z, t, {item, n: k}], pyf = (n, z, t, c) => ['pay', n, z, t, c],
  ftf = (n, z, t, foes, label) => ['fight', n, z, t, {foes, label}], chf = (n, z, t, o) => ['choose', n, z, t, o];
for (const m of [
  {id: 'kirtan', kind: 'pilgrimage', title: 'The Kirtan at Dehu', year: 'c. 1649', ch: 'rajgad', stages: [
    tkf('tukaram', 'dehu', 'On the bank of the Indrayani, farmers, potters and traders sit on one mat. Sant Tukaram plays the veena and sings while the varkaris keep time with cymbals. “Vitthala! Sit, Raje — before Vitthal a king and a grocer are the same.”', 'Sit among the varkaris'),
    tkf('tukaram', 'dehu', 'He sings an abhang: “वृक्षवल्ली आम्हां सोयरीं वनचरें। पक्षी ही सुस्वरें आळविती॥” — “Trees and creepers and the creatures of the forest are our kin; the birds too sing to us sweetly.”', 'Sing the refrain'),
    chf('warkari', 'dehu', 'Riders ring the kirtan ground — men sent to seize you, the tradition says. The varkaris do not stop singing.', [['Stay seated and keep singing', 'The riders search face after face. Tradition says every varkari looked like you to them, and they rode away empty-handed.', {xp: 60}], ['Rise and reach for your sword', 'Tukaram’s hand rests on your arm. “Not here, Raje.” You sit again; the riders see only pilgrims, and leave.', {xp: 25}]]),
    tkf('tukaram', 'dehu', 'You send gold, a horse and a parasol to his house. Tradition says Tukaram sent them back with a few lines of verse: he wanted only Vitthal’s name, and asked you to serve the people as Vitthal’s own.', 'Bow before the saint')
  ], reward: {xp: 260, boon: {id: 'tukaram', name: 'Tukaram’s blessing', icon: '🎶', days: 3, mods: {stam: 8, xp: .05}}}, onDone: () => Codex50.unlock('cu_kirtan')},
  {id: 'wari', kind: 'pilgrimage', title: 'The Wari to Pandharpur', year: 'c. 1650', ch: 'rajgad', after: ['kirtan'], stages: [
    tkf('warkari', 'dehu', 'The dindi forms up behind a saffron flag and a pair of silver paduka. “Twenty days to Pandharpur, Raje. Grandmothers walk it barefoot, singing all the way.”', 'Walk with the dindi'),
    brf('warkari', 'dehu', '“The dindi feeds whoever walks with it. Bring rations for the road.”', 'food', 3),
    ftf('warkari', 'pandharpur', 'Near the Chandrabhaga, bandits fall on the stragglers at the tail of the dindi.', ['bandit', 'bandit', 'chief'], 'Protect the pilgrims'),
    tkf('warkari', 'pandharpur', 'On Ashadhi Ekadashi the whole town sings. You bathe in the Chandrabhaga, wait in the long line and touch your head to Vitthal’s feet. “Pundalika varade, Hari Vitthal!”', 'Take darshan of Vitthal')
  ], reward: {xp: 320, coins: 20, boon: {id: 'wari', name: 'Blessing of the wari', icon: '🚩', days: 4, mods: {stam: 10, regen: 2}}}, onDone: () => Codex50.unlock('cu_wari')},
  {id: 'restore', kind: 'pilgrimage', title: 'The Mother’s Shrine', year: '1660', ch: 'pratapgad', after: ['afzal'], stages: [
    tkf('tuljabhope', 'tuljapur', 'The bhope of Tulja Bhavani meets you on the steps. “When Afzal Khan marched, the bakhars say, his men broke the images here. We hid the Mother’s murti in time — but the lamps went cold.”', 'We will restore her shrine'),
    brf('mason', 'tuljapur', 'The master mason has stone and lime, but no food for the men who must carry it up the steps.', 'grain', 3),
    pyf('tuljabhope', 'tuljapur', '“An endowment for the lamps and the daily worship, Raje, and the Mother will be served again as she was.”', 40),
    tkf('warkari', 'pandharpur', 'At Pandharpur too the town had emptied before the Khan’s army. Now the warkaris return, and the lamps before Vitthal are lit again.', 'Light the lamps')
  ], reward: {xp: 340, items: {tonic: 1}, boon: {id: 'tulja_restore', name: 'Gratitude of the Mother', icon: '⚔', days: 5, mods: {dmg: .1, def: 2}}}},
  {id: 'jejuri', kind: 'pilgrimage', title: 'Father and Son at Jejuri', year: '1662', ch: 'chakan', after: ['umberkhind'], stages: [
    tkf('jijabai', 'purandar', 'Jijabai can hardly sit still. “Your father is coming, after twelve years. We shall receive him before Khandoba at Jejuri.”', 'Ride to Jejuri'),
    tkf('jejurigurav', 'purandar', 'The Gurav of Jejuri throws fistfuls of bhandara; turmeric drifts over the steps until the whole hill glows gold. “Yelkot, yelkot, jai Malhar!”', 'Climb the golden steps'),
    tkf('shahaji', 'purandar', 'Shahaji Raje, grey now, steps down from his palanquin. Tradition says you walked barefoot beside it and would not sit in his presence. He looks at the forts on the horizon for a long time. “Hold what you have won — and govern it well.”', 'Touch your father’s feet')
  ], reward: {xp: 320, boon: {id: 'khandoba_jejuri', name: 'Bhandara of Khandoba', icon: '✺', days: 3, mods: {crit: .08, dmg: .04}}}, onDone: () => Codex50.unlock('cu_bhandara')},
  {id: 'srisailam', kind: 'pilgrimage', title: 'Pilgrimage to Srisailam', year: '1677', ch: 'golconda', after: ['golconda'], stages: [
    tkf('archaka', 'srisailam', 'Above the gorge of the Krishna, among the Nallamala forests, stands Mallikarjuna. The archaka leads you through the gopuram to the linga.', 'Take darshan'),
    chf('moropant', 'srisailam', 'So moved are you that, the chroniclers say, you spoke of giving your life to Shiva here. Your ministers are aghast.', [['Listen to your ministers: Swarajya still needs you', '“The Lord has your devotion, Raje; the people still need your sword.” You rise from the shrine and turn back to the camp.', {xp: 40}], ['Keep vigil through the night before deciding', 'At dawn your resolve is clear: to serve Shiva by serving Swarajya.', {xp: 40}]]),
    pyf('archaka', 'srisailam', '“Many kings have built here. Will the Raje leave a gateway for the pilgrims?” Tradition credits you with one of the gopurams of Srisailam.', 60)
  ], reward: {xp: 360, boon: {id: 'mallikarjuna', name: 'Grace of Mallikarjuna', icon: '🔱', days: 4, mods: {regen: 6, def: 2}}}},
  {id: 'samarth', kind: 'pilgrimage', title: 'The Teaching of Samarth', year: 'c. 1672', ch: 'salher', stages: [
    tkf('ramdas', 'sajjangad', 'Samarth Ramdas, in saffron, a rosary at his wrist. “Jay jay Raghuvir Samarth!” He has walked every road of the Deccan, founding maths, Maruti shrines and akhadas.', 'Ask for his teaching'),
    tkf('ramdas', 'sajjangad', 'He recites from the Manache Shlok: “मना सज्जना भक्तिपंथेचि जावें। तरी श्रीहरी पाविजेतो स्वभावें॥” — “O good mind, walk the path of devotion; then Shri Hari is reached of himself.”', 'Repeat the verse'),
    pyf('ramdas', 'sajjangad', '“Strength must serve dharma. Build a Maruti shrine and an akhada where the young men of this village can train.”', 30),
    tkf('ramdas', 'sajjangad', '“मराठा तितुका मेळवावा, महाराष्ट्र धर्म वाढवावा” — “Gather all the Marathas together; let the dharma of Maharashtra grow,” runs his famous line. He gives you a coconut and a handful of earth as prasad.', 'Bow to Samarth')
  ], reward: {xp: 320, boon: {id: 'samarth', name: 'Samarth’s strength', icon: '🙏', days: 3, mods: {dmg: .06, def: 2}}}},
  {id: 'bhimashankar', kind: 'pilgrimage', title: 'Lamps of Bhimashankar', year: 'c. 1646', ch: 'raireshwar', stages: [
    tkf('priest', 'bhimashankar', 'The pujari of Bhimashankar sits beside cold lamps. “Wolves prowl the forest path, Raje; no pilgrim has come with oil for a week. The Bhima rises here — the whole river begins at this shrine.”', 'I will clear the path'),
    ftf('priest', 'bhimashankar', 'Wolves wait in the dark of the shola forest.', ['wolf', 'wolf', 'wolf'], 'Clear the pilgrims’ path'),
    brf('priest', 'bhimashankar', '“Bring herbs for the sick villagers who sleep in the mandap, and I will light the lamps again.”', 'herb', 2)
  ], reward: {xp: 200, coins: 10, boon: {id: 'bhimashankar', name: 'Grace of Bhimashankar', icon: '🔱', days: 2, mods: {regen: 5}}}},
  {id: 'quran', kind: 'errand', title: 'Respect for Every Faith', year: '1664', ch: 'surat', after: ['lalmahal'], stages: [
    tkf('netaji', 'surat', 'A soldier brings you a book found among the spoils — a copy of the Holy Quran, wrapped in silk. “What shall we do with this, Raje?”', 'Give it to me'),
    tkf('qazi', 'surat', 'You place the Quran in the hands of the qazi of the quarter. Your standing order is that mosques, the holy book and women are never to be harmed — a custom recorded even by Khafi Khan, a Mughal historian who was no friend of yours.', 'Go in peace')
  ], reward: {xp: 160, favor: {mughal: 4}}, onDone: () => Codex50.unlock('cu_respect')}
]) {
  // the saga layer unlocks ev_<id> and pp_<npc> on completion; done here as well so the entries never depend on it
  const after = m.onDone;
  m.onDone = () => { try { after?.(); } finally { Codex50.unlock('ev_' + m.id); for (const s of m.stages) if (CODEX50['pp_' + s[1]]) Codex50.unlock('pp_' + s[1]); } };
  addSaga50(m);
}
for (const [id, title, text, src] of [
  ['kirtan', 'Tukaram’s kirtan (tradition)', 'Tradition holds that the young Shivaji came to hear Sant Tukaram’s kirtans near Pune, that soldiers sent to seize him at one could not pick him out among the devotees, and that Tukaram returned the gifts Shivaji sent him. Tukaram (c. 1608–1650) is the best-loved poet-saint of the Varkari tradition.', 'https://en.wikipedia.org/wiki/Tukaram'],
  ['wari', 'The wari', 'Each year the dindis of the saints walk to Pandharpur for Ashadhi Ekadashi. Tukaram’s family began carrying his paduka from Dehu after his time; the wari itself is far older.', 'https://en.wikipedia.org/wiki/Pandharpur_Wari'],
  ['restore', 'Tuljapur and Pandharpur, 1659–60', 'Maratha chronicles record that Afzal Khan’s army desecrated the temple of Tulja Bhavani on its march in 1659 and threatened Pandharpur. The worship at both shrines was resumed after his defeat.', 'https://en.wikipedia.org/wiki/Tulja_Bhavani_Temple'],
  ['jejuri', 'Shahaji and Shivaji (c. 1662)', 'After Bijapur made peace with Shivaji, Shahaji came to meet his son; tradition places the meeting at Jejuri, where Shivaji received him with great honour. Shahaji died in 1664.', 'https://en.wikipedia.org/wiki/Shahaji'],
  ['srisailam', 'Srisailam (1677)', 'During the southern campaign Shivaji spent days at Srisailam; chroniclers say he was so moved he spoke of offering his life to Shiva, and he is credited with building a gopuram there.', 'https://en.wikipedia.org/wiki/Mallikarjuna_Temple,_Srisailam'],
  ['samarth', 'Samarth Ramdas', 'Ramdas (1608–1681), author of the Dasbodh and the Manache Shlok, founded maths and Maruti temples across Maharashtra and urged strength in the service of dharma. Tradition makes him Shivaji’s guru; historians debate how close they were. He spent his last years at Sajjangad.', 'https://en.wikipedia.org/wiki/Samarth_Ramdas'],
  ['bhimashankar', 'Bhimashankar', 'The Jyotirlinga of Bhimashankar stands where the Bhima river rises, in the evergreen forest of the Sahyadri crest.', 'https://en.wikipedia.org/wiki/Bhimashankar_Temple'],
  ['quran', 'Respect for every faith', 'Khafi Khan wrote that Shivaji made it a rule that his men should do no harm to mosques, the Book of God or women, and that a captured Quran was given with respect to a Muslim follower.', 'https://en.wikipedia.org/wiki/Shivaji#Religious_policy']
]) Codex50.define('ev_' + id, {cat: 'events', title, text, src});
for (const [k, text, src] of [
  ['tukaram', 'Sant Tukaram (c. 1608–1650), a grocer of Dehu, composed thousands of abhangs in everyday Marathi and is the best-loved saint of the Varkari tradition. His verses are still sung on the wari.', 'https://en.wikipedia.org/wiki/Tukaram'],
  ['ramdas', 'Samarth Ramdas (1608–1681), saint and poet, author of the Dasbodh and the Manache Shlok; he founded the Ramdasi order and Maruti shrines across the Deccan, and lived his last years at Sajjangad.', 'https://en.wikipedia.org/wiki/Samarth_Ramdas'],
  ['shahaji', 'Shahaji Raje Bhosale (1594–1664), father of Shivaji, a general of the Nizam Shahi and later Adil Shahi courts, whose jagirs at Pune and Bangalore shaped his son’s early years.', 'https://en.wikipedia.org/wiki/Shahaji']
]) Codex50.define('pp_' + k, {cat: 'people', title: NPC50[k][0], text, src});

// ---- seat every temple now that the world is built ---------------------------------------------------------------
(function seatAll70() {
  const t0 = performance.now();
  for (const T of TEMPLE70) { try { seat70(T); } catch (e) { console.warn('faith70 seat', T.id, e); } }
  if (seat70.pads) { try { meshCache31 = new WeakMap(); terrainCache22.clear(); for (const z of Object.values(ZONES)) { navCache12.delete(z); reachable16.delete(z); } } catch (e) {} }
  seatAll70.ms = Math.round(performance.now() - t0);
  globalThis.faith70Seated = {ms: seatAll70.ms, temples: Object.keys(SITE70).length, pads: seat70.pads || 0};
})();

