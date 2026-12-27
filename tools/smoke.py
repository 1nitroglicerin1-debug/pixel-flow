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
    # The platform serves /sdk.js itself; locally answer with an empty stub so
    # the page never logs a missing-script error.
    await p.route('**/sdk.js',lambda r: r.fulfill(status=200,content_type='text/javascript',body=''))
    # The body below walks all 70 levels on a fresh profile, so it runs with the
    # test flag forced on in this isolated context only. The real release flag is
    # asserted separately at the end of the same scenario (see below).
    async def testflag(route):
        source=Path('js/config.js').read_text(encoding='utf-8')
        source=source.replace('UNLOCK_ALL_FOR_TESTING: false','UNLOCK_ALL_FOR_TESTING: true')
        await route.fulfill(content_type='text/javascript',body=source)
    await p.route('**/js/config.js*',testflag)
    response=await p.goto(URL)
    assert '<title>Блок Бум</title>' in await response.text()

    async def attach():
        # Keep observation in a private Playwright handle. No window globals or state writes.
        return await asyncio.wait_for(p.evaluate_handle("""async()=>{
          await import('/js/main.js')
          const {UI}=await import('/js/ui.js')
          const {Engine}=await import('/js/engine.js')
          const draw=UI.prototype.draw,boost=Engine.prototype.boost
          const view={overflow:0,events:[],launches:[]}
          const effect=(await import('/js/renderer.js')).Renderer.prototype
          const original=effect.effect
          effect.effect=function(type,data){
            if(type==='miss' || type==='blocked')view.events.push({type,...data})
            if(type==='launch')view.launches.push(view.e.active.at(-1).uid)
            original.call(this,type,data)
          }
          Engine.prototype.boost=function(type){
            const t=performance.now(),result=boost.call(this,type)
            if(type==='hint')view.duration=performance.now()-t
            return result
          }
          return new Promise(resolve=>{
            UI.prototype.draw=function(...args){
              draw.apply(this,args)
              const small=this.hits.find(b=>Math.min(b.w,b.h)<44-1e-6)
              if(small)throw Error('Small tap area: '+small.action+' '+small.w+'x'+small.h)
              if(this.hits.some(b=>b.x<-.01 || b.y<-.01 || b.x+b.w>innerWidth+.01 || b.y+b.h>innerHeight+.01))view.overflow++
              view.e=args[0];view.ui=this;view.progress=args[3]
              resolve(view)
            }
            // Also observe a page between animation frames after reload.
            dispatchEvent(new Event('resize'))
          })
        }"""),timeout=30)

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

    async def finish_lap():
        # Advance fixed ticks through the real engine, without waiting 3.45s per tap.
        await v.evaluate("v=>{v.e.update(5);dispatchEvent(new Event('resize'))}")

    async def solve_current():
        path=await v.evaluate("async v=>(await import('/js/solver.js')).solve(v.e.s)")
        assert path
        for uid in path:
            await click('launch',uid)
            await finish_lap()
        await wait("v.ui.modal==='win'")

    async def reload_with(saved):
        nonlocal v
        assert await v.evaluate("v=>v.overflow===0")
        await p.evaluate("([key,data])=>localStorage.setItem(key,JSON.stringify(data))",[KEY,saved])
        await p.reload()
        v=await attach()

    v=await attach()
    lang=await p.evaluate("navigator.language.split('-')[0]")
    assert await p.title()=={'en':'Block Boom','tr':'Blok Bum'}.get(lang,'Блок Бум')
    assert await p.evaluate("""['Width','Height'].every(k=>document.documentElement['scroll'+k]<=document.documentElement['client'+k])""")
    create_ms=await v.evaluate("""async()=>{
      const {levels}=await import('/js/levels.js'),{Engine}=await import('/js/engine.js')
      const durations=[]
      for(const level of levels){
        new Engine(level)
        const t=performance.now()
        for(let i=0;i<20;i++)new Engine(level)
        durations.push((performance.now()-t)/20)
      }
      return Math.max(...durations)
    }""")
    assert create_ms<2,create_ms
    gen_avg,gen_max=await v.evaluate("""async()=>{
      const {generateWave}=await import('/js/endless.js')
      const times=[]
      for(let w=1;w<=50;w++){
        const start=performance.now()
        generateWave(777,w)
        times.push(performance.now()-start)
      }
      return [times.reduce((a,b)=>a+b)/times.length,Math.max(...times)]
    }""")
    assert gen_avg<10 and gen_max<50,(gen_avg,gen_max)
    # Check rendered text bounds against HUD controls for every title and motif.
    collisions=await v.evaluate("""async v=>{
      const {UI}=await import('/js/ui.js'),{Engine}=await import('/js/engine.js')
      const {levels}=await import('/js/levels.js'),{generateWave}=await import('/js/endless.js')
      const ui=new UI(v.ui.r,v.ui.l),ctx=v.ui.r.canvas.getContext('2d')
      const conflicts=[],texts=[],fill=ctx.fillText
      const overlaps=(a,b)=>a.x<b.x+b.w && b.x<a.x+a.w && a.y<b.y+b.h && b.y<a.y+a.h
      ctx.fillText=function(text,x,y,...rest){
        const m=this.measureText(text),t=this.getTransform()
        const a=t.transformPoint({x:x-m.actualBoundingBoxLeft,y:y-m.actualBoundingBoxAscent})
        const b=t.transformPoint({x:x+m.actualBoundingBoxRight,y:y+m.actualBoundingBoxDescent})
        if(a.y<ui.scale*(innerWidth<500?48:78))texts.push({text,x:a.x,y:a.y,w:b.x-a.x,h:b.y-a.y})
        fill.call(this,text,x,y,...rest)
      }
      try{
        for(const level of [...levels,...Array.from({length:6},(_,i)=>generateWave(777,12340+i))]){
          texts.length=0
          ui.draw(new Engine(level),0,0,{...v.progress,endlessBestWave:12345})
          const controls=ui.hits.filter(b=>['map','campaign','endless','sound','reset'].includes(b.action))
          if(controls.length!==4)throw Error('HUD controls')
          for(const [i,a] of controls.entries())if(controls.slice(i+1).some(b=>overlaps(a,b)))conflicts.push(a)
          for(const [i,a] of texts.entries()){
            if(a.x<0 || a.x+a.w>innerWidth || a.y<0 || texts.slice(i+1).some(b=>overlaps(a,b)))conflicts.push(a)
            if(controls.some(b=>overlaps(a,b) && !(b.action==='endless' && a.text===ui.l.endless ||
              b.action==='campaign' && a.text===ui.l.campaign)))conflicts.push(a)
          }
        }
      }finally{ctx.fillText=fill;dispatchEvent(new Event('resize'))}
      return conflicts
    }""")
    assert not collisions,(w,collisions[:3])
    # The ribbon, the level name and the difficulty badge all ride the board
    # axis: on a hard level the badge used to drag the ribbon left and hang
    # right into the Map key. Assert the axis and the clean gaps on every title.
    axis=await v.evaluate("""async v=>{
      const {UI}=await import('/js/ui.js'),{Engine}=await import('/js/engine.js')
      const {levels}=await import('/js/levels.js')
      const ui=new UI(v.ui.r,v.ui.l),proto=CanvasRenderingContext2D.prototype
      const of=proto.fillText,od=proto.drawImage,orr=proto.roundRect,bad=[]
      const texts=[],plates=[],off=new Map()
      // Captions and names are baked into cached bitmaps, so collect text on
      // offscreen canvases and project it through the blit transform.
      proto.fillText=function(text,x,y,...rest){
        const m=this.measureText(text),t=this.getTransform()
        const a=t.transformPoint({x:x-m.actualBoundingBoxLeft,y:y-m.actualBoundingBoxAscent})
        const b=t.transformPoint({x:x+m.actualBoundingBoxRight,y:y+m.actualBoundingBoxDescent})
        const rec={text,x:a.x,y:a.y,w:b.x-a.x,h:b.y-a.y}
        if(this.canvas.id==='game')texts.push(rec)
        else{const arr=off.get(this.canvas);arr?arr.push(rec):off.set(this.canvas,[rec])}
        return of.call(this,text,x,y,...rest)
      }
      proto.drawImage=function(img,...args){
        const recs=img && img.tagName==='CANVAS' && off.get(img)
        if(recs && this.canvas.id==='game'){
          const [dx,dy,dw,dh]=args,sx=dw/img.width,sy=dh/img.height,t=this.getTransform()
          for(const r of recs){
            const p=t.transformPoint({x:dx+r.x*sx,y:dy+r.y*sy})
            const q=t.transformPoint({x:dx+(r.x+r.w)*sx,y:dy+(r.y+r.h)*sy})
            texts.push({text:r.text,x:Math.min(p.x,q.x),y:Math.min(p.y,q.y),
              w:Math.abs(q.x-p.x),h:Math.abs(q.y-p.y)})
          }
          off.delete(img)
        }
        return od.call(this,img,...args)
      }
      proto.roundRect=function(x,y,w,h,r){
        if(this.canvas.id==='game'){
          const t=this.getTransform(),p=t.transformPoint({x,y}),q=t.transformPoint({x:x+w,y:y+h})
          plates.push({x:Math.min(p.x,q.x),y:Math.min(p.y,q.y),
            w:Math.abs(q.x-p.x),h:Math.abs(q.y-p.y)})
        }
        return orr.call(this,x,y,w,h,r)
      }
      const wideLayout=innerWidth/innerHeight>1.26 && innerWidth>=980 && innerHeight>=620
      // Captions and names live in a module-level bitmap cache, so drop it and
      // force a re-bake: otherwise the cached canvases never re-measure.
      const rr=v.ui.r,kw=rr.w,kh=rr.h,kd=rr.dpr
      try{
        rr.w=0;rr.h=0;rr.dpr=null;rr.resize()
        for(const level of levels){
          texts.length=0;plates.length=0;off.clear()
          ui.draw(new Engine(level),0,0,{...v.progress,endlessBestWave:0})
          const dpr=ui.r.canvas.width/innerWidth,s=ui.scale,axisX=innerWidth/2
          const rib=texts.find(t=>t.text===ui.l.level+' '+(level.id+1))
          const tit=texts.find(t=>t.text===ui.l.names[level.id])
          if(!rib || !tit){bad.push('нет шапки '+(level.id+1));continue}
          const mid=t=>(t.x+t.w/2)/dpr
          if(Math.abs(mid(rib)-axisX)>1)bad.push('лента '+(level.id+1)+' '+(mid(rib)-axisX))
          if(Math.abs(mid(tit)-axisX)>1)bad.push('название '+(level.id+1)+' '+(mid(tit)-axisX))
          const ty=tit.y,th=tit.h
          const badge=plates.find(p=>p.h>10*s*dpr && p.h<26*s*dpr && p.w>60*s*dpr && p.w<110*s*dpr &&
            p.y>ty && p.y<ty+th+40*s*dpr)
          if(level.id%5===4 && wideLayout){
            if(!badge){bad.push('нет бейджа '+(level.id+1));continue}
            if(Math.abs((badge.x+badge.w/2)/dpr-axisX)>1)
              bad.push('бейдж '+(level.id+1)+' '+((badge.x+badge.w/2)/dpr-axisX))
            if(badge.y<th+ty || badge.y+badge.h>ty+th+52*s*dpr)bad.push('бейдж не в зазоре '+(level.id+1))
          }else if(badge)bad.push('лишний бейдж '+(level.id+1))
        }
      }finally{
        proto.fillText=of;proto.drawImage=od;proto.roundRect=orr
        rr.w=kw;rr.h=kh;rr.dpr=kd
        dispatchEvent(new Event('resize'))
      }
      return bad
    }""")
    assert not axis,(w,axis[:3])
    await click('endless')
    await wait('v.e.level.wave===1')
    await click('campaign')
    await wait('v.e.level.id===0')
    await click('map')
    assert await v.evaluate("v=>v.ui.hits.filter(b=>b.action==='page').length===7")
    if mobile:
        cdp=await p.context.new_cdp_session(p)
        for action,y in [('touchStart',h*.65),('touchMove',h*.45),('touchEnd',None)]:
            await cdp.send('Input.dispatchTouchEvent',dict(type=action,touchPoints=[] if not y else [dict(x=w/2,y=y)]))
    else:
        await p.mouse.move(w/2,h/2)
        await p.mouse.wheel(0,350)
    await wait("v.ui.modal==='map' && v.ui.mapY>50")
    seen=set()
    for i in range(7):
        await click('page',i)
        cards=await v.evaluate("""v=>v.ui.hits.filter(b=>b.action==='level' && b.h>=88*v.ui.mapScale).map(b=>b.value)""")
        assert set(range(i*10,i*10+10))<=set(cards),(w,i,cards)
        seen.update(cards)
    assert seen==set(range(70))
    assert await v.evaluate('v=>v.progress.unlocked===0')
    await click('level',69)
    await wait('v.e.level.id===69')
    for i in [44,40]:
        await load_level(i)
    # First linked pair starts at unequal depths. Check both endpoints by uid.
    left,cover,right=await v.evaluate("v=>[v.e.s.lanes[0][0].uid,v.e.s.lanes[1][0].uid,v.e.s.lanes[1][1].uid]")
    before=await v.evaluate("v=>JSON.stringify(v.e.s)")
    await click('launch',left)
    assert before==await v.evaluate("v=>JSON.stringify(v.e.s)")
    assert await v.evaluate("v=>v.events.at(-1)?.type==='blocked' && v.e.occupancy===0")
    await click('launch',cover)
    await wait('v.e.ready && !v.e.occupancy')
    await click('launch',right)
    assert await v.evaluate('v=>v.e.occupancy===2 && !!v.e.reserved && !v.e.ready')
    await wait('!v.e.reserved')
    assert await v.evaluate("v=>v.launches.slice(-2)")==[left,right]
    assert await v.evaluate("v=>v.e.active.every(g=>!g.linkId)")
    await click('reset')
    await click('shuffle')
    assert await v.evaluate("v=>v.e.s.lanes.map(q=>q.filter(g=>g.linkId).map(g=>g.uid))")==[[left],[right],[],[]]
    async def check_pill():
        count=await v.evaluate("v=>v.launches.length")
        pages=await v.evaluate("""v=>{
          const pills=v.ui.hits.filter(b=>b.action==='scroll')
          const launches=v.ui.hits.filter(b=>b.action==='launch')
          for(const pill of pills){
            if(pill.h<33*v.ui.scale || pill.w<58*v.ui.scale)throw Error('Small tap area')
            if(launches.some(b=>b.x<pill.x+pill.w && pill.x<b.x+b.w &&
              b.y<pill.y+pill.h && pill.y<b.y+b.h))throw Error('Pill overlaps gun')
          }
          return pills[0].value.pages
        }""")
        assert pages>1
        for offset in range(1,pages+1):
            await click('scroll')
            assert await v.evaluate("v=>v.ui.offset[0]")==offset%pages
        assert await v.evaluate("v=>v.launches.length")==count

    await check_pill()
    await click('magnet')
    await check_pill()
    assert await v.evaluate("v=>v.e.magnet")
    await click('launch',right)
    assert await v.evaluate("""(v,uid)=>!v.e.magnet && v.launches.at(-1)===uid && !v.e.reserved &&
        !v.e.s.lanes.flat().some(g=>g.linkId)""",right)
    await load_level(1)
    await click('launch',0)
    await wait("v.e.s.park.length===1")
    assert await v.evaluate("""v=>v.e.s.park[0].shotsThisLap===0 &&
        v.events.some(f=>f.type==='miss' && f.slot===0 && f.uid===0)""")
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
    assert await v.evaluate('v=>v.overflow===0')
    await p.reload()
    v=await attach()
    assert await v.evaluate("v=>v.e.level.id===1 && v.progress.unlocked===1")

    # Diamond starts at 64 tiles. The old 61-tile screenshot was after K3.
    await load_level(8)
    assert await v.evaluate("v=>v.e.count===64 && v.e.s.lanes.flat().every(g=>g.ammo>=3)")
    async def diamond_shot():
        uid=await v.evaluate("""async v=>{
          const {ray,steps}=await import('/js/solver.js'),s=v.e.s
          const rim=new Set(Array.from({length:steps(s.n)},(_,i)=>ray(s,i)))
          return s.lanes.map(q=>q[0]).find(g=>!g.hidden && !g.lock && g.ammo>=2 &&
            [...rim].filter(i=>s.cells[i]?.c===g.c).length>=2)?.uid
        }""")
        assert uid is not None
        before=await v.evaluate("v=>v.e.count")
        await click('launch',uid)
        await finish_lap()
        assert await v.evaluate("v=>v.e.count")<=before-2
    await diamond_shot()
    await wait("v.e.count===61")
    await diamond_shot()
    await click('reset')
    # Five blocked guns, with the final two in transit simultaneously.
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

    await load_level(69)
    await click('hint')
    await wait('v.e.hint!=null')
    ms=await v.evaluate('v=>v.duration')
    assert ms<150
    assert await v.evaluate('v=>v.progress.charges.hint===0')
    await click('hint')
    await p.locator('dialog button').click()
    assert await v.evaluate('v=>v.progress.charges.hint===0')
    assert await v.evaluate('v=>v.overflow===0')
    # Campaign progress and the running wave are independent.
    await click('endless')
    await wait("v.e.level.wave===1 && v.e.limit===3")
    seed=await v.evaluate('v=>v.progress.endlessCurrentRun.runSeed')
    await solve_current()
    assert await v.evaluate("v=>v.progress.endlessBestWave===1 && v.progress.completed.join(',')==='0'")
    await click('nextWave')
    await wait("v.e.level.wave===2")
    wave2=await v.evaluate("v=>v.e.level")
    assert await v.evaluate('v=>v.overflow===0')
    await p.reload()
    v=await attach()
    assert wave2==await v.evaluate("v=>v.e.level")
    saved=await p.evaluate("key=>JSON.parse(localStorage.getItem(key))",KEY)
    assert saved['endlessBestWave']==1 and saved['endlessCurrentRun']==dict(runSeed=seed,wave=2)
    await click('map')
    await click('campaign')
    assert await v.evaluate("v=>v.e.level.id===69")
    await click('map')
    await click('endless')
    assert wave2==await v.evaluate("v=>v.e.level")

    # Wave 2 of this run overflows twice when exhausting lane zero.
    seed=1
    saved.update(endlessCurrentRun=dict(runSeed=seed,wave=2))
    await reload_with(saved)

    async def fill_parking():
        # Честный dead() не объявляет проигрыш на 4/4, если 0-й ряд ещё
        # разряжает пушку в ноль за круг, поэтому парковку добивают до overflow.
        for _ in range(5):
            uid=await v.evaluate("v=>v.e.s.lanes[0][0].uid")
            await click('launch',uid)
            await finish_lap()
            if await v.evaluate("v=>v.ui.modal==='lost'"): break
        await wait("v.ui.modal==='lost'")

    await fill_parking()
    await click('rescue')
    await wait("v.e.status==='play' && v.e.s.capacity===5")
    uid=await v.evaluate("v=>v.e.s.lanes[0][0].uid")
    await click('launch',uid)
    await finish_lap()
    await wait("v.ui.modal==='lost' && v.e.s.park.length===5")
    await click('rescue')
    # rescue при полной парковке уносит две крайние пушки в очереди и возвращает overflow: 5-2+1=4.
    await wait("v.e.status==='play' && v.e.s.park.length===4 && v.e.clearedSlots")
    await click('reset')
    await fill_parking()
    await click('restartRun')
    assert await v.evaluate("""(v,seed)=>v.e.level.wave===1 && v.progress.endlessBestWave===1 &&
        v.progress.endlessCurrentRun.runSeed!==seed""",seed)

    # A late save exercises a 14x14 board with every mechanic and fresh charges.
    saved.update(endlessCurrentRun=dict(runSeed=777,wave=35),endlessBestWave=34,
                 charges=dict(hint=1,extra=1,shuffle=1,magnet=1))
    await reload_with(saved)
    assert await v.evaluate('v=>v.e.s.n===14 && v.e.level.wave===35')
    await click('hint')
    await wait('v.e.hint!=null')
    endless_ms=await v.evaluate('v=>v.duration')
    assert endless_ms<150
    await click('extra')
    assert await v.evaluate("v=>v.e.s.capacity===5")
    await click('shuffle')
    assert await v.evaluate("v=>v.e.s.lanes.flat().filter(g=>g.linkId===1).length===2")
    await click('magnet')
    uid=await v.evaluate("v=>v.e.s.lanes.find(q=>q[1] && !q[1].lock)[1].uid")
    await click('launch',uid)
    assert await v.evaluate("(v,uid)=>!v.e.magnet && v.launches.at(-1)===uid",uid)
    assert await v.evaluate("v=>Object.values(v.progress.charges).every(n=>n===0)")
    # Release check: the real js/config.js that ships in the ZIP must keep the
    # progress closed, the Endless mode locked and expose only Level 1.
    await p.unroute('**/js/config.js*')
    await p.evaluate("([key,data])=>localStorage.setItem(key,JSON.stringify(data))",[KEY,dict(completed=[])])
    await p.reload()
    v=await attach()
    assert await v.evaluate("v=>v.e.level.id===0")
    await click('map')
    assert await v.evaluate("v=>v.ui.hits.filter(b=>b.action==='level').length===1")
    assert await v.evaluate("v=>!v.ui.hits.some(b=>b.action==='endless')")
    await click('close')
    assert await v.evaluate("v=>v.ui.hits.some(b=>b.action==='endlessLocked')")
    saved.setdefault('mode','campaign')
    await reload_with(saved)
    await reload_with(saved)
    assert await v.evaluate('v=>v.e.level.id===1')
    await click('map')
    assert await v.evaluate("v=>v.ui.hits.filter(b=>b.action==='level').length===2")
    await click('page',6)
    assert await v.evaluate("v=>!v.ui.hits.some(b=>b.action==='level')")
    assert await v.evaluate('v=>v.overflow===0')
    await reload_with(dict(level=0,mode='endless',completed=[]))
    assert await v.evaluate("v=>v.e.level.id===0")
    await click('map')
    assert await v.evaluate("v=>!v.ui.hits.some(b=>b.action==='endless')")
    await reload_with(dict(level=9,completed=list(range(9))))
    await click('endlessLocked')
    assert await v.evaluate("v=>v.e.level.id===9 && v.ui.notice==='endlessLocked' && !v.ui.modal")
    await click('map')
    assert await v.evaluate("v=>!v.ui.hits.some(b=>b.action==='endless')")
    await click('close')
    await solve_current()
    assert await v.evaluate("v=>v.ui.justUnlocked && v.progress.completed.includes(9)")
    await click('level',10)
    await click('endless')
    assert await v.evaluate("v=>v.e.level.wave===1 && v.progress.completed.includes(9) && v.overflow===0")
    assert not errors,errors
    print(w,h,'PASS Diamond + pills normal/magnet, map 7/70, pair, boosters, miss, rewarded, title; create ms',round(create_ms,3),'hint 70 ms',round(ms,2),'endless save/unlock PASS, generation avg/max ms',round(gen_avg,3),round(gen_max,2),'hint wave 35 ms',round(endless_ms,2),'errors',len(errors),'overflow 0',flush=True)
    await p.close()

async def main():
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(args=['--disable-background-networking'])
        try:
            await asyncio.wait_for(asyncio.gather(*(scenario(browser,w,h) for w,h in
                [(360,640),(390,844),(1280,720),(1920,1080)])),timeout=210)
        finally:
            await browser.close()

asyncio.run(main())
