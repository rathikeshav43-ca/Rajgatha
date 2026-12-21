// Build 023: seamless scenery outside the playable map. Purely visual, never part of navigation.
const edge23={zone:null,chunks:new Map(),visible:[],chunkSize:16,res:8};
function outsideDistance23(z,x,y){return Math.max(0,-x,-y,x-(z.width||48),y-(z.height||34));}
function edgeColor23(z,t,x,y){
 const d=outsideDistance23(z,x,y),coast=coastal21(z),wooded=['forest','forestfort','road'].includes(z.landscape10?.kind),hill=hill21(z)||wooded;
 const px=Math.max(0,Math.min(t.tw-1,Math.floor(x*t.res))),py=Math.max(0,Math.min(t.th-1,Math.floor(y*t.res))),i=(py*t.tw+px)*4;
 const a=[t.data[i],t.data[i+1],t.data[i+2]],water=a[2]>a[0]+4&&a[1]>a[0]+10;
 const n=noiseField22(x*.11+17,y*.11+71),m=noiseField22(x*.34+71,y*.34+17),detail=(noiseField22(x*1.5+5,y*1.5+9)-.5)*9;
 let base=rgb17(z.landscape10?.palette||'#71845b'),c;
 if(coast){const sea=rgb17('#467f8b'),deep=rgb17('#315f72'),f=smooth22(d/36),wave=Math.sin(x*4+y*2+n*5)*2.8;c=sea.map((v,k)=>v*(1-f)+deep[k]*f+(n-.5)*12+wave+detail*.35);}
 else{const relief=(n-.5)*(hill?48:29)+(m-.5)*16+detail;let rock=hill?smooth22((n-.69)/.24)*.55:0;c=base.map((v,k)=>(v+relief)*(1-rock)+[118,116,94][k]*rock);if(water){let stream=1-smooth22((d-2)/6);let w=rgb17('#5b8881');c=c.map((v,k)=>v*(1-stream)+(w[k]+(m-.5)*11+Math.sin(x*3+y*4)*2)*stream);}}
 // Match actual terrain at the seam; road/river colours taper into the scenery.
 const mix=smooth22(d/3.2);return c.map((v,k)=>Math.round(a[k]*(1-mix)+v*mix));
}
function chunk23(z,t,cx,cy){
 const key=cx+','+cy;let old=edge23.chunks.get(key);if(old){edge23.chunks.delete(key);edge23.chunks.set(key,old);return old;}
 const S=edge23.chunkSize,R=edge23.res,x0=cx*S,y0=cy*S,c=document.createElement('canvas');c.width=c.height=S*R;let g=c.getContext('2d'),im=g.createImageData(c.width,c.height);
 for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){let x=x0+(i+.5)/R,y=y0+(j+.5)/R,a=edgeColor23(z,t,x,y),k=(j*c.width+i)*4;im.data[k]=a[0];im.data[k+1]=a[1];im.data[k+2]=a[2];im.data[k+3]=255;}
 g.putImageData(im,0,0);const scenery=[];
 if(!coastal21(z)){
  // Scattered woodland and scrub in world coordinates, not camera-relative decoration.
  let wooded=['forest','forestfort','road'].includes(z.landscape10?.kind),count=wooded?9:hill21(z)?6:4;
  for(let i=0;i<count;i++){let x=x0+1+noise17(cx*91+i*17,cy*71+12)*(S-2),y=y0+1+noise17(cx*71+5,cy*91+i*17)*(S-2);if(outsideDistance23(z,x,y)<2.3)continue;let col=edgeColor23(z,t,x,y);if(col[2]>col[0]+3&&col[1]>col[0]+10)continue;let r=noise17(cx*39+i,cy*81+7),kind=r<.32?'scrub':r<.48?'banyan':'tree';let height=kind==='scrub'?.7:kind==='banyan'?2.4:2.0+r*.55;scenery.push({x,y,kind,height,img:kind==='tree'?tree17:art21[kind]});}
 }
 let out={canvas:c,x:x0,y:y0,scenery};edge23.chunks.set(key,out);while(edge23.chunks.size>120)edge23.chunks.delete(edge23.chunks.keys().next().value);return out;
}
function sceneryBackdrop23(z){
 const t=terrain22(z),S=edge23.chunkSize,R=edge23.res;if(edge23.zone!==z){edge23.zone=z;edge23.chunks.clear();}
 const corners=[unproject(-100,-130),unproject(size.w+100,-130),unproject(-100,size.h+100),unproject(size.w+100,size.h+100)],xs=corners.map(p=>p.x),ys=corners.map(p=>p.y);
 const x0=Math.floor(Math.min(...xs)/S),x1=Math.floor(Math.max(...xs)/S),y0=Math.floor(Math.min(...ys)/S),y1=Math.floor(Math.max(...ys)/S),w=t.w,h=t.h;
 ctx.fillStyle=coastal21(z)?'#467f8b':z.landscape10?.palette||'#71845b';ctx.fillRect(0,0,size.w,size.h);
 const p=project(0,0),a=project(1,0),b=project(0,1);edge23.visible=[];
 ctx.save();ctx.transform((a.x-p.x)/R,(a.y-p.y)/R,(b.x-p.x)/R,(b.y-p.y)/R,p.x,p.y);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){
  if(cx*S>=0&&cy*S>=0&&(cx+1)*S<=w&&(cy+1)*S<=h)continue;
  let c=chunk23(z,t,cx,cy);ctx.drawImage(c.canvas,c.x*R,c.y*R,S*R+.5,S*R+.5);edge23.visible.push(c);
 }
 ctx.restore();
}
const originalBackdrop23=backdrop21;backdrop21=function(z){if(z.indoor||viewMode!=='iso')return originalBackdrop23(z);sceneryBackdrop23(z);};
const originalSprites23=sprites21;sprites21=function(z){let original=originalSprites23(z);if(viewMode!=='iso'||z.indoor||edge23.zone!==z)return original;
 let extra=[];for(let c of edge23.visible)for(let a of c.scenery){let p=project(a.x,a.y);if(p.x>=-80&&p.x<=size.w+80&&p.y>=-10&&p.y<=size.h+120)extra.push(a);}
 return original.concat(extra);};

