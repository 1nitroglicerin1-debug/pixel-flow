import {beltLimit,spacing,slots} from './config.js'
import {initial,steps,fire,dead,exposed,solve,target,locked,pair,lapFrames,gapFrames} from './solver.js'

export class Engine{
 constructor(level,emit=()=>{}){
  this.level=level
  this.s=initial(level)
  this.limit=beltLimit(level.chapter)
  this.clearedSlots=false
  this.elapsed=Infinity
  this.reserved=null
  this.accumulator=0
  this.emit=emit
  this.active=[]
  this.count=this.total=this.s.cells.filter(Boolean).length
  this.hint=!level.wave && level.id<2?solve(this.s)[0]:null
  this.magnet=false
  this.status='play'
 }
 get occupancy(){return this.active.length+Number(!!this.reserved)}
 get ready(){return this.status==='play' && !this.reserved && this.canStart()}
 canStart(){
  return this.active.length<this.limit && this.elapsed>=gapFrames &&
   this.active.every(g=>g.frame<=(1-spacing)*lapFrames)
 }
 send(g){
  this.elapsed=0
  this.active.push({...g,hidden:false,linkId:null,shotsThisLap:0,frame:0,pos:0,recoil:0})
  this.emit('launch',{uid:g.uid})
 }
 launch(uid){
  if(!this.ready)return false
  const {park,lanes}=this.s
  const source=[park,...lanes].find(q=>q.some(g=>g.uid===uid))
  if(!source)return false
  const index=source.findIndex(g=>g.uid===uid),g=source[index]
  let group=[g]
  if(source!==park){
   if(locked(this.s,g) || (index && !this.magnet))return false
   if(g.linkId){
    if(this.magnet){
     const id=g.linkId
     for(const p of lanes.flat())if(p.linkId===id)p.linkId=null
    }else{
     group=pair(this.s,g)
     if(!group || this.occupancy+2>this.limit){
      this.emit('blocked',{linkId:g.linkId})
      return false
     }
    }
   }
   this.magnet=false
   for(const q of lanes){
    const i=q.findIndex(p=>group.includes(p))
    if(i<0)continue
    q.splice(i,1)
    if(q.length)q[0].hidden=false
   }
  }else{
   // Магнит выбирает пушки только в очереди. Клик по парковке — отказ без
   // списания: оплаченный заряд остаётся активным и не сгорает впустую.
   if(this.magnet)return false
   // Пустой запуск с парковки запрещён: пушка без открытого цвета вернётся с тем же ammo.
   if(!exposed(this.s).has(g.c))return false
   park.splice(index,1)
  }
  this.s.grace=false
  this.hint=null
  this.pending=false
  if(group.length===2)this.reserved={...group[1],linkId:null}
  this.send(group[0])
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
  if(type==='magnet'){
   // Paying for a magnet with nothing deep in the lanes would burn the charge.
    if(!this.hasDeepCannon())return 'magnetNone'
   this.magnet=true
  }
  if(type==='hint'){
   if(this.occupancy){this.pending=true;return 'wait'}
   this.hint=solve(s,1800,performance.now()+95)?.[0]
   if(this.hint==null)return 'none'
  }
  if(type==='shuffle'){
   const open=exposed(s)
   const all=s.lanes.flat().filter(g=>!g.linkId).map(g=>({...g,rank:(locked(s,g)?2:0)+Math.random()+(open.has(g.c)?0:1)}))
   all.sort((a,b)=>a.rank-b.rank)
   // Anchor both endpoints. Deal loose guns across rows, preserving lane lengths.
   let k=0
   for(let i=0;k<all.length;i++)for(const q of s.lanes){
    if(!q[i] || q[i].linkId)continue
    const g=all[k++]
    g.hidden=i>0 && g.hidden
    q[i]=g
   }
  }
 }
 hasMagnetTarget(){
  return this.s.lanes.some(q=>q.some(g=>!locked(this.s,g)))
 }
 // A paid magnet is only worth activating when some lane holds a deep cannon:
 // a gun below the first row that the player cannot tap otherwise.
 hasDeepCannon(){
  return this.s.lanes.some(q=>q.some((g,index)=>index>0 && !locked(this.s,g)))
 }
 get canRescue(){
  if(this.status!=='lost' || this.level.wave && this.clearedSlots)return false
  // Don't offer a rewarded retry if even a magnet cannot reach an unlocked gun.
  return !!this.overflow || this.hasMagnetTarget()
 }
 rescue(){
  if(!this.canRescue)return
  const s=this.s
  if(s.capacity===slots)s.capacity++
  else{
   this.clearedSlots=true
   const edge=[s.park.shift(),s.park.pop()].filter(Boolean)
   const queues=[...s.lanes].sort((a,b)=>a.length-b.length)
   edge.forEach((g,i)=>queues[i].unshift({...g,pos:0,recoil:0}))
  }
  if(this.overflow)s.park.push(this.overflow)
  this.overflow=null
  s.grace=s.park.length===s.capacity
  // Extra space alone cannot free a queue trapped behind locks and links.
  if(!this.occupancy && dead(s))this.magnet=this.hasMagnetTarget()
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
  if(this.level.chapter>=2)for(const q of this.s.lanes)for(const g of q)if(g.flash>0)g.flash-=dt
  this.elapsed++
  const s=this.s, end=steps(s.n)
  for(const g of [...this.active]){
   g.recoil=Math.max(0,g.recoil-dt*6)
   const prev=g.pos
   g.pos=++g.frame*end/lapFrames
   for(let j=Math.max(1,Math.floor(prev)+1);j<=g.pos && j<end && g.ammo;j++){
    const i=fire(s,g,j)
    if(i<0)continue
    g.shotsThisLap++
    g.recoil=1
    if(!s.cells[i]){
     this.count--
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
     if(g.shotsThisLap===0)this.emit('miss',{slot:s.park.length-1,uid:g.uid})
     else this.emit('park')
     if(s.park.length===s.capacity-1)this.emit('warn')
    }
   }
   if(!this.count)return this.finish('win')
  }
  if(this.reserved && this.canStart()){
   const gun=this.reserved
   this.reserved=null
   this.send(gun)
  }
  if(!this.occupancy){
   if(dead(s) && !(this.magnet && this.hasMagnetTarget()))return this.finish('lost')
   if(this.pending){
    const message=this.boost('hint')
    if(message)this.emit(message)
   }
  }
 }
 target(g){
  return target(this.s,g,Math.ceil(g.pos))
 }
}
