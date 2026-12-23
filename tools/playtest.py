#!/usr/bin/env python3
"""Automated playtest of dist/index.html in headless Chrome. Exits non-zero on failure.
Phase 1: no page errors · device picker after language · PC mode hides touch pad · portrait rotate screen ·
mobile buttons send the right keys · joystick moves the player · hold-Guard/hold-Attack in a world fight.
Phase 2: every landform exists · trees are solid · no quest/exit point becomes unreachable · every fort can be climbed
(tools/forts.js: approach stair, gates, summit, quest/fort-op/banner sites; walking and tap-to-move) · cannons stand on walls ·
rivers are unbroken from source to sea/river/lake · water sites are drawn as what they are named.
Usage: python3 tools/playtest.py [dist/index.html] [chrome path]"""
import sys, pathlib
from playwright.sync_api import sync_playwright

page = sys.argv[1] if len(sys.argv) > 1 else 'dist/index.html'
chrome = sys.argv[2] if len(sys.argv) > 2 else '/usr/bin/google-chrome'
url = pathlib.Path(page).resolve().as_uri()
fails = []
def check(ok, msg): print(('PASS ' if ok else 'FAIL ') + msg); ok or fails.append(msg)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome, args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    def start(w, h, device, touch):
        ctx = b.new_context(viewport={'width': w, 'height': h}, is_mobile=touch, has_touch=touch)
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(url); pg.wait_for_timeout(5000)
        pg.get_by_text('English').first.click(force=True); pg.wait_for_timeout(500)
        check(pg.locator('#device50').count() == 1, f'{w}x{h}: device picker appears after language')
        pg.get_by_text(device).first.click(force=True); pg.wait_for_timeout(500)
        return ctx, pg, errs
    def enter(pg):
        pg.get_by_text('Watch prologue').first.click(force=True); pg.wait_for_timeout(700)
        for _ in range(3):  # the animated oath (platform/50-cinema.js), then the illustrated prologue
            vis = [e for e in pg.get_by_text('Skip cinematic').all() if e.is_visible()]
            if not vis: break
            vis[0].click(force=True); pg.wait_for_timeout(700)
    def touch(ctx, pg, sel, ms):
        r = pg.locator(sel).bounding_box(); cdp = ctx.new_cdp_session(pg); x, y = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y, 'id': 1}]}); pg.wait_for_timeout(ms)
        return cdp

    ctx, pg, errs = start(1366, 768, 'PC / Laptop', False); enter(pg)
    check(pg.evaluate("getComputedStyle(document.querySelector('.controls')).display") == 'none', 'PC: touch pad hidden')
    pg.keyboard.press('v'); pg.wait_for_timeout(300)
    fp = pg.evaluate("FEATURES.firstPerson")
    check(fp or pg.evaluate("viewMode==='iso'&&getComputedStyle(document.getElementById('viewToggle')).display==='none'"),
          'PC: first-person view is off (V does nothing, button hidden) while FEATURES.firstPerson is false')
    pg.evaluate("panel('character')"); pg.wait_for_timeout(400)
    check(pg.evaluate("(()=>{let r=document.getElementById('dialog').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth})()"), 'dialog box fits the screen')
    pg.evaluate("close()")
    gone = pg.evaluate("(()=>{let q=state.q,ids=()=>ZONES.fort.landmarks.map(l=>l.id);state.q=1;syncSites();let a=ids();state.q=q;syncSites();return {afterLesson:['ring','dummy','target1','target2','target3'].filter(i=>a.includes(i)),gateKept:a.includes('gate')}})()")
    check(not gone['afterLesson'] and gone['gateKept'], f'training props removed after the first lesson (left: {gone["afterLesson"]})')
    check(pg.evaluate("typeof SaveFolder45==='object'&&['app','picker','none'].includes(SaveFolder45.mode)&&(save(),true)"), 'save also queues the save folder without errors')
    pg.evaluate("showControls13(true)"); pg.wait_for_timeout(300)
    txt = pg.evaluate("document.getElementById('content').innerText")
    check('Joystick' not in txt and 'WASD' in txt.replace(' ', '') or 'W A S D' in txt or 'WASD' in txt, 'PC: controls help shows keyboard keys, no joystick')
    pg.evaluate("close()")
    seen = pg.evaluate("""(()=>{state.zone='fort';let d=ZONES.fort.buildings.slice().sort((a,b)=>b[2]*b[3]-a[2]*a[3])[0];state.x=d[0]+d[2]/2;state.y=d[1]-0.6;cam.x=state.x;cam.y=state.y;
      let item={rect:d,height:60},ord=[{player:true},item];return seeThroughPlan45(ord)(item,1)})()""")
    check(seen < 1, f'see-through: a house in front of Shivaji is drawn transparent (alpha {seen})')
    check(not errs, f'PC: no page errors {errs}')
    # ---- Phase 2: world ----
    kinds = pg.evaluate("[...new Set(Object.values(meta25).map(m=>LAND45.get(ZONES[m.id])))].sort().join()")
    check(all(k in kinds for k in ['delta', 'dense', 'dry', 'pass', 'shola', 'valley']), f'world: all landforms present ({kinds})')
    check(pg.evaluate("bridges45(ZONES['world25_5_8']).length+Object.values(meta25).reduce((n,m)=>n+bridges45(ZONES[m.id]).length,0)") > 0, 'world: bridges at road/river crossings')
    solid = pg.evaluate("(()=>{let z=ZONES['world25_7_9'];return z.trees.filter(([x,y])=>!physicalFree(z,x,y)).length/z.trees.length})()")
    check(solid > .9, f'world: trees are solid ({solid:.0%})')
    import json
    audit = json.loads(pg.evaluate(open(pathlib.Path(__file__).with_name('reach.js')).read()))
    check(not audit['lost'] and not audit['spawnBlocked'], f"world: {audit['points']} quest/exit points in {audit['zones']} maps stay reachable (lost: {audit['lost'][:5]})")
    inside = json.loads(pg.evaluate(open(pathlib.Path(__file__).with_name('interiors.js')).read()))
    check(not inside['issues'] and inside['rooms'] >= 50 and inside['caves'] >= 8 and inside['sites'] == 4, f"interiors: {inside['rooms']} rooms and {inside['caves']} caves/mines walkable from door to every point, furniture clear of walls and people, {inside['sites']} hillside sites {inside['issues'][:5]}")
    check(inside.get('mineOk'), 'mines: working an ore face costs stamina and yields ore')
    forts = json.loads(pg.evaluate(open(pathlib.Path(__file__).with_name('forts.js')).read()))
    check(len(forts['forts']) >= 11 and not forts['fails'], f"world: {len(forts['forts'])} forts climbable from approach to gate, summit and all {forts['checked']} sites, walking and tap-to-move {forts['fails'][:6]}")
    climb = json.loads(pg.evaluate(open(pathlib.Path(__file__).with_name('climb.js')).read()))
    check(len(climb['forts']) >= 2 and not climb['fails'], f"render: stair climbs without flashes, pumping or blank frames {climb['forts']} {climb['fails'][:4]}")
    walls = pg.evaluate("Object.entries(extraMilitary28).flatMap(([id,a])=>a.filter(o=>o.kind==='cannon28').map(o=>ZONES[id].walls.some(r=>boxHas(o.x,o.y,r))))")
    check(walls and all(walls), f'world: all {len(walls)} cannons stand on fort walls')
    onCliff = pg.evaluate("Object.entries(ZONES).filter(([id,z])=>cliffs45(z)).flatMap(([id,z])=>[...z.trees.map(t=>({x:t[0],y:t[1]})),...z.landmarks,...z.npcs.map(n=>({x:n[2],y:n[3]})),...nature21(z)].filter(a=>onCliff45(z,a.x,a.y)).map(a=>id)).length")
    check(onCliff == 0, f'world: nothing stands on a cliff face ({onCliff} found)')
    rv = json.loads(pg.evaluate(open(pathlib.Path(__file__).with_name('rivers-audit.js')).read()))
    worst = max(int(v.split('/')[0]) / int(v.split('/')[1].split()[0]) for v in rv.values())
    check(worst < .02, f'world: {len(rv)} rivers continuous (worst break share {worst:.1%})')
    bad = pg.evaluate("""(()=>{let bad=[];for(let [id,z] of Object.entries(ZONES))for(let a of z.landscape10?.features||[]){if(a.role!=='water')continue;let w=wellBlocks48[a.id];if(!w)continue;let k=props48(id).find(p=>p.x===w.x&&p.y===w.y)?.kind;if(k!==waterKind45(a.name).map(o=>o.kind).find(x=>x===k))bad.push(a.name+'='+k);if(k==='well'&&!/well|water stop/i.test(a.name))bad.push(a.name+'=well')}return bad})()""")
    check(not bad, f'world: water sites match their names {bad[:4]}')
    # ---- Street traffic (platform/56-traffic.js): townspeople, escorts, patrols, bullock carts, the caravan, horse carts and
    # palanquins never keep overlapping each other or Shivaji (> 0.3 s), never get stuck (> 8 s without progress), never stand in solids
    pg.evaluate("window.__traffic=" + open(pathlib.Path(__file__).with_name('traffic.js')).read() + ";0")
    for tz, tmin in [('pune', 600), ('rajgad', 1090), ('raigad', 420)]:
        tr = pg.evaluate(f"__traffic('{tz}',60,{tmin})")
        check(tr['overlaps'] == 0 and tr['player'] == 0 and tr['stuck'] <= 1 and tr['solid'] == 0,  # stuck <= 1: a vehicle can still be held up behind a vendor now and then
              f"traffic: {tz} 60 s with {tr['movers']}: overlaps {tr['overlaps']}, with Shivaji {tr['player']}, stuck {tr['stuck']}, in solids {tr['solid']} {tr['worst'][:3]}")
    # ---- Faith (platform/70-faith.js): temples on their own plots, reachable darshan, blessings and festivals ----
    fa = pg.evaluate("""(()=>{let bad=[];for(let T of TEMPLE70){let s=SITE70[T.id];if(!s){bad.push(T.id+': no plot');continue;}let Z=ZONES[s.z],n=nav12(Z),f=floodAgents12(n,nearest12(n,...Z.spawn)),i=Math.floor(s.door[1])*n.w+Math.floor(s.door[0]);
      if(f.d[i]<0||!physicalFree(Z,...s.door))bad.push(T.id+': darshan point not reachable');if(!Z.buildings.some(b=>b.plot50==='temple70_'+T.id&&/^(temple|vimana)70$/.test(b[4])))bad.push(T.id+': no shrine');
      for(let b of Z.buildings)if(b.plot50==='temple70_'+T.id&&!(b[0]>=s.plot.x&&b[1]>=s.plot.y&&b[0]+b[2]<=s.plot.x+s.plot.w&&b[1]+b[3]<=s.plot.y+s.plot.h))bad.push(T.id+': part outside its plot');}return bad})()""")
    check(not fa, f"faith: {pg.evaluate('TEMPLE70.length')} temples stand inside their own plots, each with a reachable darshan point {fa[:4]}")
    dz = pg.evaluate("""(()=>{let T=T70.tuljapur,s=SITE70.tuljapur,keep=JSON.stringify(state),f=faith70();enterRegion(s.z,s.door[0],s.door[1]);state.x=s.door[0];state.y=s.door[1];
      state.days=16;state.minute=600;state.coins=50;delete f.last.tuljapur;delete f.fest.diwali;offer70('tuljapur','coin');let first=Boons50.has('darshan_tulja')&&Boons50.has('fest_diwali')&&state.coins===45&&Codex50.has('tm_tuljapur')&&Codex50.has('fe_diwali');
      offer70('tuljapur','coin');let once=state.coins===45;state.minute=1100;let strong=boonOf70(T,!!aarti70()).days===2;applyState13(validate13(JSON.parse(keep)));return [first,once,strong,validate13(JSON.parse(JSON.stringify({...state,faith050:{seen:{tuljapur:3,x:'bad'},last:{},fest:{diwali:2},n:4}}))).faith050.seen.tuljapur===3]})()""")
    check(all(dz), f'faith: darshan gives the deity and Diwali blessings once a day, aarti is stronger, progress survives save validation {dz}')
    # ---- Sea & coast (platform/85-sea.js): open sea told apart from rivers, sea forts walled and reachable, boats reach every island fort
    sea = pg.evaluate("""(()=>{let out={},S=Sea85.info(ZONES.sindhudurg);out.sea=!!S&&S.seaTiles>1000&&!Sea85.info(ZONES.pune);
      out.forts=['sindhudurg','khanderi','janjira'].filter(id=>{let z=ZONES[id],f=Object.values(ferry25).find(f=>f.to===id&&!f.board);if(!z.walls.some(b=>b[4]==='seawall85')||!(BURUJ85[id]||[]).length||!f)return true;return !reachSet85(z,[f.arrival,z.spawn]).every(Boolean)});
      out.boats=[];state.q=Math.max(state.q,...Object.values(STORY_BY_ID).map(c=>c.qIndex||0));state.travelUnlocked=true;for(let id of ['sindhudurg','khanderi','janjira']){let k=Object.keys(ferry25).find(k=>ferry25[k].to===id&&!ferry25[k].board),f=ferry25[k];enterRegion(f.from,...f.point);close();life28().voyage={route:k,x:8,y:50,angle:0,hull:100,enemy:0,mounted:false};Sea85.sail();voyAct85('skip');if(state.zone!==id||busy)out.boats.push(id);}
      out.ships=Sea85.fleet().length;out.jetties=Sea85.jetties().length;return out})()""")
    check(sea['sea'], 'sea: open sea is told apart from rivers and tanks (depth-graded, beaches, surf)')
    check(not sea['forts'], f"sea forts: curtain walls, buruj and a landing reachable from the fort's spawn {sea['forts']}")
    check(not sea['boats'] and sea['ships'] >= 12 and sea['jetties'] >= 6, f"sea: boats sail to every island fort ({sea['ships']} ships, {sea['jetties']} jetties; failed: {sea['boats']})")
    ctx.close()

    # Android app (Capacitor): never asks PC/mobile, no Controls switch in Settings
    actx = b.new_context(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True)
    apg = actx.new_page(); aerr = []; apg.on('pageerror', lambda e: aerr.append(str(e)[:200]))
    apg.add_init_script("window.Capacitor={isNativePlatform:()=>true,Plugins:{}};localStorage.setItem('rajgatha-language','en')")
    apg.goto(url); apg.wait_for_timeout(5000)
    check(apg.locator('#device50').count() == 0 and apg.evaluate("document.documentElement.dataset.device") == 'mobile', 'Android app: no PC/mobile question, mobile controls')
    apg.evaluate("for(let i=0;i<3;i++)if(modal)close();panel('settings')"); apg.wait_for_timeout(300)
    st = apg.evaluate("document.getElementById('content').innerText")
    check('Mobile / Tablet' not in st and 'PC / Laptop' not in st, 'Android app: no PC/mobile switch in Settings')
    check(not aerr, f'Android app: no page errors {aerr}'); actx.close()

    ctx, pg, errs = start(390, 844, 'Mobile / Tablet', True)
    check(pg.locator('#rotate50').count() == 1, 'portrait phone: rotate screen shown'); ctx.close()

    ctx, pg, errs = start(844, 390, 'Mobile / Tablet', True); enter(pg)
    check(pg.evaluate("document.getElementById('skill50').classList.contains('off50')"), 'mobile: Skill button inactive before any skill is learned')
    pg.evaluate("arts39().learned={slash:1,riposte:1,flurry:1,volley:1};delete arts39().loadout;arts39().equipped='slash'"); pg.wait_for_timeout(500)
    check(pg.evaluate("loadout39().length") == 3, 'skills: at most 3 learned skills are equipped')
    check(pg.evaluate("document.querySelectorAll('#skills50 button').length") == 2, 'mobile: one small button per other equipped skill (4 learned, 3 equipped)')
    check(not pg.evaluate("[...document.querySelectorAll('#skills50 button,#skill50')].some(b=>/[a-z][A-Z]/.test(b.textContent))"), 'mobile: skill buttons show names, not internal ids')
    check(pg.evaluate("SAGA50.every(m=>STORY_BY_ID[m.ch]&&(m.after||[]).every(a=>BY50[a])&&m.stages.every(s=>ZONES[s[2]]&&NPC50[s[1]]&&(s[0]!=='bring'||ITEMS[s[4].item])&&(s[0]!=='fight'||s[4].foes.every(f=>FOES[f]))))"), 'saga: every mission step names a real region, person, item and foe')
    check(pg.evaluate("(()=>{let s=JSON.parse(JSON.stringify(state));s.saga050={done:{friends:1},stage:{torna:2,bogus:1},bond:{tanaji:3},joined:{tanaji:1},tracked:'torna'};let v=validate13(s).saga050;return v.done.friends===1&&v.stage.torna===2&&!('bogus' in v.stage)&&v.tracked==='torna'})()"), 'saga: progress survives save validation')
    pg.evaluate("for(const m of SAGA50)for(const s of m.stages)spot50(s[1],s[2]);try{syncAll36(true)}catch(e){};globalThis.Sea85?.claimAll?.()")
    clash = pg.evaluate("Plots50.audit().slice(0,8).map(b=>b.z+': '+b.a+' × '+b.b+' ('+b.why+')')")
    check(not clash, 'map: no building or registered plot overlaps another, or stands in water' + (' · ' + '; '.join(clash) if clash else ''))
    check(pg.evaluate("Object.values(PLOTS50).every(p=>Plots50.clear(p.z,[p.x,p.y,p.w,p.h],{pad:0,people:false,except:p.id,road:p.kind==='npc'})||p.kind==='npc')"), 'map: every registered plot is clear and reachable')
    # ---- RPG depth (platform/80-rpg.js): talims, companions in battle, kusti, Gaurav, save field ----
    talims = pg.evaluate("Object.entries(SITES80).filter(([z,s])=>s.pit&&s.vastad&&[[s.pit.x+1,s.pit.y+1],[s.pit.x+4.5,s.pit.y+2.5],s.vastad].every(([x,y])=>physicalFree(ZONES[z],x,y)&&!onCliff45(ZONES[z],x,y))).map(([z])=>z).sort().join()")
    check(talims == 'fort,pune,raigad,rajgad', f'rpg: a walkable talim with its vastad in Shivneri, Pune, Rajgad and Raigad ({talims})')
    check(pg.evaluate("(()=>{let s=JSON.parse(JSON.stringify(state));s.rpg050={party:['tanaji','bogus'],gaurav:{oath:3},kw:4,bx:{tanaji:2},forts:{torna:1,nowhere:1}};let v=validate13(s).rpg050;return v.party.join()==='tanaji'&&v.gaurav.oath===3&&v.kw===4&&v.bx.tanaji===2&&v.forts.torna===1&&!v.forts.nowhere})()"), 'rpg: party, honours and talim record survive save validation')
    check(20 <= pg.evaluate("GAURAV80.length") <= 30 and pg.evaluate("TITLES80.at(-1).full==='Chhatrapati Shivaji Maharaj'&&tier80()<4"), 'rpg: 20-30 Gaurav honours; Chhatrapati only after the coronation')
    fight = pg.evaluate("""(()=>{for(let i=0;i<3&&modal;i++)close();let s=saga50();s.joined.tanaji=s.joined.yesaji=s.joined.hiroji=1;rpg80().party=['tanaji','yesaji','hiroji'];state.items.woodSword=1;state.hp=100;
      GROUPS.rpgcheck80={name:'Road ambush',foes:['adil50','adil50'],coins:1,xp:1};startEncounter('rpgcheck80');let c=battle44?battle44.units.filter(u=>u.comp80):[];
      let r={n:c.length,ids:c.map(u=>u.comp80).join(),near:c.every(u=>Math.hypot(u.x-state.x,u.y-state.y)<5&&physicalFree(zone(),u.x,u.y)),bx:(saga50().bond.tanaji||0)*100+(rpg80().bx.tanaji||0),wins:rpg80().wins};
      if(battle44){for(const u of c)u.hp=0;tickBattle44(.05);r.down=battle44&&c.every(u=>u.down80);finishEncounter45(true);}r.bx2=(saga50().bond.tanaji||0)*100+(rpg80().bx.tanaji||0);r.wins2=rpg80().wins;r.after=!battle44;for(let i=0;i<3&&modal;i++)close();return r})()""")
    check(fight['n'] == 2 and fight['ids'] == 'tanaji,yesaji' and fight['near'], f"rpg: the party (max 2) joins a road fight beside Shivaji ({fight})")
    check(fight.get('down') and fight['after'] and fight['wins2'] == fight['wins'] + 1 and fight['bx2'] != fight['bx'], 'rpg: companions are knocked down, not killed, and gain bond from a won fight')
    bout = pg.evaluate("""(()=>{for(let i=0;i<3&&modal;i++)close();let kw=rpg80().kw;startBout80('pune');
      let txt=document.getElementById('content').innerText,ok=!!bout80&&!!document.getElementById('kustiCv80');davBout80();bout80.bal=99;bout80.ph=Math.asin(bout80.c*2-1);davBout80();stepBout80(bout80,.016);
      return {ok,txt,won:rpg80().kw===kw+1,boon:Boons50.has('kusti80'),w:document.getElementById('dialog').getBoundingClientRect().width/innerWidth}})()""")
    check(bout['ok'] and bout['won'] and bout['boon'], 'rpg: a kusti bout can be fought and won at the talim (win counted, talim blessing given)')
    check('Space' not in bout['txt'] and 'Press' not in bout['txt'] and bout['w'] < .7, f"rpg: mobile kusti bout shows touch wording and fits beside the game ({bout['w']:.0%})")
    pg.evaluate("close()"); pg.wait_for_timeout(150)
    check(pg.evaluate("!bout80"), 'rpg: the bout animation stops when its dialog closes')
    pg.evaluate("handle('rpg80:comps')"); pg.wait_for_timeout(200)
    check(pg.evaluate("document.querySelectorAll('#content .comp80').length>=3&&document.getElementById('dialog').getBoundingClientRect().width/innerWidth<.66"), 'rpg: Companions panel lists joined companions and fits the phone screen')
    pg.evaluate("close();state.hp=100;for(let i=0;i<3&&modal;i++)close()"); pg.wait_for_timeout(300)
    check(bool(pg.evaluate("document.getElementById('title80')?.textContent")), 'rpg: the title shows under Shivaji\'s name on the profile card')
    for sel, name in [('.header-actions', 'top-right buttons'), ('.status', 'profile'), ('#belt19', 'belt'), ('#coach41', 'instruction')]:
        box = pg.evaluate(f"(()=>{{let r=document.querySelector('{sel}')?.getBoundingClientRect();return r?[r.x,r.y,r.right,r.bottom]:null}})()")
        if box: check(not (box[0] < 560 and box[2] > 300 and box[1] < 240 and box[3] > 150), f'HUD: {name} keeps the screen centre clear')
    pg.evaluate("showControls13(false)"); pg.wait_for_timeout(300)
    mw = pg.evaluate("(()=>{let r=document.getElementById('dialog').getBoundingClientRect();return r.width/innerWidth})()")
    mt = pg.evaluate("document.getElementById('content').innerText")
    check(mw < .66 and 'Joystick' in mt.replace('joystick', 'Joystick') and 'WASD' not in mt, f'mobile: help is touch-only and the dialog uses {mw:.0%} of the width')
    pg.evaluate("close()")
    pg.evaluate("window.__k=[];addEventListener('keydown',e=>__k.push(e.key),true)")
    for sel in ['#dodge50', '#guard50', '#attackBtn']:
        touch(ctx, pg, sel, 80).send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(200)
    check(pg.evaluate('__k.join()') == ' ,g,f', 'mobile: Dodge/Guard/Attack send Space/G/F')
    before = pg.evaluate('[state.x,state.y]')
    j = pg.locator('#joystick').bounding_box(); cx, cy = j['x'] + j['width'] / 2, j['y'] + j['height'] / 2; cdp = ctx.new_cdp_session(pg)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cx, 'y': cy, 'id': 2}]})
    for i in range(1, 8): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cx + 6 * i, 'y': cy - 6 * i, 'id': 2}]}); pg.wait_for_timeout(40)
    pg.wait_for_timeout(800); cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    after = pg.evaluate('[state.x,state.y]')
    check(abs(after[0] - before[0]) + abs(after[1] - before[1]) > 0.5, f'mobile: joystick moves player {before} -> {after}')
    pg.evaluate("modal&&close();startEncounter('training')"); pg.wait_for_timeout(1500)
    check(pg.evaluate('!!battle44'), 'world fight starts')
    strip = pg.evaluate("(()=>{let r=document.getElementById('worldBattle44').getBoundingClientRect();return [r.y,r.bottom]})()")
    check(strip[1] < 110, f'fight: drill panel sits in the top strip (bottom at {strip[1]:.0f}px)')
    check(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), 'mobile: page never wider than the screen')
    cdp = touch(ctx, pg, '#guard50', 300); check(pg.evaluate('guard44') is True, 'fight: holding Guard guards')
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(200)
    check(pg.evaluate('guard44') is False, 'fight: releasing Guard stops guarding')
    cdp = touch(ctx, pg, '#attackBtn', 300); check(pg.evaluate('hold44') is True, 'fight: holding Attack keeps striking')
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    check(not errs, f'mobile: no page errors {errs}'); ctx.close()
    # ---- languages and device text: Hindi on PC, Marathi on mobile (tools/i18n-audit.js visits the main screens) ----
    for lang, label, w, h, mob in [('hi', 'हिन्दी', 1366, 768, False), ('mr', 'मराठी', 844, 390, True)]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, is_mobile=mob, has_touch=mob)
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(url); pg.wait_for_timeout(5000)
        pg.get_by_text(label).first.click(force=True); pg.wait_for_timeout(500)
        pg.locator('#device50 button').nth(1 if mob else 0).click(force=True); pg.wait_for_timeout(500)
        for sel in ['[data-action^="controlsDone"]', '.cine50-skip']:
            try: pg.locator(sel).first.click(force=True, timeout=4000); pg.wait_for_timeout(900)
            except Exception: pass
        a = json.loads(pg.evaluate(open(pathlib.Path(__file__).with_name('i18n-audit.js'), encoding='utf8').read()))
        dv = 'mobile' if mob else 'PC'
        left = [e['text'][:70] for e in a['english']]
        check(not left, f"{lang}/{dv}: no visible English on {a['screens']} screens{' — ' + str(len(left)) + ' left: ' + str(left[:12]) if left else ''}")
        wrong = [e['text'][:70] for e in a['deviceText']]
        check(not wrong, f"{lang}/{dv}: instructions name only {dv} controls{' — ' + str(wrong[:6]) if wrong else ''}")
        check(not errs, f'{lang}/{dv}: no page errors {errs}'); ctx.close()
    b.close()
print(f'\n{len(fails)} failure(s)'); sys.exit(1 if fails else 0)
