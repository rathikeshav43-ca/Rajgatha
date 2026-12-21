// Build 020: focused single-player campaign, bounded checkpoint snapshots and optional detailed administration.
const checkpointTypes20=['chapter','encounter','manual'];
const checkpointNames20={chapter:'Chapter checkpoint',encounter:'Before the encounter',manual:'Manual save'};
function checkpoints20(){return state.checkpoints020??={slots:{},pending:false};}
function safeCheckpoint20(s=state){
 if(s===state&&(loading13||recoveryRaw13!==null||busy||combat||fortTiming||scene&&s.checkpoints020?.pending))return false;
 if(s.life028?.voyage||s.adventure?.encounter||s.adventure?.journey||s.story?.journey||s.checkpoints020?.pending||s.hp<=0)return false;
 // Do not create a new checkpoint partway through an unresolved command operation.
 let id=QUESTS[s.q]?.steps[s.step]?.[0];if(id?.startsWith('fortop:')){let b=s.localActs?.battles?.[id.slice(7)];if(b&&b.round>0&&!b.done)return false;}
 let b=s.localActs?.battles?.[s.balance013?.fortOpen];if(b&&b.round>0&&!b.done)return false;
 return true;
}
function makeCheckpoint20(kind,quiet=false){
 if(!checkpointTypes20.includes(kind)||!safeCheckpoint20()){if(!quiet)notify('Finish the encounter or journey before creating a checkpoint.');return false;}
 try{compact13();let raw={...state};delete raw.checkpoints020;let snapshot=JSON.parse(JSON.stringify(raw));if(JSON.stringify(snapshot).length>750000)throw Error('Checkpoint exceeds size limit');
 // A saved checkpoint is a complete game state, not a list of rewards to grant again.
 let old=checkpoints20().slots[kind];checkpoints20().slots[kind]=snapshot;
 if(!save()){if(old)checkpoints20().slots[kind]=old;else delete checkpoints20().slots[kind];if(!quiet)notify('Checkpoint not saved. Export a backup.');return false;}
 if(!quiet)notify(checkpointNames20[kind]+' saved');return true;
 }catch(e){if(!quiet)notify('Checkpoint not saved: '+e.message);return false;}
}
const validateBefore20=validate13;
validate13=function(raw){let s=validateBefore20(raw);if(raw.supplyPolicy020!==undefined)s.supplyPolicy020=bool13(raw.supplyPolicy020,'automatic supplies');if(raw.checkpoints020!==undefined){let c=raw.checkpoints020;obj13(c,'checkpoints020');let slots=c.slots??{};obj13(slots,'checkpoint slots');let clean={slots:{},pending:c.pending===undefined?false:bool13(c.pending,'checkpoint pending')};for(let k of checkpointTypes20){if(slots[k]===undefined)continue;try{let snap=slots[k];if(JSON.stringify(snap).length>750000)throw Error('Checkpoint too large');if(snap?.checkpoints020!==undefined)throw Error('Nested checkpoint not allowed');let v=validate13(snap);if(!safeCheckpoint20(v))throw Error('Checkpoint contains an unresolved encounter');clean.slots[k]=v;}catch(e){console.warn('Skipped invalid checkpoint',k,e.message);}}s.checkpoints020=clean;}return s;};
function checkpointLabel20(s){return `Location: ${ZONES[s.zone]?.name||'Unknown location'} · Day ${s.days} · Active chapter: ${QUESTS[s.q]?.title||'Campaign completed'} · Lv. ${levelFor26(s)}`;}
function checkpointPanel20(defeated=false){if(busy||combat||fortTiming)return;let c=checkpoints20(),rows=checkpointTypes20.map(k=>{let snap=c.slots[k];return snap?`<div class="cp-card20"><div class="tag">${checkpointNames20[k]}</div><b>${esc(checkpointLabel20(snap))}</b><small>Health ${Math.round(snap.hp)}/100 · ${snap.coins} coins · ${snap.xp} XP</small>${btn(defeated?'Respawn here':'Load this checkpoint','Restores the entire saved world and character','cpLoad20:'+k,false,defeated&&k==='encounter')}</div>`:`<div class="cp-card20"><b>${checkpointNames20[k]}</b><small>No checkpoint yet.</small></div>`;}).join('');
 open(`<div class="tag">${defeated?'The journey is not over':'Progress & recovery'}</div><h1>${defeated?'You have fallen':'Saved games'}</h1><p>${defeated?'Return to a checkpoint to try again. Everything after that checkpoint, including items, army losses and public accounts, will be rolled back.':'Autosave is active. Keep a manual checkpoint or export a backup.'}</p>${defeated?'':btn('Save here','Create or replace your manual checkpoint','cpSave20',!safeCheckpoint20(),true)}${rows}${defeated?btn('Recover at a shelter','Keep current quest progress; retain encounter costs and recover to 45 health','cpShelter20'):btn('Export backup','','cpExport20')+btn('Import backup','','import')}${defeated?'':btn('Back to adventure','','close')}`,defeated);
}
function restoreCheckpoint20(kind,confirmed=false){let c=checkpoints20(),snap=c.slots[kind];if(!snap||busy||combat||fortTiming)return;if(!confirmed){open(`<div class="tag">Saved games</div><h1>Return to this checkpoint?</h1><p>${esc(checkpointLabel20(snap))}</p><p>All progress after this checkpoint will be replaced. Your manual save remains separate.</p>${btn('Restore checkpoint','','cpConfirm26:'+kind,false,true)}${btn('Cancel','','cpCancel26')}`,true);return;}
 try{let next=validate13(JSON.parse(JSON.stringify(snap)));if(!safeCheckpoint20(next))throw Error('Unsafe checkpoint');let slots={};for(let k of checkpointTypes20){let candidate=c.slots[k];if(!candidate)continue;
 // Discard checkpoints from the abandoned future, except the explicit manual save (a separate save slot).
 if(k==='manual'||k===kind||candidate.q<next.q||candidate.q===next.q&&candidate.step<=next.step&&candidate.days*1440+candidate.minute<=next.days*1440+next.minute)slots[k]=candidate;}
 next.checkpoints020={slots,pending:false};c.pending=false;applyState13(next);selectedTarget=null;projectile=null;roadSafeUntil=performance.now()+15000;roadDistance=0;save();notify('Returned to '+checkpointNames20[kind]);if(state.q===0&&state.step===0&&!balance13().controlsSeen&&!state.chronicle.length)intro();
 }catch(e){notify('Unable to restore checkpoint: '+e.message);}}
const advanceBefore20=advance;
advance=function(id){let oldQ=state.q,ok=advanceBefore20(id);if(ok&&state.q!==oldQ){let owner=state;queueMicrotask(()=>{if(state===owner&&safeCheckpoint20())makeCheckpoint20('chapter',true);});}return ok;};
const encounterBefore20=startEncounter;
startEncounter=function(group){if(!combat&&!busy&&group!=='training'&&GROUPS[group]&&count('woodSword')&&safeCheckpoint20())makeCheckpoint20('encounter',true);return encounterBefore20(group);};
const travelBefore20=storyTravel;
storyTravel=function(to){if(to!==state.zone&&state.travelUnlocked&&unlockedZones().includes(to)&&entry15(to).ok&&count('food')&&safeCheckpoint20())makeCheckpoint20('encounter',true);return travelBefore20(to);};
const fortBefore20=startFortTiming;
startFortTiming=function(o){if(battleAllowed(o)&&force9(o)>=required9(o)&&!battleFor(o).round&&safeCheckpoint20())makeCheckpoint20('encounter',true);return fortBefore20(o);};
const endBefore20=endEncounter;
endEncounter=function(won,withdraw=false){let lost=!!combat&&!combat.training&&!won&&!withdraw;endBefore20(won,withdraw);if(lost){checkpoints20().pending=true;save();checkpointPanel20(true);}};
const closeBefore20=close;
close=function(){if(!loading13&&(state.checkpoints020?.pending||state.life028?.voyage))return;return closeBefore20();};
const restoreBefore20=restoreFight13;
restoreFight13=function(){if(state.checkpoints020?.pending){checkpointPanel20(true);return true;}if(!checkpoints20().slots.chapter&&safeCheckpoint20())makeCheckpoint20('chapter',true);return restoreBefore20();};
const bootBefore20=boot13;
boot13=function(){bootBefore20();if(recoveryRaw13===null&&!checkpoints20().slots.chapter&&safeCheckpoint20())makeCheckpoint20('chapter',true);};
// Keep the physical visits and narrative decisions; delegate routine bookkeeping to local staff.
const workshopBefore20=localPanel;
function canWorkshop20(t){let a=t&&getActor(t.id);return !!(t&&a&&active()==='local:'+t.id&&state.zone===t.room&&dist(a)<=2.05&&!localState().work[t.id]?.done);}
localPanel=function(t){if(!canWorkshop20(t))return;open(`<div class="tag">${esc(t.building)} · Local responsibilities</div><h1>${esc(t.title)}</h1><p>${esc(t.brief)}</p><div class="cp-card20"><b>Speak with the local official</b><p>Inspect the situation here and entrust the routine records or provisioning to the people responsible. You can still do the detailed exercise yourself.</p>${btn('Delegate and continue','Staff complete the routine work; no extra practice skill reward','delegate20:'+t.id,false,true)}${btn('Handle the details personally','Optional allocation or evidence exercise','workDetail20:'+t.id)}</div>${btn('Return to the world','','close')}`);};
function delegateWorkshop20(t){if(!canWorkshop20(t))return;let w=localWork(t);if(t.kind==='allocate')w.values=t.needs.slice();else w.answers=t.questions.map(q=>q[2]);w.done=true;w.delegated=true;if(realmReady()){let r=realm();if(t.skill==='Compassion')r.welfare=realmBound(r.welfare+1);else if(t.skill==='Commerce')r.trade=realmBound(r.trade+1);else r.integrity=realmBound(r.integrity+1);}log('Local officials completed routine work · '+t.title);advance('local:'+t.id);close();save();notify('Local responsibility completed');}
// Existing detailed exercise redraws must stay in the detailed view, not return to the summary on every click.
const handlerBefore20=handle;
handle=function(action){let [k,id]=String(action||'').split(':');if(state.checkpoints020?.pending&&!['cpLoad20','cpShelter20','cpConfirm26','cpCancel26'].includes(k))return;
 if(k==='cpConfirm26'){if(checkpointTypes20.includes(id))restoreCheckpoint20(id,true);return;}if(k==='cpCancel26'){checkpointPanel20(!!state.checkpoints020?.pending);return;}if(k==='cpOpen20'){checkpointPanel20();return;}if(k==='cpSave20'){makeCheckpoint20('manual');checkpointPanel20();return;}if(k==='cpLoad20'){restoreCheckpoint20(id);return;}if(k==='cpShelter20'){if(!state.checkpoints020?.pending)return;checkpoints20().pending=false;save();close();if(storyState().journey||adventure().journey)mapPanel();return;}
 if(k==='supplyPolicy20'&&realmReady()&&!busy&&!combat&&!fortTiming){state.supplyPolicy020=state.supplyPolicy020===false;save();realmPanel();return;}
 if(k==='cpExport20'){exportRaw13(JSON.stringify(state,null,2),'rajgatha-build'+BUILD.slice(0,3)+'-save.json');return;}
 if(k==='delegate20'){delegateWorkshop20(LOCAL_SITES[id]);return;}if(k==='workDetail20'){let t=LOCAL_SITES[id];if(canWorkshop20(t))workshopBefore20(t);return;}
 if(['locAdjust','locAnswer','locCommit'].includes(k)){let f=localPanel;localPanel=workshopBefore20;try{handlerBefore20(action);}finally{localPanel=f;}return;}
 // Restore the pre-operation checkpoint rather than repeatedly paying troop losses on a failed mandatory command.
 if(k==='fortRetry'){let o=fortLookup(id),s=checkpoints20().slots.encounter;if(o&&!o.raid&&battleAllowed(o)&&battleFor(o).failed&&s&&s.zone===state.zone&&s.q===state.q&&s.step===state.step){restoreCheckpoint20('encounter');return;}}
 handlerBefore20(action);
 if(['reset','recoverNew'].includes(k)&&!checkpoints20().slots.chapter&&safeCheckpoint20())makeCheckpoint20('chapter',true);
 if(k==='rest'&&!busy&&!combat&&safeCheckpoint20())makeCheckpoint20('encounter',true);
};
// Quartermasters automatically move existing grain, reserving central civilian and field supplies first.
// No resource is created by the transfer; ordinary settlement still consumes garrison supplies.
function supplyFort20(){if(!realmReady()||state.supplyPolicy020===false)return 0;let r=realm(),reserve=28+Math.ceil(fieldRation11()*.7),moved=0;let forts=Object.entries(army9().forts).filter(([,f])=>f.owner==='Swarajya'&&f.garrison>0).map(([id,f])=>({id,f,s:fortSupply11(id)}));forts.sort((a,b)=>a.s.grain/Math.max(1,a.f.garrison)-b.s.grain/Math.max(1,b.f.garrison));for(let {f,s} of forts){let need=Math.min(s.capacity,2*Math.ceil(f.garrison*.35)),n=Math.min(Math.max(0,need-s.grain),Math.max(0,r.grain-reserve));if(n>0){r.grain-=n;s.grain+=n;moved+=n;}}if(moved)log('Quartermasters distributed '+moved+' grain from central reserves.');return moved;}
const settlementBefore20=realmSeason;
realmSeason=function(){if(!realmReady())return false;supplyFort20();return settlementBefore20();};
// A concise kingdom view; all operational systems remain accessible on demand.
const realmBefore20=realmPanel;
realmPanel=function(tab='overview',detail=''){
 if(tab!=='overview'||!realmReady()||busy||combat)return realmBefore20(tab,detail);
 syncArmy9();let r=realm(),a=army9(),f=realmForecast(),net=f.collected+f.market-f.wages-f.maintenance-f.admin,forts=Object.values(a.forts).filter(f=>f.owner==='Swarajya'),alerts=Object.entries(a.alerts||{}),projects=Object.entries(r.projects||{}).filter(([k,v])=>!v.done),food=Math.round(clamp(r.grain/Math.max(1,Math.ceil(militaryTotal9()*.35))*100,0,100));
 let stats=[['Public treasury',fmt(r.cash)],['Next weekly balance',(net>=0?'+':'')+fmt(net)],['Controlled forts',forts.length],['Military strength',militaryTotal9()],['Public welfare',Math.round(r.welfare)+'/100'],['Army morale',Math.round(r.morale)+'/100'],['Food cover',food+'%'],['Legitimacy',Math.round(r.legitimacy)+'/100']];
 open(`<div class="tag">${realmRoyal()?'Royal council':'Swarajya administration'} · Day ${state.days}</div><h1>Realm</h1><p class="quiet20">Routine income, wages and maintenance settle automatically. Decide policy and respond to urgent needs.</p><div class="realm-kpis">${stats.map(([n,v])=>`<div><small>${esc(n)}</small><strong>${esc(v)}</strong></div>`).join('')}</div><section class="cp-card20"><h3>Council briefing</h3><p>Next settlement: day ${a.nextDay??state.days+7} · ${projects.length} active public works.</p>${alerts.length?`<p class="warn20">${alerts.map(([z,v])=>esc(ZONES[z].name)+' · raid warning, day '+esc(v.due)).join('<br>')}</p>`:'<p>No urgent fort warnings.</p>'}${net<0?'<p class="warn20">Expected deficit. Review military strength and tax policy before the next settlement.</p>':''}${r.grain<Math.max(10,militaryTotal9()*.35)?'<p class="warn20">Grain reserves are low.</p>':''}<small>Quartermasters: ${state.supplyPolicy020===false?'manual provisioning':'automatic distribution from available reserves'}</small>${btn(state.supplyPolicy020===false?'Enable automatic provisioning':'Use manual provisioning','Retains central food reserves; no free supplies','supplyPolicy20')}</section><div class="policy20">${btn('Army & forts','Recruit, assign commanders and reinforce','milRoster')}${btn('Land & tax policy','Revenue, food reserves and relief','realm:land')}${btn('Public works','Develop the kingdom','realm:works')}${btn('Diplomacy','Treaties and political relations','realm:foreign')}${btn('Hear petitions','Selected disputes and justice','realm:court')}</div><details class="realm-card"><summary>Detailed reports and ministerial offices</summary>${btn('Public accounts','Receipts, expenditure, cashbook','realm:finance')}${btn('Records and intelligence','Audit and government dispatches','realm:records')}${realmNavy()?btn('Naval administration','Fleet and harbour','realm:navy'):''}${btn('Advance to next settlement','Allow time to pass; all expenses and events still apply','realmSeason')}${btn('Kingdom relations','Political standings and border access','diplomacy15')}</details>`);
};
// Keep the HUD small; the quest tracker opens on request on both desktop and mobile.
const focusCss20=document.createElement('style');focusCss20.textContent=`#questChip10{display:flex;align-items:center;gap:6px;position:absolute;right:16px;top:201px;padding:8px 11px;border-radius:10px;background:#18251de8;z-index:4;font-size:12px}#tracker{display:none;top:245px;max-height:42dvh}#tracker.quest-open10{display:block}#tracker #cinemaQuick{display:none}#wealth{display:none}#worldReadout{max-width:180px}#checkpointMark20{font-size:10px;color:#c5bb99}#game .brand small{letter-spacing:.12em}.cp-card20{padding:12px 14px;margin:10px 0;border:1px solid #ac93614f;border-radius:10px;background:#223129}.cp-card20>small{display:block;color:#bdb497;margin:6px 0}.cp-card20 h3{margin:0 0 6px}.cp-card20 p{margin:5px 0 10px}.quiet20{color:#bdb497}.warn20{color:#edb36d}.policy20{display:grid;grid-template-columns:1fr 1fr;gap:7px}.policy20 .choice{margin:0}.status .bars{min-width:80px}#game nav button[data-panel="realm"].locked20{display:none!important}@media(max-width:700px),(max-height:530px) and (pointer:coarse){#questChip10{right:9px;top:115px}#tracker{top:154px}#game .brand small{display:none}.policy20{grid-template-columns:1fr}.status .bars{min-width:65px}#belt19{padding:3px;gap:2px}}`;document.head.append(focusCss20);
$('fold').onclick=()=>setQuest10(false);
const focusRefresh20=refresh;
refresh=function(){focusRefresh20();let r=document.querySelector('nav button[data-panel="realm"]');if(r)r.classList.toggle('locked20',!realmReady()&&storyNow()?.id!=='torna');};
more10.onclick=()=>{if(modal)return;let links=[['character','♙','Profile'],['cinema','▷','Story theatre'],['settings','⚙','Settings']];if(realmReady()||storyNow()?.id==='torna')links.unshift(['realm','♜','Realm']);open(`<div class="tag">Adventure menu</div><h1>More</h1>${btn('Saved games','Manual save, checkpoints and recovery','cpOpen20',false,true)}<div class="hud-menu10">${links.map(([k,s,n])=>`<button data-action="hudPanel10:${k}"><span>${s}</span>${n}</button>`).join('')}</div>`);};
const focusPanel20=panel;
panel=function(p){if(state.checkpoints020?.pending)return;focusPanel20(p);if(p==='settings'&&modal&&!busy&&!combat)$('content').insertAdjacentHTML('afterbegin',btn('Saved games','Manual checkpoint and recovery','cpOpen20',false,true));};
// Keep historical qualifications available in the field guide; hide only redundant generic notes, not historical context.
const focusOpen20=open;
open=function(html,locked=false){focusOpen20(html,locked);for(let n of $('content').querySelectorAll('.note')){let t=n.textContent.trim();if(/^(Fictional dialogue, not a historical quotation\.|Scenario records and supplies are simulated, separate from personal money|Relationship scores are game mechanics\.)/.test(t)){let d=document.createElement('details');d.className='quiet20';let summary=document.createElement('summary');summary.textContent='About this simulation';d.append(summary);n.replaceWith(d);d.append(n);}}};

