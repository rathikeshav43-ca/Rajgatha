// 049: physically contextual entrances, purpose-built underground chambers, visible combat.
Object.assign(dims42,{hideout49:[3.2,1.9,1.25],rockDen49:[5.1,3.5,2.7]});
let playerMoving49=false;
const naturalStates49=new WeakMap();
function natureMotion49(z,a){
 const t=frameTime/2200+(a.phase||0);
 if(a.boat)return {x:a.x+Math.sin(t)*.16,y:a.y+Math.cos(t)*.12,move:false,moving:false};
 if(!a.move)return {x:a.x,y:a.y,move:false,moving:false};
 let q=naturalStates49.get(a);if(!q){q={x:a.x,y:a.y,last:frameTime,moving:false,stride46:0,heading42:0};naturalStates49.set(a,q);}
 let dt=clamp((frameTime-q.last)/1000,0,.1);if(dt<=0)return {...q,move:q.moving};
 q.last=frameTime;q.moving=false;
 // Phase 2 behaviour: wild deer/peafowl bolt when you come within 5 tiles (mounted: 7), then drift home;
 // cattle and goats graze in place for a while, wander a little, and step aside when you walk into them.
 const here=z===zone(),pd=here?Math.hypot(q.x-state.x,q.y-state.y):99,wild=['deer','peacock'].includes(a.kind),scare=state.horse?7:5;
 if(wild&&pd<scare&&!q.flee)q.flee=frameTime+2600+((a.phase||0)%7)*120;if(q.flee&&frameTime>q.flee)q.flee=0;
 const grazing=!q.flee&&Math.sin(t*.9+(a.phase||0))<-.15;
 if(q.flee||((darkness()<.85||pd<.85)&&!grazing)){let nx=a.x+Math.sin(t)*1.15,ny=a.y+Math.cos(t*.8)*.92,speed=.8;
 if(q.flee){let ang=Math.atan2(q.y-state.y,q.x-state.x);if(Math.hypot(q.x-a.x,q.y-a.y)>8)ang+=Math.PI/2;nx=q.x+Math.cos(ang)*3;ny=q.y+Math.sin(ang)*3;speed=a.kind==='deer'?4.2:2.6;}
 else if(here&&Math.hypot(nx-state.x,ny-state.y)<1.3){let ang=Math.atan2(q.y-state.y,q.x-state.x);nx=state.x+Math.cos(ang)*1.45;ny=state.y+Math.sin(ang)*1.45;}
 else if(Math.hypot(q.x-a.x,q.y-a.y)>2.5)speed=1.1;
 let dx=nx-q.x,dy=ny-q.y,d=Math.hypot(dx,dy),step=Math.min(d,dt*speed);
  let x=q.x+dx/Math.max(.001,d)*step,y=q.y+dy/Math.max(.001,d)*step;
  if(step>.0005&&physicalFree(z,x,y)&&oldSegment25(z,q.x,q.y,x,y)&&!z.trees.some(p=>Math.hypot(p[0]-x,p[1]-y)<.65)){q.x=x;q.y=y;q.heading42=Math.atan2(dy,dx);q.stride46+=step;q.moving=true;}}
 return {...q,move:q.moving};
}
const cartTick49=tickCarts35;tickCarts35=function(dt){let old=new Map(carts35.map(a=>[a,[a.x,a.y]]));cartTick49(dt);for(let a of carts35){let p=old.get(a)||[a.x,a.y],d=Math.hypot(a.x-p[0],a.y-p[1]);a.moving=d>.0005;a.stride46=(a.stride46||0)+d;}};
const motionUpdate49=update;update=function(dt){let prev=[state.zone,state.x,state.y];motionUpdate49(dt);playerMoving49=state.zone===prev[0]&&Math.hypot(state.x-prev[1],state.y-prev[2])>.0005;};
const poseBase49=pose42;pose42=function(a,k){if(a.id==='shivaji'&&!a.battle44)a={...a,moving:playerMoving49,move:playerMoving49};return poseBase49(a,k);};
// Only use accessible, isolated sites; no entrance can be inside built plots or on a cart road.
const entrance49={};
function chooseEntrance49(outer,natural){
 const z=ZONES[outer],n=nav12(z),f=floodAgents12(n,nearest12(n,...z.spawn)),rects=[...z.buildings,...z.walls,...z.fields,...z.water],distRect=(x,y,r)=>Math.hypot(Math.max(r[0]-x,0,x-r[0]-r[2]),Math.max(r[1]-y,0,y-r[1]-r[3]));
 let best=null,score=-Infinity;
 for(let y=5.5;y<z.height-5;y+=2)for(let x=5.5;x<z.width-5;x+=2){
  const i=Math.floor(y)*n.w+Math.floor(x);if(f.d[i]<0||!clearSpot48(outer,x,y,natural?2.6:2.2))continue;
  const separation=Math.min(...rects.map(b=>distRect(x,y,b)));if(separation<3.8)continue;
  const fromTown=Math.hypot(x-z.spawn[0],y-z.spawn[1]);if(fromTown<16)continue;
  const h=relief31(z,x,y);
  for(let ang=0;ang<Math.PI*2-.001;ang+=Math.PI/4){let dx=Math.cos(ang),dy=Math.sin(ang),ax=x+dx*2.3,ay=y+dy*2.3,bx=x-dx*2.7,by=y-dy*2.7;
   let ai=Math.floor(ay)*n.w+Math.floor(ax);if(f.d[ai]<0||!physicalFree(z,ax,ay)||!oldSegment25(z,x,y,ax,ay)||roadAt14(z,x,y)||roadAt14(z,ax,ay))continue;
   let rise=relief31(z,bx,by)-relief31(z,ax,ay),front=Math.abs(h-relief31(z,ax,ay));if(front>25)continue;
   let quality=natural?Math.min(32,Math.max(0,rise))*1.6-front*.5:15-front*1.4-Math.abs(rise)*.2;
   quality+=Math.min(separation,14)*.45-Math.abs(fromTown-38)*.15;
   if(quality>score){score=quality;best={x,y,ax,ay,ang,rise,separation};}
  }
 }
 return best;
}
function configureCave49(id,threat){
 const room=ZONES[id],natural=GROUPS[id].foes[0]==='wolf',outer=ROOMS[id].outer,z=ZONES[outer],doorId='door_'+id;
 const old=room.spawn.slice(),a=z.landmarks.find(l=>l.id===doorId)||nativeSites[outer].find(l=>l.id===doorId);
 lifeProps48[outer]=(lifeProps48[outer]||[]).filter(p=>p.id!==doorId);
 // Remove the old mouth while checking clearance, then put the same interaction ID at its new approach.
 z.landmarks=z.landmarks.filter(l=>l.id!==doorId);nativeSites[outer]=nativeSites[outer].filter(l=>l.id!==doorId);
 const place=chooseEntrance49(outer,natural);
 if(!place){throw Error("No contextual location for "+id);}
 const name=natural?'Basalt animal den':'Underground bandit hideout';
 ROOMsSafe49(id,name,place,a,outer,doorId,natural);
 // Irregular connected rock chambers, unlike indoor residences. Natural dens are rougher and shallower.
 let w=32,h=28,mask=new Uint8Array(w*h);
 const oval=(x,y,cx,cy,rx,ry)=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1+.09*Math.sin(x*.57+y*.49)+.06*Math.sin(x*1.25-y*.83);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let X=x+.5,Y=y+.5,noise=(noise17(x*3,y*5)-.5)*.8;
  let open=oval(X,Y,15.8,19.8,4.5,4.7)||oval(X,Y,18.3,12.8,6.2,5.7)||oval(X,Y,natural?12.2:11.5,natural?7.7:8.4,4.8,4.2)||oval(X,Y,16.5,10,3.7,4.1)||oval(X,Y,16.7,16.7,3.4,5.1);
  if(open||oval(X,Y,16,18,2.7,5.0)||oval(X,Y,18,12,4.5,3.6)||oval(X,Y,14,9,4.2,2.2))mask[y*w+x]=1;
 }
 // Secure a continuous approach, encounter chamber, and return point.
 for(let y=20;y<=23;y++)for(let x=15;x<=16;x++)mask[y*w+x]=1;
 let walls=[];for(let y=0;y<h;y++){let x=0;while(x<w){if(mask[y*w+x]){x++;continue;}let start=x;while(x<w&&!mask[y*w+x])x++;walls.push([start,y,x-start,1,'caveRock49']);}}
 room.width=w;room.height=h;room.spawn=[16.5,21.5];room.roads=[];room.buildings=[];room.walls=walls;room.furniture=[];delete room.room46;
 let exit=nativeSites[id].find(l=>l.id==='roomExit');exit.x=16.5;exit.y=23.0;exit.name='Return outside';threat.x=18.5;threat.y=12.5;threat.name=natural?'Wild animals in the den':'Bandits guarding the hideout';threat.kind=natural?'wolf':'person';
 let props=natural?[{x:10.9,y:8.6,kind:'rock43'},{x:21.4,y:11.8,kind:'rock43'},{x:13.2,y:18.1,kind:'rock43'}]:[{x:11.5,y:8.8,kind:'pots'},{x:22.1,y:12.7,kind:'pots'},{x:15.0,y:10.4,kind:'camp'},{x:14.0,y:19.2,kind:'camp'}];
 const torches=natural?[[16.1,22.2],[18.1,15.7]]:[[15.0,20.3],[21.1,13.7],[13.4,8.1]];
 for(let [x,y] of torches)props.push({x,y,kind:'lantern48'});
 room.cave49={mask,props,torches,natural,residents:natural?[[18.5,12.5],[20.5,10.5]]:[[18.5,12.5],[20.5,10.5]],edges:[]};
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(mask[y*w+x])for(let [dx,dy] of [[0,-1],[-1,0],[0,1],[1,0]])if(!mask[(y+dy)*w+x+dx])room.cave49.edges.push({x,y,dx,dy});
 navCache12.delete(room);reachable16.delete(room);terrainCache22.delete(room);fpCache17.delete(room);
}
function ROOMsSafe49(id,name,p,a,outer,doorId,natural){
 const z=ZONES[outer],kind=natural?'rockDen49':'hideout49';
 entrance49[id]=p;
 ROOMS[id].door=[p.ax,p.ay];ROOMS[id].name=name;ZONES[id].name=name;GROUPS[id].name=name;
 Object.assign(a,{x:p.ax,y:p.ay,name:natural?'Enter the basalt den':'Descend into the hideout',kind:'hiddenWell48'});
 nativeSites[outer].push(a);z.landmarks.push(a);
 props48(outer).push({x:p.x,y:p.y,kind,height:dims42[kind][2],heading42:p.ang,clearance48:3.1});
 // Hidden collision core leaves the front approach outside solid stone.
 let bx=p.x-Math.cos(p.ang)*.70,by=p.y-Math.sin(p.ang)*.70;z.buildings.push([bx-.70,by-.70,1.4,1.4,'caveBlock49']);
 navCache12.delete(z);reachable16.delete(z);vehicleCache48.delete(z);cartPlanCache48.delete(outer);
}
for(let [id,t] of Object.entries(caves48))configureCave49(id,t);
const houseBase49=house;house=function(b){if(b[4]==='caveBlock49')return;return houseBase49(b);};
const sceneBase49=scene17;scene17=function(z){let s=sceneBase49(z);s.rects=s.rects.filter(r=>r.b[4]!=='caveBlock49');if(!z.cave49)return s;
 // Ray walls consist only of the exposed boundary cells, not the entire solid rock mass.
 const keys=new Set(),rects=[];for(let e of z.cave49.edges){let x=e.x+e.dx,y=e.y+e.dy,k=x+','+y;if(keys.has(k))continue;keys.add(k);rects.push({b:[x,y,1,1,'caveRock49'],type:'caveRock49',h:1.95+(noise17(x,y)-.5)*.35});}
 let t=caveTexture49(z);return {...s,rects,data:t.data,tw:t.tw,th:t.th,res:t.res};};
const caveTexCache49=new WeakMap();
function caveTexture49(z){let t=caveTexCache49.get(z);if(t)return t;let res=12,tw=z.width*res,th=z.height*res,data=new Uint8ClampedArray(tw*th*4);
 for(let y=0;y<th;y++)for(let x=0;x<tw;x++){let X=x/res,Y=y/res,i=(y*tw+x)*4,inRoom=z.cave49.mask[Math.floor(Y)*z.width+Math.floor(X)],n=(noise17(x,y)-.5)*17+(noise17(x>>2,y>>2)-.5)*12,light=Math.max(0,...z.cave49.torches.map(p=>Math.max(0,1-Math.hypot(p[0]-X,p[1]-Y)/6)))*35;data[i]=inRoom?71+n+light:24;data[i+1]=inRoom?67+n+light*.72:25;data[i+2]=inRoom?57+n+light*.36:25;data[i+3]=255;}
 t={data,res,tw,th};caveTexCache49.set(z,t);return t;}
const rockTexture49=tex17;tex17=function(type){if(type!=='caveRock49')return rockTexture49(type);if(textures17[type])return textures17[type];let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),im=g.createImageData(128,128);for(let y=0;y<128;y++)for(let x=0;x<128;x++){let i=(y*128+x)*4,layer=Math.sin(y*.13+Math.sin(x*.07)*1.1),n=(noise17(x,y)-.5)*20+(noise17(x>>3,y>>3)-.5)*28+layer*9,crack=layer<-.84?15:0;im.data[i]=84+n-crack;im.data[i+1]=80+n-crack;im.data[i+2]=69+n-crack;im.data[i+3]=255;}g.putImageData(im,0,0);return textures17[type]=c;};
const sky49=viewSky17;viewSky17=function(w,h,horizon,night,z){if(!z.cave49)return sky49(w,h,horizon,night,z);let g=ctx.createLinearGradient(0,0,0,horizon);g.addColorStop(0,'#171918');g.addColorStop(1,'#50493c');ctx.fillStyle=g;ctx.fillRect(0,0,w,horizon);};
function caveResidents49(z){let g=GROUPS[Object.keys(ZONES).find(k=>ZONES[k]===z)];if(!g||!z.cave49||adventure().cleared[g.site])return [];return z.cave49.residents.map((p,i)=>{let d=FOES[g.foes[i]];return {id:d.art,name:d.name,uid:'preview'+i,x:p[0],y:p[1],kind:['wolf','boar'].includes(g.foes[i])?g.foes[i]:'infantry',moving:false,heading42:1.1};});}
const caveLand49=landmark;landmark=function(a){if(a.kind==='hiddenWell48'&&a.id?.startsWith('door_cave48')){if(dist(a)<3){let p=project(a.x,a.y);ellipse(p.x,p.y,8,4,'#e0bc6c60');}return;}return caveLand49(a);};
function caveRockWall49(e){
 const x=e.x,y=e.y,back=e.dx<0||e.dy<0;
 let [a,b]=e.dx<0?[[x,y],[x,y+1]]:e.dx>0?[[x+1,y],[x+1,y+1]]:e.dy<0?[[x,y],[x+1,y]]:[[x,y+1],[x+1,y+1]];
 let h=back?45+noise17(x,y)*22:9+noise17(x,y)*6,th=.46;
 const at=(p,z)=>project(p[0],p[1],z),c=[a[0]+e.dx*th,a[1]+e.dy*th],d=[b[0]+e.dx*th,b[1]+e.dy*th],ha=h*(.78+.26*noise17(x+9,y)),hb=h*(.78+.26*noise17(x,y+7)),tone=back?64:53,v=(noise17(x*9,y*7)-.5)*15;
 const col=(l)=>'rgb('+Math.round(tone+v+l)+','+Math.round(tone+v+l-3)+','+Math.round(tone+v+l-10)+')';
 poly([at(a,0),at(b,0),at(b,hb),at(a,ha)],col(0));poly([at(a,ha),at(b,hb),at(d,hb+5),at(c,ha+4)],col(15));
 for(let j=1;j<3;j++){let u=j/3;line(at(a,ha*u),at(b,hb*u+(noise17(j,x+y)-.5)*5),col(-13),.6);}
}
function caveLighting49(z){ctx.save();for(let [x,y] of z.cave49.torches){let p=project(x,y),r=100*zoom,g=ctx.createRadialGradient(p.x,p.y,1,p.x,p.y,r);g.addColorStop(0,'#f6c27729');g.addColorStop(1,'#dca04c00');ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);}ctx.restore();}
function drawCave49(z){
 ctx.setTransform(size.dpr,0,0,size.dpr,0,0);ctx.fillStyle='#171a19';ctx.fillRect(0,0,size.w,size.h);const C=z.cave49;
 // continuous uneven dirt and stone, no decorative floor tiles or rugs.
 for(let y=1;y<z.height-1;y++)for(let x=1;x<z.width-1;x++)if(C.mask[y*z.width+x]){let p=project(x+.5,y+.5);if(p.x<-90||p.x>size.w+90||p.y<-90||p.y>size.h+90)continue;let n=(noise17(x,y)-.5)*17,light=Math.max(0,...C.torches.map(t=>Math.max(0,1-Math.hypot(t[0]-x,t[1]-y)/6)))*27,c='rgb('+Math.round(80+n+light)+','+Math.round(75+n+light*.7)+','+Math.round(65+n+light*.35)+')';flat(x,y,1.015,1.015,c);
 for(let j=0;j<4;j++){let X=x+noise17(x*9+j,y*17),Y=y+noise17(y*11+j,x*13),P=project(X,Y);ctx.fillStyle=j===0?'#a69a7b46':'#302e2948';ctx.beginPath();ctx.ellipse(P.x,P.y,(.9+noise17(j,x+y)*2)*zoom,.7*zoom,0,0,7);ctx.fill();}if(noise17(x*7,y*3)>.78)line(project(x+.15,y+.3),project(x+.7,y+.52),'#433e356e',.65);}
 for(let e of C.edges.filter(e=>e.dx<0||e.dy<0))caveRockWall49(e);
 caveLighting49(z);
 let props=C.props.map(a=>({...a,height:dims42[a.kind]?.[2]||1,heading42:.7,img:art21.cart}));
 for(let e of C.edges.filter(e=>e.dx>0||e.dy>0))caveRockWall49(e); // foreground cutaway, always below actors
 let units=battle44?.z===state.zone?battle44.units.filter(u=>u.hp>0):caveResidents49(z);
 let draw=props.map(a=>({d:a.x+a.y,f:()=>drawSprite21(a)}));
 targets=z.landmarks.map(a=>getActor(a.id)).filter(a=>a&&!hideActor45(a));
 for(let a of targets)if(a.id==='roomExit'){draw.push({d:a.x+a.y,f:()=>{let p=project(a.x,a.y);ellipse(p.x,p.y,7,3,'#eac58e80');}});}
 for(let u of units)draw.push({d:u.x+u.y,f:()=>{if(!u.battle44&&u.kind==='wolf')drawSprite21({...u,kind:'wolf',height:1,img:art21.cow});else person(u);}});
 draw.push({d:state.x+state.y,f:()=>person({x:state.x,y:state.y},true)});
 for(let d of draw.sort((a,b)=>a.d-b.d))d.f();
 for(let u of units){let p=project(u.x,u.y,u.kind==='wolf'?18:39);if(p.x<0||p.x>size.w||p.y<0||p.y>size.h||Math.hypot(u.x-state.x,u.y-state.y)>12)continue;ctx.font='600 11px system-ui';ctx.textAlign='center';let text=tr47(u.name),w=ctx.measureText(text).width+12;ctx.fillStyle='#221d1ce8';ctx.fillRect(p.x-w/2,p.y-24,w,17);ctx.fillStyle=u.enemy44===false?'#b3daad':'#ffb9a0';ctx.fillText(text,p.x,p.y-12);}
 for(let a of targets)if(a.id==='roomExit'&&dist(a)<5)label(a,false);
 if(battle44){ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillStyle='#ffce83';for(let v of battle44.fx){let p=project(v.x,v.y,45+(1-v.t)*18);ctx.fillText(v.text,p.x,p.y);}}
 caveMini49(z,units);
}
function caveMini49(z,units){const sx=170/z.width,sy=115/z.height;mini.fillStyle='#1c211e';mini.fillRect(0,0,170,115);mini.fillStyle='#736758';for(let y=0;y<z.height;y++)for(let x=0;x<z.width;x++)if(z.cave49.mask[y*z.width+x])mini.fillRect(x*sx,y*sy,sx+.1,sy+.1);for(let u of units){mini.fillStyle=u.enemy44===false?'#b3daad':'#e17861';mini.beginPath();mini.arc(u.x*sx,u.y*sy,2.4,0,7);mini.fill();}mini.fillStyle='#efcd87';mini.fillRect(16.5*sx-2,23*sy-2,4,4);mini.fillStyle='#fff4dc';mini.beginPath();mini.arc(state.x*sx,state.y*sy,3,0,7);mini.fill();}
const spritesBase49=sprites21;sprites21=function(z){if(!z.cave49)return spritesBase49(z);let l=z.cave49.props.map(a=>({...a,height:dims42[a.kind]?.[2]||1,heading42:0,img:art21.cart}));if(!(battle44?.z===state.zone))for(let u of caveResidents49(z))l.push({...u,kind:u.kind==='wolf'?'wolf':'person',img:actor21(u.id,0,true),height:1.65});return l;};
const actorBase49=getActor;getActor=function(id){let a=actorBase49(id);if(a?.id===caves48[state.zone]?.id&&zone().cave49)return {...a,kind:'hiddenWell48'};return a;};
const renderBase49=render;render=function(){let z=zone();if(!z.cave49)return renderBase49();if(viewMode==='iso'){drawCave49(z);window.rajLoad41?.finish();return;}renderBase49();let units=battle44?.z===state.zone?battle44.units.filter(u=>u.hp>0):caveResidents49(z);caveMini49(z,units);if(battle44)for(let u of units){let a=Math.atan2(u.y-state.y,u.x-state.x)-state.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));if(u.enemy44&&Math.abs(a)>.62&&dist(u)<3&&segment16(z,state.x,state.y,u.x,u.y)){let x=a<0?22:size.w-22,y=size.h*.47;ctx.save();ctx.fillStyle='#e78b70';ctx.font='bold 21px system-ui';ctx.textAlign='center';ctx.fillText(a<0?'‹':'›',x,y);ctx.restore();}}};
const caveApply49=validate13;validate13=function(raw){let s=caveApply49(raw);if(Number(raw.saveSchema044||0)<49&&ZONES[s.zone]?.cave49){[s.x,s.y]=ZONES[s.zone].spawn;if(s.adventure?.encounter)delete s.adventure.encounter.world045;}return s;};

// A guard attacks only after the player approaches its visible position, no invisible encounter marker.
const awareness49=update;update=function(dt){awareness49(dt);const z=zone();if(!z.cave49||battle44||modal||busy||combat||!count('woodSword'))return;let guard=caveResidents49(z).find(u=>dist(u)<3.5&&segment16(z,state.x,state.y,u.x,u.y));if(guard)startEncounter(state.zone);};
canvas.addEventListener('pointerdown',e=>{if(battle44||modal||viewMode!=='iso'||!zone().cave49)return;let hit=caveResidents49(zone()).find(u=>{let p=project(u.x,u.y,22);return Math.hypot(p.x-e.clientX,p.y-e.clientY)<Math.max(22,28*zoom);});if(!hit)return;e.preventDefault();e.stopImmediatePropagation();if(dist(hit)<3.5&&segment16(zone(),state.x,state.y,hit.x,hit.y)){startEncounter(state.zone);return;}let p=route(hit.x,hit.y,true);if(p){path=p;pending=null;}},true);

boot39();
