// BUILD 045 — one world, direct combat, two hostile engagement slots.
function hideActor45(a){let c=battle44?.encounter45;return !!c&&(c.training&&a.id==='captain'||!c.training&&a.group===c.group);}
function attackerSlots45(r,enemies){
 let live=new Set(enemies.map(u=>u.uid)),dist=u=>Math.hypot(u.x-state.x,u.y-state.y);
 // Preserve the two slots until a combatant falls or is left well behind.
 let chosen=[...new Set(r.attackers45||[])].filter(id=>live.has(id)&&enemies.some(u=>u.uid===id&&dist(u)<14)).slice(0,2);
 let sorted=enemies.slice().sort((a,b)=>dist(a)-dist(b)||a.uid.localeCompare(b.uid));
 for(let u of sorted){if(chosen.length>=2)break;if(!chosen.includes(u.uid))chosen.push(u.uid);}
 r.attackers45=chosen;return new Set(chosen);
}
function enemyStrike45(r,u,base){
 let c=r.encounter45;
 if(c?.training){if(state.q===0&&active()==='spar'&&tutorial41().stage===1&&guard44){tutorial41().stage=2;notify(dv45('Guard successful. Release Guard (G) and Dodge (Space).||Guard successful. Release Guard and press Dodge.'));save();}return;}
 let damage=c?Math.max(2,foeStats13(c.remaining[u.index45].id,false,c.level13,c.group).power-defense8()*.65):base-defense8()*.22;
 let hurt=r.guard>0?0:Math.max(1,Math.round(damage*(guard44?.25:1)));
 state.hp=Math.max(0,state.hp-hurt);r.fx.push({x:state.x,y:state.y,text:hurt?'−'+hurt:'Evaded',t:.7});if(typeof fxPlayerHit50==='function')fxPlayerHit50(u,hurt);/* 57-fx */
}
function worldStatus45(r,friends,enemies,slots){
 if(r.encounter45?.training&&state.q===0&&active()==='spar'){let q=drill41[tutorial41().stage]||drill41[0];return q[0]+' · '+dv45(q[1]);}
 return (friends.length?friends.length+' allies · ':'')+enemies.length+' enemies · Max 2 targeting you';
}
function snapshotEncounter45(r){
 let c=r.encounter45;
 for(let u of r.units){let f=c.remaining[u.index45];if(f)f.hp=Math.round(u.hp);}
 let index=c.remaining.findIndex(f=>f.hp>0);if(index<0)return;
 c.index=index;c.stamina=Math.round(state.stamina);c.maxStamina=100;c.guard=false;
 c.world045={zone:r.z,units:r.units.map(u=>({i:u.index45,x:u.x,y:u.y})),attackers:r.attackers45||[]};
 delete c.arena040;adventure().encounter=c;
}
function finishEncounter45(won,withdraw=false){
 let r=battle44,c=r?.encounter45;if(!c)return;
 for(let u of r.units)if(u.enemy44&&c.remaining[u.index45])c.remaining[u.index45].hp=Math.round(u.hp);
 if(!withdraw&&typeof rpgBattleEnd80==='function')rpgBattleEnd80(r,won);/* 80-rpg: bond, victories */c.stamina=Math.round(state.stamina);battle44=null;hold44=guard44=false;hud44.hidden=true;combat=c;adventure().encounter=null;endEncounter(won,withdraw);
}
function strikeEncounter45(r,skill){
 let c=r.encounter45,coach=c.training&&state.q===0&&active()==='spar';
 if(coach&&[1,2].includes(tutorial41().stage)){r.cool=.4;return;}
 let bow=!c.training&&state.weapon==='bow',id=typeof skill==='string'?skill:arts39().equipped,tech=!c.training&&skill&&id&&usableArt40(id)?SKILL39[id]:null;
 if(skill&&!tech){r.cool=.4;notify('Equip a learned combat skill in Character before fighting.');return;}
 if(tech&&r.skill>0)return;
 if(id==='volley'&&tech)bow=true;
 let p=profileAttack40(bow),range=c.training?1.85:tech?.reach||p.reach;
 if(bow&&!count('arrows')){r.cool=.6;notify('No arrows · switch to melee (X).');return;}
 let u=actualTarget44(r,range);
 if(!u){r.cool=.35;return;}
 let cost=c.training?3:tech?.cost||p.stamina;if(state.stamina<cost){r.cool=.5;return;}
 r.cool=c.training?.6:p.delay;r.skill=tech?(tech.cd||4):r.skill;state.stamina=Math.max(0,state.stamina-cost);if(bow)state.items.arrows--;
 state.yaw=Math.atan2(u.y-state.y,u.x-state.x);attackUntil=performance.now()+330;
 let critical=!c.training&&Math.random()<Math.min(.35,.06+focus8()),dmg=c.training?1:Math.max(3,Math.round(damage8(bow?'bow':'strike')*(tech?.power||1)*(critical?1.45:1)));
 u.hp=Math.max(0,u.hp-dmg);if(tech?.stagger)u.cool+=tech.stagger;
 r.fx.push({x:u.x,y:u.y,text:'−'+dmg,t:.8});if(typeof fxHit50==='function')fxHit50(r,u,bow,critical,dmg);/* 57-fx: sparks, arrow arc, knockback */
 if(tech?.area)for(let q of r.units)if(q!==u&&q.enemy44&&q.hp>0&&Math.hypot(q.x-state.x,q.y-state.y)<=tech.area&&segment16(zone(),state.x,state.y,q.x,q.y)){q.hp=Math.max(0,q.hp-Math.round(dmg*.72));q.cool+=tech.stagger||0;}
 if(tech?.guard)r.guard=tech.guard;
 c.turn=Math.min(10000,c.turn+1);
 if(coach&&tutorial41().stage===0){tutorial41().stage=1;hold44=false;notify('Good strike. Hold Guard (G).');}
 if(c.training)practiceAward13('spar','Swordsmanship',3);else{if(c.turn<=12)addSkill(bow?'Archery':'Swordsmanship',1);wear12(syncGear8().slots[bow?'bow':'sword'],1);}
 hitSound13(true,critical);
 if(!r.units.some(u=>u.enemy44&&u.hp>0)){finishEncounter45(true);return;}
 if(u.hp<=0||c.training){snapshot44();save();}
}
showEncounter=function(){
 let c=combat;if(!c)return;
 let z=zone(),n=nav12(z),saved=c.world045,restored=adventure().encounter===c||!!c.arena040||!!saved;
 if(c.training){state.weapon='sword';if(state.q===0&&active()==='spar'){if(!restored)tutorial41().stage=0;else if(c.remaining[0].hp<3&&tutorial41().stage===0)tutorial41().stage=1;}}
 if(!restored&&!c.training&&realm().companions.length){c.remaining[0].hp=Math.max(1,c.remaining[0].hp-8);realm().companions=[];}
 let used=new Set(),start=nearest12(n,state.x,state.y),reach=floodAgents12(n,start),cells=[];let a=c.training?getActor('captain'):null,origin=!c.training&&GROUPS[c.group]?.site?getActor(GROUPS[c.group].site):null,residents=z.cave49?caveResidents49(z):[];
 for(let j=0;j<reach.end;j++){let i=reach.q[j], [x,y]=point12(n,i),d=Math.hypot(x-state.x,y-state.y);if(d<.8||d>20||!physicalFree(z,x,y))continue;let score=a?Math.hypot(x-a.x,y-a.y)+Math.abs(d-2)*.2:origin?Math.hypot(x-origin.x,y-origin.y):Math.abs(d-5.0)-1.5*Math.cos(Math.atan2(y-state.y,x-state.x)-state.yaw)+(segment16(z,state.x,state.y,x,y)?0:9);cells.push({i,x,y,score});}
 cells.sort((a,b)=>a.score-b.score);let units=[];
 for(let i=0;i<c.remaining.length;i++){let f=c.remaining[i];if(!f.hp)continue;let prior=saved?.zone===state.zone&&saved.units.find(v=>v.i===i),p=prior&&physicalFree(z,prior.x,prior.y)?prior:residents[i]&&physicalFree(z,residents[i].x,residents[i].y)&&dist(residents[i])>.8?residents[i]:cells.find(v=>!used.has(v.i)&&units.every(u=>Math.hypot(v.x-u.x,v.y-u.y)>.85))||cells.find(v=>!used.has(v.i))||{i:start,x:state.x,y:state.y};
 used.add(p.i);let d=FOES[f.id],kind=['boar','wolf'].includes(f.id)?f.id:'infantry';
 units.push({id:d.art,name:d.name,uid:'F'+i,index45:i,x:p.x,y:p.y,kind,hp:f.hp,maxHp:f.maxHp||d.hp,enemy44:true,battle44:true,path:[],cool:.85+i*.16,moving:false});
 }
 combat=null;timing=null;if(rt40)teardown40();close();path=[];pending=null;selectedTarget=null;projectile=null;fieldShot28=null;
 battle44={o:{name:c.training?'Captain’s practice drill':GROUPS[c.group].name},encounter45:c,z:state.zone,units,cool:0,skill:0,guard:0,fx:[],pathClock:0,saveClock:0,attackers45:saved?.attackers||[]};
 if(restored)state.stamina=c.stamina;
 if(c.training)state.stamina=Math.max(45,state.stamina);
 roadSafeUntil=performance.now()+15000;for(let u of units)u.cool=Math.max(u.cool,restored?1.25:1.8);hud44.hidden=false;coach41.hidden=true; $('battleName44').textContent=battle44.o.name;$('battleStrength44').textContent=worldStatus45(battle44,[],units,new Set());
 if(!units.length){finishEncounter45(true);return;}if(typeof rpgJoin80==='function')rpgJoin80(battle44);/* 80-rpg: party companions join */save();notify(dv45(c.training?'Approach the captain · Attack (F)||Approach the captain · tap Attack':'Fight here · Attack (F), Guard (G), Dodge (Space)||Fight here · Attack, Guard and Dodge buttons'));
};
const validWorld45=validate13;validate13=function(raw){let s=validWorld45(raw),c=s.adventure?.encounter,w=raw.adventure?.encounter?.world045;if(c&&w?.zone===s.zone&&Array.isArray(w.units)){let z=ZONES[s.zone];c.world045={zone:s.zone,units:w.units.filter(u=>u&&Number.isInteger(u.i)&&u.i>=0&&u.i<c.remaining.length&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&u.x>=0&&u.x<z.width&&u.y>=0&&u.y<z.height).slice(0,c.remaining.length).map(({i,x,y})=>({i,x,y})),attackers:Array.isArray(w.attackers)?w.attackers.filter(v=>typeof v==='string'&&/^F\d+$/.test(v)).slice(0,2):[]};}return s;};
const oldPause45=$('withdraw44').onclick;
$('withdraw44').onclick=()=>{if(!battle44?.encounter45){oldPause45();return;}let c=battle44.encounter45;hold44=guard44=false;save();open('<div class="tag">Paused · '+esc(battle44.o.name)+'</div><h1>Combat paused</h1>'+btn('Resume fight','','resume45',false,true)+btn('Save progress','','save45')+btn(c.training?'Stop practice':'Withdraw','Story encounters must be completed','withdraw45',!c.training&&mandatoryFight13(c.group)));};
const h45=handle;handle=function(k){if(k==='resume45'){close();return;}if(k==='save45'){save();notify('Progress saved');return;}if(k==='withdraw45'){let c=battle44?.encounter45;if(c&&(c.training||!mandatoryFight13(c.group)))finishEncounter45(false,true);return;}return h45(k);};
const oldMount45=mount;mount=function(){if(battle44){notify('Finish combat before mounting.');return;}return oldMount45();};
const oldGo45=go;go=function(id){if(battle44){notify('Complete or pause the fight before interacting.');return;}return oldGo45(id);};
const oldInteract45=interact;interact=function(id){if(battle44)return;return oldInteract45(id);};
const oldPanel45=panel;panel=function(p){if(battle44&&!modal){notify('Pause or finish combat first.');return;}return oldPanel45(p);};
const oldEnter45=enterRegion;enterRegion=function(...a){if(battle44){notify('Finish the encounter before travelling.');return;}return oldEnter45(...a);};
const oldTarget45=actualTarget44;actualTarget44=function(r,range=Infinity){let u=r.units.find(u=>u.uid===r.target45&&u.enemy44&&u.hp>0&&Math.hypot(u.x-state.x,u.y-state.y)<=range&&segment16(zone(),state.x,state.y,u.x,u.y));return u||oldTarget45(r,range);};
canvas.addEventListener('pointerdown',e=>{let r=battle44;if(!r||modal||viewMode!=='iso')return;let hit=r.units.filter(u=>u.enemy44&&u.hp>0).map(u=>{let p=project(u.x,u.y,['wolf','boar'].includes(u.kind)?12:24);return {u,d:Math.hypot(p.x-e.clientX,p.y-e.clientY)};}).sort((a,b)=>a.d-b.d)[0];if(!hit||hit.d>Math.max(23,28*zoom))return;e.preventDefault();e.stopImmediatePropagation();r.target45=hit.u.uid;let u=hit.u,range=r.encounter45?.training?1.85:profileAttack40(state.weapon==='bow').reach;if(Math.hypot(u.x-state.x,u.y-state.y)<=range){attackWorld44();return;}let p=route(u.x,u.y,true);if(p){path=p;pending=null;}},true);
const oldPerson45=person;person=function(a,p=false){if(!p&&a.battle44&&['boar','wolf'].includes(a.kind)){drawSprite21(a);let P=project(a.x,a.y,22),w=24*zoom;ctx.fillStyle='#1b2924';ctx.fillRect(P.x-w/2,P.y-8,w,3);ctx.fillStyle='#ca6047';ctx.fillRect(P.x-w/2,P.y-8,w*a.hp/a.maxHp,3);return;}oldPerson45(a,p);};
const coachCombat45=coachRefresh41;coachRefresh41=function(){if(battle44){coach41.hidden=true;return;}coachCombat45();};
addEventListener('keydown',e=>{if(!battle44||modal)return;let k=e.key.toLowerCase();if(k==='t'){e.preventDefault();e.stopImmediatePropagation();beltUse19(3);}else if(k==='e'){e.preventDefault();e.stopImmediatePropagation();}},true);
const combatCSS45=document.createElement('style');combatCSS45.textContent='#worldBattle44 small{max-width:420px;line-height:1.35}#worldBattle44{pointer-events:auto}@media(max-width:480px) and (orientation:portrait){#worldBattle44{max-width:92vw;top:calc(145px + env(safe-area-inset-top,0px))}#worldBattle44 small{max-width:80vw}}';document.head.append(combatCSS45);

$('attackBtn').onclick=()=>useWeapon();
