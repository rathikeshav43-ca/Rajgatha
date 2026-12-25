// 048: vehicle footprint navigation, exploration memory and gradual health recovery.
const vehicleCache48=new WeakMap(),cartPlanCache48=new Map();
function relocateSigns48(){
 for(const [id,list] of Object.entries(signs27)){const z=ZONES[id],placed=[];
  for(const a of list){let best=null,score=Infinity;
   for(let r=0;r<=9;r+=.5)for(let i=0;i<24;i++){let x=a.x+r*Math.cos(i*Math.PI/12),y=a.y+r*Math.sin(i*Math.PI/12);if(x<3||y<3||x>z.width-3||y>z.height-3||!freeLocal25(z,x,y)||!physicalFree(z,x,y)||placed.some(b=>Math.hypot(b.x-x,b.y-y)<4)||z.trees.some(t=>Math.hypot(t[0]-x,t[1]-y)<1.3))continue;
    let near=false,blocked=false;for(let j=0;j<16;j++){let u=Math.cos(j*Math.PI/8),v=Math.sin(j*Math.PI/8);if(roadAt14(z,x+u*1.9,y+v*1.9))blocked=true;if(roadAt14(z,x+u*3.6,y+v*3.6))near=true;}if(blocked||!near||roadAt14(z,x,y))continue;let k=r;if(k<score){score=k;best=[x,y];}}
   if(best){[a.x,a.y]=best;a.img=signArt27(a.rows);placed.push(a);}
  }signs27[id]=placed;
 }
}
relocateSigns48();
function vehicleNav48(z=zone()){
 let hit=vehicleCache48.get(z);if(hit)return hit;
 let b=nav12(z),ok=new Uint8Array(b.ok),r=2.25; // 5.8m cart, 1.5m/tile; margin for turning and grid cells
 for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){let i=y*b.w+x;if(!ok[i])continue;
  for(let dy=-3;dy<=3&&ok[i];dy++)for(let dx=-3;dx<=3;dx++)if(dx*dx+dy*dy<=r*r+1.5&&(x+dx<0||y+dy<0||x+dx>=b.w||y+dy>=b.h||!b.ok[(y+dy)*b.w+x+dx])){ok[i]=0;break;}
 }
 let id=Object.keys(ZONES).find(k=>ZONES[k]===z);
 for(let [x,y,rr] of [...z.trees.map(t=>[t[0],t[1],2.75]),...(signs27[id]||[]).map(a=>[a.x,a.y,2.65]),...(lifeProps48[id]||[]).filter(a=>a.kind!=='weir48'&&a.kind!=='children48').map(a=>[a.x,a.y,2.25+(a.clearance48||.6)])])for(let iy=Math.max(0,Math.floor(y-rr));iy<Math.min(b.h,Math.ceil(y+rr));iy++)for(let ix=Math.max(0,Math.floor(x-rr));ix<Math.min(b.w,Math.ceil(x+rr));ix++)if(Math.hypot(ix+.5-x,iy+.5-y)<rr)ok[iy*b.w+ix]=0;
 hit={w:b.w,h:b.h,ok};vehicleCache48.set(z,hit);return hit;
}
function cartPlan48(id){if(cartPlanCache48.has(id))return cartPlanCache48.get(id);let z=ZONES[id],c=caravanRoutes12[id];if(!c||!z)return null;
 let n=vehicleNav48(z),pts=[];for(let p of c.points){let [x,y]=point12(n,p),j=nearest12(n,x,y);if(j>=0&&!pts.includes(j))pts.push(j);}
 if(!pts.length){let j=nearest12(n,...z.spawn);if(j>=0)pts.push(j);}
 if(!pts.length){cartPlanCache48.set(id,null);return null;}
 let f=floodAgents12(n,pts[0]);pts=pts.filter(j=>f.d[j]>=0);
 if(pts.length===1){let more=f.q.slice(0,f.end).filter(j=>f.d[j]>=6&&f.d[j]<=22&&roadAt14(z,...point12(n,j)));if(more.length)pts.push(more[Math.floor(more.length/2)]);}
 let q={n,pts,key:c.key};cartPlanCache48.set(id,q);return q;
}
function initCart48(){let q=cartPlan48(state.zone);if(!q)return null;let a=agents12.locals.find(a=>a.id===q.key);if(!a){a=agent12(q.key,'Travelling caravan merchant',q.pts[0],q.n);a.index=0;a.heading42=0;agents12.locals=[a];if(q.pts.length>1){let p=point12(q.n,q.pts[1]);a.heading42=Math.atan2(p[1]-a.y,p[0]-a.x);}}let np=npcPositions[q.key];if(np){np[0]=a.x;np[1]=a.y;}else npcPositions[q.key]=[a.x,a.y];return a;}
// The caravan bullock cart drives its road loop by day through the shared traffic (drive56, platform/56-traffic.js).
function updateCaravan12(dt){let q=cartPlan48(state.zone);if(!q)return;let a=initCart48();if(!a)return;a.moving=false;if(state.minute>=360&&state.minute<1140&&q.pts.length>1){if(!a.path.length){a.index=(a.index+1)%q.pts.length;a.path=pathAgent12(q.n,a,q.pts[a.index]);}drive56(a,dt,1.15,q.n);let np=npcPositions[q.key];np[0]=a.x;np[1]=a.y;}}
const actor48=getActor;getActor=function(id){if(caravanRoutes12[state.zone]?.key===id){let a=initCart48(),b=actor48(id);if(a&&b)return {...b,x:a.x,y:a.y,kind:'bullockCart',height:2.17,heading42:a.heading42,moving:a.moving};return b;}return actor48(id);};
function neighborCart48(o,n){let q=caravanRoutes12[o.id];if(!q||q.key!==n[0])return null;let plan=cartPlan48(o.id);if(!plan)return null;let [x,y]=point12(plan.n,plan.pts[0]);return {id:n[0],name:n[1],raw:n,x:x+o.dx,y:y+o.dy,kind:'bullockCart',height:2.17,heading42:0,img:art21.cart};}
const person48=person;person=function(a,p=false){if(!p&&a.kind==='bullockCart'){drawSprite21(a);return;}return person48(a,p);};
// Reveal a small radius around the actual explored position, not every unlocked province.
const FOG48=8,FC48=Math.ceil(C25*W25/FOG48),FR48=Math.ceil(R25*H25/FOG48);
let fogOwner48=null,fogSet48=new Set(),fogLast48=null,fogVersion48=0,fogCache48={version:-1,svg:''};
function validFog48(v){return Array.isArray(v)?[...new Set(v.filter(i=>Number.isInteger(i)&&i>=0&&i<FC48*FR48))]:[];}
function reveal48(x,y,r=18){let changed=false;for(let cy=Math.max(0,Math.floor((y-r)/FOG48));cy<Math.min(FR48,Math.ceil((y+r)/FOG48));cy++)for(let cx=Math.max(0,Math.floor((x-r)/FOG48));cx<Math.min(FC48,Math.ceil((x+r)/FOG48));cx++)if(Math.hypot((cx+.5)*FOG48-x,(cy+.5)*FOG48-y)<=r+FOG48*.35){let i=cy*FC48+cx;if(!fogSet48.has(i)){fogSet48.add(i);changed=true;}}return changed;}
function ensureFog48(){if(fogOwner48===state)return;fogOwner48=state;fogSet48=new Set(validFog48(state.exploration048));fogLast48=null;if(!Array.isArray(state.exploration048)){for(let id of storyState().visited||[])if(hub25(id))reveal48(...mapPoint25(id),13);}reveal48(...mapPosition25());state.exploration048=[...fogSet48];fogVersion48++;}
function markFog48(){ensureFog48();let p=mapPosition25();if(fogLast48&&Math.hypot(p[0]-fogLast48[0],p[1]-fogLast48[1])<2)return;fogLast48=p;if(reveal48(...p)){state.exploration048=[...fogSet48];fogVersion48++;}}
function seenPoint48(x,y){ensureFog48();return x>=0&&y>=0&&x<FC48*FOG48&&y<FR48*FOG48&&fogSet48.has(Math.floor(y/FOG48)*FC48+Math.floor(x/FOG48));}
function seenHub48(id){return hub25(id)&&seenPoint48(...mapPoint25(id));}
function fogSVG48(){markFog48();if(fogCache48.version===fogVersion48)return fogCache48.svg;let d='';for(let y=0;y<FR48;y++){let x=0;while(x<FC48){if(fogSet48.has(y*FC48+x)){x++;continue;}let a=x;while(x<FC48&&!fogSet48.has(y*FC48+x))x++;d+='M'+a*FOG48+' '+y*FOG48+'h'+(x-a)*FOG48+'v'+FOG48+'h-'+(x-a)*FOG48+'z';}}let svg='<path d="'+d+'" fill="#26362e" pointer-events="none"/>';fogCache48={version:fogVersion48,svg};return svg;}
function maskMini48(sx,sy,w,h){ensureFog48();mini.fillStyle='#26362e';for(let y=Math.floor(sy/FOG48);y<=Math.floor((sy+h)/FOG48);y++)for(let x=Math.floor(sx/FOG48);x<=Math.floor((sx+w)/FOG48);x++){if(x>=0&&x<FC48&&y>=0&&y<FR48&&fogSet48.has(y*FC48+x))continue;let a=clamp((x*FOG48-sx)*170/w,0,170),b=clamp((y*FOG48-sy)*115/h,0,115),c=clamp(((x+1)*FOG48-sx)*170/w,0,170),d=clamp(((y+1)*FOG48-sy)*115/h,0,115);mini.fillRect(a,b,c-a,d-b);}}
const fogValidate48=validate13;validate13=function(raw){let s=fogValidate48(raw);if(Array.isArray(raw.exploration048))s.exploration048=validFog48(raw.exploration048);return s;};
const fogApply48=applyState13;applyState13=function(s){let r=fogApply48(s);markFog48();healQuiet48=0;healPrevious48=state.hp;return r;};
const fogSave48=save;save=function(){markFog48();let r=fogSave48();globalThis.rgSaveFolder?.queue();/* also write the save folder: platform/40-savefolder.js */return r;};
const mapFog48=mapPanel25;mapPanel25=function(){markFog48();let r=mapFog48();let toolbar=$('content').querySelector('.atlastools18'),g=hub25(mapTarget25)?mapTarget25:goal18();if(toolbar&&hub25(g)&&allowed25(g)&&!seenHub48(g)){let b=document.createElement('button');b.textContent=tr47('Follow quest directions');b.onclick=()=>handle('worldTrack25:'+g);toolbar.append(b);if(storyPassAllowed26(g)){let c=document.createElement('button');c.textContent=tr47('Join a story convoy');c.onclick=()=>handle('storyPass26:'+g);toolbar.append(c);}}return r;};
let healQuiet48=0,healPrevious48=100;
function recoverHealth48(dt){if(state.hp<healPrevious48-.001||combat||rt40||battle44||busy||state.hp<=0){healQuiet48=0;}else if(!modal){healQuiet48+=dt;if(healQuiet48>=12&&state.hp<100)state.hp=Math.min(100,state.hp+dt*.20);}healPrevious48=state.hp;}
function kos48(d){let n=d/8,l=lang47(),unit=l==='en'?'kos':l==='mr'?'कोस':'कोस';return (l==='en'?'≈ ': '≈ ')+(n<.1?'<0.1':n<10?n.toFixed(1):Math.round(n))+' '+unit;}
const update48=update;update=function(dt){let r=update48(dt);if(!loading13){markFog48();recoverHealth48(dt);if(!modal)$('hp').style.width=state.hp+'%';}return r;};

// 048: civilian life, collision-aware landmarks and optional cave encounters.
Object.assign(dims42,{horseCart48:[5.8,2.05,2.23],palanquin48:[4.1,1.5,2.4],caveMouth48:[4.0,1.6,2.65],weir48:[2.8,.8,.53],lantern48:[.45,.45,2.15],gather48:[3.1,2.3,1.2]});
const lifeProps48={},social48={},caves48={},civilVehicles48={},wellBlocks48={},natureSolids48=new WeakMap();
function props48(id){return lifeProps48[id]??=[];}
function clearSpot48(id,x,y,r=1.5,road=true){
 let z=ZONES[id];if(!z||x<r+2||y<r+2||x>z.width-r-2||y>z.height-r-2)return false;
 if([...z.buildings,...z.walls,...z.water,...z.fields].some(b=>x+r>b[0]&&x-r<b[0]+b[2]&&y+r>b[1]&&y-r<b[1]+b[3]))return false;
 if(z.trees.some(t=>Math.hypot(t[0]-x,t[1]-y)<r+.7)||z.npcs.some(n=>Math.hypot(n[2]-x,n[3]-y)<r+.7)||z.landmarks.some(a=>Math.hypot(a.x-x,a.y-y)<r+.7)||(signs27[id]||[]).some(a=>Math.hypot(a.x-x,a.y-y)<r+.7)||props48(id).some(a=>Math.hypot(a.x-x,a.y-y)<r+(a.clearance48||1.3)))return false;
 let natural=natureSolids48.get(z);if(!natural){natural=nature21(z).filter(a=>['cart','bullockCart','rock','rocks','well','tent24','cannon28','pots'].includes(a.kind));natureSolids48.set(z,natural);}if(natural.some(a=>Math.hypot(a.x-x,a.y-y)<r+1.2))return false;
 if(road){for(let a=0;a<12;a++){let t=a*Math.PI/6;if(roadAt14(z,x+r*Math.cos(t),y+r*Math.sin(t)))return false;}if(roadAt14(z,x,y))return false;}return true;
}
function findSpot48(id,base,r,lo=2,hi=24){for(let d=lo;d<=hi;d++)for(let t=0;t<24;t++){let x=Math.round(base[0]+Math.cos(t*Math.PI/12)*d)+.5,y=Math.round(base[1]+Math.sin(t*Math.PI/12)*d)+.5;if(clearSpot48(id,x,y,r))return [x,y];}return null;}
function addLifeMark48(id,a){nativeSites[id].push(a);ZONES[id].landmarks.push(a);return a;}
function setupLife48(){
 for(let id of ['pune','surat','agra','golconda','bijapur','rajgad','raireshwar','javli','fort','road']){
  let z=ZONES[id];if(!z)continue;
  let base=z.spawn,p=findSpot48(id,base,2.2,5,34);
  if(p){let council=['rajgad','raireshwar','javli','fort','road'].includes(id),key='social48_'+id;let a={id:key,name:council?'Village elders · council':'Travelling musicians and dancers',x:p[0],y:p[1],type:'social48',kind:'gather48',z:id,council};social48[key]=a;addLifeMark48(id,a);props48(id).push({...a,clearance48:2.4,markerOnly48:true});if(council){let t=findSpot48(id,p,1.8,3,5);if(t){z.trees.push(t);navCache12.delete(z);vehicleCache48.delete(z);}}}
  // Field strips on open land beyond town, not over roads, ponds, buildings or existing crops.
  if(['pune','surat','agra','golconda','bijapur'].includes(id))for(let k=0;k<3;k++){let p=findSpot48(id,[base[0]+12+k*4,base[1]+15],4.6,3,28);if(p){let b=[p[0]-3,p[1]-2.5,6,5];z.fields.push(b);(farm30[id]??=[]).push(b);}}
  // Lanterns outside actual buildings, away from door centres and thoroughfares.
  for(let b of z.buildings.slice(0,24)){let p=[b[0]+.65,b[1]+b[3]+.65];if(clearSpot48(id,...p,.36,false))props48(id).push({x:p[0],y:p[1],kind:'lantern48',height:2.15,heading42:0,clearance48:.45});}
  // A riverbank play scene only where the bank is safely dry. Small weirs only on narrow contiguous water.
  let river=z.water.filter(b=>b[2]<=2&&b[3]<=2);
  for(let b of river.slice(0,80)){let p=findSpot48(id,[b[0],b[1]],1.8,2,5);if(p){props48(id).push({kind:'children48',x:p[0],y:p[1],clearance48:2});break;}}
  for(let b of river){let x=b[0]+.5,y=b[1]+.5;let wet=(u,v)=>z.water.some(t=>u>=t[0]&&u<t[0]+t[2]&&v>=t[1]&&v<t[1]+t[3]);if(wet(x-0.7,y)&&wet(x+.7,y)&&!wet(x,y-1.6)&&!wet(x,y+1.6)){props48(id).push({x,y,kind:'weir48',height:.53,heading42:0,clearance48:1.4});break;}if(wet(x,y-.7)&&wet(x,y+.7)&&!wet(x-1.6,y)&&!wet(x+1.6,y)){props48(id).push({x,y,kind:'weir48',height:.53,heading42:Math.PI/2,clearance48:1.4});break;}}
 }
 // Cave mouths on clear ground around hill settlements; interiors have a traversable winding chamber.
 for(let [outer,kind] of [['raireshwar','bandit'],['javli','wolf'],['torna','bandit'],['rajgad','wolf']]){let z=ZONES[outer],id='cave48_'+outer,p=findSpot48(outer,[z.spawn[0]+20,z.spawn[1]+14],2.4,5,30);if(!p)continue;
  let name=kind==='bandit'?'Rock-cut bandit refuge':'Wild animal den',site=id+'_threat',a={id:'door_'+id,name:'Enter '+name,x:p[0],y:p[1],type:'roomDoor',room:id,kind:'caveMouth48'};
  addLifeMark48(outer,a);props48(outer).push({...a,clearance48:2.5,markerOnly48:true});ROOMS[id]={outer,door:p,name,kind:'cave'};
  let foes=kind==='bandit'?['bandit','chief']:['wolf','wolf'];GROUPS[id]={name,foes,site,coins:kind==='bandit'?12:0,xp:65};
  let threat={id:site,name:kind==='bandit'?'Bandits in the chamber':'Wild animals in the den',x:19,y:9,type:'encounter',group:id,kind:kind==='wolf'?'wolf':'person'};
  let room={name,indoor:true,width:32,height:28,spawn:[16,21],roads:[{x:8,y:6,w:17,h:17}],buildings:[],walls:[[7,5,18,1],[7,6,1,17],[24,6,1,17],[8,22,7,1],[18,22,6,1],[8,15,5,1],[19,15,5,1],[8,6,3,2],[22,6,2,3]],water:[],fields:[],trees:[],furniture:[],npcs:[],landmarks:[{id:'roomExit',name:'Return outside',x:16,y:22,type:'roomExit'},threat]};
  ZONES[id]=room;originals[id]=[];nativeSites[id]=[room.landmarks[0]];extraSites[id]=[threat];caves48[id]=threat;targetImages[site]=actor21(kind==='wolf'?'wolf':'bandit',0,true);
 }
 // Correct flat blue water marker sprites: a real well next to an accessible interaction point.
 for(let [id,z] of Object.entries(ZONES)){if(z.indoor)continue;for(let a of z.landscape10?.features||[]){if(a.role!=='water')continue;/* Phase 2: the model follows the name: tank/pond/pool → open stepped tank, cistern/storage → rock-cut cistern, well → well. */let W,p=null;for(W of waterKind45(a.name)){p=findSpot48(id,[a.x,a.y],W.r,1,W.r>1?9:4);if(p)break;}if(!p)continue;wellBlocks48[a.id]={x:p[0],y:p[1]};props48(id).push({x:p[0],y:p[1],kind:W.kind,height:dims42[W.kind][2],heading42:0,clearance48:W.r+.25});z.buildings.push([p[0]-W.w/2,p[1]-W.d/2,W.w,W.d,'wellBlock48']);navCache12.delete(z);vehicleCache48.delete(z);}}
}
setupLife48();
const house48=house;house=function(b){if(b[4]==='wellBlock48')return;return house48(b);};
const scene48=scene17;scene17=function(z){let s=scene48(z);if(s?.rects)s={...s,rects:s.rects.filter(r=>r.b?.[4]!=='wellBlock48')};return s;};
CAST.child48a={...CAST.villager,kind:'child',cloth:'#d3b985'};CAST.child48b={...CAST.villager,kind:'child',cloth:'#91a5a1'};
const land48=landmark;landmark=function(a){if(a.type==='social48'){drawSprite21({...a,kind:'gather48',heading42:.6});return;}if(a.kind==='caveMouth48'){drawSprite21({...a,heading42:0});return;}if(wellBlocks48[a.id])return;if(['exit','discover','worksite31','fortOp'].includes(a.type)||a.type==='flag'&&/check|riding|training/i.test(a.name||'')){if(a.id===current()?.[2]||dist(a)<2.1){let p=project(a.x,a.y);ellipse(p.x,p.y,6,3,'#c3aa6b88');}return;}if(a.type==='camp'){drawSprite21({...a,kind:'camp',heading42:0});return;}return land48(a);};
const getWater48=getActor;getActor=function(id){let a=getWater48(id);if(a&&wellBlocks48[id])return {...a,kind:'hiddenWell48',height:.1};return a;};
function socialPanel48(a){let status=state.life048?.[a.id]||0;open('<div class="tag">'+(a.council?'Village council':'Village entertainment')+'</div><h1>'+esc(a.name)+'</h1><p>'+(a.council?'The elders discuss the harvest, the road and the needs of passing travellers. They ask for a small contribution of grain to their common store.':'A troupe of musicians and dancers has arrived for an evening gathering. They ask for a ration before their performance.')+'</p>'+(status===2?'<p>Completed. The gathering is grateful for your assistance.</p>':status===0?btn('Offer to help','Accept this optional mission','lifeAccept48:'+a.id,false,true):btn(a.council?'Contribute grain':'Bring a ration','Give 1 '+(a.council?'grain':'ration')+' · earn 30 XP','lifeGive48:'+a.id,count(a.council?'grain':'food')<1,true))+btn('Return','','close'));}
const socialInteract48=interact;interact=function(id){if(globalThis.INTERACT50?.some(f=>f(id)))return;let a=social48[id];if(a&&a.z===state.zone&&!modal){if(dist(a)>2.05){go(id);return;}socialPanel48(a);return;}if(caves48[state.zone]?.id===id){if(adventure().cleared[id]){notify('The cave is clear.');return;}if(dist(caves48[state.zone])>2.05){go(id);return;}startEncounter(state.zone);return;}return socialInteract48(id);};
const lifeHandle48=handle;handle=function(k){let n50=String(k).split(':')[0];if(globalThis.ACT50?.[n50]){ACT50[n50](String(k));return;}let [action,id]=String(k).split(':'),a=social48[id];if(a&&a.z===state.zone&&dist(a)<2.1&&['lifeAccept48','lifeGive48'].includes(action)){let st=state.life048??={};if(action==='lifeAccept48'&&!st[id])st[id]=1;let item=a.council?'grain':'food';if(action==='lifeGive48'&&st[id]===1&&count(item)>0){state.items[item]--;st[id]=2;state.xp+=30;state.coins+=3;log('Helped '+a.name);refresh();}save();socialPanel48(a);return;}return lifeHandle48(k);};
const lifeValidate48=validate13;validate13=function(raw){let s=lifeValidate48(raw);s.life048={};for(let id of Object.keys(social48))if([1,2].includes(raw.life048?.[id]))s.life048[id]=raw.life048[id];return s;};
const lifeSync48=syncSites;syncSites=function(){lifeSync48();for(let [id,a] of Object.entries(caves48)){let z=ZONES[id];z.landmarks=z.landmarks.filter(l=>l.id!==a.id);if(!adventure().cleared[a.id])z.landmarks.push(a);}retireProps45();/* Phase 2: finished-quest props (world/placement.js) */};
// Town horse carts and palanquins: they start on the town's roads away from the gate where Shivaji arrives and from each
// other, drive to road points across town by day (pausing between trips) and share the street through drive56.
const CIVIL48=new Set(['pune','agra','surat','golconda','bijapur','rajgad']);
function roadCells48(z,n,from,lo,hi){let f=floodAgents12(n,from),out=[];for(let k=0;k<f.end;k++){let c=f.q[k];if(f.d[c]>lo&&f.d[c]<hi&&roadAt14(z,c%n.w+.5,Math.floor(c/n.w)+.5))out.push(c);}return out;}
function tickCivilVehicles48(dt){let id=state.zone,z=zone();if(!CIVIL48.has(id)||z.indoor)return;let n=vehicleNav48(z),ls=civilVehicles48[id];
 if(!ls){ls=civilVehicles48[id]=[];let s=nearest12(n,...z.spawn),opts=s<0?[]:roadCells48(z,n,s,8,42);for(let [k,kind] of ['horseCart48','palanquin48'].entries()){let pick=-1;for(let t=0;t<opts.length&&pick<0;t++){let c=opts[(Math.floor(opts.length*(.25+.45*k))+t*7)%opts.length],[x,y]=point12(n,c);if(ls.every(o=>Math.hypot(o.x-x,o.y-y)>7)&&clear56(x,y,kind))pick=c;}if(pick<0)continue;let a=agent12(kind,'',pick,n,kind);a.heading42=0;a.home=pick;ls.push(a);}}
 if(state.minute<360||state.minute>1140){for(let a of ls)a.moving=false;return;}
 for(let a of ls){if(!a.path.length){if((a.rest48=(a.rest48||0)-dt)>0){a.moving=false;continue;}let opts=roadCells48(z,n,nearest12(n,a.x,a.y),6,36);if(!opts.length){a.moving=false;continue;}a.path=pathAgent12(n,a,opts[Math.floor(Math.random()*opts.length)]);a.rest48=1.5+Math.random()*3;}drive56(a,dt,a.kind==='horseCart48'?1.5:.8,n);}}
const lifeUpdate48=update;update=function(dt){let r=lifeUpdate48(dt);if(!modal&&!busy&&!combat&&!battle44)tickCivilVehicles48(dt);return r;};
const meshLife48=meshFirst39;meshFirst39=function(a,F){if(kind42(a)==='hiddenWell48')return true;return meshLife48(a,F);};
const lifeSprites48=sprites21;sprites21=function(z){let out=lifeSprites48(z);if(z!==zone())return out;let id=state.zone;for(let a of props48(id)){if(a.markerOnly48)continue;if(a.kind==='children48'){if(state.minute<380||state.minute>1100)continue;for(let i=0;i<2;i++){let t=frameTime/1200+i*Math.PI,x=a.x+Math.cos(t)*.55,y=a.y+Math.sin(t)*.55;out.push({x,y,kind:'person',height:1.3,id:i?'child48a':'child48b',img:actor21(i?'child48a':'child48b',1,true),moving:true});}}else out.push({...a,img:art21.cart});}
 for(let a of civilVehicles48[id]||[])out.push({...a,id:undefined,height:dims42[a.kind][2],img:art21.cart,move:a.moving});return out;};
const lifeDraw48=drawSprite21;drawSprite21=function(a){if(a.kind==='person'&&/^child48/.test(a.id||'')){person(a);return;}lifeDraw48(a);if(a.kind==='lantern48'&&darkness()>.3){let p=project(a.x,a.y,1.84*Z42),r=18*zoom,g=ctx.createRadialGradient(p.x,p.y,1,p.x,p.y,r);g.addColorStop(0,'#ffc87180');g.addColorStop(1,'#ffc87100');ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);lightAt45(p.x,p.y+18*zoom,75*zoom*(.94+.06*Math.sin(frameTime/110+a.x)),.8);/* light pool in the night light map (world/light.js) */}};

