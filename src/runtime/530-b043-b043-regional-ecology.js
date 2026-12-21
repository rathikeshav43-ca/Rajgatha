/* [B043] REGIONAL ECOLOGY */
const BIO43={
 sea:{label:'Arabian Sea',grass:'#477e8c',dry:'#477e8c',rock:'#547f88',road:'#b9a681',water:'#417988',trees:[],density:0},
 konkan:{label:'Konkan · coastal lowlands',grass:'#507d46',dry:'#a18c59',rock:'#9c6347',road:'#bda273',water:'#437e77',trees:['coconut43','mango43','banyan','bamboo43','teak43','tamarind43'],density:.94},
 ghats:{label:'Sahyadri · wooded slopes',grass:'#607e48',dry:'#a99565',rock:'#766f61',road:'#a79570',water:'#4b817b',trees:['teak43','mango43','bamboo43','banyan','palash43','neem43'],density:.92},
 maval:{label:'Maval · basalt uplands',grass:'#82904e',dry:'#b4a26c',rock:'#716963',road:'#a89674',water:'#527c73',trees:['teak43','neem43','palash43','babul43','banyan','peepal43'],density:.72},
 deccan:{label:'Deccan · black-soil plateau',grass:'#8b9556',dry:'#b9a273',rock:'#625c52',road:'#b29b78',water:'#66877d',trees:['babul43','neem43','palash43','teak43','tamarind43','banyan'],density:.53},
 gujarat:{label:'Gujarat · Tapti lowlands',grass:'#849757',dry:'#ccaf74',rock:'#9d8e69',road:'#cbb182',water:'#577f78',trees:['neem43','babul43','tamarind43','mango43','peepal43','banyan'],density:.60},
 malwa:{label:'Malwa · wooded plateau',grass:'#75844a',dry:'#b4a477',rock:'#726b61',road:'#bcaa83',water:'#4e8074',trees:['teak43','palash43','mahua43','neem43','bamboo43','babul43'],density:.74},
 yamuna:{label:'Agra Subah · Yamuna plain',grass:'#8ca15d',dry:'#c8ae7d',rock:'#afa080',road:'#c6ae83',water:'#648c8c',trees:['peepal43','neem43','mango43','banyan','babul43','tamarind43'],density:.55},
 karnatak:{label:'Karnatak · red-earth uplands',grass:'#7d894b',dry:'#c18d57',rock:'#a07b68',road:'#b6845e',water:'#5a827a',trees:['tamarind43','neem43','babul43','teak43','coconut43','banyan'],density:.57},
 coromandel:{label:'Coromandel · eastern country',grass:'#7e9554',dry:'#c4a06c',rock:'#a28c74',road:'#c3a17c',water:'#577f85',trees:['coconut43','tamarind43','neem43','mango43','babul43','banyan'],density:.65}
};
const BIOZONE43=new WeakMap();
function biomeId43(m){if(!m)return 'deccan';if(m.sea)return 'sea';let id=m.hub?m.id:m.near;if(['bombay','khanderi','janjira','sindhudurg','raigad'].includes(id)||m.c<=2&&m.r>=4)return 'konkan';if(id==='surat'||m.r<=3&&m.c<=3)return 'gujarat';if(id==='agra'||m.r<=1&&m.c>=8)return 'yamuna';if(m.r<=3&&m.c>=4&&id!=='aurangabad')return 'malwa';if(['gingee','vellore'].includes(id)||m.r>=13&&m.c>=9)return 'coromandel';if(['bangalore','bijapur','golconda'].includes(id)||m.r>=11&&m.c>=6)return 'karnatak';if(['javli','pratapgad','vishalgad','panhala','raireshwar'].includes(id)||m.c<=3&&m.r>=6)return 'ghats';if(['fort','road','pune','torna','rajgad','sinhagad','purandar','salher','chakan'].includes(id)&&m.c<=6)return 'maval';return 'deccan';}
function biome43(z){return BIO43[BIOZONE43.get(z)||'deccan'];}
for(let m of Object.values(meta25)){let z=ZONES[m.id],b=biomeId43(m);BIOZONE43.set(z,b);if(!m.hub&&!m.sea)z.name=BIO43[b].label;}
const atlasColors43=Object.fromEntries(Object.values(meta25).map(m=>[m.id,rgb17(biome43(ZONES[m.id]).grass)]));
const FLORA43=new Set(['tree','banyan','palm','scrub','teak43','neem43','babul43','palash43','mango43','bamboo43','coconut43','tamarind43','peepal43','mahua43','mangrove45','shola45']);
Object.assign(dims42,{teak43:[4.7,4.1,9.4],neem43:[5.4,4.8,6.8],babul43:[5.4,4.5,4.5],palash43:[4.5,4,5.5],mango43:[6.2,5.6,6.2],bamboo43:[3.0,2.8,7.0],coconut43:[4.8,4.8,9.0],tamarind43:[7,6,7.4],peepal43:[5.5,5,7.6],mahua43:[5,4.7,7.1],grass43:[.85,.65,.52],reeds43:[.7,.7,1.15],rock43:[1.4,1.0,.75],thorn43:[1.3,1,.85],lily43:[.8,.8,.10],mangrove45:[4.6,4.2,4.6],shola45:[3.9,3.6,3.9],euphorbia45:[1.4,1.3,2.3],fern45:[.95,.95,.42],boulder45:[2.1,1.7,1.25],bridge45:[3.4,1.8,1.1],bridge45s:[4.2,2.2,1.0],tank45:[3.2,3.2,.5],tank45s:[2.0,2.0,.45],cistern45:[2.4,1.8,.7]});
function treeType43(z,x,y){let B=biome43(z),s=B.trees;if(!s.length)return 'scrub';let off=z.worldOffset25||[0,0],n=noise17(Math.floor((x+off[0])*17),Math.floor((y+off[1])*19)),grove=noiseField22((x+off[0])*.09+123,(y+off[1])*.09+221);let land=landTree45(z,x,y,n,grove);if(land)return land;if(B===BIO43.ghats&&grove>.72)return 'bamboo43';if(B===BIO43.konkan&&grove>.65)return 'coconut43';return s[Math.min(s.length-1,Math.floor(n*s.length))];}
function localPlant43(x,y){let z=zone(),off=z.worldOffset25;if(!off)return {z,x,y};let p=locate25(x+off[0],y+off[1]);return p?{z:ZONES[p.id],x:p.x,y:p.y}:{z,x,y};}
function treeSprite43(z,x,y,dx=0,dy=0){let kind=treeType43(z,x,y);return {x:x+dx,y:y+dy,kind,height:dims42[kind][2],heading42:noise17(Math.floor(x*13),Math.floor(y*7))*Math.PI*2,variant43:Math.floor(noise17(Math.floor(x*29),Math.floor(y*31))*4),img:tree17};}
tree=function(x,y){if(zone().indoor)return oldTree21(x,y);let p=localPlant43(x,y),a=treeSprite43(p.z,p.x,p.y,x-p.x,y-p.y);drawSprite21(a);};
const spritesBiome43=sprites21;sprites21=function(z){let list=spritesBiome43(z).map(a=>{if(!FLORA43.has(a.kind)||a.kind==='scrub')return a;let p=localPlant43(a.x,a.y);return {...a,...treeSprite43(p.z,p.x,p.y,a.x-p.x,a.y-p.y)};});if(z.indoor||z!==zone())return list;for(let a of visibleDecor47(z))list.push(a);return list;};
// Generate natural ponds and short meandering watercourses once, outside the town core.
// Preserve existing road/quest sites, settlements, fields and cell seams. Water is physical collision geometry.
const decorCache43=new WeakMap(), waterData43=new WeakMap();
function waterPlan43(m){let z=ZONES[m.id],B=biome43(z);if(m.sea||m.island||!z?.world25)return;let w=z.width,h=z.height,mask=new Uint8Array(w*h),seed=m.c*739+m.r*131+17;
 const stamp=(x,y,ww,hh,margin=0)=>{let xx0=Math.max(0,Math.floor(x-margin)),yy0=Math.max(0,Math.floor(y-margin)),xx1=Math.min(w,Math.ceil(x+ww+margin)),yy1=Math.min(h,Math.ceil(y+hh+margin));for(let yy=yy0;yy<yy1;yy++)mask.fill(1,yy*w+xx0,yy*w+xx1);};
 for(let b of [...z.buildings,...z.walls,...z.water,...z.fields])stamp(...b.slice(0,4),2);let core=oldSizes25[m.id];if(core)stamp(0,0,core[0]+2,core[1]+2);for(let r of z.npcs)stamp(r[2]-3,r[3]-3,6,6);for(let p of [...z.landmarks,...(nativeSites[m.id]||[]),...(extraSites[m.id]||[])])stamp(p.x-3.8,p.y-3.8,7.6,7.6);for(let p of protected10(m.id,z))stamp(p[0]-3,p[1]-3,6,6);stamp(z.spawn[0]-5,z.spawn[1]-5,10,10);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(z.roadMask14[y*w+x])stamp(x,y,1,1,2);
 const test=(x,y)=>x>=3&&x<w-3&&y>=3&&y<h-3&&!mask[y*w+x];let water=[],banks=[];
 function add(tile){let [x,y]=tile;water.push([x,y,1,1]);mask[y*w+x]=1;}
 // Isolated, organically shaped ponds; verify every tile is safe before committing.
 const want=B===BIO43.yamuna||B===BIO43.konkan||B===BIO43.ghats?2:1;
 for(let p=0,success=0;p<32&&success<want;p++){let x=Math.floor(13+noise17(seed,p*3+8)*(w-26)),y=Math.floor(12+noise17(seed,p*3+9)*(h-24)),rx=3+Math.floor(noise17(seed,p*3+10)*5),ry=2+Math.floor(noise17(seed,p*3+11)*4),tiles=[];
  for(let yy=y-ry;yy<=y+ry;yy++)for(let xx=x-rx;xx<=x+rx;xx++)if(((xx-x)/rx)**2+((yy-y)/ry)**2<.91+.14*noise17(xx+seed,yy))tiles.push([xx,yy]);if(tiles.length<12||!tiles.every(p=>test(...p)))continue;for(let t of tiles)add(t);success++;for(let t of tiles)if(Math.abs(t[0]-x)>rx*.72||Math.abs(t[1]-y)>ry*.72)banks.push(t);}
 // Rivers: the per-cell meander that used to start/stop inside each cell was removed in Phase 2.
 // The continuous world river network lives in world/rivers.js (every river ends in sea, river or lake).
 // Merge each row into long rectangles for navigation/render performance.
 let rows=new Map();for(let [x,y] of water){if(!rows.has(y))rows.set(y,[]);rows.get(y).push(x);}let merged=[];for(let [y,xs] of rows){xs.sort((a,b)=>a-b);let a=xs[0],b=a;for(let x of xs.slice(1)){if(x<=b+1)b=x;else{merged.push([a,y,b-a+1,1]);a=b=x;}}merged.push([a,y,b-a+1,1]);}
 if(merged.length){z.water.push(...merged);z.river21=[...(z.river21||[]),...merged];z.trees=z.trees.filter(([x,y])=>!merged.some(b=>boxHas(x,y,b)));navCache12.delete(z);reachable16.delete(z);natureCache21.delete(z);fpCache17.delete(z);}
 waterData43.set(z,{merged,banks});
 // Retain existing named town groves; reduce random wilderness forest cover in dry regions.
 if(!m.hub){let original=z.trees;z.trees=original.filter(([x,y])=>noise17(Math.floor(x*31)+seed,Math.floor(y*17))<B.density||noiseField22(x*.11+seed,y*.11)>.71);}
}
for(let m of Object.values(meta25))waterPlan43(m);
terrainCache22.clear();meshCache31=new WeakMap();terrainJobs38.clear();atlasImage25=null;
function decor43(z){let old=decorCache43.get(z);if(old)return old;let list=[],b=biome43(z),w=z.width,h=z.height,off=z.worldOffset25||[0,0];if(!w||!h||b===BIO43.sea)return list;
 let marks=waterData43.get(z)?.banks||[],seed=off[0]*29+off[1]*31+37,free=(x,y)=>physicalFree(z,x,y)&&!roadAt14(z,x,y)&&!z.fields.some(r=>boxHas(x,y,r))&&!z.trees.some(p=>Math.hypot(x-p[0],y-p[1])<.8);
 for(let i=0;i<Math.min(300,w*h/28);i++){let x=1+noise17(seed,i*7+1)*(w-2),y=1+noise17(seed,i*7+2)*(h-2);if(!free(x,y))continue;let n=noiseField22((x+off[0])*.11+9,(y+off[1])*.11+7),r=noise17(seed,i*7+3),k=landCover45(z,n,r)||(n>.72?'rock43':n<.26&&['deccan','karnatak','gujarat','maval'].includes(BIOZONE43.get(z))?'thorn43':r>.28?'grass43':'scrub');list.push({x,y,kind:k,heading42:r*Math.PI*2,variant43:Math.floor(r*4),height:dims42[k][2],img:tree17});}
 for(let i=0;i<marks.length;i+=9){let [x,y]=marks[i];for(let [dx,dy] of [[1.3,0],[-1.3,0],[0,1.3],[0,-1.3]])if(free(x+.5+dx,y+.5+dy)){list.push({x:x+.5+dx,y:y+.5+dy,kind:'reeds43',height:1.15,heading42:noise17(x,y)*6.28,img:tree17});break;}if(i%18===0)list.push({x:x+.5,y:y+.5,kind:'lily43',height:.1,img:tree17});}
 list.push(...bridges45(z));decorCache43.set(z,list);return list;}
// Names appropriate to the campaign's current year; stable IDs are untouched.
// Kondhana/Sinhagad both occur in sources; use earlier name in opening years.
function historical43(id,year=era15()){let table={fort:'Shivneri',road:'Sahyadri · Junnar road',pune:'Pune',bangalore:'Bengaluru',bombay:year<1665?'Bombaim':'Bombay',aurangabad:year<1653?'Fatehnagar':'Aurangabad',raigad:year<1656?'Rairi':'Raigad',rajgad:year<1647?'Murumbadev':'Rajgad',sinhagad:year<1647?'Kondhana':'Sinhagad (Kondhana)',torna:year<1646?'Torna':'Torna (Prachandagad)',bijapur:'Bijapur',ahmadnagar:'Ahmadnagar',gingee:'Gingee (Senji)',golconda:'Golconda',vellore:'Vellore',surat:'Surat',agra:'Agra',sindhudurg:year<1664?'Malvan coast':'Sindhudurg'};return table[id]||null;}
const originalNames43=Object.fromEntries(Object.keys(hubPos25).map(id=>[id,ZONES[id].name]));
let namingStamp43=-1;
function refreshNames43(){let year=era15();if(namingStamp43===year)return;namingStamp43=year;for(let id of Object.keys(hubPos25)){let name=historical43(id,year);if(name){let old=originalNames43[id],detail=old.includes(' · ')?old.split(' · ').slice(1).join(' · '):'';if(id==='raigad')detail=year<1674?'hill fort':'royal capital';if(id==='rajgad'&&year<1647)detail='hill fort';if(id==='sindhudurg'&&year<1664)detail='';if(id==='sinhagad'&&detail.toLowerCase().includes('kondhana'))detail='';ZONES[id].name=id==='road'?name:detail?name+' · '+detail:name;}}for(let signs of Object.values(signs27))for(let sign of signs){for(let row of sign.rows)row.name=historical43(row.id,year)||name14(row.id);sign.img=signArt27(sign.rows);}}
const refreshBefore43=refresh;refresh=function(){refreshNames43();refreshBefore43();};
const nameBefore43=name14;name14=function(id){return historical43(id)||nameBefore43(id);};
const mapBefore43=mapPanel;mapPanel=function(){refreshNames43();mapBefore43();if(modal&&!combat){$('content').insertAdjacentHTML('beforeend','<section class="realm-card"><h3>Historical regions &amp; natural landscapes</h3><p>Names follow the campaign year where a documented change is known. Geographic regions include Konkan, Sahyadri, Maval, Gujarat, Malwa, Agra Subah, Deccan and Karnatak. Terrain is an illustrative, compressed world rather than a historical survey.</p><p class="note">Landscape references: <a href="https://geoportal.natmo.gov.in/sites/default/files/NATURAL%20VEGETATION.pdf" target="_blank" rel="noopener">NATMO vegetation</a> · <a href="https://dgipr.maharashtra.gov.in/sites/default/files/2020-07/MAhead-Mar2020.pdf" target="_blank" rel="noopener">Raigad history</a> · <a href="https://www.chhsambhajinagar.in/history.php" target="_blank" rel="noopener">Fatehnagar/Aurangabad</a> · <a href="https://ccrtindia.gov.in/wp-content/uploads/2020/09/Forts-of-Karnataka-.pdf" target="_blank" rel="noopener">Karnatak forts</a></p></section>');}};

// BUILD 044 — grounded fort approaches and world-space military encounters.
// Compressed, original gameplay layouts; not measured reconstructions of actual forts.
