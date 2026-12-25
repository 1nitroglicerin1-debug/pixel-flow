import {beltLimit,lapTime,spacing,cooldown,slots} from './config.js'
import {initial,steps,fire,dead,exposed,solve,ray,locked} from './solver.js'

export class Engine{
 constructor(level,emit=()=>{}){
  this.level=level
  this.s=initial(level)
  this.limit=beltLimit(level.chapter)
  this.elapsed=Infinity
  this.accumulator=0
  this.emit=emit
  this.active=[]
  this.count=this.total=this.s.cells.filter(Boolean).length
  this.hint=level.id<2?solve(this.s)[0]:null
  this.magnet=false
  this.status='play'
 }
 get ready(){
  const end=steps(this.s.n)
  return this.status==='play' && this.active.length<this.limit && this.elapsed>=cooldown &&
   this.active.every(g=>g.pos>=spacing*end && g.pos<=(1-spacing)*end)
 }
 launch(uid){
  if(!this.ready)return false
  const {park,lanes}=this.s
  const source=[park,...lanes].find(q=>q.some(g=>g.uid===uid))
  if(!source)return false
  const i=source.findIndex(g=>g.uid===uid)
  if(source!==park){
   if(locked(this.s,source[i]) || (i && !this.magnet))return false
   this.magnet=false
  }
  const [g]=source.splice(i,1)
  if(source!==park && source.length)source[0].hidden=false
  this.s.grace=false
  this.elapsed=0
  this.active.push({...g,hidden:false,pos:0,recoil:0})
  this.hint=null
  this.pending=false
  this.emit('launch')
  return true
 }
 boost(type){
  if(this.status!=='play')return
  const s=this.s
  this.hint=null
  this.magnet=false
  this.pending=false
  if(type==='extra'){
   s.capacity=slots+1
   if(s.park.length===s.capacity-1)this.emit('warn')
  }
  if(type==='magnet')this.magnet=true
  if(type==='hint'){
   if(this.active.length){this.pending=true;return 'wait'}
   this.hint=solve(s,1800,performance.now()+95)?.[0]
   if(this.hint==null)return 'none'
  }
  if(type==='shuffle'){
   const open=exposed(s)
   const all=s.lanes.flat().map(g=>({...g,rank:(locked(s,g)?2:0)+Math.random()+(open.has(g.c)?0:1)}))
   all.sort((a,b)=>a.rank-b.rank)
   s.lanes=s.lanes.map(()=>[])
   all.forEach((g,i)=>{
    const lane=s.lanes[i%s.lanes.length]
    g.hidden=!!lane.length && g.hidden
    lane.push(g)
   })
  }
 }
 rescue(){
  if(this.status!=='lost')return
  const s=this.s
  if(s.capacity===slots)s.capacity++
  else{
   const edge=[s.park.shift(),s.park.pop()]
   const queues=[...s.lanes].sort((a,b)=>a.length-b.length)
   edge.forEach((g,i)=>queues[i].unshift({...g,pos:0,recoil:0}))
  }
  if(this.overflow)s.park.push(this.overflow)
  this.overflow=null
  s.grace=true
  this.status='play'
  this.emit('park')
  if(s.park.length===s.capacity-1)this.emit('warn')
 }
 finish(status){
  this.status=status
  this.emit(status)
 }
 update(dt){
  if(this.status!=='play')return
  // The same 60 Hz simulation is used on high-refresh screens and in the verifier.
  this.accumulator+=dt
  while(this.accumulator>=1/60-1e-10 && this.status==='play'){
   this.accumulator-=1/60
   this.tick(1/60)
  }
 }
 tick(dt){
  if(this.level.chapter===3)for(const q of this.s.lanes)for(const g of q)if(g.flash>0)g.flash-=dt
  this.elapsed+=dt
  const s=this.s, end=steps(s.n)
  for(const g of [...this.active]){
   g.recoil=Math.max(0,g.recoil-dt*6)
   const prev=g.pos
   g.pos+=dt*end/lapTime
   for(let j=Math.max(1,Math.floor(prev)+1);j<=g.pos && j<end && g.ammo;j++){
    const i=fire(s,g,j)
    if(i<0)continue
    g.recoil=1
    if(!s.cells[i]){
     this.count--
     s.removed++
     for(const q of s.lanes)for(const item of q)if(item.lock===s.removed){
      item.flash=.6
      this.emit('unlock',item)
     }
    }
    this.emit(s.cells[i]?'crack':'pop',{i,j,c:g.c})
   }
   if(!g.ammo || g.pos>=end){
    this.active.splice(this.active.indexOf(g),1)
    if(!g.ammo)this.emit('burst',g)
    else{
     if(s.park.length===s.capacity){
      this.overflow=g
      return this.finish('lost')
     }
     s.park.push(g)
     this.emit('park')
     if(s.park.length===s.capacity-1)this.emit('warn')
    }
   }
   if(!this.count)return this.finish('win')
  }
  if(!this.active.length){
   if(dead(s))return this.finish('lost')
   if(this.pending){
    const message=this.boost('hint')
    if(message)this.emit(message)
   }
  }
 }
 target(g){
  const i=ray(this.s,Math.ceil(g.pos))
  return this.s.cells[i]?.c===g.c?i:-1
 }
}