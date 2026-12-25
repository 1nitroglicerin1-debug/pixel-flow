"""Playwright test. Start the server on 127.0.0.1:8071 before running."""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright

URL = 'http://127.0.0.1:8071/'
KEY = 'pixel-flow.v1'

async def scenario(browser,w,h):
    await asyncio.sleep([360,390,1280,1920].index(w)*1.8)
    mobile=w<500
    p=await browser.new_page(viewport=dict(width=w,height=h),has_touch=mobile)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda e: errors.append(e.text) if e.type=='error' else None)
    await p.goto(URL)

    async def attach():
        # Keep observation in a private Playwright handle. No window globals or state writes.
        return await p.evaluate_handle("""async()=>{
          const {UI}=await import('/js/ui.js')
          const {Engine}=await import('/js/engine.js')
          const draw=UI.prototype.draw,boost=Engine.prototype.boost
          const view={}
          Engine.prototype.boost=function(type){
            const t=performance.now(),result=boost.call(this,type)
            if(type==='hint')view.duration=performance.now()-t
            return result
          }
          return new Promise(resolve=>{
            UI.prototype.draw=function(...args){
              draw.apply(this,args)
              view.e=args[0];view.ui=this;view.progress=args[3]
              resolve(view)
            }
          })
        }""")

    async def wait(expr):
        await p.wait_for_function('v=>'+expr,arg=v,timeout=20000)

    async def click(action,value=None):
        x,y=await v.evaluate("""({ui},[action,value])=>{
          const b=ui.hits.find(b=>b.action===action && (value===null || b.value===value))
          if(!b)throw Error('Missing button '+action+' '+value)
          return [b.x+b.w/2,b.y+b.h/2]
        }""",[action,value])
        assert 0<=x<w and 0<=y<h
        await (p.touchscreen.tap if mobile else p.mouse.click)(x,y)

    async def load_level(i):
        await click('map')
        await click('page',i//10)
        await click('level',i)
        await wait(f'v.e.level.id==={i}')

    v=await attach()
    assert await p.evaluate("""['Width','Height'].every(k=>document.documentElement['scroll'+k]<=document.documentElement['client'+k])""")
    await click('map')
    for i in range(4):
        await click('page',i)
        assert await v.evaluate("v=>v.ui.hits.filter(b=>b.action==='level').length===10 && v.progress.unlocked===0")
    await click('close')
    for i in [11,34,0]:
        await load_level(i)
    assert await v.evaluate('v=>!v.progress.completed.length')
    await click('slot')
    await p.locator('dialog button').click()
    await wait('v.e.s.capacity===4 && !document.querySelector("dialog")')
    await click('slot')
    await wait('v.e.s.capacity===5')
    await click('reset')
    assert await v.evaluate('v=>v.e.s.capacity===4')
    path=await v.evaluate("async v=>(await import('/js/solver.js')).solve(v.e.s)")
    for uid in path:
        await wait('v.e.ready && !v.e.active.length')
        await click('launch',uid)
    await wait("v.ui.modal==='win'")
    assert await p.evaluate("key=>JSON.parse(localStorage.getItem(key)).completed.join(',')==='0'",KEY)
    await click('level',1)
    await p.reload()
    v=await attach()
    assert await v.evaluate("v=>v.e.level.id===1 && v.progress.unlocked===1")

    # Five blocked guns, with the final two in transit simultaneously.
    await load_level(9)
    for index,lane in enumerate([0,0,0,0,2]):
        if index==3:
            await wait("v.e.s.park.length===3")
        await wait('v.e.ready')
        uid=await v.evaluate('(v,i)=>v.e.s.lanes[i][0].uid',lane)
        await click('launch',uid)
    await wait("v.ui.modal==='lost'")
    assert await v.evaluate('v=>!!v.e.overflow')
    before=await v.evaluate("v=>[v.e.overflow.uid,v.e.count,v.e.s.lanes.flat().length]")
    await click('rescue')
    await wait("v.e.status==='play' && v.e.s.capacity===5")
    assert before==await v.evaluate("v=>[v.e.s.park[4].uid,v.e.count,v.e.s.lanes.flat().length]")
    uid=await v.evaluate("v=>v.e.s.lanes[1][0].uid")
    await click('launch',uid)
    await wait("v.e.count<v.e.total")

    await load_level(34)
    await click('hint')
    await wait('v.e.hint!=null')
    ms=await v.evaluate('v=>v.duration')
    assert ms<150
    assert await v.evaluate('v=>v.progress.charges.hint===0')
    await click('hint')
    await p.locator('dialog button').click()
    assert await v.evaluate('v=>v.progress.charges.hint===0')
    # Simulate the release flag in this isolated browser context only.
    async def release(route):
        source=Path('js/config.js').read_text(encoding='utf-8').replace('UNLOCK_ALL_FOR_TESTING: true','UNLOCK_ALL_FOR_TESTING: false')
        await route.fulfill(content_type="text/javascript",body=source)
    await p.route('**/js/config.js',release)
    await p.reload()
    v=await attach()
    assert await v.evaluate('v=>v.e.level.id===1')
    await click('map')
    assert await v.evaluate("v=>v.ui.hits.filter(b=>b.action==='level').length===2")
    await click('page',3)
    assert await v.evaluate("v=>!v.ui.hits.some(b=>b.action==='level')")
    assert not errors,errors
    print(w,h,'PASS','hint ms',round(ms,2),'errors',len(errors),flush=True)
    await p.close()

async def main():
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(args=['--disable-background-networking'])
        await asyncio.gather(*(scenario(browser,w,h) for w,h in
            [(360,640),(390,844),(1280,720),(1920,1080)]))
        await browser.close()

asyncio.run(main())