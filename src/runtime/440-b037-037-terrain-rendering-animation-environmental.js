// Build 037 — Terrain rendering, animation and environmental realism.
// A 24-day agricultural year (four observable seasons), regional weather (monsoon
// rain, cloud shadows, morning mist, dry-season dust, storms), baked terrain
// micro-relief and hillshade, lambert-lit escarpments with basalt strata, sun
// shadows that move through the day, animated water, trees and flags, hearth and
// workshop smoke, lit windows and street torches at night, and fireflies.
// ════════════════════════════════════════════════════════════════════════════
const SEASONLEN37=6;
season30=function(){let day=(Math.max(1,state.days)-1)%(SEASONLEN37*4),stage=Math.floor(day/SEASONLEN37);return {name:['Sowing','Monsoon growth','Ripening','Harvest / fallow'][stage],stage,growth:clamp(((day%SEASONLEN37)+state.minute/1440)/SEASONLEN37,0,.999)};};
const env37={weather:true,ambient:true};try{Object.assign(env37,JSON.parse(localStorage.getItem('rajgatha-env37')||'{}'));}catch(e){}
const RAIN37={konkan:1.35,coastal:1.25,forest:1.3,deccan:1,dravida:.9,sultanate:.6,mughal:.55};
function sn37(t,seed){let i=Math.floor(t),f=t-i,u=f*f*(3-2*f);return noise17(i,seed)*(1-u)+noise17(i+1,seed)*u;}
function vn37(x,y,seed){let ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=noise17(ix*7+seed,iy*13),b=noise17((ix+1)*7+seed,iy*13),c=noise17(ix*7+seed,(iy+1)*13),d=noise17((ix+1)*7+seed,(iy+1)*13);return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v;}
function hilly37(id){return !!fortProfiles31[id]||['hill','ridge','highland','plateau','forestfort','plateaufort','double','triple'].includes(ZONES[id]?.landscape10?.kind);}
function weatherAt37(id,hours){let z=ZONES[id];if(!z||z.indoor)return {rain:0,cloud:0,fog:0,wind:.2,dust:0,label:'Indoors'};let day=Math.floor(hours/24)+1,stage=Math.floor(((Math.max(1,day)-1)%(SEASONLEN37*4))/SEASONLEN37),h=hours%24,rf=RAIN37[region33(id)]??1;
 let base=clamp([.5,.85,.2,.03][stage]*rf,0,.95),wet=sn37(hours/6,901)*.75+sn37(hours/1.6,902)*.25,rain=clamp((wet-(1-base*.9))*2.4,0,1),cloud=clamp(base*.6+(wet-.5)*.9+rain*.4,0,1);
 let bell=Math.exp(-Math.pow((h-6.3)/1.6,2)),fog=clamp([.2,.25,.55,.45][stage]*(hilly37(id)?1.4:1)*(1-rain*.7)*bell+rain*.12,0,.75),wind=clamp(.15+.6*sn37(hours/4,903)+rain*.3,0,1),dust=stage===3?clamp((1-cloud)*(.25+wind*.6),0,1):stage===0?.12*(1-rain):0;
 let label=rain>.6?'Heavy monsoon rain':rain>.25?'Steady rain':rain>.03?'Drizzle':fog>.3?'Morning mist':cloud>.7?'Overcast':cloud>.4?'Scattered clouds':dust>.45?'Hot, dusty wind':'Clear skies';
 return {rain,cloud,fog,wind,dust,label};}
let wc37={t:-1,z:'',v:null};
function weather37(){let hours=(state.days-1)*24+state.minute/60;if(wc37.t===frameTime&&wc37.z===state.zone&&wc37.v)return wc37.v;wc37={t:frameTime,z:state.zone,v:weatherAt37(state.zone,hours)};return wc37.v;}
function forecast37(id){let out=[];for(let d=1;d<=3;d++){let day=state.days+d,hs=(day-1)*24,r=Math.max(...[9,13,17].map(h=>weatherAt37(id,hs+h).rain)),f=weatherAt37(id,hs+6.3).fog,c=weatherAt37(id,hs+13).cloud;out.push({day,text:r>.6?'Heavy rain likely':r>.25?'Rain showers':r>.03?'Passing drizzle':f>.3?'Misty morning, then clear':c>.6?'Cloudy':'Fair and dry'});}return out;}
// Cached soft sprites.
const puff37=asset21(48,48,g=>{let r=g.createRadialGradient(24,24,2,24,24,23);r.addColorStop(0,'rgba(214,210,202,1)');r.addColorStop(.55,'rgba(200,196,188,.55)');r.addColorStop(1,'rgba(190,186,178,0)');g.fillStyle=r;g.fillRect(0,0,48,48);});
const dust37=asset21(48,48,g=>{let r=g.createRadialGradient(24,24,2,24,24,23);r.addColorStop(0,'rgba(196,168,118,1)');r.addColorStop(1,'rgba(196,168,118,0)');g.fillStyle=r;g.fillRect(0,0,48,48);});
const glow37=asset21(64,64,g=>{let r=g.createRadialGradient(32,32,1,32,32,31);r.addColorStop(0,'rgba(255,214,140,1)');r.addColorStop(.35,'rgba(255,170,80,.45)');r.addColorStop(1,'rgba(255,150,60,0)');g.fillStyle=r;g.fillRect(0,0,64,64);});
const blob37=asset21(128,128,g=>{let r=g.createRadialGradient(64,64,4,64,64,63);r.addColorStop(0,'rgba(0,0,0,1)');r.addColorStop(.6,'rgba(0,0,0,.6)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);});
const mist37=asset21(128,128,g=>{let r=g.createRadialGradient(64,64,4,64,64,63);r.addColorStop(0,'rgba(236,238,236,1)');r.addColorStop(1,'rgba(236,238,236,0)');g.fillStyle=r;g.fillRect(0,0,128,128);});
// ── Terrain: baked micro-relief, soil variation and hillshade on each terrain canvas ──
function enhance37(z,t){let [ox,oy]=z.worldOffset25||[0,0],cv=t.canvas,g=cv.getContext('2d'),W=t.w,H=t.h,res=t.res,CW=cv.width,CH=cv.height;if(!CW||!CH)return;let img=g.getImageData(0,0,CW,CH),d=img.data,gw=W+1,gh=H+1,lum=new Float32Array(gw*gh),hue=new Float32Array(gw*gh),hv=new Float32Array(gw*gh),relief=false;
 for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){let v=z.world25?relief31(z,x,y):0;hv[y*gw+x]=v;if(v>0)relief=true;}
 for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){let i=y*gw+x,l=(vn37((x+ox)/6,(y+oy)/6,11)-.5)*15+(vn37((x+ox)/2.3,(y+oy)/2.3,23)-.5)*7;if(relief){let xl=Math.max(0,x-1),xr=Math.min(W,x+1),yu=Math.max(0,y-1),yd=Math.min(H,y+1),dzdx=(hv[y*gw+xr]-hv[y*gw+xl])/(xr-xl),dzdy=(hv[yd*gw+x]-hv[yu*gw+x])/(yd-yu);l+=clamp(-(dzdx*.7+dzdy*.3)*1.5,-42,42);}lum[i]=l;hue[i]=(vn37((x+ox)/9,(y+oy)/9,37)-.5);}
 for(let py=0;py<CH;py++){let fy=py/res,iy=Math.min(H-1,Math.floor(fy)),v=fy-iy;for(let px=0;px<CW;px++){let fx=px/res,ix=Math.min(W-1,Math.floor(fx)),u=fx-ix,i=iy*gw+ix,l=(lum[i]*(1-u)+lum[i+1]*u)*(1-v)+(lum[i+gw]*(1-u)+lum[i+gw+1]*u)*v,h=(hue[i]*(1-u)+hue[i+1]*u)*(1-v)+(hue[i+gw]*(1-u)+hue[i+gw+1]*u)*v,o=(py*CW+px)*4;d[o]=clamp(d[o]+l+h*14,0,255);d[o+1]=clamp(d[o+1]+l*.95+h*4,0,255);d[o+2]=clamp(d[o+2]+l*.8-h*8,0,255);}}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let n=noise17(x*31+5,y*17+3);if(n<.78)continue;let road=roadAt14(z,x+.5,y+.5);for(let k=0;k<(n>.93?3:1);k++){let px=Math.floor(x*res+noise17(x*5+k,y*9)*res*.9),py=Math.floor(y*res+noise17(x*11,y*3+k)*res*.9),o=(py*CW+px)*4;if(o<0||o>=d.length-8)continue;let dark=road?-22:n>.9?-26:18;d[o]=clamp(d[o]+dark,0,255);d[o+1]=clamp(d[o+1]+dark+(road?0:6),0,255);d[o+2]=clamp(d[o+2]+dark,0,255);if(!road&&n>.9&&py>2){let o2=o-CW*4;d[o2]=clamp(d[o2]-30,0,255);d[o2+1]=clamp(d[o2+1]-8,0,255);d[o2+2]=clamp(d[o2+2]-30,0,255);}}}
 g.putImageData(img,0,0);}
const terrainBefore37=terrain22;terrain22=function(z){let t=terrainBefore37(z);if(t&&!t.e37){t.e37=true;try{enhance37(z,t);}catch(e){console.warn('terrain detail skipped',e);}}return t;};
// Escarpments: lambert light from the north-west, basalt strata on rock, seasonal vegetation on slopes.
terrainMesh31=function(z,dx=0,dy=0){let {t,w,h,verts}=mesh31(z),base=relief31(zone(),cam.x,cam.y),range=Math.ceil(Math.max(size.w/TW,size.h/TH)/zoom)+28;
 let x0=Math.max(0,Math.floor(cam.x-dx-range)),x1=Math.min(w,Math.ceil(cam.x-dx+range)),y0=Math.max(0,Math.floor(cam.y-dy-range)),y1=Math.min(h,Math.ceil(cam.y-dy+range));
 if(x0>=x1||y0>=y1)return;let stride=w+1,pp=(x,y,hh)=>projection30(x+dx,y+dy,hh-base),col=(r,g,b)=>`rgb(${clamp(r|0,0,255)},${clamp(g|0,0,255)},${clamp(b|0,0,255)})`,veg=[[-2,8,-4],[-10,14,-8],[0,9,-6],[18,6,-12]][season30().stage];
 for(let sum=x0+y0;sum<x1+y1-1;sum++)for(let y=Math.max(y0,sum-x1+1);y<Math.min(y1,sum-x0+1);y++){let x=sum-y,i=y*stride+x,h0=verts[i],h1=verts[i+1],h2=verts[i+stride],h3=verts[i+stride+1],a=pp(x,y,h0),b=pp(x+1,y,h1),c=pp(x+1,y+1,h3),d=pp(x,y+1,h2);if(Math.max(a.x,b.x,c.x,d.x)<-3||Math.min(a.x,b.x,c.x,d.x)>size.w+3||Math.max(a.y,b.y,c.y,d.y)<-3||Math.min(a.y,b.y,c.y,d.y)>size.h+3)continue;
  let grade=Math.max(Math.abs(h1-h0),Math.abs(h2-h0),Math.abs(h3-h1),Math.abs(h3-h2));
  if(grade<.12){ctx.save();ctx.transform((b.x-a.x)/t.res,(b.y-a.y)/t.res,(d.x-a.x)/t.res,(d.y-a.y)/t.res,a.x,a.y);ctx.drawImage(t.canvas,x*t.res,y*t.res,t.res,t.res,0,0,t.res+.18,t.res+.18);ctx.restore();continue;}
  let ix=((y*t.res+Math.floor(t.res/2))*t.tw+x*t.res+Math.floor(t.res/2))*4,red=t.data[ix],green=t.data[ix+1],blue=t.data[ix+2],road=roadAt14(z,x+.5,y+.5),avg=(h0+h1+h2+h3)/4,roadPass=road&&Math.abs(y-(state.zone==='fort'?14:15.5))<2.1,rock=roadPass?0:smooth31((grade-2.2)/7),n=(noise17(x*19,y*23)-.5)*12;
  let dzdx=((h1-h0)+(h3-h2))/2,dzdy=((h2-h0)+(h3-h1))/2,shade=clamp(-(dzdx*.7+dzdy*.3)*1.45,-46,40),strata=(Math.floor(avg/11)%2?-8:5)+((avg%11)<1.3?-16:0);
  red=red*(1-rock)+(92+strata+n)*rock+veg[0]*(1-rock);green=green*(1-rock)+(87+strata+n)*rock+veg[1]*(1-rock);blue=blue*(1-rock)+(76+strata+n)*rock+veg[2]*(1-rock);
  let color=col(red+shade,green+shade,blue+shade);poly([a,b,c],color,color);poly([a,c,d],col(red+shade*.92-2,green+shade*.92-2,blue+shade*.92-2),color);
  if(rock>.65&&avg>18&&Math.floor(h0/14)!==Math.floor(h2/14))line(a,b,'#4a463ca8',.6);}};
// ── Ground pass: seasonal tint, wet ground, sun shadows and cloud shadows ──
function sun37(){let h=state.minute/60;if(h<5.6||h>18.6)return null;let u=(h-6)/12,elev=Math.max(.12,Math.sin(Math.PI*clamp(u,0,1))*1.15),az=Math.PI*(.15+.7*clamp(u,0,1));return {dx:Math.cos(az)*1.1,dy:(1-Math.sin(az))*.55+.35,len:1/Math.tan(Math.min(1.25,elev)),warm:1-Math.min(1,Math.sin(Math.PI*clamp(u,0,1))*2.2)};}
function hull37(pts){pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);let lo=[],up=[];for(let p of pts){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);}for(let i=pts.length-1;i>=0;i--){let p=pts[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p);}up.pop();lo.pop();return lo.concat(up);}
/* Cast shadows follow the sun (sun37): long at dawn and dusk, short at noon, away from the sun, none at night. Buildings and,
   since world/light.js, walls and ramparts. Each is two fills (full length + a darker 60% core) so the far end is soft. */
function shadows37(z){let s=sun37(),n=darkness();if(!s||n>.6)return;let W=env37.weather?weather37():{cloud:0},a=.2*(1-n)*(1-W.cloud*.75);if(a<.03)return;let R=26;
 const cast=(x,y,w,d,hgt,passes=[[1,.62],[.6,.5]])=>{let fp=project(x+w/2,y+d/2);if(fp.x<-300||fp.x>size.w+300||fp.y<-160||fp.y>size.h+300)return;for(let [f,al] of passes){let L=Math.min(10,hgt/26*s.len)*f,ox=s.dx*L,oy=s.dy*L;
   let pts=hull37([[x,y],[x+w,y],[x+w,y+d],[x,y+d],[x+ox,y+oy],[x+w+ox,y+oy],[x+w+ox,y+d+oy],[x+ox,y+d+oy]]);ctx.fillStyle=`rgba(18,28,22,${(a*al*1.3).toFixed(3)})`;ctx.beginPath();pts.forEach((p,i)=>{let q=project(p[0],p[1]);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);});ctx.closePath();ctx.fill();}};
 for(let b of z.buildings){let cx=b[0]+b[2]/2,cy=b[1]+b[3]/2;if(Math.abs(cx-cam.x)>R||Math.abs(cy-cam.y)>R)continue;let k=b[4],hgt=k==='stall30'?40:HEIGHT33[k]?Math.min(90,HEIGHT33[k]*.7):k==='palace'?68:k==='stone'?42:36;cast(b[0],b[1],b[2],b[3],hgt);}
 if(!z.indoor&&typeof wallDrawH16==='function')for(let b of z.walls){if(b[4]==='parapet44'||b[4]==='caveRock49')continue;let cx=b[0]+b[2]/2,cy=b[1]+b[3]/2;if(Math.abs(cx-cam.x)>R+b[2]/2||Math.abs(cy-cam.y)>R+b[3]/2)continue;cast(b[0],b[1],b[2],b[3],wallDrawH16(b[4])*.8,[[1,.85]]);}}
/* Cloud shadows and fog banks (effects37) are anchored in WORLD coordinates and drift at a fixed speed. They used to be
   placed relative to the camera (modulo a 90-tile span) and drift at a wind-scaled t*speed: as Shivaji climbed, the
   ground under each camera-relative blob changed, so large dark/light patches bobbed up and down the screen, and any
   change in wind or region teleported them. atmo45 returns the nearest copy of a periodic world-anchored blob. */
let gold37=null; // cached golden-hour gradient (effects37)
function atmo45(i,salt,span,vx,vy){let t=frameTime/1000,o=zone().worldOffset25||[0,0],cx=cam.x+o[0],cy=cam.y+o[1],bx=(hash33(salt+'x'+i)%1000)/1000*span+t*vx,by=(hash33(salt+'y'+i)%1000)/1000*span+t*vy;bx+=span*Math.round((cx-bx)/span);by+=span*Math.round((cy-by)/span);return [bx-o[0],by-o[1]];}
function cloudShadows37(){if(!env37.weather)return;let W=weather37(),n=darkness();if(W.cloud<.15||n>.6)return;ctx.globalAlpha=W.cloud*.2*(1-n);for(let i=0;i<7;i++){let [bx,by]=atmo45(i,'c',90,.22,-.1),r=7+(i%3)*3.5,p=project(bx,by),ww=r*TW*zoom,hh=r*TH*zoom;ctx.drawImage(blob37,p.x-ww/2,p.y-hh/2,ww,hh);}ctx.globalAlpha=1;}
function seasonTint37(){let s=season30(),C=[[105,150,72,.05],[52,128,58,.11],[128,148,64,.05],[198,158,88,.12]],a=C[s.stage],b=C[(s.stage+1)%4],k=s.growth>.75?(s.growth-.75)/.25:0,c=a.map((v,i)=>v+(b[i]-v)*k);ctx.fillStyle=`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${c[3].toFixed(3)})`;ctx.fillRect(0,0,size.w,size.h);if(env37.weather){let W=weather37();if(W.rain>.02||W.cloud>.6){ctx.fillStyle=`rgba(28,44,54,${(W.rain*.13+Math.max(0,W.cloud-.6)*.08).toFixed(3)})`;ctx.fillRect(0,0,size.w,size.h);}}}
const paintBefore37=paintTerrain22;paintTerrain22=function(z){paintBefore37(z);if(viewMode!=='iso'||z.indoor)return;try{seasonTint37();shadows37(z);cloudShadows37();}catch(e){}};
// ── Animated trees, water and flags ──
const treeBefore37=tree;tree=function(x,y){if(!env37.ambient||viewMode!=='iso'||zone().indoor)return treeBefore37(x,y);let p=project(x,y),W=env37.weather?weather37():{wind:.3},k=Math.sin(frameTime/900+x*.9+y*.6)*(.012+W.wind*.035)+Math.sin(frameTime/370+x)*.006*W.wind;ctx.save();ctx.translate(p.x,p.y);ctx.transform(1,0,k,1,0,0);ctx.translate(-p.x,-p.y);try{treeBefore37(x,y);}finally{ctx.restore();}};
const waterBefore37=waterSurface22;waterSurface22=function(b){waterBefore37(b);if(!env37.ambient||viewMode!=='iso'||zone().indoor)return;let [x,y,w,d]=b;if(Math.abs(x+w/2-cam.x)>w/2+30||Math.abs(y+d/2-cam.y)>d/2+30)return;let t=frameTime/1000,area=w*d,n=Math.min(9,Math.ceil(area*.05));
 for(let i=0;i<n;i++){let u=(noise17(i*13+Math.floor(x),Math.floor(y))+t*.025*(1+i%3))%1,v=(noise17(i*7,Math.floor(x)+Math.floor(y)*3)+Math.sin(t*.4+i)*.04+1)%1,px=x+u*w,py=y+v*d;if(Math.abs(px-cam.x)>28||Math.abs(py-cam.y)>28)continue;let p=project(px,py),a=Math.max(0,Math.sin(t*1.6+i*2.1))*.42;if(a<.04)continue;ctx.strokeStyle=`rgba(236,246,250,${a.toFixed(2)})`;ctx.lineWidth=1.1*zoom;ctx.beginPath();ctx.moveTo(p.x-5*zoom,p.y);ctx.lineTo(p.x+5*zoom,p.y);ctx.stroke();}
 if(env37.weather){let W=weather37();if(W.rain>.05){let m=Math.min(14,Math.ceil(area*.06*W.rain));for(let i=0;i<m;i++){let slot=Math.floor(t*1.4+i*.37),age=(t*1.4+i*.37)%1,px=x+noise17(slot*3+i,Math.floor(x))*w,py=y+noise17(slot*5+i,Math.floor(y))*d;if(Math.abs(px-cam.x)>24||Math.abs(py-cam.y)>24)continue;let p=project(px,py);ctx.strokeStyle=`rgba(220,235,240,${((1-age)*.5).toFixed(2)})`;ctx.lineWidth=.8;ctx.beginPath();ctx.ellipse(p.x,p.y,(2+age*7)*zoom,(1+age*3.5)*zoom,0,0,Math.PI*2);ctx.stroke();}}}};
const landmarkBefore37=landmark;landmark=function(a){if(a.type==='flag'&&viewMode==='iso'){let p=project(a.x,a.y);ellipse(p.x,p.y+2*zoom,8,3,'#1a261d55');flag33(a.x,a.y,0,34,'#e2781c');return;}landmarkBefore37(a);};
// ── Building sprite cache: static buildings are drawn once per zoom level into an offscreen
// canvas and then blitted, so denser towns cost far less to render each frame. Animated
// buildings (temples, wells, workshops, stalls, town offices, building sites) are still drawn live.
const CACHE37=new Set(['home33','hut33','haveli33','barrack33','mosque33','stepwell33','school33','granary33','chhatri33','godown33','rest33','house','stone','palace','stable']);
const REDIR_M37=['beginPath','moveTo','lineTo','closePath','fill','stroke','arc','arcTo','ellipse','rect','fillRect','strokeRect','clearRect','quadraticCurveTo','bezierCurveTo','save','restore','translate','transform','setTransform','resetTransform','scale','rotate','drawImage','createLinearGradient','createRadialGradient','createPattern','fillText','strokeText','measureText','clip','setLineDash','getLineDash','getTransform','putImageData','getImageData'].filter(k=>typeof CanvasRenderingContext2D.prototype[k]==='function');
const REDIR_P37=['fillStyle','strokeStyle','lineWidth','globalAlpha','font','textAlign','textBaseline','lineCap','lineJoin','miterLimit','globalCompositeOperation','shadowBlur','shadowColor','shadowOffsetX','shadowOffsetY','lineDashOffset','filter','imageSmoothingEnabled'];
function withCtx37(g,fn){for(const k of REDIR_M37)ctx[k]=g[k].bind(g);for(const k of REDIR_P37)Object.defineProperty(ctx,k,{configurable:true,get(){return g[k]},set(v){g[k]=v}});try{fn();}finally{for(const k of REDIR_M37)delete ctx[k];for(const k of REDIR_P37)delete ctx[k];}}
const sprites37=new Map();let spriteKey37='',spriteOn37=true;
function spriteFlush37(){sprites37.clear();}
const houseBefore37=house;house=function(b){if(!spriteOn37||viewMode!=='iso'||!CACHE37.has(b[4])||zone().indoor)return houseBefore37(b);
 let env=state.zone+'|'+zoom.toFixed(4)+'|'+size.dpr+'|'+(state.market029?Object.keys(state.market029.industries||{}).length:0);if(env!==spriteKey37){sprites37.clear();spriteKey37=env;}
 let [x,y,w,d]=b,key=x+','+y+','+w+','+d+','+b[4]+','+(b[5]||'')+','+(b[6]||'')+','+(b[7]||''),a=project(x,y,0),s=sprites37.get(key);
 if(!s){let L=project(x,y+d,0),R=project(x+w,y,0),B=project(x+w,y+d,0),H=(b[4]==='mosque33'?260:b[4]==='palace'?245:b[4]==='haveli33'?200:185)*zoom,ox=Math.floor(Math.min(L.x,a.x)-30*zoom),oy=Math.floor(Math.min(a.y,R.y,L.y)-H),ex=Math.ceil(Math.max(R.x,B.x)+30*zoom),ey=Math.ceil(Math.max(B.y,L.y,R.y)+30*zoom),cw=ex-ox,ch=ey-oy;
  if(cw<=0||ch<=0||cw*ch>900*900)return houseBefore37(b);
  let c=document.createElement('canvas');c.width=Math.ceil(cw*size.dpr);c.height=Math.ceil(ch*size.dpr);let g=c.getContext('2d');g.setTransform(size.dpr,0,0,size.dpr,-ox*size.dpr,-oy*size.dpr);
  try{withCtx37(g,()=>houseBefore37(b));}catch(e){spriteOn37=false;console.warn('sprite cache disabled',e);return houseBefore37(b);}
  s={c,dx:ox-a.x,dy:oy-a.y,w:cw,h:ch};sprites37.set(key,s);if(sprites37.size>200)sprites37.delete(sprites37.keys().next().value);}
 else{sprites37.delete(key);sprites37.set(key,s);}
 ctx.drawImage(s.c,a.x+s.dx,a.y+s.dy,s.w,s.h);};
const handleBefore37fx=handle;handle=function(action){let r=handleBefore37fx(action);spriteFlush37();return r;};
// ── Particles: dust behind running feet and hooves ──
let dust37s=[],dustClock37=0;
const updateBefore37=update;update=function(dt){let x=state.x,y=state.y;updateBefore37(dt);if(modal||zone().indoor||viewMode!=='iso')return;let moved=Math.hypot(state.x-x,state.y-y),s=season30().stage,W=env37.weather?weather37():{rain:0};dustClock37+=dt;
 if(env37.weather&&moved>dt*4&&(s===3||s===0)&&W.rain<.03&&(state.horse||sprinting30)&&dustClock37>.07){dustClock37=0;dust37s.push({x:state.x-(state.x-x)*2,y:state.y-(state.y-y)*2,age:0});if(dust37s.length>40)dust37s.shift();}
 for(let p of dust37s)p.age+=dt/.9;dust37s=dust37s.filter(p=>p.age<1);};
// ── After the scene: smoke, golden hour, night lamps, fireflies and weather ──
function resid37(k,name){return k==='home33'||k==='haveli33'||k==='hut33'||k==='barrack33'||(k==='house'&&/dwelling|household|cottage|farmhouse|residence|home/i.test(name||''));}
function roofZ37(b){let k=b[4];return k==='haveli33'?70:k==='hut33'?42:k==='barrack33'?40:k==='home33'?50:52;}
function smoke37(e,t,wind){let N=6,period=e.k==='steam'?3.2:5.4,seed=(hash33(Math.round(e.x*10)+':'+Math.round(e.y*10))%100)/100,s=e.s||.6;for(let i=0;i<N;i++){let age=(t/period+i/N+seed)%1,p=project(e.x+wind*age*1.9,e.y-wind*age*.8,e.z+age*62),r=(3+age*11)*zoom*(.7+s*.5);ctx.globalAlpha=(1-age)*(e.k==='steam'?.26:.34)*Math.min(1,s+.2);ctx.drawImage(puff37,p.x-r,p.y-r,r*2,r*2);}ctx.globalAlpha=1;}
function effects37(){let z=zone(),t=frameTime/1000,n=darkness(),W=env37.weather?weather37():{rain:0,cloud:0,fog:0,wind:.3,dust:0},h=state.minute/60;ctx.setTransform(size.dpr,0,0,size.dpr,0,0);
 let R=22,near=[];for(let b of z.buildings){let cx=b[0]+b[2]/2,cy=b[1]+b[3]/2;if(Math.abs(cx-cam.x)<R&&Math.abs(cy-cam.y)<R)near.push(b);}
 if(env37.ambient){let em=emit37.slice(0,14),cook=(h>=6&&h<8.6)||(h>=17.4&&h<20.6);if(cook)for(let b of near){if(em.length>=22)break;if(!resid37(b[4],b[5]))continue;if((b._h37??=hash33(b[0]*13+':'+b[1]*7))%100>30)continue;em.push({x:b[0]+b[2]*.7,y:b[1]+b[3]*.3,z:roofZ37(b),k:'smoke',s:.45});}
  let wind=.4+W.wind*1.4;for(let e of em)smoke37(e,t,wind);}
 for(let p of dust37s){let q=project(p.x,p.y,3+p.age*9),r=(4+p.age*13)*zoom;ctx.globalAlpha=(1-p.age)*.32;ctx.drawImage(dust37,q.x-r,q.y-r,r*2,r*2);}ctx.globalAlpha=1;
 /* golden hour: a warm grade that deepens toward the horizon (top of the screen), on top of the warm-lit slopes baked by world/light.js */
 let sun=sun37();if(sun&&sun.warm>.05&&n<.5){if(!gold37||gold37.h!==size.h){let g=ctx.createLinearGradient(0,0,0,size.h);g.addColorStop(0,'rgba(255,150,70,1)');g.addColorStop(1,'rgba(255,190,110,.55)');gold37={g,h:size.h};}ctx.globalAlpha=Math.min(1,sun.warm*.11);ctx.fillStyle=gold37.g;ctx.fillRect(0,0,size.w,size.h);ctx.globalAlpha=1;}
 if(env37.weather&&(W.cloud>.05||W.rain>0)){ctx.fillStyle=`rgba(36,46,58,${(W.cloud*.07+W.rain*.11).toFixed(3)})`;ctx.fillRect(0,0,size.w,size.h);}
 if(n>.18&&env37.ambient){ctx.save();ctx.globalCompositeOperation='lighter';for(let b of near){let k=b[4],hs=(b._g37??=hash33(b[0]*7+':'+b[1]*11))%100,civic=/^(temple|mosque|chavdi|rest|school)33$/.test(k)||k==='palace';if(!(resid37(k,b[5])||civic||k==='ws35'||k==='stall30'))continue;if(!civic&&hs>68)continue;let fl=.85+.15*Math.sin(t*7+hs),p=project(b[0]+b[2]*(.3+(hs%40)/100),b[1]+b[3]+.03,14),r=(civic?20:12)*zoom;ctx.globalAlpha=n*(civic?.55:.42)*fl;ctx.drawImage(glow37,p.x-r,p.y-r,r*2,r*2);let g=project(b[0]+b[2]/2,b[1]+b[3]+.7,0);ctx.globalAlpha=n*.18*fl;ctx.drawImage(glow37,g.x-26*zoom,g.y-9*zoom,52*zoom,18*zoom);}
  for(let q of plan33[state.zone]?.quarters||[]){let [x,y]=q.hub;if(Math.abs(x-cam.x)>R||Math.abs(y-cam.y)>R)continue;let p=project(x,y,26),fl=.8+.2*Math.sin(t*9+x);ctx.globalAlpha=n*.7*fl;ctx.drawImage(glow37,p.x-30*zoom,p.y-30*zoom,60*zoom,60*zoom);}
  ctx.restore();for(let q of plan33[state.zone]?.quarters||[]){let [x,y]=q.hub;if(Math.abs(x-cam.x)>R||Math.abs(y-cam.y)>R)continue;let a=project(x,y,0),b=project(x,y,24);line(a,b,'#4a3524',1.6);ellipse(b.x,b.y-2*zoom,2.2,3.2,`rgba(255,${190+Math.round(40*Math.sin(t*11+x))},90,${Math.min(1,n*1.4).toFixed(2)})`);}
  let s=season30().stage;if(n>.55&&(s===1||s===2)){ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<18;i++){let fx=cam.x+(noise17(i,41)-.5)*20+Math.sin(t*.5+i)*1.2,fy=cam.y+(noise17(i,43)-.5)*20+Math.cos(t*.4+i*1.3)*1.1,p=project(fx,fy,8+Math.sin(t*1.3+i)*5),a=Math.pow(Math.max(0,Math.sin(t*2+i*1.7)),3);if(a<.05)continue;ctx.globalAlpha=a*.9;ctx.drawImage(glow37,p.x-4*zoom,p.y-4*zoom,8*zoom,8*zoom);circle(p.x,p.y,.9,'#efffa0');}ctx.restore();}}
 if(!env37.weather)return;
 if(W.fog>.02){ctx.globalAlpha=Math.min(.6,W.fog*.55);for(let i=0;i<6;i++){let [bx,by]=atmo45(i,'f',70,.08,0),p=project(bx,by,8),ww=(16+(i%3)*6)*TW*zoom,hh=ww*.42;ctx.drawImage(mist37,p.x-ww/2,p.y-hh/2,ww,hh);}ctx.globalAlpha=1;ctx.fillStyle=`rgba(224,228,226,${(W.fog*.3).toFixed(3)})`;ctx.fillRect(0,0,size.w,size.h);}
 if(W.dust>.12&&n<.4){ctx.fillStyle=`rgba(206,176,120,${(W.dust*.45).toFixed(2)})`;for(let i=0;i<46;i++){let x=((noise17(i,61)*size.w)+t*(40+W.wind*90))%size.w,y=(noise17(i,67)*size.h+Math.sin(t*.8+i)*18+size.h)%size.h;ctx.fillRect(x,y,1.6,1.6);}}
 if(W.rain>.02){let N=Math.min(420,Math.round(W.rain*size.w*size.h/4200)),sx=-(.3+W.wind)*7,sp=900;ctx.strokeStyle=`rgba(205,215,228,${(.22+W.rain*.22).toFixed(2)})`;ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<N;i++){let a=noise17(i,71),b=noise17(i,73),c=noise17(i,79),x=((a*(size.w+200)+t*(W.wind+.3)*260)%(size.w+200))-100,y=((b*(size.h+120)+t*sp*(.8+c*.4))%(size.h+120))-60;ctx.moveTo(x,y);ctx.lineTo(x+sx,y-15-c*6);}ctx.stroke();
  for(let i=0;i<Math.round(24*W.rain);i++){let slot=Math.floor(t*2+i*.29),age=(t*2+i*.29)%1,px=cam.x+(noise17(slot,i)-.5)*22,py=cam.y+(noise17(i,slot)-.5)*22;if(!physicalFree(z,px,py))continue;let p=project(px,py);ctx.strokeStyle=`rgba(220,230,236,${((1-age)*.45).toFixed(2)})`;ctx.beginPath();ctx.ellipse(p.x,p.y,(1+age*4)*zoom,(.5+age*2)*zoom,0,0,Math.PI*2);ctx.stroke();}
  if(W.rain>.72){let k=Math.floor(t/6),f=noise17(k,97),age=t%6;if(f>.86&&age<.32){ctx.fillStyle=`rgba(235,240,255,${((.32-age)*1.1).toFixed(2)})`;ctx.fillRect(0,0,size.w,size.h);}}}}
const renderBefore37=render;render=function(){emit37.length=0;renderBefore37();if(viewMode!=='iso'||zone().indoor)return;try{effects37();}catch(e){}};
// Season and sky in the readout.
const toolsBefore37=toolsRefresh;toolsRefresh=function(){toolsBefore37();if(!env37.weather||zone().indoor)return;let el=$('worldReadout'),W=weather37();if(el&&W.label!=='Clear skies')el.textContent+=' · '+W.label;};
// The closing judgement also reports on the realm’s settlements.
const endingBefore37=ending13;ending13=function(){endingBefore37();try{let sw=towns37().filter(id=>gov37(id).sw),pop=sw.reduce((a,id)=>a+town37(id).pop,0),w=sw.length?Math.round(sw.reduce((a,id)=>a+town37(id).W,0)/sw.length):0,built=towns37().reduce((a,id)=>a+(town37(id).done||[]).filter(d=>d.by==='player').length,0);$('content').insertAdjacentHTML('beforeend',`<h3>Settlements of Swarajya</h3>${rrow('Towns and forts',sw.length)}${rrow('Population (game estimate)',fmt37(pop))}${rrow('Average wellbeing',w+'/100')}${rrow('Works you commissioned (recent)',built)}`);}catch(e){}};


// ── pui.js ──

// ════════════════════════════════════════════════════════════════════════════
