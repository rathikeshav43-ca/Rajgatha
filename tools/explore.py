import sys,json,pathlib
from playwright.sync_api import sync_playwright
url=pathlib.Path(sys.argv[1]).resolve().as_uri(); out=sys.argv[2]; w,h=int(sys.argv[3]),int(sys.argv[4]); mobile=w<1000
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':w,'height':h},is_mobile=mobile,has_touch=mobile,device_scale_factor=1)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    pg.goto(url); pg.wait_for_timeout(5000)
    def click_text(t):
        loc=pg.get_by_text(t,exact=False).first
        if loc.count(): loc.click(force=True); pg.wait_for_timeout(700); return True
        return False
    for step in sys.argv[5:]:
        if step.startswith('key:'): pg.keyboard.press(step[4:]); pg.wait_for_timeout(500)
        elif step.startswith('wait:'): pg.wait_for_timeout(int(step[5:]))
        elif step.startswith('js:'): print('js->',pg.evaluate(step[3:]))
        elif step.startswith('shot:'): pg.screenshot(path=f'{out}-{step[5:]}.png')
        else: print(step, click_text(step))
    print('errors',errs)
    b.close()
