import {Engine} from '../js/engine.js'
import {ray,steps,totals,initial} from '../js/solver.js'

// Replay each legal opening independently. Only count distinct cells visible
// before the launch. Attribute hits to the firing uid even for same-color pairs.
export function opening(level,after){
 const replay=()=>{
  const e=new Engine(level)
  if(after!=null){
   e.launch(after)
   e.update(5)
  }
  return e
 }
 const s=replay().s,hp=totals(s.cells)
 const rim=new Set(Array.from({length:steps(s.n)},(_,i)=>ray(s,i)))
 return s.lanes.filter(q=>q.length).map(([gun])=>{
  const targets=new Set()
  let previous=gun.ammo
  const e=replay()
  e.emit=(event,data)=>{
   if(event!=='pop' && event!=='crack')return
   const shooter=e.active.find(g=>g.uid===gun.uid)
   if(!shooter || shooter.ammo===previous)return
   previous=shooter.ammo
   if(rim.has(data.i))targets.add(data.i)
  }
  if(!gun.hidden && !gun.lock && e.ready && e.launch(gun.uid))e.update(5)
  return {uid:gun.uid,hits:targets.size,live:targets.size>=Math.min(2,hp[gun.c])}
 })
}

export function queueError(level){
 const s=initial(level),hp=totals(s.cells),guns=s.lanes.flat()
 const left={...hp}
 let small=0
 for(const {c,ammo} of guns){
  const min=hp[c]===1?1:hp[c]<6?2:3
  if(!Number.isInteger(ammo) || ammo<min)return 'undersized '+c+ammo
  if(ammo>10)return 'oversized '+c+ammo
  if(ammo<=2)small++
  left[c]-=ammo
 }
 if(Object.values(left).some(v=>v!==0))return 'unbalanced ammo'
 if(small>3 || small*5>guns.length)return 'small magazine share'
 if(Object.values(hp).reduce((a,b)=>a+b)<guns.length*(level.id<10?3:3.5))return 'mean ammo'
 const heads=s.lanes.map(q=>q[0])
 if(heads.some(g=>!g || g.hidden))return 'missing or hidden head'
 if(heads.some((g,i)=>i>=2 && g.c===heads[i-1].c && g.c===heads[i-2].c))return 'three identical heads'
 const start=opening(level)
 if(!start.some(g=>g.live))return 'no live launch'
 if(start.filter(g=>!g.hits).length>=3)return 'three blocked heads'
 if(level.id===8){
  for(const g of start.filter(g=>g.hits)){
   if(!opening(level,g.uid).some(p=>p.live))return 'diamond follow-up'
  }
 }
 return null
}
