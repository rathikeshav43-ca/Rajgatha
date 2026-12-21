// Build 024: physical countryside connections; atlas graph remains the fast-travel graph.
// All new settlements/ruins are fictional composites, not surveyed historical routes.
const trails24={}, exits24={}, links24={}, hubExit24={}, originalHubs24=Object.keys(ZONES).filter(k=>!ZONES[k].indoor);
const trailKey24=(a,b)=>[a,b].sort().join('|');
const title24=k=>name14(k);
const oldLocal24=new Set(['fort|road','pune|road']);
const islands24=new Set(['sindhudurg','khanderi','janjira','bombay']);
const ports24=new Set([...islands24,'surat']);
const boatOnly24=(a,b)=>ports24.has(a)&&ports24.has(b)&&(islands24.has(a)||islands24.has(b));
const ferryLink24=(a,b)=>islands24.has(a)!==islands24.has(b)&&!boatOnly24(a,b);
// The atlas distinguishes genuine sea passages from inland roads to a landing.
sea14=boatOnly24;
function maskRoads24(z,mask){z.roadMask14=mask;z.roads=[];for(let y=0;y<z.height;y++)for(let x=0;x<z.width;){if(!mask[y*z.width+x]){x++;continue;}let i=x;while(x<z.width&&mask[y*z.width+x])x++;z.roads.push({x:i,y,w:x-i,h:1});}}
function seed24(i){return ((Math.imul(i+193,1103515245)>>>0)%9973)/9973;}
function makeTrail24(a,b,i){
 const id='trail24_'+i,dist=Math.hypot(STORY_COORDS[a][0]-STORY_COORDS[b][0],STORY_COORDS[a][1]-STORY_COORDS[b][1]),w=Math.min(154,Math.max(82,Math.round(74+dist*1.3))),h=44;
 const hill=[a,b].some(k=>['forest','forestfort','hill','plateau'].includes(ZONES[k].landscape10?.kind)||['torna','rajgad','javli','pratapgad','raigad','sinhagad','purandar','raireshwar','salher','fort','vishalgad'].includes(k));
 const shoreA=islands24.has(a),shoreB=islands24.has(b),river=i%3===0, mid=Math.floor(w*.58), yAt=x=>Math.round(22+6*Math.sin((x/w)*Math.PI*2+i*.65)+2*Math.sin(x/w*Math.PI*4+i*.2))+.5;
 const z={name:title24(a)+' – '+title24(b)+' · '+(hill?'wooded pass':'country road'),width:w,height:h,spawn:[3.5,yAt(3)],roads:[],buildings:[],walls:[],water:[],fields:[],trees:[],landmarks:[],npcs:[],marketTier:1,landscape10:{kind:hill?'forest':'road',palette:hill?'#526e4d':'#77835b',precincts:[]},trail24:true};
 let m=Math.floor(w*(.27+(i%4)*.025)),c=Math.floor(w*(.72+(i%3)*.025)),r=Math.floor(w*(.44+(i%4)*.018)),ym=yAt(m),yc=yAt(c),yr=yAt(r);
 // Structures are placed to either side of the winding road, never on it.
 function house24(x,y,bw,bh,kind,name){z.buildings.push([Math.floor(x),Math.floor(y),bw,bh,kind,name]);}
 house24(m-6,ym-10,5,4,'house','Wayside food stall');house24(m+2,ym-11,5,4,'house','Hamlet dwelling');house24(m+4,ym+6,5,4,'house','Village farmhouse');house24(c-3,yc-10,6,4,'stable','Caravan shelter');house24(c+5,yc+6,5,4,'house','Isolated cottage');
 if(i%4===1)house24(m-10,ym+6,4,3,'house','Potter’s cottage');if(i%4===2)house24(c-10,yc+7,4,3,'house','Cattle shelter');
 z.fields.push([m-8,Math.floor(ym+7),9,4]);
 // A ruined masonry enclosure with an open entrance; short broken wall fragments.
 let rx=r-3,ry=Math.max(3,Math.min(11,Math.floor(yr-13)));z.walls.push([rx,ry,7,1],[rx,ry+1,1,5],[rx+6,ry+1,1,3],[rx+1,ry+5,2,1]);
 // Stream spans the region, with a dry ford/bridge opening along the road.
 if(river){let yy=Math.floor(yAt(mid));z.water.push([mid,1,3,Math.max(1,yy-3)],[mid,yy+4,3,h-yy-5]);z.river21=z.water.slice();}
 if(shoreA||shoreB){let water=shoreA?[0,0,7,h]:[w-7,0,7,h];z.water.push(water);z.river21=[...(z.river21||[]),water];z.landing24={x:shoreA?7.8:w-7.8,y:shoreA?yAt(8):yAt(w-8),boatX:shoreA?4:w-4};}
 // Rocky outcrops form solid boundaries at the shoulders of some mountain passes.
 if(hill){for(let j=0;j<4;j++){let xx=Math.floor(w*(.1+j*.24)),yy=j%2? h-7:3;let rock=[xx,yy,5+(i+j)%3,3+(i+j)%2,'rock24'];if(!z.buildings.some(b=>!(rock[0]+rock[2]<=b[0]||rock[0]>=b[0]+b[2]||rock[1]+rock[3]<=b[1]||rock[1]>=b[1]+b[3]))&&!z.water.some(b=>!(rock[0]+rock[2]<=b[0]||rock[0]>=b[0]+b[2]||rock[1]+rock[3]<=b[1]||rock[1]>=b[1]+b[3]))&&Math.abs(yy+2-yAt(xx))>10)z.walls.push(rock);}}
 let mask=new Uint8Array(w*h);function mark(x,y,radius=1){let ix=Math.floor(x),iy=Math.floor(y);for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){let xx=ix+dx,yy=iy+dy;if(xx>0&&yy>0&&xx<w-1&&yy<h-1&&physicalFree(z,xx+.5,yy+.5))mask[yy*w+xx]=1;}}
 // Flatten the road at a river crossing so the crossing remains continuous.
 const roadY=x=>river&&Math.abs(x-mid-1)<5?yAt(mid):yAt(x);
 for(let x=1;x<w-1;x+=.25)mark(x,roadY(x),1);
 function site(id2,name,x,y,type,more={}){let p=[x,y];if(!physicalFree(z,...p)){let found=null;for(let rr=1;rr<=8&&!found;rr++)for(let dx=-rr;dx<=rr&&!found;dx++)for(let dy=-rr;dy<=rr&&!found;dy++)if(physicalFree(z,x+dx,y+dy))found=[x+dx,y+dy];if(!found)found=z.spawn.slice();p=found;}let o={id:id+'_'+id2,name,x:p[0],y:p[1],type,...more};z.landmarks.push(o);return o;}
 const left=site('west',(shoreA?'Landing for ':'Road to ')+title24(a),shoreA?8.5:2.5,roadY(shoreA?8:2),'exit'),right=site('east',(shoreB?'Landing for ':'Road to ')+title24(b),shoreB?w-8.5:w-2.5,roadY(shoreB?w-9:w-3),'exit');z.spawn=[left.x+2,left.y];
 let hamlet=['Well-side hamlet','Potters’ hamlet','Mango grove hamlet','Cattle hamlet','Field-side hamlet'][i%5];let rest=site('rest','Wayside shelter · checkpoint',c-1,yc-4,'camp'),ruin=site('ruin',hill?'Abandoned hill outpost':'Ruined stone enclosure',rx+4.5,ry+6.5,'trailRuin24'),post=site('post','Road watch post',c+3,yc+3,'trailPost24');
 if(river)site('ford','River crossing',mid+1.5,yAt(mid),'trailFord24');
 function lane(x,y){let yy=roadY(x),n=Math.max(1,Math.ceil(Math.abs(y-yy)*4));for(let j=0;j<=n;j++)mark(x,yy+(y-yy)*j/n,0);}
 for(let o of [rest,ruin,post])lane(o.x,o.y);
 function npc(s,name,x,y,cast){let key=id+'_'+s,p=physicalFree(z,x,y)?[x,y]:[x,roadY(x)];z.npcs.push([key,name,...p,'#9d8260','man']);CAST[key]={...CAST[cast]||CAST.villager};return key;}
 let food=npc('food','Wayside food seller',m-3,ym-4,'merchant'),resident=npc('resident',hamlet+' resident',m+4,ym+4,'villager'),guard=npc('guard','Camp watchman',post.x+.7,post.y+.3,'guard1'),caravan=npc('caravan','Travelling caravan merchant',w*.2,roadY(w*.2),'caravan12');
 npc('sentry','Camp sentry',post.x-1.7,post.y+1.2,'guard1');for(let k of [food,caravan])vendors11[k]={kind:'trade',z:id};for(let n of z.npcs)if(n[0]!==caravan)lane(n[2],n[3]);
 // Woodland clusters and rock-strewn clearings; keep buildings, trails and sites open.
 let reserved=[...z.landmarks.map(o=>[o.x,o.y]),...z.npcs.map(n=>[n[2],n[3]])];for(let j=0;j<(hill?145:85);j++){let x=2+seed24(i*1000+j*11)*(w-4),y=2+seed24(i*2000+j*17+777)*(h-4);if(!physicalFree(z,x,y)||mask[Math.floor(y)*w+Math.floor(x)]||reserved.some(p=>Math.hypot(x-p[0],y-p[1])<2.4)||z.trees.some(p=>Math.hypot(x-p[0],y-p[1])<2.4)||z.fields.some(f=>boxHas(x,y,f)))continue;z.trees.push([x,y]);}
 maskRoads24(z,mask);ZONES[id]=z;originals[id]=z.npcs.slice();nativeSites[id]=z.landmarks.slice();grid11(z,id);
 // Renewable natural resources and independent threat groups have unique saved IDs.
 extraSites[id]=[];function extra(s,name,x,y,type,more){let o=site(s,name,x,y,type,more);z.landmarks.pop();extraSites[id].push(o);return o;}
 let berry=extra('berries','Wild berries',Math.floor(w*.18),roadY(w*.18)+5,'gather',{item:'berries',qty:2}),wood=extra('wood','Fallen timber',Math.floor(w*.65),roadY(w*.65)-6,'gather',{item:'wood',qty:3});
 for(let o of [berry,wood]){o.art=wildArt[o.item];targetImages[o.id]=o.art;renewSites9[o.id]=o.item==='wood'?3:2;}
 let threat=extra('threat',hill?'Wild boar clearing':'Roadside bandits',Math.floor(w*.87),roadY(w*.87)+5,'threat',{group:id+'_danger'});GROUPS[threat.group]={name:threat.name,foes:hill?['boar']:['bandit','bandit'],site:threat.id,coins:hill?0:5,xp:hill?25:35};threat.art=hill?wildArt.boar:actorArt('bandit');targetImages[threat.id]=threat.art;respawn9[threat.id]=hill?5:9;
 trails24[id]={id,a,b,w,h,left,right,rest,ruin,post,food,resident,guard,caravan,river,roadY,shoreA,shoreB,hamlet};links24[trailKey24(a,b)]=id;
 exits24[left.id]={zone:id,to:a};exits24[right.id]={zone:id,to:b};
 // Caravan travels along actual reachable road cells using the established NPC pathfinder.
 let n=nav12(z),pts=[];for(let x of [9,Math.floor(w*.29),Math.floor(w*.49),Math.floor(w*.72),w-8]){let k=nearest12(n,x,roadY(x));if(k>=0)pts.push(k);}caravanRoutes12[id]={key:caravan,points:pts};
}
for(let [i,[a,b]] of ROAD_EDGES14.entries())if(!sea14(a,b)&&!oldLocal24.has(trailKey24(a,b)))makeTrail24(a,b,i);
// Group exits by geographical direction (maximum four land exits; one quay for sea routes).
// Retain the old graph's virtual destination records for fast-travel arrival and atlas compatibility.
for(let id of originalHubs24){let z=ZONES[id],n=nav12(z),root=nearest12(n,...z.spawn),flood=floodAgents12(n,root),groups={};
 let old=(gatesByZone14[id]||[]);for(let g of old){let to=gate14[g.id].to,sea=boatOnly24(id,to)||islands24.has(id),p=STORY_COORDS[id],q=STORY_COORDS[to],dx=q[0]-p[0],dy=q[1]-p[1];let side=sea?'quay':Math.abs(dx)>Math.abs(dy)?dx>0?'east':'west':dy>0?'south':'north';(groups[side]??=[]).push(to);}
 let obsolete=new Set(old.map(g=>g.id));nativeSites[id]=nativeSites[id].filter(o=>!obsolete.has(o.id)&&o.type!=='storyExit'&&o.type!=='exit');z.landmarks=z.landmarks.filter(o=>!obsolete.has(o.id)&&o.type!=='storyExit'&&o.type!=='exit');
 const picks=[];hubExit24[id]={};let landmarkPts=protected10(id,z);
 for(let [side,tos] of Object.entries(groups)){let w=n.w,h=n.h,px=side==='west'?2.5:side==='east'?w-2.5:side==='quay'?3.5:w*.5,py=side==='north'?2.5:side==='south'?h-2.5:h*.5;let best=-1,score=Infinity;
  for(let j of flood.q.slice(0,flood.end)){let [x,y]=point12(n,j);if(picks.some(o=>Math.hypot(x-o.x,y-o.y)<4)||landmarkPts.some(p=>Math.hypot(x-p[0],y-p[1])<1.25))continue;let d=(x-px)**2+(y-py)**2;if(d<score){best=j;score=d;}}
  if(best<0)best=root;let [x,y]=point12(n,best);let o={id:'exit24_'+id+'_'+side,name:side==='quay'?'Coastal landing':(side[0].toUpperCase()+side.slice(1)+' country gate'),x,y,type:'exit'};picks.push(o);nativeSites[id].push(o);z.landmarks.push(o);exits24[o.id]={zone:id,tos,side};for(let to of tos){hubExit24[id][to]=o;let g=old.find(g=>gate14[g.id].to===to);if(g){g.x=x;g.y=y;g.name=o.name+' · '+title24(to);}}
 }
 // Connect actual gates with their nearest existing street using reachable cells; obsolete
 // signposts are removed, and local lanes that serve buildings are preserved.
 let mask=z.roadMask14?.slice()||new Uint8Array(n.ok.length);for(let g of picks){let j=nearest12(n,g.x,g.y),f=floodAgents12(n,j),t=-1;for(let k of f.q.slice(0,f.end))if(mask[k]&&f.d[k]>=3){t=k;break;}if(t<0)t=root;for(let k=t;k>=0;k=f.prev[k]){mask[k]=1;if(k===j)break;}}
 maskRoads24(z,mask);
}
// Direct travel is now reserved for the atlas or genuine boat crossings; land gates enter a trail.
function access24(from,to){if(!state.travelUnlocked)return {ok:false,why:'Complete the early village missions to unlock travel.'};if(!unlockedZones().includes(to))return {ok:false,why:'Opens in a later historical chapter.'};return entry15(to);}
function gatePanel24(id){let g=exits24[id],a=getActor(id);if(!g||!a||state.zone!==g.zone||dist(a)>2.1)return;
 let choices=g.tos||[g.to];open(`<div class="tag">${trails24[g.zone]?'End of country road':'Regional departure point'}</div><h1>${esc(a.name)}</h1><p>${trails24[g.zone]?'The road continues into the settlement. Entry is checked against current political relations.':g.side==='quay'?'Board a boat to reach the coastal road or another island.':'Follow the signposted countryside route. Walk or ride, trade, rest and explore along the way.'}</p>${choices.map(to=>{let x=access24(g.zone,to),trail=trails24[links24[trailKey24(g.zone,to)]];return btn(esc(title24(to)),esc(x.ok?(trail?trail.w+' × '+trail.h+' explorable countryside'+(ferryLink24(g.zone,to)?' · includes a landing':''):g.side==='quay'?'Boat crossing · 1 ration':'Continue along the road'):x.why),'depart24:'+id+':'+to,!x.ok,true);}).join('')}${btn('Stay here','','close')}`);}
function cross24(id,to){let g=exits24[id],a=getActor(id);if(!g||!a||g.zone!==state.zone||dist(a)>2.1||!(g.tos||[g.to]).includes(to)||busy||combat||!access24(g.zone,to).ok)return;if(storyState().journey||adventure().journey){notify('Resume the interrupted map journey first.');return;}
 const from=state.zone,t=trails24[from],key=links24[trailKey24(from,to)];close();
 if(t){let h=hubExit24[to]?.[t.a===to?t.b:t.a],dest=h?[h.x,h.y]:ZONES[to].spawn;enterRegion(to,...dest);if(islands24.has(to)){clockAdd(60);notify('Crossed to '+title24(to)+' by ferry.');}if(!storyState().visited.includes(to))storyState().visited.push(to);save();return;}
 if(sea14(from,to)){storyTravel(to);return;}
 if(key){let t=trails24[key],end=t.a===from?t.left:t.right;enterRegion(key,end.x+(t.a===from?2:-2),end.y);if(islands24.has(from)){clockAdd(60);notify('Reached the mainland landing.');}roadSafeUntil=performance.now()+12000;return;}
 // Junnar road is already an explorable corridor in the base game.
 let h=hubExit24[to]?.[from];enterRegion(to,...(h?[h.x,h.y]:ZONES[to].spawn));if(!storyState().visited.includes(to))storyState().visited.push(to);save();}
// Actual waypoints, optional local discoveries and relief tasks; no compulsory grind.
function trailFlag24(id){return dip15().flags['trail24|'+id]||false;}
function markFlag24(id){dip15().flags['trail24|'+id]=true;}
function local24(id){let t=trails24[state.zone],a=getActor(id);if(!t||!a)return false;if(![t.resident,t.guard,t.ruin.id,t.post.id,state.zone+'_ford'].includes(id))return false;if(modal||busy||combat)return true;if(dist(a)>2.05){go(id);return true;}
 if(id===t.resident){let done=trailFlag24(t.id+'_relief');open(`<div class="tag">Optional roadside encounter</div><h1>${esc(t.hamlet)}</h1><p>${done?'Your help was appreciated. Safe roads and full grain stores make a difference.':'A traveller’s family has run short of provisions. Could you spare a ration before continuing?'}</p>${done?'':btn('Share one ration','One-time relief · +8 XP','relief24:'+id,!count('food'),true)}${btn('Continue travelling','','close')}`);return true;}
 if(id===t.ruin.id){if(!state.discovered.includes(id)){state.discovered.push(id);state.xp+=8;log('Discovered '+a.name+' along '+zone().name);save();refresh();}open(`<div class="tag">Discovered landmark</div><h1>${esc(a.name)}</h1><p>Broken stone walls and an abandoned enclosure mark an earlier occupation of this landscape. This is a fictional heritage site, not a documented named fort. Nothing needs to be collected to advance the story.</p>${btn('Return to the road','','close')}`);return true;}
 open(`<div class="tag">Country road</div><h1>${esc(a.name)}</h1><p>${id.endsWith('_ford')?'The shallow crossing connects the winding route across the stream. Stay on the road to cross safely.':'Travellers shelter here and exchange news. The watchman advises using the main road after dark and keeping provisions for the journey.'}</p>${btn('Return to the road','','close')}`);return true;
}
const interBefore24=interact;interact=function(id){if(exits24[id]){if(modal||busy||combat)return;let a=getActor(id);if(!a)return;if(dist(a)>2.05){go(id);return;}gatePanel24(id);return;}if(local24(id))return;return interBefore24(id);};
const handleBefore24=handle;handle=function(action){let [k,id,to]=String(action).split(':');if(k==='depart24'){cross24(id,to);return;}if(k==='road14'){// No stale shortcut can bypass the physical journey.
 let g=gate14[id],h=g&&hubExit24[g.from]?.[g.to];if(h&&state.zone===g.from&&!modal)go(h.id);else if(h&&state.zone===g.from){close();go(h.id);}return;}
 if(k==='relief24'){let t=trails24[state.zone],a=getActor(id);if(t&&id===t.resident&&a&&dist(a)<=2.1&&!trailFlag24(t.id+'_relief')&&count('food')>0){state.items.food--;state.xp+=8;markFlag24(t.id+'_relief');log('Shared provisions with a roadside household.');save();refresh();close();notify('Traveller assisted · +8 XP');}return;}
 if(k==='trailGo24'){close();go(id);return;}if(k==='trailMap24'){trailPanel24();return;}return handleBefore24(action);};
// Map view while on a country route. No unsupported fast-travel from arbitrary trail IDs.
function trailPanel24(){let t=trails24[state.zone];if(!t||busy||combat)return;let z=zone(),w=t.w,h=t.h,road=Array.from({length:w-2},(_,i)=>[i+1,t.roadY(i+1)]).map(p=>p.join(',')).join(' ');let pts=[t.left,t.right,t.rest,t.ruin,t.post,...z.npcs.filter(n=>[t.food,t.resident].includes(n[0])).map(n=>({id:n[0],name:n[1],x:n[2],y:n[3]}))];open(`<div class="tag">Explorable countryside · route map</div><h1>${esc(title24(t.a))} to ${esc(title24(t.b))}</h1><p>Follow the road to either settlement, or explore ${esc(t.hamlet)}, the ruin and shelter. This is a compressed fictional route within the historical campaign.</p><div class="mapbox"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Country route map"><rect width="${w}" height="${h}" fill="#506f4d"/>${z.water.map(b=>`<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" fill="#5b9eaa"/>`).join('')}${z.trees.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r=".7" fill="#294d39"/>`).join('')}<polyline points="${road}" stroke="#dac18d" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>${z.buildings.map(b=>`<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" rx=".4" fill="#9f6e45"/>`).join('')}${z.walls.map(b=>`<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" fill="#9c9a83"/>`).join('')}${pts.map((p,i)=>`<circle cx="${p.x}" cy="${p.y}" r="1.05" fill="#efd28e" stroke="#273a2b" stroke-width=".3"/><text x="${p.x}" y="${p.y-1.9}" text-anchor="middle" font-size="2.5" fill="#fff5d8" paint-order="stroke" stroke="#304231" stroke-width=".6">${i+1}</text>`).join('')}<circle cx="${state.x}" cy="${state.y}" r="1.2" fill="#fff" stroke="#8a501b" stroke-width=".5"/></svg></div>${pts.map((p,i)=>btn((i+1)+'. '+esc(p.name),i<2?esc(access24(t.id,i===0?t.a:t.b).why):'Local waypoint','trailGo24:'+p.id,false,i<2)).join('')}${btn('Back to exploration','','close')}`);}
const atlasBefore24=atlasPanel18;atlasPanel18=function(){if(trails24[state.zone]){trailPanel24();return;}atlasBefore24();if(!modal||zone().indoor||busy||combat||storyState().journey||adventure().journey)return;let target=ui18.atlas,gate=hubExit24[state.zone]?.[target];if(gate&&access24(state.zone,target).ok&&!boatOnly24(state.zone,target))$('content').querySelector('.atlasdetail18')?.insertAdjacentHTML('afterbegin',btn('Walk / ride the countryside','Locate '+esc(gate.name),'trailGo24:'+gate.id,false,true));};mapPanel=atlasPanel18;
const travelBefore24=storyTravel;storyTravel=function(to){if(trails24[state.zone]){notify('Reach either settlement via its road first, then use fast travel.');trailPanel24();return;}return travelBefore24(to);};
const mountBefore24=mount;mount=function(){if(trails24[state.zone]&&state.horseUnlocked){state.horse=!state.horse;notify(state.horse?'Mounted your waiting horse.':'Dismounted.');refresh();save();return;}return mountBefore24();};
// Small shops sell provisions, caravans offer a wider but limited stock. Existing persistent stock and prices apply.
const goodsBefore24=goods11;goods11=function(id){let t=trails24[state.zone];if(t&&id===t.food)return ['food','grain','tonic'];if(t&&id===t.caravan)return ['food','grain','tonic','arrows','salt','cloth','ironOre'];return goodsBefore24(id);};
const updateBefore24=update;let distance24=0,lastTrail24='';update=function(dt){let old=state.zone,x=state.x,y=state.y;updateBefore24(dt);if(lastTrail24!==state.zone){lastTrail24=state.zone;distance24=0;}if(!trails24[state.zone]||old!==state.zone||modal||busy||combat||!canEncounter()||performance.now()<roadSafeUntil)return;distance24+=Math.hypot(state.x-x,state.y-y);if(distance24>36){distance24=0;if(Math.random()<dangerChance()*.55)showAmbush(randomGroup());}};
// Add cart and pack animal silhouettes travelling alongside the pathfinding merchant.
let caravanTrack24={zone:null,points:[]};
function trackCaravan24(t,a,z){let tr=caravanTrack24,prev=tr.points.at(-1);if(tr.zone!==t.id||!prev||Math.hypot(a.x-prev[0],a.y-prev[1])>8){tr.zone=t.id;tr.points=[];let n=nav12(z),start=nearest12(n,a.x,a.y),f=floodAgents12(n,start);for(let k of [3,2,1]){let j=nearest12(n,a.x-k,a.y);if(j>=0&&f.d[j]>=0){let p=point12(n,j);if(physicalFree(z,...p))tr.points.push(p);}}tr.points.push([a.x,a.y]);}else if(Math.hypot(a.x-prev[0],a.y-prev[1])>.23&&segment16(z,prev[0],prev[1],a.x,a.y)){tr.points.push([a.x,a.y]);if(tr.points.length>45)tr.points.shift();}return tr.points;}
function behindCaravan24(points,d){for(let i=points.length-1;i>0;i--){let a=points[i],b=points[i-1],len=Math.hypot(a[0]-b[0],a[1]-b[1]);if(len>=d&&len>0)return [a[0]+(b[0]-a[0])*d/len,a[1]+(b[1]-a[1])*d/len];d-=len;}return points[0];}
const spritesBefore24=sprites21;sprites21=function(z){let base=spritesBefore24(z),t=trails24[state.zone];if(!t||z!==zone())return base;let a=getActor(t.caravan);if(z.landing24){let l=z.landing24;base.push({x:l.boatX,y:l.y,kind:'boat',height:2.2,boat:true,img:art21.boat});}if(!a)return base;return base;};
// Do not render every obsolete road sign. Keep original quests, saves, checkpoints and political restrictions.

// Distinct stone outcrops and damaged masonry rather than intact generic battlements.
const wallBefore24=wall;wall=function(b){if(!zone().trail24)return wallBefore24(b);let [x,y,w,d]=b;if(b[4]==='rock24'){let h=25+noise17(x*7,y*11)*42;let a=project(x,y,h*.58),c=project(x+w,y,h*.85),e=project(x+w,y+d,h*.42),f=project(x,y+d,h*.7),m=project(x+w*.47,y+d*.45,h);poly([project(x,y),a,m,f,project(x,y+d)],'#626758');poly([project(x+w,y),c,m,e,project(x+w,y+d)],'#7b7f69');poly([a,c,m,f],'#a19e85');poly([f,m,e,project(x+w,y+d),project(x,y+d)],'#787867');return;}let h=9+Math.floor(noise17(x*29,y*19)*19);box(x,y,w,d,h,'#9a9780','#777664','#888572');for(let k=5;k<h;k+=6)line(project(x,y+d+.01,k),project(x+w,y+d+.01,k),'#494d4055',.7);};
const sceneBefore24=scene17;scene17=function(z){let s=sceneBefore24(z);if(z.trail24)for(let r of s.rects)if(r.type==='wall')r.h=r.b[4]==='rock24'?2.5:.85;return s;};
art21.tent24=asset21(240,155,g=>{path21(g,[[8,146],[85,18],[156,18],[232,146]],'#bbaa7d','#6a6046',3);path21(g,[[85,18],[118,146],[8,146]],'#e0d2a7','#83744e',2);path21(g,[[85,18],[156,18],[232,146],[118,146]],'#a9976e','#736145',2);path21(g,[[85,30],[62,146],[105,146]],'#4e4b39');path21(g,[[85,18],[6,147],[0,147]],null,'#735b40',2);path21(g,[[156,18],[232,146],[239,146]],null,'#735b40',2);});
const spritesCamp24=sprites21;sprites21=function(z){let base=spritesCamp24(z),t=trails24[state.zone];if(t&&z===zone()){let x=t.post.x+3,y=t.post.y+1;if(physicalFree(z,x,y))base.push({x,y,kind:'tent24',height:1.65,img:art21.tent24});let u=t.rest.x-2.3,v=t.rest.y+1;if(physicalFree(z,u,v))base.push({x:u,y:v,kind:'pots',height:.75,img:art21.pots});}return base;};

