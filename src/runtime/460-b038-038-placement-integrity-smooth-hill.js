// Build 038 — Placement integrity, smooth hill terrain and travel performance.
// 1. Every building and pond on a hillside stands on a level terrace; buildings and
//    ponds stranded on cliffs move to the nearest level, reachable ground.
// 2. Every character, marker, cannon, cart, animal and tree has a coordinate that
//    keeps clear of walls, gate towers, buildings, water, planned plots, steep rock
//    and each other. Anything that broke those rules moves to the nearest valid spot.
// 3. Hill terrain is texture-mapped and smoothly lit, then cached in chunks, so
//    slopes no longer look faceted and cost almost nothing to redraw.
// 4. Ground textures generate several times faster and are prepared for the cells
//    ahead of the player in small slices, so travel no longer stalls at cell edges.
// ════════════════════════════════════════════════════════════════════════════
function rectDist38(x,y,b){return Math.hypot(Math.max(b[0]-x,0,x-b[0]-b[2]),Math.max(b[1]-y,0,y-b[1]-b[3]));}
function overlap38(a,b,m=0){return Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0])>-m&&Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1])>-m;}
function relRange38(z,b,m=0,n=3){if(!hill38(z))return 0;let lo=1e9,hi=-1e9;for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){let v=relief31(z,b[0]-m+(b[2]+2*m)*i/n,b[1]-m+(b[3]+2*m)*j/n);if(v<lo)lo=v;if(v>hi)hi=v;}return hi-lo;}
function hill38(z){return z._hill38??=!!(z.world25&&hillNear31(z));}
function median38(z,b){let a=[];for(let i=0;i<=4;i++)for(let j=0;j<=4;j++)a.push(relief31(z,b[0]+b[2]*i/4,b[1]+b[3]*j/4));a.sort((p,q)=>p-q);return a[12];}
function grade38(z,x,y,memo){if(!hill38(z))return 0;if(memo){let k=Math.round(x*2)*4096+Math.round(y*2),v=memo.get(k);if(v===undefined){v=grade38(z,x,y);memo.set(k,v);}return v;}return Math.max(Math.abs(relief31(z,x+.5,y)-relief31(z,x-.5,y)),Math.abs(relief31(z,x,y+.5)-relief31(z,x,y-.5)));}
function corridors38(id){return (typeof fortGates31!=='undefined'&&fortGates31[id]||[]).map(g=>{let yc=g.y+g.len/2;return g.side===1?[g.x,yc-1.7,19,3.4]:[g.x-19,yc-1.7,19,3.4];});}
const roomBuildings38=new Set();for(let k of Object.keys(ROOMS)){let m=k.match(/^room_(.+)_(\d+)$/);if(m&&ZONES[m[1]]?.buildings[+m[2]])roomBuildings38.add(ZONES[m[1]].buildings[+m[2]]);}
function dynamicRect38(b){let id=String(b[6]||'');return id.startsWith('lot33_')||id.startsWith('dyn36_')||b[4]==='stall30';}
// ── Terraces: level pads blended into the relief with a smooth margin ──
const padIndex38=new Map();let padCount38=0;
const padKey38=(bx,by)=>(bx+512)*8192+(by+512);
function addPad38(z,rect,h,fall,corr,foot){let [ox,oy]=z.worldOffset25,f=foot||rect,p={x0:rect[0]+ox,y0:rect[1]+oy,x1:rect[0]+rect[2]+ox,y1:rect[1]+rect[3]+oy,f0:f[0]+ox,g0:f[1]+oy,f1:f[0]+f[2]+ox,g1:f[1]+f[3]+oy,h,fall,corr:corr&&corr.length?corr.map(c=>[c[0]+ox,c[1]+oy,c[0]+c[2]+ox,c[1]+c[3]+oy]):null};
 for(let bx=Math.floor((p.x0-fall)/8);bx<=Math.floor((p.x1+fall)/8);bx++)for(let by=Math.floor((p.y0-fall)/8);by<=Math.floor((p.y1+fall)/8);by++){let k=padKey38(bx,by),l=padIndex38.get(k);if(!l)padIndex38.set(k,l=[]);l.push(p);}padCount38++;}
const relief31Before38=relief31;
relief31=function(z,x,y){let v=relief31Before38(z,x,y);if(!padCount38||!z.world25)return v;let wx=x+z.worldOffset25[0],wy=y+z.worldOffset25[1],l=padIndex38.get(padKey38(Math.floor(wx/8),Math.floor(wy/8)));if(!l)return v;
 for(let i=l.length-1;i>=0;i--){let p=l[i];if(wx>=p.f0&&wx<=p.f1&&wy>=p.g0&&wy<=p.g1)return p.h;}
 for(let i=l.length-1;i>=0;i--){let p=l[i];if(wx>=p.x0&&wx<=p.x1&&wy>=p.y0&&wy<=p.y1)return p.h;}
 for(let i=0;i<l.length;i++){let p=l[i],dx=Math.max(p.x0-wx,0,wx-p.x1),dy=Math.max(p.y0-wy,0,wy-p.y1);if(dx>=p.fall||dy>=p.fall)continue;let d=dx||dy?Math.hypot(dx,dy):0;if(d>=p.fall)continue;let k=1-smooth31(d/p.fall);
  if(p.corr)for(let c of p.corr){let cd=Math.hypot(Math.max(c[0]-wx,0,wx-c[2]),Math.max(c[1]-wy,0,wy-c[3]));if(cd<1.6)k*=smooth31(cd/1.6);}v+=(p.h-v)*k;}return v;};
// ── Moving a building or pond stranded on a cliff ──
function blockers38(z,id,skip){let out=[];for(let b of z.buildings)if(b!==skip)out.push(b);for(let b of z.walls)out.push(b);for(let b of z.water)if(b!==skip)out.push(b);for(let b of z.fields||[])out.push(b);for(let l of plan33[id]?.lots||[])out.push(l.r);return out;}
function relocateRect38(z,id,b,isWater,pts,allowed,n){let W=z.width||W25,H=z.height||H25,[bx,by,w,d]=b,blk=blockers38(z,id,b),corr=corridors38(id),best=null;
 for(let r=1;r<=18;r++){for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;let x=bx+dx,y=by+dy,c=[x,y,w,d];if(x<2||y<2||x+w>W-2||y+d>H-2)continue;
   if(blk.some(o=>overlap38(c,o,.8)))continue;if(corr.some(o=>overlap38(c,o,1.2)))continue;if(pts.some(p=>rectDist38(p[0],p[1],c)<1.1))continue;
   let roads=0,cells=0;for(let yy=Math.floor(y);yy<y+d;yy++)for(let xx=Math.floor(x);xx<x+w;xx++){cells++;if(roadAt14(z,xx+.5,yy+.5))roads++;}if(roads>(isWater?0:cells*.2))continue;
   let rr=relRange38(z,c,.3,2);if(rr>8)continue;
   if(!isWater){let fx=Math.floor(x+w/2),fy=Math.floor(y+d+.8);if(fx<1||fy<1||fx>=n.w-1||fy>=n.h-1||!allowed[fy*n.w+fx])continue;}
   let score=Math.hypot(dx,dy)+rr*.25;if(!best||score<best.s)best={x,y,s:score};}
  if(best&&r>=Math.ceil(best.s))break;}
 if(!best)return false;b[0]=best.x;b[1]=best.y;return true;}
// ── Point placement rules ──
const CAT38={
 actor:{b:.5,lot:.5,w:1.4,end:2.0,water:.5,grade:3.2,sep:1.4,stair:1,reach:1,R:10},
 prop:{b:1.5,lot:1.4,w:1.5,end:2.2,water:.9,field:.3,grade:2.6,sep:1.8,road:1,stair:1,R:12},
 animal:{b:.7,lot:.7,w:.8,end:1.4,water:.5,grade:4.5,sep:.9,R:6},
 flora:{b:.8,lot:.7,w:.8,end:1.3,water:.3,sep:.6,R:3},
 banyan:{b:1.3,lot:1.2,w:1.2,end:1.7,water:.5,sep:1.2,R:4},
 tree:{b:.7,lot:.6,w:.6,end:1.1,water:.2}};
const EXEMPT38=new Set(['roomDoor','exit','ws35','site36','civic33','bazaar29','trailFord24','port','boat']);
const NATCAT38={banyan:'banyan',scrub:'flora',palm:'flora',cow:'animal',goat:'animal',deer:'animal',peacock:'animal',cart:'prop',pots:'prop',net:'prop',cannon28:'prop',elephant28:'prop'};
const solidCache38=new WeakMap();
function solids38(z,id){let key=z.buildings.length+'|'+z.walls.length+'|'+z.water.length+'|'+(plan33[id]?.lots.length||0)+'|'+z.buildings.reduce((a,b)=>a+b[0]*7+b[1]*13,0);let c=solidCache38.get(z);if(c&&c.key===key)return c;
 let grid=new Map(),add=(it,x0,y0,x1,y1)=>{for(let bx=Math.floor((x0-2)/4);bx<=Math.floor((x1+2)/4);bx++)for(let by=Math.floor((y0-2)/4);by<=Math.floor((y1+2)/4);by++){let k=bx*4096+by,l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(it);}};
 for(let b of z.buildings)add({r:b,k:'b'},b[0],b[1],b[0]+b[2],b[1]+b[3]);
 for(let l of plan33[id]?.lots||[])add({r:l.r,k:'lot'},l.r[0],l.r[1],l.r[0]+l.r[2],l.r[1]+l.r[3]);
 for(let b of z.walls){add({r:b,k:'w'},b[0],b[1],b[0]+b[2],b[1]+b[3]);let ends=b[2]>=b[3]?[[b[0],b[1]+b[3]/2],[b[0]+b[2],b[1]+b[3]/2]]:[[b[0]+b[2]/2,b[1]],[b[0]+b[2]/2,b[1]+b[3]]];for(let e of ends)add({p:e,k:'end'},e[0],e[1],e[0],e[1]);}
 for(let b of z.water)add({r:b,k:'water'},b[0],b[1],b[0]+b[2],b[1]+b[3]);
 for(let b of z.fields||[])add({r:b,k:'field'},b[0],b[1],b[0]+b[2],b[1]+b[3]);
 c={key,grid,corr:corridors38(id),memo:new Map()};solidCache38.set(z,c);return c;}
function pointOk38(z,S,x,y,cfg,placed){let W=z.width||W25,H=z.height||H25;if(x<1.3||y<1.3||x>W-1.3||y>H-1.3)return false;
 let l=S.grid.get(Math.floor(x/4)*4096+Math.floor(y/4));if(l)for(let it of l){let need=cfg[it.k];if(need==null)continue;let d=it.p?Math.hypot(x-it.p[0],y-it.p[1]):rectDist38(x,y,it.r);if(d<need||(it.k==='b'||it.k==='w'||it.k==='water')&&d<.3)return false;}
 if(cfg.stair&&S.corr.some(c=>rectDist38(x,y,c)<.3))return false;
 if(placed&&cfg.sep)for(let p of placed)if(Math.hypot(x-p[0],y-p[1])<Math.max(cfg.sep,p[2]))return false;
 if(cfg.road&&roadAt14(z,x,y))return false;
 if(cfg.grade&&grade38(z,x,y,S.memo)>cfg.grade)return false;
 return true;}
function reach38(z){let n=nav12(z),r=reachable16.get(z);if(!r){let f=floodAgents12(n,nearest12(n,...z.spawn));r=Uint8Array.from(f.d,d=>d>=0?1:0);reachable16.set(z,r);}return {n,r};}
function findSpot38(z,S,x,y,cfg,placed){let R=null;for(let rad=.5;rad<=cfg.R;rad+=.5){let cand=[];for(let i=-rad;i<=rad;i+=.5)cand.push([x+i,y-rad],[x+i,y+rad],[x-rad,y+i],[x+rad,y+i]);cand.sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y));
  for(let [cx,cy] of cand){if(!pointOk38(z,S,cx,cy,cfg,placed))continue;if(cfg.reach){R??=reach38(z);let ix=Math.floor(cx),iy=Math.floor(cy);if(!R.r[iy*R.n.w+ix])continue;}return [cx,cy];}}return null;}
// Resolve a list of point entities in place. Each entry: {get:()=>[x,y], set:(x,y)=>void, cat, drop?:()=>void}.
function resolvePoints38(z,id,list,placed=[]){let S=solids38(z,id),moved=0,dropped=0;
 for(let e of list){let [x,y]=e.get();if(!Number.isFinite(x)||!Number.isFinite(y))continue;let cfg=CAT38[e.cat];if(e.fixed){placed.push([x,y,cfg?.sep||1]);continue;}
  if(pointOk38(z,S,x,y,cfg,placed)){placed.push([x,y,cfg.sep||0]);continue;}
  let p=findSpot38(z,S,x,y,cfg,placed);if(p){e.set(p[0],p[1]);placed.push([p[0],p[1],cfg.sep||0]);moved++;}else if(e.drop){e.drop();dropped++;}else placed.push([x,y,cfg.sep||0]);}
 return {moved,dropped};}
// Navigation grids are built by rectangle stamping (identical result, much faster at cell crossings).
const nav12Before38=nav12;nav12=function(z=zone()){let n=navCache12.get(z);if(n)return n;n=fastNav33(z);navCache12.set(z,n);return n;};
// ── Boot pass: relocate stranded rects, lay terraces, then settle every point entity ──
const report38={relocated:[],pads:0,points:0,dropped:0,trees:0,time:0};
(function boot38(){let t0=performance.now();
 for(let [id,z] of Object.entries(ZONES)){if(z.indoor||!z.world25||!hillNear31(z))continue;let corr=corridors38(id),pts=null,R=null;
  // 1. Stranded original buildings and ornamental ponds move off cliffs.
  for(let b of z.buildings.slice()){if(dynamicRect38(b)||roomBuildings38.has(b))continue;let rr=relRange38(z,b,.3);if(rr<=36)continue;pts??=(typeof guard33==='function'?guard33(id,z):protected10(id,z));R??=reach38(z);let from=b.slice(0,2);if(relocateRect38(z,id,b,false,pts,R.r,R.n)){report38.relocated.push(id+':'+b[5]+' '+from.join(',')+'→'+b[0]+','+b[1]);navCache12.delete(z);reachable16.delete(z);R=reach38(z);}}
  for(let b of z.water.slice()){if(sea21(z,b)||z.river21?.includes(b)||z.shore21?.includes(b))continue;let rr=relRange38(z,b,.4);if(rr<=10)continue;pts??=(typeof guard33==='function'?guard33(id,z):protected10(id,z));R??=reach38(z);let from=b.slice(0,2);if(relocateRect38(z,id,b,true,pts,R.r,R.n)){report38.relocated.push(id+':pond '+from.join(',')+'→'+b[0]+','+b[1]);navCache12.delete(z);reachable16.delete(z);R=reach38(z);}}
  // 2. Level terraces: whole planned quarters first, then every remaining footprint and plot.
  for(let q of plan33[id]?.quarters||[]){let r=[q.rect[0]-.6,q.rect[1]-.6,q.rect[2]+1.2,q.rect[3]+1.2];if(relRange38(z,r)>3){addPad38(z,r,median38(z,q.rect),3,corr,q.rect);report38.pads++;}}
  let rects=[...z.buildings.map(b=>({r:b,k:'b'})),...(plan33[id]?.lots||[]).map(l=>({r:l.r,k:'b'})),...z.water.filter(b=>!sea21(z,b)&&!z.river21?.includes(b)&&!z.shore21?.includes(b)).map(b=>({r:b,k:'w'}))];
  for(let {r,k} of rects){let pad=k==='w'?[r[0]-.6,r[1]-.6,r[2]+1.2,r[3]+1.2]:[r[0]-.5,r[1]-.5,r[2]+1,r[3]+1.9];if(relRange38(z,pad)<=2.5)continue;addPad38(z,pad,median38(z,r),2.4,corr,r);report38.pads++;}}
 report38.tPads=Math.round(performance.now()-t0);if(padCount38||report38.relocated.length){meshCache31=new WeakMap();terrainCache22.clear();for(let z of Object.values(ZONES)){navCache12.delete(z);reachable16.delete(z);}}
 // 3. Doors of relocated buildings follow them (rooms are never moved, so only generic doors).
 // 4. Point entities, zone by zone.
 const exempt=a=>EXEMPT38.has(a.type)||/^(door_|port|exit|sign)/.test(String(a.id||''));
 for(let [id,z] of Object.entries(ZONES)){if(z.indoor||!z.buildings)continue;let list=[],seen=new Set();
  const addObj=(o,cat='actor')=>{if(!o||seen.has(o)||!Number.isFinite(o.x))return;seen.add(o);list.push({get:()=>[o.x,o.y],set:(x,y)=>{o.x=x;o.y=y;},cat,fixed:exempt(o)});};
  const addArr=(a,cat='actor')=>{if(!a||seen.has(a)||!Number.isFinite(a[2]))return;seen.add(a);list.push({get:()=>[a[2],a[3]],set:(x,y)=>{a[2]=x;a[3]=y;},cat});};
  for(let a of z.landmarks||[])if(exempt(a))addObj(a);
  for(let n of z.npcs||[])addArr(n);
  for(let a of nativeSites[id]||[])addObj(a);for(let a of z.landmarks||[])addObj(a);
  for(let a of extraSites[id]||[])addObj(a);
  if(typeof landscapeSites10!=='undefined')for(let a of landscapeSites10[id]||[])addObj(a);
  if(typeof improvedFeatures12!=='undefined'&&improvedFeatures12[id])addObj(improvedFeatures12[id]);
  for(let c of Object.values(STORY_BY_ID))if(c.z===id)for(let a of c.actors||[])addArr(a);
  for(let src of [typeof STORY_OBJECTS!=='undefined'?STORY_OBJECTS:null,typeof FORT_SITES!=='undefined'?FORT_SITES:null,typeof FORT_FIELD!=='undefined'?FORT_FIELD:null,typeof FORT_CLAIM!=='undefined'?FORT_CLAIM:null])if(src)for(let o of Object.values(src))if(o&&o.z===id)addObj(o);
  for(let j of Object.values(jobs31))if(j.z===id){if(!seen.has(j)){seen.add(j);list.push({get:()=>[j.x,j.y],set:(x,y)=>{j.x=x;j.y=y;},cat:'actor'});if(Number.isFinite(j.px))list.push({get:()=>[j.px,j.py],set:(x,y)=>{j.px=x;j.py=y;},cat:'actor'});}}
  let mil=extraMilitary28[id];if(mil)for(let a of mil.slice())list.push({get:()=>[a.x,a.y],set:(x,y)=>{a.x=x;a.y=y;},cat:'prop',fixed:!!a.placed45,drop:()=>{let i=mil.indexOf(a);if(i>=0)mil.splice(i,1);}});
  let gates=(typeof fortGates31!=='undefined'&&fortGates31[id]||[]).map(g=>[g.x+.5,g.y+g.len/2,2.3]);let r=resolvePoints38(z,id,list,gates);report38.points+=r.moved;report38.dropped+=r.dropped;
  // Trees: drop any planted inside or against a building, wall or pond.
  if(z.trees?.length){let S=solids38(z,id),n0=z.trees.length;for(let i=z.trees.length-1;i>=0;i--){let [x,y]=z.trees[i];if(!pointOk38(z,S,x,y,CAT38.tree,null))z.trees.splice(i,1);}report38.trees+=n0-z.trees.length;}}
 report38.tPoints=Math.round(performance.now()-t0);if(typeof natureCache21!=='undefined')for(let z of Object.values(ZONES))natureCache21.delete(z);
 report38.time=Math.round(performance.now()-t0);})();
// Scenery props (scrub, banyans, animals, carts, nets, cannons) settle once per zone list.
const nature21Before38=nature21;
nature21=function(z){let base=natureCache21.get(z);if(!base){nature21Before38(z);base=natureCache21.get(z);}if(base&&!base.v38){base.v38=1;let id=Object.keys(ZONES).find(k=>ZONES[k]===z);if(id){let list=[];for(let a of base.slice()){let cat=NATCAT38[a.kind];if(!cat||a.boat||a.placed45)continue;list.push({get:()=>[a.x,a.y],set:(x,y)=>{a.x=x;a.y=y;},cat,drop:()=>{let i=base.indexOf(a);if(i>=0)base.splice(i,1);}});}resolvePoints38(z,id,list);}}return nature21Before38(z);};
// Characters and markers created later (story chapters, commissions, daily sites) settle when they appear.
const settled38=new Map();
function settleZone38(){let z=zone();if(!z||z.indoor)return;let id=state.zone,S=solids38(z,id),placed=[],todo=[];
 const exempt=a=>EXEMPT38.has(a.type)||/^(door_|port|exit|sign)/.test(String(a.id||''));
 for(let a of z.landmarks)if(exempt(a)&&Number.isFinite(a.x))placed.push([a.x,a.y,1]);for(let g of (typeof fortGates31!=='undefined'&&fortGates31[id])||[])placed.push([g.x+.5,g.y+g.len/2,2.3]);
 const visit=(id2,x,y,set)=>{if(!Number.isFinite(x))return;let key=id+'|'+id2+'|'+Math.round(x*4)+','+Math.round(y*4),hit=settled38.get(key);if(hit===undefined){todo.push({key,x,y,set});return;}if(hit){set(hit[0],hit[1]);placed.push([hit[0],hit[1],1.4]);}else placed.push([x,y,1.4]);};
 for(let n of z.npcs)visit('n:'+n[0],n[2],n[3],(x,y)=>{n[2]=x;n[3]=y;});
 for(let a of z.landmarks)if(!exempt(a))visit('l:'+a.id,a.x,a.y,(x,y)=>{a.x=x;a.y=y;});
 for(let t of todo){if(pointOk38(z,S,t.x,t.y,CAT38.actor,placed)){settled38.set(t.key,null);placed.push([t.x,t.y,1.4]);continue;}let p=findSpot38(z,S,t.x,t.y,CAT38.actor,placed);settled38.set(t.key,p);if(p){t.set(p[0],p[1]);placed.push([p[0],p[1],1.4]);}}}
const syncSitesBefore38=syncSites;syncSites=function(){syncSitesBefore38();try{settleZone38();}catch(e){console.warn('placement',e);}};
// New buildings from construction: refresh the solid map, re-check scenery and trees.
const sync36Before38=sync36;sync36=function(id,force){let changed=sync36Before38(id,force);if(changed){let z=ZONES[id];solidCache38.delete(z);natureCache21.delete(z);if(z.trees?.length){let S=solids38(z,id);for(let i=z.trees.length-1;i>=0;i--){let [x,y]=z.trees[i];if(!pointOk38(z,S,x,y,CAT38.tree,null))z.trees.splice(i,1);}}}return changed;};
// ════ Ground textures: same look, generated faster and ahead of need ════
const terrainJobs38=new Map();
const treeShade38=asset21(32,32,g=>{let r=g.createRadialGradient(16,16,.7,16,16,16);r.addColorStop(0,'#23382155');r.addColorStop(1,'#23382100');g.fillStyle=r;g.fillRect(0,0,32,32);});
function lattice38(x0,x1,y0,y1){let bx=Math.floor(x0),by=Math.floor(y0),nx=Math.floor(x1)-bx+3,ny=Math.floor(y1)-by+3,a=new Float32Array(nx*ny);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)a[j*nx+i]=noise17(bx+i,by+j);return {bx,by,nx,a};}
function field38(L,X,Y){let i=Math.floor(X),j=Math.floor(Y),u=X-i,v=Y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);let k=(j-L.by)*L.nx+(i-L.bx),a=L.a,n=L.nx;return (a[k]*(1-u)+a[k+1]*u)*(1-v)+(a[k+n]*(1-u)+a[k+n+1]*u)*v;}
function* terrainGen38(z){
 const w=z.width||48,h=z.height||34,res=z.world25?8:z.trail24?12:20,tw=w*res,th=h*res,grid=new Uint8Array(w*h),B=pal45(z),base=rgb17(z.indoor?'#a99470':B.grass),dry=rgb17(B.dry),rock=rgb17(B.rock),coast=coastal21(z),lp=landPaint45(z);
 /* yields every 16 rows: this first pass used to be one 20-50 ms step, a visible hitch whenever a neighbouring cell was prepared */
 for(let y=0;y<h;y++){for(let x=0;x<w;x++){let a=x+.5,b=y+.5;grid[y*w+x]=z.water.some(r=>boxHas(a,b,r))?3:z.fields.some(r=>boxHas(a,b,r))?2:roadAt14(z,a,b)?1:coast&&!z.world25&&Math.min(x,y,w-1-x,h-1-y)<2?4:0;}if((y&15)===15)yield;}/* sea & coast (platform/85-sea.js): beaches (4) and rocky shores (5) beside the open sea, depth-graded sea water */const S85=globalThis.Sea85?.paint?.(z)||null;if(S85)for(let i=0;i<w*h;i++)if(grid[i]===0&&S85.shore[i])grid[i]=S85.shore[i]===1?4:5;
 const grades=new Float32Array(w*h);if(z.world25)for(let yy=0;yy<h;yy++){for(let xx=0;xx<w;xx++)grades[yy*w+xx]=height28(z,xx+.5,yy+.5);if((yy&15)===15)yield;}
 yield;const palette=paletteGrid47(z,w,h,base);yield;
 const c=document.createElement('canvas');c.width=tw;c.height=th;const g=c.getContext('2d'),im=g.createImageData(tw,th),data=im.data;
 const road=rgb17(z.world25?(coast?'#c2a986':'#bc9c74'):coast?'#c4ad83':'#b39b72'),/* inland country roads: trodden red-brown Deccan laterite (world/light.js materials) */field=rgb17('#978052'),water=rgb17(coast?'#467f8b':'#5b8881'),sand=rgb17('#c9b78d'),ox=z.worldOffset25?.[0]||0,oy=z.worldOffset25?.[1]||0;const wet85=rgb17('#a6926b'),foam85=rgb17('#eef3ea'),rock85=rgb17('#58554c'),dep85=S85?S85.depth:null;
 const LA=lattice38(ox*.19+17,(w+ox)*.19+17,oy*.19+71,(h+oy)*.19+71),LB=lattice38(ox*.71+7,(w+ox)*.71+7,oy*.71+13,(h+oy)*.71+13),LR=lattice38(0,w*.5,0,h*.5);
 const cX=new Float32Array(tw),cIx=new Int32Array(tw),cFx=new Float32Array(tw),cI0=new Int32Array(tw),cI1=new Int32Array(tw),cS=new Float32Array(tw);
 for(let px=0;px<tw;px++){let x=(px+.5)/res,gx=x-.5,ix=Math.floor(gx);cX[px]=x;cIx[px]=ix;cFx[px]=smooth22(gx-ix);cI0[px]=Math.max(0,Math.min(w-1,ix));cI1[px]=Math.max(0,Math.min(w-1,ix+1));cS[px]=Math.sin(x*2);}
 for(let py=0;py<th;py++){let y=(py+.5)/res,gy=y-.5,iy=Math.floor(gy),fy=smooth22(gy-iy),j0=Math.max(0,Math.min(h-1,iy))*w,j1=Math.max(0,Math.min(h-1,iy+1))*w,dy=gy-iy,YA=(y+oy)*.19+71,YB=(y+oy)*.71+13;
  for(let px=0;px<tw;px++){let x=cX[px],ix=cIx[px],fx=cFx[px],a=grid[j0+cI0[px]],b=grid[j0+cI1[px]],d=grid[j1+cI0[px]],e=grid[j1+cI1[px]],wa=(1-fx)*(1-fy),wb=fx*(1-fy),wd=(1-fx)*fy,we=fx*fy;
   let aa=field38(LA,(x+ox)*.19+17,YA),bb=field38(LB,(x+ox)*.71+7,YB),nr=(aa-.5)*25+(bb-.5)*12+(noise17(px,py)-.5)*9,el=grades[j0+cI0[px]]*wa+grades[j0+cI1[px]]*wb+grades[j1+cI0[px]]*wd+grades[j1+cI1[px]]*we;if(el>0)nr+=Math.sin(el*2.3)*2.4-el*.55;
   let rw=(a===1?wa:0)+(b===1?wb:0)+(d===1?wd:0)+(e===1?we:0),dx=(x-.5)-ix;if(a===1&&e===1)rw=Math.max(rw,1-smooth22((Math.abs(dx-dy)-.20)/.60));if(b===1&&d===1)rw=Math.max(rw,1-smooth22((Math.abs(dx+dy-1)-.20)/.60));
   let m=smooth22((rw-.22)/.58),f=smooth22(((a===2?wa:0)+(b===2?wb:0)+(d===2?wd:0)+(e===2?we:0)-.28)/.54),s=smooth22((a===4?wa:0)+(b===4?wb:0)+(d===4?wd:0)+(e===4?we:0)),fw=(a===3?wa:0)+(b===3?wb:0)+(d===3?wd:0)+(e===3?we:0),q=smooth22((fw-.36)/.28),rk=S85?smooth22((a===5?wa:0)+(b===5?wb:0)+(d===5?wd:0)+(e===5?we:0)):0,idx=(py*tw+px)*4;
   let furrow=f>0?Math.sin(y*Math.PI*4+.19*cS[px])*7:0,ripple=q>0?Math.sin(x*5+y*2+field38(LR,x*.5,y*.5)*3)*3:0;
   let sw85=0,dd85=0,fo85=0;if(dep85&&fw>0){let D0=dep85[j0+cI0[px]],D1=dep85[j0+cI1[px]],D2=dep85[j1+cI0[px]],D3=dep85[j1+cI1[px]];sw85=(D0>=0?wa:0)+(D1>=0?wb:0)+(D2>=0?wd:0)+(D3>=0?we:0);if(sw85>0){dd85=Math.max(0,Math.min(1,((D0>=0?D0*wa:0)+(D1>=0?D1*wb:0)+(D2>=0?D2*wd:0)+(D3>=0?D3*we:0))/sw85+(aa-.5)*.16));sw85=Math.min(1,sw85/fw);fo85=sw85*(Math.max(0,1-Math.abs(fw-.6)/.14)+Math.max(0,1-Math.abs(dd85-.1)/.045)*(bb>.52?.42:.1));}}const li85=(dd85*63|0)*3;
   let pz=lp?Math.min(1,smooth22((aa-lp.t)/.16)*lp.a):0,pz2=lp?Math.min(1,smooth22((bb-lp.t2)/.10)*lp.a2):0;for(let k=0;k<3;k++){let shade=palette[(j0+cI0[px])*3+k]*wa+palette[(j0+cI1[px])*3+k]*wb+palette[(j1+cI0[px])*3+k]*wd+palette[(j1+cI1[px])*3+k]*we;let v=shade+nr*(k===1?1:.86);if(pz>0)v=v*(1-pz)+(lp.c[k]+nr*.6)*pz;if(pz2>0)v=v*(1-pz2)+(lp.c2[k]+nr*.7)*pz2;if(s>0)v=v*(1-s)+(sand[k]+nr*.45)*s;if(dep85&&s>0&&fw>.02){let wt=Math.min(.7,fw*1.9)*s;v=v*(1-wt)+(wet85[k]+nr*.4)*wt;}if(rk>0)v=v*(1-rk)+(rock85[k]+nr*1.5+(bb>.6?15:0)+(k===1&&aa>.62?9:0))*rk;if(f>0)v=v*(1-f)+(field[k]+nr*.45+furrow)*f;if(m>0)v=v*(1-m)+(road[k]+nr*.5)*m;if(q>0)v=v*(1-q)+(sw85>0?water[k]*(1-sw85)+SEALUT85[li85+k]*sw85+nr*.22+ripple*(1-dd85*.6):water[k]+nr*.34+ripple)*q;if(fo85>0)v=v*(1-fo85*.7)+foam85[k]*fo85*.7;data[idx+k]=v;}data[idx+3]=255;}
  if((py&3)===3)yield;} /* small steps (4 pixel rows, ~1 ms) so the background slice per frame stays small */
 g.putImageData(im,0,0);yield;
 g.save();g.scale(res,res);g.lineCap='round';g.lineJoin='round';
 if(!z.indoor){g.beginPath();for(let b of z.buildings)g.rect(b[0],b[1],b[2],b[3]);for(let b of z.walls)g.rect(b[0],b[1],b[2],b[3]);g.shadowColor='rgba(24,35,25,.22)';g.shadowBlur=res*.65;g.shadowOffsetX=res*.24;g.shadowOffsetY=res*.28;g.fillStyle='rgba(30,38,24,.11)';g.fill();g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;
  for(let [x,y] of z.trees)g.drawImage(treeShade38,x-1.1,y-1.1,2.2,2.2);
  let pA=new Path2D(),pB=new Path2D();for(let i=0;i<w*h*2;i++){let x=noise17(i,137)*w,y=noise17(i,139)*h,ix=Math.floor(x),iy=Math.floor(y);if(grid[iy*w+ix]!==0||noiseField22(x*.45+2,y*.45+9)<.35)continue;let sc=.065+noise17(i,143)*.12,p=i%3===0?pA:pB;p.moveTo(x,y);p.quadraticCurveTo(x-sc*.3,y-sc*.5,x-sc*.65,y-sc);p.moveTo(x,y);p.quadraticCurveTo(x+sc*.25,y-sc*.6,x+sc*.15,y-sc*1.2);}
  g.lineWidth=.035;g.strokeStyle='#b7b88165';g.stroke(pA);g.strokeStyle='#3e593b53';g.stroke(pB);}
 g.restore();yield;
 // Relief lighting and soil variation, blended on the GPU from a per-vertex map.
 let hv=null;const W1=w+1,H1=h+1;
 if(!z.indoor){if(z.world25&&hillNear31(z)){hv=new Float32Array(W1*H1);for(let y=0;y<H1;y++){for(let x=0;x<W1;x++)hv[y*W1+x]=relief31(z,x,y);if((y&7)===7)yield;}}
  const lc=document.createElement('canvas');lc.width=W1;lc.height=H1;const lg=lc.getContext('2d'),li=lg.createImageData(W1,H1),ld=li.data,hc=document.createElement('canvas');hc.width=W1;hc.height=H1;const hg=hc.getContext('2d'),hi=hg.createImageData(W1,H1),hd=hi.data;
  for(let y=0;y<H1;y++)for(let x=0;x<W1;x++){let o=(y*W1+x)*4,l=(vn37((x+ox)/6,(y+oy)/6,11)-.5)*15+(vn37((x+ox)/2.3,(y+oy)/2.3,23)-.5)*7;if(hv){let xl=Math.max(0,x-1),xr=Math.min(w,x+1),yu=Math.max(0,y-1),yd=Math.min(h,y+1),dzdx=(hv[y*W1+xr]-hv[y*W1+xl])/(xr-xl),dzdy=(hv[yd*W1+x]-hv[yu*W1+x])/(yd-yu);l+=clamp(-(dzdx*.7+dzdy*.3)*1.5,-42,42);}
   if(l<0){ld[o]=ld[o+1]=ld[o+2]=0;ld[o+3]=Math.min(150,-l/110*255);}else{ld[o]=ld[o+1]=ld[o+2]=255;ld[o+3]=Math.min(110,l/140*255);}let hu=vn37((x+ox)/9,(y+oy)/9,37)-.5;if(hu>0){hd[o]=255;hd[o+1]=172;hd[o+2]=92;}else{hd[o]=72;hd[o+1]=122;hd[o+2]=190;}hd[o+3]=Math.abs(hu)*44;}
  lg.putImageData(li,0,0);hg.putImageData(hi,0,0);g.imageSmoothingEnabled=true;g.drawImage(lc,-res/2,-res/2,W1*res,H1*res);g.drawImage(hc,-res/2,-res/2,W1*res,H1*res);
  let dark=new Path2D(),lite=new Path2D();for(let y=0;y<h;y++)for(let x=0;x<w;x++){let nn=noise17(x*31+5,y*17+3);if(nn<.78)continue;let rd=grid[y*w+x]===1;for(let k=0;k<(nn>.93?3:1);k++){let px=Math.floor(x*res+noise17(x*5+k,y*9)*res*.9),py=Math.floor(y*res+noise17(x*11,y*3+k)*res*.9);(rd||nn>.9?dark:lite).rect(px,py,1,rd||nn<=.9?1:2);}}
  g.fillStyle='rgba(18,28,14,.2)';g.fill(dark);g.fillStyle='rgba(235,240,200,.1)';g.fill(lite);}
 const out={canvas:c,w,h,res,tw,th,e37:true};Object.defineProperty(out,'data',{configurable:true,enumerable:true,get(){let d=c.getContext('2d').getImageData(0,0,tw,th).data;Object.defineProperty(out,'data',{value:d,writable:true,configurable:true,enumerable:true});return d;}});
 terrainCache22.set(z,out);groundGen45++;/* tells the cached ground layer a waiting cell is ready */while(terrainCache22.size>18)terrainCache22.delete(terrainCache22.keys().next().value);
 if(hv&&!meshCache31.get(z))meshCache31.set(z,{t:out,w,h,verts:hv});
 return out;}
terrain22=function(z){let c=terrainCache22.get(z);if(c){terrainCache22.delete(z);terrainCache22.set(z,c);return c;}let job=terrainJobs38.get(z)||terrainGen38(z),r;while(!(r=job.next()).done);terrainJobs38.delete(z);return r.value;};
// Neighbouring cells never block a frame: a calm placeholder is drawn until their ground is ready.
function placeholder38(z,dx,dy){groundMisses45+=1000;/* the cached ground layer (world/ground.js) repaints until no placeholder is left; x1000 = a whole cell still generating (repainted less often than a missing chunk) */let w=z.width||W25,h=z.height||H25,a=project(dx,dy),b=project(dx+w,dy),c=project(dx+w,dy+h),d=project(dx,dy+h);poly([a,b,c,d],z.world25&&meta25[Object.keys(ZONES).find(k=>ZONES[k]===z)]?.sea?'#4f7f86':'#6d8561');}
const paintOffsetBefore38=paintOffset25;paintOffset25=function(z,dx,dy){if(terrainCache22.has(z))return paintOffsetBefore38(z,dx,dy);placeholder38(z,dx,dy);queue38(z);};
const queued38=new Set();function queue38(z){queued38.add(z);}
function prefetch38(budgetMs){let z=zone();if(!z?.world25)return;let m=meta25[state.zone];if(!m)return;let ids=[];const at=(c,r)=>c>=0&&r>=0&&c<C25&&r<R25?cell25(c,r):null;
 for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)ids.push(at(m.c+dc,m.r+dr));
 let ex=state.x>W25-46?1:state.x<46?-1:0,ey=state.y>H25-34?1:state.y<34?-1:0;if(ex)for(let dr=-1;dr<=1;dr++)ids.push(at(m.c+2*ex,m.r+dr));if(ey)for(let dc=-1;dc<=1;dc++)ids.push(at(m.c+dc,m.r+2*ey));if(ex&&ey)ids.push(at(m.c+2*ex,m.r+2*ey));
 let [ox,oy]=z.worldOffset25,px=ox+state.x,py=oy+state.y,cand=new Set([...queued38]);for(let id of ids){let q=id&&ZONES[id];if(q)cand.add(q);}
 let order=[...cand].filter(q=>!terrainCache22.has(q)&&q.worldOffset25).map(q=>{let [qx,qy]=q.worldOffset25;return [q,Math.hypot(Math.max(qx-px,0,px-qx-W25),Math.max(qy-py,0,py-qy-H25))];}).sort((a,b)=>a[1]-b[1]).map(a=>a[0]);
 let end=performance.now()+budgetMs;for(let q of order){let job=terrainJobs38.get(q);if(!job){job=terrainGen38(q);terrainJobs38.set(q,job);}while(performance.now()<end){let r=job.next();if(r.done){terrainJobs38.delete(q);queued38.delete(q);break;}}if(performance.now()>=end)return;}
 // With ground ready, warm the hill mesh chunks just beyond the view.
 }
// ════ Hill terrain: texture-mapped, smoothly lit and cached in chunks ════
const CH38=8;let chunkLRU38=new Map(),chunkPx38=0,chunkEnv38='',chunkBuilt38=0,chunkFrameT38=-1,chunkZone38='',zoneIds38=new WeakMap(),zoneSeq38=0;
const chunkScale38=()=>Math.min(1.5,size.dpr||1);
function chunkInfo38(z,m){if(m._i38)return m._i38;let {w,h,verts}=m,st=w+1,cw=Math.ceil(w/CH38),chh=Math.ceil(h/CH38),lo=new Float32Array(cw*chh).fill(1e9),hi=new Float32Array(cw*chh).fill(-1e9);
 for(let y=0;y<=h;y++)for(let x=0;x<=w;x++){let v=verts[y*st+x];for(let cy=Math.max(0,Math.floor((y-1)/CH38));cy<=Math.min(chh-1,Math.floor(y/CH38));cy++)for(let cx=Math.max(0,Math.floor((x-1)/CH38));cx<=Math.min(cw-1,Math.floor(x/CH38));cx++){let i=cy*cw+cx;if(v<lo[i])lo[i]=v;if(v>hi[i])hi[i]=v;}}
 return m._i38={cw,chh,lo,hi};}
function vattr38(z,m,x,y,cache){let k=y*(m.w+1)+x;if(cache.has(k))return cache.get(k);let st=m.w+1,V=(a,b)=>m.verts[Math.max(0,Math.min(m.h,b))*st+Math.max(0,Math.min(m.w,a))],hh=V(x,y),hx1=V(x+1,y),hx0=V(x-1,y),hy1=V(x,y+1),hy0=V(x,y-1);
 let dzdx=(hx1-hx0)/((Math.min(m.w,x+1))-(Math.max(0,x-1))||1),dzdy=(hy1-hy0)/((Math.min(m.h,y+1))-(Math.max(0,y-1))||1),light=clamp(-(dzdx*.7+dzdy*.3)*1.4,-46,40),gr=Math.max(Math.abs(hx1-hh),Math.abs(hx0-hh),Math.abs(hy1-hh),Math.abs(hy0-hh));
 let rock=smooth31((gr-3.2)/9)*.9;if(rock>0&&roadAt14(z,x,y))rock*=.12;let strata=(Math.floor(hh/11)%2?-9:6)+((hh%11)<1.3?-12:0),nn=(noise17(x*19,y*23)-.5)*10,v=[92+strata+nn+light,87+strata+nn+light,76+strata+nn+light,rock];/* materials and sun, world/light.js */if(lightLive45)v=lightVertex45(v,dzdx,dzdy,hh,x,y);cache.set(k,v);return v;}
function rgba38(v){return `rgba(${clamp(v[0]|0,0,255)},${clamp(v[1]|0,0,255)},${clamp(v[2]|0,0,255)},${clamp(v[3],0,1).toFixed(3)})`;}
function triPath38(g,S0,S1,S2,grow){let cx=(S0.x+S1.x+S2.x)/3,cy=(S0.y+S1.y+S2.y)/3;g.beginPath();[S0,S1,S2].forEach((p,i)=>{let dx=p.x-cx,dy=p.y-cy,l=Math.hypot(dx,dy)||1,x=p.x+dx/l*grow,y=p.y+dy/l*grow;i?g.lineTo(x,y):g.moveTo(x,y);});g.closePath();}
function triTex38(g,t,S0,S1,S2,u0,v0,u1,v1,u2,v2){let du1=u1-u0,dv1=v1-v0,du2=u2-u0,dv2=v2-v0,det=du1*dv2-du2*dv1;if(!det)return;let sx1=S1.x-S0.x,sy1=S1.y-S0.y,sx2=S2.x-S0.x,sy2=S2.y-S0.y,a=(sx1*dv2-sx2*dv1)/det,c=(sx2*du1-sx1*du2)/det,b=(sy1*dv2-sy2*dv1)/det,d=(sy2*du1-sy1*du2)/det,e=S0.x-a*u0-c*v0,f=S0.y-b*u0-d*v0;
 g.save();triPath38(g,S0,S1,S2,.75);g.clip();g.transform(a,b,c,d,e,f);let ux=Math.max(0,Math.min(u0,u1,u2)-2),vy=Math.max(0,Math.min(v0,v1,v2)-2),uw=Math.min(t.tw-ux,t.res+4),vh=Math.min(t.th-vy,t.res+4);if(uw>0&&vh>0)g.drawImage(t.canvas,ux,vy,uw,vh,ux,vy,uw,vh);g.restore();}
function triShade38(g,S0,S1,S2,A0,A1,A2){if(A0[3]<.015&&A1[3]<.015&&A2[3]<.015)return;let x1=S1.x-S0.x,y1=S1.y-S0.y,x2=S2.x-S0.x,y2=S2.y-S0.y,det=x1*y2-x2*y1;triPath38(g,S0,S1,S2,.75);
 if(Math.abs(det)<1e-6){g.fillStyle=rgba38([0,1,2,3].map(k=>(A0[k]+A1[k]+A2[k])/3));g.fill();return;}
 const gr=k=>{let d1=A1[k]-A0[k],d2=A2[k]-A0[k];return [(d1*y2-d2*y1)/det,(x1*d2-x2*d1)/det];},G=[0,1,2,3].map(gr);let gx=G[3][0]*3+(G[0][0]+G[1][0]+G[2][0])/765,gy=G[3][1]*3+(G[0][1]+G[1][1]+G[2][1])/765,L=Math.hypot(gx,gy);
 if(L<1e-9){g.fillStyle=rgba38([0,1,2,3].map(k=>(A0[k]+A1[k]+A2[k])/3));g.fill();return;}let ux=gx/L,uy=gy/L,cx=(S0.x+S1.x+S2.x)/3,cy=(S0.y+S1.y+S2.y)/3,ts=[S0,S1,S2].map(p=>(p.x-cx)*ux+(p.y-cy)*uy),t0=Math.min(...ts)-.8,t1=Math.max(...ts)+.8,P1={x:cx+ux*t0,y:cy+uy*t0},P2={x:cx+ux*t1,y:cy+uy*t1};
 const at=P=>G.map((gk,k)=>A0[k]+gk[0]*(P.x-S0.x)+gk[1]*(P.y-S0.y));let grd=g.createLinearGradient(P1.x,P1.y,P2.x,P2.y);grd.addColorStop(0,rgba38(at(P1)));grd.addColorStop(1,rgba38(at(P2)));g.fillStyle=grd;g.fill();}
function chunkTiles38(g,z,m,t,cx,cy,quality){let kx=TW*zoom/2,ky=TH*zoom/2,P=(x,y,hh)=>({x:(x-y)*kx,y:(x+y)*ky-hh*zoom}),st=m.w+1,x0=cx*CH38,y0=cy*CH38,x1=Math.min(m.w,x0+CH38),y1=Math.min(m.h,y0+CH38),res=t.res,cache=new Map();
 for(let sum=x0+y0;sum<=x1+y1-2;sum++)for(let y=Math.max(y0,sum-x1+1);y<=Math.min(y1-1,sum-x0);y++){let x=sum-y,i=y*st+x,h0=m.verts[i],h1=m.verts[i+1],h2=m.verts[i+st],h3=m.verts[i+st+1],a=P(x,y,h0),b=P(x+1,y,h1),c=P(x+1,y+1,h3),d=P(x,y+1,h2),grade=Math.max(Math.abs(h1-h0),Math.abs(h2-h0),Math.abs(h3-h1),Math.abs(h3-h2));
  if(grade<.12){g.save();g.transform((b.x-a.x)/res,(b.y-a.y)/res,(d.x-a.x)/res,(d.y-a.y)/res,a.x,a.y);g.drawImage(t.canvas,x*res,y*res,res,res,0,0,res+.2,res+.2);g.restore();continue;}
  if(!quality){let ix=((y*res+(res>>1))*t.tw+x*res+(res>>1))*4,col=`rgb(${t.data[ix]},${t.data[ix+1]},${t.data[ix+2]})`;poly([a,b,c],col,col);poly([a,c,d],col,col);continue;}
  triTex38(g,t,a,b,c,x*res,y*res,(x+1)*res,y*res,(x+1)*res,(y+1)*res);triTex38(g,t,a,c,d,x*res,y*res,(x+1)*res,(y+1)*res,x*res,(y+1)*res);
  let A=vattr38(z,m,x,y,cache),B=vattr38(z,m,x+1,y,cache),C=vattr38(z,m,x+1,y+1,cache),D=vattr38(z,m,x,y+1,cache);triShade38(g,a,b,c,A,B,C);triShade38(g,a,c,d,A,C,D);}}
function buildChunk38(z,m,t,cx,cy,info){let kx=TW*zoom/2,ky=TH*zoom/2,s=chunkScale38(),x0=cx*CH38,y0=cy*CH38,x1=Math.min(m.w,x0+CH38),y1=Math.min(m.h,y0+CH38),i=cy*info.cw+cx,lo=info.lo[i],hi=info.hi[i];
 let minX=Math.floor(((x0-y1)*kx-3)*s)/s,maxX=(x1-y0)*kx+3,minY=Math.floor(((x0+y0)*ky-hi*zoom-3)*s)/s,maxY=(x1+y1)*ky-lo*zoom+3,cw=Math.ceil((maxX-minX)*s),ch=Math.ceil((maxY-minY)*s);if(cw<1||ch<1||cw*ch>9e6)return null;
 let c=document.createElement('canvas');c.width=cw;c.height=ch;let g=c.getContext('2d');g.setTransform(s,0,0,s,-minX*s,-minY*s);g.imageSmoothingEnabled=true;chunkTiles38(g,z,m,t,cx,cy,true);return {c,x:minX,y:minY,w:cw/s,h:ch/s,px:cw*ch};}
var chunkMs45=0; // ms spent building terrain chunks this frame
terrainMesh31=function(z,dx=0,dy=0){if((dx||dy)&&(!terrainCache22.has(z)||!meshCache31.get(z))){placeholder38(z,dx,dy);queue38(z);return;}let m=mesh31(z),t=terrain22(z),info=chunkInfo38(z,m),base=camElevation45(),s=chunkScale38(),env=zoom.toFixed(4)+'|'+s;if(env!==chunkEnv38){chunkLRU38.clear();chunkPx38=0;chunkEnv38=env;}
 if(chunkFrameT38!==frameTime){chunkFrameT38=frameTime;chunkBuilt38=0;chunkMs45=0;}let first=chunkZone38!==state.zone;if(first)chunkZone38=state.zone;let budget=first?12:6;/* up to 6 chunks (~1 ms each) and 5 ms a frame, nearest the camera first, so the blocky stand-in ground is replaced quickly */
 let kx=TW*zoom/2,ky=TH*zoom/2,Ox=size.w/2-((cam.x-dx)-(cam.y-dy))*kx,Oy=size.h*.53-((cam.x-dx)+(cam.y-dy))*ky+base*zoom,dp=size.dpr||1,Oxr=Math.round(Ox*dp)/dp,Oyr=Math.round(Oy*dp)/dp,zid=zoneIds38.get(m)||(zoneIds38.set(m,++zoneSeq38),zoneSeq38);
 let vis=[];for(let cy=0;cy<info.chh;cy++)for(let cx=0;cx<info.cw;cx++){let i=cy*info.cw+cx,X0=cx*CH38,Y0=cy*CH38,X1=Math.min(m.w,X0+CH38),Y1=Math.min(m.h,Y0+CH38),L=(X0-Y1)*kx+Ox,R=(X1-Y0)*kx+Ox,T=(X0+Y0)*ky-info.hi[i]*zoom+Oy,B=(X1+Y1)*ky-info.lo[i]*zoom+Oy;if(R<-4||L>size.w+4||B<-4||T>size.h+4)continue;vis.push([cx,cy]);}
 vis.sort((a,b)=>a[0]+a[1]-b[0]-b[1]);
 /* chunks are lit for the current sun step (sunKey45, world/light.js); until a chunk is re-lit its previous step is drawn (never the blocky stand-in) */
 let sk=sunKey45();if(sk!==sunCur45){sunPrev45=sunCur45;sunCur45=sk;}
 let ccx=cam.x-dx,ccy=cam.y-dy,want=vis.filter(([cx,cy])=>!chunkLRU38.has(zid+'|'+cx+'|'+cy+'|'+sk)).sort((a,b)=>Math.hypot((a[0]+.5)*CH38-ccx,(a[1]+.5)*CH38-ccy)-Math.hypot((b[0]+.5)*CH38-ccx,(b[1]+.5)*CH38-ccy)).slice(0,Math.max(0,budget-chunkBuilt38)),build=new Set(want.map(([cx,cy])=>cx+'|'+cy));
 for(let [cx,cy] of vis){let key=zid+'|'+cx+'|'+cy+'|'+sk,e=chunkLRU38.get(key);
  if(e){chunkLRU38.delete(key);chunkLRU38.set(key,e);}else if(build.has(cx+'|'+cy)&&chunkMs45<5){chunkBuilt38++;let t0=performance.now();e=buildChunk38(z,m,t,cx,cy,info);chunkMs45+=performance.now()-t0;if(e){chunkLRU38.set(key,e);chunkPx38+=e.px;while(chunkPx38>14e6&&chunkLRU38.size>1){let k0=chunkLRU38.keys().next().value,e0=chunkLRU38.get(k0);chunkLRU38.delete(k0);chunkPx38-=e0.px;}}}
  if(!e&&sunPrev45){e=chunkLRU38.get(zid+'|'+cx+'|'+cy+'|'+sunPrev45);if(e)groundMisses45++;}
  if(e)ctx.drawImage(e.c,e.x+Oxr,e.y+Oyr,e.w,e.h);else{groundMisses45++;ctx.save();ctx.translate(Ox,Oy);chunkTiles38(ctx,z,m,t,cx,cy,false);ctx.restore();}}};
var sunCur45='',sunPrev45='';
