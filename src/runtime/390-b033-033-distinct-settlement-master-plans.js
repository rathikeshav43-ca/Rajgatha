// Build 033 — Distinct settlement master plans and regional architecture.
// Every settlement receives named quarters laid out to its own planning tradition
// (Deccan peth grids, Mughal mohallas and charbagh gardens, Sultanate courtyards,
// Dravidian temple squares, Konkan/coastal waterfronts, fort machi terraces and
// forest hamlets). Buildings are drawn in regional idioms. Quarter lots are verified
// so that no quest point, stall, commission or exit loses access, even when every
// reserved lot is later built on (builds 035–036 rely on that guarantee).
// ════════════════════════════════════════════════════════════════════════════
const STYLE33={
 deccan:{name:'Deccan basalt & lime plaster',wall:'#cdbb98',wall2:'#c2a57c',stone:'#6f6a5e',roof:'#9c5b3c',trim:'#5a3e2a',accent:'#d99a3a',paint:'#b85a2e'},
 konkan:{name:'Konkan laterite & clay tile',wall:'#b36a4b',wall2:'#a8664a',stone:'#8c5843',roof:'#a14e31',trim:'#46321f',accent:'#e0a548',paint:'#c99a4b'},
 mughal:{name:'Mughal red sandstone & marble',wall:'#b46d50',wall2:'#e6dcc7',stone:'#9a5a43',roof:'#c9b9a0',trim:'#743f2d',accent:'#efe7d4',paint:'#d9c9a8',dome:'#efe7d4'},
 sultanate:{name:'Deccan Sultanate stucco & basalt',wall:'#b8b09a',wall2:'#d2c9b2',stone:'#7d776a',roof:'#a69d86',trim:'#5c5448',accent:'#e2d7bb',paint:'#8aa3a0',dome:'#d8cfb8'},
 dravida:{name:'Dravidian granite & painted stucco',wall:'#c9a87e',wall2:'#dcc39a',stone:'#8f7a60',roof:'#a85f3d',trim:'#5e4027',accent:'#c8553d',paint:'#5f8f86'},
 coastal:{name:'Coastal whitewash & teak',wall:'#e5ddca',wall2:'#d9cfb8',stone:'#8a8172',roof:'#9e5034',trim:'#3d5961',accent:'#4f8a8b',paint:'#3d6d79'},
 forest:{name:'Sahyadri timber, mud & thatch',wall:'#937050',wall2:'#a07c55',stone:'#6b6556',roof:'#b39a5f',trim:'#4a3524',accent:'#d99a3a',paint:'#a65a2e'}
};
const REGION33={pune:'deccan',chakan:'deccan',raireshwar:'deccan',fort:'deccan',torna:'deccan',rajgad:'deccan',purandar:'deccan',sinhagad:'deccan',salher:'deccan',panhala:'deccan',vishalgad:'deccan',ahmadnagar:'sultanate',raigad:'konkan',janjira:'konkan',khanderi:'konkan',sindhudurg:'konkan',javli:'forest',pratapgad:'forest',agra:'mughal',aurangabad:'mughal',bijapur:'sultanate',golconda:'sultanate',gingee:'dravida',vellore:'dravida',bangalore:'dravida',surat:'coastal',bombay:'coastal',...pilgrim15(11)};
// Planning traditions: [core name, plan summary, quarters [name, layout, civic building]].
const PLAN33={
 pune:['Kasba Peth','Deccan peth grid around the kasba wada; weekday market quarters radiate from the old town.',[['Shaniwar Peth','street','chavdi'],['Budhwar Peth','street','temple'],['Raviwar Peth','street','well'],['Somwar Peth','cluster','school'],['Mutha riverside tank','tank','shrine']]],
 chakan:['Sangramdurg fort precinct','A small fort town with a single market street and a potters’ hamlet.',[['Chakan Peth','street','chavdi'],['Kumbharwada','hamlet','shrine']]],
 ahmadnagar:['Bhuikot precinct','Nizam Shahi capital: courtyard mohallas, bazaars and the Farah Bagh garden.',[['Kapad Bazaar','street','chavdi'],['Maliwada','cluster','mosque'],['Sarjepura','cluster','well'],['Farah Bagh','garden','chhatri']]],
 raireshwar:['Raireshwar temple plateau','A pastoral plateau: shepherd hamlets beside a stone tank.',[['Dhangarwada','hamlet','chavdi'],['Plateau tank','tank','shrine']]],
 fort:['Fort village','An agrarian gaothan of tiled and thatched homes around a village office.',[['Gaothan','hamlet','chavdi'],['Kunbi wadi','hamlet','well']]],
 torna:['Bale killa','Garrison machi terraces below the citadel; Velhe village at the foot.',[['Budhla machi','terrace','granary'],['Velhe peth','street','chavdi'],['Zunjar machi','terrace','temple']]],
 rajgad:['Bale killa','Three machis on the spurs; Gunjavane village supplies the fort.',[['Padmavati machi','terrace','temple'],['Gunjavane peth','street','chavdi'],['Suvela machi','terrace','granary']]],
 purandar:['Upper fort','Twin-fort garrison with a market village at Narayanpur.',[['Purandar machi','terrace','granary'],['Narayanpur peth','street','chavdi'],['Kedareshwar tank','tank','temple']]],
 sinhagad:['Fort crest','Ridge fort with a terraced machi and the Dev Taka cistern.',[['Donje peth','street','chavdi'],['Kalyan darwaza terrace','terrace','granary'],['Dev Taka','tank','temple']]],
 salher:['Upper fort','Frontier fort with a plains village and Gangasagar tank.',[['Salher peth','street','chavdi'],['Gangasagar','tank','temple'],['Waghambe hamlet','hamlet','shrine']]],
 panhala:['Panhala citadel','Plateau fort with granary terraces (Ambarkhana) and the hidden stepwell.',[['Ambarkhana terrace','terrace','granary'],['Teen darwaza peth','street','chavdi'],['Andhar bav','tank','stepwell']]],
 vishalgad:['Fort plateau','Remote refuge fort with Gajapur village at its foot.',[['Gajapur peth','street','chavdi'],['Fort hamlet','hamlet','shrine']]],
 raigad:['Raj sadar & bazaar','Royal capital: Holicha Mal plaza, the long bazaar and the Ganga Sagar lake.',[['Holicha Mal','cluster','chavdi'],['Ganga Sagar','tank','temple'],['Pachad peth','street','well']]],
 janjira:['Sea fort','Island fort: a compact quarter of garrison houses.',[['Fort quarters','compound','well']]],
 khanderi:['Island fort','Island fort: a compact quarter of garrison houses.',[['Fort quarters','compound','well']]],
 sindhudurg:['Sea fort','Island fort with a wadi of houses and a shrine.',[['Fort wadi','compound','shrine']]],
 javli:['Javli kasba','Forest valley hamlets in clearings, linked by footpaths.',[['Medha peth','street','chavdi'],['Jor wadi','hamlet','shrine'],['Kumbharli wadi','hamlet','well']]],
 pratapgad:['Fort precinct','Forest fort above Par village and the Bhavani temple terrace.',[['Par village','hamlet','chavdi'],['Bhavani terrace','terrace','temple']]],
 agra:['Qila & Shahganj','Mughal capital: dense mohallas, bazaars, Yamuna ghats and a riverside charbagh.',[['Kinari Bazaar','street','chavdi'],['Taj Ganj mohalla','cluster','mosque'],['Lohamandi','street','well'],['Aram Bagh','garden','chhatri'],['Belanganj','cluster','school']]],
 aurangabad:['Qila-e-Ark precinct','Mughal Deccan capital: Kagzipura paper makers, Begumpura and the Panchakki garden.',[['Kagzipura','street','chavdi'],['Begumpura','cluster','mosque'],['Panchakki garden','garden','chhatri'],['Juna Bazaar','street','well']]],
 bijapur:['Ark-qila citadel','Adil Shahi capital: courtyard mohallas, great mosques and stepped bawdis.',[['Shahapur peth','street','chavdi'],['Jumma Masjid mohalla','cluster','mosque'],['Nauraspur','cluster','school'],['Taj bawdi','tank','stepwell']]],
 golconda:['Bala Hisar','Qutb Shahi citadel city: the Karwan caravan quarter, mohallas and Katora Hauz.',[['Karwan','street','chavdi'],['Jamali Kunta','cluster','mosque'],['Katora Hauz','tank','shrine'],['Naya Qila bagh','garden','chhatri']]],
 surat:['Castle & customs house','Mughal port: merchant puras, Tapi waterfront godowns and sarais.',[['Gopipura','street','chavdi'],['Saiyadpura','cluster','mosque'],['Tapi waterfront','waterfront','godown'],['Navapura','street','well']]],
 bombay:['Island fortifications','Harbour islands: Koli fishing village, Dongri lanes and the bunder.',[['Koliwada','hamlet','shrine'],['Dongri','street','chavdi'],['Bunder','waterfront','godown']]],
 gingee:['Rajagiri & Krishnagiri','Temple town: concentric streets around the Venkataramana temple and Chettikulam tank.',[['Venkataramana square','ring','temple'],['Gingee peth','street','chavdi'],['Chettikulam','tank','shrine']]],
 vellore:['Fort precinct','Moat fort with a temple square and weavers’ streets.',[['Temple square','ring','temple'],['Vellore kasba','street','chavdi'],['Weavers’ street','street','well']]],
 bangalore:['Mud fort & pete','Kempegowda’s petes: Chickpete, Balepete, Cottonpete and Dharmambudhi tank.',[['Chickpete','street','chavdi'],['Balepete','ring','temple'],['Cottonpete','street','well'],['Dharmambudhi kere','tank','shrine']]],
 ...pilgrim15(10)
};
const CIVIC33={
 chavdi:['chavdi33','Chavdi · town office',[4,3]],temple:['temple33','Temple',[4,4]],well:['well33','Public well',[2,2]],school:['school33','Pathshala',[4,3]],
 shrine:['shrine33','Wayside shrine',[2,2]],mosque:['mosque33','Mosque',[5,4]],granary:['granary33','Granary (kothi)',[5,3]],stepwell:['stepwell33','Stepwell',[4,4]],
 chhatri:['chhatri33','Garden pavilion',[2,2]],godown:['godown33','Merchant godown',[5,3]],rest:['rest33','Dharmashala',[5,3]]
};
const HEIGHT33={home33:62,haveli33:82,hut33:45,barrack33:52,chavdi33:78,temple33:132,well33:30,school33:58,shrine33:60,mosque33:140,granary33:56,stepwell33:28,chhatri33:62,godown33:58,rest33:60,ws35:72,site36:66};
// Same walkability rule as nav12/physicalFree (0.25 body margin), built by stamping rectangles: O(area) instead of O(cells×rects).
function fastNav33(z){let w=z.width||48,h=z.height||34,ok=new Uint8Array(w*h);for(let y=1;y<h-1;y++)ok.fill(1,y*w+1,y*w+w-1);for(let r of z.buildings)stampNav33(ok,w,h,r);for(let r of z.walls)stampNav33(ok,w,h,r);for(let r of z.water)stampNav33(ok,w,h,r);globalThis.rgStamp?.(ok,w,h,z);return {w,h,ok};}
function stampNav33(ok,w,h,r){let x0=Math.max(1,Math.ceil(r[0]-.75)),x1=Math.min(w-2,Math.ceil(r[0]+r[2]-.25)-1),y0=Math.max(1,Math.ceil(r[1]-.75)),y1=Math.min(h-2,Math.ceil(r[1]+r[3]-.25)-1);for(let y=y0;y<=y1;y++)if(x1>=x0)ok.fill(0,y*w+x0,y*w+x1+1);}
function rng33(seed){let s=(seed>>>0)||1;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function hash33(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function region33(id){return REGION33[id]||(ZONES[id]&&typeof coastal21==='function'&&coastal21(ZONES[id])?'konkan':'deccan');}
function style33(b){return STYLE33[b[7]]||STYLE33[region33(state.zone)];}
// ── Quarter layouts (local coordinates). lots: r=[x,y,w,d], t=type ──
function street33(){let W=26,H=10,lots=[],cross=[12,14];
 const fill=(y,d,row)=>{for(let [a,b] of [[1,cross[0]],[cross[1],25]]){let x=a,i=0;while(x<b-2){let w=Math.min((i%3===1)?4:3,b-x);if(w<3)break;lots.push({r:[x,y,w,d],t:'home',row,i});x+=w;i++;if(i%2===0&&x<b-3)x+=1;}}};
 fill(1,3,'n');fill(6,3,'s');
 let civ=lots.find(l=>l.row==='n'&&l.r[0]===cross[1]);if(civ){civ.t='civic';}
 let ws=lots.filter(l=>l.row==='s').pop();if(ws)ws.t='ws';
 let ws2=lots.filter(l=>l.row==='s'&&l.r[0]===1)[0];if(ws2)ws2.t='ws';
 return {w:W,h:H,lots,lanes:[[1,4,24,2],[12,1,2,8]],ground:[{k:'chowk',r:[10.5,3.2,5,3.6]}],hub:[13,5]};}
function cluster33(){let lots=[
  {r:[1,1,4,3],t:'haveli'},{r:[6,0.5,6,3.5],t:'civic'},{r:[13,1,4,3],t:'haveli'},
  {r:[1,5,3,2],t:'home'},{r:[14,5,3,2],t:'home'},{r:[1,9,3,2],t:'home'},{r:[14,9,3,2],t:'ws'},
  {r:[1,12,5,3],t:'haveli'},{r:[11,12,6,3],t:'haveli'},{r:[8,7,2,2],t:'well'}];
 return {w:18,h:16,lots,lanes:[[4,4,10,1],[4,11,10,1],[4,4,1,8],[13,4,1,8],[0,7,4,2],[8,12,2,4],[14,7,4,2]],ground:[{k:'court',r:[5,5,8,6]}],hub:[9,6]};}
function ring33(){let lots=[{r:[8,7,4,4],t:'civic'},
  {r:[1,1,4,3],t:'home'},{r:[5,1,4,3],t:'home'},{r:[11,1,4,3],t:'home'},{r:[15,1,4,3],t:'ws'},
  {r:[1,14,4,3],t:'home'},{r:[5,14,4,3],t:'home'},{r:[11,14,4,3],t:'home'},{r:[15,14,4,3],t:'home'},
  {r:[1,5,4,3],t:'home'},{r:[1,10,4,3],t:'home'},{r:[15,5,4,3],t:'home'},{r:[15,10,4,3],t:'home'}];
 return {w:20,h:18,lots,lanes:[[5,4,10,2],[5,12,10,2],[5,4,2,10],[13,4,2,10],[9,0,2,4],[9,14,2,4],[0,8,5,2],[15,8,5,2]],ground:[{k:'court',r:[7,6,6,6]}],hub:[10,5]};}
function terrace33(){let lots=[{r:[1,1,4,3],t:'barrack'},{r:[6,1,4,3],t:'barrack'},{r:[11,1,4,3],t:'barrack'},{r:[15.5,0.5,4,3.5],t:'civic'},
  {r:[7,6,4,3],t:'barrack'},{r:[12,6,3,3],t:'ws'},{r:[16,6,3,3],t:'home'}];
 return {w:20,h:10,lots,lanes:[[1,4,18,2]],water:[[1.5,6.5,4,2.5]],ground:[{k:'tankedge',r:[1,6,5,3.5]}],hub:[10,5]};}
function waterfront33(){let lots=[{r:[1,2,5,3],t:'civic'},{r:[7,2,5,3],t:'godown'},{r:[13,2,5,3],t:'ws'},{r:[19,2,4,3],t:'godown'},
  {r:[1,6,3,3],t:'home'},{r:[5,6,4,3],t:'home'},{r:[10,6,3,3],t:'home'},{r:[14,6,4,3],t:'haveli'},{r:[19,6,4,3],t:'home'}];
 return {w:24,h:9,lots,lanes:[[0,0,24,2],[0,5,24,1]],ground:[{k:'quay',r:[0,0,24,2]}],quay:[0,0,24,2],hub:[12,1]};}
function garden33(){let trees=[];for(let i=2;i<=14;i+=3){trees.push([i,1.3],[i,14.7],[1.3,i],[14.7,i]);}
 return {w:16,h:16,lots:[{r:[7,7,2,2],t:'civic'},{r:[2.5,2.5,2,2],t:'chhatri'},{r:[11.5,11.5,2,2],t:'chhatri'}],lanes:[],water:[[7.4,3,1.2,3.4],[7.4,9.6,1.2,3.4]],ground:[{k:'garden',r:[1,1,14,14]}],trees,hub:[4.5,8]};}
function hamlet33(r){let slots=[[1,1,3,2],[5.5,0.5,3,2],[11,1,3,2],[12.5,4.8,2.5,2],[1,8.5,3,2],[6,9.5,3,2],[11.5,8.5,3,2],[1,4.6,2.5,2]],lots=[{r:[7,5,2,2],t:'civic'}];
 slots.forEach((s,i)=>{if(r()<.84)lots.push({r:s,t:i===2?'ws':'hut'});});
 let lanes=[[3,6,4,1],[9,6,4,1],[7.5,2.6,1,2.4],[7.5,7,1,2.5]];
 return {w:16,h:12,lots,lanes,ground:[{k:'clearing',r:[4,3,8,6]}],hub:[8,4.5]};}
function tank33(){return {w:14,h:12,lots:[{r:[5,8.5,4,3],t:'civic'},{r:[0.5,9,3,2.5],t:'home'},{r:[10.5,9,3,2.5],t:'home'}],lanes:[[0,7.5,14,1]],water:[[3,2,8,4.5]],ground:[{k:'ghatring',r:[2,1,10,6.5]}],hub:[7,8]};}
function compound33(){return {w:12,h:7,lots:[{r:[1,1,3,2.5],t:'barrack'},{r:[5,1,3,2.5],t:'barrack'},{r:[9,1,2,2],t:'civic'}],lanes:[[0.5,4,11,1.5]],ground:[],hub:[6,4.7]};}
const LAYOUT33={compound:compound33,street:street33,cluster:cluster33,ring:ring33,terrace:terrace33,waterfront:waterfront33,garden:garden33,hamlet:hamlet33,tank:tank33};
function transform33(L,t){let W=L.w,H=L.h;
 const fr=r=>{let [x,y,w,h]=r;if(t.mx)x=W-x-w;if(t.my)y=H-y-h;return t.tr?[y,x,h,w]:[x,y,w,h];};
 const fp=p=>{let [x,y]=p;if(t.mx)x=W-x;if(t.my)y=H-y;return t.tr?[y,x]:[x,y];};
 return {w:t.tr?H:W,h:t.tr?W:H,lots:L.lots.map(l=>({...l,r:fr(l.r)})),lanes:L.lanes.map(fr),water:(L.water||[]).map(fr),ground:(L.ground||[]).map(g=>({...g,r:fr(g.r),tr:!!t.tr})),trees:(L.trees||[]).map(fp),hub:fp(L.hub),quay:L.quay?fr(L.quay):null};}
// ── Access guard: every point that must remain reachable after any lot is built ──
function guard33(id,z){let pts=protected10(id,z).slice();
 for(let a of marketByCity29[id]||[])if(Number.isFinite(a.x))pts.push([a.x,a.y]);
 for(let j of Object.values(jobs31))if(j.z===id){pts.push([j.x,j.y]);if(Number.isFinite(j.px))pts.push([j.px,j.py]);}
 for(let p of meta25[id]?.ports||[])pts.push([clamp(p.p[0],1.5,(z.width||W25)-1.5),clamp(p.p[1],1.5,(z.height||H25)-1.5)]);
 for(let s of signs27[id]||[])pts.push([s.x,s.y]);
 if(districts32[id])pts.push(districts32[id].entrance);
 return pts.filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1]));}
function occupancy33(id,z,guard){const W=z.width,H=z.height,g=new Uint8Array(W*H),road=new Uint8Array(W*H),wat=new Uint8Array(W*H);
 const mark=(arr,x0,y0,x1,y1)=>{for(let y=Math.max(0,Math.floor(y0));y<Math.min(H,Math.ceil(y1));y++)for(let x=Math.max(0,Math.floor(x0));x<Math.min(W,Math.ceil(x1));x++)arr[y*W+x]=1;};
 for(let b of [...z.buildings,...z.walls])mark(g,b[0]-1.2,b[1]-1.2,b[0]+b[2]+1.2,b[1]+b[3]+1.2);
 for(let b of z.fields)mark(g,b[0]-.6,b[1]-.6,b[0]+b[2]+.6,b[1]+b[3]+.6);
 for(let b of z.water){mark(g,b[0]-.6,b[1]-.6,b[0]+b[2]+.6,b[1]+b[3]+.6);mark(wat,b[0],b[1],b[0]+b[2],b[1]+b[3]);}
 for(let p of guard)mark(g,p[0]-2.6,p[1]-2.6,p[0]+2.6,p[1]+2.6);
 if(districts32[id]){let r=districts32[id].rect;mark(g,r[0]-1.5,r[1]-1.5,r[0]+r[2]+1.5,r[1]+r[3]+1.5);}
 for(let p of meta25[id]?.ports||[])mark(g,p.p[0]-9,p.p[1]-9,p.p[0]+9,p.p[1]+9);
 for(let s of signs27[id]||[])mark(g,s.x-4,s.y-4,s.x+4,s.y+4);
 mark(g,0,0,W,3);mark(g,0,H-3,W,H);mark(g,0,0,3,H);mark(g,W-3,0,W,H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(roadAt14(z,x+.5,y+.5))road[y*W+x]=1;
 const integral=a=>{let I=new Int32Array((W+1)*(H+1));for(let y=0;y<H;y++){let row=0;for(let x=0;x<W;x++){row+=a[y*W+x];I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+row;}}return I;};
 let o={W,H,g,road,wat,Ig:integral(g),Ir:integral(road),Iw:integral(wat),mark:(x0,y0,x1,y1)=>{mark(g,x0,y0,x1,y1);o.Ig=integral(g);}};
 o.sum=(I,x,y,w,h)=>{let x0=clamp(Math.floor(x),0,W),y0=clamp(Math.floor(y),0,H),x1=clamp(Math.ceil(x+w),0,W),y1=clamp(Math.ceil(y+h),0,H);return I[y1*(W+1)+x1]-I[y0*(W+1)+x1]-I[y1*(W+1)+x0]+I[y0*(W+1)+x0];};
 return o;}
const reliefGrid33={};function reliefAt33(id,x,y){let z=ZONES[id],W=(z.width||W25)+1,g=reliefGrid33[id];if(!g){g=reliefGrid33[id]=new Float32Array(W*((z.height||H25)+1));for(let yy=0;yy<=(z.height||H25);yy++)for(let xx=0;xx<W;xx++)g[yy*W+xx]=reliefLocal31(id,xx,yy);}return g[clamp(Math.round(y),0,z.height||H25)*W+clamp(Math.round(x),0,W-1)];}
function flat33(id,x,y,w,h){if(!fortProfiles31[id])return 0;let lo=Infinity,hi=-Infinity;for(let yy=y;yy<=y+h;yy+=Math.max(1,h/3))for(let xx=x;xx<=x+w;xx+=Math.max(1,w/3)){let v=reliefAt33(id,xx,yy);if(v<lo)lo=v;if(v>hi)hi=v;}return hi-lo;}
// ── Generation state ──
const plan33={},ground33={},civic33={},quarterIndex33={};
function chooseSite33(id,z,occ,layout,anchor){let L=LAYOUT33[layout](rng33(hash33(id+layout))),best=null;
 const tfs=layout==='waterfront'?[{},{tr:1},{my:1},{tr:1,my:1}]:[{},{tr:1}];
 for(let t of tfs){let T=transform33(L,t);for(let y=3;y<=occ.H-T.h-3;y+=2)for(let x=3;x<=occ.W-T.w-3;x+=2){
  if(occ.sum(occ.Ig,x,y,T.w,T.h))continue;
  let lost=0,civLost=0;for(let l of T.lots)if(occ.sum(occ.Ir,x+l.r[0],y+l.r[1],l.r[2],l.r[3])){lost++;if(l.t==='civic')civLost++;}if(civLost||lost>T.lots.length*.4)continue;
  let slope=flat33(id,x,y,T.w,T.h);if(slope>9)continue;
  let roads=occ.sum(occ.Ir,x,y,T.w,T.h),cx=x+T.w/2,cy=y+T.h/2,score=Math.hypot(cx-anchor[0],cy-anchor[1])+roads*.2+lost*7+slope*.6;
  if(T.quay){let q=T.quay,wet=occ.sum(occ.Iw,x+q[0]-3.5,y+q[1]-3.5,q[2]+7,q[3]+7);if(wet<Math.max(q[2],q[3])*.35)continue;score-=12;}
  if(layout==='garden'||layout==='tank')score+=6;
  if(!best||score<best.score)best={x,y,T,score};}}
 return best;}
function lotKind33(t,civic,id,i,r){if(t==='civic')return CIVIC33[civic]||CIVIC33.shrine;
 if(t==='haveli')return ['haveli33','Haveli'];if(t==='hut')return ['hut33','Homestead'];if(t==='barrack')return ['barrack33','Garrison lodging'];
 if(t==='well')return CIVIC33.well;if(t==='chhatri')return CIVIC33.chhatri;if(t==='godown')return CIVIC33.godown;
 return ['home33','Household'];}
function buildPlan33(id){const z=ZONES[id],P=PLAN33[id];if(!z||!P||z.indoor)return;
 const guard=guard33(id,z),occ=occupancy33(id,z,guard),[ow,oh]=oldSizes25[id]||[z.width*.6,z.height*.6];
 let anchor=[Math.min(ow*.5,z.width-10),Math.min(oh*.55,z.height-10)];
 const navBefore=fastNav33(z),root=nearest12(navBefore,...z.spawn),floodBefore=floodAgents12(navBefore,root);
 const plan={id,core:P[0],summary:P[1],style:region33(id),quarters:[],lots:[]};
 let roadBackup=new Map(),treesBefore=z.trees.slice(),waterBefore=z.water.length,buildBefore=z.buildings.length;
 const markLane=(x,y)=>{let ix=Math.floor(x),iy=Math.floor(y);if(ix<0||iy<0||ix>=z.width||iy>=z.height)return;let k=iy*z.width+ix;if(!roadBackup.has(k))roadBackup.set(k,z.roadMask14[k]);mark25(z,ix+.5,iy+.5,0);};
 P[2].forEach(([name,layout,civic],qi)=>{let site=chooseSite33(id,z,occ,layout,anchor);if(!site&&layout!=='garden'&&layout!=='waterfront'){site=chooseSite33(id,z,occ,'compound',anchor);if(site){layout='compound';if(CIVIC33[civic]&&(CIVIC33[civic][2][0]>2||CIVIC33[civic][2][1]>2))civic='shrine';}}if(!site)return;let {x,y,T}=site,rect=[x,y,T.w,T.h];
  let q={name,layout,civic,rect,hub:[x+T.hub[0],y+T.hub[1]],lots:[],water:[],ground:[],trees:[]};
  T.lots.forEach((l,li)=>{let r=[x+l.r[0],y+l.r[1],l.r[2],l.r[3]];
   if(occ.sum(occ.Ir,r[0],r[1],r[2],r[3]))return; // never build over an existing regional road
   let [kind,label]=lotKind33(l.t,civic,id,li,r),nm=l.t==='civic'?(CIVIC33[civic]?.[1]||label)+' · '+name:label;
   let sized=r;if(l.t==='civic'&&CIVIC33[civic]){let [cw,cd]=CIVIC33[civic][2];if(cw<=r[2]+.01&&cd<=r[3]+.01)sized=[r[0]+(r[2]-cw)/2,r[1]+(r[3]-cd)/2,cw,cd];}
   q.lots.push({r:sized,t:l.t,kind,name:nm,q:qi});});
  for(let w of T.water){let r=[x+w[0],y+w[1],w[2],w[3]];q.water.push(r);}
  for(let g of T.ground)q.ground.push({...g,r:[x+g.r[0],y+g.r[1],g.r[2],g.r[3]],q:qi});
  for(let p of T.trees)q.trees.push([x+p[0],y+p[1]]);
  q.lanes=T.lanes.map(r=>[x+r[0],y+r[1],r[2],r[3]]);
  occ.mark(x-2,y-2,x+T.w+2,y+T.h+2);
  plan.quarters.push(q);
  if(qi===0)anchor=[x+T.w/2,y+T.h/2];});
 // Vacant lots: roughly a third of the plain homes are reserved for later growth (build 036).
 let r=rng33(hash33(id+':vacancy'));
 for(let q of plan.quarters)for(let l of q.lots){l.ws=l.t==='ws';l.vacant=l.ws||((l.t==='home'||l.t==='hut'||l.t==='haveli')&&r()<.34);plan.lots.push(l);}
 plan.lots.forEach((l,i)=>{l.i=i;l.id='lot33_'+id+'_'+i;});
 // Apply quarters with every lot occupied (worst case), then verify access.
 const apply=()=>{for(let q of plan.quarters){if(q.dropped)continue;for(let l of q.lots)z.buildings.push([...l.r,l.kind,l.name,l.id,plan.style]);for(let w of q.water)z.water.push(w);}};
 const strip=()=>{z.buildings=z.buildings.filter(b=>!String(b[6]||'').startsWith('lot33_'+id+'_'));z.water=z.water.filter(w=>!plan.quarters.some(q=>q.water.includes(w)));};
 const verify=()=>{let n=fastNav33(z),f=floodAgents12(n,nearest12(n,...z.spawn));
  let ok=guard.every(p=>{let i=nearest12(navBefore,...p);if(i<0||floodBefore.d[i]<0)return true;let j=nearest12(n,...p);if(j<0||f.d[j]<0)return false;let a=point12(n,j),b=point12(navBefore,i);return Math.hypot(a[0]-p[0],a[1]-p[1])<=Math.hypot(b[0]-p[0],b[1]-p[1])+1.5;});
  for(let q of plan.quarters){if(q.dropped)continue;let i=nearest12(n,...q.hub);q.reach=i>=0&&f.d[i]>=0;}return {ok,n,f};};
 apply();let v=verify();
 for(let k=plan.quarters.length-1;k>=0&&!v.ok;k--){plan.quarters[k].dropped=true;strip();apply();v=verify();}
 plan.quarters.forEach(q=>{if(!q.dropped&&!q.reach){q.dropped=true;}});strip();apply();v=verify();
 if(!v.ok){for(let q of plan.quarters)q.dropped=true;strip();}
 plan.quarters=plan.quarters.filter(q=>!q.dropped);plan.lots=plan.quarters.flatMap(q=>q.lots);plan.lots.forEach((l,i)=>{l.i=i;});
 // Civic access points, computed with every lot occupied.
 if(plan.quarters.length){let n=v.n,f=v.f;
  for(let l of plan.lots){let [x,y,w,d]=l.r,cand=[[x+w/2,y+d+.75],[x+w+.75,y+d/2],[x+w/2,y-.75],[x-.75,y+d/2]];for(let c of cand){let i=nearest12(n,c[0],c[1]);if(i<0||f.d[i]<0)continue;let p=point12(n,i);if(Math.hypot(p[0]-c[0],p[1]-c[1])<1.3){l.door=p;break;}}}}
 // Remove the vacant buildings again: they are lots until something is built on them.
 z.buildings=z.buildings.filter(b=>{let l=plan.lots.find(l=>l.id===b[6]);return !l||!l.vacant;});
 // Lanes, trees, ground features and connecting streets.
 for(let q of plan.quarters){for(let L of q.lanes)for(let yy=Math.floor(L[1]);yy<L[1]+L[3];yy++)for(let xx=Math.floor(L[0]);xx<L[0]+L[2];xx++)if(!z.water.some(w=>boxHas(xx+.5,yy+.5,w))&&!z.buildings.some(b=>boxHas(xx+.5,yy+.5,b)))markLane(xx,yy);
  z.trees=z.trees.filter(p=>!boxHas(p[0],p[1],[q.rect[0]-.5,q.rect[1]-.5,q.rect[2]+1,q.rect[3]+1]));for(let p of q.trees)z.trees.push(p);
  (ground33[id]??=[]).push(...q.ground);}
 if(plan.quarters.length){let n=fastNav33(z);for(let q of plan.quarters){let target=nearest12(n,...q.hub);let route=pathAgent12(n,{x:z.spawn[0],y:z.spawn[1]},target)||[];let onRoad=0;for(let i=route.length-1;i>=0;i--){let p=route[i];if(roadAt14(z,p[0],p[1])&&++onRoad>3)break;if(!z.fields.some(b=>boxHas(p[0],p[1],b)))markLane(p[0],p[1]);}}}
 for(let l of plan.lots)if(!l.vacant&&l.door&&l.t==='civic'){let kind=l.kind,lm={id:'civ33_'+id+'_'+l.i,type:'civic33',name:l.name,x:l.door[0],y:l.door[1],z:id,kind,lot:l.i};(civic33[id]??=[]).push(lm);}
 navCache12.delete(z);reachable16.delete(z);terrainCache22.delete(z);if(typeof meshCache31!=='undefined')meshCache31.delete(z);if(typeof grid11==='function')grid11(z,id);
 plan33[id]=plan;quarterIndex33[id]=plan.quarters.map(q=>({name:q.name,rect:q.rect}));}
// Tag existing generic homes with their region so neighbouring cells draw consistently.
for(const [id,z] of Object.entries(ZONES)){if(z.indoor)continue;let st=region33(id);for(let b of z.buildings)if(b[4]==='house'&&b[7]===undefined)b[7]=st;}
const t033=performance.now();for(const id of Object.keys(PLAN33)){try{buildPlan33(id);}catch(e){console.warn('Master plan skipped for '+id,e);}}
const planTime33=Math.round(performance.now()-t033);
for(const [id,list] of Object.entries(civic33)){nativeSites[id]=[...(nativeSites[id]||[]),...list];ZONES[id].landmarks.push(...list);}
// District lookup for the HUD.
function district33(id=state.zone,x=state.x,y=state.y){let p=plan33[id];if(!p)return null;for(let q of p.quarters){let r=q.rect;if(x>=r[0]-1&&y>=r[1]-1&&x<r[0]+r[2]+1&&y<r[1]+r[3]+1)return q.name;}let [w,h]=oldSizes25[id]||[0,0];return x<w&&y<h?p.core:'Outskirts of '+(ZONES[id]?.name||id);}
// ── Drawing helpers ──
function fs33(x,y,w,z0,z1,c){poly([project(x,y,z0),project(x+w,y,z0),project(x+w,y,z1),project(x,y,z1)],c);}       // face along x (front, at fixed y)
function fe33(x,y,d,z0,z1,c){poly([project(x,y,z0),project(x,y+d,z0),project(x,y+d,z1),project(x,y,z1)],c);}       // face along y (side, at fixed x)
function hip33(x,y,w,d,h,rise,c){let o=.18,a=project(x-o,y-o,h),b=project(x+w+o,y-o,h),f=project(x+w+o,y+d+o,h),e=project(x-o,y+d+o,h),inset=Math.min(w,d)*.42,m=project(x+inset,y+d/2,h+rise),n=project(x+w-inset,y+d/2,h+rise);
 if(w<d){m=project(x+w/2,y+inset,h+rise);n=project(x+w/2,y+d-inset,h+rise);poly([a,b,m],tint21(c,-22));poly([b,f,n,m],tint21(c,-34));poly([e,a,m,n],tint21(c,-8));poly([f,e,n],c);}
 else{poly([a,b,n,m],tint21(c,-20));poly([e,a,m],tint21(c,-6));poly([b,f,n],tint21(c,-34));poly([m,n,f,e],c);}
 for(let i=.2;i<w;i+=.3)line(project(x+i,y+d+o,h),project(x+clamp(i,inset,w-inset),y+d/2,h+rise),'#4f382a55',.55);line(m,n,tint21(c,26),1.6);}
function thatch33(x,y,w,d,h,rise,c){hip33(x,y,w,d,h,rise,c);let t=tint21(c,-30);for(let i=0;i<w;i+=.22){let a=project(x+i,y+d+.18,h),b=project(x+i+.05,y+d+.18,h-4);line(a,b,t,.6);}line(project(x-.18,y+d+.18,h),project(x+w+.18,y+d+.18,h),tint21(c,-40),1.2);}
function parapet33(x,y,w,d,h,c,cren=false){let t=tint21(c,10);box(x,y+d-.16,w,.16,h+5,t,c,tint21(c,-18));box(x+w-.16,y,.16,d,h+5,t,c,tint21(c,-18));box(x,y,w,.14,h+4,t,c,tint21(c,-14));box(x,y,.14,d,h+4,t,c,tint21(c,-14));if(cren)for(let i=.1;i<w-.2;i+=.5)box(x+i,y+d-.16,.25,.16,h+8,t,c,tint21(c,-18));}
function lowParapet33(x,y,w,d,h,c,cren=false){let t=tint21(c,12),e=.08;box(x,y,w,e,h+1.8,t,c,tint21(c,-14));box(x,y,e,d,h+1.8,t,c,tint21(c,-14));box(x,y+d-e,w,e,h+2.1,t,c,tint21(c,-18));box(x+w-e,y,e,d,h+2.1,t,c,tint21(c,-18));if(cren)for(let i=.15;i<w-.2;i+=.45)box(x+i,y+d-e,.2,e,h+6,t,c,tint21(c,-18));}
function dome33(cx,cy,z0,r,c,onion=true){let p=project(cx,cy,z0),R=r*zoom;ctx.beginPath();ctx.moveTo(p.x-R,p.y);if(onion){ctx.bezierCurveTo(p.x-R*1.25,p.y-R*1.1,p.x-R*.35,p.y-R*1.55,p.x,p.y-R*2.15);ctx.bezierCurveTo(p.x+R*.35,p.y-R*1.55,p.x+R*1.25,p.y-R*1.1,p.x+R,p.y);}else{ctx.bezierCurveTo(p.x-R,p.y-R*1.3,p.x+R,p.y-R*1.3,p.x+R,p.y);}ctx.closePath();
 let g=ctx.createLinearGradient(p.x-R,0,p.x+R,0);g.addColorStop(0,tint21(c,22));g.addColorStop(.45,c);g.addColorStop(1,tint21(c,-38));ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=tint21(c,-50)+'88';ctx.lineWidth=.6;ctx.stroke();
 ctx.fillStyle=tint21(c,-30);ctx.beginPath();ctx.ellipse(p.x,p.y,R*1.02,R*.32,0,0,Math.PI*2);ctx.fill();
 let top=onion?p.y-R*2.15:p.y-R*.98;line({x:p.x,y:top},{x:p.x,y:top-R*.55},'#c9a24f',1.3);circle(p.x,top-R*.58,Math.max(.8,r*.09),'#d9b25c');}
function arches33(x,y,w,z0,z1,n,c){for(let i=0;i<n;i++){let xx=x+(i+.5)*w/n,aw=w/n*.62,p=project(xx,y,z0),q=project(xx-aw/2,y,z0),s=project(xx+aw/2,y,z0),t=project(xx,y,z1);let hw=(s.x-q.x)/2,hh=p.y-t.y;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x,q.y-hh*.62);ctx.quadraticCurveTo(q.x,q.y-hh*.95,p.x,t.y);ctx.quadraticCurveTo(s.x,s.y-hh*.95,s.x,s.y-hh*.62);ctx.lineTo(s.x,s.y);ctx.closePath();ctx.fillStyle=c;ctx.fill();}}
function window33(x,y,z0,z1,w,c,shut){fs33(x,y,w,z0,z1,'#2f2620');if(shut){fs33(x-w*.42,y-.002,w*.4,z0,z1,shut);fs33(x+w*1.02,y-.002,w*.4,z0,z1,shut);}fs33(x-.03,y-.004,w+.06,z1,z1+1.6,c);}
function windowE33(x,y,z0,z1,d,shut){fe33(x,y,d,z0,z1,'#2f2620');if(shut)fe33(x+.002,y-d*.42,d*.4,z0,z1,shut);}
function door33(x,y,w,h,frame){fs33(x,y,w,1,h,'#3a2a1e');fs33(x-.06,y-.003,w+.12,h,h+2.2,frame);fs33(x-.06,y-.003,.06,1,h,frame);fs33(x+w,y-.003,.06,1,h,frame);}
function flag33(x,y,z0,h,c,swallow=true){let base=project(x,y,z0),top=project(x,y,z0+h);line(base,top,'#5d4630',1.4);let t=frameTime/260*(.7+wind50.s*.9)+x*1.7+y,len=15*zoom,amp=2.6*zoom*(.5+wind50.s*1.1),/* 57-fx: flags follow the wind */pts=[];for(let i=0;i<=6;i++){let u=i/6;pts.push({x:top.x+u*len,y:top.y+Math.sin(t+u*4)*amp*u});}let bottom=pts.map(p=>({x:p.x,y:p.y+9*zoom*(1-(swallow?0:0))})).reverse();ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let p of pts)ctx.lineTo(p.x,p.y);if(swallow){let m=pts[6],mid={x:m.x-5*zoom,y:m.y+4.5*zoom};ctx.lineTo(mid.x,mid.y);}for(let p of bottom)ctx.lineTo(p.x,p.y);ctx.closePath();ctx.fillStyle=c;ctx.fill();}
function plinth33(x,y,w,d,S,h=4){box(x-.1,y-.1,w+.2,d+.2,h,tint21(S.stone,12),tint21(S.stone,-4),tint21(S.stone,-18));}
// ── Regional homes ──
function variant33(b,S){let k=b[7]||region33(state.zone),r=hash33(String(Math.round(b[0]*7)+':'+Math.round(b[1]*13)+':'+k))%100;return {k,r};}
function home33(b,two=false){let [x,y,w,d]=b,S=style33(b),{k,r}=variant33(b,S),wall=r%3===0?S.wall2:S.wall,side=tint21(wall,-26),top=tint21(wall,8);
 let roofType=k==='forest'?(r<75?'thatch':'hip'):k==='mughal'||k==='sultanate'?(r<70?'flat':'hip'):k==='deccan'?(r<45?'flat':r<88?'gable':'hip'):k==='dravida'?(r<70?'gable':'flat'):k==='coastal'?(r<55?'hip':'gable'):(r<80?'hip':'thatch');
 if(roofType==='flat'&&w*d>=15&&k!=='mughal'&&k!=='sultanate')roofType=r%2?'hip':'gable';
 let storeys=two||(w>=4&&r%5===0&&k!=='forest')?2:1,h=storeys===2?52:roofType==='thatch'?26:31,ver=(k==='konkan'||k==='dravida'||k==='coastal'||(k==='deccan'&&roofType!=='flat'))&&d>=2.6,dd=ver?d-.7:d;
 plinth33(x,y,w,d,S,ver?5:4);
 box(x,y,w,dd,h,top,wall,side);
 if(k==='forest'||roofType==='thatch'){for(let i=.4;i<w;i+=.55)line(project(x+i,y+dd+.01,4),project(x+i,y+dd+.01,h),tint21(wall,-18)+'99',.7);}
 if(storeys===2){fs33(x,y+dd+.006,w,29,32,S.trim);fe33(x+w+.006,y,dd,29,32,tint21(S.trim,-12));}
 let dw=Math.min(.72,w*.2),dx=x+w/2-dw/2;door33(dx,y+dd+.012,dw,22,S.trim);
 let shut=k==='coastal'||k==='konkan'?S.paint:k==='mughal'||k==='sultanate'?null:tint21(S.trim,10);
 for(let s=0;s<storeys;s++){let z0=s?36:11,z1=s?46:20;for(let i=0;i<Math.max(1,Math.floor(w/1.3));i++){let xx=x+(i+.5)*w/Math.max(1,Math.floor(w/1.3))-.18;if(s===0&&Math.abs(xx+.18-x-w/2)<.62)continue;if(k==='mughal'||k==='sultanate'){arches33(xx-.05,y+dd+.01,.46,z0,z1+3,1,'#3b2f26');}else window33(xx,y+dd+.01,z0,z1,.36,S.trim,shut);}
  for(let j=0;j<Math.max(1,Math.floor(dd/1.6));j++)windowE33(x+w+.01,y+(j+.6)*dd/Math.max(1,Math.floor(dd/1.6)),z0,z1,.3,shut);}
 if(storeys===2&&(k==='mughal'||k==='sultanate'||k==='deccan')&&w>=3.5){let jx=x+w/2-.55;box(jx,y+dd,1.1,.35,33,tint21(S.accent,-6),tint21(S.accent,-20),tint21(S.accent,-34));fs33(jx+.1,y+dd+.36,.9,34,44,'#3b2f26');box(jx-.05,y+dd-.02,1.2,.42,47,tint21(S.accent,4),tint21(S.accent,-16),tint21(S.accent,-30));}
 if(ver){for(let i=0;i<=Math.floor(w/1.1);i++){let px=x+Math.min(w-.12,i*w/Math.floor(w/1.1));box(px,y+d-.14,.12,.12,22,'#a3825a',S.trim,tint21(S.trim,-12));}let a=project(x-.15,y+dd,25),b2=project(x+w+.15,y+dd,25),c=project(x+w+.15,y+d+.2,19),e=project(x-.15,y+d+.2,19);poly([a,b2,c,e],tint21(S.roof,-6));for(let i=.1;i<w;i+=.26)line(project(x+i,y+dd,25),project(x+i,y+d+.2,19),'#4b352855',.55);
  if(k==='dravida'){box(x+.05,y+dd,w*.3,.62,7,tint21(S.stone,18),S.stone,tint21(S.stone,-14));box(x+w*.65,y+dd,w*.3,.62,7,tint21(S.stone,18),S.stone,tint21(S.stone,-14));let p=project(x+w/2,y+d+.45,0);for(let i=0;i<5;i++)circle(p.x+(i-2)*2.6*zoom,p.y+Math.sin(i)*1.2*zoom,.7,'#efe9dc');}}
 if(roofType==='flat'){let terr=k==='deccan'?'#a68c68':k==='dravida'?'#a8856b':k==='mughal'?'#cdbb9f':tint21(wall,-18);box(x,y,w,dd,h+1,terr,tint21(wall,-6),tint21(side,-6));
  const at=(px,py,c,pw,pd)=>poly([project(px,py,h+1.3),project(px+pw,py,h+1.3),project(px+pw,py+pd,h+1.3),project(px,py+pd,h+1.3)],c);
  if(r%3===1&&w>=2.6)at(x+w*.45,y+dd*.35,k==='deccan'?'#b8402e':'#c9a34a',w*.35,dd*.35);
  if(w>=3&&r%2===0){box(x+.18,y+.18,1,.95,h+14,tint21(wall,8),wall,side);fs33(x+.48,y+1.135,.38,h+2,h+11,'#3a2a1e');parapet33(x+.18,y+.18,1,.95,h+14,tint21(wall,4));}
  lowParapet33(x,y,w,dd,h,tint21(wall,4),k==='sultanate');line(project(x-.02,y+dd,h+2.3),project(x+w,y+dd,h+2.3),tint21(wall,30),1.2);line(project(x+w,y+dd,h+2.3),project(x+w,y,h+2.3),tint21(wall,18),1);
  for(let sx of [x+.35,x+w-.35]){let a=project(sx,y+dd+.02,h-1),b2=project(sx,y+dd+.3,h-3);line(a,b2,'#5a4632',1.6);}if((k==='mughal'||k==='sultanate')&&r%4===0&&w>=3){let cx=x+w*.75,cy=y+dd*.4;for(let [ax,ay] of [[-.35,-.35],[.35,-.35],[-.35,.35],[.35,.35]])box(cx+ax-.05,cy+ay-.05,.1,.1,h+14,S.accent,tint21(S.accent,-14),tint21(S.accent,-26));dome33(cx,cy,h+14,7,S.dome||S.accent,k==='mughal');}
  else if(k==='deccan'){let p=project(x+w*.7,y+dd*.3,h+1);for(let i=0;i<3;i++)ellipse(p.x+(i-1)*4*zoom,p.y,2.2,1.3,'#8a6a45');}}
 else if(roofType==='gable')roof21(x,y,w,dd,h,S.roof,storeys===2?16:19);
 else if(roofType==='hip')hip33(x,y,w,dd,h,storeys===2?15:k==='konkan'?24:18,S.roof);
 else thatch33(x,y,w,dd,h,22,S.roof);
 if((k==='deccan'||k==='konkan'||k==='forest')&&r%7===0){let p=project(x+w/2,y+d+.3,0);box(x+w/2-.2,y+d+.05,.4,.4,6,'#c9bfa8','#a69d86','#8f8672');line(project(x+w/2,y+d+.25,6),project(x+w/2,y+d+.25,11),'#5f8f3e',2.4);}}
function hut33(b){let [x,y,w,d]=b,S=style33(b);box(x,y,w,d,3,'#8f7f62','#6f624c','#7a6c53');box(x+.08,y+.08,w-.16,d-.16,23,tint21(S.wall,6),tint21(S.wall,-8),tint21(S.wall,-28));for(let i=.3;i<w;i+=.5)line(project(x+i,y+d-.07,3),project(x+i,y+d-.07,23),tint21(S.wall,-24)+'aa',.6);door33(x+w/2-.3,y+d-.06,.6,18,'#5b4330');thatch33(x+.08,y+.08,w-.16,d-.16,23,20,STYLE33.forest.roof);let p=project(x+w+.1,y+d*.2,0);if((hash33(x+':'+y)%3)===0){for(let i=0;i<3;i++)ellipse(p.x+i*4*zoom,p.y+i*2*zoom,2.6,1.8,'#9c6a45');}}
function haveli33(b){let [x,y,w,d]=b,S=style33(b),k=b[7]||region33(state.zone);if(w>=5&&d>=4.5){let wing=Math.min(1.6,d*.36),h=48,wall=S.wall,side=tint21(wall,-26),top=tint21(wall,8);plinth33(x,y,w,d,S,5);box(x,y,w,wing,h,top,wall,side);box(x,y,wing,d,h,top,wall,side);flat(x+wing,y+wing,w-2*wing,d-2*wing,tint21(S.stone,30));let c=project(x+w/2,y+d/2,0);box(x+w/2-.25,y+d/2-.25,.5,.5,7,'#cfc5ae','#a59c86','#8e8673');line(project(x+w/2,y+d/2,7),project(x+w/2,y+d/2,12),'#5f8f3e',2);box(x+w-wing,y,wing,d,h,top,wall,side);box(x,y+d-wing,w,wing,h,top,wall,side);
  fs33(x,y+d+.006,w,26,29,S.trim);for(let i=0;i<Math.floor(w/1.2);i++){let xx=x+(i+.5)*w/Math.floor(w/1.2)-.2;window33(xx,y+d+.01,33,42,.4,S.trim,k==='coastal'?S.paint:null);if(Math.abs(xx+.2-x-w/2)>.7)window33(xx,y+d+.01,10,19,.4,S.trim,null);}door33(x+w/2-.45,y+d+.012,.9,24,S.trim);
  if(k==='mughal'||k==='sultanate'){parapet33(x,y,w,d,h,tint21(wall,4),true);}else{roof21(x,y,w,wing,h,S.roof,12);roof21(x,y+d-wing,w,wing,h,S.roof,12);}return;}
 home33(b,true);}
function barrack33(b){let [x,y,w,d]=b,S=style33(b),h=30;plinth33(x,y,w,d,S,5);box(x,y,w,d,h,tint21(S.stone,16),tint21(S.stone,4),tint21(S.stone,-12));for(let j=7;j<h;j+=6)line(project(x,y+d+.01,j),project(x+w,y+d+.01,j),'#3f3e3555',.6);for(let i=0;i<Math.floor(w/1.4);i++){let xx=x+(i+.5)*w/Math.floor(w/1.4)-.25;fs33(xx,y+d+.01,.5,4,20,'#2e2a24');}parapet33(x,y,w,d,h,tint21(S.stone,10),true);let p=project(x+w*.2,y+d*.4,h);for(let i=0;i<4;i++)ellipse(p.x+i*5*zoom,p.y+i*1.5*zoom,2.2,1.4,'#8f7651');}
