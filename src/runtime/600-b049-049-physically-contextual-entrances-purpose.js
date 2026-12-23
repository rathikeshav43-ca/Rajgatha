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
 room.spawn=[16.5,21.5];
 let exit=nativeSites[id].find(l=>l.id==='roomExit');exit.x=16.5;exit.y=23.0;exit.name='Return outside';threat.x=18.5;threat.y=12.5;threat.name=natural?'Wild animals in the den':'Bandits guarding the hideout';threat.kind=natural?'wolf':'person';
 // 049b: a den keeps bones, a nest, drips and a seepage pool; a bandit refuge keeps its loot, bedding and a fire.
 let props=natural?[{x:10.9,y:8.6,kind:'rock43'},{x:21.4,y:11.8,kind:'rock43'},{x:13.2,y:18.1,kind:'rock43'},{x:20.3,y:8.6,kind:'bones'},{x:22.2,y:14.4,kind:'nest'},{x:12.6,y:10.6,kind:'drip'},{x:19.4,y:16.2,kind:'drip',s:.7},{x:14.2,y:15.6,kind:'pool',r:1,flat:true}]
  :[{x:11.5,y:8.8,kind:'pots'},{x:22.1,y:12.7,kind:'pots'},{x:15.0,y:10.4,kind:'campfire'},{x:14.0,y:19.2,kind:'bedroll'},{x:12.6,y:9.7,kind:'bedroll',rot:1},{x:20.4,y:9.4,kind:'chest',w:1.2,d:.8},{x:21.9,y:10.2,kind:'sacks',w:1.6,d:.8},{x:17.6,y:7.6,kind:'rack',w:1.8,d:.45},{x:23,y:14.6,kind:'loot'}];
 const torches=natural?[[16.1,22.2],[18.1,15.7]]:[[15.0,20.3],[21.1,13.7],[13.4,8.1]];
 for(let [x,y] of torches)props.push({x,y,kind:'lantern48'});
 const edges=shapeCave49(room,mask,w,h);
 room.cave49={mask,props,torches,natural,residents:natural?[[18.5,12.5],[20.5,10.5]]:[[18.5,12.5],[20.5,10.5]],edges,style:natural?'den':'hideout',bats:natural?4:0};
 propSolids49(room);
}
// 049b: shared shape builder (bandit refuges, dens, and the caves and mines of platform/75-underground.js): open cells of
// a mask become the floor, closed cells become collision walls (row runs), and the exposed edges become rock faces.
function shapeCave49(room,mask,w,h){let walls=[];for(let y=0;y<h;y++){let x=0;while(x<w){if(mask[y*w+x]){x++;continue;}let s=x;while(x<w&&!mask[y*w+x])x++;walls.push([s,y,x-s,1,'caveRock49']);}}
 let edges=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(mask[y*w+x])for(let [dx,dy] of [[0,-1],[-1,0],[0,1],[1,0]])if(!mask[(y+dy)*w+x+dx])edges.push({x,y,dx,dy});
 room.width=w;room.height=h;room.roads=[];room.buildings=[];room.walls=walls;room.furniture=[];delete room.room46;
 navCache12.delete(room);reachable16.delete(room);terrainCache22.delete(room);fpCache17.delete(room);try{caveTexCache49.delete(room);}catch(e){}
 return edges;}
// Props that block walking (pillars, stupa, chests, racks, blocks …) become small solid rects.
const SOLIDPROP49={stupa:1.15,rcpillar:.32,chest:0,sacks:0,rack:0,block:0,tripod:.5,campfire:.45,spoil:.7,basket:.3,loot:.45,drip:.25,furnace:.6,ladder:0};
function propSolids49(room){room.buildings=[];for(let p of room.cave49.props){let r=SOLIDPROP49[p.kind];if(r===undefined)continue;let w=p.w||r*2,d=p.d||r*2;if(r===0&&!p.w)continue;room.buildings.push([p.x-w/2,p.y-d/2,w,d,'caveProp49']);}navCache12.delete(room);reachable16.delete(room);}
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
function caveResidents49(z){if(!z.cave49)return [];let g=GROUPS[z.cave49.zid??=Object.keys(ZONES).find(k=>ZONES[k]===z)];if(!g||!z.cave49||adventure().cleared[g.site])return [];return z.cave49.residents.map((p,i)=>{let d=FOES[g.foes[i]];return {id:d.art,name:d.name,uid:'preview'+i,x:p[0],y:p[1],kind:['wolf','boar'].includes(g.foes[i])?g.foes[i]:'infantry',moving:false,heading42:1.1};});}
const caveLand49=landmark;landmark=function(a){if(a.kind==='hiddenWell48'&&a.id?.startsWith('door_cave48')){if(dist(a)<3){let p=project(a.x,a.y);ellipse(p.x,p.y,8,4,'#e0bc6c60');}return;}return caveLand49(a);};
// 049b: UNDERGROUND RENDERER — bandit refuges, animal dens, and the caves, mines and quarry of platform/75-underground.js.
// The static cave (floor, seepage pools, rock faces, carved cells, ore seams, lamplight) is painted once per cave / zoom /
// resolution into one canvas (caveLayer49) and blitted each frame. Every standing prop is its own cached sprite, drawn in
// depth order with the people, so props stand correctly in front of or behind them; flames flicker and bats fly live.
// Styles (z.cave49.style): den · natural · hideout · rockcut (chaitya/vihara) · mine (adit) · quarry (open pit, daylight).
const CAVESTYLE49={den:{floor:[78,73,63],wall:64,dim:.4,drips:1},natural:{floor:[82,76,66],wall:62,dim:.46,drips:1},hideout:{floor:[86,78,64],wall:64,dim:.32},
 rockcut:{floor:[150,132,104],wall:126,dim:.3,dressed:1},mine:{floor:[96,74,58],wall:72,dim:.5,ore:1},quarry:{floor:[146,142,132],wall:122,dim:0,dressed:1,cut:1,bg:'#5d6a52'}};
const caveStyle49=z=>CAVESTYLE49[z.cave49.style]||(z.cave49.natural?CAVESTYLE49.den:CAVESTYLE49.hideout);
const rgb49=(r,g,b)=>'rgb('+Math.round(r)+','+Math.round(g)+','+Math.round(b)+')';
function caveRockWall49(e,S){S=S||CAVESTYLE49.den;
 const x=e.x,y=e.y,back=e.dx<0||e.dy<0;
 let [a,b]=e.dx<0?[[x,y],[x,y+1]]:e.dx>0?[[x+1,y],[x+1,y+1]]:e.dy<0?[[x,y],[x+1,y]]:[[x,y+1],[x+1,y+1]];
 let h=back?(S.dressed?(S.cut?40+(x+y)%3*6:60):45+noise17(x,y)*22):(S.dressed?7:9+noise17(x,y)*6),th=.46;
 const at=(p,z)=>project(p[0],p[1],z),c=[a[0]+e.dx*th,a[1]+e.dy*th],d=[b[0]+e.dx*th,b[1]+e.dy*th],ha=S.dressed?h:h*(.78+.26*noise17(x+9,y)),hb=S.dressed?h:h*(.78+.26*noise17(x,y+7)),tone=back?S.wall:S.wall-11,v=(noise17(x*9,y*7)-.5)*(S.dressed?5:15);
 const col=(l)=>rgb49(tone+v+l,tone+v+l-3,tone+v+l-10);
 poly([at(a,0),at(b,0),at(b,hb),at(a,ha)],col(e.dx?-4:0));poly([at(a,ha),at(b,hb),at(d,hb+5),at(c,ha+4)],col(15));
 if(S.dressed){for(let j=1;j<(S.cut?3:4);j++){let u=j/(S.cut?3:4);line(at(a,ha*u),at(b,hb*u),col(-9),.45);}if(S.cut&&back)for(let j=0;j<3;j++){let t=.2+j*.3,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];line(at(p,ha*.15),at(p,ha*.5),col(-14),.5);}}
 else for(let j=1;j<3;j++){let u=j/3;line(at(a,ha*u),at(b,hb*u+(noise17(j,x+y)-.5)*5),col(-13),.6);}
 if(!back)return;
 const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
 // mineral streaks and stalactite-like drips hanging from the overhang (natural caves)
 if(S.drips&&noise17(x*3,y*5)>.55){line(at(m,ha*.92),at(m,ha*.3),'rgba(222,214,192,.32)',1.5);let t=at(m,(ha+hb)/2);poly([{x:t.x-2.2*zoom,y:t.y-1},{x:t.x+2.2*zoom,y:t.y-1},{x:t.x,y:t.y+(5+noise17(x,y*3)*6)*zoom}],col(8));}
 // rust-coloured ore seams in a mine
 if(S.ore&&noise17(x*5,y*3)>.62){let k=.35+noise17(x,y*9)*.3;line(at(a,ha*k),at(b,hb*(k+.08)),'#8a4a2a',1.6);line(at(a,ha*(k+.05)),at(b,hb*(k+.12)),'#a8683a',.8);}
}
// ---- props: painters by kind (standing props are cached sprites; flat and wall props are painted into the static layer) ----
const LIGHT49={lantern48:22,torch:22,campfire:12,oilLamp:10,ganesh:12,furnaceIn:10};
const CAVEH49={stupa:78,rcpillar:66,timberset:56,tripod:74,rack:58,ladder:56,ganesh:40,lantern48:84,torch:60,rock43:56,camp:44,pots:34,chest:24,sacks:28,block:30,spoil:30,basket:20,drip:30,loot:26,campfire:24};
function caveProp49(p){const k=p.kind,x=p.x,y=p.y,s=p.s||1;
 if(['lantern48','rock43','pots','camp'].includes(k)){drawSprite21({...p,height:dims42[k]?.[2]||1,heading42:p.heading42??.7,img:art21.cart});return;}
 const pw=p.w||1,pd=p.d||1,X=x-pw/2,Y=y-pd/2;
 if(['chest','sacks','rack','basket','ironchest','scrolls','lekhan','timber','bigjar','jars','brass'].includes(k)){FURN46[k](X,Y,pw,pd);return;}
 if(k==='drip'){cyl46(x,y,.24*s,0,4*s,'#857b68');cyl46(x,y,.16*s,4*s,6*s,'#958b77');cyl46(x,y,.08*s,10*s,7*s,'#a69c86');return;}
 if(k==='pool'){let r=(p.r||1)*TW*zoom*.5,q=project(x,y,.1);ctx.save();ctx.translate(q.x,q.y);ctx.scale(1,.5);ctx.fillStyle='#3d4a46';ctx.beginPath();ctx.arc(0,0,r*1.08,0,7);ctx.fill();ctx.fillStyle='#2a3d40';ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();ctx.fillStyle='rgba(150,180,175,.28)';ctx.beginPath();ctx.ellipse(-r*.3,-r*.25,r*.35,r*.14,0,0,7);ctx.fill();ctx.restore();return;}
 if(k==='bones'){for(let i=0;i<4;i++){let a=i*1.7,u=project(x+Math.cos(a)*.3,y+Math.sin(a)*.25,.4),v=project(x+Math.cos(a+.9)*.45,y+Math.sin(a+.9)*.4,.4);line(u,v,'#ddd3bd',1.4);ellipse(u.x,u.y,1,1,'#e8dfca');}return;}
 if(k==='nest'||k==='guano'){let q=project(x,y,.1);ellipse(q.x,q.y,(p.r||1)*16,(p.r||1)*7,k==='nest'?'#5a4a34':'#2c2824');if(k==='nest')for(let i=0;i<6;i++)line(project(x+Math.cos(i)*.4,y+Math.sin(i)*.3,1.5),project(x+Math.cos(i+2)*.35,y+Math.sin(i+2)*.3,1.5),'#7a6444',.8);return;}
 if(k==='nitre'){for(let i=0;i<7;i++){let q=project(x+(noise17(i,x*7|0)-.5)*1.4,y+(noise17(y*7|0,i)-.5)*1.1,.2);ellipse(q.x,q.y,4+noise17(i,i)*6,2+noise17(i*3,1)*2.4,i%2?'#e9e4d6':'#d6d0be');}return;}
 if(k==='rubble'||k==='chips'){for(let i=0;i<6;i++){let q=[x+(noise17(i,x*5|0)-.5)*1.2,y+(noise17(y*5|0,i)-.5)*.9];if(k==='chips')fl46(q[0],q[1],.16,.12,.2,'#c9c4b6');else bx46(q[0],q[1],.22,.18,0,3+i%3,'#77705f');}return;}
 if(k==='bedroll'){let r=p.rot?[x-.35,y-.8,.7,1.6]:[x-.8,y-.35,1.6,.7];fl46(r[0],r[1],r[2],r[3],.2,'#8a6a4a','#5a4430');bx46(p.rot?r[0]:r[0]+r[2]-.4,p.rot?r[1]+r[3]-.4:r[1],p.rot?r[2]:.4,p.rot?.4:r[3],.2,2.4,'#b39a74');return;}
 if(k==='campfire'){for(let i=0;i<7;i++){let a=i/7*6.283,q=project(x+Math.cos(a)*.38,y+Math.sin(a)*.38,1);ellipse(q.x,q.y,2.6,1.8,'#6e675a');}ln46(x-.3,y-.1,1.5,x+.3,y+.1,2.4,'#4a3020',2.2);ln46(x-.2,y+.25,1.5,x+.2,y-.25,2.4,'#5a3a24',2.2);let q=project(x,y,2);ellipse(q.x,q.y,4,2,'#8a3a1a');return;}
 if(k==='loot'){FURN46.chest(x-.5,y-.35,1,.7);let q=project(x+.35,y+.3,1);ellipse(q.x,q.y,3,1.6,'#d9b44a');ellipse(q.x+3*zoom,q.y+zoom,2,1.2,'#c9a043');return;}
 if(k==='torch'){ln46(x,y,0,x,y,34,'#4a3324',2);bx46(x-.05,y-.05,.1,.1,32,3,'#3a2a20');return;}
 if(k==='oilLamp'){bx46(x-.2,y-.12,.4,.24,12,1.4,'#6e665a');return;}
 if(k==='stupa'){const r=1.1*s;cyl46(x,y,r*1.15,0,6,'#a68e6c');cyl46(x,y,r,6,12,'#b49c78');for(let i=0;i<7;i++){let t=i/7,rr=r*Math.cos(t*1.35)*.98;cyl46(x,y,rr,18+i*3.2,3.3,i%2?'#bfa784':'#b8a07c');}bx46(x-.28,y-.28,.56,.56,40,4.5,'#a68e6c');bx46(x-.36,y-.36,.72,.72,44.5,1.6,'#9a8262');ln46(x,y,46,x,y,62,'#8a7458',1.4);cyl46(x,y,.42,56,1.4,'#9a8262');cyl46(x,y,.3,60,1.2,'#9a8262');return;}
 if(k==='rcpillar'){const c=p.c||'#b49c78';cyl46(x,y,.36,0,5,dk46(c,.92));cyl46(x,y,.3,5,8,c);for(let i=0;i<3;i++)cyl46(x,y,.24-i*.01,13+i*13,13,i%2?dk46(c,.96):c);cyl46(x,y,.34,52,4,dk46(c,.92));bx46(x-.45,y-.45,.9,.9,56,4,dk46(c,.88));return;}
 if(k==='ganesh'){bx46(x-.55,y-.3,1.1,.6,0,6,'#8a7458');let q=project(x,y-.05,14);ellipse(q.x,q.y,7,8.5,'#c4441e');ellipse(q.x,q.y-7*zoom,5,5,'#d2522a');ctx.strokeStyle='#b23a18';ctx.lineWidth=2.4*zoom;ctx.beginPath();ctx.moveTo(q.x,q.y-4*zoom);ctx.quadraticCurveTo(q.x+4*zoom,q.y+2*zoom,q.x+zoom,q.y+6*zoom);ctx.stroke();ellipse(q.x,q.y-12*zoom,3.4,1.6,'#e0b54a');for(let i=0;i<5;i++){let u=project(x-.45+i*.22,y+.28,6.2);ellipse(u.x,u.y,1.4,1.4,i%2?'#f2c94c':'#e8902c');}return;}
 if(k==='bench'){bx46(X,Y,pw,pd,0,8,p.c||'#a89070');return;}
 if(k==='timberset'){const along=p.dir==='x',h=46,w2=(p.span||2.2)/2,P=along?[[x,y-w2],[x,y+w2]]:[[x-w2,y],[x+w2,y]];for(let [a,b] of P)bx46(a-.1,b-.1,.2,.2,0,h,'#7a5432');let A=P[0],B=P[1];bx46(Math.min(A[0],B[0])-.12,Math.min(A[1],B[1])-.12,Math.abs(B[0]-A[0])+.24,Math.abs(B[1]-A[1])+.24,h,3.2,'#6b4426');return;}
 if(k==='ladder'){const h=p.h||50,X2=p.dir==='x'?.5:0,Y2=p.dir==='x'?0:.5;for(let o of [-.22,.22]){let a=p.dir==='x'?[x,y+o]:[x+o,y];ln46(a[0]+X2,a[1]+Y2,0,a[0],a[1],h,'#8a6038',1.8);}for(let i=1;i<8;i++){let t=i/8,zz=h*t,a=p.dir==='x'?[x+X2*(1-t),y-.22]:[x-.22,y+Y2*(1-t)],b=p.dir==='x'?[x+X2*(1-t),y+.22]:[x+.22,y+Y2*(1-t)];ln46(a[0],a[1],zz,b[0],b[1],zz,'#9a7044',1.2);}return;}
 if(k==='spoil'){for(let i=0;i<4;i++){let rr=(.8-i*.17)*s;cyl46(x+(i%2)*.06,y,rr,i*4,4.4,i%2?'#7a6a58':'#86765f');}return;}
 if(k==='oreBasket'){FURN46.basket(X,Y,pw,pd);let q=project(x,y,4.6);for(let i=0;i<4;i++)ellipse(q.x+(i-1.5)*2.2*zoom,q.y-(i%2)*zoom,1.8,1.2,i%2?'#8a4a2a':'#6a5a4a');return;}
 if(k==='pick'){ln46(x,y,0,x+.15,y-.05,22,'#7a5432',1.6);ln46(x-.25,y-.12,20,x+.4,y+.02,23,'#5a5a56',1.8);ln46(x+.3,y+.1,0,x+.42,y+.05,20,'#7a5432',1.6);return;}
 if(k==='block'){const h=p.h||9;bx46(X,Y,pw,pd,0,h,'#9e9a8e');fl46(X+.08,Y+.08,pw-.16,pd-.16,h+.05,'#b2aea2');if(p.wedges)for(let i=0;i<5;i++){let q=project(X+.2+i*(pw-.4)/4,Y+pd*.5,h+.1);ellipse(q.x,q.y,1.2,.7,'#3a3a36');}return;}
 if(k==='tripod'){const h=70;for(let a of [0,2.1,4.2]){let f=[x+Math.cos(a)*.9,y+Math.sin(a)*.9];ln46(f[0],f[1],0,x,y,h,'#7a5432',2);}ln46(x,y,h,x,y,26,'#c9b48a',.9);bx46(x-.35,y-.25,.7,.5,14,10,'#9e9a8e');return;}
 if(k==='furnaceIn'){cyl46(x,y,.5,0,18,'#8a4e32');cyl46(x,y,.36,18,6,'#7a4430');let q=project(x,y+.4,4);ellipse(q.x,q.y,3,2,'#f08a2c');return;}
}
// Wall decorations painted on the back rock faces: monks' cells, carved horseshoe (chaitya) arches, Brahmi lines, ore faces.
function caveWallProp49(p){const k=p.kind,x=p.x,y=p.y,face=p.face||'y';const F=(u,z)=>face==='y'?project(x+u,y,z):project(x,y+u,z);
 if(k==='cellDoor'){poly([F(-.45,0),F(.45,0),F(.45,26),F(-.45,26)],'#1e1a16');poly([F(-.55,26),F(.55,26),F(.55,29),F(-.55,29)],'#8f7a5c');return;}
 if(k==='arch'){ctx.strokeStyle='#7a6648';ctx.lineWidth=2.2*zoom;ctx.beginPath();for(let i=0;i<=16;i++){let a=Math.PI*i/16,q=F(-Math.cos(a)*(p.r||1.2),40+Math.sin(a)*14);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);}ctx.stroke();for(let j=0;j<5;j++){let u=-.8+j*.4;line(F(u,40),F(u,40+Math.sqrt(Math.max(0,1-(u/1.2)**2))*14),'#8a7456',.6);}return;}
 if(k==='inscription'){for(let r=0;r<3;r++)for(let i=0;i<9;i++){let q=F(-.9+i*.2,32-r*5);ctx.fillStyle='#5a4a36';ctx.fillRect(q.x,q.y,(1+(i*7+r)%3)*zoom*.8,2.6*zoom);}return;}
 if(k==='oreFace'){for(let i=0;i<9;i++){let q=F((noise17(i,x*3|0)-.5)*1.6,6+noise17(y*3|0,i)*34);ellipse(q.x,q.y,3+noise17(i,i)*3,1.6+noise17(i,2)*1.4,i%3?'#8a4a2a':'#a8683a');if(i%3===0)ellipse(q.x+1,q.y-1,.8,.8,'#e8d8b0');}return;}
 if(k==='nitreWall'){for(let i=0;i<10;i++){let q=F((noise17(i,x*3|0)-.5)*1.8,4+noise17(y*3|0,i)*26);ellipse(q.x,q.y,3+noise17(i,i)*4,1.4+noise17(i,2)*1.6,i%2?'#e9e4d6':'#d2ccb8');}return;}
 if(k==='niche'){poly([F(-.3,16),F(.3,16),F(.3,26),F(-.3,26)],'#2a241e');let q=F(0,17);ellipse(q.x,q.y,1.8,1,'#8a6a4a');return;}
}
// ---- the cached static layer ----
const caveLayer49={key:'',c:null,dx:0,dy:0,w:0,h:0},caveSpr49=new Map();let caveSprZone49='';
function caveLights49(z){const C=z.cave49;if(C.lights)return C.lights;let l=C.torches.map(([x,y])=>[x,y,22]);for(let p of C.props)if(LIGHT49[p.kind]&&p.kind!=='lantern48')l.push([p.x,p.y,LIGHT49[p.kind]]);return C.lights=l;}
function caveLit49(z,x,y){let v=0;for(let [lx,ly] of caveLights49(z))v=Math.max(v,1-Math.hypot(lx-x,ly-y)/5.5);return v;}
function caveStatic49(z){const C=z.cave49,S=caveStyle49(z),W=z.width,[r0,g0,b0]=S.floor;
 for(let y=1;y<z.height-1;y++)for(let x=1;x<W-1;x++){if(!C.mask[y*W+x])continue;let n=(noise17(x,y)-.5)*(S.dressed?5:12)+(noise17(x/3|0,y/3|0)-.5)*(S.dressed?6:16);poly([project(x-.01,y-.01),project(x+1.02,y-.01),project(x+1.02,y+1.02),project(x-.01,y+1.02)],rgb49(r0+n,g0+n-1,b0+n-3));}
 for(let y=1;y<z.height-1;y++)for(let x=1;x<W-1;x++){if(!C.mask[y*W+x])continue;
  if(S.dressed){if(noise17(x*7,y*3)>.7)line(project(x+.1,y+.2),project(x+.8,y+.25),'rgba(60,50,40,.18)',.5);continue;}
  for(let j=0;j<3;j++){let P=project(x+noise17(x*9+j,y*17),y+noise17(y*11+j,x*13));ctx.fillStyle=j===0?'rgba(170,158,128,.22)':'rgba(40,38,34,.26)';ctx.beginPath();ctx.ellipse(P.x,P.y,(1.2+noise17(j,x+y)*2.4)*zoom,(.6+noise17(x,j)*.6)*zoom,0,0,7);ctx.fill();}
  if(noise17(x*7,y*3)>.8)line(project(x+.15,y+.3),project(x+.7,y+.52),'rgba(50,46,40,.42)',.65);if(noise17(x*3,y*11)>.86){let P=project(x+.5,y+.5,1);ellipse(P.x,P.y,1.6,1,'#6e675a');}}
 for(let p of C.props)if(p.flat)try{caveProp49(p);}catch(e){}
 for(let e of C.edges)if(e.dx<0||e.dy<0)caveRockWall49(e,S);
 for(let p of C.props)if(p.wall)try{caveWallProp49(p);}catch(e){}
 for(let e of C.edges)if(e.dx>0||e.dy>0)caveRockWall49(e,S); // foreground cutaway, always below people
 // darkness away from the flames (only on what was painted), then warm pools of light around them
 if(S.dim){ctx.save();ctx.globalCompositeOperation='source-atop';ctx.fillStyle='rgba(8,7,6,'+S.dim+')';ctx.fillRect(-1e4,-1e4,2e4,2e4);ctx.restore();}
 ctx.save();ctx.globalCompositeOperation='lighter';for(let [x,y,r] of caveLights49(z)){let p=project(x,y,0),R=r/22*5.2*TW*zoom*.5;ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,.55);let g=ctx.createRadialGradient(0,0,0,0,0,R);g.addColorStop(0,'rgba(255,170,80,'+(.1+S.dim*.36).toFixed(3)+')');g.addColorStop(1,'rgba(255,150,60,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,R,0,7);ctx.fill();ctx.restore();}ctx.restore();}
function caveBox49(z){const C=z.cave49,W=z.width;if(C.box)return C.box;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let y=0;y<z.height;y++)for(let x=0;x<W;x++)if(C.mask[y*W+x]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);}return C.box=[x0-1,y0-1,x1+1,y1+1];}
function caveCached49(z){const L=caveLayer49,C=z.cave49,dpr=size.dpr||1,a=project(0,0,0),key=state.zone+'|'+zoom.toFixed(4)+'|'+dpr+'|'+heightScale42+'|'+(C.ver||0);
 if(L.key!==key){const [bx0,by0,bx1,by1]=caveBox49(z);let x0=project(bx0,by1,0).x-30*zoom,x1=project(bx1,by0,0).x+30*zoom,y0=project(bx0,by0,80).y-10*zoom,y1=project(bx1,by1,0).y+20*zoom,w=Math.ceil(x1-x0),h=Math.ceil(y1-y0);
  if(!(w>0&&h>0))return false;let s=Math.min(dpr,Math.sqrt(7e6/(w*h)));if(s<.55){L.key='';return false;}
  if(!L.c)L.c=document.createElement('canvas');let cw=Math.ceil(w*s),ch=Math.ceil(h*s);if(L.c.width!==cw||L.c.height!==ch){L.c.width=cw;L.c.height=ch;}
  let g=L.c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cw,ch);g.setTransform(s,0,0,s,-x0*s,-y0*s);
  try{withCtx37(g,()=>caveStatic49(z));}catch(e){console.warn('cave49 cache',e);L.key='';return false;}
  L.key=key;L.dx=x0-a.x;L.dy=y0-a.y;L.w=w;L.h=h;}
 ctx.drawImage(L.c,a.x+L.dx,a.y+L.dy,L.w,L.h);return true;}
// one standing prop, cached: drawn once per zoom with the cave's darkness (lighter near a flame), then blitted
function cavePropSprite49(z,p,i){if(caveSprZone49!==state.zone){caveSpr49.clear();caveSprZone49=state.zone;}
 const S=caveStyle49(z),dpr=size.dpr||1,a=project(p.x,p.y,0),r=Math.max(p.w||1,p.d||1,(p.r||.6)*2,p.span||0)/2+.6,H=(CAVEH49[p.kind]||36)*(p.s||1);let s=caveSpr49.get(i);
 if(!s||s.zoom!==zoom||s.dpr!==dpr){let L=project(p.x-r,p.y+r,0),R=project(p.x+r,p.y-r,0),T=project(p.x-r,p.y-r,H),B=project(p.x+r,p.y+r,0),ox=Math.floor(L.x-14*zoom),oy=Math.floor(T.y-16*zoom),cw=Math.ceil(R.x+14*zoom)-ox,ch=Math.ceil(B.y+10*zoom)-oy;
  const c=s?.c||document.createElement('canvas');c.width=Math.max(1,Math.ceil(cw*dpr));c.height=Math.max(1,Math.ceil(ch*dpr));const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,-ox*dpr,-oy*dpr);
  try{withCtx37(g,()=>{caveProp49(p);const d=S.dim*(1-caveLit49(z,p.x,p.y)*.85);if(d>.01){ctx.globalCompositeOperation='source-atop';ctx.fillStyle='rgba(8,7,6,'+d.toFixed(3)+')';ctx.fillRect(ox-5,oy-5,cw+10,ch+10);ctx.globalCompositeOperation='source-over';}});}catch(e){console.warn('cave49 prop',p.kind,e);}
  s={zoom,dpr,c,dx:ox-a.x,dy:oy-a.y,w:cw,h:ch};caveSpr49.set(i,s);}
 ctx.drawImage(s.c,a.x+s.dx,a.y+s.dy,s.w,s.h);}
function caveFlame49(x,y,z0,big){const t=frameTime/90+x*3.1+y*1.7,f=.82+.18*Math.sin(t)*Math.sin(t*1.7),p=project(x,y,z0);ctx.save();ctx.globalCompositeOperation='lighter';let g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,(big?24:14)*zoom*f);g.addColorStop(0,'rgba(255,190,100,'+(.32*f).toFixed(3)+')');g.addColorStop(1,'rgba(255,150,60,0)');ctx.fillStyle=g;ctx.fillRect(p.x-30*zoom,p.y-30*zoom,60*zoom,60*zoom);ctx.restore();ellipse(p.x,p.y,2.2*f,3.8*f,'#f08a2c');ellipse(p.x,p.y+.8*zoom,1.1,2,'#ffe2a0');}
const FLAMEZ49={torch:36,campfire:4,oilLamp:15,ganesh:7.4,furnaceIn:4};
function caveBats49(z){const C=z.cave49;if(!C.bats)return;const [bx0,by0,bx1,by1]=caveBox49(z),cx=C.roost?.[0]??(bx0+bx1)/2,cy=C.roost?.[1]??(by0+by1)/2-2,t=frameTime/1000;
 for(let i=0;i<C.bats;i++){let a=t*(.7+i*.09)+i*1.9,R=1.6+(i%3)*.9,x=cx+Math.cos(a)*R,y=cy+Math.sin(a*1.3)*R*.7,p=project(x,y,48+Math.sin(t*2+i)*6),f=Math.sin(t*22+i*2)*3*zoom;ctx.strokeStyle='#15120f';ctx.lineWidth=1.3*zoom;ctx.beginPath();ctx.moveTo(p.x-5*zoom,p.y-f);ctx.lineTo(p.x,p.y);ctx.lineTo(p.x+5*zoom,p.y-f);ctx.stroke();}}
function drawCave49(z){
 const C=z.cave49,S=caveStyle49(z);ctx.setTransform(size.dpr,0,0,size.dpr,0,0);ctx.fillStyle=S.bg||'#171a19';ctx.fillRect(0,0,size.w,size.h);
 if(!caveCached49(z))caveStatic49(z);
 let units=battle44?.z===state.zone?battle44.units.filter(u=>u.hp>0):caveResidents49(z),draw=[];
 C.props.forEach((p,i)=>{if(p.flat||p.wall)return;const r=Math.max(.3,Math.min(1.2,Math.max(p.w||0,p.d||0,(p.r||.5)*2)/2));draw.push({d:p.x+p.y,rect:[p.x-r,p.y-r,2*r,2*r],height:CAVEH49[p.kind]||36,fn:()=>{cavePropSprite49(z,p,i);if(FLAMEZ49[p.kind]!==undefined)caveFlame49(p.x,p.y+(p.kind==='ganesh'?.3:0),FLAMEZ49[p.kind],p.kind==='campfire');}});});
 targets=z.landmarks.map(a=>getActor(a.id)).filter(a=>a&&!hideActor45(a));
 for(let a of targets)if(a.type!=='encounter')draw.push({d:a.x+a.y,point:[a.x,a.y],fn:()=>{let p=project(a.x,a.y);ellipse(p.x,p.y,a.id==='roomExit'?7:9,a.id==='roomExit'?3:4,a.id==='roomExit'?'#eac58e80':'#f2c76e70');}});
 for(let n of z.npcs||[]){let a=getActor(n[0]);if(a)draw.push({d:a.x+a.y,point:[a.x,a.y],actor:a,fn:()=>person(a)});}
 for(let u of units)draw.push({d:u.x+u.y,point:[u.x,u.y],actor:u,fn:()=>{if(!u.battle44&&u.kind==='wolf')drawSprite21({...u,kind:'wolf',height:1,img:art21.cow});else person(u);}});
 draw.push({d:state.x+state.y,point:[state.x,state.y],actor:{x:state.x,y:state.y},player:true,fn:()=>person({x:state.x,y:state.y},true)});
 depthDraw16(draw);
 caveBats49(z);
 for(let u of units){let p=project(u.x,u.y,u.kind==='wolf'?18:39);if(p.x<0||p.x>size.w||p.y<0||p.y>size.h||Math.hypot(u.x-state.x,u.y-state.y)>12)continue;ctx.font='600 11px system-ui';ctx.textAlign='center';let text=tr47(u.name),w=ctx.measureText(text).width+12;ctx.fillStyle='#221d1ce8';ctx.fillRect(p.x-w/2,p.y-24,w,17);ctx.fillStyle=u.enemy44===false?'#b3daad':'#ffb9a0';ctx.fillText(text,p.x,p.y-12);}
 for(let a of targets)if(a.type!=='encounter'&&dist(a)<5)label(a,false);
 if(battle44){ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillStyle='#ffce83';for(let v of battle44.fx){let p=project(v.x,v.y,45+(1-v.t)*18);ctx.fillText(tr47(v.text),p.x,p.y);}}
 caveMini49(z,units);
}
function caveMini49(z,units){const sx=170/z.width,sy=115/z.height,ex=z.landmarks.find(l=>l.id==='roomExit');if(!z.cave49.mini){const c=document.createElement('canvas');c.width=170;c.height=115;const g=c.getContext('2d');g.fillStyle='#1c211e';g.fillRect(0,0,170,115);g.fillStyle=z.cave49.style==='quarry'?'#a8a294':'#736758';for(let y=0;y<z.height;y++)for(let x=0;x<z.width;x++)if(z.cave49.mask[y*z.width+x])g.fillRect(x*sx,y*sy,sx+.1,sy+.1);z.cave49.mini=c;}
 mini.drawImage(z.cave49.mini,0,0);for(let u of units){mini.fillStyle=u.enemy44===false?'#b3daad':'#e17861';mini.beginPath();mini.arc(u.x*sx,u.y*sy,2.4,0,7);mini.fill();}mini.fillStyle='#efcd87';mini.fillRect((ex?.x??16.5)*sx-2,(ex?.y??23)*sy-2,4,4);mini.fillStyle='#fff4dc';mini.beginPath();mini.arc(state.x*sx,state.y*sy,3,0,7);mini.fill();}
const spritesBase49=sprites21;sprites21=function(z){if(!z.cave49)return spritesBase49(z);let l=z.cave49.props.filter(a=>dims42[a.kind]).map(a=>({...a,height:dims42[a.kind]?.[2]||1,heading42:0,img:art21.cart}));if(!(battle44?.z===state.zone))for(let u of caveResidents49(z))l.push({...u,kind:u.kind==='wolf'?'wolf':'person',img:actor21(u.id,0,true),height:1.65});return l;};
const actorBase49=getActor;getActor=function(id){let a=actorBase49(id);if(a?.id===caves48[state.zone]?.id&&zone().cave49)return {...a,kind:'hiddenWell48'};return a;};
const renderBase49=render;render=function(){let z=zone();if(!z.cave49)return renderBase49();if(viewMode==='iso'){drawCave49(z);window.rajLoad41?.finish();return;}renderBase49();let units=battle44?.z===state.zone?battle44.units.filter(u=>u.hp>0):caveResidents49(z);caveMini49(z,units);if(battle44)for(let u of units){let a=Math.atan2(u.y-state.y,u.x-state.x)-state.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));if(u.enemy44&&Math.abs(a)>.62&&dist(u)<3&&segment16(z,state.x,state.y,u.x,u.y)){let x=a<0?22:size.w-22,y=size.h*.47;ctx.save();ctx.fillStyle='#e78b70';ctx.font='bold 21px system-ui';ctx.textAlign='center';ctx.fillText(a<0?'‹':'›',x,y);ctx.restore();}}};
const caveApply49=validate13;validate13=function(raw){let s=caveApply49(raw);s.saga050=cleanSaga50(raw.saga050);s.boons050=cleanBoons50(raw.boons050);s.codex050=cleanCodex50(raw.codex050);s.rpg050=cleanRpg80(raw.rpg050);s.faith050=cleanFaith50(raw.faith050);s.under075=cleanUnder75(raw.under075);if(Number(raw.saveSchema044||0)<49&&ZONES[s.zone]?.cave49){[s.x,s.y]=ZONES[s.zone].spawn;if(s.adventure?.encounter)delete s.adventure.encounter.world045;}return s;};

// A guard attacks only after the player approaches its visible position, no invisible encounter marker.
const awareness49=update;update=function(dt){awareness49(dt);const z=zone();if(!z.cave49||battle44||modal||busy||combat||!count('woodSword'))return;let guard=caveResidents49(z).find(u=>dist(u)<3.5&&segment16(z,state.x,state.y,u.x,u.y));if(guard)startEncounter(state.zone);};
canvas.addEventListener('pointerdown',e=>{if(battle44||modal||viewMode!=='iso'||!zone().cave49)return;let hit=caveResidents49(zone()).find(u=>{let p=project(u.x,u.y,22);return Math.hypot(p.x-e.clientX,p.y-e.clientY)<Math.max(22,28*zoom);});if(!hit)return;e.preventDefault();e.stopImmediatePropagation();if(dist(hit)<3.5&&segment16(zone(),state.x,state.y,hit.x,hit.y)){startEncounter(state.zone);return;}let p=route(hit.x,hit.y,true);if(p){path=p;pending=null;}},true);

boot39();
