import {flags} from './config.js'
import {preloadAssets} from './assets.js'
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
const assetsReady=preloadAssets().catch(()=>{})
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
let engine,busy=false,blurred=false,playing=false,t=0,last=performance.now()
// Fullscreen ads run only after a won campaign level, never earlier than level 3
// and never more often than once every two minutes.
const INTERSTITIAL_AFTER=3,INTERSTITIAL_COOLDOWN=120000
let interstitialAt=0
function sync(){
 const active=!document.hidden && !blurred && !busy && !ui.modal
 if(active!==playing){
  if(active)platform.gameplayStart()
  else platform.gameplayStop()
 }
 playing=active
 audio.paused=document.hidden || blurred || busy || ui.modal==='map'
 audio.sync()
}
function emit(name,data){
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
// Interstitial between campaign levels: only after a win, only from level 3 on,
// never during a loss rescue and not more often than INTERSTITIAL_COOLDOWN.
async function interstitial(id){
 if(engine.level.wave || id<INTERSTITIAL_AFTER-1)return
 const now=performance.now()
 if(interstitialAt && now-interstitialAt<INTERSTITIAL_COOLDOWN)return
 interstitialAt=now
 busy=true;sync()
 try{await platform.showInterstitial()}
 finally{busy=false;sync()}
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
 ui.hintRequested=false
 ui.lesson=level===levels[0] && !progress.guideDone && !progress.completed.includes(0)?1:0
 platform.saveProgress(progress)
 renderer.fx=[]
 ui.justUnlocked=false;ui.modal=null;ui.offset=[];ui.until=0;ui.hover=null
 sync()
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
function draw(dt=0){ui.draw(engine,t,dt,progress)}
function resize(){
 drag=null
 renderer.resize()
 if(renderer.w)draw()
}
function frame(now){
 const gap=last===null?0:now-last
 const dt=Math.max(0,Math.min(.05,gap/1000))
 last=now
 if(!blurred && !document.hidden && !busy){
  t+=dt
  if(playing)engine.update(dt)
  draw(dt)
  renderer.sampleFrame(gap)
 }
 requestAnimationFrame(frame)
}
async function press({action,value}){
 switch(action){
  case 'launch':
   if(engine.launch(value)){ui.until=0;if(!engine.magnet)ui.offset=[]}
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
  case 'reset':engine.level.wave?startWave():start(progress.level);break
  case 'campaign':case 'endless':
   if(action===progress.mode)ui.modal=engine.status==='play'?null:engine.status
   else if(action==='campaign')start(progress.level)
   else startWave()
   break
  case 'nextWave':startWave();break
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
   }else{
    busy=true;sync()
    try{await platform.showRewarded(apply,key=>{if(key)notice(key)})}
    finally{busy=false}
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
 if(busy || e.button!==0 || !e.isPrimary)return
 blurred=false;sync();audio.unlock()
 const b=ui.hit(...point(e))
 if(overList(e)){
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,offset:ui.mapY,b}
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
function redraw(){if(renderer.w)draw()}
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
platform.ready()
requestAnimationFrame(frame)
