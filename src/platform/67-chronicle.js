// Codex entries for the saga: historical events (unlocked when the legend is completed, ev_<mission id>) and
// historical people (unlocked on first conversation, pp_<npc key>). Traditions are marked as traditions.
const WIKI50 = t => 'https://en.wikipedia.org/wiki/' + t;
for (const [id, title, text, src] of [
  ['friends', 'The oath at Raireshwar (c. 1645)', 'Maratha tradition holds that the young Shivaji and his Maval companions swore at the Raireshwar (Rohideshwar) temple to found “Hindavi Swarajya” — self-rule. A letter of 1645 to Dadaji Naras Prabhu Deshpande uses the phrase and is the earliest known reference to the ideal.', WIKI50('Shivaji')],
  ['torna', 'The capture of Torna (1646)', 'Torna, which Shivaji renamed Prachandagad, was among the first forts he took, aged about sixteen. Tradition says treasure found on the hill paid for building Rajgad nearby.', WIKI50('Torna_Fort')],
  ['purandar48', 'The battle of Purandar (1648)', 'After Bijapur arrested Shahaji in 1648, an army under Fateh Khan marched against Shivaji. It was defeated near Purandar; Baji Pasalkar is remembered among those who fell. Shahaji was released in 1649.', WIKI50('Battle_of_Purandar')],
  ['javli', 'Javli (1656)', 'Javli, held by the More family, controlled the forests between the Deccan plateau and the Konkan. Shivaji took it in 1656, opening the way to the coast, and built Pratapgad there.', WIKI50('Jawali')],
  ['afzal', 'Pratapgad (1659)', 'Bijapur sent Afzal Khan against Shivaji. They met below Pratapgad on 10 November 1659; Afzal Khan was killed, and the Maratha forces then routed his army in the Par forest. Accounts on each side differ on who struck first; Maratha tradition records the wagh nakh, and Jiva Mahala saving Shivaji from Sayyid Banda.', WIKI50('Battle_of_Pratapgarh')],
  ['panhala', 'Panhala and Pavan Khind (1660)', 'Besieged in Panhala by Siddi Jauhar, Shivaji escaped by night to Vishalgad. Baji Prabhu Deshpande held the pass of Ghodkhind with a few hundred men until cannon fire from Vishalgad signalled Shivaji’s safety, and died there; the pass is remembered as Pavan Khind. Tradition also honours Shiva Kashid, who impersonated Shivaji and was executed.', WIKI50('Battle_of_Pavan_Khind')],
  ['chakan', 'The defence of Chakan (1660)', 'Firangoji Narsala held the small fort of Chakan for about two months against Shaista Khan’s army before surrendering with honour.', WIKI50('Siege_of_Chakan')],
  ['umberkhind', 'Umberkhind (1661)', 'In February 1661 a Mughal force under Kartalab Khan, sent by Shaista Khan, was trapped in the Umberkhind pass of the Sahyadri and allowed to leave after surrendering its arms and baggage. Rai Bagan, a Mughal commander, is said to have urged the surrender.', WIKI50('Battle_of_Umberkhind')],
  ['lalmahal', 'The raid on Shaista Khan (1663)', 'On the night of 5 April 1663 Shivaji and a small band entered Lal Mahal in Pune, the Mughal viceroy Shaista Khan’s quarters, reportedly among a wedding procession. Shaista Khan escaped, losing fingers; the blow to Mughal prestige was severe.', WIKI50('Attack_on_Shaista_Khan')],
  ['surat', 'Surat (1664)', 'Shivaji raided the rich Mughal port of Surat in January 1664. Contemporary accounts note that the house of the charitable broker Mohandas Parekh was spared.', WIKI50('Battle_of_Surat')],
  ['sindhudurg', 'Sindhudurg (1664–1667)', 'Built on Kurte island off Malvan to counter the Siddis and European powers, Sindhudurg is one of the great sea forts of the Maratha navy. Tradition says lead was poured into its foundations.', WIKI50('Sindhudurg_Fort')],
  ['purandar', 'The Treaty of Purandar (1665)', 'Mirza Raja Jai Singh besieged Purandar; its killedar Murarbaji Deshpande died fighting Diler Khan. The treaty of June 1665 ceded 23 forts and committed Shivaji to Mughal service.', WIKI50('Treaty_of_Purandar_(1665)')],
  ['agra', 'Escape from Agra (1666)', 'At Aurangzeb’s court Shivaji was placed among lesser nobles, protested, and was confined. In August 1666 he escaped — tradition says in baskets of sweets, while Hiroji Farzand lay in his bed — and returned to Rajgad.', WIKI50('Shivaji#Agra_visit_and_escape')],
  ['kondhana', 'Sinhagad (1670)', 'Tanaji Malusare led a night assault up the cliffs of Kondhana in February 1670 and died in single combat with Udaybhan Rathod; his brother Suryaji completed the capture. Shivaji’s lament, “Gad aala pan Sinha gela”, gave the fort its name.', WIKI50('Battle_of_Sinhagad')],
  ['salher', 'Salher (1672)', 'A rare open-field battle in which Maratha forces under Prataprao Gujar and Moropant Pingle defeated a Mughal army besieging Salher.', WIKI50('Battle_of_Salher')],
  ['oxenden', 'The English treaty of 1674', 'Henry Oxenden of the English East India Company attended the coronation at Raigad and concluded a treaty on trade and the losses at Rajapur.', WIKI50('Henry_Oxenden')],
  ['coronation', 'The coronation (6 June 1674)', 'Gaga Bhatt of Varanasi crowned Shivaji Chhatrapati at Raigad with Vedic rites. The council of eight ministers, the Ashtapradhan, was formalised. Jijabai died twelve days later.', WIKI50('Shivaji#Coronation')],
  ['golconda', 'The Golconda alliance (1677)', 'Through the ministers Madanna and Akkanna, Shivaji allied with Abul Hasan Qutb Shah before his southern campaign to Gingee and Vellore.', WIKI50('Madanna_and_Akkanna')]
]) Codex50.define('ev_' + id, {cat: 'events', title, text, src});
for (const [k, text, src] of [
  ['jijabai', 'Jijabai (c. 1598–1674), daughter of Lakhuji Jadhav and wife of Shahaji, raised Shivaji at Shivneri and Pune and is remembered as the inspiration of Swarajya. She died at Pachad below Raigad soon after the coronation.', WIKI50('Jijabai')],
  ['dadoji', 'Dadoji Kondadev administered Shahaji’s Pune jagir in the 1630s–40s, resettling the ruined town and its fields.', WIKI50('Dadoji_Konddeo')],
  ['kanhoji', 'Kanhoji Jedhe, Deshmukh of Kari, was one of the first Maval chiefs to support Shivaji; the family chronicle, the Jedhe Shakavali, is an important source.', WIKI50('Kanhoji_Jedhe')],
  ['moropant', 'Moropant Trimbak Pingle served as Peshwa, the chief minister, and as a commander and fort-builder.', WIKI50('Moropant_Trimbak_Pingle')],
  ['annaji', 'Annaji Datto Sachiv carried out the land survey and revenue settlement of Swarajya.', WIKI50('Ashta_Pradhan')],
  ['pantaji', 'Pantaji Gopinath Bokil was Shivaji’s envoy in the negotiations before the meeting with Afzal Khan.', WIKI50('Battle_of_Pratapgarh')],
  ['jiva', 'Jiva Mahala, bodyguard, is remembered for killing Sayyid Banda as he attacked Shivaji at Pratapgad — “Hota Jiva mhanun vachla Shiva”.', WIKI50('Jiva_Mahala')],
  ['shivakashid', 'Shiva Kashid, a barber of Panhala, is said to have impersonated Shivaji during the escape of 1660 and been executed by Siddi Jauhar.', WIKI50('Shiva_Kashid')],
  ['raibagan', 'Rai Bagan (Savitribai Deshmukh) was a Mughal commander of Maharashtrian origin present at Umberkhind.', WIKI50('Battle_of_Umberkhind')],
  ['firangoji', 'Firangoji Narsala defended Chakan against Shaista Khan in 1660.', WIKI50('Siege_of_Chakan')],
  ['maynak', 'Maynak Bhandari was among the commanders of the early Maratha navy.', WIKI50('Maratha_Navy')],
  ['jaisingh', 'Mirza Raja Jai Singh I of Amber, a senior Mughal general, negotiated the Treaty of Purandar.', WIKI50('Jai_Singh_I')],
  ['ramsingh', 'Ram Singh I, son of Jai Singh, was responsible for Shivaji’s safety at Agra.', WIKI50('Ram_Singh_I')],
  ['gagabhatt', 'Gaga Bhatt, a scholar of Varanasi, conducted the coronation of 1674.', WIKI50('Gaga_Bhatt')],
  ['oxenden', 'Henry Oxenden, an officer of the English East India Company at Bombay, attended the coronation.', WIKI50('Henry_Oxenden')],
  ['madanna', 'Madanna, minister of the Golconda Sultanate, shaped its alliance with Shivaji.', WIKI50('Madanna_and_Akkanna')],
  ['prataprao', 'Prataprao Gujar, Sarnaubat (commander-in-chief), won at Salher and died at Nesari in 1674.', WIKI50('Prataprao_Gujar')]
]) Codex50.define('pp_' + k, {cat: 'people', title: NPC50[k][0], text, src});
