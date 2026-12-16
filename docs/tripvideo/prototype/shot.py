"""Six stills from the prototype. From the repository root:
  node docs/tripvideo/prototype/build.mjs
  python3 -m http.server 8123   (another terminal)
  cd docs/tripvideo/prototype && python3 shot.py
Needs: pip install playwright, playwright install chromium."""
import asyncio,sys,json
from playwright.async_api import async_playwright
S=json.load(open('shots.json'))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':360,'height':640},device_scale_factor=3)
        pg.on('console',lambda m:print('C',m.text[:300]));pg.on('pageerror',lambda e:print('E',str(e)[:400]))
        await pg.goto('http://localhost:8123/docs/tripvideo/prototype/orbit.html');await pg.wait_for_function('window.ready',timeout=120000)
        for i,(t,c) in enumerate(S):
            r=await pg.evaluate('([t,c])=>shot(t,c)',[t,c]);await pg.screenshot(path=f'p{i}.png',clip=dict(x=0,y=0,width=360,height=640));print(i,r)
        await b.close()
asyncio.run(main())
