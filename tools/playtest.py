#!/usr/bin/env python3
"""Automated playtest of dist/index.html in headless Chrome. Exits non-zero on failure.
Phase 1: no page errors · device picker after language · PC mode hides touch pad · portrait rotate screen ·
mobile buttons send the right keys · joystick moves the player · hold-Guard/hold-Attack in a world fight.
Phase 2: every landform exists · trees are solid · no quest/exit point becomes unreachable · cannons stand on walls ·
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
        for t in ['Watch prologue', 'Skip cinematic']: pg.get_by_text(t).first.click(force=True); pg.wait_for_timeout(700)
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
    walls = pg.evaluate("Object.entries(extraMilitary28).flatMap(([id,a])=>a.filter(o=>o.kind==='cannon28').map(o=>ZONES[id].walls.some(r=>boxHas(o.x,o.y,r))))")
    check(walls and all(walls), f'world: all {len(walls)} cannons stand on fort walls')
    onCliff = pg.evaluate("Object.entries(ZONES).filter(([id,z])=>cliffs45(z)).flatMap(([id,z])=>[...z.trees.map(t=>({x:t[0],y:t[1]})),...z.landmarks,...z.npcs.map(n=>({x:n[2],y:n[3]})),...nature21(z)].filter(a=>onCliff45(z,a.x,a.y)).map(a=>id)).length")
    check(onCliff == 0, f'world: nothing stands on a cliff face ({onCliff} found)')
    rv = json.loads(pg.evaluate(open(pathlib.Path(__file__).with_name('rivers-audit.js')).read()))
    worst = max(int(v.split('/')[0]) / int(v.split('/')[1].split()[0]) for v in rv.values())
    check(worst < .02, f'world: {len(rv)} rivers continuous (worst break share {worst:.1%})')
    bad = pg.evaluate("""(()=>{let bad=[];for(let [id,z] of Object.entries(ZONES))for(let a of z.landscape10?.features||[]){if(a.role!=='water')continue;let w=wellBlocks48[a.id];if(!w)continue;let k=props48(id).find(p=>p.x===w.x&&p.y===w.y)?.kind;if(k!==waterKind45(a.name).map(o=>o.kind).find(x=>x===k))bad.push(a.name+'='+k);if(k==='well'&&!/well|water stop/i.test(a.name))bad.push(a.name+'=well')}return bad})()""")
    check(not bad, f'world: water sites match their names {bad[:4]}')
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
    pg.evaluate("arts39().learned={slash:1,riposte:1,flurry:1};arts39().equipped='slash'"); pg.wait_for_timeout(500)
    check(pg.evaluate("document.querySelectorAll('#skills50 button').length") == 2, 'mobile: one small button per other learned skill')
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
    b.close()
print(f'\n{len(fails)} failure(s)'); sys.exit(1 if fails else 0)
