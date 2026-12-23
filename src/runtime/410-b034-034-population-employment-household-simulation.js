// Build 034 — Population, employment and household simulation.
// Each settlement carries a population, households, a labour force allocated to
// actual workplaces (fields, stalls, workshops, garrison, civic institutions and
// construction sites), food security, wages, a town purse and wellbeing. A daily
// tick (with catch-up for multi-day waits) drives births, deaths and migration,
// bounded by the physical housing stock on the map. Figures are game estimates
// with accelerated demography so that change is observable within a campaign.
// ════════════════════════════════════════════════════════════════════════════
const BASEPOP37={agra:500000,surat:200000,bijapur:200000,golconda:150000,aurangabad:90000,ahmadnagar:60000,bangalore:30000,gingee:25000,vellore:20000,pune:12000,bombay:10000,raigad:8000,panhala:6000,chakan:5000,rajgad:4000,javli:3500,purandar:3000,janjira:3000,sinhagad:2500,salher:2500,sindhudurg:2500,vishalgad:2000,pratapgad:2000,torna:1500,fort:1500,raireshwar:800,khanderi:600};
const HHSIZE37={deccan:5.4,konkan:5.6,forest:5.8,mughal:6.3,sultanate:6.0,dravida:5.2,coastal:5.7};
// Share of the population whose work is cultivation / fishing, by settlement character.
function rural37(id){let k=ZONES[id]?.landscape10?.kind;return ({hill:.2,plateau:.22,forest:.2,forestfort:.16,village:.22,ridge:.13,triple:.11,double:.12,plateaufort:.13,highland:.14,square:.11,town:.1,royal:.07,imperial:.05,port:.05,island:.03})[k]??.1;}
function sea37(id){return ['surat','bombay','janjira','khanderi','sindhudurg'].includes(id)?(meta25[id]?.island?.12:.05):0;}
const SW37=new Set(['Swarajya','Capital','Capital in development','Coastal station','Refuge']);
const GOV37={agra:'Mughal Empire',aurangabad:'Mughal Empire',surat:'Mughal Empire',ahmadnagar:'Mughal Empire',bijapur:'Adil Shahi Sultanate',golconda:'Qutb Shahi Sultanate',janjira:'Siddis of Janjira',bombay:'Portuguese / English',bangalore:'Bhosale jagir (Shahaji)',pune:'Swarajya',fort:'Swarajya',raireshwar:'Swarajya',javli:'More chiefs of Javli'};
function gov37(id){let f=army9().forts[id];if(f){if(SW37.has(f.owner))return {sw:true,label:f.owner==='Swarajya'?'Swarajya':'Swarajya · '+f.owner,fort:f};return {sw:false,label:f.owner,fort:f};}
 if(id==='javli'&&state.q>(STORY_BY_ID.javli?.qIndex??99))return {sw:true,label:'Swarajya'};let g=GOV37[id]||'Local chiefs';return {sw:g==='Swarajya',label:g};}
const JOBS37={farm:'Cultivators & herders',sea:'Fishers & boatmen',trade:'Traders & shopkeepers',craft:'Artisans & workshop hands',service:'Priests, scribes & domestic service',garrison:'Garrison & watch',build:'Builders & labourers',idle:'Without regular work'};
function settle37(){let s=state.settle037;if(!s||typeof s!=='object')s=state.settle037={v:1,day:state.days,towns:{}};s.towns??={};return s;}
function towns37(){return Object.keys(BASEPOP37).filter(id=>ZONES[id]);}
// Housing stock on the map: residential floor area weighted by building type.
const RESW37={home33:1,haveli33:2.2,hut33:.8,barrack33:1.1,palace:1.4};
function resArea37(id){let z=ZONES[id],a=0;for(let b of z.buildings){let k=b[4],w=RESW37[k]??(k==='house'?(/dwelling|household|cottage|farmhouse|residence|home|hamlet/i.test(b[5]||'')?1:.35):0);a+=w*b[2]*b[3];}return Math.max(12,a);}
const resCache37={};
function capacity37(id,T){let z=ZONES[id],key=z.buildings.length+':'+(T.lotsN||0);let c=resCache37[id];if(!c||c.key!==key){c=resCache37[id]={key,area:resArea37(id)};}return Math.round(c.area*T.density);}
function sizeMul37(T){return Math.max(1,Math.pow(T.pop/5000,.6));}
function town37(id){let s=settle37(),T=s.towns[id];if(T&&Number.isFinite(T.pop))return T;let base=BASEPOP37[id]||2000;
 T=s.towns[id]={pop:base,W:58,food:18,purse:Math.round(base*.05+120),mood:0,hist:[base],whist:[58],born:0,died:0,moved:0,wage:0,relief:-99,works:-1,remit:-1,contrib:0,lotsN:0,jobs:{}};
 T.density=base/(resArea37(id)*.97);return T;}
function density37(id,T){if(!Number.isFinite(T.density)||T.density<=0)T.density=(BASEPOP37[id]||2000)/(resArea37(id)*.97);return T.density;}
function civicCount37(id){let n={};let z=ZONES[id];for(let b of z.buildings){let k=b[4];if(/33$/.test(k)&&!['home33','haveli33','hut33','barrack33'].includes(k))n[k]=(n[k]||0)+1;if(k==='palace'||/temple|shrine|mandir/i.test(b[5]||''))n.temple33=(n.temple33||0)+(/temple|shrine|mandir/i.test(b[5]||'')?1:0);}return n;}
function amenity37(id,T){let c=civicCount37(id),w={temple33:.24,mosque33:.24,well33:.14,stepwell33:.2,school33:.2,rest33:.14,shrine33:.07,granary33:.1,chhatri33:.05,chavdi33:.08};let s=0;for(let [k,v] of Object.entries(c))s+=(w[k]||0)*Math.min(v,3);return clamp(s/(.45+Math.log10(Math.max(1000,T.pop)/1000)*.35),0,1);}
function safety37(id){let g=gov37(id);if(g.sw){let r=state.realm;return clamp(.72+(r?((r.integrity||60)-50)/250:0)+(g.fort?Math.min(.08,(g.fort.garrison||0)*.01):0),.4,.95);}if(g.fort)return g.fort.owner==='Contested'?.45:.58;return ['agra','surat','bijapur','golconda','aurangabad'].includes(id)?.7:.62;}
// Labour market: demand by workplace, allocated by priority.
function labour34(id,T){let z=ZONES[id],pop=T.pop,m=sizeMul37(T),labour=pop*.31,stalls=(marketByCity29[id]||[]).length,c=civicCount37(id),civ=Object.values(c).reduce((a,b)=>a+b,0);
 let g=gov37(id),fort=g.fort,garrison=fort?Math.max(pop*.012,((fort.owner==='Swarajya'?fort.garrison:fort.enemy)||0)*35):pop*.018;
 let demand={garrison,service:pop*.075+civ*8*m,farm:pop*rural37(id),sea:pop*sea37(id),trade:pop*.035*Math.max(1,tier29(id))*.8+stalls*12*m,craft:0,build:0};
 let P=typeof prod35==='function'?prod35(id):null;if(P)for(let w of Object.values(P.ws))demand.craft+=crew35(w)*m;
 let B=typeof sites36==='function'?sites36(id):[];demand.build=B.length*40*Math.sqrt(m);
 let left=labour,alloc={},staff={};alloc.garrison=Math.min(demand.garrison,left);left-=alloc.garrison;staff.garrison=demand.garrison>0?alloc.garrison/demand.garrison:1;let rest=['service','farm','sea','trade','craft','build'],sum=rest.reduce((a,k)=>a+demand[k],0),fill=sum>0?Math.min(1,left/sum):1;for(let k of rest){alloc[k]=demand[k]*fill;staff[k]=demand[k]>0?fill:1;}left=Math.max(0,left-sum*fill);
 alloc.idle=Math.max(0,left);T.jobs=Object.fromEntries(Object.entries(alloc).map(([k,v])=>[k,Math.round(v)]));T._staff=staff;T._labour=labour;T._demand=demand;return staff;}
function staff37(id,T){if(!T._staff)labour34(id,T);return T._staff;}
// Accelerated, bounded demography.
function popDay34(id,T,foodRatio,goodsScore,day=state.days){let cap=capacity37(id,T),pop=T.pop,base=BASEPOP37[id]||2000;
 let foodScore=.6*clamp(T.food/20,0,1)+.4*clamp(foodRatio,0,1),employed=1-(T.jobs.idle||0)/Math.max(1,T._labour||pop*.31),hs=cap/Math.max(1,pop),hScore=clamp((hs-.82)/.24,0,1);
 let target=100*(.27*foodScore+.2*employed+.16*hScore+.13*safety37(id)+.12*amenity37(id,T)+.12*clamp(goodsScore,0,1));
 if(T.relief>=day-2)target+=6;if(T.remit>=day)target+=5;if(T.works>=day)target+=3;target+=T.mood;
 let st=season30(day).stage;if(st===1&&hs<1)target-=3;if(st===3)target+=2;
 T.W=clamp(T.W+(clamp(target,4,96)-T.W)*.2,3,97);T.mood*=.7;
 let births=pop*.0011*(.55+T.W/100),deaths=pop*.0008*(1+1.8*(1-foodScore)),room=cap*1.04-pop,mig=0;
 if(T.W>=50&&room>0)mig=Math.min(room*.35,pop*.009*(T.W-50)/50);else if(T.W<50)mig=-pop*.007*(50-T.W)/50;
 if(pop>cap*1.06)mig-=(pop-cap*1.06)*.12;
 let next=clamp(pop+births-deaths+mig,base*.35,base*2.6);T.born=Math.round(births);T.died=Math.round(deaths);T.moved=Math.round(next-pop-births+deaths);T.pop=Math.round(next);
 T.hist.push(T.pop);if(T.hist.length>20)T.hist.shift();T.whist.push(Math.round(T.W));if(T.whist.length>20)T.whist.shift();
 let grain=GOODS29[grain37(id)]?price29(id,grain37(id)):3;T.wage=Math.round((2+tier29(id)*.8)*(.75+.5*employed)*10)/10;T._buying=T.wage/Math.max(1,grain);T._food=foodScore;T._house=hs;T._goods=goodsScore;T.fs=Math.round(foodScore*100)/100;T.gs=Math.round(clamp(goodsScore,0,1)*100)/100;}
function grain37(id){return ['konkan','dravida','coastal'].includes(region33(id))||['janjira','khanderi','sindhudurg','raigad'].includes(id)?'rice':'millet';}
function households37(T,id){return Math.round(T.pop/(HHSIZE37[region33(id)]||5.5));}
function townMood34(id,amt){if(!BASEPOP37[id])return;let T=town37(id);T.mood=clamp(T.mood+amt,-10,10);}
// Realm link: Swarajya towns shape welfare and legitimacy, and pay weekly dues to the treasury.
/* [B034] SETTLEMENT DAILY SIMULATION */
function realmDay34(day=state.days){if(!realmReady()||!state.realm)return;let r=state.realm,sw=towns37().filter(id=>gov37(id).sw);if(!sw.length)return;let avg=sw.reduce((a,id)=>a+town37(id).W,0)/sw.length;
 r.welfare=clamp((r.welfare||50)+clamp((avg-r.welfare)*.02,-.25,.25),0,100);if(avg>62)r.legitimacy=clamp((r.legitimacy||50)+.05,0,100);else if(avg<38)r.legitimacy=clamp((r.legitimacy||50)-.08,0,100);
 if(day%7===0){let due=0;for(let id of sw){let T=town37(id);if(T.remit>=day)continue;let d=Math.round(T.pop/1500*T.W/100);T.contrib=d;due+=d;}if(due>0){r.cash=(r.cash||0)+due;settle37().lastDue=due;}}}
// One simulated day for every settlement.
function simDay37(day=state.days){if(typeof priceMemo35!=='undefined')priceMemo35={};try{simTowns37(day);}finally{if(typeof priceMemo35!=='undefined')priceMemo35=null;}}
function simTowns37(day=state.days){for(let id of towns37()){let T=town37(id);density37(id,T);labour34(id,T);let r={food:1,goods:.7};
 if(typeof prodDay35==='function')r=prodDay35(id,T,day)||r;else{r.food=clamp(T.pop*rural37(id)*3.4/T.pop,0,1.3);}
 if(typeof buildDay36==='function')buildDay36(id,T);
 popDay34(id,T,r.food,r.goods,day);}
 realmDay34(day);}
let simBusy37=false;
function catchUp37(){let s=settle37();if(!Number.isFinite(s.day)||s.day>state.days)s.day=state.days;let n=state.days-s.day;if(n<=0)return 0;if(n>45){s.day=state.days-45;n=45;}simBusy37=true;try{for(let i=0;i<n;i++){s.day++;simDay37(s.day);}}finally{simBusy37=false;}if(typeof refreshTown37==='function')refreshTown37();return n;}
const clockBefore34=clockAdd;clockAdd=function(n){let m0=state.minute,d0=state.days;clockBefore34(n);let minutes=Math.max(0,(state.days-d0)*1440+state.minute-m0);if(minutes>0&&typeof buildMinutes36==='function'&&!simBusy37)buildMinutes36(minutes);if(state.days!==d0)catchUp37();};
// Deterministic household register (names, occupations and circumstances).
const NAMES37={
 marathi:{s:['Jadhav','Bhosale','More','Shinde','Pawar','Gaikwad','Kadam','Deshmukh','Kulkarni','Joshi','Patil','Mane','Salunkhe','Shirke','Malusare','Sawant','Naik','Dalvi','Chavan','Ghorpade','Phadke','Gokhale','Kank','Thorat'],m:['Bahirji','Suryaji','Yesaji','Baji','Hambir','Santaji','Dhanaji','Murar','Kanhoji','Vithoji','Rayaji','Godaji','Mahadji','Tukoji','Malhar','Sambhaji','Ramaji','Firangoji'],f:['Sakhubai','Godavari','Saibai','Putalabai','Kashibai','Radhabai','Yamunabai','Anandibai','Gangabai','Rakhmabai','Sitabai','Mainabai']},
 hindustani:{s:['Khan','Beg','Mirza','Qureshi','Ansari','Siddiqui','Agarwal','Saxena','Mathur','Gupta','Sharma','Verma','Kayastha','Rastogi'],m:['Abdul Rahim','Karim','Hamid','Shafi','Yusuf','Ram Das','Mohan','Kishan','Gopal','Hari Ram','Bhagwan Das','Nasir'],f:['Fatima','Zainab','Amina','Sita','Kamla','Radha','Mehrunnisa','Shanti','Ruqaiya','Lakshmi']},
 deccani:{s:['Shaikh','Sayyid','Pathan','Hashmi','Inamdar','Deshpande','Kulkarni','Rao','Patil','Gowda','Shetty','Joshi'],m:['Ibrahim','Ali','Rehan','Daud','Ismail','Venkat','Mallappa','Basappa','Narsu','Akbar','Madanna','Siddappa'],f:['Khadija','Bibi','Hirabai','Mallamma','Saroja','Gangamma','Zubeida','Tulsi']},
 dravidian:{s:['Pillai','Mudaliar','Chettiar','Naidu','Gowda','Shetty','Iyer','Achari','Reddy','Nayak'],m:['Murugan','Kannan','Ramaswamy','Venkatesa','Basava','Chinnappa','Kempanna','Arunachalam','Subbaiah','Thimmappa'],f:['Meenakshi','Lakshmi','Kaveri','Parvathi','Valli','Rukmini','Ponnamma','Sarasa']},
 coastal:{s:['Shah','Mehta','Parekh','Vora','Bohra','Koli','Prabhu','Naik','Pereira','Mody','Tandel','Patil'],m:['Virji','Bhimji','Kalyan','Hari','Abdul Ghafur','Tulsidas','Jairam','Mulla Ali','Narayan','Santu'],f:['Rukmini','Hiraben','Jamnaben','Sakina','Parvati','Gangubai','Maria','Dhanbai']}};
function nameSet37(id){let r=region33(id);return r==='mughal'?'hindustani':r==='sultanate'?'deccani':r==='dravida'?'dravidian':r==='coastal'?'coastal':'marathi';}
const ROLEJOB37={farm:['cultivator','herder','tenant farmer','orchard keeper'],sea:['fisher','boatman','net mender','salt-pan worker'],trade:['grain dealer','cloth merchant','shopkeeper','moneychanger','carter'],craft:['weaver','potter','blacksmith','carpenter','oil presser','dyer','tanner','coppersmith'],service:['temple priest','scribe','water carrier','barber','washerman','teacher','cook'],garrison:['sentry','gunner','horseman','gate keeper'],build:['mason','labourer','carpenter','brick maker'],idle:['day labourer seeking work','widow without support','migrant awaiting work','discharged soldier']};
function register37(id,count=8){let T=town37(id),N=NAMES37[nameSet37(id)],jobs=T.jobs||{},total=Object.values(jobs).reduce((a,b)=>a+b,0)||1,out=[];
 let week=Math.floor((state.days-1)/7);
 for(let i=0;i<count;i++){let r=rng33(hash33(id+':hh:'+i+':'+(i<5?0:week))),sur=N.s[Math.floor(r()*N.s.length)],female=r()<.22,head=(female?N.f:N.m)[Math.floor(r()*(female?N.f:N.m).length)];
  let pick=r()*total,role='idle';for(let [k,v] of Object.entries(jobs)){pick-=v;if(pick<=0){role=k;break;}}
  let job=ROLEJOB37[role][Math.floor(r()*ROLEJOB37[role].length)],size=3+Math.floor(r()*6),noise=(r()-.5)*28,score=T.W+noise-(role==='idle'?18:0)+(role==='trade'?8:0);
  let status=score>72?'Comfortable':score>52?'Getting by':score>34?'Struggling':'In distress';
  let home=(T._house??1)<.95&&r()<.45?'shares rooms with relatives':region33(id)==='forest'?'mud-walled homestead':r()<.3?'two-storey house':'single-storey house';
  let need=status==='Comfortable'?'—':(T._food??1)<.6?'food':(role==='idle'?'work':(T._house??1)<.95?'housing':(T._goods??1)<.6?'cloth & oil':'—');
  out.push({name:head+' '+sur,role:JOBS37[role],job,size,status,home,need});}
 return out;}
// Visible residents follow the town's actual occupational mix.
const ROLECAST37={farm:'farmer',sea:'villager',trade:'merchant',craft:'smith',service:'scribe',build:'villager',idle:'widow'};
// Each resident has a home spot and a work spot of their own: no two share a tile, and spots keep off the cart lanes, the
// gate where Shivaji arrives and the feet of standing vendors, so nobody idles inside anybody else.
function resetCivilians30(){civilianZone30=state.zone;civilians30=[];let z=zone(),id=state.zone;if(z.indoor||!BASEPOP37[id])return;let T=town37(id);staff37(id,T);
 let n=nav12(z),start=nearest12(n,...z.spawn),f=floodAgents12(n,start),allowed=Uint8Array.from(f.d,v=>v>=0?1:0);
 let homes=z.buildings.filter(b=>RESW37[b[4]]||b[4]==='house');if(!homes.length)return;
 let places={farm:(farm30[id]||[]).map(b=>[b[0]+b[2]/2,b[1]+b[3]/2]),trade:(marketByCity29[id]||[]).map(a=>[a.x,a.y]),craft:typeof wsDoors35==='function'?wsDoors35(id):[],build:typeof siteDoors36==='function'?siteDoors36(id):[],service:(civic33[id]||[]).map(a=>[a.x,a.y]),sea:z.water.slice(0,12).map(w=>[w[0]+w[2]/2,w[1]+w[3]+.8]),idle:(plan33[id]?.quarters||[]).map(q=>q.hub)};
 if(!places.craft.length)places.craft=places.trade.slice();if(!places.idle.length)places.idle=[z.spawn];
 let jobs={...T.jobs};delete jobs.garrison;let total=Object.values(jobs).reduce((a,b)=>a+b,0)||1,count=clamp(Math.round(5+Math.log10(Math.max(500,T.pop))*2.1),6,16),r=rng33(hash33(id+':cit:'+state.days));
 let vn=vehicleNav48(z),used=new Set(),stand=z.npcs.map(q=>npcPositions[q[0]]||[q[2],q[3]]);
 const slot=(x,y)=>{let c=nearest12(n,x,y,allowed);if(c<0)return -1;let cx=c%n.w,cy=Math.floor(c/n.w),best=-1,score=Infinity;for(let yy=Math.max(1,cy-3);yy<=Math.min(n.h-2,cy+3);yy++)for(let xx=Math.max(1,cx-3);xx<=Math.min(n.w-2,cx+3);xx++){let i=yy*n.w+xx;if(!n.ok[i]||!allowed[i]||used.has(i))continue;let px=xx+.5,py=yy+.5,s=Math.hypot(px-x,py-y)+(vn.ok[i]?1.5:0)+(Math.hypot(px-z.spawn[0],py-z.spawn[1])<1.5?3:0)+(stand.some(q=>Math.hypot(q[0]-px,q[1]-py)<.9)?4:0);if(s<score){score=s;best=i;}}if(best>=0)used.add(best);return best;};
 for(let i=0;i<count;i++){let pick=r()*total,role='idle';for(let [k,v] of Object.entries(jobs)){pick-=v;if(pick<=0){role=k;break;}}if(!places[role]?.length)role=places.trade.length?'trade':'idle';
  let b=homes[Math.floor(r()*homes.length)],w=places[role][Math.floor(r()*places[role].length)]||z.spawn,home=slot(b[0]+b[2]/2,b[1]+b[3]+.8),work=slot(w[0],w[1]);if(home<0||work<0)continue;
  let pt=point12(n,home);civilians30.push({id:ROLECAST37[role]||'villager',name:JOBS37[role],role,x:pt[0],y:pt[1],home,work,path:[],target:-1,moving:false,phase:i});}}
// Residents walk to work by day and home at dusk through the shared street traffic (walk56, platform/56-traffic.js);
// field hands, fishers, builders and craftsmen keep working (animated) once they reach their spot.
const WORKS37=new Set(['build','craft','farm','sea']);
function tickCivilians30(dt){if(civilianZone30!==state.zone)resetCivilians30();if(modal||!civilians30.length)return;let n=nav12(),day=state.minute;
 for(let a of civilians30){let goal=day>=360+a.phase*10&&day<1080+a.phase*8?a.work:a.home;if(a.target!==goal){a.target=goal;a.path=pathAgent12(n,a,goal)||[];}
  walk56(a,dt,1.5,n);if(!a.moving&&!a.path.length&&goal===a.work&&WORKS37.has(a.role)){a.moving=true;a.stride46=(a.stride46||0)+dt*.8;}}}


// ── p35.js ──

// ════════════════════════════════════════════════════════════════════════════
