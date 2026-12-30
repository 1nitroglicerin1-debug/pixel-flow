export class Effects{
 enabled=true
 paused=false
 last=0
 chain=0
 // Allocate the audio graph in idle time. Only a user gesture may resume it.
 prepare(){
  try{
   if(!this.ctx){
    this.ctx=new (window.AudioContext||window.webkitAudioContext)()
    this.bus=this.ctx.createGain()
    this.bus.connect(this.ctx.destination)
    this.ctx.onstatechange=()=>{
     if(this.unlocked && this.ctx.state==='interrupted' && !this.paused && this.enabled)this.ctx.resume().catch(()=>{})
    }
    if(!this.unlocked && this.ctx.state==='running')this.ctx.suspend().catch(()=>{})
   }
  }catch{this.ctx=null}
 }
 unlock(){
  this.unlocked=true
  this.prepare()
  this.sync()
 }
 sync(){
  const c=this.ctx
  if(!c || !this.unlocked)return
  const mute=this.paused || !this.enabled
  this.bus.gain.value=mute?0:.32
  if(mute && c.state==='running')c.suspend().catch(()=>{})
  if(!mute && ['suspended','interrupted'].includes(c.state))c.resume().catch(()=>{})
 }
 play(name){
  const c=this.ctx
  if(!c || c.state!=='running' || this.paused || !this.enabled)return
  const tone=(a,b,d,v=.3,type='sine',delay=0)=>{
   const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain()
   o.type=type
   o.frequency.setValueAtTime(a,t)
   o.frequency.exponentialRampToValueAtTime(b,t+d)
   g.gain.setValueAtTime(.001,t)
   g.gain.linearRampToValueAtTime(v,t+.005)
   g.gain.exponentialRampToValueAtTime(.0001,t+d)
   o.connect(g).connect(this.bus)
   o.start(t);o.stop(t+d)
  }
  if(name==='pop' || name==='crack'){
   this.chain=c.currentTime-this.last<.42?Math.min(10,this.chain+1):0
   this.last=c.currentTime
   tone(580+this.chain*35,160,.13,.55)
   if(name==='crack')for(let j=0;j<6;j++)tone(2000*Math.random()+400,90,.035,.15,'sawtooth',j*.01)
  }
  if(name==='unlock')tone(450,1320,.22,.35,'triangle')
  if(name==='launch')tone(250,980,.09,.3,'triangle')
  if(name==='miss'){
   tone(205,61,.19,.68,'triangle')
   tone(144,54,.16,.48,'sine',.085)
  }
  if(name==='park')tone(440,120,.18,.4,'triangle')
  if(name==='warn' || name==='lost'){
   tone(320,270,.18);tone(320,210,.25,.3,'sine',.21)
  }
  if(name==='win')for(const f of [523.25,659.25,783.99])tone(f,f,.85,.25)
 }
}
