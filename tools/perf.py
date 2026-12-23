#!/usr/bin/env python3
"""Frame-cost budget on a phone-sized screen. Loads the build at 800x369 (device pixel ratio 2, touch, Mobile mode),
visits busy regions, plays at least 300 frames (5 s, so adaptive phone resolution settles) and lets the neighbouring terrain finish generating (a one-off cost after arrival), then walks a square (WASD) while timing the game's own frame work (update + render) synchronously, advancing frameTime as the real loop does, so the number is CPU cost
per frame rather than vsync. Compares the median with tools/perf-budget.json and exits non-zero when over budget.
Usage: python3 tools/perf.py [dist/index.html] [chrome path] [--write-budget]
--write-budget records the current numbers x1.15 as the new budget (do this only after a deliberate, reviewed change)."""
import sys, json, pathlib, statistics
from playwright.sync_api import sync_playwright

args = [a for a in sys.argv[1:] if not a.startswith('--')]
page = args[0] if args else 'dist/index.html'
chrome = args[1] if len(args) > 1 else '/usr/bin/google-chrome'
budget_file = pathlib.Path(__file__).resolve().parent / 'perf-budget.json'
SCENES = ['fort', 'pune', 'raigad', 'torna', 'road', 'rajgad']
FRAMES = 120

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome, args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': 800, 'height': 369}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(pathlib.Path(page).resolve().as_uri()); pg.wait_for_timeout(5000)
    pg.get_by_text('English').first.click(force=True); pg.wait_for_timeout(400)
    pg.get_by_text('Mobile').first.click(force=True); pg.wait_for_timeout(400)
    for t in ['Watch prologue', 'Skip']:
        try: pg.get_by_text(t).first.click(force=True, timeout=3000)
        except Exception: pass
        pg.wait_for_timeout(800)
    res = {}
    for z in SCENES:
        if not pg.evaluate(f"!!ZONES['{z}']"): continue
        pg.evaluate(f"(()=>{{try{{if(typeof Cine50!=='undefined'&&Cine50.playing)Cine50.stop?.()}}catch(e){{}};close();state.q=Math.max(state.q,STORY_BY_ID.raigad.qIndex);enterRegion('{z}',...ZONES['{z}'].spawn);close();}})()")
        pg.wait_for_timeout(1500)
        ms = pg.evaluate(f"""(()=>{{let w=0;for(;w<900;w++){{frameTime+=1000/60;update(1/60);render();if(w>300&&typeof terrainJobs38!=='undefined'&&!terrainJobs38.size&&!queued38.size)break;}}let t=[];keys.clear();for(let i=0;i<{FRAMES};i++){{if(i%30===0){{keys.clear();keys.add(['d','s','a','w'][(i/30)%4]);}}frameTime+=1000/60;let a=performance.now();update(1/60);render();t.push(performance.now()-a);}}keys.clear();t.sort((a,b)=>a-b);return {{med:t[t.length>>1],p90:t[Math.floor(t.length*.9)],warm:w}}}})()""")
        res[z] = ms
        print(f"{z:8s} median {ms['med']:6.2f} ms   p90 {ms['p90']:6.2f} ms   (warm-up {ms['warm']} frames)")
    b.close()

med = statistics.median(v['med'] for v in res.values()); worst = max(v['p90'] for v in res.values())
print(f"ALL      median {med:6.2f} ms   worst p90 {worst:6.2f} ms   errors: {errs[:3]}")
if '--write-budget' in sys.argv:
    budget_file.write_text(json.dumps({'medianMs': round(med * 1.15, 2), 'p90Ms': round(worst * 1.15, 2), 'note': 'tools/perf.py on 800x369 @2x headless; x1.15 headroom'}, indent=1))
    print('budget written', budget_file); sys.exit(0)
if budget_file.exists():
    bud = json.loads(budget_file.read_text())
    ok = med <= bud['medianMs'] and worst <= bud['p90Ms']
    print(('PASS' if ok else 'FAIL') + f" budget median <= {bud['medianMs']} ms, p90 <= {bud['p90Ms']} ms")
    sys.exit(0 if ok and not errs else 1)
print('no budget yet: run with --write-budget to record one')
