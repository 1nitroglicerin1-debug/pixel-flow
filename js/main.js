import {flags} from './config.js'
import {assetsReady} from './assets.js'
import {PlatformAdapter as platform} from './platform.js'
import {localize} from './i18n.js'
import {levels} from './levels.js'
import {generateWave,endlessOpen} from './endless.js'
import {Engine} from './engine.js'
import {pair} from './solver.js'
import {Renderer} from './renderer.js'
import {Effects} from './audio.js'
import {UI} from './ui.js'

const canvas=document.querySelector('#game')
const renderer=new Renderer(canvas),audio=new Effects()
// The board is playable on the very first frame: artwork and font have local
// fallbacks, so nothing here waits for the network or for the platform SDK.
const fontReady=document.fonts.load('900 20px Nunito','Яблоко Pixel').then(()=>document.fonts.ready).catch(()=>{})
platform.init()
const strings=localize(platform.getLang())
const ui=new UI(renderer,strings)
// loadProgress() is already sanitized, so every field has a valid type here and
// a malformed save can never throw inside unlock() or the first frame.
const saved=platform.loadProgress()
const progress={level:0,endlessBestWave:0,endlessCurrentRun:null,sound:true,completed:[],...saved}
// Charges are per booster: a save holding one key must not hide the other three.
progress.charges={hint:1,shuffle:1,extra:1,magnet:1,...(saved.charges||{})}
function unlock(){
 progress.unlocked=0
 while(progress.unlocked<levels.length-1 && progress.completed.includes(progress.unlocked))progress.unlocked++
}
unlock()
audio.enabled=progress.sound
let engine,busy=false,blurred=false,playing=false,moves=0,t=0,last=performance.now()
// Fullscreen ads: campaign level win, Endless wave transition, and a restart
// after a loss or a played party. Never more often than once every 90 s and
// never within 45 s after a rewarded video — two videos back to back feel like
// a broken game. The stamps live in sessionStorage so F5 inside the tab keeps
// the cooldown instead of resetting it.
const INTERSTITIAL_AFTER=3,INTERSTITIAL_COOLDOWN=90000,REWARDED_GAP=45000
const AD_STAMP='pixel-flow.ads.v1'
let adThrottle=0,interstitialAt=0,rewardedAt=0
try{
 const stamp=JSON.parse(sessionStorage.getItem(AD_STAMP))||{}
 if(Number.isFinite(stamp.interstitialAt))interstitialAt=stamp.interstitialAt
 if(Number.isFinite(stamp.rewardedAt))rewardedAt=stamp.rewardedAt
}catch{}
function saveStamps(){
 try{sessionStorage.setItem(AD_STAMP,JSON.stringify({interstitialAt,rewardedAt}))}catch{}
}
// A stamp from the future means the clock jumped: trust it no more than zero.
function adReady(stamp,gap){
 if(!stamp)return true
 const now=Date.now()
 return now<stamp || now-stamp>=gap
}
function sync(){
 // A platform pause (game_api_pause) freezes the board and mutes the sound the
 // same way a blur does, and it always stops GameplayAPI.
 const paused=platform.platformPaused
 const active=!document.hidden && !blurred && !busy && !ui.modal && !paused
 if(active!==playing){
  if(active)platform.gameplayStart()
  else platform.gameplayStop()
 }
 playing=active
 audio.paused=document.hidden || blurred || busy || paused || ui.modal==='map'
 audio.sync()
}
platform.onPlatformPause(()=>{last=null;sync()})
// One gate for every fullscreen ad: a single stamp so two triggers in the same
// tap (wave transition + restart) can never show two videos, and the cooldown
// starts only after the ad really opened.
async function showFullscreen(){
 if(busy)return false
 if(!adReady(interstitialAt,INTERSTITIAL_COOLDOWN) || !adReady(rewardedAt,REWARDED_GAP))return false
 const now=Date.now()
 if(now-adThrottle<INTERSTITIAL_COOLDOWN)return false
 adThrottle=now
 busy=true;sync()
 let shown=false
 try{shown=await platform.showInterstitial()}
 finally{busy=false;sync()}
 if(shown){
  interstitialAt=Date.now()
  saveStamps()
 }
 return shown
}
// Campaign win: the player leaves the win modal for the next level. `next` is
// that level id, so the campaign gate is `next >= 2` (third level) — same rule
// as before. In Endless the win is reloaded into the map, the ad lives on
// nextWave instead.
async function interstitial(next){
 if(engine.level.wave || !Number.isInteger(next) || next<INTERSTITIAL_AFTER-1)return
 if(ui.modal!=='win')return
 await showFullscreen()
}
// Endless: the wave just cleared was wave >= 2, the next one is loaded after
// the ad. Wave 1 -> wave 2 keeps the player in the flow without a video.
async function waveBreak(){
 if(!engine.level.wave || engine.level.wave<2)return
 await showFullscreen()
}
// Leaving a party to restart it: a lost party or one with real moves made.
// In campaign the ad starts from the third level, in Endless from wave 2.
async function restartBreak(){
 const lost=engine.status==='lost'
 if(!lost && moves<3)return
 if(engine.level.wave ? engine.level.wave<2 : progress.level<INTERSTITIAL_AFTER-1)return
 await showFullscreen()
}
function start(id){
 if(!flags.UNLOCK_ALL_FOR_TESTING && id>progress.unlocked)id=progress.unlocked
 progress.mode='campaign'
 progress.level=id
 enter(levels[id])
}
function startWave(restart=false){
 if(!endlessOpen(progress))return start(progress.level)
 let run=progress.endlessCurrentRun
 if(restart || !Number.isSafeInteger(run?.wave) || run.wave<1 || !Number.isInteger(run.runSeed)){
  let seed=crypto.getRandomValues(new Uint32Array(1))[0]
  if(seed===run?.runSeed)seed=(seed+1)>>>0
  run=progress.endlessCurrentRun={runSeed:seed,wave:1}
 }
 progress.mode='endless'
 enter(generateWave(run.runSeed,run.wave))
}
function enter(level){
 engine=new Engine(level,emit)
 moves=0
 ui.hintRequested=false
 ui.lesson=level===levels[0] && !progress.guideDone && !progress.completed.includes(0)?1:0
 platform.saveProgress(progress)
 renderer.fx=[]
 ui.justUnlocked=false;ui.modal=null;ui.offset=[];ui.until=0;ui.hover=null
 sync()
}
// The board reacts to wins and losses: a won level or a cleared Endless wave
// opens its modal, and every win/loss stores the progress.
function emit(name,data){
 ui.hud=null
 // Coalesce changes to interactive targets (parking, unlocks and results).
 // The regular frame normally consumes them synchronously. A transition
 // outside a frame must also publish its new targets before the next input.
 if(!dirty){
  dirty=true
  queueMicrotask(flushDraw)
 }
 audio.play(name)
 renderer.effect(name,data)
 if(ui.lesson===1 && (name==='pop' || name==='crack'))finishLesson(true)
 if(name==='win' || name==='lost'){
  if(name==='win' && engine.level.wave){
   const {wave}=engine.level
   ui.newBest=wave>progress.endlessBestWave
   progress.endlessBestWave=Math.max(wave,progress.endlessBestWave)
   progress.endlessCurrentRun.wave=wave+1
   platform.saveProgress(progress)
  }else if(name==='win' && !progress.completed.includes(progress.level)){
   ui.justUnlocked=progress.level===9 && !endlessOpen(progress)
   progress.completed.push(progress.level)
   unlock()
   platform.saveProgress(progress)
  }
  ui.modal=name
  sync()
 }
 if(name==='none')notice(name)
}
function finishLesson(showParking=false){
 ui.lesson=showParking?2:0
 if(showParking)ui.lessonUntil=t+3.5
 if(!progress.guideDone){
  progress.guideDone=true
  platform.saveProgress(progress)
 }
}
function notice(key){
 ui.notice=key;ui.feedback=null;ui.until=t+2
}
function explainLaunch(uid){
 const s=engine.s,g=s.lanes.flat().find(item=>item.uid===uid)
 function toast(text,duration=1.8){
  ui.notice=null;ui.feedback=text;ui.until=t+duration
 }
  // Magnet is paid for: a parked gun is not a magnet target, say so and keep the mode on.
  if(!g){
   const parked=s.park.find(item=>item.uid===uid)
   if(parked && engine.magnet)return toast(strings.magnetPark)
   return toast(strings.noTarget)
  }
 if(g.lock>s.removed)return toast(strings.lockedGun(g.lock-s.removed))
 if(engine.occupancy>=engine.limit)return toast(strings.beltFull)
 if(g.linkId && !engine.magnet){
  if(!pair(s,g))return toast(strings.pairWait)
  if(engine.occupancy+2>engine.limit)return toast(strings.pairSpace)
 }
 if(!engine.ready)return toast(strings.launchWait,.6)
 toast(strings.noTarget)
}
let dirty=false
function flushDraw(){
 if(dirty && !document.hidden && !blurred && !busy && !platform.platformPaused)draw()
}
function draw(dt=0){
 dirty=false
 ui.draw(engine,t,dt,progress)
}
// Sticky banner eats the bottom of the viewport: on a narrow landscape window
// it would cover the booster row, so there the banner is hidden instead.
const BANNER_MIN_HEIGHT=560
let readyScheduled=false
function resize(){
 if(!renderer.resize())return
 drag=null
 draw()
 if(!readyScheduled){
  readyScheduled=true
  // Leave a presentation opportunity between the first draw and Game Ready.
  requestAnimationFrame(()=>requestAnimationFrame(afterPaint))
 }
 if(window.innerHeight>=BANNER_MIN_HEIGHT)platform.showBanner()
 else platform.hideBanner()
}
function afterPaint(){
 // Paint timing may arrive a compositor frame later than the second rAF.
 // Keep a bounded fallback for embedded browsers without paint entries.
 if(window.PerformanceObserver?.supportedEntryTypes?.includes('paint') &&
    !performance.getEntriesByName('first-contentful-paint').length){
  const done=()=>{
   if(!timer)return
   observer.disconnect()
   clearTimeout(timer)
   timer=null
   startRendering()
  }
  const observer=new PerformanceObserver(list=>{
   if(list.getEntriesByName('first-contentful-paint').length)done()
  })
  let timer=setTimeout(done,250)
  observer.observe({type:'paint',buffered:true})
 }else startRendering()
}
function startRendering(){
 platform.ready()
 requestAnimationFrame(frame)
 if(audio.enabled && window.requestIdleCallback)requestIdleCallback(()=>{
  if(playing && audio.enabled)audio.prepare()
 })
}
function frame(now){
 const gap=last===null?0:now-last
 const dt=Math.max(0,Math.min(.05,gap/1000))
 last=now
 if(playing){
  t+=dt
  engine.update(dt)
  draw(dt)
 }else if(ui.modal && !document.hidden && !blurred && !busy && !platform.platformPaused){
  // Let the win animation finish and expire notices without ticking the board.
  const animate=ui.modal==='win' && renderer.fx.some(f=>f.type==='win')
  const notice=ui.until>t
  t+=dt
  if(!ui.backdrop || animate || (notice && t>=ui.until))draw(dt)
 }
 requestAnimationFrame(frame)
}
async function press({action,value}){
 switch(action){
  case 'launch':
   if(engine.launch(value)){moves++;ui.until=0;if(!engine.magnet)ui.offset=[]}
   else explainLaunch(value)
   break
  case 'sound':
   progress.sound=audio.enabled=!audio.enabled
   platform.saveProgress(progress)
   break
  case 'endlessLocked':notice(action);break
  case 'map':ui.showPage(levels[progress.level].chapter);ui.modal='map';break
  case 'page':ui.showPage(value);break
  case 'close':
   if(value==='guide')finishLesson()
   else ui.modal=engine.status==='play'?null:engine.status
   break
  case 'reset':
   await restartBreak()
   engine.level.wave?startWave():start(progress.level)
   break
  case 'campaign':case 'endless':
   if(action===progress.mode)ui.modal=engine.status==='play'?null:engine.status
   else if(action==='campaign')start(progress.level)
   else startWave()
   break
  case 'nextWave':
   await waveBreak()
   startWave()
   break
  case 'restartRun':startWave(true);break
  case 'level':
   if(ui.modal==='win')await interstitial(value)
   start(value)
   break
  case 'scroll':{
   const {i,pages}=value
   ui.offset[i]=((ui.offset[i]||0)+1)%pages
   break
  }
  default:
   ui.offset=[]
    // Tapping the magnet key again only cancels an active mode; it never refunds.
    if(engine.magnet && action==='magnet'){engine.magnet=false;break}
    // No deep cannon in the queue: refuse before any charge or ad is spent.
    if(action==='magnet' && !engine.hasDeepCannon()){notice('magnetNone');break}
   // Boosters only work on a live board; rescue is offered exactly on a loss.
   if(engine.status!=='play' && action!=='rescue')break
   const apply=()=>{
    if(action==='rescue'){
     engine.rescue()
     ui.modal=null
     return
    }
    const message=engine.boost(action==='slot'?'extra':action)
    ui.hintRequested=action==='hint'
    if(message)notice(message)
   }
   if(progress.charges[action]>0){
    progress.charges[action]--
    platform.saveProgress(progress)
    apply()
    moves++
   }else{
    busy=true;sync()
    let shown=false
    try{shown=await platform.showRewarded(apply,key=>{if(key)notice(key)})}
    finally{busy=false}
    // Both a booster and a loss rescue are rewarded videos: remember the moment
    // so the next fullscreen waits at least REWARDED_GAP.
    if(shown){
     rewardedAt=Date.now()
     saveStamps()
     if(action!=='rescue')moves++
    }
   }
 }
 sync();draw()
}
for(const type of ['contextmenu','dragstart','selectstart'])document.addEventListener(type,e=>e.preventDefault())
function point(e){
 const r=canvas.getBoundingClientRect()
 return [(e.clientX-r.left)*renderer.w/r.width,(e.clientY-r.top)*renderer.h/r.height]
}
function overList(e){
 if(ui.modal!=='map' || !ui.mapRect)return false
 const [x,y]=point(e),b=ui.mapRect
 return x>=b.x && x<b.x+b.w && y>=b.y && y<b.y+b.h
}
let drag=null
canvas.addEventListener('wheel',e=>{
 if(!overList(e))return
 e.preventDefault()
 ui.scrollMap(ui.mapY+e.deltaY*(e.deltaMode===1?16:e.deltaMode?300:1)/ui.mapScale)
 draw()
},{passive:false})
canvas.addEventListener('pointermove',e=>{
 if(drag && drag.id===e.pointerId){
  const dy=drag.y-e.clientY
  if(Math.abs(dy)>6 || Math.abs(drag.x-e.clientX)>8)drag.moved=true
  if(drag.moved){ui.scrollMap(drag.offset+dy/ui.mapScale);draw()}
 }else{
  const b=ui.hit(...point(e))
  canvas.style.cursor=b?'pointer':'default'
  canvas.title=['endlessLocked','campaign','endless'].includes(b?.action)?strings[b.action]:''
  ui.hover=e.pointerType==='mouse' && b?.action==='launch'?b.value:null
 }
})
canvas.addEventListener('pointerleave',()=>{ui.hover=null;canvas.title=''})
canvas.addEventListener('pointerdown',e=>{
 if(busy || platform.platformPaused || e.button!==0 || !e.isPrimary)return
 blurred=false;sync();audio.unlock()
 const b=ui.hit(...point(e))
 if(overList(e)){
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,offset:ui.mapY,b:b && {...b}}
 }else if(b){ui.pressFx(b,t);press(b)}
 else if(ui.lesson && !ui.modal){finishLesson();draw()}
})
for(const type of ['pointercancel','lostpointercapture']){
 canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null})
}
canvas.addEventListener('pointerup',e=>{
 if(drag?.id!==e.pointerId)return
 const {b,moved}=drag
 drag=null
 if(b && !moved && overList(e))press(b)
})
window.addEventListener('blur',()=>{blurred=true;sync()})
window.addEventListener('focus',()=>{blurred=false;sync()})
document.addEventListener('visibilitychange',()=>{
 // The first rAF after a background pause has no elapsed game time.
 last=null
 if(!document.hidden)blurred=false
 sync()
})
window.addEventListener('resize',resize)
window.addEventListener('orientationchange',resize)
window.visualViewport?.addEventListener('resize',resize)
new ResizeObserver(resize).observe(canvas)
if(!levels[progress.level])progress.level=0
if(progress.mode==='endless' && endlessOpen(progress))startWave()
else start(progress.level)
resize()
function redraw(){
 ui.backdrop=ui.hud=null
 if(!playing && renderer.w && !document.hidden)draw()
}
// Late artwork, the web font and the SDK language all repaint the same frame.
assetsReady.then(redraw)
fontReady.then(redraw)
platform.whenReadyLang?.().then(lang=>{
 if(!lang || lang===strings.lang)return
 Object.assign(strings,localize(lang))
 ui.l=strings
 ui.titleWords=strings.title.split(' ')
 ui.waveWords=[strings.endless,strings.stream.split(' ').at(-1)]
 redraw()
})
