// Build 016: footprint-aware depth ordering and collision-safe interaction positions.
// Ground-plane depth is evaluated along the same isometric view ray, rather than
// comparing an actor's feet with the far corner of a large building.
function rectRelation16(r,p){
 const [x,y,w,h]=r,[px,py]=p,ray=px-py;
 const lo=Math.max(x,y+ray),hi=Math.min(x+w,y+h+ray);
 if(lo<=hi){if(px>hi+1e-6)return 1;if(px<lo-1e-6)return -1;return 0;}
 // Near a side of a footprint, a sprite may overhang the projected edge.
 const front=px>=x+w||py>=y+h,back=px<=x||py<=y;
 return front&&!back?1:back&&!front?-1:0;
}
function bounds16(o){if(o.rect){let [x,y,w,h]=o.rect,a=project(x,y),b=project(x+w,y+h),l=project(x,y+h),r=project(x+w,y);return [l.x-12*zoom,a.y-(o.height||0)*zoom-5,r.x+12*zoom,b.y+5];}let p=project(...o.point);return [p.x-36*zoom,p.y-95*zoom,p.x+36*zoom,p.y+8*zoom];}
function overlap16(a,b){return a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];}
function depthOrder16(draw){let a=draw.slice().sort((x,y)=>x.d-y.d),n=a.length,edges=Array.from({length:n},()=>[]),inDeg=new Int32Array(n),bb=a.map(bounds16);let rects=[],points=[];a.forEach((v,i)=>(v.rect?rects:points).push(i));
 function edge(i,j){edges[i].push(j);inDeg[j]++;}
 // Only constrain overlapping geometry. Preserve stable painter order elsewhere.
 for(let i of rects)for(let j of points){if(!overlap16(bb[i],bb[j]))continue;let k=rectRelation16(a[i].rect,a[j].point);if(k>0)edge(i,j);else if(k<0)edge(j,i);}
 let done=new Uint8Array(n),out=[];for(let k=0;k<n;k++){let i=0;while(i<n&&(done[i]||inDeg[i]))i++;if(i===n){i=done.findIndex(x=>!x);if(i<0)break;}done[i]=1;out.push(a[i]);for(let j of edges[i])inDeg[j]--;}
 return out;
}
function pointPoly16(p,poly){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;}
function hull16(o){let [x,y,w,h]=o.rect,z=o.height||0;return [project(x,y,z),project(x+w,y,z),project(x+w,y,0),project(x+w,y+h,0),project(x,y+h,0),project(x,y+h,z)];}
/* Drawn height of a wall piece (the world draw list gives every wall 38): fort ramparts (540) are far taller, town walls are scaled by 520. The hull must match, or the "hidden player" pass below misses him behind a rampart. */
const hide16={v:0,t:0};
function wallDrawH16(k){if(k==='parapet44')return 19;if(k==='rock24'||k==='caveRock49')return 50;if(typeof fortProfiles31!=='undefined'&&fortProfiles31[state.zone])return (state.zone==='fort'?69:state.zone==='panhala'?54:78)+13;return 63;}
function depthDraw16(draw){for(let o of draw)if(o.rect&&typeof HEIGHT33!=='undefined'&&HEIGHT33[o.rect[4]])o.height=HEIGHT33[o.rect[4]];else if(o.rect&&o.height===38&&!zone().indoor)o.height=wallDrawH16(o.rect[4]);/* civic heights (was runtime/400 wrapper) */const ordered=depthOrder16(draw.filter(o=>{let b=bounds16(o);return b[2]>=-10&&b[0]<=size.w+10&&b[3]>=-10&&b[1]<=size.h+10;}));const see=seeThroughPlan45(ordered);for(let i=0;i<ordered.length;i++){let a=ordered[i],t=see(a,i);if(t<1){ctx.save();ctx.globalAlpha*=t;(a.f||a.fn)();ctx.restore();}else (a.f||a.fn)();}
 // Real occlusion is legitimate, but the player and escorts remain identifiable.
 for(let i=0;i<ordered.length;i++){let a=ordered[i];if(!a.player&&!a.escort&&!(a.actor&&(current()?.[2]===a.actor.id||Math.hypot(a.actor.x-state.x,a.actor.y-state.y)<2.5)))continue;let p=project(...a.point),sample=[{x:p.x,y:p.y-32*zoom},{x:p.x,y:p.y-49*zoom}];let hidden=ordered.slice(i+1).some(o=>o.rect&&rectRelation16(o.rect,a.point)<0&&sample.some(q=>pointPoly16(q,hull16(o))));
 /* Shivaji's outline fades in and out (~0.12 s) instead of blinking while he walks along a wall or up a stair beside a rampart */
 let k=1;if(a.player){let dt=Math.min(.25,Math.max(0,(frameTime-hide16.t)/1000));hide16.t=frameTime;hide16.v+=((hidden?1:0)-hide16.v)*(1-Math.exp(-dt*18));if(Math.abs(hide16.v-(hidden?1:0))<.01)hide16.v=hidden?1:0;k=hide16.v;if(k<.02)continue;}else if(!hidden)continue;
 ctx.save();ctx.globalAlpha=.58*k;(a.f||a.fn)();ctx.restore();ctx.save();ctx.globalAlpha=k;ctx.strokeStyle=a.player?'#ffe2a0':'#e8bf72';ctx.lineWidth=1.5;ctx.setLineDash([3,3]);ctx.beginPath();ctx.ellipse(p.x,p.y+2*zoom,13*zoom,6*zoom,0,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 flushWorldLabels45();
}
// Place names painted in the world (gate names, machi names) are queued with worldLabel45 while the depth-sorted
// scene draws and painted after it, outlined, so a wall or tower drawn later can never cut a name in half.
const worldLabels45=[];
function worldLabel45(text,x,y,font,color){worldLabels45.push([text,x,y,font,color]);}
function flushWorldLabels45(){if(!worldLabels45.length)return;ctx.save();ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#1d1a14cc';for(let [t,x,y,f,c] of worldLabels45){ctx.font=f;ctx.strokeText(t,x,y);ctx.fillStyle=c;ctx.fillText(t,x,y);}ctx.restore();worldLabels45.length=0;}
function segment16(z,x,y,tx,ty){let n=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/.12));for(let i=0;i<=n;i++)if(!physicalFree(z,x+(tx-x)*i/n,y+(ty-y)*i/n))return false;return true;}
const reachable16=new WeakMap();
function safePoint16(z,x,y){if(physicalFree(z,x,y))return [x,y];let n=nav12(z),allowed=reachable16.get(z);if(!allowed){let start=nearest12(n,...z.spawn),f=floodAgents12(n,start);allowed=Uint8Array.from(f.d,d=>d>=0?1:0);reachable16.set(z,allowed);}let i=nearest12(n,x,y,allowed);if(i<0)i=nearest12(n,...z.spawn,allowed);if(i<0){i=nearest12(n,...z.spawn);if(i<0)return z.spawn.slice();}return point12(n,i);}
// Validate static and story NPC anchors once against the final maps, not per frame.
let placementFixes16=[];
function repairAnchor16(z,id,x,y,apply){if(physicalFree(z,x,y))return;let p=safePoint16(z,x,y);apply(p);placementFixes16.push({zone:z.name,id,from:[x,y],to:p});}
for(let [id,z] of Object.entries(ZONES)){
 for(let a of new Set([...(originals[id]||[]),...z.npcs]))repairAnchor16(z,a[0],a[2],a[3],p=>{[a[2],a[3]]=p;});
 for(let a of z.landmarks)repairAnchor16(z,a.id,a.x,a.y,p=>{[a.x,a.y]=p;if(a.type==='roomDoor'&&ROOMS[a.room])ROOMS[a.room].door=p;});
}
for(let c of Object.values(STORY_BY_ID))for(let a of c.actors)repairAnchor16(ZONES[c.z],a[0],a[2],a[3],p=>{[a[2],a[3]]=p;});
// Dynamic sites can be regenerated by chapter progression. Repair only invalid coordinates.
const actor15Before16=getActor;getActor=function(id){let a=actor15Before16(id);if(!a||physicalFree(zone(),a.x,a.y))return a;let p=safePoint16(zone(),a.x,a.y);if(a.type==='npc'){npcPositions[id]=p;}else{let l=zone().landmarks.find(v=>v.id===id);if(l){[l.x,l.y]=p;if(l.type==='roomDoor'&&ROOMS[l.room])ROOMS[l.room].door=p;}}return {...a,x:p[0],y:p[1]};};
// Recover old saves or transitions that leave the player overlapping a solid footprint.
const update15Before16=update;update=function(dt){if(!physicalFree(zone(),state.x,state.y)){[state.x,state.y]=safePoint16(zone(),state.x,state.y);cam={x:state.x,y:state.y};path=[];pending=null;}update15Before16(dt);};

const ART_CACHE17=new Map();
function actorArt17(id,phase=0){const key=id+':'+phase+':'+JSON.stringify(CAST[id]||{});if(ART_CACHE17.has(key))return ART_CACHE17.get(key);const d=CAST[id]||CAST.villager, c=document.createElement('canvas');c.width=288;c.height=400;const g=c.getContext('2d');g.scale(2.88,2.5);const outline='#40302a', gold=d.trim||'#c2a06b', female=d.kind==='woman'||d.kind==='royalWoman', royal=d.kind==='royalWoman', kid=d.kind==='child', armed=id!=='shivaji'&&['guard','captain'].includes(d.kind), elderly=d.kind==='elder';
 const shade=(fill,x,y,xx,yy)=>{if(typeof fill!=='string'||!/^#[0-9a-f]{6}$/i.test(fill)||Math.abs(xx-x)+Math.abs(yy-y)<6)return fill;let l=g.createLinearGradient(x,y,xx,yy);l.addColorStop(0,tint21(fill,17));l.addColorStop(.45,fill);l.addColorStop(1,tint21(fill,-18));return l;};
 const P=(points,fill,stroke=outline,w=1)=>{g.beginPath();let n=points.length;for(let i=0;i<n;i++){let p=points[i],prev=points[(i+n-1)%n],next=points[(i+1)%n],a=Math.min(.19,1.8/Math.max(.01,Math.hypot(prev[0]-p[0],prev[1]-p[1]))),b=Math.min(.19,1.8/Math.max(.01,Math.hypot(next[0]-p[0],next[1]-p[1]))),start=[p[0]+(prev[0]-p[0])*a,p[1]+(prev[1]-p[1])*a],end=[p[0]+(next[0]-p[0])*b,p[1]+(next[1]-p[1])*b];if(i===0)g.moveTo(...start);else g.lineTo(...start);g.quadraticCurveTo(...p,...end);}g.closePath();let xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);g.fillStyle=shade(fill,Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys));g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w*.65;g.lineJoin='round';g.stroke()}};
 const E=(x,y,rx,ry,fill,stroke=null,w=1)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=shade(fill,x-rx,y-ry,x+rx,y+ry);g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w*.7;g.stroke()}};
 const L=(pts,color,w=1)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=color;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke()};
 const role=castRole21(id),adult=id==='shivaji'&&!kid,seed=noise17([...id].reduce((a,c)=>a+c.charCodeAt(0),0),71),cloth=d.cloth, accent=d.accent, skin=d.skin;const swing=phase===1?4:phase===2?-4:0;g.translate(50,145);g.scale(kid?.91:role==='warrior'?1.08:role==='official'?.91:role==='worker'?.93:.97,kid?.94:role==='warrior'?1.02:1);g.translate(-50,-145);let grad=g.createLinearGradient(28,0,73,0);grad.addColorStop(0,'#362e2b55');grad.addColorStop(.45,'#fff3c515');grad.addColorStop(1,'#29221f55');
 // Feet and individually draped lower garments.
 E(39+swing,145,8,4,'#69462d',outline);E(60-swing,145,8,4,'#69462d',outline);
 if(female){P([[30,78],[70,78],[73,134],[61,143],[36,142],[24,134]],cloth);P([[48,85],[56,87],[53,140],[45,141]],accent);P([[25,132],[73,132],[72,139],[35,143],[25,138]],gold);for(let x of [32,40,49,58,66])L([[x,92],[x-3,128]],'#392c2b66',1.4);}
 else {P([[31,88],[50,91],[49,117],[44+swing,140],[32+swing,141],[28,113]],'#e6d9b5');P([[50,91],[68,88],[72,113],[67-swing,140],[54-swing,140],[49,116]],'#d0c29f');L([[36,102],[38+swing,134]],'#94856d');L([[61,101],[60-swing,134]],'#94856d');}
 // Torso: choli or side-fastening angarkha with layered hem and sash.
 P([[35,51],[64,51],[73,66],[67,92],[71,109],[56,115],[48,110],[37,114],[28,106],[34,91],[27,66]],cloth);
 P([[35,51],[64,51],[73,66],[67,92],[71,109],[56,115],[48,110],[37,114],[28,106],[34,91],[27,66]],grad,null);
 // Arms with cuff and articulated hands.
 for(const side of [-1,1]){let x=50+side*20, h=50+side*27;P([[x,58],[x+side*7,62],[h+side*2,82+swing*side],[h-side*5,85+swing*side],[x-side*2,72]],female?accent:cloth);P([[h+side*2,81+swing*side],[h+side*3,92+swing*side],[h-side*4,94+swing*side],[h-side*5,84+swing*side]],skin);L([[h-side*4,84+swing*side],[h+side*2,83+swing*side]],gold,2);if(royal)L([[h-side*4,88+swing*side],[h+side*2,87+swing*side]],gold,1.8);}
 if(female){P([[31,53],[43,57],[67,80],[63,103],[52,101],[54,85],[28,64]],accent);L([[31,53],[66,81],[62,101]],gold,3);L([[34,57],[62,81]],'#e9c989',.9);}
 else{L([[43,52],[60,65],[37,86]],accent,2);L([[45,54],[62,66],[39,86]],gold,.9);for(let y of [66,73,80])E(58-(y-66)*.65,y,1.2,1.2,gold);P([[30,85],[69,85],[69,94],[31,96]],accent);L([[31,87],[68,87]],gold,1.4);P([[56,91],[65,90],[68,114],[60,111]],accent);if(kid||d.kind==='merchant'){L([[30,106],[42,111],[49,108],[56,113],[69,107]],gold,2);}}
 if(d.kind==='captain'&&id!=='shivaji'){P([[34,56],[44,51],[64,56],[66,83],[35,83]],'#827b6b');for(let y=60;y<82;y+=5)for(let x=39;x<65;x+=5)E(x,y,1.3,1.3,'#b3a48a');L([[35,84],[65,84]],gold,2);}
 if(armed){L([[76,137],[76,29]],'#765437',3.5);P([[76,13],[70,34],[82,34]],'#c0c1b3');L([[76,17],[76,31]],'#f5e7c3',1);E(25,83,11,14,'#624c3c',gold,1.5);E(25,83,4,5,'#b79c69',outline);}
 if(d.kind==='scribe'){P([[66,82],[81,85],[78,101],[63,97]],'#c6a874');L([[68,87],[77,89]],'#614e35');L([[67,92],[76,94]],'#614e35');}
 if(d.kind==='merchant'){E(74,98,7,10,'#b49564',outline);L([[69,91],[78,91]],'#715132',2);}
 // Neck, face, hair and headdress. Distinct silhouettes for age and status.
 P([[43,43],[58,43],[59,55],[50,60],[41,55]],skin);E(50,34,kid?13.4:adult?13.8:royal?13.5:elderly?12.4:13+seed*2.6,kid?15.6:adult?20.5:royal?19.5:elderly?20:18+seed*2,skin,outline,1.2);if(adult){P([[38,34],[41,43],[50,50],[60,43],[63,34],[61,44],[50,54],[39,44]],'#805537',null);}else if(role==='worker'){E(40,40,3,2,'#8f583d');E(60,40,3,2,'#8f583d');}E(35,35,3,5,skin,outline);E(65,35,3,5,skin,outline);P([[36,30],[36,23],[44,17],[58,17],[65,24],[64,34],[60,28],[55,24],[43,25],[39,31]],'#302623',null);
 if(female){P([[34,34],[30,23],[36,12],[48,8],[62,12],[70,23],[69,55],[63,60],[61,34],[58,23],[43,21],[38,34],[39,51],[31,58]],d.head);L([[32,53],[32,24],[40,14],[54,11],[65,17],[68,29],[67,53]],gold,2.3);E(50,29,2,2,'#922b26');E(36,40,2.7,3,gold);E(64,40,2.7,3,gold);if(royal){E(57,39,3,2.6,gold);E(58,40,1.2,1.2,'#fff2be');L([[35,15],[40,18],[45,14],[50,17],[55,13],[60,17],[64,16]],'#f1cb77',1.2);L([[43,53],[47,58],[53,59],[59,53]],gold,2.6);for(let x=44;x<=56;x+=3)E(x,56+(x===50?3:0),1.4,1.4,'#f1d89a');} }
 else{P([[31,27],[29,20],[34,12],[43,8],[51,10],[60,8],[69,14],[72,21],[67,29],[55,26],[42,28]],d.head);for(let i=0;i<4;i++)L([[33,16+i*3],[45,13+i*3],[58,15+i*2],[68,19+i*1.4]],i%2? '#ffffff42':'#553c2e66',1.4);L([[32,25],[44,24],[56,23],[68,25]],gold,kid?2.3:1.2);if(kid){P([[51,10],[54,3],[60,8],[59,14]],gold);E(54,19,2.3,2.3,'#f3dc96');L([[48,29],[50,31],[52,29]],'#b84632',1.7);}if(d.kind==='captain'||elderly){L([[42,40],[47,38],[50,40],[53,38],[59,40]],elderly?'#e4d4be':'#392923',2.6);if(elderly)L([[43,46],[49,49],[56,46]],'#e1d6bc',2.3);}}
 L([[40,32],[46,31]],'#392925',1.2);L([[54,31],[60,32]],'#392925',1.2);E(44,34,2,1.2,'#f0d5ad');E(57,34,2,1.2,'#f0d5ad');E(44,34,.9,1.1,'#2c2925');E(56,34,.9,1.1,'#2c2925');L([[50,34],[48,39],[51,39]],'#825239',.8);L([[46,44],[50,45],[54,43]],'#633a30',1);if(kid){E(58,40,3,1.5,'#d68d66');E(42,40,3,1.5,'#d68d66');}if(elderly){L([[40,37],[43,38]],'#80523b',.7);L([[57,37],[60,38]],'#80523b',.7);}if(adult){P([[37,38],[40,44],[45,47],[50,52],[55,47],[61,43],[63,38],[60,47],[50,56],[40,47]],'#322821',null);L([[40,40],[46,38],[50,40],[55,38],[60,40]],'#302621',2.4);L([[48,41],[52,41]],'#c59568',.8);L([[48,28],[50,30],[52,28]],'#a7422e',1.6);if(d.kind==='captain'&&d.role?.includes('Chhatrapati')){for(let i=0;i<7;i++)E(36+i*4.7,56+Math.sin(i/6*Math.PI)*4,1.6,1.6,'#e5d9ac');P([[57,12],[62,2],[65,10],[61,15]],'#e4cd8b');}}if(role==='official'){L([[33,61],[42,71],[65,80]],'#d2bd87',2.5);P([[67,83],[80,85],[79,96],[66,94]],'#b99b6b');}if(role==='merchant')E(75,96,6,8,'#a67e4b',outline);if(royal){for(let y=67;y<97;y+=9){for(let x=35;x<64;x+=10){E(x,y,1.3,1.3,gold);}}}
 ART_CACHE17.set(key,c);return c;}

