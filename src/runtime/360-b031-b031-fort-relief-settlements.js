/* [B031] FORT RELIEF & SETTLEMENTS */
const fortProfiles31={fort:[23,27,195,7],torna:[45,31,310,9],rajgad:[45,31,280,12],raigad:[45,31,350,10],pratapgad:[45,31,300,10],panhala:[45,31,190,15],vishalgad:[45,31,295,9],purandar:[45,31,285,12],sinhagad:[45,31,310,10],salher:[45,31,350,11],gingee:[45,31,260,13]};
const fortName31={fort:['Maha Darwaza','Fort passage'],torna:['Kothi Darwaza','Bini Darwaza'],raigad:['Maha Darwaza','Secondary gateway']};
function smooth31(n){n=clamp(n,0,1);return n*n*(3-2*n);}
// Terrain is level where the settlement stands; layered escarpments drop beyond the fortified crest.
// Lower bazaar and farming terrace is deliberately distinct from the defensible upper plateau.
const ridges31={torna:[{x0:44,x1:57,y0:23,y1:28,name:'Machi ridge'}],rajgad:[{x0:44,x1:57,y0:23,y1:28,name:'Southern machi'},{x0:44,x1:56,y0:4,y1:9,name:'Eastern machi'}],raigad:[{x0:44,x1:56,y0:23,y1:29,name:'Watch terrace'}],pratapgad:[{x0:44,x1:55,y0:23,y1:28,name:'Lower fort terrace'}]};
function reliefLocal31(id,x,y){let p=fortProfiles31[id];if(!p)return 0;let [ex,ey,top,run]=p,dx=Math.max(1-x,x-ex,0),dy=Math.max(1-y,y-ey,0),d=Math.hypot(dx,dy),lower=top*.24;
 let gateY=id==='fort'?14:15.5;let approach=Math.exp(-Math.pow((y-gateY)/3.8,2));let slopeWidth=4.6+approach*run;
 let shelf=lower*(1-smooth31((d-20)/(run+10))),core=(top-lower)*(1-smooth31(d/slopeWidth));
 let rock=(Math.sin(x*.62+y*.29)*11+Math.sin(y*.91-x*.25)*7+Math.sin(x*1.77+y*.89)*3)*Math.sin(Math.PI*clamp(d/slopeWidth,0,1));
 let height=Math.max(0,shelf+core+rock);for(let a of ridges31[id]||[]){let dd=Math.hypot(Math.max(a.x0-x,x-a.x1,0),Math.max(a.y0-y,y-a.y1,0)),rh=top*(.88-.18*clamp((x-a.x0)/(a.x1-a.x0),0,1));height=Math.max(height,lower+(rh-lower)*(1-smooth31(dd/3.8))-(dd>3.8?lower*smooth31((dd-3.8)/5):0));}let pad=terracePads32[id];if(pad){let [px,py,pw,ph]=pad.rect,dd=Math.hypot(Math.max(px-x,x-px-pw,0),Math.max(py-y,y-py-ph,0));height=height+(pad.height-height)*(1-smooth31(dd/5));}return height;
}

const plots30={},people30={},gates30={},farm30={};
function priority31(a){return a.kind==='guild'?-100:a.z==='khanderi'&&['fish','naval','wood'].includes(a.kind)?-90+['fish','naval','wood'].indexOf(a.kind):CITY29[a.z][2].includes(a.kind)?-10:COMMON29.indexOf(a.kind)>=0?10+COMMON29.indexOf(a.kind):30;}
const overlap30=(a,b,m=0)=>a[0]-m<b[0]+b[2]&&a[0]+a[2]+m>b[0]&&a[1]-m<b[1]+b[3]&&a[1]+a[3]+m>b[1];
// Add actual traversable machi / lookout spurs, preserving existing core story locations.
for(let [id,rs] of Object.entries(ridges31)){let z=ZONES[id];for(let r of rs){let x0=r.x0,x1=r.x1,y0=r.y0,y1=r.y1;let wallIndex=z.walls.findIndex(b=>b[0]===44&&b[2]===1&&b[1]<y0&&b[1]+b[3]>y1);if(wallIndex<0)continue;let old=z.walls[wallIndex],end=old[1]+old[3];let additions=[[x0,y0,x1-x0,1],[x0,y1,x1-x0,1],[x1,y0,1,y1-y0+1]];if(additions.some(a=>z.buildings.some(b=>overlap30(a,b,.1))||protected10(id,z).some(p=>boxHas(p[0],p[1],a))))continue;z.walls.splice(wallIndex,1,[44,old[1],1,y0-old[1]+1],[44,y1,1,end-y1],...additions);z.trees=z.trees.filter(p=>!additions.some(b=>boxHas(p[0],p[1],b)));for(let x=x0-1;x<=x1-1;x++)mark25(z,x,(y0+y1)/2,0);navCache12.delete(z);reachable16.delete(z);terrainCache22.delete(z);}}
