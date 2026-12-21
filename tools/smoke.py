#!/usr/bin/env python3
"""Headless smoke test: loads a built HTML file at desktop and phone-landscape sizes,
records page errors, and saves screenshots. Usage: python3 tools/smoke.py dist/index.html outdir"""
import sys, os, json, pathlib
from playwright.sync_api import sync_playwright

page_path, outdir = sys.argv[1], sys.argv[2]
os.makedirs(outdir, exist_ok=True)
url = pathlib.Path(page_path).resolve().as_uri()
report = {}
VIEWS = {'desktop': dict(viewport={'width': 1366, 'height': 768}),
         'phone_landscape': dict(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True, device_scale_factor=2),
         'phone_portrait': dict(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2)}
only = sys.argv[3].split(',') if len(sys.argv) > 3 else list(VIEWS)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for name in only:
        ctx = b.new_context(**VIEWS[name]); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e, errs=errs: errs.append(str(e)))
        pg.on('console', lambda m, errs=errs: m.type == 'error' and errs.append('console: ' + m.text))
        pg.goto(url); pg.wait_for_timeout(6000)
        pg.screenshot(path=f'{outdir}/{name}-1.png')
        texts = pg.evaluate("""()=>[...document.querySelectorAll('#overlay:not(.hidden) button, #overlay:not(.hidden) h1')].slice(0,12).map(b=>b.innerText.trim().slice(0,40))""")
        report[name] = {'errors': errs[:10], 'overlay': texts}
        ctx.close()
    b.close()
print(json.dumps(report, indent=1, ensure_ascii=False))
