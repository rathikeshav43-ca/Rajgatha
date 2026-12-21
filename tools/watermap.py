import sys,pathlib,base64
from playwright.sync_api import sync_playwright
url=pathlib.Path(sys.argv[1]).resolve().as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(); pg.add_init_script("localStorage.setItem('rajgatha-language','en');localStorage.setItem('rajgatha-device','pc')")
    pg.goto(url); pg.wait_for_timeout(6000)
    print(pg.evaluate("Object.values(meta25).reduce((n,m)=>n+bridges45(ZONES[m.id]).length,0)+' bridges'"))
    d=pg.evaluate("""(()=>{let c=document.createElement('canvas');c.width=11*128;c.height=16*80;let g=c.getContext('2d');
     for(let m of Object.values(meta25)){let z=ZONES[m.id],ox=m.c*128,oy=m.r*80;g.fillStyle=m.sea?'#1d3f5a':m.hub?'#6d6a55':({dry:'#b5a46c',dense:'#2f5a2e',shola:'#5d7458',valley:'#6f9a50',pass:'#77726a',delta:'#5e8a6a'})[LAND45.get(z)]||'#8a9a60';g.fillRect(ox,oy,128,80);
      if(m.sea)continue;g.fillStyle='#c9b48a';for(let y=0;y<z.height;y+=1)for(let x=0;x<z.width;x+=1)if(roadAt14(z,x+.5,y+.5))g.fillRect(ox+x,oy+y,1,1);
      g.fillStyle='#2f7fd0';for(let r of z.water)g.fillRect(ox+r[0],oy+r[1],r[2],r[3]);
      g.fillStyle='#ff3b30';for(let a of bridges45(z))g.fillRect(ox+a.x-1.5,oy+a.y-1.5,3,3);}
     g.strokeStyle='#0004';for(let c=0;c<=11;c++){g.beginPath();g.moveTo(c*128,0);g.lineTo(c*128,1280);g.stroke()}for(let r=0;r<=16;r++){g.beginPath();g.moveTo(0,r*80);g.lineTo(1408,r*80);g.stroke()}
     return c.toDataURL('image/png')})()""")
    open(sys.argv[2],'wb').write(base64.b64decode(d.split(',')[1])); b.close()
