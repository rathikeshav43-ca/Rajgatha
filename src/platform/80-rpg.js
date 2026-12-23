// RPG depth: companions in the party and in battle, Kirti (renown) and titles, the talim (kusti wrestling and
// Mardani khel), Gaurav (achievements) and Codex entries for arms, customs and companions.
// State: state.rpg050 (cleaned by cleanRpg80 in the last validate13, runtime/600).
// Hooks (in place, each one line, all guarded by typeof):
//   runtime/540 startBattle44 → rpgJoin80 · tickBattle44 → rpgUnit80 (per companion) + rpgTick80 · endBattle44 → rpgBattleEnd80
//               snapshot44/endBattle44 skip companion units (u.comp80) · soldier overlay draws companion names · More menu → rpgMenu80
//   runtime/550 showEncounter → rpgJoin80 · finishEncounter45 → rpgBattleEnd80
//   runtime/210 Character profile links → rpgLinks80 · runtime/030 mounted speed → rpgRide80 (Netaji)
// Talims (akhadas) claim their footprints through Plots50 (platform/45-plots.js); the red-earth pit is painted once into
// the cached terrain texture (no per-frame cost), the Maruti shrine is a Plots50.solid 'shrine33' building.

// ---- companions --------------------------------------------------------------------------------------------------
// Perks scale with bond: effect × (0.6 + 0.04 × bond), so a bond of 10 gives the full value.
const PERK80 = {
  tanaji: {name: 'Courage of Godoli', mods: {def: 1.5, stam: 4}, text: 'Once a fight he rises again after being knocked down.'},
  yesaji: {name: 'Strength of the Mavals', mods: {dmg: .08}, text: ''},
  suryaji: {name: 'Steady hand', mods: {def: 1, regen: 3}, text: ''},
  kanhoji: {name: 'Elder’s counsel', mods: {coin: .05}, text: 'Favours in rival lands earn 3 extra relations; each new day the coldest court warms a little.'},
  baji: {name: 'Veteran of Purandar', mods: {crit: .04}, text: ''},
  netaji: {name: 'Prati Shivaji', mods: {stam: 6}, text: 'He rides beside you, and you ride faster.'},
  bahirji: {name: 'Eyes everywhere', mods: {xp: .1}, text: 'On entering a region he reports hidden herbs, caves and armed bands, once a day.'},
  bajiprabhu: {name: 'Holds the line', mods: {}, text: 'In battle you recover health every second.'},
  murarbaji: {name: 'Killedar’s resolve', mods: {def: 1, dmg: .04}, text: ''},
  hiroji: {name: 'The loyal shadow', mods: {}, text: 'Once a fight he pulls you clear of a fatal blow.'}
};
const TALK80 = {
  tanaji: ['When we were boys you made me swear never to call you “Raje” when we wrestled. I still won’t — but I let you win less often now.',
    'My son Rayba asks when he may ride with us. I told him: when he can lift my shield. He tried this morning. He will be ready sooner than I’d like.',
    'The Mavals sing at night, Raje. Not of gold — of their fields, and of a harvest nobody takes away. That song is why I follow you.',
    'A sword is only steel. The man behind it decides whether it serves a sultan or guards the poor.',
    'If I fall in some cold pass one night, do not stop for me. Finish the climb. That is the only funeral I want.',
    'Your mother looked at me today the way she did when we were twelve and had broken the granary door. Some looks never change.'],
  yesaji: ['They say I am strong as an ox. No ox ever carried a cannon up Torna in the rain. I have.',
    'Eat, Raje. A man who leads must not faint before his men. Here — bhakri and thecha. My wife’s. It bites back.',
    'I don’t talk much. My arms talk, and they say: point at a wall and it will fall.',
    'A boy asked me how to become strong. I told him: carry water for your mother every morning, and never stop.',
    'When the Deshmukhs doubted you, I said nothing. I just stood behind you. They understood.',
    'Hanuman carried a mountain for his king. I only carry the provisions. But I would carry the mountain too.'],
  suryaji: ['Tanaji leads with his heart, I keep count of the arrows. Between us we make one sensible man, Raje.',
    'My brother snores like a temple drum. You have been spared that. I have not, for twenty years.',
    'I checked the ropes on the scaling ladders twice, then once more. Laugh if you like — nobody falls on my watch.',
    'When the fighting is done I want a small field near Godoli and a quiet well. Will Swarajya have room for such a dream?',
    'You trust us with your life. Do you know how heavy and how light that makes a man feel at the same time?',
    'Mother sends sesame laddoos for you, and a warning to wear your armour. I was told to watch you eat one.'],
  kanhoji: ['Your father and I once spoke of freedom the way old men speak of their youth. You are making it real.',
    'A Deshmukh’s word is his land. I gave you mine at Rohideshwar. See that the land is worthy of it.',
    'Patience, Raje. A sultan’s court is a river: it floods and it dries. Build your forts where the water cannot reach.',
    'When you deal with the courts, let them think you need them a little. It is cheaper than war.',
    'I have seen many young men swear oaths. Few remember them after their first gold. You remember.',
    'My grandsons will read that their grandfather stood with you first. See that they are proud of it.'],
  baji: ['My knees creak on the climbs now. But a creaking door still keeps out the wind.',
    'Mose Khore’s water is the sweetest in the twelve Mavals. When this is over, come and drink it with me.',
    'Young men want to charge. Old men want to live. A good commander gives both of them a reason.',
    'I knew your grandfather Maloji’s name before I knew yours. Soon the whole Deccan will know yours first.',
    'Do not grieve too long for the old ones who fall, Raje. We have had our harvest. Fight for the young.',
    'My sword arm is slower, but it knows the way — like an old horse that brings you home in the dark.'],
  netaji: ['Give me three hundred horses and a moonless night, and the enemy will swear a thousand rode past.',
    'They call me Prati Shivaji, a second Shivaji. I tell them there is only one — then I ride faster, to deserve the name.',
    'A horse knows its rider by the hand, not the whip. Men are the same.',
    'Speed is a Maratha’s best armour. Strike, vanish, strike again — let them chase the wind.',
    'I dream of the plateau at full gallop, the grass bowing before us like a royal court.',
    'Promise me one thing, Raje: whatever happens to me, keep a fast horse saddled for the day I come back.'],
  bahirji: ['Today I was a bangle-seller in the enemy camp. The officers’ wives bought plenty, and talked even more.',
    'Every wall has a crack, every fort a careless guard, every court a jealous minister. My work is to find them.',
    'You are tired. You blinked twice before answering me. Spies notice such things.',
    'The best disguise is a poor man’s. Nobody looks twice at a beggar — a sin of the rich, and our advantage.',
    'I count the cooking fires of an enemy camp at night. Fires tell the truth even when generals lie.',
    'One day they will ask how Swarajya saw so far. Tell them: through a thousand pairs of ordinary eyes.'],
  bajiprabhu: ['I fought against you once, in the Bandals’ service. I have never been happier to lose an argument.',
    'Two pattas, one heart. Give me a narrow pass and I will show you what that means.',
    'My brother Phulaji says I am too big for any horse. So I walk, and the horses wait for me.',
    'A Deshpande keeps accounts. Mine is simple: every hour I hold the line is an hour you live.',
    'Pray to the goddess, sharpen the steel, eat well. In that order, Raje.',
    'If the cannons of Vishalgad ever sing for me, I will hear them — wherever I am.'],
  murarbaji: ['I served Chandrarao More once. Javli taught me that a lord who rules by fear leaves only empty villages.',
    'Purandar’s walls are like an old friend’s shoulders: wide, scarred and dependable.',
    'Five thousand men or fifty thousand — a fort gate is the same width. That is why we build forts.',
    'My men call me harsh. Then they live through the siege and call me other names.',
    'A man who changes sides must work twice as hard to be believed. I do not mind the work.',
    'If Purandar is ever surrounded, Raje, do not send help too soon. Let them pay for every stone.'],
  hiroji: ['I am not one for speeches. But if you ever need someone to be you for an hour, Raje, I have practised the walk.',
    'They say we have the same chin. Mothers notice such things. Enemies, luckily, do not.',
    'I sleep lightly. A good habit in a guard; a bad one in a man who shares a tent with Yesaji.',
    'A quiet man hears more. Today I heard the stable boys betting on which fort you take next.',
    'If you ever have to escape some prison, leave me your ring. I would like to try being a king lying down.',
    'Loyalty is not loud. It is simply there every morning, like the sun over the Sahyadri.']
};
const WIKI80 = t => 'https://en.wikipedia.org/wiki/' + t;
const BIO80 = {
  tanaji: ['Tanaji Malusare, a Koli-Maratha subhedar from Godoli, grew up with Shivaji and was among his closest companions. In February 1670 he led the night assault up the cliffs of Kondhana and died fighting Udaybhan Rathod; tradition gives his words “first the wedding of Kondhana, then my son’s”.', WIKI80('Tanaji_Malusare')],
  yesaji: ['Yesaji Kank was one of the first Maval sardars to stand with Shivaji and served him through every campaign. Tradition says that at Golconda in 1677 he overpowered a maddened elephant to show the strength of Maratha soldiers.', WIKI80('Yesaji_Kank')],
  suryaji: ['Suryaji Malusare, Tanaji’s brother, rallied the wavering Mavals at Kondhana after Tanaji fell and completed the capture of the fort, renamed Sinhagad.', WIKI80('Battle_of_Sinhagad')],
  baji: ['Baji Pasalkar, Deshmukh of Mose Khore, was an early and senior ally of the young Shivaji. He is remembered among those who fell in the fighting near Purandar in 1648, the first great test of Swarajya.', WIKI80('Battle_of_Purandar_(1648)')],
  netaji: ['Netaji Palkar was Sarnaubat, commander of the cavalry, so swift in his raids that men called him “Prati Shivaji”. After the treaty of 1665 he passed into Mughal service; he returned to Swarajya in 1676.', WIKI80('Netaji_Palkar')],
  bahirji: ['Bahirji Naik, of the Ramoshi community, led Shivaji’s intelligence service. His network of spies, working as traders, beggars and bards, made raids such as Surat possible.', WIKI80('Bahirji_Naik')],
  bajiprabhu: ['Baji Prabhu Deshpande of Hirdas Maval first fought against Shivaji in the service of the Bandals, then joined him. In July 1660 he held the pass of Ghodkhind with a few hundred Bandal Mavals until the guns of Vishalgad signalled Shivaji’s safety, and died there; the pass became Pavankhind.', WIKI80('Baji_Prabhu_Deshpande')],
  murarbaji: ['Murarbaji Deshpande served Chandrarao More of Javli before joining Shivaji. As killedar of Purandar he died in 1665 leading a sortie against Diler Khan’s besieging army.', WIKI80('Murarbaji_Deshpande')],
  hiroji: ['Hiroji Farzand is remembered for the escape from Agra in 1666: he lay in Shivaji’s bed, covered, with only a hand and Shivaji’s ring showing, while Shivaji left the city hidden in baskets of sweets.', WIKI80('Shivaji#Agra_and_escape')]
};
for (const [k, [text, src]] of Object.entries(BIO80)) if (!CODEX50['pp_' + k]) Codex50.define('pp_' + k, {cat: 'people', title: NPC50[k]?.[0] || k, text, src});

// ---- codex: arms, warfare and customs ------------------------------------------------------------------------------
const CODEX80 = [
  ['rpg_w_talwar', 'weapons', 'Talwar', 'The curved sabre of India, carried by Maratha horsemen and foot soldiers alike. Many Maratha nobles also prized the long straight “firangi”, an Indian basket hilt on a European blade. Tradition holds that Shivaji’s own sword, the Bhavani talwar, was a blessing of the goddess.', WIKI80('Talwar')],
  ['rpg_w_dandpatta', 'weapons', 'Dandpatta (pata)', 'A long blade fixed to a steel gauntlet that covers the forearm, so the whole arm drives the cut. A weapon of the Maratha infantry and of Mardani khel; Baji Prabhu Deshpande is said to have fought at Ghodkhind with a pata in each hand.', WIKI80('Pata_(sword)')],
  ['rpg_w_waghnakh', 'weapons', 'Wagh nakh', '“Tiger claws”: curved blades on a bar worn across the knuckles, hidden in the palm. Shivaji is said to have worn one at his meeting with Afzal Khan below Pratapgad in 1659.', WIKI80('Bagh_nakh')],
  ['rpg_w_bhala', 'weapons', 'Bhala', 'The spear and lance. Maratha light horse were famed for long bamboo lances, used at the gallop; foot soldiers carried shorter spears to hold gates and passes.', WIKI80('Spear')],
  ['rpg_w_katar', 'weapons', 'Katar', 'The Indian push-dagger: an H-shaped grip puts the blade in line with the fist, so a straight punch can pierce mail.', WIKI80('Katar_(dagger)')],
  ['rpg_w_lathi', 'weapons', 'Lathi', 'A staff of seasoned bamboo, often bound with iron. The weapon of villagers, watchmen and wrestlers, and the first lesson of Mardani khel: footwork, whirls and guards learned with the lathi carry over to every blade.', WIKI80('Lathi')],
  ['rpg_w_khanda', 'weapons', 'Khanda', 'A heavy straight double-edged sword with a broad tip and a basket hilt, swung with great force; a weapon of war and of ceremony across the Rajput and Maratha lands.', WIKI80('Khanda_(sword)')],
  ['rpg_w_bichwa', 'weapons', 'Bichwa', '“Scorpion”: a curved, often double-curved dagger with a loop hilt, easy to hide in a sleeve. It was sometimes combined with the wagh nakh in a single weapon.', WIKI80('Bichuwa')],
  ['rpg_w_ganimi', 'weapons', 'Ganimi kava', 'The Maratha way of war: speed, surprise and knowledge of the hills. Small forces struck supply lines and camps, then vanished into the ghats — at Umberkhind in 1661 a Mughal army was trapped in a pass and made to give up its baggage.', WIKI80('Ganimi_Kava')],
  ['rpg_w_gadkot', 'weapons', 'Hill-fort warfare (gad-kot)', 'Swarajya rested on a chain of hill forts, many rebuilt with new walls, gates hidden in bastions and terraces (machi) on the spurs. Each fort was run by a havaldar, a sabnis keeping the muster and a karkhanis keeping the stores, chosen so that each checked the others.', WIKI80('Forts_in_Maharashtra')],
  ['rpg_cu_maval', 'customs', 'The Mavals', 'People of the Maval valleys west of Pune and along the Sahyadri crest — hardy hill farmers who became the core of Shivaji’s infantry. Mavale climbed cliffs at night, held passes and garrisoned the forts.', WIKI80('Maval')],
  ['rpg_cu_kusti', 'customs', 'Kusti and the talim', 'Wrestlers (pehelwan) train in a talim, or akhada, on a pit of soft red earth turned with oil, buttermilk and turmeric, under a vastad (coach). They wrestle in the langot and begin by touching the earth and saluting Hanuman (Maruti), the patron of the akhada. Samarth Ramdas founded Maruti temples across Maharashtra in this period to encourage strength and discipline.', WIKI80('Pehlwani')],
  ['rpg_cu_mardani', 'customs', 'Mardani khel', 'The weapon art of Maharashtra: lathi, dandpatta, fari-gadga (shield and sword), bhala and the corded vita, practised in fast rhythmic drills. It survives today, above all in Kolhapur.', WIKI80('Mardani_khel')],
  ['rpg_cu_ashta', 'customs', 'The Ashtapradhan', 'The council of eight ministers, formalised at the coronation of 1674: the Peshwa (chief minister), Amatya (finance), Sachiv (records and correspondence), Mantri (the king’s household and intelligence), Senapati (army), Sumant (foreign affairs), Nyayadhish (justice) and Panditrao (religious affairs).', WIKI80('Ashta_Pradhan')],
  ['rpg_cu_titles', 'customs', 'The titles of the coronation', 'At his coronation at Raigad on 6 June 1674 Shivaji was proclaimed “Kshatriya Kulavatansa Sinhasanadhishwar Maharajadhiraj Chhatrapati Shivaji Maharaj”. He was also styled “Haindava Dharmoddharak”, protector of the Hindu faith, and began a new era, the Rajyabhishek Shaka.', WIKI80('Shivaji#Coronation')]
];
for (const [id, cat, title, text, src] of CODEX80) Codex50.define(id, {cat, title, text, src});
const WEAPON_ITEMS80 = {rpg_w_talwar: ['steelSword', 'balancedTalwar', 'damasceneBlade', 'ironSword'], rpg_w_dandpatta: ['dandpatta'], rpg_w_waghnakh: ['waghNakh'], rpg_w_bhala: ['bhala'],
  rpg_w_katar: ['katar'], rpg_w_lathi: ['lathi'], rpg_w_khanda: ['khanda'], rpg_w_bichwa: ['bichwa']};

// ---- renown (Kirti) and titles -------------------------------------------------------------------------------------
const KIRTI_KIND80 = {legend: 30, errand: 12, favour: 20, pilgrimage: 10};
const TITLES80 = [
  {at: 0, short: 'Shivba', full: 'Shivba', perk: 'The name Jijabai calls you. Every legend begins as someone’s child.'},
  {at: 60, short: 'Raje', full: 'Shivaji Raje', perk: 'The villages feed their Raje: a travel ration each new day.', food: 1},
  {at: 300, short: 'Shrimant Raje', full: 'Shrimant Shivaji Raje', perk: 'Nazar from merchants: 8 coins each new day · 2 volunteers join the field army each day.', food: 1, nazar: 8, vol: 2, cap: 40},
  {at: 750, short: 'Maharaj', full: 'Shivaji Maharaj', perk: 'Nazar 15 coins a day · 3 volunteers a day · +5% XP.', food: 1, nazar: 15, vol: 3, cap: 60, xp: .05},
  {at: Infinity, short: 'Chhatrapati', full: 'Chhatrapati Shivaji Maharaj', perk: 'Nazar 25 coins a day · 4 volunteers a day · +5% XP · three companions in your party.', food: 1, nazar: 25, vol: 4, cap: 80, xp: .05}
];
const FORTS80 = Object.keys(fortGates31);

// ---- talims (akhadas) ------------------------------------------------------------------------------------------------
const RANK80 = [{at: 0, name: 'Pathha', opp: 'Ganu, a village pathha'}, {at: 2, name: 'Jodidar', opp: 'Bhiva Jagtap, the vastad’s jodidar'},
  {at: 5, name: 'Pehelwan', opp: 'Malhari Shinde of the Maval'}, {at: 9, name: 'Nami Pehelwan', opp: 'Santaji Kadam, champion of the peth'},
  {at: 14, name: 'Rustam-e-Maval', opp: 'Babaji Kalbhor, Rustam of the ghats'}];
const AKHADA80 = {
  fort: {name: 'Junnar talim', vastad: 'Vastad Bhairoba Gaikwad', near: [65.5, 24.5]},
  pune: {name: 'Kasba peth talim', vastad: 'Vastad Dhondiba Ghorpade', near: [18.5, 53.5]},
  rajgad: {name: 'Gunjavane talim', vastad: 'Vastad Mahadji Sarnaik', near: [101.5, 32.5]},
  raigad: {name: 'Raigad talim', vastad: 'Vastad Kondaji Kalbhor', near: [85.5, 43.5]}
};
const SITES80 = {}; // zone → {pit:{x,y,w,h}, vastad:[x,y], pehel:[x,y]}
function findSite80(z, near, w, h, flatMax, walk, maxR = 16, shade = true) {
  // town plan lots that are still vacant get workshops and houses later (runtime/430 sync36): keep clear of them too
  // and of the painted town grounds (squares, tank edges, ghats: runtime/400 ground33), drawn over the terrain every frame
  const Z = ZONES[z], lots = [...(typeof plan33 !== 'undefined' && plan33[z]?.lots || []), ...(typeof ground33 !== 'undefined' && ground33[z] || [])].map(l => l.r);
  // tall scenery (trees, boulders) standing on or just in front of a ground site would hide it
  // (screen-space test: a trunk in front of the site whose canopy, h units tall, reaches back over it)
  let tall = null, occ = null;
  // every drawn tree, bush and boulder counts here, solid or not (trees near roads are walk-through but still drawn)
  const shaded = (x, y) => {
    tall ??= [...(Z.trees || []).map(([tx, ty]) => [tx, ty, dims42[treeType43(Z, tx, ty)]?.[2] || 3]),
      ...[...(typeof decor43 === 'function' ? decor43(Z) : []), ...nature21(Z)].map(o => [o.x, o.y, o.height || dims42[o.kind]?.[2] || 1])]
      .filter(o => o[2] >= 2.5).map(([tx, ty, th]) => [tx, ty, tx + ty, tx - ty, th * Z42 / (TH / 2)]);
    // the canopy fills roughly the top 60% of the height: screen rows s − reach … s − 0.4·reach
    const s0 = x + y, s1 = x + y + w + h, d0 = x - y - h - 1.2, d1 = x + w - y + 1.2;
    return tall.some(([tx, ty, s, d, reach]) => tx > x - .5 && tx < x + w + .5 && ty > y - .5 && ty < y + h + .5 || d > d0 && d < d1 && s - reach < s1 && s - .4 * reach > s0);
  };
  for (let d = 0; d <= maxR; d += .5) {
    const steps = d ? Math.max(8, Math.round(d * 8)) : 1;
    for (let i = 0; i < steps; i++) {
      const t = i / steps * Math.PI * 2, x = Math.round((near[0] + Math.cos(t) * d - w / 2) * 2) / 2, y = Math.round((near[1] + Math.sin(t) * d - h / 2) * 2) / 2, r = [x, y, w, h];
      if (lots.some(l => overlap50(r, l, .5))) continue;
      occ ??= occupants50(z, Z); // people, props and scenery points, collected once per search
      if (!Plots50.clear(z, r, {pad: .6, occ})) continue;
      let lo = Infinity, hi = -Infinity, ok = true;
      for (let yy = y + .25; yy < y + h && ok; yy += .5) for (let xx = x + .25; xx < x + w && ok; xx += .5) {
        if (onCliff45(Z, xx, yy) || walk && !physicalFree(Z, xx, yy)) ok = false;
        const g = ground45(Z, xx, yy); if (g < lo) lo = g; if (g > hi) hi = g;
      }
      if (ok && hi - lo <= flatMax && !(shade && walk && w > 2 && shaded(x, y))) return [x, y];
    }
  }
  return null;
}
function claimAt80(id, z, w, h, near, opts) {
  let at = null; for (const n of (Array.isArray(near[0]) ? near : [near])) if ((at = findSite80(z, n, w, h, opts.flat ?? 14, opts.walk, opts.maxR))) break;
  if (!at && opts.walk && w > 2) for (const n of (Array.isArray(near[0]) ? near : [near])) if ((at = findSite80(z, n, w, h, opts.flat ?? 14, true, opts.maxR, false))) break; // dense woods: accept shade
  if (!at) { if (!opts.optional) console.warn('rpg80: no room for', id); return null; }
  return Plots50.claim(id, z, {w, h, near: [at[0] + w / 2, at[1] + h / 2], exact: true, kind: opts.kind, label: opts.label, pad: .6});
}
function placeTalims80() {
  for (const [z, A] of Object.entries(AKHADA80)) {
    try {
      const Z = ZONES[z]; if (!Z) continue;
      // near the chavdi (village office), else the open yard of the town, else the arrival point
      const ch = Z.landmarks.find(l => /^civ33_/.test(l.id) && /Chavdi/.test(l.name || '')), yard = Z.landmarks.find(l => l.id === 'land10_' + z + '_yard');
      const near = [ch ? [ch.x + 4, ch.y + 3] : A.near, yard && [yard.x + 3, yard.y + 2], [Z.spawn[0] + 8, Z.spawn[1]]].filter(Boolean);
      const pit = claimAt80('rpg80:akhada:' + z, z, 5.5, 3.5, near, {kind: 'akhada', label: A.name + ' · kusti pit and Mardani khel yard', flat: 10, walk: true});
      if (!pit) continue;
      const shrine = claimAt80('rpg80:shrine:' + z, z, 2, 2, [pit.x - 1.4, pit.y + 1.75], {kind: 'shrine', label: 'Maruti shrine · ' + A.name, flat: 14});
      if (shrine) Plots50.solid(shrine.id, 'shrine33', 'Maruti shrine of the talim');
      // the vastad and a pehelwan stand at the pit's edge (the pehelwan only if there is room within a few steps)
      const v = claimAt80('rpg80:vastad:' + z, z, 1.2, 1.2, [[pit.x + 1.75, pit.y + pit.h + 1], [pit.x - 1, pit.y + 1.75], [pit.x + 2.75, pit.y - 1]], {kind: 'npc', label: A.vastad, flat: 30, walk: true, maxR: 4});
      const p = claimAt80('rpg80:pehel:' + z, z, 1.2, 1.2, [[pit.x + 4.6, pit.y + pit.h + 1], [pit.x + pit.w + 1, pit.y + 1.75], [pit.x + 4.6, pit.y - 1]], {kind: 'npc', label: 'Pehelwan · ' + A.name, flat: 30, walk: true, maxR: 3, optional: true});
      SITES80[z] = {pit, vastad: v && [v.x + .6, v.y + .6], pehel: p && [p.x + .6, p.y + .6]};
      CAST['rpg80_vastad_' + z] = {name: A.vastad, role: 'Vastad · ' + A.name, kind: 'elder', cloth: '#efe4c8', accent: '#b3472f', head: '#e8dcc0', skin: '#9a6038', trim: '#e7bc62'};
      CAST['rpg80_pehel_' + z] = {name: 'Pehelwan', role: 'Wrestler of the ' + A.name, kind: 'worker', cloth: '#a5683f', accent: '#b8402a', head: '#2a1c14', skin: '#a5683f', trim: '#c8502c'};
    } catch (e) { console.warn('rpg80 talim', z, e); }
  }
}
const placeMs80 = performance.now(); placeTalims80(); globalThis.rpg80PlaceMs = Math.round(performance.now() - placeMs80);
// keep the vastad and his pehelwan in the region's people list (some systems rebuild z.npcs)
function syncTalim80() {
  const s = SITES80[state.zone], Z = ZONES[state.zone]; if (!s || !Z?.npcs) return;
  if (s.vastad && !Z.npcs.some(n => n[0] === 'rpg80_vastad_' + state.zone)) Z.npcs.push(['rpg80_vastad_' + state.zone, AKHADA80[state.zone].vastad, s.vastad[0], s.vastad[1], '#efe4c8', 'elder']);
  if (s.pehel && !Z.npcs.some(n => n[0] === 'rpg80_pehel_' + state.zone)) Z.npcs.push(['rpg80_pehel_' + state.zone, 'Pehelwan of the ' + AKHADA80[state.zone].name, s.pehel[0], s.pehel[1], '#a5683f', 'worker']);
  paintPit80(Z, s);
}
// The pit is painted into the zone's cached terrain texture once (redone only if that cache is rebuilt).
const painted80 = new WeakSet();
function paintPit80(Z, s) {
  const t = terrainCache22.get(Z); if (!t || painted80.has(t.canvas) || !s.pit) return;
  painted80.add(t.canvas);
  const g = t.canvas.getContext('2d'), {x, y} = s.pit, P = 3.5;
  g.save(); g.scale(t.res, t.res);
  g.fillStyle = '#5e3420'; g.fillRect(x - .12, y - .12, P + .24, P + .24);
  const gr = g.createLinearGradient(x, y, x + P, y + P); gr.addColorStop(0, '#b4552f'); gr.addColorStop(1, '#8a3820');
  g.fillStyle = gr; g.fillRect(x, y, P, P);
  for (let i = 0; i < 140; i++) { const u = noise17(i, 811) * P, v = noise17(i, 823) * P; g.fillStyle = i % 9 === 0 ? '#d9a44188' : i % 2 ? '#c96b3c88' : '#6e2c1888'; g.fillRect(x + u, y + v, .07, .07); }
  g.strokeStyle = '#7a301c66'; g.lineWidth = .05; for (let r = .5; r < 1.6; r += .35) { g.beginPath(); g.arc(x + P / 2, y + P / 2, r, 0, 6.283); g.stroke(); }
  // Mardani khel yard: beaten earth, two lathis and a fari shield on the ground
  g.fillStyle = '#bea06c'; g.fillRect(x + P + .2, y, 1.8, P);
  g.strokeStyle = '#6b4a2a'; g.lineWidth = .08; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x + P + .5, y + .5); g.lineTo(x + P + 1.7, y + 1.4); g.moveTo(x + P + .45, y + .85); g.lineTo(x + P + 1.65, y + 1.75); g.stroke();
  g.fillStyle = '#7a5230'; g.beginPath(); g.arc(x + P + 1.1, y + 2.6, .38, 0, 6.283); g.fill(); g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(x + P + 1.1, y + 2.6, .1, 0, 6.283); g.fill();
  g.restore();
}

// ---- state ----------------------------------------------------------------------------------------------------------
const NUM80 = ['talks', 'wins', 'wb', 'help', 'cl', 'kw', 'kl', 'kday', 'dday', 'drills', 'day', 'tier'];
function cleanRpg80(r) {
  const o = {party: [], bx: {}, talk: {}, known: [], gaurav: {}, forts: {}, intel: {}};
  for (const k of NUM80) o[k] = 0;
  if (!r || typeof r !== 'object') return o;
  if (Array.isArray(r.party)) o.party = r.party.filter((k, i, a) => COMP50[k] && a.indexOf(k) === i).slice(0, 3);
  if (Array.isArray(r.known)) o.known = r.known.filter((k, i, a) => COMP50[k] && a.indexOf(k) === i);
  for (const k of Object.keys(COMP50)) {
    if (Number.isFinite(r.bx?.[k])) o.bx[k] = Math.max(0, Math.min(99, Math.floor(r.bx[k])));
    if (Number.isFinite(r.talk?.[k])) o.talk[k] = Math.floor(r.talk[k]);
  }
  for (const k of NUM80) if (Number.isFinite(r[k])) o[k] = Math.max(0, Math.min(1e7, Math.floor(r[k])));
  if (r.gaurav && typeof r.gaurav === 'object') for (const [k, v] of Object.entries(r.gaurav).slice(0, 80)) if (typeof k === 'string' && k.length < 30 && Number.isFinite(v)) o.gaurav[k] = v;
  for (const z of FORTS80) if (r.forts?.[z] === 1) o.forts[z] = 1;
  if (r.intel && typeof r.intel === 'object') for (const [z, d] of Object.entries(r.intel).slice(0, 80)) if (ZONES[z] && Number.isFinite(d)) o.intel[z] = d;
  return o;
}
function rpg80() { return state.rpg050 ??= cleanRpg80(null); }
const joined80 = () => Object.keys(COMP50).filter(k => saga50().joined[k]);
const bond80 = k => saga50().bond[k] || 0;
const short80 = k => (NPC50[k]?.[0] || k).split(' ')[0];
const maxParty80 = () => tier80() >= 4 ? 3 : 2;
function party80() { const g = rpg80(), s = saga50(); return g.party.filter(k => s.joined[k]).slice(0, maxParty80()); }
const inParty80 = k => party80().includes(k);
function bondNeed80(k) { return 2 + Math.floor(bond80(k) / 3); }
function bondXp80(k, n) {
  const g = rpg80(), s = saga50(); if (!s.joined[k]) return false;
  g.bx[k] = (g.bx[k] || 0) + n; let up = false;
  while ((s.bond[k] || 0) < 10 && g.bx[k] >= bondNeed80(k)) { g.bx[k] -= bondNeed80(k); s.bond[k] = (s.bond[k] || 0) + 1; up = true; }
  if ((s.bond[k] || 0) >= 10) g.bx[k] = 0;
  if (up) { log('Bond with ' + npcName50(k) + ' deepens · ' + s.bond[k]); notify('Bond with ' + short80(k) + ' deepens · ' + '♦'.repeat(s.bond[k])); }
  return up;
}
function perkMods80(k) { const f = .6 + .04 * bond80(k), m = {}; for (const [key, v] of Object.entries(PERK80[k].mods)) m[key] = Math.round(v * f * 1000) / 1000; return m; }
// Perk as separate text nodes (name · numbers · sentence) so each part translates on its own.
function perkHtml80(k) {
  const m = perkMods80(k), bits = Object.entries(m).filter(([key]) => key !== 'coin').map(([key, v]) => ['def', 'regen', 'stam'].includes(key) ? boonText50(key, Math.round(v * 10) / 10) : boonText50(key, v));
  if (k === 'netaji') bits.push('+' + Math.round((rideFor80() - 1) * 100) + '% mounted speed');
  if (k === 'bajiprabhu') bits.push('+' + (Math.round(.6 * (.6 + .04 * bond80(k)) * 10) / 10) + ' health/second in battle');
  return `<b class="perk80">${esc(PERK80[k].name)}</b>${bits.length ? ` · <span>${esc(bits.join(' · '))}</span>` : ''}${PERK80[k].text ? `<span class="perk80t">${esc(PERK80[k].text)}</span>` : ''}`;
}
const rideFor80 = () => 1 + .15 * (.6 + .04 * bond80('netaji'));
// ---- renown --------------------------------------------------------------------------------------------------------
function kirti80() {
  const s = saga50(), g = rpg80(); let saga = 0;
  for (const id in s.done) { const m = BY50[id]; if (m) saga += KIRTI_KIND80[m.kind] ?? 10; }
  const karma = typeof life28 === 'function' ? Math.max(0, life28().karma || 0) : 0;
  const parts = {Deeds: saga, Chapters: (state.q || 0) * 8, Victories: g.wins * 3 + g.wb * 10, Dharma: karma * 2 + g.help * 4, Talim: Math.min(40, g.kw * 2), Gaurav: Object.keys(g.gaurav).length * 5};
  let total = 0; for (const k in parts) total += parts[k];
  return {total, parts};
}
function tier80() {
  if (saga50().done.coronation) return 4;
  const t = kirti80().total; let i = 0; for (let j = 1; j < 4; j++) if (t >= TITLES80[j].at) i = j;
  return Math.max(i, Math.min(3, rpg80().tier));
}
// Netaji: mounted speed multiplier read every frame by update (runtime/030); the value is refreshed by the 1 s tick.
let ride80 = 1;
function rpgRide80() { return ride80; }

// ---- HUD: title under the name, Gaurav toast ------------------------------------------------------------------------
const title80 = document.createElement('small'); title80.id = 'title80'; title80.title = 'Kirti · renown and titles';
document.querySelector('#game .status .bars b')?.after(title80);
title80.addEventListener('click', e => { e.stopPropagation(); if (!modal && !combat && !busy && !battle44) kirtiPanel80(); });
const toast80 = document.createElement('div'); toast80.id = 'gaurav80'; toast80.hidden = true; $('game').append(toast80);
let toastQ80 = [], toastT80 = 0;
function toastBlocked80() { if (!modal) return false; const r = $('dialog').getBoundingClientRect(); return isMobile45() ? r.top < 84 : r.bottom > innerHeight - 140; }
function toastGaurav80(icon, head, text) { toastQ80.push([icon, head, text]); if (!toastT80) nextToast80(); }
function nextToast80() {
  // wait while an open dialog covers the toast's place (bottom centre on PC, top centre on mobile)
  if (toastQ80.length && toastBlocked80()) { toast80.hidden = true; toastT80 = setTimeout(nextToast80, 700); return; }
  const t = toastQ80.shift(); if (!t) { toast80.hidden = true; toastT80 = 0; return; }
  toast80.innerHTML = `<span>${esc(t[0])}</span><div><small>${esc(tr47(t[1]))}</small><b>${esc(tr47(t[2]))}</b></div>`; toast80.hidden = false;
  toast80.classList.remove('in80'); void toast80.offsetWidth; toast80.classList.add('in80');
  toastT80 = setTimeout(nextToast80, 3400);
}

// ---- Gaurav (achievements) -------------------------------------------------------------------------------------------
const ACTS80 = [...new Set(SAGA50.filter(m => m.kind === 'legend').map(m => m.act))];
const sagaCount80 = kind => Object.keys(saga50().done).filter(id => BY50[id]?.kind === kind).length;
const GAURAV80 = [
  ['oath', '✊', 'The Oath of Swarajya', 'Swear the oath at Raireshwar with your friends.', () => saga50().done.friends ? 1 : 0, 1, {xp: 60}],
  ['firstwin', '⚔', 'First Blood', 'Win your first fight.', () => rpg80().wins, 1, {xp: 30}],
  ['wins25', '⚔', 'Veteran of the Sahyadri', 'Win 25 fights.', () => rpg80().wins, 25, {xp: 200, coins: 40}],
  ['field', '♜', 'Field Commander', 'Win a battle with your army in the field.', () => rpg80().wb, 1, {xp: 120}],
  ['tech1', '✦', 'The First Technique', 'Learn a combat technique.', () => Object.keys(arts39().learned).length, 1, {xp: 40}],
  ['tech3', '✦', 'Three in Hand', 'Equip three techniques at once.', () => loadout39().length, 3, {xp: 80}],
  ['lvl10', '▲', 'Seasoned', 'Reach level 10.', () => level8(), 10, {coins: 30}],
  ['lvl20', '▲', 'Lion of the Deccan', 'Reach level 20.', () => level8(), 20, {coins: 80}],
  ['comp1', '⚑', 'Brothers in Arms', 'A companion joins Swarajya.', () => joined80().length, 1, {xp: 40}],
  ['compall', '⚑', 'The Inner Circle', 'All ten companions have joined you.', () => joined80().length, 10, {xp: 300}],
  ['party2', '⚑', 'Shoulder to Shoulder', 'Take two companions into the field.', () => party80().length, 2, {xp: 40}],
  ['bond10', '♦', 'Sworn Brother', 'Reach a bond of 10 with a companion.', () => Math.max(0, ...Object.keys(COMP50).map(bond80)), 10, {xp: 150}],
  ['talks', '☼', 'Words by the Fire', 'Share 15 conversations with your companions.', () => rpg80().talks, 15, {xp: 80}],
  ['kusti1', 'बल', 'Red Earth', 'Win your first kusti bout at a talim.', () => rpg80().kw, 1, {xp: 30}],
  ['kusti5', 'बल', 'Pehelwan', 'Win five kusti bouts.', () => rpg80().kw, 5, {xp: 80}],
  ['rustam', 'बल', 'Rustam-e-Maval', 'Reach the highest rank of the talim.', () => rpg80().kw, RANK80.at(-1).at, {xp: 250, coins: 50}],
  ['mardani', '⚔', 'Steel and Bamboo', 'Pass the Mardani khel drill three times.', () => rpg80().drills, 3, {xp: 60}],
  ['forts6', '♜', 'Gadkari', 'Visit six hill forts.', () => Object.keys(rpg80().forts).length, 6, {xp: 80}],
  ['fortsall', '♜', 'Lord of the Hill Forts', 'Visit every hill fort.', () => Object.keys(rpg80().forts).length, FORTS80.length, {xp: 200}],
  ...ACTS80.map(act => { const ms = SAGA50.filter(m => m.kind === 'legend' && m.act === act);
    return ['act_' + act.split(' ')[0], '✪', 'Act ' + act, 'Complete every legend of Act ' + act + '.', () => ms.filter(m => saga50().done[m.id]).length, ms.length, {xp: 150}]; }),
  ['errands10', '☷', 'Friend of the People', 'Complete 10 errands for townspeople, ministers and Jijabai.', () => sagaCount80('errand'), 10, {xp: 120}],
  ['favours3', '✉', 'Diplomat', 'Complete 3 favour missions in rival lands.', () => sagaCount80('favour'), 3, {xp: 120}],
  ['charity', '❀', 'Annadata', 'Help 5 people in need.', () => rpg80().help, 5, {xp: 60}],
  ['chhatrapati', '♛', 'Chhatrapati', 'Be crowned at Raigad.', () => saga50().done.coronation ? 1 : 0, 1, {xp: 300, coins: 100}],
  ['codex20', '▤', 'Keeper of the Bakhar', 'Unlock 20 Codex entries.', () => Object.keys(Codex50.book()).length, 20, {xp: 80}]
];
function checkGaurav80() {
  const g = rpg80(), won = [];
  for (const [id, icon, name, , test, need, rw] of GAURAV80) {
    if (g.gaurav[id]) continue;
    let v = 0; try { v = test(); } catch (e) { continue; }
    if (v < need) continue;
    g.gaurav[id] = state.days || 1; won.push([icon, name, rw]);
    if (rw.xp) state.xp += rw.xp; if (rw.coins) state.coins += rw.coins;
    log('Gaurav · ' + name);
  }
  if (!won.length) return;
  if (won.length > 3) toastGaurav80('✪', 'Gaurav', won.length + ' honours earned');
  else for (const [icon, name, rw] of won) toastGaurav80(icon, 'Gaurav · ' + [rw.xp && '+' + rw.xp + ' XP', rw.coins && '+' + rw.coins + ' coins'].filter(Boolean).join(' · '), name);
  save(); refresh();
}

// ---- the 1 s tick: party perks, renown, codex, daily gifts, intel, achievements ----------------------------------------
let tickN80 = 0, zoneSeen80 = '', partySig80 = '';
function tickRpg80() {
  if (typeof state === 'undefined' || !state || loading13 || !globalThis.saga50Ready) return;
  const g = rpg80(), s = saga50(); tickN80++;
  if (!toast80.hidden && toastBlocked80()) toast80.hidden = true; // a dialog opened over the toast
  // newly joined companions: codex, announcement, fill the party (quietly on the first ticks after loading a save)
  for (const k of joined80()) if (!g.known.includes(k)) {
    g.known.push(k); Codex50.unlock('pp_' + k);
    if (g.party.length < maxParty80() && !g.party.includes(k)) { g.party.push(k); if (tickN80 > 2) notify(npcName50(k) + ' rides with you · Companions in the More menu'); }
  }
  // party perks as one boon on the HUD
  const party = party80(), sig = party.join() + '|' + party.map(bond80).join();
  ride80 = party.includes('netaji') ? rideFor80() : 1;
  const pb = Boons50.list().find(b => b.id === 'party80');
  if (!party.length) { if (pb) Boons50.remove('party80'); }
  else if (sig !== partySig80 || !pb || pb.until - nowDay50() < .2) {
    const mods = {}; for (const k of party) for (const [key, v] of Object.entries(perkMods80(k))) mods[key] = (mods[key] || 0) + v;
    Boons50.add('party80', {name: 'Companions · ' + party.map(short80).join(' & '), icon: '⚑', src: party.map(k => PERK80[k].name).join(' · '), days: 1, mods});
  }
  partySig80 = sig;
  // renown and titles
  const tier = tier80(), T = TITLES80[tier];
  if (tier > g.tier) {
    g.tier = tier; log('Title · ' + T.full); toastGaurav80('❖', 'A new title', T.full);
    if (tier === 4) Codex50.unlock('rpg_cu_titles');
  }
  const kb = Boons50.list().find(b => b.id === 'kirti80');
  if (T.xp && (!kb || kb.until - nowDay50() < .2)) Boons50.add('kirti80', {name: 'Kirti · ' + T.full, icon: '❖', src: 'Renown', days: 1, mods: {xp: T.xp}});
  const tt = tr47(T.short); if (title80.textContent !== tt) title80.textContent = tt;
  // charity and relief from the chronicle
  const cl = state.chronicle || [];
  if (g.cl > cl.length) g.cl = cl.length;
  for (; g.cl < cl.length; g.cl++) if (/^Helped |Relief delivered|alms|charity|famine relief/i.test(cl[g.cl]?.text || '')) g.help++;
  // places
  if (FORTS80.includes(state.zone) && !g.forts[state.zone]) { g.forts[state.zone] = 1; if (Object.keys(g.forts).length >= 3) Codex50.unlock('rpg_w_gadkot'); }
  if (state.zone !== zoneSeen80 && !modal && !battle44) { zoneSeen80 = state.zone; intel80(); } // waits until arrival dialogs close
  syncTalim80();
  // codex
  for (const [id, items] of Object.entries(WEAPON_ITEMS80)) if (!Codex50.has(id) && items.some(k => count(k) > 0 || Object.values(syncGear8().slots).includes(k))) Codex50.unlock(id);
  if (s.done.afzal) Codex50.unlock('rpg_w_waghnakh');
  if (s.done.friends || joined80().length) Codex50.unlock('rpg_cu_maval');
  if (s.done.umberkhind || s.done.lalmahal || g.wins >= 5) Codex50.unlock('rpg_w_ganimi');
  if (s.done.coronation || state.q >= (STORY_BY_ID.raigad?.qIndex ?? 99)) Codex50.unlock('rpg_cu_ashta');
  if (s.done.panhala) Codex50.unlock('rpg_w_dandpatta');
  // a new day: gifts of renown, Kanhoji's letters
  if (g.day !== state.days) { const first = !g.day; g.day = state.days; if (!first) newDay80(T); }
  sagaBonus80();
  if (tickN80 % 2 === 0) checkGaurav80();
}
function newDay80(T) {
  const bits = [];
  if (T.food && count('food') < 10) { state.items.food = count('food') + T.food; bits.push('+' + T.food + ' ration'); }
  if (T.nazar) { state.coins += T.nazar; bits.push('+' + T.nazar + ' coins nazar'); }
  if (T.vol && realmReady()) { const a = army9(); if (a.field < T.cap) { const n = Math.min(T.vol, T.cap - a.field); a.field += n; a.recruited = (a.recruited || 0) + n; bits.push('+' + n + ' volunteers'); } }
  if (inParty80('kanhoji')) { const f = Object.keys(FACTIONS15).sort((a, b) => standing15(a) - standing15(b))[0]; if (f) { alter15(f, 1); bits.push(FACTIONS15[f].name + ' +1 (Kanhoji)'); } }
  if (bits.length) { notify('A new day · ' + TITLES80[tier80()].full + ' · ' + bits.join(' · ')); save(); refresh(); }
}
// Bahirji's intelligence when entering a region (once a day per region)
function intel80() {
  if (!inParty80('bahirji')) return;
  const g = rpg80(), z = zone(); if (!z || z.indoor || g.intel[state.zone] === state.days) return;
  g.intel[state.zone] = state.days;
  const herbs = z.landmarks.filter(a => a.type === 'herbs' && !state.gathered?.includes(a.id)).length, cave = caves48[state.zone] && !adventure().cleared?.[caves48[state.zone].id];
  const foes = Object.values(GROUPS).filter(gr => gr?.site && z.landmarks.some(l => l.id === gr.site)).length;
  const bits = [herbs && herbs + ' herb patch' + (herbs > 1 ? 'es' : ''), cave && 'a hidden cave', foes && foes + ' armed band' + (foes > 1 ? 's' : '')].filter(Boolean);
  const finds = [['arrows', 4], ['herb', 1], [null, 6]][(state.days + state.zone.length) % 3];
  if (finds[0]) state.items[finds[0]] = count(finds[0]) + finds[1]; else state.coins += finds[1];
  notify('Bahirji: ' + (bits.length ? bits.join(', ') + ' in this region' : 'nothing hidden here') + ' · a cache: ' + (finds[0] ? finds[1] + ' ' + itemName50(finds[0]) : finds[1] + ' coins'));
  save();
}
setInterval(() => { try { tickRpg80(); } catch (e) { console.warn('rpg80', e); } }, 1000);

// ---- companions in battle (called from runtime/540 and 550) ------------------------------------------------------------
function rpgJoin80(r) {
  try {
    if (!r || r.encounter45?.training || r.units.some(u => u.comp80)) return;
    const party = party80(); if (!party.length) return;
    const z = zone(), n = nav12(z), start = nearest12(n, state.x, state.y); if (start < 0) return;
    const reach = floodAgents12(n, start), lvl = level8(), cells = [];
    for (let j = 0; j < reach.end && cells.length < party.length; j++) {
      const [x, y] = point12(n, reach.q[j]), d = Math.hypot(x - state.x, y - state.y);
      if (d < 1.1 || d > 3.6 || !physicalFree(z, x, y) || !segment16(z, state.x, state.y, x, y)) continue;
      if (r.units.some(u => Math.hypot(u.x - x, u.y - y) < .9) || cells.some(c => Math.hypot(c[1] - x, c[2] - y) < .9)) continue;
      cells.push([reach.q[j], x, y]);
    }
    party.forEach((k, i) => {
      const c = cells[i] || [start, state.x + .6 * (i ? -1 : 1), state.y + .4], b = bond80(k), maxHp = Math.round(60 + lvl * 4 + b * 8);
      const u = agent12('saga50_' + k, npcName50(k), c[0], n, k === 'netaji' ? 'cavalry' : 'infantry');
      Object.assign(u, {x: c[1], y: c[2], uid: 'C80_' + k, comp80: k, short80: tr47(short80(k)), slot80: i, enemy44: false, battle44: true, hp: maxHp, maxHp,
        power80: Math.round(5 + lvl * .45 + b * .7), cool: .8 + i * .25, riding44: k === 'netaji' || !!state.horse, heading42: state.yaw || 0});
      r.units.push(u);
    });
    r.rpg80 = {t: 0, saved: 0, party: party.slice()};
    r.fx.push({x: state.x, y: state.y, text: tr47('Har Har Mahadev!'), t: 1.6});
  } catch (e) { console.warn('rpgJoin80', e); }
}
// Per companion, per frame: fight foes near Shivaji, otherwise keep to his side. Returns true when it moved the unit itself.
function rpgUnit80(r, u, dt, enemies, z, n) {
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i], ax = e.x - state.x, ay = e.y - state.y, bx = e.x - u.x, by = e.y - u.y;
    if (ax * ax + ay * ay < 64 || bx * bx + by * by < 12) return false;
  }
  const ang = (state.yaw || 0) + Math.PI + (u.slot80 % 2 ? .95 : -.95), tx = state.x + Math.cos(ang) * 1.5, ty = state.y + Math.sin(ang) * 1.5;
  const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
  if (d < .45) { u.moving = false; return true; }
  if (d > 14 && physicalFree(z, tx, ty)) { u.x = tx; u.y = ty; u.path.length = 0; return true; }
  const speed = (u.kind === 'cavalry' ? 4.1 : 2.9) * (d > 4 ? 1.45 : 1), step = Math.min(dt * speed, d), x = u.x + dx / d * step, y = u.y + dy / d * step;
  u.heading42 = Math.atan2(dy, dx);
  if (segment16(z, u.x, u.y, x, y)) { u.x = x; u.y = y; u.moving = true; }
  else { if (r.pathClock > .9) u.path = pathAgent12(n, u, nearest12(n, tx, ty)); advanceAgent12(u, dt, speed); }
  return true;
}
// Once per battle frame, before the win/loss checks: knock-downs, rising again, Baji Prabhu, Hiroji.
function rpgTick80(r, dt) {
  const R = r.rpg80; if (!R) return;
  R.t += dt;
  for (const u of r.units) {
    if (!u.comp80) continue;
    if (u.hp <= 0) {
      if (!u.down80) { u.down80 = R.t; r.fx.push({x: u.x, y: u.y, text: u.short80 + ' · ' + tr47('Knocked down!'), t: 1.4}); notify(u.short80 + ' is knocked down — he will recover after the fight.'); }
      else if (!u.rose80 && R.t - u.down80 > 9 && (u.comp80 === 'tanaji' || bond80(u.comp80) >= 8)) {
        u.rose80 = 1; u.down80 = 0; u.hp = Math.round(u.maxHp * .4); r.fx.push({x: u.x, y: u.y, text: tr47('Har Har Mahadev!'), t: 1.4}); notify(u.short80 + ' rises again!');
      }
    } else if (u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + dt * .5);
  }
  if (R.party.includes('bajiprabhu') && state.hp > 0 && state.hp < 100) state.hp = Math.min(100, state.hp + .6 * (.6 + .04 * bond80('bajiprabhu')) * dt);
  if (state.hp <= 0 && R.party.includes('hiroji') && !R.saved) { R.saved = 1; state.hp = 30; r.fx.push({x: state.x, y: state.y, text: tr47('Hiroji pulls you clear!'), t: 1.6}); notify('Hiroji throws himself between you and the blow!'); }
}
function rpgBattleEnd80(r, won) {
  try {
    const c = r?.encounter45; if (!r || c?.training) return;
    const g = rpg80(); if (won) { g.wins++; if (!c) g.wb++; }
    const comps = r.units.filter(u => u.comp80); if (!comps.length) return;
    if (won) {
      for (const u of comps) bondXp80(u.comp80, 1);
      const down = comps.filter(u => u.hp <= 0);
      notify(comps.map(u => u.short80).join(' and ') + ' fought beside you' + (down.length ? ' · ' + down.map(u => u.short80).join(' and ') + ' back on his feet' : '') + ' · bond grows');
    } else notify(comps.map(u => u.short80).join(' and ') + ' carried you from the field. Rest, and try again.');
  } catch (e) { console.warn('rpgBattleEnd80', e); }
}
// Kanhoji: favour missions completed while he rides with you earn extra relations.
let doneSeen80 = null;
function sagaBonus80() {
  const s = saga50(), ids = Object.keys(s.done);
  if (!doneSeen80) { doneSeen80 = new Set(ids); return; }
  for (const id of ids) if (!doneSeen80.has(id)) {
    doneSeen80.add(id); const m = BY50[id];
    if (m?.kind === 'favour' && m.faction && inParty80('kanhoji')) { alter15(m.faction, 3); notify('Kanhoji’s letters · ' + (FACTIONS15[m.faction]?.name || '') + ' relations +3'); }
  }
}

// ---- panels ------------------------------------------------------------------------------------------------------------
function joinsIn80(k) {
  const m = SAGA50.find(m => (m.reward?.join || []).includes(k) || m.stages.some(st => st[0] === 'choose' && st[4].some(o => (o[2]?.join || []).includes(k))));
  return m ? m.title + ' (' + m.year + ')' : 'the saga';
}
function compsPanel80() {
  const g = rpg80(), j = joined80(), party = party80(), max = maxParty80();
  const card = k => {
    const b = bond80(k), on = party.includes(k), talked = g.talk[k] === state.days;
    return `<div class="comp80 ${on ? 'on' : ''}"><div class="comp80-pic">${portraitMarkup('saga50_' + k)}</div><div class="comp80-body">
      <b>${esc(npcName50(k))}</b><small>${esc(NPC50[k][1])}</small>
      <div class="comp80-bond" title="Bond ${b}/10">${'♦'.repeat(b)}<i>${'◇'.repeat(10 - b)}</i><small>${b < 10 ? (g.bx[k] || 0) + '/' + bondNeed80(k) + ' to next' : 'sworn'}</small></div>
      <p>${perkHtml80(k)}</p>
      <details><summary>Biography</summary><p>${esc(CODEX50['pp_' + k]?.text || COMP50[k])}</p></details></div>
      <div class="comp80-acts"><button data-action="rpg80:party:${k}" class="${on ? 'on' : ''}">${on ? '✓ In party' : 'Take along'}</button><button data-action="rpg80:talk:${k}" ${talked ? 'disabled' : ''}>${talked ? 'Spoke today' : 'Talk'}</button></div></div>`;
  };
  const locked = Object.keys(COMP50).filter(k => !j.includes(k));
  open(`<div class="tag">Companions · ${party.length}/${max} in your party</div><h1>Friends of Swarajya</h1>
    <p class="comp80-note">Up to ${max} companions ride with you. In battles and road fights they fight beside you, can be knocked down but never die, and recover afterwards. Bond grows when you fight together and talk each day.</p>
    ${j.map(card).join('') || '<p>Your first companions join at Raireshwar.</p>'}
    ${locked.length ? `<h3>Yet to join</h3><div class="comp80-locked">${locked.map(k => `<span title="Joins in ${esc(joinsIn80(k))}"><b>${esc(npcName50(k))}</b><small>${esc(joinsIn80(k))}</small></span>`).join('')}</div>` : ''}
    ${btn('Close', '', 'close')}`);
}
function talk80(k) {
  const g = rpg80(); if (!saga50().joined[k]) return;
  let gain = '';
  if (g.talk[k] !== state.days) { g.talk[k] = state.days; g.talks++; const up = bondXp80(k, 1); gain = up ? 'Your bond deepens · ' + bond80(k) + '/10' : 'Bond +1 toward the next level'; save(); }
  const lines = TALK80[k] || [COMP50[k]], line = lines[(state.days + bond80(k) * 3) % lines.length];
  open(`<div class="dialogue-head">${portraitMarkup('saga50_' + k)}<div><div class="tag">${esc(NPC50[k][1])}</div><h1>${esc(npcName50(k))}</h1></div></div>
    <p class="comp80-line">“${esc(line)}”</p>${gain ? `<p class="note">${esc(gain)}</p>` : '<p class="note">You have already spoken today. Come back tomorrow.</p>'}
    ${btn('Back to companions', '', 'rpg80:comps', false, true)}${btn('Close', '', 'close')}`);
}
function kirtiPanel80() {
  const {total, parts} = kirti80(), t = tier80(), T = TITLES80[t], next = TITLES80[t + 1];
  const pct = next && Number.isFinite(next.at) ? Math.min(100, (total - T.at) / (next.at - T.at) * 100) : 100;
  open(`<div class="tag">Kirti · renown</div><h1>${esc(T.full)}</h1>
    <div class="kirti80-top"><b>${total}</b><span>kirti</span><div class="progress"><i style="width:${pct}%"></i></div><small>${next ? (Number.isFinite(next.at) ? 'Next title · ' + esc(next.full) + ' at ' + next.at : 'Next title · ' + esc(next.full) + ' · after the coronation at Raigad') : 'The highest title of the land'}</small></div>
    <div class="kirti80-parts">${Object.entries(parts).map(([k, v]) => `<span><small>${k}</small><b>${v}</b></span>`).join('')}</div>
    <h3>Titles</h3>${TITLES80.map((x, i) => `<div class="saga50-row ${i <= t ? 'done' : 'locked'}"><div><b>${i <= t ? '❖' : '◇'} ${esc(x.full)}</b><small>${esc(x.perk)}</small></div><span>${Number.isFinite(x.at) ? x.at : 'crown'}</span></div>`).join('')}
    ${t === 4 ? '<p class="kirti80-crown">Kshatriya Kulavatansa Sinhasanadhishwar Maharajadhiraj Chhatrapati Shivaji Maharaj · Haindava Dharmoddharak</p>' : ''}
    <p class="note">Kirti grows with legends and errands, chapters of the story, victories, charity and relief, the talim and every honour (Gaurav).</p>
    ${btn('Gaurav · honours', Object.keys(rpg80().gaurav).length + ' / ' + GAURAV80.length, 'rpg80:gaurav')}${btn('Close', '', 'close')}`);
}
function gauravPanel80() {
  const g = rpg80(), n = Object.keys(g.gaurav).length;
  open(`<div class="tag">Gaurav · honours of Swarajya</div><h1>${n} / ${GAURAV80.length} honours</h1>
    <div class="gaurav80">${GAURAV80.map(([id, icon, name, desc, test, need, rw]) => { let v = 0; try { v = Math.min(need, test()); } catch (e) {} const got = !!g.gaurav[id];
      return `<div class="${got ? 'got' : ''}"><span>${esc(icon)}</span><div><b>${esc(name)}</b><small>${esc(desc)}</small><small class="rw">${got ? '✓ Earned' : need > 1 ? v + ' / ' + need : 'Not yet'} · ${[rw.xp && rw.xp + ' XP', rw.coins && rw.coins + ' coins'].filter(Boolean).join(' · ')}</small></div></div>`; }).join('')}</div>
    ${btn('Kirti · titles', '', 'rpg80:kirti')}${btn('Close', '', 'close')}`);
}
function rpgMenu80() {
  return `<div class="rpg80-row"><button data-action="rpg80:comps"><span>⚑</span>Companions</button><button data-action="rpg80:kirti"><span>❖</span>Kirti</button><button data-action="rpg80:gaurav"><span>✪</span>Gaurav</button><button data-action="rpg80:codex"><span>▤</span>Codex</button></div>`;
}
function rpgLinks80() { return `<button data-action="rpg80:comps">⚑ Companions</button><button data-action="rpg80:gaurav">✪ Gaurav</button><button data-action="rpg80:codex">▤ Codex</button>`; }

// ---- the talim: vastad, kusti bout, Mardani khel drill -------------------------------------------------------------------
const rank80 = () => { const w = rpg80().kw; let i = 0; RANK80.forEach((r, j) => { if (w >= r.at) i = j; }); return i; };
function talimPanel80(z) {
  const A = AKHADA80[z]; if (!A) return;
  const g = rpg80(), r = rank80(), R = RANK80[r], next = RANK80[r + 1];
  Codex50.unlock('rpg_cu_kusti');
  const lines = ['Red earth, ghee and discipline — that is all a body needs. And respect for Bajrang Bali.', 'Touch the earth before you touch a man. The earth has thrown better wrestlers than you.',
    'Your Mavals climb cliffs at night. Here we teach them to keep their breath when a bigger man is on top of them.', 'A pehelwan who boasts outside the pit has already lost inside it.'];
  open(`<div class="dialogue-head">${portraitMarkup('rpg80_vastad_' + z)}<div><div class="tag">${esc(A.name)} · Hanuman akhada</div><h1>${esc(A.vastad)}</h1></div></div>
    <p>“${esc(lines[(state.days + r) % lines.length])}”</p>
    <div class="talim80-rank"><b>${esc(R.name)}</b><span>${g.kw} wins · ${g.kl} falls</span><small>${next ? 'Next rank · ' + esc(next.name) + ' · ' + next.at + ' wins' : 'The highest rank of the talim'}</small><small>Opponent · ${esc(R.opp)}</small></div>
    ${btn('Kusti bout', g.kday === state.days ? 'XP already earned today · practice and the talim blessing remain' : 'Timing and breath · XP once a day · a win brings the talim blessing', 'rpg80:bout:' + z, false, true)}
    ${btn('Mardani khel drill', g.dday === state.days ? 'Done today · practice only' : 'Lathi, dandpatta and fari-gadga · a blessing once a day', 'rpg80:drill:' + z)}
    ${btn('About kusti and the talim', 'Codex', 'rpg80:codex:customs')}${btn('Leave', '', 'close')}`);
}
// bout state; the animation loop runs only while the bout dialog is open
let bout80 = null, kustiBg80 = null;
const DAV80 = ['Dhak', 'Dhobi pachhad', 'Kalajang', 'Bagal dubbi', 'Ghisa', 'Lapet'], COUNTER80 = ['Sawari', 'Nikal', 'Kainchi'];
function kustiBackground80() {
  if (kustiBg80) return kustiBg80;
  const c = document.createElement('canvas'); c.width = 480; c.height = 180; const g = c.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 0, 78); gr.addColorStop(0, '#d8c8a2'); gr.addColorStop(1, '#bfa77c'); g.fillStyle = gr; g.fillRect(0, 0, 480, 78);
  g.fillStyle = '#a58c62'; for (let x = 0; x < 480; x += 40) g.fillRect(x, 0, 2, 78);
  // niche with Maruti: vermilion figure with his mace, marigold garland, oil lamp
  g.fillStyle = '#6d5236'; g.beginPath(); g.moveTo(64, 74); g.lineTo(64, 26); g.arc(88, 26, 24, Math.PI, 0); g.lineTo(112, 74); g.fill();
  g.fillStyle = '#e0602a'; g.beginPath(); g.ellipse(88, 52, 13, 19, 0, 0, 6.283); g.fill(); g.beginPath(); g.arc(88, 28, 9, 0, 6.283); g.fill();
  g.strokeStyle = '#c9a24a'; g.lineWidth = 4; g.beginPath(); g.moveTo(101, 62); g.lineTo(106, 30); g.stroke(); g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(106, 27, 6, 0, 6.283); g.fill();
  for (let i = 0; i < 9; i++) { const a = Math.PI * (.15 + i * .0875); g.fillStyle = i % 2 ? '#f0a020' : '#f5c542'; g.beginPath(); g.arc(88 + Math.cos(a) * 18, 30 + Math.sin(a) * 18, 3, 0, 6.283); g.fill(); }
  g.fillStyle = '#ffd36b'; g.beginPath(); g.ellipse(88, 73, 5, 2, 0, 0, 6.283); g.fill(); g.fillStyle = '#ffb347'; g.beginPath(); g.ellipse(88, 68, 2, 4, 0, 0, 6.283); g.fill();
  // bhagwa flag
  g.strokeStyle = '#5a3d22'; g.lineWidth = 3; g.beginPath(); g.moveTo(430, 76); g.lineTo(430, 6); g.stroke();
  g.fillStyle = '#f07a1a'; g.beginPath(); g.moveTo(431, 8); g.lineTo(466, 16); g.lineTo(446, 21); g.lineTo(466, 27); g.lineTo(431, 34); g.fill();
  // the pit
  gr = g.createLinearGradient(0, 78, 0, 180); gr.addColorStop(0, '#9e4426'); gr.addColorStop(1, '#7b301a'); g.fillStyle = gr; g.fillRect(0, 78, 480, 102);
  g.fillStyle = '#5c2614'; g.fillRect(0, 76, 480, 4);
  for (let i = 0; i < 260; i++) { g.fillStyle = i % 7 === 0 ? '#d9a44155' : i % 2 ? '#c4643a66' : '#5e231266'; g.fillRect(noise17(i, 31) * 480, 80 + noise17(i, 37) * 100, 2, 2); }
  g.fillStyle = '#6a4a2a'; g.beginPath(); g.ellipse(372, 92, 9, 7, 0, 0, 6.283); g.fill(); g.fillStyle = '#8a6438'; g.beginPath(); g.ellipse(390, 95, 7, 6, 0, 0, 6.283); g.fill();
  return kustiBg80 = c;
}
function man80(g, x, y, dir, lean, skin, lang, pose) {
  g.save(); g.translate(x, y); if (pose === 2) g.rotate(-dir * 1.45);
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = skin; g.lineWidth = 8;
  g.beginPath(); g.moveTo(-5 * dir, -30); g.lineTo(-12 * dir, -15); g.lineTo(-15 * dir, 0); g.moveTo(4 * dir, -30); g.lineTo(11 * dir, -16); g.lineTo(14 * dir, 0); g.stroke();
  g.fillStyle = lang; g.fillRect(-9, -39, 18, 11);
  g.translate(0, -35); g.rotate(lean * dir);
  g.fillStyle = skin; g.beginPath(); g.ellipse(0, -14, 10, 17, 0, 0, 6.283); g.fill();
  g.beginPath(); g.arc(4 * dir, -36, 7.5, 0, 6.283); g.fill();
  g.fillStyle = '#1d1510'; g.beginPath(); g.arc(4 * dir, -38, 7.6, Math.PI, 0); g.fill();
  g.fillStyle = '#c0392b'; g.fillRect(4 * dir - 1, -36, 2, 4);
  g.lineWidth = 6; g.beginPath();
  if (pose === 1) { g.moveTo(0, -25); g.lineTo(8 * dir, -15); g.lineTo(10 * dir, -24); }
  else { g.moveTo(2 * dir, -25); g.lineTo(18 * dir, -21); g.lineTo(26 * dir, -27); g.moveTo(-2 * dir, -22); g.lineTo(14 * dir, -11); g.lineTo(24 * dir, -15); }
  g.stroke();
  g.fillStyle = '#b5552e77'; g.beginPath(); g.arc(-3 * dir, -8, 4, 0, 6.283); g.fill(); g.beginPath(); g.arc(3 * dir, -21, 3, 0, 6.283); g.fill();
  g.restore();
}
function drawBout80(b) {
  const g = b.ctx; g.drawImage(kustiBackground80(), 0, 0);
  const bob = Math.sin(b.t * 6) * 1.2, shift = Math.max(-38, Math.min(38, b.bal * .38)), y = 158;
  if (b.phase === 'salute') { man80(g, 190, y, 1, 0, '#b5774a', '#c0392b', 1); man80(g, 290, y, -1, 0, '#8d5a36', '#f2e6c8', 1); }
  else if (b.phase === 'done') {
    if (b.won) { man80(g, 250, y, 1, .1, '#b5774a', '#c0392b', 0); man80(g, 300, y + 4, -1, 0, '#8d5a36', '#f2e6c8', 2); }
    else { man80(g, 180, y + 4, 1, 0, '#b5774a', '#c0392b', 2); man80(g, 230, y, -1, .1, '#8d5a36', '#f2e6c8', 0); }
  } else {
    const leanO = .55 - Math.max(0, b.bal) / 100 * .9 + Math.max(0, -b.bal) / 100 * .25, leanS = .55 - Math.max(0, -b.bal) / 100 * .9 + Math.max(0, b.bal) / 100 * .25;
    man80(g, 219 + shift, y + bob * .5, 1, leanS, '#b5774a', '#c0392b', 0); man80(g, 261 + shift, y - bob * .5, -1, leanO, '#8d5a36', '#f2e6c8', 0);
  }
  // balance meter
  g.fillStyle = '#1b130ecc'; g.fillRect(120, 6, 240, 12); g.fillStyle = '#ffffff55'; g.fillRect(239, 4, 2, 16);
  const w = Math.abs(b.bal) / 100 * 118; g.fillStyle = b.bal >= 0 ? '#f0a020' : '#c0392b'; g.fillRect(b.bal >= 0 ? 241 : 239 - w, 8, w, 8);
  g.font = 'bold 10px system-ui'; g.textAlign = 'left'; g.fillStyle = '#fbe3b0'; g.fillText(trc80('Pinned'), 124, 30); g.textAlign = 'right'; g.fillText(trc80('Chit!'), 356, 30);
  g.textAlign = 'right'; g.font = 'bold 12px system-ui'; g.fillText(Math.max(0, Math.ceil(40 - b.t)) + 's', 472, 16);
  // breath (dam)
  g.textAlign = 'left'; g.font = 'bold 10px system-ui'; g.fillText(trc80('Dam'), 8, 16); g.fillStyle = '#1b130ecc'; g.fillRect(36, 8, 70, 8); g.fillStyle = b.sp < 14 ? '#c0392b' : '#7fb069'; g.fillRect(36, 8, b.sp * .7, 8);
  if (b.phase === 'fight') {
    // timing bar: press Dav while the marker is inside the green window
    const m = (Math.sin(b.ph) + 1) / 2;
    g.fillStyle = '#1b130ecc'; g.fillRect(90, 166, 300, 10); g.fillStyle = '#7fb069'; g.fillRect(90 + (b.c - b.w / 2) * 300, 166, b.w * 300, 10);
    g.fillStyle = '#ffe6a0'; g.fillRect(88 + m * 300, 162, 4, 18);
    if (b.warn > 0) { g.fillStyle = (b.t * 8 | 0) % 2 ? '#c0392bee' : '#8e2418ee'; g.fillRect(300, 40, 150, 24); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 12px system-ui'; g.fillText(trc80('He attacks — Counter!'), 375, 56); }
  }
  if (b.msgT > 0) { g.globalAlpha = Math.min(1, b.msgT); g.textAlign = 'center'; g.font = 'bold 18px Georgia,serif'; g.fillStyle = '#1b130e'; g.fillText(b.msg, 241, 61); g.fillStyle = '#ffe6a0'; g.fillText(b.msg, 240, 60); g.globalAlpha = 1; }
  if (b.phase === 'salute') { g.textAlign = 'center'; g.font = 'bold 13px Georgia,serif'; g.fillStyle = '#fbe3b0'; g.fillText(trc80('Touch the red earth to your brow and salute Bajrang Bali'), 240, 174); }
}
// canvas words go through the language dictionary once per language (tr47 is too heavy to call every frame)
const trCache80 = new Map();
function trc80(s) { const k = lang47() + '|' + s; let v = trCache80.get(k); if (v === undefined) { v = tr47(s); trCache80.set(k, v); } return v; }
function say80(b, ...parts) { b.msg = parts.map(trc80).join(' — '); b.msgT = 1.6; }
function stepBout80(b, dt) {
  b.t += dt; b.msgT = Math.max(0, b.msgT - dt); if (b.phase !== 'fight') return;
  b.ph += dt * b.speed; b.sp = Math.min(100, b.sp + dt * b.regen);
  if (b.warn > 0) { b.warn -= dt; if (b.warn <= 0) { b.bal -= b.hit; say80(b, DAV80[(b.t * 10 | 0) % DAV80.length], 'He throws you back'); b.next = b.t + b.gap * (.8 + Math.random() * .5); } }
  else if (b.t >= b.next) b.warn = b.warnDur;
  if (b.bal >= 100) endBout80(b, true, 'chit'); else if (b.bal <= -100) endBout80(b, false, 'chit'); else if (b.t >= 40) endBout80(b, b.bal > 0, 'points');
}
function davBout80() {
  const b = bout80; if (!b) return;
  if (b.phase === 'salute') { b.phase = 'fight'; b.t = 0; b.next = 2.2; say80(b, 'Jai Bajrang Bali!'); padBout80(b); return; }
  if (b.phase !== 'fight') return;
  if (b.sp < 14) { say80(b, 'Out of breath', 'Wait for your dam'); return; }
  b.sp -= 14; const m = (Math.sin(b.ph) + 1) / 2;
  if (Math.abs(m - b.c) <= b.w / 2) { b.bal += b.gain; say80(b, DAV80[b.davs++ % DAV80.length]); b.c = .2 + Math.random() * .6; }
  else { b.bal -= 6; say80(b, 'Slipped', 'He holds firm'); }
}
function counterBout80() {
  const b = bout80; if (!b || b.phase !== 'fight') return;
  if (b.warn > 0) { b.warn = 0; b.bal += 10; say80(b, COUNTER80[b.cnt++ % COUNTER80.length], 'Countered!'); b.next = b.t + b.gap * (.8 + Math.random() * .5); }
  else { b.sp = Math.max(0, b.sp - 8); say80(b, 'Too early', 'He was not attacking'); }
}
function padBout80(b) {
  const pad = document.getElementById('kustiPad80'); if (!pad) return;
  const pc = !isMobile45();
  if (b.phase === 'salute') pad.innerHTML = `<button class="primary" data-k="dav">Jai Bajrang Bali!<small>${dv45('Press Space to begin || Tap to begin')}</small></button>`;
  else if (b.phase === 'fight') pad.innerHTML = `<button class="primary" data-k="dav">Dav<small>${dv45('Space or F · in the green window || Tap in the green window')}</small></button><button data-k="counter">Counter<small>${dv45('G · when he attacks || Tap when he attacks')}</small></button>`;
  else {
    pad.innerHTML = `<p class="kusti80-res">${b.result.map(t => `<span>${esc(t)}</span>`).join(' ')}</p><button class="primary" data-k="again">Another bout</button><button data-k="back">Back to the vastad</button>`;
  }
}
function startBout80(z) {
  const r = rank80(), str = stat8('Strength'), agi = stat8('Agility'), end = stat8('Endurance');
  bout80 = {z, r, phase: 'salute', t: 0, ph: 0, bal: 0, sp: 100, warn: 0, next: 0, msg: '', msgT: 0, davs: 0, cnt: 0, last: 0,
    speed: 2.3 + .35 * r, c: .5, w: Math.max(.11, Math.min(.32, .24 + .008 * (str - 5) + .005 * (agi - 5) - .025 * r)),
    gain: 17 + Math.min(12, .6 * (str - 5)), regen: 9 + Math.min(8, .4 * (end - 5)), gap: 3.3 - .3 * r, warnDur: Math.max(.5, .95 - .08 * r), hit: 13 + 3 * r};
  open(`<div class="tag">${esc(AKHADA80[z].name)} · ${esc(RANK80[r].name)}</div><h1 class="kusti80-h">${esc(RANK80[r].opp)}</h1>
    <canvas id="kustiCv80" class="kusti80-cv" width="480" height="180" aria-label="Wrestling bout in the red earth pit"></canvas>
    <div id="kustiPad80" class="kusti80-pad"></div><p class="note kusti80-help">${esc(dv45('Press Dav while the marker is in the green window; when he attacks, press Counter. Pin him (Chit!) before the time runs out. || Tap Dav while the marker is in the green window; when he attacks, tap Counter. Pin him (Chit!) before time runs out.'))}</p>`);
  const b = bout80; b.cv = document.getElementById('kustiCv80'); b.ctx = b.cv.getContext('2d');
  padBout80(b); requestAnimationFrame(frameBout80);
}
function frameBout80(ts) {
  const b = bout80; if (!b) return;
  if (!b.cv.isConnected || $('overlay').classList.contains('hidden')) { bout80 = null; return; }
  const dt = b.last ? Math.min(.05, (ts - b.last) / 1000) : 0; b.last = ts;
  stepBout80(b, dt); drawBout80(b);
  if (b.phase !== 'done' || b.msgT > 0) requestAnimationFrame(frameBout80);
}
function endBout80(b, won, how) {
  b.phase = 'done'; b.won = won; const g = rpg80(), oldRank = rank80();
  let res;
  if (won) {
    g.kw++; const xp = 35 + 15 * b.r, first = g.kday !== state.days;
    if (first) { g.kday = state.days; state.xp += xp; }
    Boons50.add('kusti80', {name: 'Talim strength', icon: 'बल', src: 'Kusti at the ' + AKHADA80[b.z].name, days: 1, mods: {dmg: .05, stam: 4}});
    say80(b, how === 'chit' ? 'Chitpat! His back touches the earth' : 'Won on points');
    res = [how === 'chit' ? 'Chitpat — a clean pin.' : 'A win on points.', first ? '+' + xp + ' XP' : 'XP already earned today.', 'Talim blessing: +5% damage, +4 stamina an hour for a day.'];
    if (rank80() > oldRank) { res.push('New rank: ' + RANK80[rank80()].name); log('Talim rank · ' + RANK80[rank80()].name); toastGaurav80('बल', 'Talim rank', RANK80[rank80()].name); }
  } else { g.kl++; say80(b, how === 'chit' ? 'Pinned — the earth wins today' : 'He wins on points'); res = ['The vastad nods: “Again tomorrow. The earth teaches those who return.”']; }
  b.result = res; save(); refresh(); padBout80(b); drawBout80(b); localize47();
}
// Mardani khel: eight calls, answer each with the right weapon before the bar runs out (no animation loop: CSS timer)
let drill80 = null;
const MOVES80 = [['Lathi', ['gherao — whirl the staff', 'vaar — overhead strike']], ['Dandpatta', ['kaat — the long cut', 'phiraki — spinning sweep']], ['Fari-gadga', ['rok — shield block', 'dhakka — shield bash']]];
function startDrill80(z) {
  const pc = !isMobile45();
  drill80 = {z, i: 0, ok: 0, want: -1, timer: 0};
  open(`<div class="tag">${esc(AKHADA80[z].name)} · Mardani khel</div><h1 class="kusti80-h">Mardani khel drill</h1>
    <div class="drill80"><div id="drillCall80" class="drill80-call">The vastad raises his lathi…</div><div class="drill80-time"><i id="drillTime80"></i></div><small id="drillScore80">0 / 8</small></div>
    <div class="drill80-pad">${MOVES80.map(([w], i) => `<button data-m="${i}">${['◀', '▲', '▶'][i]} ${w}${pc ? `<small>${['← / 1', '↑ / 2', '→ / 3'][i]}</small>` : ''}</button>`).join('')}</div>
    <p class="note">${dv45('Press the matching key (← ↑ → or 1 2 3) or click the weapon before the bar runs out. Six of eight earns the day’s blessing. || Tap the matching weapon before the bar runs out. Six of eight earns the day’s blessing.')}</p>`);
  drill80.timer = setTimeout(nextCall80, 900);
}
function nextCall80() {
  const d = drill80; if (!d || !document.getElementById('drillCall80')) { drill80 = null; return; }
  if (d.i >= 8) return endDrill80(d);
  d.want = Math.floor(Math.random() * 3); const [w, calls] = MOVES80[d.want], call = calls[d.i % 2], time = Math.max(.9, 1.5 - d.i * .07);
  document.getElementById('drillCall80').textContent = trc80(w) + ' · ' + trc80(call);
  const bar = document.getElementById('drillTime80'); bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth; bar.style.transition = `width ${time}s linear`; bar.style.width = '0%';
  d.timer = setTimeout(() => answer80(-1), time * 1000);
}
function answer80(m) {
  const d = drill80; if (!d || d.want < 0) return;
  clearTimeout(d.timer); const good = m === d.want; d.want = -1; d.i++; if (good) d.ok++;
  const call = document.getElementById('drillCall80'); if (!call) { drill80 = null; return; }
  call.textContent = trc80(good ? '✓ Clean!' : m < 0 ? '✗ Too slow' : '✗ Wrong weapon'); call.className = 'drill80-call ' + (good ? 'ok' : 'bad');
  document.getElementById('drillScore80').textContent = d.ok + ' / 8';
  d.timer = setTimeout(() => { if (document.getElementById('drillCall80')) document.getElementById('drillCall80').className = 'drill80-call'; nextCall80(); }, 380);
}
function endDrill80(d) {
  drill80 = null; const g = rpg80(), pass = d.ok >= 6, first = g.dday !== state.days;
  let res = d.ok + ' / 8 · ';
  if (pass) {
    g.drills++; Codex50.unlock('rpg_cu_mardani');
    if (first) { g.dday = state.days; state.xp += 25; Boons50.add('mardani80', {name: 'Mardani khel', icon: '⚔', src: 'Drill at the talim', days: 1, mods: {crit: .04, def: 1}}); res += '+25 XP · ' + tr47('Blessing: +4% critical, +1 defence for a day.'); }
    else res += tr47('Good practice. The blessing comes once a day.');
  } else res += tr47('The vastad shakes his head: “Faster. Again.”');
  save(); refresh();
  const call = document.getElementById('drillCall80'); if (call) call.textContent = res;
  const pad = document.querySelector('.drill80-pad'); if (pad) pad.innerHTML = `<button class="primary" data-k="drill">Drill again</button><button data-k="back">Back to the vastad</button>`; localize47();
}
// one capture listener: keys go to the bout/drill only while one is open
addEventListener('keydown', e => {
  if (!modal || (!bout80 && !drill80)) return;
  const k = String(e.key || '').toLowerCase();
  if (bout80 && (k === ' ' || k === 'f' || k === 'g')) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) (k === 'g' ? counterBout80 : davBout80)(); return; }
  const m = drill80 ? {'1': 0, arrowleft: 0, a: 0, '2': 1, arrowup: 1, w: 1, '3': 2, arrowright: 2, d: 2}[k] : undefined;
  if (m !== undefined) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) answer80(m); }
}, true);
// touch/mouse: pointerdown for immediate response
$('content').addEventListener('pointerdown', e => {
  const t = e.target.closest?.('[data-k],[data-m]'); if (!t) return;
  e.preventDefault();
  if (t.dataset.m !== undefined) return answer80(+t.dataset.m);
  const k = t.dataset.k, z = bout80?.z || drill80?.z || (AKHADA80[state.zone] ? state.zone : null); if (!z) return;
  if (k === 'dav') davBout80(); else if (k === 'counter') counterBout80();
  else if (k === 'again') { const zz = bout80?.z || z; bout80 = null; startBout80(zz); }
  else if (k === 'drill') startDrill80(z);
  else if (k === 'back') { bout80 = null; drill80 = null; talimPanel80(z); }
});

// ---- registries ----------------------------------------------------------------------------------------------------------
ACT50.rpg80 = k => {
  const [, verb, a] = String(k).split(':');
  if (verb === 'comps') return compsPanel80();
  if (verb === 'party') {
    const g = rpg80(), p = party80();
    if (p.includes(a)) g.party = p.filter(x => x !== a);
    else if (!saga50().joined[a]) return;
    else if (p.length >= maxParty80()) { notify('Your party is full (' + maxParty80() + '). Leave someone at camp first.'); return; }
    else g.party = [...p, a];
    save(); tickRpg80(); return compsPanel80();
  }
  if (verb === 'talk') return talk80(a);
  if (verb === 'kirti') return kirtiPanel80();
  if (verb === 'gaurav') return gauravPanel80();
  if (verb === 'codex') return Codex50.open(a);
  if (verb === 'talim' && AKHADA80[a]) return talimPanel80(a);
  if (verb === 'bout' && AKHADA80[a] && state.zone === a) return startBout80(a);
  if (verb === 'drill' && AKHADA80[a] && state.zone === a) return startDrill80(a);
};
INTERACT50.push(id => {
  const m = /^rpg80_(vastad|pehel)_(\w+)$/.exec(String(id)); if (!m || modal || busy || combat) return !!m;
  const a = getActor(id); if (!a) return false;
  if (dist(a) > 2.05) { go(id); return true; }
  if (m[1] === 'pehel') { open(`<div class="dialogue-head">${portraitMarkup(id)}<div><div class="tag">${esc(AKHADA80[m[2]].name)}</div><h1>Pehelwan</h1></div></div><p>“Raje! The vastad is watching. Step into the pit with me when he allows it — but take off those fine clothes first. The red earth stains everything.”</p>${btn('Speak with the vastad', '', 'rpg80:talim:' + m[2], false, true)}${btn('Leave', '', 'close')}`); return true; }
  talimPanel80(m[2]); return true;
});
globalThis.rpg80Ready = true;
