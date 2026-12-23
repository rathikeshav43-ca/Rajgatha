// Keep detailed stone edges around reservoirs; natural shorelines are now painted in the shared terrain.
function waterSurface22(b){let z=zone(),natural=sea21(z,b)||z.river21?.includes(b)||(state.zone==='road'&&b[3]>=7);if(!natural){water21(b);return;}if(globalThis.Sea85?.owns?.(z,b))return;/* open sea: surf and swell come from platform/85-sea.js (this drew ~1000 unculled strokes per frame on an island cell) */let [x,y,w,d]=b;for(let i=0;i<Math.ceil(w*d*.18);i++){let u=x+.12+noise17(i,x*12)*Math.max(.1,w-.5),v=y+.12+noise17(i,y*12)*Math.max(.1,d-.24);line(project(u,v),project(Math.min(x+w-.1,u+.3+noise17(i,16)*.32),v),'#b3d4d45b',.65);}}
// Use the high-resolution sprite source for all actors, not only Shivaji.
// High resolution for in-world drawing is set in the build script; keep portrait crop dimensions unchanged.
const visualStyle22=document.createElement('style');visualStyle22.textContent='#world{image-rendering:auto}';document.head.append(visualStyle22);

