// Fort wall pieces are static too: cache them like buildings.
const wallSprites38=new Map();let wallKey38='';
const wallBefore38=wall;wall=function(b){if(!spriteOn37||viewMode!=='iso'||zone().indoor)return wallBefore38(b);let env=state.zone+'|'+zoom.toFixed(4)+'|'+size.dpr;if(env!==wallKey38){wallSprites38.clear();wallKey38=env;}
 let [x,y,w,d]=b,key=x+','+y+','+w+','+d+','+(b[4]||''),a=project(x,y,0),s=wallSprites38.get(key);
 if(!s){let L=project(x,y+d,0),R=project(x+w,y,0),B=project(x+w,y+d,0),H=170*zoom,ox=Math.floor(Math.min(L.x,a.x)-14*zoom),oy=Math.floor(Math.min(a.y,R.y,L.y)-H),ex=Math.ceil(Math.max(R.x,B.x)+14*zoom),ey=Math.ceil(Math.max(B.y,L.y,R.y)+12*zoom),cw=ex-ox,ch=ey-oy;if(cw<=0||ch<=0||cw*ch>700*700)return wallBefore38(b);
  let c=document.createElement('canvas');c.width=Math.ceil(cw*size.dpr);c.height=Math.ceil(ch*size.dpr);let g=c.getContext('2d');g.setTransform(size.dpr,0,0,size.dpr,-ox*size.dpr,-oy*size.dpr);try{withCtx37(g,()=>wallBefore38(b));}catch(e){return wallBefore38(b);}s={c,dx:ox-a.x,dy:oy-a.y,w:cw,h:ch};wallSprites38.set(key,s);if(wallSprites38.size>500)wallSprites38.delete(wallSprites38.keys().next().value);}
 else{wallSprites38.delete(key);wallSprites38.set(key,s);}
 ctx.drawImage(s.c,a.x+s.dx,a.y+s.dy,s.w,s.h);};
// Generic sprite cache for static drawings anchored at a ground point.
const spriteMaps38={};let spriteEnv38='';
function cachedAt38(kind,key,x,y,box,draw,limit=600){let env=state.zone+'|'+zoom.toFixed(4)+'|'+size.dpr;if(env!==spriteEnv38){for(let k in spriteMaps38)spriteMaps38[k].clear();spriteEnv38=env;}let map=spriteMaps38[kind]??=new Map(),a=project(x,y,0),s=map.get(key);
 if(!s){let [l,t,r,b]=box,ox=Math.floor(a.x-l),oy=Math.floor(a.y-t),cw=Math.ceil(l+r)+2,ch=Math.ceil(t+b)+2;if(cw<=0||ch<=0||cw*ch>800*800)return null;let c=document.createElement('canvas');c.width=Math.ceil(cw*size.dpr);c.height=Math.ceil(ch*size.dpr);let g=c.getContext('2d');g.setTransform(size.dpr,0,0,size.dpr,-ox*size.dpr,-oy*size.dpr);try{withCtx37(g,draw);}catch(e){return null;}s={c,dx:ox-a.x,dy:oy-a.y,w:cw,h:ch};map.set(key,s);if(map.size>limit)map.delete(map.keys().next().value);}
 else{map.delete(key);map.set(key,s);}return {s,a};}
if(typeof tower31==='function'){const towerBefore38=tower31;tower31=function(x,y,r,h){if(viewMode!=='iso'||zone().indoor)return towerBefore38(x,y,r,h);let R=r*TW*zoom*.62+14*zoom,hit=cachedAt38('tower',x+','+y+','+r+','+h,x,y,[R,(h*1.7+24)*zoom+r*TH*zoom*.6+8,R,r*TH*zoom*.6+10],()=>towerBefore38(x,y,r,h),200);if(!hit)return towerBefore38(x,y,r,h);ctx.drawImage(hit.s.c,hit.a.x+hit.s.dx,hit.a.y+hit.s.dy,hit.s.w,hit.s.h);};}
// Trees: cached once, then swayed by skewing the cached image.
tree=function(x,y){if(viewMode!=='iso'||zone().indoor)return treeBefore37(x,y);let hit=cachedAt38('tree',x+','+y,x,y,[60*zoom,150*zoom,60*zoom,24*zoom],()=>treeBefore37(x,y),900);if(!hit)return treeBefore37(x,y);let {s,a}=hit;if(!env37.ambient){ctx.drawImage(s.c,a.x+s.dx,a.y+s.dy,s.w,s.h);return;}let W=env37.weather?weather37():{wind:.3},k=Math.sin(frameTime/900+x*.9+y*.6)*(.012+W.wind*.035)+Math.sin(frameTime/370+x)*.006*W.wind;ctx.save();ctx.translate(a.x,a.y);ctx.transform(1,0,k,1,0,0);ctx.drawImage(s.c,s.dx,s.dy,s.w,s.h);ctx.restore();};
// Prefetch runs after each frame within a small time budget.
const renderBefore38=render;render=function(){let t0=performance.now();renderBefore38();let used=performance.now()-t0;/* background terrain for neighbouring cells: a small fixed slice per frame (1.5 ms on phones, up to 4 ms on PC). It used to fill each frame up to 14 ms, keeping a phone's CPU busy (heat, battery) whenever a new cell was being prepared */
 if(viewMode==='iso'&&!zone().indoor)try{prefetch38(phone45?1.5:Math.max(1,Math.min(4,12-used)));}catch(e){console.warn('prefetch',e);}};

