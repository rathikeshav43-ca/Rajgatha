// Build 036 — Dynamic settlement construction and expansion.
// Vacant plots in each master plan are built on over time: towns fund new homes
// when housing runs short and the purse allows; the player can commission civic
// works, workshops, expansions, paving and fort repairs. Sites progress through
// visible stages (marking, plinth, walls on scaffolding, roofing) at a pace set by
// the builders the town can spare. Every plot was verified for access in build 033.
// ════════════════════════════════════════════════════════════════════════════
const PROJ36={
 homes:{name:'Row of homes',desc:'Houses for growing families · more housing',coins:30,mat:{planks:3,bricks:4},days:2,lot:'home'},
 haveli:{name:'Merchant haveli',desc:'Two-storey courtyard house · more housing',coins:60,mat:{planks:5,bricks:6,lime:2},days:3,lot:'big',kind:'haveli33'},
 granary:{name:'Granary (kothi)',desc:'+12 days of food storage against famine',coins:70,mat:{stone:6,lime:3,planks:2},days:3,lot:'big',kind:'granary33'},
 well:{name:'Public well',desc:'Wellbeing and +4% harvests',coins:40,mat:{stone:4,lime:1},days:2,lot:'any',kind:'well33'},
 temple:{name:'Temple',desc:'Wellbeing · legitimacy in Swarajya towns',coins:120,mat:{stone:8,lime:3,planks:2},days:4,lot:'big',kind:'temple33'},
 mosque:{name:'Mosque',desc:'Wellbeing for the quarter’s congregation',coins:120,mat:{stone:7,lime:4,bricks:3},days:4,lot:'big',kind:'mosque33',region:['mughal','sultanate','coastal']},
 school:{name:'Pathshala',desc:'Wellbeing · teachers and scribes',coins:80,mat:{planks:4,bricks:4},days:3,lot:'big',kind:'school33'},
 rest:{name:'Dharmashala',desc:'Wellbeing · shelter for travellers',coins:60,mat:{planks:3,bricks:5},days:3,lot:'big',kind:'rest33'},
 workshop:{name:'Found a workshop',desc:'New production on a vacant plot',coins:90,mat:{planks:4,bricks:4},days:3,lot:'big',kind:'ws35'},
 expand:{name:'Expand a workshop',desc:'Raise a workshop to the next level',coins:60,mat:{planks:2,bricks:2},days:2,lot:'none'},
 paving:{name:'Pave the quarter lanes',desc:'Stone streets · wellbeing and trade',coins:40,mat:{stone:5},days:2,lot:'none'},
 walls:{name:'Repair fort walls',desc:'+20 fort condition',coins:80,mat:{stone:6,lime:2},days:3,lot:'none',fort:true}
};
function sites36(id){return settle037Towns37()[id]?.sites||[];}
function lotState36(id,i){let T=settle037Towns37()[id];if(T){if(T.lots?.[i])return T.lots[i];if(T.sites?.some(s=>s.lot===i&&!s.up))return {site:true};if(T.prod){for(let w of Object.values(T.prod.ws))if(w.lot===i)return {ws:w.t};return null;}}return (wsInit35[id]||[]).some(w=>w.lot===i)?{ws:true}:null;}
function fitRect36(l,k){let [x,y,w,d]=l.r;if(k==='well33'||k==='shrine33'||k==='chhatri33')return [x+(w-2)/2,y+(d-2)/2,2,2];return [x,y,w,d];}
function homeKind36(id,l){return l.t==='hut'?'hut33':l.t==='haveli'?'haveli33':region33(id)==='forest'?'hut33':'home33';}
// Desired dynamic buildings for a settlement.
function dynList36(id){let p=plan33[id];if(!p)return [];let T=settle037Towns37()[id],out=[];
 let ws=T?.prod?Object.entries(T.prod.ws).map(([key,w])=>({key,...w})):(wsInit35[id]||[]).map((w,i)=>({key:'w'+i,t:w.t,lot:w.lot}));
 for(let w of ws)if(w.lot>=0&&p.lots[w.lot]){let l=p.lots[w.lot];out.push([...l.r,'ws35',WS35[w.t]?.name||'Workshop','dyn36_'+id+'_'+w.lot,p.style,w.t,id,w.key]);}
 if(T){for(let [i,b] of Object.entries(T.lots||{})){let l=p.lots[i];if(l&&!ws.some(w=>w.lot===+i))out.push([...fitRect36(l,b.k),b.k,b.n,'dyn36_'+id+'_'+i,p.style]);}
  for(let s of T.sites||[])if(s.lot>=0&&!s.up&&p.lots[s.lot]){let l=p.lots[s.lot];out.push([...fitRect36(l,s.k),'site36',s.n,'dyn36_'+id+'_'+s.lot,p.style,s.k,id,s.id]);}}
 return out;}
const dynSig36={};
function sync36(id,force=false){let z=ZONES[id];if(!z||!plan33[id])return false;let list=dynList36(id),sig=list.map(b=>b[6]+':'+b[4]+':'+(b[8]||'')).join('|');if(!force&&dynSig36[id]===sig)return false;dynSig36[id]=sig;
 z.buildings=z.buildings.filter(b=>!String(b[6]||'').startsWith('dyn36_'));z.buildings.push(...list);
 navCache12.delete(z);reachable16.delete(z);if(typeof grid11==='function')grid11(z,id);if(id===state.zone){civilianZone30='';if(!physicalFree(z,state.x,state.y)){[state.x,state.y]=safePoint16(z,state.x,state.y);path=[];}}
 return true;}
function syncAll36(force=false){let any=false;for(let id of Object.keys(plan33))any=sync36(id,force)||any;if(any)syncSites();return any;}
// Interactive markers for workshops and building sites in the current settlement.
function dynMarks36(id){let p=plan33[id],T=settle037Towns37()[id],out=[];if(!p)return out;
 let ws=T?.prod?Object.entries(T.prod.ws):(wsInit35[id]||[]).map((w,i)=>['w'+i,w]);
 for(let [key,w] of ws){let l=p.lots[w.lot];if(l?.door)out.push({id:'ws35_'+id+'_'+key,type:'ws35',name:WS35[w.t]?.name||'Workshop',x:l.door[0],y:l.door[1],z:id,key,dyn37:true});}
 for(let s of T?.sites||[]){let l=p.lots[s.lot];if(l?.door)out.push({id:'site36_'+id+'_'+s.id,type:'site36',name:'Building site · '+s.n,x:l.door[0],y:l.door[1],z:id,sid:s.id,dyn37:true});}
 return out;}
const syncBefore36=syncSites;syncSites=function(){syncBefore36();let z=zone();if(!z||z.indoor)return;z.landmarks=z.landmarks.filter(a=>!a.dyn37);z.landmarks.push(...dynMarks36(state.zone));};
const landmarkBefore36=landmark;landmark=function(a){if(a.type==='ws35'||a.type==='site36'){let p=project(a.x,a.y);ellipse(p.x,p.y,6,3,'#e8c98030');return;}landmarkBefore36(a);};
function siteDoors36(id){let p=plan33[id];return sites36(id).map(s=>p?.lots[s.lot]?.door).filter(Boolean);}
// Site art: marking-out, plinth, walls on bamboo scaffolding, roof frame.
function scaffold36(x,y,w,d,h){const pole=(px,py)=>line(project(px,py,0),project(px,py,h),'#b9965c',1.2);for(let [px,py] of [[x-.1,y+d+.12],[x+w+.12,y+d+.12],[x+w+.12,y-.1],[x+w/2,y+d+.12],[x-.1,y+d/2]])pole(px,py);for(let z=10;z<h;z+=10){line(project(x-.1,y+d+.12,z),project(x+w+.12,y+d+.12,z),'#a8854f',.9);line(project(x+w+.12,y+d+.12,z),project(x+w+.12,y-.1,z),'#a8854f',.9);}for(let z=10;z<h;z+=10)flat(x-.1,y+d+.02,w+.2,.12,'#8e6d40');}
function siteRec36(b){let T=settle037Towns37()[b[9]];return T?.sites?.find(s=>s.id===b[10])||null;}
function siteDraw36(b){let [x,y,w,d,,name,,st,kind]=b,S=STYLE33[st]||STYLE33.deccan,s=siteRec36(b),p=s?s.prog:0,h=kind==='temple33'?60:kind==='haveli33'?50:34,t=frameTime/1000;
 flat(x-.15,y-.15,w+.3,d+.3,'#b9a77f');for(let [ax,ay,bx,by] of [[x,y,x+w,y],[x+w,y,x+w,y+d],[x+w,y+d,x,y+d],[x,y+d,x,y]])line(project(ax,ay,.3),project(bx,by,.3),'#efe9d8',1.1);
 let pile=project(x+w+.35,y+d-.5,0);for(let i=0;i<3;i++)box(x+w+.1,y+d-.9+i*.25,.5,.22,3+i*1.6*(1-p),'#b4553a','#8c3f2b','#9a4830');for(let i=0;i<3;i++){let q=project(x-.2,y+d-.4-i*.25,1+i%2*2);ellipse(q.x,q.y,2.6,2.6,'#7d5634');}
 if(p<.18){for(let [px,py] of [[x,y],[x+w,y],[x+w,y+d],[x,y+d]])line(project(px,py,0),project(px,py,8),'#6b4e32',1.4);}
 else{let ph=Math.min(5,(p-.18)/.2*5);box(x,y,w,d,ph,tint21(S.stone,12),tint21(S.stone,-4),tint21(S.stone,-18));
  if(p>.38){let wh=ph+Math.min(1,(p-.38)/.4)*(h-ph);box(x+.1,y+.1,w-.2,d-.2,wh,tint21(S.wall,10),S.wall,tint21(S.wall,-24));for(let j=ph+5;j<wh;j+=5)line(project(x+.1,y+d-.09,j),project(x+w-.1,y+d-.09,j),tint21(S.wall,-30)+'88',.5);
   if(p>.78){let k=(p-.78)/.22;for(let i=0;i<=w;i+=.45)line(project(x+i,y,h),project(x+i,y+d/2,h+16),'#7a5a3a',1);for(let i=0;i<=w;i+=.45)line(project(x+i,y+d,h),project(x+i,y+d/2,h+16),'#7a5a3a',1);line(project(x,y+d/2,h+16),project(x+w,y+d/2,h+16),'#6b4c2e',1.6);if(k>.3){let ww=w*Math.min(1,(k-.3)/.7);poly([project(x-.1,y+d+.1,h),project(x-.1+ww,y+d+.1,h),project(x-.1+ww,y+d/2,h+16),project(x-.1,y+d/2,h+16)],S.roof);}}}
  scaffold36(x,y,w,d,Math.max(18,Math.min(h+10,ph+(p>.38?(p-.38)/.4*h:6))));}
 if(working35()&&s){let wx=x+.3+((Math.sin(t*.6)+1)/2)*(w-.6);person({id:'villager',x:wx,y:y+d+.35,moving:true});let hp=project(x+w*.7,y+d+.05,8+Math.abs(Math.sin(t*3))*6);line(hp,{x:hp.x+4*zoom,y:hp.y-3*zoom},'#5b4630',1.4);}
 if(Math.hypot(state.x-(x+w/2),state.y-(y+d))<7){let q=project(x+w/2,y+d+.1,h+24),label=name+' · '+Math.round(p*100)+'%';ctx.font=`${Math.max(8,9*zoom)}px system-ui`;ctx.textAlign='center';let tw=ctx.measureText(label).width+10;ctx.fillStyle='#1f2b24d8';ctx.fillRect(q.x-tw/2,q.y-11,tw,15);ctx.fillStyle='#efd9a6';ctx.fillText(label,q.x,q.y);let bw=tw-10;ctx.fillStyle='#3a4a3f';ctx.fillRect(q.x-bw/2,q.y+6,bw,3);ctx.fillStyle='#e0b85a';ctx.fillRect(q.x-bw/2,q.y+6,bw*p,3);}}
RENDER33.site36=siteDraw36;
const wsDrawBefore36=RENDER33.ws35;RENDER33.ws35=function(b){wsDrawBefore36(b);let T=settle037Towns37()[b[9]];if(T?.sites?.some(s=>s.up&&s.ws===b[10])){scaffold36(b[0],b[1],b[2],b[3]*.42,46);}};
// Choosing plots.
function lotFits36(l,need,k){if(!l.vacant||!l.door)return false;let [ , ,w,d]=l.r;if(need==='home')return ['home','hut','haveli'].includes(l.t);if(need==='townhome')return l.t==='home'||l.t==='hut';if(need==='big')return w>=3&&d>=2.5&&(k!=='haveli33'||w>=4);return w>=2&&d>=2;}
function freeLots36(id,need,k){let p=plan33[id];if(!p)return [];return p.lots.filter(l=>lotFits36(l,need,k)&&!lotState36(id,l.i));}
function pickLot36(id,need,k,near){let c=freeLots36(id,need,k);if(!c.length)return null;let [px,py]=near||plan33[id].quarters[0]?.hub||ZONES[id].spawn;const pen=l=>(k==='ws35')===!!l.ws?0:40;c.sort((a,b)=>Math.hypot(a.r[0]-px,a.r[1]-py)+pen(a)-Math.hypot(b.r[0]-px,b.r[1]-py)-pen(b));return c[0];}
function reserve36(id){let p=plan33[id];if(!p)return 0;if(p._res==null)p._res=Math.ceil(p.lots.filter(l=>l.vacant&&(l.t==='home'||l.t==='hut')).length*.3);return p._res;}
function matCost36(id,mat){let T=town37(id),P=prod35(id),missing={},cost=0;for(let [k,q] of Object.entries(mat)){let have=P.s[k]||0,lack=Math.max(0,q-have);if(lack>0){missing[k]=Math.round(lack*10)/10;cost+=lack*price35(id,k)*1.1;}}return {missing,cost:Math.ceil(cost)};}
function quote36(id,key){let d=PROJ36[key],m=matCost36(id,d.mat);return {coins:d.coins,mat:m.cost,total:d.coins+m.cost,missing:m.missing};}
function nextSiteId36(T){T.seq=(T.seq||0)+1;return 's'+T.seq;}
function startSite36(id,key,by,opt={}){let T=town37(id),P=prod35(id),d=PROJ36[key];if(!d)return 'Unknown project';
 if(d.fort&&!army9().forts[id])return 'Only fortified settlements have walls to repair.';
 if(key==='paving'&&(T.paved||T.sites?.some(s=>s.p==='paving')))return 'The lanes are already paved or being paved.';
 if(key==='walls'&&T.sites?.some(s=>s.p==='walls'))return 'Wall repairs are already under way.';
 let lot=null,kind=d.kind||null,ws=null,wsKey=null;
 if(key==='expand'){wsKey=opt.ws;let w=P.ws[wsKey];if(!w)return 'Choose a workshop to expand.';if(w.lvl>=3)return 'This workshop is already at its largest.';if(T.sites?.some(s=>s.up&&s.ws===wsKey))return 'This workshop is already being expanded.';}
 else if(d.lot!=='none'){if(key==='workshop'){ws=opt.type;if(!WS35[ws])return 'Choose a workshop type.';}let l=pickLot36(id,opt.need||d.lot,kind,opt.near);if(!l)return 'No vacant plot of a suitable size remains in this settlement.';lot=l;if(key==='homes')kind=homeKind36(id,l);}
 let q=quote36(id,key);
 for(let [k,v] of Object.entries(d.mat)){let t=take35(P.s,k,v);}
 let n=key==='workshop'?WS35[ws].name:key==='expand'?'Expansion · '+WS35[P.ws[wsKey].t].name:key==='homes'?(kind==='hut33'?'Homesteads':kind==='haveli33'?'Haveli':'Row of homes'):d.name;
 let s={id:nextSiteId36(T),lot:lot?lot.i:-1,k:kind||'',n,p:key,prog:0,by,day:state.days};if(ws)s.ws=ws;if(wsKey){s.ws=wsKey;s.up=1;}
 (T.sites??=[]).push(s);sync36(id);syncSites();return s;}
function completeSite36(id,T,s){let p=plan33[id],P=prod35(id),d=PROJ36[s.p];T.sites=T.sites.filter(x=>x!==s);
 if(s.p==='workshop'&&s.lot>=0){P.n=(P.n||0)+1;P.ws['n'+P.n]={t:s.ws,lvl:1,lot:s.lot,out:0,short:null,staff:1};P._capf=null;}
 else if(s.p==='expand'){let w=P.ws[s.ws];if(w){w.lvl=Math.min(3,w.lvl+1);P._capf=null;}}
 else if(s.p==='paving')T.paved=1;
 else if(s.p==='walls'){let f=army9().forts[id];if(f)f.condition=Math.min(100,(f.condition||60)+20);}
 else if(s.lot>=0)(T.lots??={})[s.lot]={k:s.k,n:s.n,d:state.days};
 if(s.p==='temple'&&gov37(id).sw&&state.realm)state.realm.legitimacy=clamp((state.realm.legitimacy||50)+1,0,100);
 (T.done??=[]).push({p:s.p,n:s.n,d:state.days,by:s.by});if(T.done.length>10)T.done.shift();
 T.mood=clamp((T.mood||0)+(s.by==='player'?2.5:1),-10,10);sync36(id);
 if(s.by==='player'){log('Completed in '+ZONES[id].name+': '+s.n);notify(s.n+' completed in '+ZONES[id].name);}else if(id===state.zone)notify('New buildings completed: '+s.n);}
function rate36(id,T){let st=staff37(id,T);return (.4+.8*(st.build??1))*(T.works>=state.days?1.35:1);}
function buildMinutes36(minutes){let s=state.settle037;if(!s?.towns)return;let changed=false;for(let [id,T] of Object.entries(s.towns)){if(!T.sites?.length)continue;let r=rate36(id,T);for(let site of T.sites.slice()){let d=PROJ36[site.p];if(!d){T.sites=T.sites.filter(x=>x!==site);continue;}site.prog=Math.min(1,site.prog+minutes/(d.days*1440)*r);if(site.prog>=1){completeSite36(id,T,site);changed=true;}}}if(changed)syncSites();}
// Towns fund their own growth when housing is short and the purse allows.
function buildDay36(id,T){if(!plan33[id])return;let cap=capacity37(id,T),m=sizeMul37(T),townSites=(T.sites||[]).filter(s=>s.by==='town').length,maxSites=Math.min(3,1+Math.floor(m/3));
 if(townSites<maxSites&&T.pop>cap*.93&&T.W>42){let q=quote36(id,'homes'),cost=Math.round(q.coins*(1+.15*(tier29(id)-1)))+q.mat;if(T.purse>=cost+40&&freeLots36(id,'townhome').length>reserve36(id)){let s=startSite36(id,'homes','town',{need:'townhome'});if(typeof s==='object'){T.purse-=cost;}}}
 else if(townSites<maxSites&&T.purse>1600*m&&amenity37(id,T)<.5&&!(T.sites||[]).some(s=>s.by==='town'&&s.p!=='homes')){let key=!civicCount37(id).well33?'well':['mughal','sultanate'].includes(region33(id))?'mosque':'temple';let q=quote36(id,key);if(T.purse>=q.total+200&&freeLots36(id,PROJ36[key].lot,PROJ36[key].kind).length){let s=startSite36(id,key,'town');if(typeof s==='object')T.purse-=q.total;}}}
// Building-site interaction: lend a hand.
function sitePanel36(id,sid){let T=town37(id),s=T.sites?.find(x=>x.id===sid);if(!s){close();return;}let d=PROJ36[s.p],r=rate36(id,T),left=Math.max(0,(1-s.prog)*d.days/Math.max(.1,r));
 let stage=s.prog<.18?'Marking out the plot':s.prog<.38?'Laying the plinth':s.prog<.78?'Raising the walls':'Roofing';
 open(`<div class="tag">${esc(ZONES[id].name)} · ${esc(district33(id,...(plan33[id]?.lots[s.lot]?.door||[0,0]))||'')}</div><h1>${esc(s.n)}</h1><p>${esc(d.desc)}.</p>${rrow('Progress',Math.round(s.prog*100)+'% · '+stage)}${rrow('Estimated time left',left<1?Math.round(left*24)+' hours':Math.round(left*10)/10+' days')}${rrow('Builders available',Math.round((staff37(id,T).build??1)*100)+'%')}${rrow('Funded by',s.by==='player'?'You':'Town purse')}${btn('Lend a hand','Two hours of labour · speeds the work · +XP',`site36Help:${id}:${sid}`,state.stamina<15||helpUsed44('site',id,sid),true)}${btn('Construction ledger','All projects in this settlement','town33:build')}${btn('Close','','close')}`);}
const interactBefore36=interact;interact=function(id){let a=getActor(id);if(a?.type!=='site36')return interactBefore36(id);if(modal||busy||combat)return;if(dist(a)>2.05){go(id);return;}sitePanel36(a.z,a.sid);};
const handleBefore36=handle;handle=function(action){let [k,id,sid]=String(action||'').split(':');if(k==='site36Help'){let T=town37(id),s=T.sites?.find(x=>x.id===sid);if(!s||state.zone!==id||state.stamina<15||helpUsed44('site',id,sid))return;markHelp44('site',id,sid);let d=PROJ36[s.p];s.prog=Math.min(.999,s.prog+.25/d.days);state.stamina=Math.max(0,state.stamina-14);state.xp+=8;clockAdd(120);townMood34(id,.5);save();refresh();notify('You worked on the site · +8 XP');sitePanel36(id,sid);return;}return handleBefore36(action);};


// ── p37.js ──

// ════════════════════════════════════════════════════════════════════════════
