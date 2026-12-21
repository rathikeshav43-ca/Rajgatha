// Height correction for structures without changing collision footprints, objective points or saved coordinates.
function buildingMetres42(type,name=''){if(/rock24/.test(type))return 2.7;if(type==='wall')return 4.7;if(/mosque|temple|palace|haveli|court|wada/.test(type+' '+String(name||'').toLowerCase()))return 5.6;if(/tower|bastion/.test(type+' '+String(name||'').toLowerCase()))return 6.3;if(/stone/.test(type))return 3.8;if(/hut/.test(type))return 2.35;if(/desk|chest|sacks|bed/.test(type))return type==='desk'?.83:type==='bed'?.55:.65;return 3.05;}
let heightScale42=1;const projectionBefore42=project;project=function(x,y,z=0){return projectionBefore42(x,y,z*heightScale42);};
function scoped42(f,fn){let old=heightScale42;heightScale42*=f;try{return fn()}finally{heightScale42=old;}}
const houseMetric42=house;house=function(b){if(zone().indoor)return houseMetric42(b);let type=b[4]||'house',factor=/palace|mosque|temple|haveli/.test(type)?1.48:1.68;return scoped42(factor,()=>houseMetric42(b));};
const wallMetric42=wall;wall=function(b){if(zone().indoor||b[4]==='rock24')return wallMetric42(b);return scoped42(fortProfiles31[state.zone]?2.02:1.65,()=>wallMetric42(b));};
const towerMetric42=tower31;tower31=function(x,y,r,h){return scoped42(1.63,()=>towerMetric42(x,y,r,h));};
const archMetric42=arch31;arch31=function(g){return scoped42(1.63,()=>archMetric42(g));};
const boundsOld42=bounds16;bounds16=function(o){if(o.rect){let b=boundsOld42({...o,height:(o.height||70)*1.9});return b;}let p=project(...o.point);return [p.x-145*zoom,p.y-240*zoom,p.x+145*zoom,p.y+36*zoom];};
const sceneMetric42=scene17;scene17=function(z){let s=sceneMetric42(z);return {...s,rects:s.rects.map(r=>({...r,h:(z.indoor?r.type==='wall'?3.0:buildingMetres42(r.type,r.b[5]):r.type==='wall'?(r.b[4]==='rock24'?2.7:fortProfiles31[state.zone]?4.7:2.6):buildingMetres42(r.type,r.b[5]))/M42}))};};
// Local map scale indicator. Regional distances are compressed game geography, not surveying.
const scaleMark42=document.createElement('div');scaleMark42.id='scaleMark42';scaleMark42.textContent='1 tile ≈ 1.5 m';$('mini').append(scaleMark42);
const mapMetric42=mapPanel;mapPanel=function(){mapMetric42();if(modal&&!combat){let z=zone(),w=(z.width||48)*M42,h=(z.height||34)*M42,core=oldSizes25[state.zone],coreText=core?' Settlement core ≈ '+Math.round(core[0]*M42)+' × '+Math.round(core[1]*M42)+' m.':'';$('content').insertAdjacentHTML('beforeend','<p class="note">Local playable cell ≈ '+Math.round(w)+' × '+Math.round(h)+' m at 1 tile ≈ 1.5 m.'+coreText+' Structures use approximate human-scale proportions; the regional map and historical forts remain compressed fictional layouts, not surveyed reconstructions.</p>');}};

const updateMetric42=update;update=function(dt){updateMetric42(dt);if(!modal&&!combat){$('sp').style.width=state.stamina+'%';}};
function roofed42(t){return !['wall','stone','desk','chest','sacks','bed','rock24'].includes(t);}
function gateSprites42(z){if(z.indoor)return [];return (fortGates31[state.zone]||[]).map(g=>({x:g.x+.3,y:g.y+g.len/2,kind:'gate42',gateSpan:g.len*M42,heading42:0,height:5.6}));}

// BUILD 043 — region-specific ecology and period geography. Coordinates and save schema unchanged.
// Broad vegetation references: NATMO natural vegetation map and NCERT physical environment.
// Regional landscapes are illustrative, not surveyed 17th-century reconstructions.
