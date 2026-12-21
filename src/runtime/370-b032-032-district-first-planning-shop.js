// 032: District-first planning. A shop frontage is a building on a continuous street,
// not a billboard scattered over whichever ground happens to be free.
const districts32={};
function planDistrict32(id,z,list,protect,old){
 if(meta25[id].island)return null;
 const [w,h]=oldSizes25[id],blocked=[...old,...z.walls,...z.water,...z.fields];
 const types=list.slice().sort((a,b)=>priority31(a)-priority31(b));
 const pitch=4;
 const near=fortProfiles31[id]?[fortProfiles31[id][0]*.5,fortProfiles31[id][1]+21]:[w*.60,h+12];
 let candidates=[];
 for(let cols of [...new Set([Math.ceil(types.length/2),Math.ceil(types.length/3),Math.ceil(types.length/4)])]){let rows=Math.ceil(types.length/cols),span=cols*pitch+2,depth=rows*6+7;
 for(let y=3;y<H25-depth-3;y+=2)for(let x=3;x<W25-span-3;x+=2){
  if(x+span<w*.5||y+depth<h*.5)continue;
  let rect=[x,y,span,depth];
  if(blocked.some(b=>overlap30(rect,b,.25))||protect.some(p=>boxHas(p[0],p[1],rect)))continue;
  let hs=[reliefLocal31(id,x,y),reliefLocal31(id,x+span,y),reliefLocal31(id,x,y+depth),reliefLocal31(id,x+span,y+depth),reliefLocal31(id,x+span/2,y+depth/2)];
  if(fortProfiles31[id]?(Math.max(...hs)>fortProfiles31[id][2]*.26||Math.max(...hs)-Math.min(...hs)>65):Math.max(...hs)-Math.min(...hs)>16)continue;
  let cells=[],roadHits=0;
  for(let i=0;i<types.length;i++){let row=Math.floor(i/cols),j=i%cols,b=[x+1+j*pitch,y+1+row*6,3,2.5],a=[b[0]+1.5,b[1]+3.7];
   for(let yy=Math.floor(b[1]);yy<b[1]+b[3];yy++)for(let xx=Math.floor(b[0]);xx<b[0]+b[2];xx++)if(roadAt14(z,xx+.5,yy+.5))roadHits++;
   cells.push({b,a,cost:i});
  }
  
  let cost=Math.hypot(x+span/2-near[0],y+depth/2-near[1])+roadHits*.32+(rows-2)*6;
  candidates.push({rect,cells,cost,rows});
 }}
 candidates.sort((a,b)=>a.cost-b.cost);
 return candidates[0]||null;
}
function finishDistrict32(id,z,plan,placed){
 if(!plan||placed.length!==plan.cells.length)return;
 let [x,y,w,h]=plan.rect;districts32[id]={rect:plan.rect,entrance:[x+.5,y+4.5]};
 if(fortProfiles31[id])terracePads32[id]={rect:plan.rect,height:Math.min(fortProfiles31[id][2]*.24,Math.max(reliefLocal31(id,x+w/2,y+h/2),fortProfiles31[id][2]*.18))};
 for(let {b} of placed)for(let yy=Math.floor(b[1]);yy<b[1]+b[3];yy++)for(let xx=Math.floor(b[0]);xx<b[0]+b[2];xx++)z.roadMask14[yy*W25+xx]=0;
 // Full width streets and two connecting alleys. Leave the original regional roads intact.
 for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(yy-y===0||(yy-y<=plan.rows*6&&[4,5,0].includes((yy-y)%6))||yy-y>=h-2||xx===x||xx===x+w-1)mark25(z,xx+.5,yy+.5,0);
 // A compact residential edge makes the commercial quarter part of a settlement.
 const protect=protected10(id,z), additions=[];
 for(let i=0;i<Math.min(5,Math.floor(w/6));i++){
  let b=[x+1+i*6,y+plan.rows*6+1,4,3,'house',i===0?'Merchant residence':i===1?'Goods store':'Artisan household'];
  if(b[1]+b[3]>=H25-2||[...z.buildings,...z.walls,...z.water,...z.fields].some(a=>overlap30(b,a,1))||protect.some(p=>boxHas(p[0],p[1],[b[0]-1,b[1]-1,b[2]+2,b[3]+2])))continue;
  let hs=[reliefLocal31(id,b[0],b[1]),reliefLocal31(id,b[0]+4,b[1]),reliefLocal31(id,b[0],b[1]+3),reliefLocal31(id,b[0]+4,b[1]+3)];if(Math.max(...hs)-Math.min(...hs)>4)continue;
  let road=false;for(let yy=b[1];yy<b[1]+3;yy++)for(let xx=b[0];xx<b[0]+4;xx++)if(roadAt14(z,xx+.5,yy+.5))road=true;if(road){for(let yy=b[1];yy<b[1]+3;yy++)for(let xx=b[0];xx<b[0]+4;xx++)z.roadMask14[yy*W25+xx]=0;}
  additions.push(b);z.buildings.push(b);for(let xx=b[0];xx<b[0]+4;xx++)mark25(z,xx+.5,b[1]-1,0);
 }
 z.trees=z.trees.filter(p=>!boxHas(p[0],p[1],[x-.6,y-.6,w+1.2,h+1.2])&&!additions.some(b=>overlap30(b,[p[0],p[1],.01,.01],1)));
}

for(const [id,list] of Object.entries(marketByCity29)){
 const z=ZONES[id], [w,h]=oldSizes25[id], island=meta25[id].island, protect=protected10(id,z).filter(p=>!list.some(a=>a.x===p[0]&&a.y===p[1]));
 const old= z.buildings.slice(), walls=z.walls, water=z.water, fields=z.fields;
 const mkt=old.find(b=>/market|bazaar/i.test(b[5]||'')); const anchor=mkt?[mkt[0]+mkt[2]/2,mkt[1]+mkt[3]+3]:[w*.7,h*.6];
 let cands=[]; const maxX=island?w:Math.min(W25-3,w+25),maxY=island?h:Math.min(H25-3,h+20);
 // Regular frontage grid: every shop has a physical 2x2 plot, a clear forecourt and a lane.
 for(let y=4;y<maxY-4;y+=4)for(let x=4;x<maxX-4;x+=4){let b=[x,y,2,2],a=[x+1,y+3.25],front=[x-.25,y+2,2.5,2];if(fortProfiles31[id]){let hs=[[x,y],[x+2,y],[x,y+4],[x+2,y+4]].map(p=>reliefLocal31(id,...p));if(Math.max(...hs)-Math.min(...hs)>5)continue;}if([...old,...walls,...water,...fields].some(r=>overlap30(b,r,.8)||overlap30(front,r,.15)))continue;if(protect.some(p=>Math.hypot(p[0]-a[0],p[1]-a[1])<2.3||p[0]>x-1.5&&p[0]<x+3.5&&p[1]>y-1.5&&p[1]<y+3.5))continue;if([ [x+.5,y+.5],[x+1.5,y+1.5],[x+.5,y+1.5],[x+1.5,y+.5]].some(p=>roadAt14(z,...p)))continue;let cost=Math.hypot(a[0]-anchor[0],a[1]-anchor[1])+(x>=w||y>=h?8:0);cands.push({b,a,cost});}
 const plan32=planDistrict32(id,z,list,protect,old);if(plan32)cands=plan32.cells.slice();
 cands.sort((a,b)=>a.cost-b.cost);let initialNav=nav12(z),root=nearest12(initialNav,...z.spawn),initialFlood=floodAgents12(initialNav,root); let placed=[];
 for(let a of list.slice().sort((a,b)=>priority31(a)-priority31(b))){let chosen=null;for(let j=0;j<cands.length;j++){let c=cands[j], [x,y]=c.a,ix=Math.floor(x),iy=Math.floor(y);if(initialFlood.d[iy*initialNav.w+ix]<0||placed.some(p=>overlap30(c.b,p.b,1)||Math.hypot(x-p.a[0],y-p.a[1])<3.2))continue;chosen=c;cands.splice(j,1);break;}if(!chosen){delete marketSites29[a.id];continue;}let {b,a:pt}=chosen;placed.push(chosen);a.x=pt[0];a.y=pt[1];a.plot=b;let building=[...b,'stall30',a.name,a.id];z.buildings.push(building);plots30[a.id]=building;}
 marketByCity29[id]=list.filter(a=>a.plot);z.trees=z.trees.filter(p=>!placed.some(c=>overlap30(c.b,[p[0],p[1],.01,.01],1.1)||Math.hypot(p[0]-c.a[0],p[1]-c.a[1])<1.8));
 navCache12.delete(z);reachable16.delete(z);let n=nav12(z),f=floodAgents12(n,nearest12(n,...z.spawn));
 // Do not sacrifice existing quest access for a new plot. Remove plots if any protected tile loses access.
 const lost=protect.some(p=>{let i=nearest12(initialNav,...p);if(i<0||initialFlood.d[i]<0)return false;let j=nearest12(n,...p);return j<0||f.d[j]<0||Math.hypot(...point12(n,j).map((v,k)=>v-p[k]))>Math.hypot(...point12(initialNav,i).map((v,k)=>v-p[k]))+1.5;});
 if(lost){z.buildings=z.buildings.filter(b=>b[4]!=='stall30');for(let a of marketByCity29[id])delete marketSites29[a.id];marketByCity29[id]=[];navCache12.delete(z);reachable16.delete(z);}else{
 for(let a of marketByCity29[id].slice()){let i=Math.floor(a.y)*n.w+Math.floor(a.x);if(f.d[i]<0){z.buildings=z.buildings.filter(b=>b[6]!==a.id);delete marketSites29[a.id];marketByCity29[id]=marketByCity29[id].filter(v=>v!==a);continue;}if(!plan32){let route=pathAgent12(n,{x:z.spawn[0],y:z.spawn[1]},i);for(let pt of route)mark25(z,...pt,0);}mark25(z,a.x,a.y,1);}
 }
 if(!lost){finishDistrict32(id,z,plan32,placed);if(districts32[id]){navCache12.delete(z);let nn=nav12(z),entry=nearest12(nn,...districts32[id].entrance);for(let pt of pathAgent12(nn,{x:z.spawn[0],y:z.spawn[1]},entry))mark25(z,...pt,1);}}
 navCache12.delete(z);reachable16.delete(z);terrainCache22.delete(z);
 // Existing farms are animated on their actual footprint; reserve a farm worker route nearby.
 farm30[id]=z.fields.filter(b=>b[2]>=3&&b[3]>=2);
 if(hillForts28.has(id)||['sindhudurg','khanderi','janjira'].includes(id)){
 let gate=id==='fort'?{x:23,y:12,len:4}:{x:44,y:13,len:5};if(z.walls.some(b=>b[0]===gate.x&&b[1]+b[3]===gate.y))gates30[id]=gate;
 // Phase 2: up to three guns, all on the inner face of the fort walls facing outward (world/placement.js).
 let arr=extraMilitary28[id]??=[];arr.push(...wallGuns45(z,id,3-arr.filter(a=>a.kind==='cannon28').length,arr));void protect;
 }
}
const houseBefore30=house;house=function(b){if(b[4]!=='stall30')return houseBefore30(b);let [x,y,w,d,k,name,id]=b,a=marketSites29[id],kind=a?.kind||'food',opened=a&&shopOpen29(a.z,kind),h=kind==='guild'?53:['smith','wood','naval'].includes(kind)?38:44,roof=kind==='guild'?14:10,wood='#69513c',wallTone='#bfaa85',pal=['#995c3e','#86714a','#a16d47','#72795a'];let tone=pal[Object.keys(SHOPS29).indexOf(kind)%pal.length];
 // Solid rear and side walls, raised plinth, open storefront, roof with overhanging eaves.
 box(x,y,w,d,4,'#aa9878','#766d5b','#8a7962');box(x,y,w,.22,h,wallTone,'#a38a6d','#89745c');box(x,y,.22,d,h,wallTone,'#a38a6d','#89745c');box(x+w-.22,y,.22,d,h,wallTone,'#a38a6d','#89745c');
 for(let xx of [x+.12,x+w-.28])box(xx,y+d-.28,.16,.18,h,wood,wood,'#49392d');
 if(opened){box(x+.24,y+d-.74,w-.48,.53,15,'#b58d59','#795a3c','#926b41');let q=project(x+.28,y+d-.18,14),r=project(x+w-.28,y+d-.18,14),t=project(x+.28,y+d-.18,36);ctx.save();ctx.transform((r.x-q.x)/184,(r.y-q.y)/184,(q.x-t.x)/32,(q.y-t.y)/32,t.x,t.y);ctx.drawImage(art29[kind],38,116,184,32,0,0,184,32);ctx.restore();}else{let p=[project(x+.2,y+d-.12,4),project(x+w-.2,y+d-.12,4),project(x+w-.2,y+d-.12,h-4),project(x+.2,y+d-.12,h-4)];poly(p,'#79694f','#4f493a');for(let j=1;j<5;j++)line(project(x+.2,y+d-.12,4+j*6),project(x+w-.2,y+d-.12,4+j*6),'#51483a',.8);}
 let a0=project(x-.22,y-.22,h),a1=project(x+w+.22,y-.22,h),a2=project(x+w+.22,y+d+.26,h),a3=project(x-.22,y+d+.26,h),r0=project(x-.22,y+d/2,h+roof),r1=project(x+w+.22,y+d/2,h+roof);poly([a0,a1,r1,r0],tone,'#514836');poly([r0,r1,a2,a3],tone,'#514836');for(let i=0;i<=w;i+=.32)line(project(x+i,y+d/2,h+roof),project(x+i,y+d+.25,h),'#493f333f',.7);poly([a1,a2,r1],'#8d7454','#5f4d3c');line(a3,a2,'#483e30',2);
 let p=project(x+w/2,y+d+.12,h-5);if(Math.hypot(state.x-(x+w/2),state.y-(y+d))<7){ctx.font=`${Math.max(8,9*zoom)}px system-ui`;ctx.textAlign='center';ctx.fillStyle='#f5dfb0';ctx.fillText(opened?name:'Closed · '+name,p.x,p.y-2);}
};
// A vendor stands in front of the stall, not in its roof sprite.
const landmarkBefore30=landmark;landmark=function(a){if(a.type!=='bazaar29')return landmarkBefore30(a);person({id:({medicine:'healer',potter:'villager',cloth:'widow',tailor:'villager',smith:'smith',wood:'villager',stable:'stable',scribe:'scribe',guild:'scribe'})[a.kind]||'merchant',x:a.x,y:a.y,name:a.name});};
// Physical contours: project characters, roads and architecture on the same height surface.
const projection30=project;function elevation30(z,x,y){return height28(z,x,y)*5.5;}
// Camera height: averaged over ±0.8 tiles and eased over ~0.3 s, so stairs and terraces no longer jerk the screen.
const camElev45={v:null,t:0,zone:null};
function camElevation45(){let z=zone(),s=0;for(let [dx,dy] of [[0,0],[.8,0],[-.8,0],[0,.8],[0,-.8]])s+=elevation30(z,cam.x+dx,cam.y+dy);let target=s/5;
 if(camElev45.v===null||camElev45.zone!==state.zone||Math.abs(target-camElev45.v)>120){camElev45.v=target;camElev45.zone=state.zone;camElev45.t=frameTime;return target;}
 if(frameTime!==camElev45.t){let dt=clamp((frameTime-camElev45.t)/1000,0,.1);camElev45.t=frameTime;camElev45.v+=(target-camElev45.v)*(1-Math.exp(-dt*3.5));}return camElev45.v;}
project=function(x,y,z=0){return projection30(x,y,z+elevation30(zone(),x,y)-camElevation45());};
const unprojectBefore30=unproject;unproject=function(px,py){let a=unprojectBefore30(px,py);for(let i=0;i<8;i++){let delta=elevation30(zone(),a.x,a.y)-camElevation45();a=unprojectBefore30(px,py+delta*zoom);}return a;};
const terrainBefore30=paintTerrain22;paintTerrain22=function(z){if(!hillForts28.has(state.zone))return terrainBefore30(z);let t=terrain22(z),res=t.res;let r=Math.ceil(Math.max(size.w/TW,size.h/TH)/zoom)+8, x0=Math.max(0,Math.floor((cam.x-r)/3)*3),y0=Math.max(0,Math.floor((cam.y-r)/3)*3);for(let y=y0;y<Math.min(t.h,cam.y+r);y+=3)for(let x=x0;x<Math.min(t.w,cam.x+r);x+=3){let w=Math.min(3,t.w-x),h=Math.min(3,t.h-y),a=project(x,y),b=project(x+w,y),c=project(x,y+h);if(Math.max(a.x,b.x,c.x)<-100||Math.min(a.x,b.x,c.x)>size.w+100||Math.max(a.y,b.y,c.y)<-100||Math.min(a.y,b.y,c.y)>size.h+100)continue;ctx.save();ctx.transform((b.x-a.x)/w/res,(b.y-a.y)/w/res,(c.x-a.x)/h/res,(c.y-a.y)/h/res,a.x,a.y);ctx.drawImage(t.canvas,x*res,y*res,w*res,h*res,0,0,w*res+.8,h*res+.8);ctx.restore();}};
// Stair approach and gate lintel; the central passage stays walkable.
function gateArt30(g){let {x,y,len}=g;for(let i=0;i<5;i++){let a=x+1+i*.65;flat(a,y+.25,.58,len-.5,i%2?'#8c8774':'#a29b83','#6f7062');}for(let yy of [y-.65,y+len-.35]){box(x-.55,yy,2,1,70,'#a59a81','#716d5c','#807965');for(let j=0;j<3;j++)box(x-.45+j*.6,yy,.34,.9,78,'#b0a58a','#77715f','#847b66');}let a=project(x-.55,y,60),b=project(x-.55,y+len,60),c=project(x-.55,y+len,76),d=project(x-.55,y,76);poly([a,b,c,d],'#8e8570','#615c4d');let p=project(x+.1,y+len/2,82);ctx.font=`bold ${11*zoom}px Georgia`;ctx.textAlign='center';ctx.fillStyle='#f5d89a';ctx.fillText('MAHA DARWAZA',p.x,p.y);}
// Crops have four observable growth phases; game days, not wall time, advance them.
function season30(at=state.days){let day=(Math.max(1,at)-1)%120;return {name:day<30?'Sowing':day<60?'Monsoon growth':day<90?'Ripening':'Harvest / fallow',stage:Math.floor(day/30),growth:(day%30)/30};}
function crops30(z){let ss=season30();for(let b of farm30[state.zone]||[]){if(Math.abs(b[0]+b[2]/2-cam.x)>30||Math.abs(b[1]+b[3]/2-cam.y)>30)continue;for(let y=b[1]+.45;y<b[1]+b[3]-.2;y+=.8)for(let x=b[0]+.45;x<b[0]+b[2]-.2;x+=.8){if(!freeLocal25(z,x,y)||roadAt14(z,x,y))continue;let p=project(x,y),h=(ss.stage===0?3+ss.growth*5:ss.stage===1?8+ss.growth*11:ss.stage===2?19:Math.max(2,14*(1-ss.growth)))*zoom,green=ss.stage===2?'#b9a05c':ss.stage===3?'#a48b55':'#789d4d';line(p,{x:p.x,y:p.y-h},green,1.3);if(h>5){line({x:p.x,y:p.y-h*.4},{x:p.x-3*zoom,y:p.y-h*.7},green,1.1);line({x:p.x,y:p.y-h*.5},{x:p.x+3*zoom,y:p.y-h*.83},green,1.1);}if(ss.stage===2)ellipse(p.x,p.y-h,2,3,'#dcc17a');}}}
const paintBefore30=paintTerrain22;paintTerrain22=function(z){paintBefore30(z);crops30(z);};
// Civilian routines use the same walkability graph as escorts and follow actual streets.
let civilianZone30='',civilians30=[],civilianClock30=0;
function resetCivilians30(){civilianZone30=state.zone;civilians30=[];let z=zone(),list=marketByCity29[state.zone]||[];if(!list.length||z.indoor)return;let n=nav12(z),start=nearest12(n,...z.spawn),f=floodAgents12(n,start),allowed=Uint8Array.from(f.d,v=>v>=0?1:0),homes=z.buildings.filter(b=>b[4]==='house'||b[4]==='stable');for(let i=0;i<Math.min(12,4+cityBase29(state.zone)*3);i++){let b=homes[i%Math.max(1,homes.length)],m=list[i%list.length],field=(farm30[state.zone]||[])[i%Math.max(1,(farm30[state.zone]||[]).length)],home=nearest12(n,b?b[0]+b[2]/2:z.spawn[0],b?b[1]+b[3]+1:z.spawn[1],allowed),work=nearest12(n,i%3===0&&field?field[0]+field[2]/2:m.x,i%3===0&&field?field[1]+field[3]/2:m.y,allowed);if(home<0||work<0)continue;let pt=point12(n,home),a={id:i%3===0?'farmer':i%3===1?'villager':'merchant',name:i%3===0?'Cultivator':'Resident',x:pt[0],y:pt[1],home,work,path:[],target:-1,moving:false,phase:i};civilians30.push(a);}}
function tickCivilians30(dt){if(civilianZone30!==state.zone)resetCivilians30();if(modal||!civilians30.length)return;let n=nav12(),day=state.minute;for(let a of civilians30){let goal=day>=360+a.phase*10&&day<1080+a.phase*8?a.work:a.home;if(a.target!==goal){a.target=goal;a.path=pathAgent12(n,a,goal)||[];}a.moving=false;if(a.path.length){let [x,y]=a.path[0],d=Math.hypot(x-a.x,y-a.y),step=dt*1.5;if(d<=step){a.x=x;a.y=y;a.path.shift();}else{a.x+=(x-a.x)*step/d;a.y+=(y-a.y)*step/d;}a.moving=true;}else if(goal===a.work&&a.id==='farmer'){a.moving=true;}}}
const armyVisualBefore30=armyVisual9;armyVisual9=function(){return [...armyVisualBefore30(),...civilians30];};
const spritesBefore30=sprites21;sprites21=function(z){return spritesBefore30(z);};
const nearObjectsBefore30=nearObjects25;nearObjects25=function(z){let a=nearObjectsBefore30(z),g=gates30[state.zone];return a;};
// Sprint accelerates after holding movement, with Shift as an immediate override.
let held30=0,sprinting30=false;const updateBefore30=update;update=function(dt){let moving=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].some(k=>keys.has(k))||Math.hypot(joy.x,joy.y)>.85;held30=!modal&&moving&&!state.horse?held30+dt:0;sprinting30=!modal&&!state.horse&&state.stamina>18&&moving&&(held30>.65||keys.has('shift'));updateBefore30(dt);tickCivilians30(dt);if(!modal){if(sprinting30&&!nearActor())$('hint').textContent='Running · release to walk';let sz=oldSizes25[state.zone];if(active()==='travel:'+state.zone&&sz&&(state.x>=sz[0]||state.y>=sz[1]))$('hint').textContent='Arrival pending · follow the road into the settlement';}};
// Select actual objective first; otherwise show choices for overlapping interactables.
function candidates30(){return [...zone().npcs.map(n=>getActor(n[0])),...zone().landmarks.map(n=>getActor(n.id))].filter(a=>a&&dist(a)<1.9&&(!['dummy','target'].includes(a.type)||practiceActive41())&&!(a.type==='herbs'&&state.gathered.includes(a.id))&&segment16(zone(),state.x,state.y,a.x,a.y)).sort((a,b)=>dist(a)-dist(b));}
nearActor=function(){let all=candidates30(),id=current()?.[2],t=taskNow();return all.find(a=>a.id===id)||all.find(a=>t&&a.id==='door_'+t.room)||(viewMode==='first'&&all.find(a=>a.id===fp17.aim?.id))||all[0];};
function interactSelect30(){if(modal)return;let all=candidates30(),a=nearActor();if(!a){notify('Move closer to a person or object.');return;}if(all.length===1||a.id===current()?.[2]||a.id==='door_'+taskNow()?.room){interact(a.id);return;}open(`<div class="tag">Nearby interactions</div><h1>Who or what?</h1>${all.map(a=>btn(a.name,a.type==='npc'?'Speak':'Inspect / use','select30:'+a.id)).join('')}`);}
addEventListener('keydown',e=>{if(String(e.key||'').toLowerCase()==='e'&&!e.repeat&&!modal&&!e.target?.matches?.('input,textarea,select,[contenteditable]')){e.preventDefault();e.stopImmediatePropagation();interactSelect30();}},true);$('interact').onclick=interactSelect30;
for(let q of QUESTS)for(let st of q.steps)if(st[0].startsWith('travel:'))st[1]=st[1].replace(/ by road or world map/,'')+' · reach the settlement centre';
// Distinct coronation dialogue, even on mission/report screen.
const reportBefore30=dialogue;dialogue=function(a,text,actions){let c=storyNow(),office=c?.ministers?.find(m=>a.id.endsWith('_'+m[0]));if(office&&council27[office[0]])text=council27[office[0]][0]+' '+council27[office[0]][1];if(c?.id==='legacy'&&a.id.endsWith('_mentor')&&String(text).includes('playable reign'))text='Father, I will remember that a kingdom rests on its people and its institutions.';return reportBefore30(a,text,actions);};
function localSummary30(){let done=Object.values(localState().work).filter(w=>w.done);return rrow('Local responsibilities completed',done.length)+rrow('Of which delegated (recorded since build 030)',done.filter(w=>w.delegated).length)+rrow('Fort operations completed',Object.values(localState().battles).filter(w=>w.done||w.won||w.complete).length);}
// Product illustrations are offline vector art, showing actual object types and materials.
function itemPicture30(k){let a=GOODS29[k],kind=a[3],gold=['goldStock','goldPendant','gemRing','brassVessel','brocade','royalPagri'].includes(k),col=gold?'#d7ae58':k==='silk'||k==='silkAngarkha'?'#a34d69':k==='indigo'||k==='dyedCotton'?'#597baf':'#c9ad80',art='';
 if(/Ring|Pendant/.test(k))art=`<circle cx="48" cy="52" r="23" fill="none" stroke="${gold?'#e8c56a':'#d9ded9'}" stroke-width="8"/><path d="M36 30 48 14 60 30 48 43Z" fill="${k==='gemRing'?'#4caea3':'#edcf85'}" stroke="#fff1ba"/>`;
 else if(k==='damasceneBlade')art='<path d="M20 74 Q58 65 78 15 Q81 62 31 82Z" fill="#cbd1cf" stroke="#73817e"/><path d="M15 69 40 88 M23 80 11 91" stroke="#c5a158" stroke-width="6"/>';
 else if(kind==='tailor'){art=/pagri/i.test(k)?`<ellipse cx="48" cy="52" rx="34" ry="22" fill="${col}"/><path d="M16 55Q40 25 70 36M22 67Q48 38 80 49M30 72Q55 49 80 62" stroke="#e8d5a1" stroke-width="4" fill="none"/>`:`<path d="M32 15 15 35 24 49 32 40 30 81 65 81 64 40 73 49 82 35 64 15 50 24Z" fill="${col}" stroke="#e5d0a1" stroke-width="2"/><path d="M48 24 39 80 M31 54 66 54" stroke="#f3d59a" stroke-width="3"/>`;}
 else if(['cloth','dye','naval','basket'].includes(kind))art=`<path d="M15 27 65 18 82 40 31 50Z M15 39 65 30 82 52 31 62Z M15 51 65 42 82 64 31 74Z" fill="${col}" stroke="#755b42" stroke-width="2"/><path d="M31 50 31 74 M42 48 42 71 M54 45 54 68" stroke="#e6cda1" stroke-width="2"/>`;
 else if(['potter','perfume','medicine','oil'].includes(kind)||/Vessel|lamp/.test(k))art=`<path d="M38 17H58L57 31Q81 49 71 74Q48 91 25 74Q15 49 39 31Z" fill="${col}" stroke="#e8c691" stroke-width="2"/><ellipse cx="48" cy="18" rx="12" ry="4" fill="#594536"/><path d="M25 54Q48 65 71 54M25 64Q48 75 71 64" stroke="#8b694a" fill="none" stroke-width="3"/>`;
 else if(kind==='scribe')art='<path d="M18 20 67 15 79 27 79 79 30 85 18 72Z" fill="#b89462" stroke="#e5cd9d"/><path d="M28 25 68 22 68 75 28 79Z" fill="#e9d8ae"/><path d="M35 36 60 34 M35 46 60 44 M35 56 60 54 M35 66 55 64" stroke="#786447" stroke-width="2"/>';
 else if(['food','spice','fish','stable'].includes(kind))art=`<path d="M24 40Q20 28 37 19H59Q76 28 72 40L83 74Q48 89 13 74Z" fill="#a98b5e" stroke="#e0c18a"/><ellipse cx="48" cy="36" rx="25" ry="14" fill="${k==='turmeric'?'#db9d3c':k==='pepper'?'#4a4037':'#d8c397'}"/>${Array.from({length:12},(_,i)=>`<ellipse cx="${30+(i%4)*12}" cy="${28+Math.floor(i/4)*7}" rx="3" ry="2" fill="#8d7350"/>`).join('')}`;
 else if(kind==='leather')art='<path d="M20 16Q45 10 47 37L39 82Q20 91 15 69Z M55 16Q80 10 82 37L74 82Q55 91 50 69Z" fill="#9d6747" stroke="#d3ac7c" stroke-width="2"/><path d="M17 44 44 49 M52 44 79 49" stroke="#543b2a" stroke-width="6"/>';
 else if(k==='uncutGem')art='<path d="M18 35 40 13 72 22 83 49 53 82 19 65Z" fill="#58a796" stroke="#a5e1cd" stroke-width="3"/><path d="M40 13 45 52 83 49 M19 65 45 52 53 82" fill="none" stroke="#2d6d69" stroke-width="3"/>';
 else art=`<path d="M16 40 53 20 82 36 45 58Z M16 40V68L45 84V58 M45 58 82 36V62L45 84Z" fill="${col}" stroke="#735e44" stroke-width="2"/>`;
 return `<svg class="itempic30" viewBox="0 0 96 96" role="img" aria-label="Illustration of ${esc(a[0])}"><rect x="1" y="1" width="94" height="94" rx="10" fill="#26362e" stroke="#a38b60"/>${art}</svg>`;}
// Wear warnings and repair options at any actual steel workshop.
const smithNearBefore30=smithNear12;smithNear12=function(id){let a=marketSites29[id];return a&&a.kind==='smith'&&nearMarket29(id)||smithNearBefore30(id);};
const marketShopBefore30=marketShop29;marketShop29=function(id,tab){marketShopBefore30(id,tab);if(modal&&marketSites29[id]?.kind==='smith')$('content').insertAdjacentHTML('beforeend',btn('Repair equipment','Restore worn weapons and armour','repairMarket30:'+id,false,true));};
const handleBefore30=handle;handle=function(action){let [k,id]=String(action).split(':');if(k==='select30'){close();interact(id);return;}if(k==='repairMarket30'&&smithNear12(id)){tradeId=id;open(`<div class="tag">Blacksmith · repair</div><h1>Restore equipment</h1>${Object.keys(GEAR8).filter(k=>count(k)&&condition12(k)<100).map(k=>btn(ITEMS[k][0],Math.round(condition12(k))+'% → 100% · '+repairCost12(k)+' coins','repair30:'+k,state.coins<repairCost12(k)+reliefReserve12())).join('')||'<p>All equipment is in good condition.</p>'}${btn('Back','','bazTab29:'+id+':buy')}`);return;}if(k==='repair30'&&smithNear12(tradeId)&&count(id)&&GEAR8[id]&&condition12(id)<100&&state.coins>=repairCost12(id)+reliefReserve12()){state.coins-=repairCost12(id);living12().wear[id]=100;save();refresh();handle('repairMarket30:'+tradeId);return;}if(k==='repairGuide30'){close();let id=marketByCity29[state.zone]?.find(a=>a.kind==='smith'&&shopOpen29(a.z,a.kind))?.id||zone().npcs.find(n=>n[0]==='smith'||vendors11[n[0]]?.kind==='smith')?.[0];if(id)go(id);else{notify('No blacksmith here. Visit a larger settlement.');directory29('hubs');}return;}return handleBefore30(action);};
const wearButton30=document.createElement('button');wearButton30.hidden=true;wearButton30.id='wear30';readiness26.append(wearButton30);wearButton30.onclick=()=>{if(!modal)handle('repairGuide30');};const readinessBefore30=readinessRefresh26;readinessRefresh26=function(){readinessBefore30();let worn=Object.values(syncGear8().slots).filter(k=>k&&condition12(k)<70);wearButton30.hidden=!worn.length;if(worn.length){readiness26.hidden=false;wearButton30.textContent='⚒ Repair gear · '+Math.round(Math.min(...worn.map(condition12)))+'% condition';}};
const style30=document.createElement('style');style30.textContent='.itemrow30{gap:12px;align-items:center}.itemrow30>div{flex:1}.itempic30{width:72px;height:72px;flex:none}.itemrow30 button{flex:none}.itemrow30 small{line-height:1.6}@media(max-width:700px){.itempic30{width:56px;height:56px}.itemrow30{gap:7px}}';document.head.append(style30);

// Seasonal output affects the availability of locally produced agricultural goods.
const capBefore30=cap29;cap29=function(z,k){let n=capBefore30(z,k);if(native29(z,k)&&['millet','rice','rawCotton','jaggery','horseFeed','oil'].includes(k)){let stage=season30().stage;n=Math.max(2,Math.round(n*[.7,.85,1,1.35][stage]));}return n;};
const toolsBefore30=toolsRefresh;toolsRefresh=function(){toolsBefore30();let el=$('worldReadout');if(sprinting30)el.textContent=el.textContent.replace('On foot','Running');el.textContent+=' · '+season30().name;};
// Each shop has a distinct display: cloth rolls, pots, baskets, jewellery, timber or grain sacks.
for(const [k,c] of Object.entries(art29)){let g=c.getContext('2d');g.save();g.lineWidth=2;g.strokeStyle='#664b32';g.fillStyle='#bc9462';g.fillRect(38,117,184,31);for(let i=0;i<5;i++){let x=50+i*36,y=137;if(['tailor','cloth','dye','naval'].includes(k)){g.save();g.translate(x,y);g.rotate(-.13);g.fillStyle=['#a45d48','#c7b27f','#567d79','#ad8059','#645d89'][i];g.fillRect(-13,-22,23,19);g.strokeRect(-13,-22,23,19);g.fillStyle='#d7c095';g.fillRect(-10,-20,3,15);g.restore();}else if(['potter','oil','medicine','perfume','metal'].includes(k)){g.fillStyle=k==='metal'?'#c2a365':['#9e5d41','#ba8356','#8c7765'][i%3];g.beginPath();g.ellipse(x,y-12,10,13,0,0,Math.PI*2);g.fill();g.stroke();g.fillRect(x-6,y-25,12,4);}else if(k==='jewel'){g.fillStyle='#522f36';g.fillRect(x-13,y-20,26,19);g.strokeStyle='#e1bb6b';g.beginPath();g.arc(x,y-10,6,0,7);g.stroke();g.fillStyle='#e0c270';g.fillRect(x-3,y-18,6,5);g.strokeStyle='#664b32';}else if(k==='wood'||k==='smith'){g.fillStyle=k==='wood'?'#8b623d':'#8b9690';g.fillRect(x-12,y-19,25,6);g.fillRect(x-9,y-10,22,5);g.strokeRect(x-12,y-19,25,6);}else{g.fillStyle=k==='spice'?['#ae763c','#d3ac46','#8e5043'][i%3]:'#d2b17c';g.beginPath();g.ellipse(x,y-10,12,13,0,0,Math.PI*2);g.fill();g.stroke();g.fillStyle='#e6cca2';g.fillRect(x-5,y-24,10,3);}}g.restore();}
const industryHouse30=house;house=function(b){industryHouse30(b);if(b[4]!=='stall30')return;let a=marketSites29[b[6]],map={loom:'cloth',forge:'smith',lapidary:'jewel',paperwork:'scribe',distill:'perfume',shipwright:'naval',silkwork:'tailor'};if(!a||!Object.keys(map).some(k=>map[k]===a.kind&&marketState29().industries[a.z+'|'+k]))return;let p=project(b[0]+1,b[1]+2,61);ctx.fillStyle='#253328';ctx.fillRect(p.x-34*zoom,p.y-9*zoom,68*zoom,13*zoom);ctx.font=`bold ${9*zoom}px system-ui`;ctx.textAlign='center';ctx.fillStyle='#e7c987';ctx.fillText('LOCAL WORKS',p.x,p.y+1*zoom);};
// Do not let a generic coronation topic leak into ministers' optional conversations.
const topicsBefore30=topicsFor;topicsFor=function(a){let office=storyNow()?.ministers?.find(m=>a.id.endsWith('_'+m[0]));if(office&&council27[office[0]]){let p=council27[office[0]];return [['Duties of the office',p[0],p[2],'We should postpone this discussion.'],['Priorities after coronation',p[1],p[3],'The office can manage without a written plan.']];}return topicsBefore30(a);};

