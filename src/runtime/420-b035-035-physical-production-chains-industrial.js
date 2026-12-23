// Build 035 — Physical production chains and industrial development.
// Raw materials are extracted by the local labour force (fields, forests, quarries,
// mines and the sea). Workshops standing on actual plots convert inputs into
// intermediate and finished goods, staffed from the town's artisans. Shortages
// stop production and raise bazaar prices; surpluses are exported, lower prices
// and fill the town purse. Bullock carts carry goods between sites.
// ════════════════════════════════════════════════════════════════════════════
let emit37=[];
const RES35={grain:'Food grain',flour:'Flour',rawCotton:'Raw cotton',cottonYarn:'Cotton yarn',dhoti:'Woven cloth',dyedCotton:'Indigo-dyed cloth',sugarcane:'Sugarcane',jaggery:'Jaggery',oilseed:'Oilseed',oil:'Lamp & cooking oil',timber:'Timber',planks:'Sawn planks',bamboo:'Bamboo',basket:'Baskets',clay:'Clay',bricks:'Fired bricks',clayPot:'Clay pots',stone:'Dressed stone',lime:'Lime mortar',ironOre:'Iron ore',steelStock:'Wootz steel',arms:'Arms & matchlocks',copper:'Copper',brassVessel:'Brass & copper vessels',hides:'Hides',leatherRoll:'Tanned leather',fish:'Fresh fish',seaSalt:'Sea salt',driedFish:'Salted fish',coir:'Coconut coir',rope:'Rope',shipFittings:'Ship fittings',indigo:'Indigo',paper:'Paper'};
const PRICE35={flour:3,sugarcane:1,oilseed:2,clay:1,stone:2,ironOre:3,fish:2,hides:3,coir:1,bamboo:1,planks:3,bricks:2,lime:3,arms:14};
const WS35={
 mill:{name:'Grain mill (chakki)',in:{grain:2},out:{flour:2},base:6,crew:25,art:'mill'},
 spin:{name:'Spinning yard (charkha)',in:{rawCotton:2},out:{cottonYarn:2},base:4,crew:40,art:'spin'},
 loom:{name:'Handloom weavers',in:{cottonYarn:2},out:{dhoti:1},base:3,crew:45,art:'loom'},
 dye:{name:'Indigo dye vats',in:{cottonYarn:1,indigo:1},out:{dyedCotton:1},base:2,crew:25,art:'dye',smoke:.4},
 gur:{name:'Jaggery boiling house',in:{sugarcane:3},out:{jaggery:1},base:3,crew:25,art:'gur',smoke:1},
 ghani:{name:'Oil press (ghani)',in:{oilseed:2},out:{oil:1},base:3,crew:20,art:'ghani'},
 saw:{name:'Sawpit & carpentry',in:{timber:1},out:{planks:2},base:4,crew:20,art:'saw'},
 kiln:{name:'Brick kiln',in:{clay:2,timber:1},out:{bricks:3},base:4,crew:25,art:'kiln',smoke:1},
 lime:{name:'Lime kiln',in:{stone:2,timber:1},out:{lime:2},base:3,crew:20,art:'lime',smoke:.9},
 potter:{name:'Potters’ wheels',in:{clay:2},out:{clayPot:2},base:3,crew:20,art:'potter',smoke:.35},
 forge:{name:'Smelter & forge',in:{ironOre:2,timber:1},out:{steelStock:1},base:2,crew:30,art:'forge',smoke:1},
 armoury:{name:'Armoury (shilekhana)',in:{steelStock:1,timber:1},out:{arms:1},base:1.5,crew:30,art:'forge',smoke:.7},
 brass:{name:'Coppersmiths (tambat ali)',in:{copper:2},out:{brassVessel:1},base:2,crew:20,art:'brass',smoke:.3},
 tannery:{name:'Tannery',in:{hides:2},out:{leatherRoll:1},base:2,crew:20,art:'tannery'},
 curing:{name:'Fish curing yard',in:{fish:2,seaSalt:1},out:{driedFish:2},base:4,crew:25,art:'curing'},
 rope:{name:'Ropewalk',in:{coir:2},out:{rope:1},base:3,crew:20,art:'rope'},
 yard:{name:'Shipyard',in:{planks:3,rope:1},out:{shipFittings:1},base:1,crew:50,art:'yard'},
 paper:{name:'Paper makers (kagzi)',in:{rawCotton:1},out:{paper:2},base:2,crew:25,art:'paper'},
 basket:{name:'Bamboo basketry',in:{bamboo:2},out:{basket:2},base:3,crew:15,art:'basket'}
};
const WSORDER35=['mill','spin','saw','kiln','lime','forge','potter','gur','ghani','brass','tannery','curing','rope','paper','basket','loom','dye','armoury','yard'];
const RAWP35={
 pune:{rawCotton:2,sugarcane:1.5,oilseed:1.5,clay:2,timber:.8,stone:.6},chakan:{oilseed:2,copper:1.5,clay:1,sugarcane:1},ahmadnagar:{copper:1.5,ironOre:1,oilseed:1.5,clay:1.5,rawCotton:1},
 raireshwar:{hides:1.5,timber:.5},fort:{clay:1.5,bamboo:1,rawCotton:1,timber:.8},torna:{timber:2,hides:1,stone:1.5},rajgad:{timber:1.5,stone:1.5,ironOre:.5},purandar:{timber:1,stone:1.5},
 sinhagad:{timber:1.2,hides:1.5,stone:1.2},salher:{hides:2,stone:1},panhala:{sugarcane:2.5,oilseed:1.5,stone:1.2},vishalgad:{hides:1.5,bamboo:1.5,timber:1},raigad:{timber:1.5,stone:1.5,clay:.8},
 janjira:{seaSalt:2,coir:1.5},khanderi:{seaSalt:1,coir:1},sindhudurg:{seaSalt:1.5,coir:1.5,timber:1.5},javli:{timber:3,bamboo:2.5},pratapgad:{timber:2.5,bamboo:2},
 agra:{indigo:2,clay:2.5,rawCotton:1,stone:1.5},aurangabad:{rawCotton:2,clay:1.5,copper:.5},bijapur:{stone:2,clay:1.5,copper:1,rawCotton:1},golconda:{ironOre:2,stone:2,rawCotton:1.5,indigo:1},
 surat:{rawCotton:1.5,indigo:1.5,seaSalt:1.5,coir:1,clay:1},bombay:{seaSalt:2,coir:2,timber:1},gingee:{rawCotton:2,indigo:1.5,clay:1,stone:1},vellore:{ironOre:1.5,copper:1,stone:1},bangalore:{rawCotton:2,sugarcane:1.5,oilseed:1.5,timber:1,clay:1}};
const WSINIT35={pune:['spin','loom','ghani','gur','kiln','potter'],chakan:['ghani','brass','mill'],ahmadnagar:['forge','brass','ghani','mill','kiln'],raireshwar:['tannery','mill'],fort:['mill','potter','basket'],
 torna:['saw','tannery'],rajgad:['armoury','saw','lime'],purandar:['mill','saw','lime'],sinhagad:['tannery','saw'],salher:['tannery','mill'],panhala:['gur','ghani','mill'],vishalgad:['tannery','basket'],
 raigad:['armoury','saw','lime','mill'],janjira:['curing','rope'],khanderi:['curing'],sindhudurg:['yard','rope','curing','saw'],javli:['saw','basket'],pratapgad:['saw','basket'],
 agra:['loom','dye','potter','kiln','paper','brass','mill'],aurangabad:['paper','spin','loom','dye','kiln'],bijapur:['brass','forge','loom','lime','mill','kiln'],golconda:['forge','spin','dye','lime','mill'],
 surat:['spin','loom','dye','curing','rope','yard'],bombay:['curing','rope','yard','saw'],gingee:['spin','loom','dye','mill'],vellore:['forge','brass','mill'],bangalore:['spin','loom','gur','ghani','saw']};
const CONSUME35={cloth:.9,oil:.6,clayPot:.4,jaggery:.4,basket:.2,brassVessel:.1};
const SEASON_GRAIN35=[.6,.85,1.15,1.4];
// Workshops stand on reserved workshop plots, then on large vacant lots.
const wsInit35={};
for(const [id,list] of Object.entries(WSINIT35)){let p=plan33[id],used=new Set(),out=[];
 for(let t of list){let lot=-1;if(p){let cands=p.lots.filter(l=>l.vacant&&!used.has(l.i)&&l.r[2]>=3&&l.r[3]>=2.5);let pick=cands.find(l=>l.ws)||cands.find(l=>l.r[2]*l.r[3]>=9);if(pick){lot=pick.i;used.add(lot);}}out.push({t,lot});}
 wsInit35[id]=out;}
function prod35(id){if(!BASEPOP37[id])return null;let T=town37(id);if(!T.prod||typeof T.prod!=='object'){T.prod={s:{},ws:{},log:{},n:0};(wsInit35[id]||[]).forEach((w,i)=>{T.prod.ws['w'+i]={t:w.t,lvl:1,lot:w.lot,out:0,short:null,staff:1};});let m=sizeMul37(T);for(let r of Object.keys(RAWP35[id]||{}))T.prod.s[r]=Math.round(8*m);T.prod.s.planks=Math.round(6*m);T.prod.s.bricks=Math.round(6*m);T.prod.s.stone=(T.prod.s.stone||0)+Math.round(4*m);}return T.prod;}
function crew35(w){return (WS35[w.t]?.crew||20)*w.lvl;}
let priceMemo35=null;
function price35(id,k){if(k==='grain')k=grain37(id);let mk=id+'|'+k;if(priceMemo35&&mk in priceMemo35)return priceMemo35[mk];let v=GOODS29[k]?price29(id,k):Math.round((PRICE35[k]||2)*(1+.12*(tier29(id)-1))*10)/10;if(priceMemo35)priceMemo35[mk]=v;return v;}
const cityStockBefore35=cityStock29;cityStock29=function(z){if(priceMemo35){let k='§'+z;return priceMemo35[k]||(priceMemo35[k]=cityStockBefore35(z));}return cityStockBefore35(z);};
function hinter35(id){return clamp(.45+rural37(id)*4.5,.3,1.5);}
function add35(s,k,v){s[k]=Math.round(((s[k]||0)+v)*100)/100;if(s[k]<.005)delete s[k];}
function take35(s,k,v){let have=s[k]||0,t=Math.min(have,v);add35(s,k,-t);return t;}
function storeCap35(id,T,k){let m=sizeMul37(T);return k==='grain'||k==='flour'?T.pop/100*12:30*m;}
function prodDay35(id,T,day=state.days){let P=prod35(id),s=P.s,m=sizeMul37(T),st=staff37(id,T),stage=season30(day).stage,log={made:{},imported:{},exported:{},income:0,spent:0,food:0},c=civicCount37(id);
 let need=T.pop/100,reserve=need*price35(id,'grain')*.5*3+20*m;
 const buy=(k,amt,premium=1.25,keep=0)=>{if(amt<=0)return 0;let cost=price35(id,k)*premium,afford=Math.min(amt,Math.floor(Math.max(0,T.purse-keep)/cost*100)/100);if(afford<=0)return 0;T.purse-=afford*cost;log.spent+=afford*cost;add35(s,k,afford);log.imported[k]=(log.imported[k]||0)+afford;return afford;};
 const privateTrade=(k,amt)=>{if(amt<=0)return 0;add35(s,k,amt);log.imported[k]=(log.imported[k]||0)+amt;return amt;};
 let employed=1-(T.jobs?.idle||0)/Math.max(1,T._labour||T.pop*.31),afford=clamp(.4+.3*employed+.3*Math.min(1,(T._buying??2)/2.5),0,1);
 // Town dues.
 let dues=T.pop*.01*T.W/100*(T.remit>=day?0:1),upkeep=T.pop*.0045;T.purse+=dues-upkeep;log.income+=dues;log.spent+=upkeep;
 // Raw extraction.
 let wells=Math.min(.12,((c.well33||0)+(c.stepwell33||0)*1.5)*.04),tools=(s.steelStock||0)>.5?(take35(s,'steelStock',.05*m),.06):0;
 let grain=T.pop/1000*10*hinter35(id)*SEASON_GRAIN35[stage]*(.35+.65*st.farm)*(1+wells+tools);add35(s,'grain',grain);log.made.grain=grain;
 let fish=T.pop/1000*sea37(id)*40*(st.sea??1)*(stage===1?.6:1);if(fish>0){add35(s,'fish',fish);log.made.fish=fish;}
 for(let [r,k] of Object.entries(RAWP35[id]||{})){let f=['rawCotton','sugarcane','oilseed','indigo'].includes(r)?[.5,.8,1.2,1.5][stage]:r==='seaSalt'?[1.2,.3,.9,1.4][stage]:r==='clay'?[1,.6,1,1.2][stage]:1;let v=k*3*m*(.3+.7*st.farm)*f*(1+tools);add35(s,r,v);log.made[r]=(log.made[r]||0)+v;}
 // Workshops, upstream first.
 let list=Object.entries(P.ws).sort((a,b)=>WSORDER35.indexOf(a[1].t)-WSORDER35.indexOf(b[1].t));
 for(let [key,w] of list){let d=WS35[w.t];if(!d){continue;}let cap=d.base*w.lvl*m*st.craft*(T.works>=day?1.05:1);let units=cap;
  for(let [i,q] of Object.entries(d.in)){let want=units*q,have=s[i]||0;if(have<want&&i!=='grain'&&i!=='fish')buy(i,want-have,1.25,reserve);units=Math.min(units,(s[i]||0)/q);}
  units=Math.max(0,Math.floor(units*100)/100);for(let [i,q] of Object.entries(d.in))take35(s,i,units*q);for(let [o,q] of Object.entries(d.out)){add35(s,o,units*q);log.made[o]=(log.made[o]||0)+units*q;}
  w.out=Math.round(units*Object.values(d.out)[0]*10)/10;w.staff=Math.round(st.craft*100)/100;w.short=units<cap*.6?(st.craft<.6?'workers':Object.keys(d.in).find(i=>(s[i]||0)<d.in[i]*.5)||Object.keys(d.in)[0]):null;}
 // Food.
 // Households eat local produce first, then buy grain from passing traders as wages allow; the town purse covers what remains.
 let got=0;for(let [k,f] of [['flour',1.15],['driedFish',1.2],['fish',1],['grain',1],['jaggery',.6]]){let lim=k==='jaggery'?need*.08:Infinity;let t=take35(s,k,Math.min(lim,(need-got)/f));got+=t*f;if(got>=need)break;}
 if(got<need){got+=take35(s,'grain',privateTrade('grain',(need-got)*afford));}
 if(got<need-.01){let b=buy('grain',need-got,.5);got+=take35(s,'grain',b);}
 let ratio=got/need,foodCap=25+12*(c.granary33||0);T.food=clamp(T.food+(ratio-1)*1.0,0,foodCap);if(ratio>=1&&T.food<foodCap){let extra=Math.min(s.grain||0,(foodCap-T.food)*need*.1);take35(s,'grain',extra);T.food=Math.min(foodCap,T.food+extra/need);}log.food=ratio;
 // Household goods.
 let met=0,wsum=0;for(let [k,q] of Object.entries(CONSUME35)){let want=q*m,keys=k==='cloth'?['dhoti','dyedCotton']:[k],have=0;for(let kk of keys)have+=take35(s,kk,want-have);if(have<want)have+=take35(s,keys[0],privateTrade(keys[0],(want-have)*afford*.85));met+=Math.min(1,have/want)*q;wsum+=q;}
 let goods=met/wsum;
 // Garrison arms.
 let g=gov37(id);if(g.sw&&g.fort&&(s.arms||0)>=.3){take35(s,'arms',.3);g.fort.condition=Math.min(100,(g.fort.condition||60)+.6);}
 // Exports of surplus; market stock follows real output.
 let ms=marketState29().cities[id]?cityStock29(id):null;
 for(let [k,v] of Object.entries(s)){let capk=storeCap35(id,T,k),keep=['planks','bricks','lime','stone','timber'].includes(k)?Math.max(capk,12*m):k==='grain'?capk:Math.min(capk,6*m);if(v<=keep)continue;let sell=(v-keep)*.6;take35(s,k,sell);let inc=sell*price35(id,k)*.85;T.purse+=inc;log.income+=inc;log.exported[k]=(log.exported[k]||0)+sell;if(ms&&GOODS29[k==='grain'?grain37(id):k]){let gk=k==='grain'?grain37(id):k;ms.items[gk]=Math.min(cap29(id,gk),(ms.items[gk]||0)+Math.round(sell*.6));}}
 T.purse=clamp(Math.round(T.purse),0,Math.round(8000*m));
 for(let k of Object.keys(log.made))log.made[k]=Math.round(log.made[k]*10)/10;
 P.log=log;P._capf=null;return {food:ratio,goods};}
// Bazaar supply follows production health.
function capFactor35(id,k){let T=settle37().towns?.[id];if(!T||!T.prod)return 1;let P=T.prod;if(!P._capf){let f={};for(let w of Object.values(P.ws)){let d=WS35[w.t];if(!d)continue;for(let o of Object.keys(d.out)){let v=w.short?.6:(.8+.2*w.lvl)*(.6+.4*(w.staff??1));f[o]=Math.max(f[o]||0,v);}}let st=T._staff;let raw=.75+.35*(st?.farm??1);for(let r of Object.keys(RAWP35[id]||{}))f[r]=f[r]??raw;f[grain37(id)]=f[grain37(id)]??raw;P._capf=f;}return P._capf[k]??1;}
const capBefore35=cap29;cap29=function(z,k){let n=capBefore35(z,k);let f=capFactor35(z,k);return f===1?n:Math.max(1,Math.round(n*f));};
// ── Workshop drawing ──
function wsRec35(b){let id=b[9],T=settle037Towns37()[id];return T?.prod?.ws?.[b[10]]||null;}
function settle037Towns37(){return state.settle037?.towns||{};}
function working35(){let h=state.minute/60;return h>=7&&h<19;}
function wsDraw35(b){let [x,y,w,d,,name,bid,st,type]=b,S=STYLE33[st]||STYLE33.deccan,rec=wsRec35(b),def=WS35[type]||WS35.saw,active=working35()&&rec&&!rec.short&&(rec.staff??1)>.2,t=frameTime/1000,lvl=rec?.lvl||1;
 plinth33(x,y,w,d,S,4);let back=d*.42,h=30+lvl*4;
 box(x,y,w,back,h,tint21(S.wall,6),S.wall,tint21(S.wall,-26));for(let i=0;i<Math.max(1,Math.floor(w/1.4));i++)window33(x+(i+.5)*w/Math.max(1,Math.floor(w/1.4))-.2,y+back+.01,10,19,.4,S.trim,null);
 if(['mughal','sultanate'].includes(st))parapet33(x,y,w,back,h,tint21(S.wall,4),true);else roof21(x,y,w,back,h,S.roof,14);
 flat(x+.08,y+back+.05,w-.16,d-back-.13,'#b8a47e');
 let yx=x+.25,yy=y+back+.35,yw=w-.5,yd=d-back-.6,cx=yx+yw/2,cy=yy+yd/2;
 const art=def.art;
 if(art==='mill'){let p=project(cx,cy,3);ellipse(p.x,p.y,14,7,'#8d877a');ellipse(p.x,p.y-3*zoom,12,6,'#a5a091');let a=active?t*1.6:0;line({x:p.x,y:p.y-3*zoom},{x:p.x+Math.cos(a)*11*zoom,y:p.y-3*zoom+Math.sin(a)*5*zoom},'#5b4630',2);for(let i=0;i<3;i++){let q=project(x+w-.5-i*.45,y+d-.35,0);ellipse(q.x,q.y-4*zoom,4,4.5,'#cdb27a');}}
 else if(art==='spin'){for(let i=0;i<3;i++){let p=project(yx+.4+i*yw/3,cy,8),a=active?t*4+i:i;ctx.strokeStyle='#5b4630';ctx.lineWidth=1.2*zoom;ctx.beginPath();ctx.ellipse(p.x,p.y,5*zoom,5*zoom,0,0,Math.PI*2);ctx.stroke();for(let k=0;k<4;k++){let aa=a+k*Math.PI/4;line({x:p.x-Math.cos(aa)*5*zoom,y:p.y-Math.sin(aa)*5*zoom},{x:p.x+Math.cos(aa)*5*zoom,y:p.y+Math.sin(aa)*5*zoom},'#6b5235',.6);}line(project(yx+.4+i*yw/3,cy,0),p,'#6b5235',1);}}
 else if(art==='loom'||art==='dye'){if(art==='loom'){for(let i=0;i<2;i++){let lx=yx+.3+i*yw/2;box(lx,cy-.3,.08,.6,16,'#7a5a3a','#5b4630','#4a3926');box(lx+.9,cy-.3,.08,.6,16,'#7a5a3a','#5b4630','#4a3926');line(project(lx,cy,14),project(lx+.9,cy,14),'#5b4630',1.2);flat(lx+.08,cy-.25,.82,.5,['#c9533b','#e0c06a'][i]);let sh=active?Math.sin(t*5+i)*.35:0;line(project(lx+.45+sh,cy-.3,9),project(lx+.45+sh,cy+.3,9),'#3c2c1e',1.4);}}
  else{for(let i=0;i<3;i++){let p=project(yx+.4+i*yw/3,cy+.2,0);ellipse(p.x,p.y-3*zoom,7,3.6,'#5d5040');ellipse(p.x,p.y-4*zoom,5.6,2.7,'#2f4f86');}}
  let a=project(yx,yy-.1,22),bb=project(yx+yw,yy-.1,22);line(project(yx,yy-.1,0),a,'#5b4630',1.2);line(project(yx+yw,yy-.1,0),bb,'#5b4630',1.2);line(a,bb,'#4a3a2a',.8);let cols=art==='dye'?['#2f4f86','#3e64a3','#24406f','#5a7fb8']:['#c9533b','#e0c06a','#5f8f86','#a85b8a','#f1e6c8'];for(let i=0;i<5;i++){let u=(i+.5)/5,px=a.x+(bb.x-a.x)*u,py=a.y+(bb.y-a.y)*u+2*zoom,sw=Math.sin(t*1.8+i)*2*zoom;ctx.fillStyle=cols[i%cols.length];ctx.beginPath();ctx.moveTo(px-3*zoom,py);ctx.lineTo(px+3*zoom,py);ctx.lineTo(px+3*zoom+sw,py+12*zoom);ctx.lineTo(px-3*zoom+sw,py+12*zoom);ctx.closePath();ctx.fill();}}
 else if(art==='gur'||art==='kiln'||art==='lime'||art==='forge'){if(art==='gur'){let p=project(cx,cy,5);box(cx-.6,cy-.4,1.2,.8,5,'#6d5a48','#4f4134','#5e4d3d');ellipse(p.x,p.y,12,5,'#3a2a20');ellipse(p.x,p.y-1*zoom,10,4,active?'#b5772e':'#5a4430');for(let i=0;i<5;i++)line(project(x+w-.4,y+d-.2-i*.12,0),project(x+w-1.4,y+d-.25-i*.12,1),'#9fae4e',1.4);if(active)emit37.push({x:cx,y:cy,z:12,k:'steam',s:def.smoke});}
  else if(art==='kiln'||art==='lime'){let kx=art==='kiln'?cx-.3:cx;box(kx-.7,cy-.6,1.4,1.2,art==='kiln'?14:22,art==='kiln'?'#9a5a3e':'#d8d2c2',art==='kiln'?'#7a4630':'#b6af9d','#8f887a');let p=project(kx,cy,art==='kiln'?14:22);ellipse(p.x,p.y,9,4,art==='kiln'?'#7a4630':'#a39c8b');if(active){ellipse(p.x,p.y,5,2,'#e88a3a');emit37.push({x:kx,y:cy,z:art==='kiln'?16:24,k:'smoke',s:def.smoke});}if(art==='kiln'){for(let i=0;i<3;i++)box(x+w-1.1+i*.3,y+d-.9,.28,.6,4+i*2,'#b4553a','#8c3f2b','#9a4830');}else{let q=project(x+w-.6,y+d-.4,0);ellipse(q.x,q.y-3*zoom,8,5,'#ece8de');}}
  else{let p=project(cx-.3,cy,3);box(cx-.8,cy-.5,1,.8,6,'#5f544a','#463d35','#3c342d');let glow=active?.55+.45*Math.sin(t*6):.15;ellipse(p.x,p.y-6*zoom,6,3,`rgba(255,${120+Math.round(60*glow)},40,${.4+glow*.5})`);box(cx+.4,cy-.15,.5,.3,7,'#4a4a4a','#333','#3b3b3b');box(x+.3,y+.25,.5,.5,h+22,'#6e665c','#544d45','#48423b');if(active)emit37.push({x:x+.55,y:y+.5,z:h+24,k:'smoke',s:def.smoke});if(type==='armoury'){for(let i=0;i<5;i++)line(project(x+w-.4,y+d-.9+i*.15,0),project(x+w-.4,y+d-.9+i*.15,24),'#7d7a72',1);}}}
 else if(art==='ghani'){let p=project(cx,cy,6);ellipse(p.x,p.y,11,5.5,'#7a6a55');ellipse(p.x,p.y-2*zoom,6,3,'#4d3f30');let a=active?t*1.2:0.6;line({x:p.x,y:p.y-3*zoom},{x:p.x+Math.cos(a)*15*zoom,y:p.y-3*zoom+Math.sin(a)*7*zoom},'#6b4c2e',2.4);let q=project(x+w-.5,y+d-.3,0);ellipse(q.x,q.y-3*zoom,3.5,4,'#a8743f');ellipse(q.x-6*zoom,q.y-2*zoom,3,3.4,'#b98450');}
 else if(art==='saw'){for(let i=0;i<4;i++){let p=project(yx+.3,yy+.3+i*.22,2+i%2*3);ellipse(p.x,p.y,3,3,'#7d5634');line(p,{x:p.x+18*zoom,y:p.y+9*zoom},'#8e6640',5);}for(let i=0;i<4;i++)box(x+w-1.4,y+d-.9,1.1,.5,3+i*1.6,'#c9a171','#a07d55','#8b6b48');let sx=cx+(active?Math.sin(t*5)*.2:0);line(project(sx,cy-.3,4),project(sx,cy-.3,20),'#8a8a8a',1);}
 else if(art==='potter'){let p=project(cx-.4,cy,4),a=active?t*6:0;ellipse(p.x,p.y,6,3,'#6b5a48');line({x:p.x,y:p.y},{x:p.x+Math.cos(a)*5*zoom,y:p.y+Math.sin(a)*2.5*zoom},'#3d3127',1);for(let i=0;i<6;i++){let q=project(x+w-1.6+(i%3)*.45,y+d-.6+Math.floor(i/3)*.3,0);ellipse(q.x,q.y-3*zoom,3,3.2,['#a5643f','#b37a4e','#8f5532'][i%3]);}}
 else if(art==='brass'){for(let i=0;i<6;i++){let q=project(yx+.3+(i%3)*.5,yy+.3+Math.floor(i/3)*.4,0),sh=.5+.5*Math.sin(t*2+i);ellipse(q.x,q.y-3*zoom,3.4,3,`rgb(${200+sh*40|0},${150+sh*40|0},${70+sh*30|0})`);}let p=project(cx+.6,cy,2);box(cx+.4,cy-.15,.4,.3,6,'#4a4a4a','#333','#3b3b3b');}
 else if(art==='tannery'||art==='curing'||art==='paper'){for(let i=0;i<3;i++){let fx=yx+.3+i*yw/3,a=project(fx,cy-.3,0),bb=project(fx,cy-.3,16),c=project(fx+.7,cy-.3,16);line(a,bb,'#5b4630',1);line(project(fx+.7,cy-.3,0),c,'#5b4630',1);line(bb,c,'#5b4630',1);if(art==='tannery')poly([project(fx+.08,cy-.3,15),project(fx+.62,cy-.3,15),project(fx+.58,cy-.3,5),project(fx+.12,cy-.3,6)],'#8a5a3a');else if(art==='paper'){for(let k=0;k<3;k++)poly([project(fx+.08+k*.2,cy-.3,15),project(fx+.24+k*.2,cy-.3,15),project(fx+.24+k*.2,cy-.3,8),project(fx+.08+k*.2,cy-.3,8)],'#f2ead6');}else for(let k=0;k<5;k++)line(project(fx+.1+k*.12,cy-.3,15),project(fx+.1+k*.12,cy-.3,10),'#c7ccd0',1.4);}if(art==='curing'){let q=project(x+w-.6,y+d-.35,0);ellipse(q.x,q.y-3*zoom,8,4,'#f1efe8');}}
 else if(art==='rope'){for(let k=0;k<3;k++){let a=project(yx,yy+.2+k*.25,4),bb=project(yx+yw,yy+.2+k*.25,4);ctx.strokeStyle='#b8925c';ctx.lineWidth=1.3*zoom;ctx.beginPath();ctx.moveTo(a.x,a.y);for(let u=0;u<=1;u+=.1){let px=a.x+(bb.x-a.x)*u,py=a.y+(bb.y-a.y)*u+Math.sin(u*20+(active?t*3:0))*.7*zoom;ctx.lineTo(px,py);}ctx.stroke();}}
 else if(art==='yard'){let a=project(yx+.2,cy,6),bb=project(yx+yw-.2,cy,6),m=project(cx,cy+.2,0);ctx.fillStyle='#6b4a2e';ctx.beginPath();ctx.moveTo(a.x,a.y-6*zoom);ctx.quadraticCurveTo(m.x,m.y+6*zoom,bb.x,bb.y-6*zoom);ctx.lineTo(bb.x,bb.y-2*zoom);ctx.quadraticCurveTo(m.x,m.y+10*zoom,a.x,a.y-2*zoom);ctx.closePath();ctx.fill();for(let i=0;i<5;i++){let u=(i+.5)/5;line({x:a.x+(bb.x-a.x)*u,y:a.y+(bb.y-a.y)*u-6*zoom},{x:a.x+(bb.x-a.x)*u,y:a.y+(bb.y-a.y)*u+4*zoom},'#4a3420',.8);}}
 else if(art==='basket'){for(let i=0;i<7;i++){let q=project(yx+.25+(i%4)*.4,yy+.2+Math.floor(i/4)*.45,0);ellipse(q.x,q.y-3*zoom,4,2.6,'#b38a52');ellipse(q.x,q.y-4*zoom,3.4,1.6,'#8a6638');}}
 let near=Math.hypot(state.x-(x+w/2),state.y-(y+d))<7;if(near){let p=project(x+w/2,y+d+.1,h+18);let label=(rec?['','','Lv II · ','Lv III · '][lvl]||'':'')+def.name+(rec?.short?' · short of '+(RES35[rec.short]||rec.short):'');ctx.font=`${Math.max(8,9*zoom)}px system-ui`;ctx.textAlign='center';let tw=ctx.measureText(label).width+10;ctx.fillStyle='#1f2b24d8';ctx.fillRect(p.x-tw/2,p.y-11,tw,15);ctx.fillStyle=rec?.short?'#f0a080':'#efd9a6';ctx.fillText(label,p.x,p.y);}}
RENDER33.ws35=wsDraw35;
function wsDoors35(id){let p=plan33[id],T=settle037Towns37()[id];if(!p||!T?.prod)return [];return Object.values(T.prod.ws).map(w=>p.lots[w.lot]?.door).filter(Boolean);}
// Bullock carts carry goods between fields, workshops and the bazaar during working hours.
let carts35=[],cartZone35='';
function cartPoints35(id){let z=ZONES[id],pts=[...wsDoors35(id),...(marketByCity29[id]||[]).slice(0,6).map(a=>[a.x,a.y]),...(farm30[id]||[]).slice(0,3).map(b=>[b[0]+b[2]/2,b[1]+b[3]+.8])];if(!pts.length)pts.push(z.spawn);return pts;}
function tickCarts35(dt){let id=state.zone,z=zone();if(cartZone35!==id){cartZone35=id;carts35=[];}if(z.indoor||!BASEPOP37[id])return;let T=settle037Towns37()[id];let busy=T?.prod?Object.values(T.prod.ws).filter(w=>w.out>0).length:0,want=working35()?Math.min(3,Math.ceil(busy/2)):0;
 while(carts35.length>want)carts35.pop();let pts=cartPoints35(id);if(pts.length<2)return;let n=vehicleNav48(z);
 while(carts35.length<want){let r=rng33(hash33(id+carts35.length+':'+state.days)),k0=Math.floor(r()*pts.length),p=null;for(let k=0;k<pts.length&&!p;k++){let a=pts[(k0+k)%pts.length],i=nearest12(n,a[0],a[1]);if(i<0)continue;let q=point12(n,i);if(!carts35.some(o=>Math.hypot(o.x-q[0],o.y-q[1])<CART_GAP35)&&clear56(q[0],q[1],'bullockCart'))p=q;}if(!p)break;carts35.push({x:p[0],y:p[1],path:[],wait:r()*3,seed:carts35.length,heading42:0,stride46:0,moving:false});}
 /* drive56 (platform/56-traffic.js) gives way to carts, the caravan, people and Shivaji, keeps left of oncoming carts and re-routes when blocked */
 for(let c of carts35){if(c.wait>0){c.wait-=dt;c.moving=false;continue;}if(!c.path.length){let r=Math.random(),b=pts[Math.floor(r*pts.length)],j=nearest12(n,b[0],b[1]);c.path=j>=0?(pathAgent12(n,c,j)||[]):[];c.wait=1.5+Math.random()*3;c.moving=false;continue;}drive56(c,dt,1.05,n);}}
const CART_GAP35=3.1; // a bullock cart with its pair of oxen is about 2.5 tiles long
const spritesBefore35=sprites21;sprites21=function(z){let base=spritesBefore35(z);if(z!==zone()||!art21.cart)return base;for(let c of carts35)base.push({x:c.x,y:c.y,img:art21.cart,height:1.65,kind:'bullockCart',heading42:c.heading42||0,move:!!c.moving,stride46:c.stride46||0});return base;};
const updateBefore35=update;update=function(dt){updateBefore35(dt);if(!modal)tickCarts35(Math.min(dt,.1));};
// Workshop interactions.
function wsPanel35(id,key){let T=town37(id),P=prod35(id),w=P.ws[key];if(!w)return;let d=WS35[w.t],m=sizeMul37(T),cap=d.base*w.lvl*m,ins=Object.entries(d.in).map(([k,q])=>`${q} ${esc(RES35[k]||k)}`).join(' + '),outs=Object.entries(d.out).map(([k,q])=>`${q} ${esc(RES35[k]||k)}`).join(' + ');
 let stock=Object.keys({...d.in,...d.out}).map(k=>rrow(RES35[k]||k,(Math.round((P.s[k]||0)*10)/10)+' loads')).join('');
 open(`<div class="tag">${esc(ZONES[id].name)} · workshop</div><h1>${esc(d.name)}${w.lvl>1?' · level '+['','I','II','III'][w.lvl]:''}</h1><p>Recipe: <b>${ins}</b> → <b>${outs}</b>. Capacity ${Math.round(cap*10)/10} batches a day at full staffing; ${Math.round(crew35(w)*m)} workers needed.</p>${rrow('Yesterday’s output',w.out+' loads')}${rrow('Staffing',Math.round((w.staff??1)*100)+'%')}${rrow('Status',w.short?(w.short==='workers'?'Short of workers':'Short of '+(RES35[w.short]||w.short)):'Working normally')}<h3>Town stores</h3>${stock}${btn('Help at the workshop','Two hours of work · +XP · output today','ws35Help:'+id+':'+key,state.stamina<15||!working35()||helpUsed44('ws',id,key),true)}${btn('Industry ledger','Production chains for this town','town33:industry')}${btn('Close','','close')}`);}
const interactBefore35=interact;interact=function(id){let a=getActor(id);if(a?.type!=='ws35')return interactBefore35(id);if(modal||busy||combat)return;if(dist(a)>2.05){go(id);return;}wsPanel35(a.z,a.key);};
const handleBefore35=handle;handle=function(action){let [k,id,key]=String(action||'').split(':');if(k==='ws35Help'){let T=town37(id),P=prod35(id),w=P.ws[key];if(!w||state.zone!==id||state.stamina<15||!working35()||helpUsed44('ws',id,key))return;markHelp44('ws',id,key);let d=WS35[w.t],m=sizeMul37(T);for(let [o,q] of Object.entries(d.out))add35(P.s,o,q*.6*m);state.stamina=Math.max(0,state.stamina-12);state.xp+=6;clockAdd(120);townMood34(id,.4);save();refresh();notify('You worked alongside the artisans · +6 XP');wsPanel35(id,key);return;}return handleBefore35(action);};


// ── p36.js ──

// ════════════════════════════════════════════════════════════════════════════
