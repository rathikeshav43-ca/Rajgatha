// Swarajya Saga: the heroic story layer that runs beside the chapter campaign (QUESTS).
// - Legend missions follow the documented turning points (Raireshwar oath, Torna, Purandar 1648, Javli, Afzal Khan,
//   Panhala and Pavan Khind, Umberkhind, Lal Mahal, Surat, Purandar 1665, Agra, Sinhagad, Salher, the coronation).
// - Errands come from Jijabai, ministers and townspeople; favour missions in rival territory raise relations (alter15).
// - Companions (Tanaji, Yesaji, Netaji, Baji Prabhu, Bahirji …) join through the legends and gain bond.
// Missions unlock by chapter (state.q) and by earlier missions, so the saga interlocks with the main story.
// Hooks (edited in place, all guarded by saga50Ready): interact (590), handle (590), panel (580), endEncounter (500),
// missionAccess15 + unlockedZones (160), validate13 (600). State: state.saga050 (cleaned by cleanSaga50).
// Cinematics: Cine50.play(id, done) from platform/50-cinema.js when present; a text card otherwise.

// ---- people ----------------------------------------------------------------------------------------------------
// key: [name, role, look kind, cloth, accent, head]
const NPC50 = {
  jijabai: ['Rajmata Jijabai', 'Mother of Swarajya', 'royalWoman', '#743d4d', '#356458', '#743d4d'],
  kanhoji: ['Kanhoji Jedhe', 'Deshmukh of Kari · elder ally', 'elder', '#e2d3aa', '#8a3b2c', '#c9a15c'],
  tanaji: ['Tanaji Malusare', 'Subhedar · childhood friend', 'captain', '#8d5b3a', '#c0532c', '#d0622a'],
  yesaji: ['Yesaji Kank', 'Maval strongman · friend', 'guard', '#b49870', '#8a3e2a', '#c86d2c'],
  suryaji: ['Suryaji Malusare', 'Tanaji’s brother', 'guard', '#a88d66', '#7d3b2b', '#c27b34'],
  baji: ['Baji Pasalkar', 'Deshmukh of Mose Khore', 'elder', '#d8c7a0', '#7a3a2a', '#b56a3a'],
  netaji: ['Netaji Palkar', 'Sarnaubat · cavalry chief', 'captain', '#6f4c37', '#b6492f', '#a8452c'],
  bahirji: ['Bahirji Naik', 'Master of spies', 'worker', '#7a6a52', '#4d5a44', '#6c5a40'],
  bajiprabhu: ['Baji Prabhu Deshpande', 'Commander of the Bandal Mavals', 'captain', '#7d5638', '#a8432c', '#e0a040'],
  murarbaji: ['Murarbaji Deshpande', 'Killedar of Purandar', 'captain', '#6e5a40', '#9b3c2a', '#c98a3a'],
  hiroji: ['Hiroji Farzand', 'Trusted companion', 'guard', '#c4b38e', '#7a3a2a', '#d0a050'],
  moropant: ['Moropant Pingle', 'Peshwa · chief minister', 'scribe', '#d8cbb1', '#735d89', '#e0b070'],
  annaji: ['Annaji Datto', 'Sachiv · revenue', 'scribe', '#d6caa8', '#5d6d89', '#d8b07a'],
  dadoji: ['Dadoji Kondadev', 'Administrator of the Pune jagir', 'elder', '#e8dcc0', '#6a5a3a', '#e6d3a6'],
  pantaji: ['Pantaji Gopinath', 'Envoy of Swarajya', 'scribe', '#dccfb2', '#6b5a80', '#e8c890'],
  jiva: ['Jiva Mahala', 'Bodyguard', 'guard', '#a99a78', '#6a3a2a', '#b05a30'],
  shivakashid: ['Shiva Kashid', 'Barber of Panhala', 'worker', '#c9b48f', '#8a5a3a', '#d8c39a'],
  phulaji: ['Phulaji Prabhu', 'Baji Prabhu’s brother', 'guard', '#9b8466', '#8a3e2a', '#e0a040'],
  raibagan: ['Rai Bagan', 'Mughal commander', 'royalWoman', '#4d5f7a', '#c9a24a', '#4d5f7a'],
  firangoji: ['Firangoji Narsala', 'Killedar of Chakan', 'captain', '#76604a', '#a5482f', '#b8763a'],
  groom: ['Wedding party elder', 'Pune household', 'elder', '#efe1c0', '#b3472f', '#e8b04a'],
  chimnaji: ['Chimnaji Deshpande', 'Pune volunteer', 'guard', '#b6a07c', '#7a3a2a', '#cf8a3a'],
  parekh: ['Agent of Mohandas Parekh', 'Surat broker', 'merchant', '#849778', '#caa15a', '#e0c296'],
  maynak: ['Maynak Bhandari', 'Admiral of the coast', 'captain', '#5b6f73', '#c0532c', '#d0a040'],
  koli: ['Koli fisherman', 'Murud fishing village', 'worker', '#8aa0a0', '#6c4a30', '#c8b68c'],
  siddi: ['Siddi harbour officer', 'Janjira', 'guard', '#8a8f7a', '#3d5a6a', '#e8e0c8'],
  jaisingh: ['Mirza Raja Jai Singh', 'Mughal commander', 'elder', '#dcc28f', '#9a3a2a', '#e8c070'],
  ramsingh: ['Kunwar Ram Singh', 'Son of Jai Singh', 'merchant', '#d9c69a', '#8a3a3a', '#e0b060'],
  courtier: ['Court usher', 'Agra court', 'scribe', '#e6dcc4', '#5a4a7a', '#f0e6d0'],
  gagabhatt: ['Gaga Bhatt', 'Scholar of Varanasi', 'elder', '#f2e8cc', '#c98a3a', '#f2e8cc'],
  oxenden: ['Henry Oxenden', 'English envoy from Bombay', 'merchant', '#3f4f6a', '#b8a060', '#5a4632'],
  madanna: ['Madanna Pant', 'Minister of Golconda', 'scribe', '#e0d6b4', '#3a7a74', '#e8d8a8'],
  bmerchant: ['Bijapur caravan master', 'Adil Shahi trader', 'merchant', '#8c7ab0', '#c9a24a', '#d8c8e8'],
  patil: ['Maval patil', 'Village head', 'elder', '#e2d3aa', '#863e36', '#b96c40'],
  priest: ['Temple priest', 'Keeper of the shrine', 'elder', '#f1e3c2', '#c06a2a', '#f1e3c2'],
  farmer: ['Cultivator', 'Pune fields', 'worker', '#a1906c', '#806345', '#e4cfad'],
  mason: ['Master mason', 'Fort builder', 'worker', '#b9a888', '#6a5440', '#cdb790'],
  widow: ['Soldier’s widow', 'Village household', 'woman', '#9e6555', '#cc976a', '#9e6555'],
  smith: ['Blacksmith', 'Forge of the Mavals', 'worker', '#7d6a58', '#3a3a3a', '#9a8670'],
  stablehand: ['Stable hand', 'Remount lines', 'worker', '#b3a181', '#796349', '#d0bc91'],
  villager: ['Hungry villager', 'Famine-struck pargana', 'worker', '#bda47c', '#7d5a3a', '#cfb894'],
  mughalvakil: ['Mughal vakil', 'Envoy of Prince Murad Bakhsh', 'scribe', '#d8d0c0', '#ad6661', '#f0ece0'],
  prataprao: ['Prataprao Gujar', 'Sarnaubat', 'captain', '#6f4c37', '#b6492f', '#b34a2a'],
  more: ['Envoy of Chandrarao More', 'Javli', 'merchant', '#7a6a8a', '#b08a4a', '#c8b8d8']
};
// Companions: join through legends; bond grows with every shared mission.
const COMP50 = {
  tanaji: 'Childhood friend from Godoli. First to swear the oath, last to leave a fight.',
  yesaji: 'A Maval of legendary strength. Said to have wrestled down a wild elephant.',
  suryaji: 'Tanaji’s younger brother; steady when others waver.',
  kanhoji: 'The elder Deshmukh of Kari who first brought the Maval chiefs to your side.',
  baji: 'Old Deshmukh of Mose Khore. He fought beside you in the first battle at Purandar.',
  netaji: 'Commander of the cavalry; swift raids are his art.',
  bahirji: 'Master of disguise. He walks into enemy camps as a beggar, a bard or a merchant.',
  bajiprabhu: 'Deshpande of Hirdas Maval, a giant with a dandpatta in each hand.',
  murarbaji: 'Once in Javli’s service, now Swarajya’s killedar of Purandar.',
  hiroji: 'The quiet friend who lay down in your bed at Agra.'
};

// ---- enemies ---------------------------------------------------------------------------------------------------
Object.assign(FOES, {
  adil50: {name: 'Adil Shahi soldier', art: 'bandit', hp: 46, rank: 2, power: 10},
  adilCap50: {name: 'Adil Shahi havaldar', art: 'chief', hp: 80, rank: 3, power: 13},
  more50: {name: 'More retainer', art: 'bandit', hp: 44, rank: 2, power: 10},
  pathan50: {name: 'Afzal Khan’s guard', art: 'bandit', hp: 60, rank: 3, power: 12},
  sayyid50: {name: 'Sayyid Banda', art: 'chief', hp: 115, rank: 4, power: 15},
  fateh50: {name: 'Fateh Khan’s commander', art: 'chief', hp: 92, rank: 3, power: 14},
  siddi50: {name: 'Siddi Jauhar’s rider', art: 'bandit', hp: 56, rank: 2, power: 12},
  surve50: {name: 'Surve’s captain', art: 'chief', hp: 110, rank: 4, power: 15},
  mughal50: {name: 'Mughal soldier', art: 'bandit', hp: 60, rank: 2, power: 13},
  mughalCap50: {name: 'Mughal officer', art: 'chief', hp: 115, rank: 4, power: 16},
  rajput50: {name: 'Rajput guard', art: 'bandit', hp: 72, rank: 3, power: 15},
  udaybhan50: {name: 'Udaybhan Rathod', art: 'chief', hp: 165, rank: 5, power: 18},
  pirate50: {name: 'Sea raider', art: 'bandit', hp: 44, rank: 2, power: 10}
});

// ---- missions --------------------------------------------------------------------------------------------------
// Stage: [type, npc, zone, text, extra]
//  talk  extra = optional button label      choose extra = [[label, result, effects]]
//  bring extra = {item, n, keep}            pay    extra = coins
//  fight extra = {foes:[…], label}          cine   extra = cinematic id
// Effects / rewards: {xp, coins, items:{k:n}, favor:{faction:n}, bond:[…], join:[…]}
const tk50 = (npc, z, text, label) => ['talk', npc, z, text, label];
const ch50 = (npc, z, text, options) => ['choose', npc, z, text, options];
const br50 = (npc, z, text, item, n, keep) => ['bring', npc, z, text, {item, n, keep}];
const py50 = (npc, z, text, coins) => ['pay', npc, z, text, coins];
const ft50 = (npc, z, text, foes, label) => ['fight', npc, z, text, {foes, label}];
const cn50 = (npc, z, text, id) => ['cine', npc, z, text, id];
const SAGA50 = [
  // ===== ACT I · The oath and the first forts =====
  {id: 'friends', kind: 'legend', act: 'I · The oath', title: 'The Gathering of the Mavals', year: 'c. 1645', ch: 'raireshwar', stages: [
    tk50('kanhoji', 'raireshwar', 'Kanhoji Jedhe leans on his staff. “The Deshmukhs of the twelve Mavals are watching you, Raje. Words will not move them — friends will. Tanaji and Yesaji are already in these hills.”', 'I will find them'),
    tk50('tanaji', 'raireshwar', 'Tanaji Malusare laughs and grips your arm like he did when you were boys at Shivneri. “You need not ask, Raje. Where your horse goes, my sword follows.”', 'Together, then'),
    br50('yesaji', 'raireshwar', 'Yesaji Kank has hauled stone all day to clear the path to the temple. “The men haven’t eaten since dawn. Bring rations and they will climb with you to the sky.”', 'food', 2),
    tk50('baji', 'raireshwar', 'Old Baji Pasalkar of Mose Khore studies you for a long time. “Your father serves sultans. Your mother dreams of a free land. Which are you?” — “My mother’s son,” you answer. He smiles.', 'Ask his blessing'),
    cn50('kanhoji', 'raireshwar', 'At first light the companions gather before the Shiva linga of Rohideshwar.', 'oath')
  ], reward: {xp: 300, coins: 20, bond: ['tanaji', 'yesaji', 'baji', 'kanhoji'], join: ['tanaji', 'yesaji', 'baji', 'kanhoji', 'suryaji']}},
  {id: 'wolves', kind: 'errand', title: 'Wolves of Mose Khore', year: 'c. 1645', ch: 'raireshwar', stages: [
    tk50('patil', 'raireshwar', 'The village patil is grey with worry. “Wolves took two calves and a shepherd boy’s dog. The old administrator paid a reward for every wolf; who protects us now?”', 'Swarajya protects you'),
    ft50('patil', 'raireshwar', 'The pack hunts at the forest edge beyond the fields.', ['wolf', 'wolf', 'wolf'], 'Hunt the pack'),
    tk50('patil', 'raireshwar', '“Word travels fast in the Maval, Raje. Tomorrow every village will know the young Raje fights for them.”', 'Return to the road')
  ], reward: {xp: 150, coins: 8, items: {food: 2}}},
  {id: 'plough', kind: 'errand', title: 'The Golden Plough', year: '1636–1642', ch: 'puneRebuild', stages: [
    tk50('dadoji', 'pune', 'Dadoji Kondadev shows you a field gone to thorn. “Pune was burned and ploughed with donkeys as a curse. We will plough it again — with a plough of gold — so the people know this land lives.”', 'How can I help?'),
    br50('farmer', 'pune', 'The cultivator who will sow the first furrow has no seed left. “Grain for seed, Raje, and I will plant the whole field.”', 'grain', 3),
    tk50('dadoji', 'pune', 'Families return to Kasba Pune. “A ruler is measured by full granaries, not full armouries,” Dadoji says.', 'Remember it')
  ], reward: {xp: 160, coins: 10, favor: {}}},
  {id: 'ganapati', kind: 'errand', title: 'The Kasba Ganapati', year: 'c. 1640', ch: 'puneRebuild', stages: [
    tk50('jijabai', 'pune', 'Jijabai has had an old image of Ganapati raised in Kasba Pune. “A town needs a heart before it needs walls. Bring herbs and flowers from the countryside for the priest.”', 'At once, Aaisaheb'),
    br50('priest', 'pune', 'The priest waits at the shrine with the townspeople.', 'herb', 2),
    tk50('jijabai', 'pune', '“Every festival here will remember that we rebuilt, not that we were ruined.”', 'Leave her blessing with the town')
  ], reward: {xp: 140, coins: 6, items: {tonic: 1}}},
  {id: 'torna', kind: 'legend', act: 'I · The oath', title: 'Prachandagad', year: '1646', ch: 'torna', after: ['friends'], stages: [
    tk50('yesaji', 'torna', 'Yesaji crouches in the grass below the ramparts. “The Bijapur killedar sits in Bijapur, not on Torna. Twenty men guard a mountain. We go before the monsoon closes the roads.”', 'At dawn'),
    ft50('yesaji', 'torna', 'The gate guard sounds the alarm as your Mavals rush the Kothi darwaza.', ['adil50', 'adil50', 'adilCap50'], 'Storm the gate'),
    tk50('tanaji', 'torna', '“Raje! Clearing the old wall on the machi, the men struck a buried pot — gold, hun and mohurs! Bhavani has answered the oath.”', 'Swarajya’s first treasury'),
    cn50('tanaji', 'torna', 'The saffron flag rises over Prachandagad.', 'torna')
  ], reward: {xp: 340, coins: 70, bond: ['yesaji', 'tanaji']}},
  {id: 'capital', kind: 'errand', title: 'Gold for a Capital', year: '1647', ch: 'rajgad', after: ['torna'], stages: [
    tk50('moropant', 'rajgad', 'Moropant Pingle unrolls a plan of Murumbdev hill. “Torna’s gold becomes Rajgad: three machis, a citadel, and cisterns enough for a siege.”', 'Show me the work'),
    br50('mason', 'rajgad', 'The master mason counts his workers. “Three hundred men on the hill and no grain. Bring sacks and the walls will rise.”', 'grain', 3),
    ch50('moropant', 'rajgad', 'Moropant asks how the machis should be named.', [['Padmavati, Suvela and Sanjivani', 'The names are carved above the gates.', {}], ['Let the builders choose', 'The masons choose the same names — and work twice as hard for the honour.', {xp: 20}]])
  ], reward: {xp: 180, coins: 15}},
  {id: 'smith', kind: 'errand', title: 'Steel for the Mavals', year: '1647', ch: 'torna', stages: [
    tk50('smith', 'torna', 'The blacksmith tests a farmer’s sickle against a soldier’s spear. “Mavals fight with what they plough with. Give me iron money and I will give them bhalas.”', 'What does it cost?'),
    py50('smith', 'torna', 'Thirty coins buys iron and charcoal for a season.', 30),
    tk50('smith', 'torna', '“The first one is yours, Raje — balanced for a horseman.”', 'Take the bhala')
  ], reward: {xp: 120, items: {bhala: 1}}},
  {id: 'purandar48', kind: 'legend', act: 'I · The oath', title: 'First Blood at Purandar', year: '1648', ch: 'rajgad', after: ['torna'], stages: [
    tk50('jijabai', 'rajgad', 'Jijabai’s voice is steady, her hands are not. “Bijapur has arrested your father, and sends Fateh Khan to crush you. Do not let grief make you rash, Shiva. Make it make you wise.”', 'I will be wise'),
    tk50('netaji', 'rajgad', 'Netaji Palkar draws in the dust: “Fateh Khan’s column marches on Purandar. We hold the fort and strike from the heights; my riders cut his supply.” He offers you his sword-hilt in salute.', 'Ride with me, Netaji'),
    ft50('baji', 'purandar', 'Old Baji Pasalkar holds the gate with the Mose Khore men. The vanguard is already at the walls.', ['adil50', 'adil50', 'adil50'], 'Break the vanguard'),
    ft50('baji', 'purandar', 'Fateh Khan’s commander leads a second assault. Baji Pasalkar charges with the standard.', ['fateh50', 'adil50'], 'Charge with Baji'),
    tk50('baji', 'purandar', 'Baji Pasalkar lies against the rampart, the standard still in his fist. “Carry it… higher than I did, Raje.” Bijapur’s army breaks and flees. Mose Khore will remember him forever.', 'Carry the standard')
  ], reward: {xp: 380, coins: 40, bond: ['netaji'], join: ['netaji']}},
  {id: 'letters', kind: 'favour', faction: 'mughal', title: 'Letters to the Prince', year: '1649', ch: 'rajgad', after: ['purandar48'], stages: [
    tk50('moropant', 'rajgad', 'Moropant has an idea as bold as a cavalry charge: “Bijapur fears the Mughals. Write to Prince Murad Bakhsh at the Deccan court. If the Mughals ask for your father, Bijapur must listen.”', 'Draft the letter'),
    ch50('mughalvakil', 'ahmadnagar', 'The Mughal vakil reads your petition, eyebrows raised. “A young Maratha asks the Emperor’s son for a favour. What do you offer in return?”', [['Friendship on the frontier, and safe roads for imperial merchants', 'The vakil seals the reply. “The Prince will write to Bijapur.”', {favor: {mughal: 12}}], ['Nothing but the truth: an innocent man is in chains', 'The vakil is moved despite himself. “Honesty is rare at court. I will carry it.”', {favor: {mughal: 8}, xp: 30}]]),
    tk50('jijabai', 'rajgad', 'A rider brings the news: Shahaji Raje is free. Jijabai turns away to hide her tears. “You fought with a sword at Purandar and with a pen at Ahmadnagar. Remember you have both.”', 'Both, Aaisaheb')
  ], reward: {xp: 240, coins: 30, favor: {bijapur: 6}}},
  {id: 'widows', kind: 'errand', title: 'The Families of Purandar', year: '1649', ch: 'rajgad', after: ['purandar48'], stages: [
    tk50('jijabai', 'rajgad', '“The men who fell at Purandar left wives and children in the valleys. A Raje who forgets them does not deserve the next man’s sword.”', 'I will go myself'),
    br50('widow', 'rajgad', 'A soldier’s widow, two small children behind her, stands at the gate of Suvela machi.', 'grain', 2),
    tk50('jijabai', 'rajgad', '“Each family will receive land free of tax for the son who grows up. Write it in the register, Shiva.”', 'Write it')
  ], reward: {xp: 150, coins: 5, bond: ['yesaji']}},

  // ===== ACT II · Javli and Afzal Khan =====
  {id: 'javli', kind: 'legend', act: 'II · The tiger’s claws', title: 'The Lord of Javli', year: '1656', ch: 'javli', after: ['purandar48'], stages: [
    tk50('bahirji', 'javli', 'A wood-gatherer straightens and is suddenly Bahirji Naik. “Chandrarao More writes to Bijapur every week, Raje. Javli’s forests are the gate to the Konkan — whoever holds them holds the coast.”', 'Join me, Bahirji'),
    ch50('more', 'javli', 'More’s envoy sneers: “Javli bows to no upstart. Come if you dare — none who enters returns.”', [['Offer friendship one last time', '“Friendship?” He laughs. Your patience is noted by every Deshmukh watching.', {xp: 20}], ['Warn him plainly', '“Then the forest will decide.” The envoy pales.', {}]]),
    ft50('more', 'javli', 'Hanumantrao More’s retainers hold the forest stockade.', ['more50', 'more50', 'more50', 'adilCap50'], 'Take the stockade'),
    tk50('bajiprabhu', 'javli', 'A giant of a man lays down two dandpattas at your feet: Baji Prabhu Deshpande of Hirdas Maval. “I fought you yesterday for my lord. Today I choose my land.” Murarbaji Deshpande kneels beside him.', 'Rise, both of you')
  ], reward: {xp: 400, coins: 60, bond: ['bahirji', 'bajiprabhu'], join: ['bahirji', 'bajiprabhu', 'murarbaji']}},
  {id: 'afzal', kind: 'legend', act: 'II · The tiger’s claws', title: 'The Tiger’s Claws', year: '1659', ch: 'pratapgad', after: ['javli'], stages: [
    tk50('bahirji', 'pratapgad', 'Bahirji is grim. “Afzal Khan marches with twelve thousand. He broke the idols at Tuljapur and Pandharpur and swears to bring you to Bijapur in a cage.”', 'Then he must come to us'),
    tk50('jijabai', 'rajgad', 'Jijabai places her hand on your head. “Afzal Khan’s treachery killed your brother Sambhaji at Kanakagiri. Go with Bhavani, and come back to me.”', 'I will come back'),
    tk50('pantaji', 'pratapgad', 'Pantaji Gopinath returns from the Khan’s camp. “One meeting below Pratapgad. Each side unarmed, ten guards an arrow’s flight away. But Krishnaji Bhaskar whispered to me: the Khan means murder.”', 'Then we prepare'),
    br50('jiva', 'pratapgad', 'Jiva Mahala checks your armour: chainmail beneath the angarkha, a steel cap under the turban. “And the claws, Raje — the wagh nakh, hidden in your fist.” (Buy one from a smith if you have none.)', 'waghNakh', 1, true),
    cn50('jiva', 'pratapgad', 'The shamiana below Pratapgad. Afzal Khan opens his arms.', 'afzal'),
    ft50('jiva', 'pratapgad', 'Sayyid Banda draws his patta on you — Jiva Mahala is already moving.', ['sayyid50', 'pathan50', 'pathan50'], 'Stand with Jiva'),
    ft50('netaji', 'pratapgad', 'The cannon booms from Pratapgad. From every thicket of the Par forest the Mavals rise.', ['adil50', 'adil50', 'adil50', 'adilCap50'], 'Sweep the Par forest')
  ], reward: {xp: 600, coins: 100, items: {khanda: 1}, bond: ['bahirji', 'netaji']}},
  {id: 'bhavani', kind: 'errand', title: 'Bhavani of Pratapgad', year: '1661', ch: 'pratapgad', after: ['afzal'], stages: [
    tk50('priest', 'pratapgad', '“The Raje has vowed a shrine to Bhavani on this fort, since he could not go to Tuljapur. The image comes from the Gandaki; we need herbs and oil for the consecration.”', 'I will gather them'),
    br50('priest', 'pratapgad', 'The priest prepares the sanctum.', 'herb', 2),
    tk50('priest', 'pratapgad', 'Bells ring over the valley where Afzal Khan’s camp stood.', 'Bow and leave')
  ], reward: {xp: 160, items: {tonic: 2}}},
  {id: 'remounts', kind: 'errand', title: 'Remounts for Netaji', year: '1659', ch: 'pratapgad', after: ['afzal'], stages: [
    tk50('netaji', 'pratapgad', '“Sixty-five elephants, four thousand horses — Afzal Khan’s whole stable is ours. Half of them are starving. See to them before I ride for Panhala.”', 'Leave them to me'),
    br50('stablehand', 'pratapgad', 'The stable hand is overwhelmed. “Fodder and grain, Raje, anything.”', 'food', 2),
    tk50('netaji', 'pratapgad', '“Fed and shod. Bijapur will hear these horses before it sees them.”', 'Ride well')
  ], reward: {xp: 160, coins: 40, bond: ['netaji']}},

  // ===== ACT III · Panhala, Pavan Khind and the valley =====
  {id: 'panhala', kind: 'legend', act: 'III · The night of rain', title: 'The Night of Rain', year: '1660', ch: 'panhala', after: ['afzal'], stages: [
    tk50('bajiprabhu', 'panhala', 'Baji Prabhu stares at the rain. “Siddi Jauhar has ringed Panhala for four months; the monsoon will not save us. On the next dark night we go to Vishalgad — forty miles through mud and forest.”', 'Prepare the men'),
    ch50('shivakashid', 'panhala', 'Shiva Kashid, the fort barber, looks so much like you that the guards bow to him by mistake. “Let me wear your clothes, Raje, and ride out in the palanquin. When they catch me, they will think they caught you.”', [['Accept his sacrifice with a heavy heart', '“Swarajya needs you alive more than it needs me,” he says, and smiles.', {bond: []}]]),
    br50('bajiprabhu', 'panhala', 'Six hundred Bandal Mavals must march all night. “Rations, Raje — they cannot fight on empty stomachs.”', 'food', 3),
    ft50('bajiprabhu', 'panhala', 'Lightning shows a Siddi picket on the forest path. Silence them before they raise the alarm.', ['siddi50', 'siddi50', 'siddi50'], 'Break through'),
    ft50('phulaji', 'vishalgad', 'At the foot of Vishalgad, Surve and Dalvi block the road for Bijapur — while behind you, Baji Prabhu holds Ghodkhind against Siddi Masud.', ['siddi50', 'adil50', 'surve50'], 'Cut through to the fort'),
    cn50('phulaji', 'vishalgad', 'Three cannon shots from Vishalgad.', 'pavankhind'),
    tk50('phulaji', 'vishalgad', 'Phulaji Prabhu brings the news without words. Baji Prabhu held the pass until he heard the guns, and only then let himself fall. Ghodkhind is Pavan Khind now — the sacred pass.', 'Honour him forever')
  ], reward: {xp: 620, coins: 60, bond: ['bajiprabhu']}},
  {id: 'kashid', kind: 'errand', title: 'Shiva Kashid’s Family', year: '1660', ch: 'vishalgad', after: ['panhala'], stages: [
    tk50('phulaji', 'vishalgad', '“Shiva Kashid went to his death smiling, Raje. His wife and son are still in Panhala’s village.”', 'Take me to them'),
    br50('widow', 'panhala', 'Shiva Kashid’s widow holds her son close.', 'grain', 3),
    py50('widow', 'panhala', 'A pension from your own purse, recorded so no clerk can forget it.', 40)
  ], reward: {xp: 180, bond: ['bajiprabhu']}},
  {id: 'chakan', kind: 'errand', title: 'Fifty-Six Days at Chakan', year: '1660', ch: 'chakan', stages: [
    tk50('firangoji', 'chakan', 'Firangoji Narsala’s face is black with powder. “Shaista Khan brought twenty thousand against my few hundred. We have held fifty days. Help me hold six more — long enough for the harvest to be carried away.”', 'Six more days'),
    ft50('firangoji', 'chakan', 'Mughal sappers rush the breach under the bastion.', ['mughal50', 'mughal50', 'mughal50'], 'Hold the breach'),
    tk50('firangoji', 'chakan', 'When the fort finally yields, Shaista Khan himself praises Firangoji’s courage and offers him a command. He refuses, and walks home to Swarajya.', 'Welcome him home')
  ], reward: {xp: 260, coins: 30}},
  {id: 'umberkhind', kind: 'legend', act: 'III · The night of rain', title: 'Battle in the Valley', year: '1661', ch: 'chakan', after: ['panhala'], stages: [
    tk50('netaji', 'road', 'Netaji rides in hard. “Kartalab Khan is taking twenty thousand men down the Umberkhind pass to seize the Konkan. The valley is narrow, the forest thick, the heights empty.”', 'Not empty for long'),
    ch50('bahirji', 'road', 'Bahirji has scouted every goat-track. “Where do we wait for them, Raje?”', [['On both ridges — trap them in the valley', 'The Mavals vanish into the trees above the pass.', {xp: 30}], ['Block the exit and let them come', 'A stone barricade rises across the lower valley.', {xp: 20}]]),
    ft50('bahirji', 'road', 'Conch shells echo from both ridges. The Mughal column is caught in the narrow pass.', ['mughal50', 'mughal50', 'mughal50', 'mughalCap50'], 'Close the trap'),
    ch50('raibagan', 'road', 'Rai Bagan, the Mughal commander, comes forward under a white cloth. “Kartalab Khan is trapped. I have told him there is no shame in asking for terms. What are yours?”', [['Leave your arms and baggage and go in peace', 'She bows. “It is said you honour women and prisoners. Now I have seen it.”', {xp: 40}]]),
    cn50('raibagan', 'road', 'The Mughal army files out of Umberkhind, empty-handed.', 'umberkhind')
  ], reward: {xp: 520, coins: 90, bond: ['netaji', 'bahirji']}},

  // ===== ACT IV · Lal Mahal and Surat =====
  {id: 'lalmahal', kind: 'legend', act: 'IV · The Lal Mahal', title: 'Night at the Lal Mahal', year: '1663', ch: 'shaista', after: ['umberkhind'], stages: [
    tk50('bahirji', 'pune', 'Bahirji speaks low. “Shaista Khan has lived in your mother’s Lal Mahal for three years. It is Ramzan — they feast at night and sleep at dawn. The kitchen wall backs onto a lane I know.”', 'How do we get into Pune?'),
    ch50('groom', 'pune', 'A Pune family is taking a wedding procession through the city tonight, with the Mughal kotwal’s permission. The elder recognises you and goes pale.', [['Ask humbly to walk among his guests', '“It would be our honour, Raje — our son’s wedding will be remembered forever.”', {xp: 30}], ['Offer to pay for the feast', 'He refuses the money but accepts the honour.', {xp: 20}]]),
    tk50('chimnaji', 'pune', 'Chimnaji and Babaji Deshpande grew up in these lanes. “Two hundred men inside, the rest waiting at Katraj with torches tied to the horns of cattle.”', 'Then tonight'),
    ft50('chimnaji', 'pune', 'You break through the kitchen wall into the Lal Mahal. The guards wake.', ['mughal50', 'mughal50', 'mughalCap50'], 'Into the Lal Mahal'),
    cn50('chimnaji', 'pune', 'Shaista Khan leaps from a window — but leaves three fingers behind.', 'lalmahal')
  ], reward: {xp: 620, coins: 80, bond: ['bahirji']}},
  {id: 'surat', kind: 'errand', title: 'The House of Charity', year: '1664', ch: 'surat', after: ['lalmahal'], stages: [
    tk50('bahirji', 'surat', 'Bahirji has lived in Surat for months as a merchant. “The Mughals pay their armies from this port. But listen, Raje — the house of the broker Mohandas Parekh feeds the poor every day.”', 'We spare that house'),
    ft50('bahirji', 'surat', 'The Mughal garrison commander sends his men into the streets.', ['mughal50', 'mughal50', 'mughalCap50'], 'Scatter the garrison'),
    ch50('parekh', 'surat', 'Parekh’s agent stands at a door marked with a white cloth. “We were told you would not touch a house of charity. Is it true?”', [['It is true. No one enters here.', 'The story of the spared house spreads to every port on the coast.', {favor: {company: 8}, xp: 40}]])
  ], reward: {xp: 320, coins: 180}},
  {id: 'sindhudurg', kind: 'errand', title: 'Stone upon the Sea', year: '1664', ch: 'sindhudurg', after: ['surat'], stages: [
    tk50('maynak', 'sindhudurg', 'Maynak Bhandari points at the rock of Kurte island. “Whoever holds the sea holds the Konkan. Surat’s wealth will become Sindhudurg — molten lead in the foundations so the waves never take it.”', 'Begin it'),
    br50('maynak', 'sindhudurg', 'Three thousand workers need feeding for three years.', 'grain', 3),
    py50('maynak', 'sindhudurg', 'Lead, lime and boats from your own purse.', 60)
  ], reward: {xp: 240, bond: []}},
  {id: 'koli', kind: 'favour', faction: 'siddi', title: 'The Fishermen of Murud', year: '1665', ch: 'sindhudurg', stages: [
    tk50('koli', 'janjira', 'A Koli fisherman shows you torn nets. “Sea raiders rob us, and the Siddi blames us for feeding your spies. We are caught between two fleets.”', 'I will speak for you'),
    ft50('koli', 'janjira', 'The raiders beach their boats at dusk.', ['pirate50', 'pirate50', 'pirate50'], 'Drive off the raiders'),
    ch50('siddi', 'janjira', 'The Siddi’s harbour officer is wary. “Why would Shivaji protect our fishermen?”', [['Fishermen are not soldiers — let them work in peace', '“A fair word. The nets may go out again.”', {favor: {siddi: 12}}]])
  ], reward: {xp: 220, coins: 20, items: {food: 3}}},

  // ===== ACT V · Purandar and Agra =====
  {id: 'purandar', kind: 'legend', act: 'V · The emperor’s court', title: 'Murarbaji’s Last Stand', year: '1665', ch: 'purandar', after: ['lalmahal'], stages: [
    tk50('murarbaji', 'purandar', 'Murarbaji Deshpande buckles on his armour. “Diler Khan surrounds Purandar with the Emperor’s best. Seven hundred of us will go down the hill and show him what a Maval is.”', 'I ride with you'),
    ft50('murarbaji', 'purandar', 'Diler Khan offers Murarbaji gold and rank if he yields. Murarbaji answers with his sword.', ['mughal50', 'rajput50', 'mughal50', 'mughalCap50'], 'Charge Diler Khan'),
    ch50('jaisingh', 'purandar', 'Murarbaji has fallen. Mirza Raja Jai Singh receives you with courtesy and iron terms: twenty-three forts, and service to the Emperor.', [['Sign — to spare the people another year of war', '“You are wise beyond your years, Raje. The Emperor will receive you at Agra.”', {favor: {mughal: 15}}]]),
    cn50('jaisingh', 'purandar', 'The treaty of Purandar is sealed.', 'purandar')
  ], reward: {xp: 560, coins: 40, bond: ['murarbaji']}},
  {id: 'agra', kind: 'legend', act: 'V · The emperor’s court', title: 'The Baskets of Agra', year: '1666', ch: 'agra', after: ['purandar'], stages: [
    tk50('ramsingh', 'agra', 'Kunwar Ram Singh greets you at the gates of Agra. “It is the Emperor’s birthday. My father has given his word for your safety — I will keep it, whatever happens.”', 'To the court'),
    ch50('courtier', 'agra', 'The usher places you behind the commanders of five thousand — among men you have beaten in battle.', [['Turn your back on the throne and walk out', 'The hall falls silent. That night soldiers surround your house.', {xp: 40}]]),
    br50('hiroji', 'agra', 'Under Fulad Khan’s guard you feign illness. Hiroji Farzand whispers the plan: every evening, great baskets of sweets for the Brahmins and fakirs of the city. “Bring sweets, Raje — enough baskets that the guards stop looking inside.”', 'food', 3),
    cn50('hiroji', 'agra', 'Hiroji lies down in your bed, your ring on his hand.', 'agra'),
    ft50('hiroji', 'agra', 'On the edge of the city a patrol of Fulad Khan’s watch questions the porters.', ['mughal50', 'mughal50', 'mughalCap50'], 'Break away'),
    tk50('jijabai', 'rajgad', 'A wandering sadhu reaches Rajgad and touches Jijabai’s feet. She does not know him — until he lifts his face. Nine months of fear melt in one breath.', 'Aai, I am home')
  ], reward: {xp: 680, coins: 60, bond: ['hiroji'], join: ['hiroji']}},
  {id: 'measures', kind: 'errand', title: 'Honest Measures', year: '1668', ch: 'recovery', stages: [
    tk50('annaji', 'rajgad', 'Annaji Datto has a measuring rod and a stack of ledgers. “No more tax farmers. We measure every field and the cultivator pays on what it truly yields.”', 'Start with the hardest village'),
    ch50('patil', 'rajgad', 'The patil complains: “The old Deshmukhs took a third and gave receipts for a fifth.”', [['Write the true yield and pay the patil a salary', 'The patil stares at his first salary. “No one has ever paid us to be honest.”', {xp: 30}], ['Let the old dues stand this year', 'The village pays — but mutters.', {}]]),
    tk50('annaji', 'rajgad', '“Cash salaries instead of jagirs. A soldier who is paid does not need to loot.”', 'Make it law')
  ], reward: {xp: 200, coins: 30}},
  {id: 'bijapurroad', kind: 'favour', faction: 'bijapur', title: 'Peace on the Bijapur Road', year: '1668', ch: 'recovery', stages: [
    tk50('bmerchant', 'bijapur', 'A Bijapur caravan master bows warily. “Bandits rob us between the Krishna and the hills, and every robbery is blamed on your Mavals.”', 'Then my Mavals will end it'),
    ft50('bmerchant', 'bijapur', 'The bandit camp hides in a dry riverbed.', ['bandit', 'bandit', 'chief'], 'Clear the road'),
    tk50('bmerchant', 'bijapur', '“I will tell the Adil Shahi court who made this road safe.”', 'Safe travels')
  ], reward: {xp: 240, coins: 30, favor: {bijapur: 12}}},
  {id: 'famine', kind: 'favour', faction: 'mughal', title: 'Relief beyond the Border', year: '1669', ch: 'recovery', stages: [
    tk50('villager', 'aurangabad', 'In a Mughal pargana the rains have failed. A villager holds out an empty pot. “The collectors still came.”', 'You will eat tonight'),
    br50('villager', 'aurangabad', 'The whole village has gathered.', 'grain', 4),
    tk50('villager', 'aurangabad', '“They told us you were a robber. A robber does not bring grain.”', 'Go in peace')
  ], reward: {xp: 220, favor: {mughal: 10}}},

  // ===== ACT VI · Kondhana and the crown =====
  {id: 'kondhana', kind: 'legend', act: 'VI · The crown', title: 'The Fort is Won, the Lion is Lost', year: '1670', ch: 'sinhagad', after: ['agra'], stages: [
    tk50('tanaji', 'sinhagad', 'Tanaji arrives straight from his son Rayaba’s wedding preparations. “First the wedding of Kondhana, Raje, then my son’s.”', 'Old friend…'),
    tk50('suryaji', 'sinhagad', 'Suryaji points at the sheer Doni cliff. “Udaybhan Rathod guards every gate. No one guards the cliff — because no one can climb it. We climb it tonight, with ropes.”', 'Up the cliff'),
    ft50('tanaji', 'sinhagad', 'Over the wall in the dark — the Rajput sentries turn.', ['rajput50', 'rajput50', 'rajput50'], 'Take the wall'),
    ft50('tanaji', 'sinhagad', 'Udaybhan Rathod himself comes to meet Tanaji, sword against sword.', ['udaybhan50', 'rajput50'], 'Fight beside Tanaji'),
    tk50('suryaji', 'sinhagad', 'Tanaji falls with Udaybhan. The Mavals waver — until Suryaji cuts the ropes on the cliff: “There is no way back! Fight!” Kondhana is won. You weep over your friend: “Gad aala, pan sinha gela.” — The fort is won, but the lion is gone. Kondhana shall be called Sinhagad.', 'Sinhagad')
  ], reward: {xp: 700, coins: 60, bond: ['tanaji', 'suryaji']}},
  {id: 'salher', kind: 'legend', act: 'VI · The crown', title: 'The Field of Salher', year: '1672', ch: 'salher', after: ['kondhana'], stages: [
    tk50('prataprao', 'salher', 'Prataprao Gujar and Moropant have come from two directions. “Ikhlas Khan and Bahlol Khan besiege Salher. This time we meet the Mughals in the open field.”', 'In the open field'),
    ft50('prataprao', 'salher', 'The armies clash below Salher in a cloud of dust.', ['mughal50', 'mughal50', 'mughalCap50', 'mughalCap50'], 'Into the dust'),
    tk50('prataprao', 'salher', 'By evening the Mughal army has broken. For the first time Swarajya has beaten the Empire in open battle.', 'Remember this day')
  ], reward: {xp: 560, coins: 120, bond: ['netaji']}},
  {id: 'oxenden', kind: 'favour', faction: 'company', title: 'Oxenden’s Treaty', year: '1674', ch: 'raigad', stages: [
    ch50('oxenden', 'raigad', 'Henry Oxenden has come from Bombay for the coronation — and to settle the old quarrel over Rajapur. “The Company wishes to trade in your ports, and asks compensation for its losses.”', [['Agree to fair compensation and open trade', 'The treaty is signed in the palace at Raigad.', {favor: {company: 15}}], ['Trade, yes — but no payment for Rajapur', 'Oxenden accepts the trade terms, with a sigh.', {favor: {company: 8}, coins: 40}]])
  ], reward: {xp: 220}},
  {id: 'coronation', kind: 'legend', act: 'VI · The crown', title: 'Chhatrapati', year: '1674', ch: 'raigad', after: ['kondhana'], stages: [
    tk50('gagabhatt', 'raigad', 'Gaga Bhatt of Varanasi has studied your lineage. “A king who protects the people and the dharma is a king. I will crown you with the full rites, as of old.”', 'Let it be done'),
    tk50('moropant', 'raigad', 'Moropant presents the council of eight ministers — Peshwa, Amatya, Sachiv, Mantri, Senapati, Sumant, Nyayadhish and Panditrao. “A kingdom needs offices, not only a king.”', 'Appoint them'),
    tk50('jijabai', 'raigad', 'Jijabai is frail now, but her eyes shine. “Thirty years ago you were a boy at Shivneri. Today Swarajya is real.”', 'It was your dream, Aai'),
    cn50('gagabhatt', 'raigad', '6 June 1674 · Raigad.', 'coronation')
  ], reward: {xp: 800, coins: 250, bond: ['tanaji', 'netaji', 'bahirji', 'hiroji']}},
  {id: 'golconda', kind: 'favour', faction: 'golconda', title: 'Madanna’s Embassy', year: '1677', ch: 'golconda', stages: [
    tk50('madanna', 'golconda', 'Madanna Pant, minister of Golconda, receives you in a hall of carved teak. “The Mughals are a danger to both of us. Abul Hasan Qutb Shah will welcome you as an ally.”', 'Then let us be allies'),
    py50('madanna', 'golconda', 'Gifts for the Qutb Shahi court, as custom demands.', 50),
    tk50('madanna', 'golconda', 'Abul Hasan Qutb Shah embraces you before his court. The southern campaign can begin.', 'To the south')
  ], reward: {xp: 260, favor: {golconda: 15}}}
];

// ---- state ------------------------------------------------------------------------------------------------------
const BY50 = Object.fromEntries(SAGA50.map(m => [m.id, m]));
function cleanSaga50(r) {
  const s = {done: {}, stage: {}, bond: {}, joined: {}, tracked: null, told: 0};
  if (!r || typeof r !== 'object') return s;
  for (const id of Object.keys(BY50)) {
    if (r.done?.[id] === 1) s.done[id] = 1;
    else if (Number.isInteger(r.stage?.[id]) && r.stage[id] >= 0 && r.stage[id] < BY50[id].stages.length) s.stage[id] = r.stage[id];
  }
  for (const k of Object.keys(COMP50)) { if (Number.isInteger(r.bond?.[k])) s.bond[k] = Math.max(0, Math.min(10, r.bond[k])); if (r.joined?.[k] === 1) s.joined[k] = 1; }
  if (BY50[r.tracked] && s.stage[r.tracked] !== undefined) s.tracked = r.tracked;
  s.told = Number.isInteger(r.told) ? Math.max(0, r.told) : 0;
  return s;
}
function saga50() { return state.saga050 ??= cleanSaga50(null); }
const chapterIndex50 = id => STORY_BY_ID[id]?.qIndex ?? 0;
function open50(m) { const s = saga50(); return !s.done[m.id] && state.q >= chapterIndex50(m.ch) && (m.after || []).every(a => s.done[a]); }
function status50(m) { const s = saga50(); return s.done[m.id] ? 'done' : s.stage[m.id] !== undefined ? 'active' : open50(m) ? 'open' : 'locked'; }
const stageOf50 = m => m.stages[saga50().stage[m.id] ?? 0];
const zoneName50 = z => (ZONES[z] ? name14(z) : z);
const npcName50 = k => NPC50[k]?.[0] || k;
const itemName50 = k => ITEMS[k]?.[0] || k;
function hint50(m) {
  const [t, npc, z, , x] = stageOf50(m), where = state.zone === z ? '' : ' · ' + zoneName50(z);
  return t === 'bring' ? `Bring ${x.n} ${itemName50(x.item)} to ${npcName50(npc)}${where}` : t === 'pay' ? `Pay ${x} coins · ${npcName50(npc)}${where}` :
    t === 'fight' ? `${x.label || 'Fight'} · ${npcName50(npc)}${where}` : `Speak with ${npcName50(npc)}${where}`;
}
// Missions whose current step needs a person somewhere: active ones at their stage, open ones at stage 0.
function wanted50() {
  const out = [];
  for (const m of SAGA50) { const st = status50(m); if (st === 'active' || st === 'open') { const [, npc, z] = stageOf50(m); out.push({m, npc, z, open: st === 'open'}); } }
  return out;
}
function sagaZones50() { return [...new Set(wanted50().filter(w => !w.open || w.m.kind === 'favour').map(w => w.z))].filter(z => ZONES[z]); }
function sagaAccess50(z) { return wanted50().some(w => w.z === z && (!w.open || w.m.kind === 'favour')); }

// ---- people in the world ------------------------------------------------------------------------------------------
const SPOT50 = {};
function spot50(npc, z) {
  const key = npc + '@' + z;
  if (SPOT50[key]) return SPOT50[key];
  const Z = ZONES[z], w = Z.width || W, h = Z.height || H;
  let n = 0; for (const c of key) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  const fx = .3 + (n % 41) / 100, fy = .32 + ((n >> 8) % 37) / 100;
  let p;
  // a registered plot (platform/45-plots.js) so saga people never stand on buildings, roads, props or each other
  try { p = Plots50.point('npc:' + key, z, [w * fx, h * fy], .7, {label: npcName50(npc)}); } catch (e) { console.warn('saga50 spot', key, e); }
  if (!p) try { p = place15(z, 'saga50_' + key, npcName50(npc), 'npc', w * fx, h * fy); } catch (e) { p = {x: Z.spawn[0] + 2, y: Z.spawn[1] + 1}; }
  return SPOT50[key] = [p.x, p.y];
}
for (const [k, [name, role, kind, cloth, accent, head]] of Object.entries(NPC50)) {
  CAST['saga50_' + k] = {name, role, kind, cloth, accent, head, skin: kind === 'royalWoman' || kind === 'woman' ? '#b8794c' : '#a96c43', trim: '#e7bc62'};
}
let sync50 = '';
function syncPeople50() {
  const z = zone(); if (!z || ROOMS[state.zone]) return;
  const want = wanted50().filter(w => w.z === state.zone), ids = new Set(want.map(w => 'saga50_' + w.npc));
  const stamp = state.zone + '|' + [...ids].join() + '|' + z.npcs.length;
  if (stamp === sync50) return;
  z.npcs = z.npcs.filter(n => !n[0].startsWith('saga50_') || ids.has(n[0]));
  for (const w of want) {
    const id = 'saga50_' + w.npc;
    if (z.npcs.some(n => n[0] === id)) continue;
    const [x, y] = spot50(w.npc, state.zone);
    z.npcs.push([id, npcName50(w.npc), x, y, NPC50[w.npc][3], NPC50[w.npc][2]]);
  }
  sync50 = state.zone + '|' + [...ids].join() + '|' + z.npcs.length;
}

// ---- talking ----------------------------------------------------------------------------------------------------
function sagaInteract50(id) {
  if (!String(id).startsWith('saga50_') || modal || busy || combat) return false;
  const npc = id.slice(7), a = getActor(id);
  if (!a) return false;
  if (dist(a) > 2.05) { go(id); return true; }
  sagaTalk50(npc);
  return true;
}
function sagaTalk50(npc) {
  const here = wanted50().filter(w => w.npc === npc && w.z === state.zone);
  globalThis.Codex50?.unlock('pp_' + npc);
  const [name, role] = NPC50[npc];
  const body = here.map(({m, open: isNew}) => {
    const [t, , , text, x] = stageOf50(m), mid = m.id, i = saga50().stage[mid] ?? 0;
    let act = '';
    if (isNew) act = btn('Accept · ' + esc(m.title), kindLabel50(m) + ' · ' + m.stages.length + ' steps', 'saga50:accept:' + mid, false, true);
    else if (t === 'talk') act = btn(esc(x || 'Continue'), '', 'saga50:go:' + mid, false, true);
    else if (t === 'choose') act = x.map((o, j) => btn(esc(o[0]), '', 'saga50:choose:' + mid + ':' + j, false, j === 0)).join('');
    else if (t === 'bring') act = btn(`Give ${x.n} ${esc(itemName50(x.item))}` + (x.keep ? ' (show)' : ''), `You have ${count(x.item)}`, 'saga50:go:' + mid, count(x.item) < x.n, true);
    else if (t === 'pay') act = btn(`Pay ${x} coins`, `You have ${state.coins}`, 'saga50:go:' + mid, state.coins < x, true);
    else if (t === 'fight') act = btn(esc(x.label || 'Fight'), x.foes.length + ' foes · make sure your health and stamina are up', 'saga50:go:' + mid, false, true);
    else if (t === 'cine') act = btn('Watch · ' + esc(text), 'Cinematic', 'saga50:go:' + mid, false, true);
    const intro = isNew ? `<p>${esc(m.stages[0][3])}</p>` : t === 'cine' ? '' : `<p>${esc(text)}</p>`;
    return `<section class="saga50-step"><div class="tag">${kindLabel50(m)} · ${esc(m.year)} · ${isNew ? 'new' : 'step ' + (i + 1) + ' / ' + m.stages.length}</div><h3>${esc(m.title)}</h3>${intro}${act}</section>`;
  }).join('');
  const bond = COMP50[npc] && saga50().joined[npc] ? `<p class="note">Companion · bond ${'♦'.repeat(Math.min(10, saga50().bond[npc] || 0)) || '—'}</p>` : '';
  open(`<div class="dialogue-head">${portraitMarkup('saga50_' + npc)}<div><div class="tag">${esc(role)}</div><h1>${esc(name)}</h1></div></div>${body || `<p>${esc(COMP50[npc] || 'They nod to you.')}</p>`}${bond}${btn('Leave', '', 'close')}`);
}
function kindLabel50(m) { return m.kind === 'legend' ? 'Legend · Act ' + m.act.split(' ·')[0] : m.kind === 'favour' ? 'Favour · ' + (FACTIONS15[m.faction]?.name || '') : m.kind === 'pilgrimage' ? 'Pilgrimage' : 'Errand'; }

// ---- progress ---------------------------------------------------------------------------------------------------
let fight50 = null;
function sagaHandle50(k) {
  const [, verb, mid, j] = k.split(':'), m = BY50[mid], s = saga50();
  if (verb === 'panel') return sagaPanel50();
  if (verb === 'track') { if (m && s.stage[mid] !== undefined) s.tracked = mid; save(); return sagaPanel50(); }
  if (verb === 'travel') { close(); storyTravel(mid); return; }
  if (verb === 'guide') return guide50();
  if (!m) return;
  if (verb === 'accept') { if (status50(m) !== 'open') return; s.stage[mid] = 0; s.tracked = mid; log('Saga · ' + m.title + ' begun'); save(); return sagaTalk50(m.stages[0][1]); }
  if (s.stage[mid] === undefined) return;
  if (verb === 'after') { if (!after50) return; const f = after50; after50 = null; close(); return f(); }
  const [t, npc, z, text, x] = stageOf50(m);
  if (z !== state.zone) return;
  if (t === 'choose') { const o = x[+j]; if (!o) return; reward50(o[2] || {}); notify(o[1]); log(m.title + ' — ' + o[1]); return step50(m); }
  if (t === 'bring') { if (count(x.item) < x.n) { notify('You need ' + x.n + ' ' + itemName50(x.item) + '.'); return; } if (!x.keep) state.items[x.item] -= x.n; return step50(m); }
  if (t === 'pay') { if (state.coins < x) { notify('You need ' + x + ' coins.'); return; } state.coins -= x; return step50(m); }
  if (t === 'fight') {
    const g = 'saga50_' + mid + '_' + s.stage[mid];
    GROUPS[g] = {name: m.title + ' · ' + (x.label || 'battle'), foes: x.foes.slice(), coins: 6 + 3 * x.foes.length, xp: 20 * x.foes.length};
    fight50 = {g, mid, stage: s.stage[mid]};
    close(); startEncounter(g);
    if (!combat && !rt40 && !battle44) { fight50 = null; }
    return;
  }
  if (t === 'cine') {
    close();
    const done = () => step50(m);
    if (typeof Cine50 !== 'undefined' && Cine50.has?.(x)) Cine50.play(x, done);
    else { open(`<div class="tag">${esc(m.year)}</div><h1>${esc(m.title)}</h1><p>${esc(text)}</p>${btn('Continue', '', 'saga50:after:' + mid, false, true)}`); after50 = done; }
    return;
  }
  return step50(m);
}
let after50 = null;
// Encounters report here when they end (runtime/500 endEncounter).
function sagaFightEnd50(group, won) {
  if (!fight50 || fight50.g !== group) return;
  const {mid} = fight50, m = BY50[mid]; fight50 = null;
  if (!m) return;
  if (won) step50(m); else notify('The enemy holds. Rest, recover and try again — ' + npcName50(stageOf50(m)[1]) + ' is waiting.');
}
function step50(m) {
  const s = saga50(), next = (s.stage[m.id] ?? 0) + 1;
  if (next >= m.stages.length) return complete50(m);
  s.stage[m.id] = next; save(); refresh();
  const [, npc, z] = m.stages[next];
  if (modal) close();
  if (z !== state.zone) notify(m.title + ' · next: ' + npcName50(npc) + ' in ' + zoneName50(z));
  else { syncPeople50(); setTimeout(() => { if (!modal && !combat && !busy) sagaTalk50(npc); }, 60); }
}
function reward50(r) {
  if (r.xp) state.xp += r.xp;
  if (r.coins) state.coins += r.coins;
  for (const [k, n] of Object.entries(r.items || {})) state.items[k] = count(k) + n;
  for (const [f, n] of Object.entries(r.favor || {})) if (FACTIONS15[f]) alter15(f, n);
  const s = saga50();
  for (const k of r.bond || []) s.bond[k] = Math.min(10, (s.bond[k] || 0) + 1);
  for (const k of r.join || []) if (!s.joined[k]) { s.joined[k] = 1; log('Companion · ' + npcName50(k) + ' joins Swarajya'); }
  if (r.boon && typeof Boons50 !== 'undefined') Boons50.add(r.boon.id, r.boon);
}
function complete50(m) {
  const s = saga50();
  delete s.stage[m.id]; s.done[m.id] = 1;
  if (s.tracked === m.id) s.tracked = Object.keys(s.stage)[0] || null;
  reward50(m.reward || {});
  try { m.onDone?.(); } catch (e) { console.warn('saga onDone', m.id, e); }
  globalThis.Codex50?.unlock('ev_' + m.id);
  const r = m.reward || {}, bits = [r.boon && '✦ ' + r.boon.name,r.xp && '+' + r.xp + ' XP', r.coins && '+' + r.coins + ' coins',
    ...Object.entries(r.items || {}).map(([k, n]) => n + ' ' + itemName50(k)),
    ...Object.entries(r.favor || {}).map(([f, n]) => FACTIONS15[f]?.name + ' relations +' + n),
    ...(r.join || []).map(k => npcName50(k) + ' joins you')].filter(Boolean);
  log('Saga complete · ' + m.title);
  if (modal) close();
  save(); refresh();
  open(`<div class="tag">${kindLabel50(m)} · ${esc(m.year)}</div><h1>${esc(m.title)}</h1><p>Complete.</p><div class="saga50-reward">${bits.map(b => `<span>${esc(b)}</span>`).join('')}</div>${btn('Saga journal', '', 'saga50:panel', false, true)}${btn('Continue', '', 'close')}`);
}

// ---- guide chip and journal ---------------------------------------------------------------------------------------
const chip50 = document.createElement('button');
chip50.id = 'saga50'; chip50.type = 'button'; chip50.hidden = true;
$('game').append(chip50);
chip50.addEventListener('click', e => { e.stopPropagation(); if (!modal && !busy && !combat) guide50(); });
function tracked50() { const s = saga50(); const id = BY50[s.tracked] && s.stage[s.tracked] !== undefined ? s.tracked : Object.keys(s.stage).find(k => BY50[k]); return BY50[id] || null; }
function guide50() {
  const m = tracked50();
  if (!m) return sagaPanel50();
  const [, npc, z] = stageOf50(m);
  if (z === state.zone) { syncPeople50(); go('saga50_' + npc); return; }
  open(`<div class="tag">${kindLabel50(m)}</div><h1>${esc(m.title)}</h1><p>${esc(hint50(m))}.</p>${btn('Travel to ' + esc(zoneName50(z)), 'Ride there now', 'saga50:travel:' + z, false, true)}${btn('Saga journal', '', 'saga50:panel')}${btn('Close', '', 'close')}`);
}
function refreshChip50() {
  const m = tracked50(), cinema = typeof Cine50 !== 'undefined' && Cine50.playing;
  const show = !!m && !modal && !combat && !busy && !cinema && !document.body.classList.contains('cinematic-active');
  chip50.hidden = !show;
  if (!show) return;
  const t = '⚔ ' + tr47(m.title) + ' · ' + tr47(hint50(m)); // translated here: the chip is rewritten every 300 ms
  if (chip50.textContent !== t) chip50.textContent = t;
}
function sagaPanel50() {
  const s = saga50(), rank = {active: 0, open: 1, done: 2}, list = SAGA50.filter(m => status50(m) !== 'locked').sort((a, b) => rank[status50(a)] - rank[status50(b)]);
  const row = m => { const st = status50(m), here = st === 'active' ? hint50(m) : st === 'open' ? 'Available · ' + npcName50(m.stages[0][1]) + ' in ' + zoneName50(m.stages[0][2]) : 'Complete';
    return `<div class="saga50-row ${st}"><div><b>${st === 'done' ? '✓' : st === 'active' ? '◆' : '◇'} ${esc(m.title)}</b><small>${kindLabel50(m)} · ${esc(m.year)} · ${esc(here)}</small></div>${st === 'active' ? btn(s.tracked === m.id ? 'Tracking' : 'Track', '', 'saga50:track:' + m.id, s.tracked === m.id) : ''}</div>`; };
  const next = SAGA50.filter(m => status50(m) === 'locked' && (m.after || []).every(a => s.done[a])).slice(0, 3);
  const comps = Object.keys(COMP50).filter(k => s.joined[k]);
  open(`<div class="tag">Swarajya saga</div><h1>Legends, errands and favours</h1>
    <p>Legends follow the great events of Shivaji Maharaj’s life. Errands come from Jijabai, ministers and townspeople. Favours in rival lands improve relations with their courts.</p>
    ${list.map(row).join('') || '<p>No saga missions yet — progress the main story.</p>'}
    ${next.length ? `<h3>Coming in later chapters</h3>${next.map(m => `<div class="saga50-row locked"><div><b>○ ${esc(m.title)}</b><small>${esc(m.year)} · ${esc(STORY_BY_ID[m.ch]?.title || '')}</small></div></div>`).join('')}` : ''}
    <h3>Companions · ${comps.length}</h3>${comps.map(k => `<div class="saga50-row"><div><b>${esc(npcName50(k))}</b><small>${esc(COMP50[k])}</small></div><span class="saga50-bond">${'♦'.repeat(Math.min(10, s.bond[k] || 0))}</span></div>`).join('') || '<p>Your first companions join at Raireshwar.</p>'}
    <h3>Relations</h3>${Object.entries(FACTIONS15).map(([f, d]) => `<div class="saga50-row"><div><b style="color:${d.color}">${esc(d.name)}</b><small>${esc(status15(f))}</small></div><span>${standing15(f)}</span></div>`).join('')}
    ${btn('Close', '', 'close')}`);
}
function sagaQuestCard50() {
  const m = tracked50(), avail = SAGA50.filter(x => status50(x) === 'open').length;
  return `<div class="realm-card saga50-card"><h3>Swarajya saga</h3><p>${m ? '◆ ' + esc(m.title) + ' · ' + esc(hint50(m)) : 'No saga mission in progress.'}${avail ? ' · ' + avail + ' new available' : ''}</p>${btn('Open saga journal', 'Legends · errands · favours · companions', 'saga50:panel', false, true)}</div>`;
}
// New-mission announcements, the chip and the people in the current region.
setInterval(() => {
  if (!globalThis.saga50Ready || typeof state === 'undefined' || !state || loading13) return;
  try {
    syncPeople50(); refreshChip50();
    const s = saga50(), n = SAGA50.filter(m => status50(m) !== 'locked').length;
    if (n > s.told) { if (s.told && !modal && !combat) notify('New saga missions available · Quests → Swarajya saga'); if (!modal || !s.told) { s.told = n; } }
  } catch (e) { console.warn('saga50', e); }
}, 300);
// ---- generic registries (runtime/590 routes through them) ----
// ACT50[prefix](action): a button with data-action="prefix:…" calls it.  INTERACT50: functions (id) → true if handled.
const ACT50 = globalThis.ACT50 = Object.assign(globalThis.ACT50 || {}, {saga50: k => sagaHandle50(k)});
const INTERACT50 = globalThis.INTERACT50 = [...(globalThis.INTERACT50 || []), id => sagaInteract50(id)];
// ---- extension API for later platform files (70-faith, 80-rpg …) ----
// addNpc50(key, [name, role, kind, cloth, accent, head]) · addSaga50(mission) — same shape as SAGA50 entries; optional
// mission.onDone() runs once on completion. Rewards may carry boon: {id, name, icon, days, mods} (platform/65-boons.js).
// Missions may use kind 'pilgrimage'. Call these at load time (top level), before any save is validated.
function addNpc50(key, def) { NPC50[key] = def; const [name, role, kind, cloth, accent, head] = def; CAST['saga50_' + key] = {name, role, kind, cloth, accent, head, skin: kind === 'royalWoman' || kind === 'woman' ? '#b8794c' : '#a96c43', trim: '#e7bc62'}; }
function addSaga50(m) { if (BY50[m.id]) throw Error('saga id taken: ' + m.id); SAGA50.push(m); BY50[m.id] = m; }
globalThis.saga50Ready = true;
