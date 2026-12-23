#!/usr/bin/env python3
"""Language crawler: plays through the main screens in Hindi and Marathi, on PC and Mobile, and lists every visible
string that still has English words (tools/i18n-audit.js), plus instructions that name the wrong device's controls.
Each string is traced to the source file it most likely comes from, so rows can go to the right 9x-i18n-*.js file.
Usage: python3 tools/i18n-crawl.py [dist/index.html] [chrome] [out.json] [langs=hi,mr] [devices=pc,mobile]"""
import sys, json, pathlib, re
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
page = sys.argv[1] if len(sys.argv) > 1 else 'dist/index.html'
chrome = sys.argv[2] if len(sys.argv) > 2 else '/usr/bin/google-chrome'
outp = sys.argv[3] if len(sys.argv) > 3 else 'i18n-report.json'
langs = (sys.argv[4] if len(sys.argv) > 4 else 'hi,mr').split(',')
devices = (sys.argv[5] if len(sys.argv) > 5 else 'pc,mobile').split(',')
url = pathlib.Path(page).resolve().as_uri()
LABEL = {'hi': 'हिन्दी', 'mr': 'मराठी', 'en': 'English'}
audit = (root / 'tools' / 'i18n-audit.js').read_text(encoding='utf8')
# pre-game screens (device picker, prologue) are outside #game: check them with the same word rules
PRE = """(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) { const p = n.parentElement, t = n.data.replace(/\\s+/g, ' ').trim();
    if (!t || !p || ['SCRIPT','STYLE'].includes(p.tagName) || !p.getClientRects().length || (p.checkVisibility && !p.checkVisibility({opacityProperty: true, visibilityProperty: true}))) continue;
    let o = t; try { const r = oldText47.get(n); if (r && n.data === r.display) o = r.original.replace(/\\s+/g, ' ').trim(); } catch (e) {}
    if ((t.match(/[A-Za-z][A-Za-z’'-]+/g) || []).some(x => !/^(XP|PC|Esc|Space|Enter|Shift|WASD|Android|Rajgatha|Skip)$/.test(x))) out.push(o); }
  return out; })()"""

sources = {}
for d in ['runtime', 'platform', 'boot', 'world', 'config']:
    for f in sorted((root / 'src' / d).glob('*.js')): sources[f'{d}/{f.name}'] = f.read_text(encoding='utf8', errors='replace')
def origin(text):
    chunks = sorted(re.findall(r"[A-Za-z][A-Za-z ,.'’!?;:()&/-]{3,}", text), key=len, reverse=True)
    for c in chunks[:3]:
        c = c.strip(' ,.;:')
        for cut in (c, c[:40], c[:20]):
            if len(cut) < 4: continue
            hits = [k for k, s in sources.items() if cut in s]
            if hits: return hits[0]
    return '?'

report = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome, args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for lang in langs:
        for dev in devices:
            mob = dev == 'mobile'
            ctx = b.new_context(viewport={'width': 844, 'height': 390} if mob else {'width': 1366, 'height': 768}, is_mobile=mob, has_touch=mob)
            pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            pg.goto(url); pg.wait_for_timeout(5000)
            pg.get_by_text(LABEL[lang]).first.click(force=True); pg.wait_for_timeout(500)
            pre = pg.evaluate(PRE)
            pg.locator('#device50 button').nth(1 if mob else 0).click(force=True); pg.wait_for_timeout(600)
            pre += [t + '  [prologue]' for t in pg.evaluate(PRE)]
            for sel in ['[data-action^="controlsDone"]', '.cine50-skip']:
                try: pg.locator(sel).first.click(force=True, timeout=4000); pg.wait_for_timeout(900)
                except Exception: pass
            pg.wait_for_timeout(800)
            res = json.loads(pg.evaluate(audit))
            res['pregame'] = sorted(set(pre)); res['errors'] = errs
            for e in res['english']: e['file'] = origin(e['text'])
            report[f'{lang}-{dev}'] = res
            print(f"{lang}-{dev}: {res['screens']} screens · {len(res['english'])} English strings · {len(res['deviceText'])} wrong-device texts · {len(res['pregame'])} pre-game · errors {len(errs)}")
            ctx.close()
    b.close()

pathlib.Path(outp).write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding='utf8')
by = {}
for k, r in report.items():
    for e in r['english']: by.setdefault(e['file'], set()).add(e['text'])
print('untranslated strings by source file:')
for f, s in sorted(by.items(), key=lambda x: -len(x[1])): print(f'  {len(s):5}  {f}')
print('wrote', outp)
