import {flags} from './config.js'
import {PlatformAdapter as platform} from './platform.js'
import {localize} from './i18n.js'
import {levels} from './levels.js'
import {Engine} from './engine.js'
import {Renderer} from './renderer.js'
import {Effects} from './audio.js'
import {UI} from './ui.js'

const canvas=document.querySelector('#game')
const renderer=new Renderer(canvas),audio=new Effects()
await platform.init()
const strings=localize(platform.getLang())
document.title=strings.title
const ui=new UI(renderer,strings)
const progress={level:0,sound:true,completed:[],...platform.loadProgress()}
progress.charges??={hint:1,shuffle:1,extra:1,magnet:1}
function unlock(){
 progress.unlocked=0
 while(progress.unlocked<39 && progress.completed.includes(progress.unlocked))progress.unlocked++
}
unlock()
audio.enabled=progress.sound
let engine,busy=false,blurred=false,playing=false,t=0,last=performance.now()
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
 if(name==='win' || name==='lost'){
  if(name==='win' && !progress.completed.includes(progress.level)){
   progress.completed.push(progress.level)
   unlock()
   platform.saveProgress(progress)
  }
  ui.modal=name
  sync()
 }
 if(name==='none')notice(name)
}
function start(id){
 if(!flags.UNLOCK_ALL_FOR_TESTING && id>progress.unlocked)id=progress.unlocked
 engine=new Engine(levels[id],emit)
 progress.level=id
 platform.saveProgress(progress)
 renderer.fx=[]
 ui.modal=null;ui.offset=[];ui.until=0
 sync()
}
function notice(key){
 ui.notice=key;ui.until=t+2
}
function draw(dt=0){ui.draw(engine,t,dt,progress)}
function resize(){renderer.resize();draw()}
function frame(now){
 const dt=Math.max(0,Math.min(.05,(now-last)/1000))
 last=now
 if(!blurred && !document.hidden && !busy){
  t+=dt
  if(playing)engine.update(dt)
  draw(dt)
 }
 requestAnimationFrame(frame)
}
async function press({action,value}){
 switch(action){
  case 'launch':
   if(engine.launch(value)){ui.until=0;if(!engine.magnet)ui.offset=[]}
   break
  case 'sound':
   progress.sound=audio.enabled=!audio.enabled
   platform.saveProgress(progress)
   break
  case 'map':ui.page=engine.level.chapter;ui.modal='map';break
  case 'page':ui.page=value;break
  case 'close':ui.modal=engine.status==='play'?null:engine.status;break
  case 'reset':start(progress.level);break
  case 'level':start(value);break
  case 'scroll':{
   const {i,pages}=value
   ui.offset[i]=((ui.offset[i]||0)+1)%pages
   break
  }
  default:
   ui.offset=[]
   if(engine.magnet && action==='magnet'){engine.magnet=false;break}
   const apply=()=>{
    if(action==='rescue'){
     engine.rescue()
     ui.modal=null
     return
    }
    const message=engine.boost(action==='slot'?'extra':action)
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
function hit(e){
 const r=canvas.getBoundingClientRect(),css=getComputedStyle(canvas)
 return ui.hit(e.clientX-r.left-parseFloat(css.paddingLeft),e.clientY-r.top-parseFloat(css.paddingTop))
}
canvas.addEventListener('pointermove',e=>canvas.style.cursor=hit(e)?'pointer':'default')
canvas.addEventListener('pointerdown',e=>{
 if(busy || e.button!==0)return
 blurred=false;sync();audio.unlock()
 const b=hit(e)
 if(b)press(b)
})
window.addEventListener('blur',()=>{blurred=true;sync()})
window.addEventListener('focus',()=>{blurred=false;sync()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)blurred=false;sync()})
window.addEventListener('resize',resize)
start(levels[progress.level]?progress.level:0)
resize()
platform.ready()
requestAnimationFrame(frame)