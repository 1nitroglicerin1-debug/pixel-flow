import {Engine} from '../js/engine.js'
import {initial,choices,advance,exposed,locked,steps,fire,pair,ray} from '../js/solver.js'

// Count hits along a single lap on the visible board, never another launch.
export function hits(board,gun,targets){
 if(!gun || gun.hidden || locked(board,gun))return 0
 const copy={n:board.n,cells:board.cells.slice()},shot={c:gun.c,ammo:gun.ammo}
 for(let i=1;i<steps(copy.n) && shot.ammo;i++){
  const index=fire(copy,shot,i)
  if(index>=0)targets?.add(index)
 }
 return gun.ammo-shot.ammo
}

export function liveStart(s){
 const open=new Set(Array.from({length:steps(s.n)},(_,i)=>ray(s,i)))
 return s.lanes.some(q=>{
  if(!q[0] || !pair(s,q[0]))return false
  const targets=new Set()
  hits(s,q[0],targets)
  return [...targets].filter(i=>open.has(i)).length>=2
 })
}

export function humanChoice(s){
 // Mask before evaluating any candidate. Unknown guns have no color or ammo here.
 const visible=g=>g && !g.hidden && !locked(s,g)?{uid:g.uid,linkId:g.linkId,c:g.c,ammo:g.ammo}:null
 const lanes=s.lanes.map(q=>q.map(visible))
 for(const [i,q] of lanes.entries())if(q[0]?.linkId && !pair(s,s.lanes[i][0]))q[0]=null
 const candidates=[...s.park.map(visible),...lanes.map(q=>q[0])].filter(Boolean)
 const rank=g=>{
  const used=hits(s,g)
  if(!used)return 0
  return (used===g.ammo?100:10)+used/g.ammo*5-(g.ammo-used)*.25
 }
 const shots=candidates.map(g=>{
  const group=pair(s,g)
  return {g,score:group.reduce((v,p)=>v+rank(p),0)/group.length}
 }).sort((a,b)=>b.score-a.score)
 if(shots[0]?.score>0)return shots[0].g.uid
 // Dig toward a visible target. Prefer a shallow reveal over a long blind stack.
 let best=-Infinity,choice
 for(const q of lanes){
  if(!q[0])continue
  let value=-q[0].ammo*.02
  for(let i=1;i<q.length;i++){
   if(!q[i]){value-=1/i;continue}
   if(hits(s,q[i])){value+=30/i;break}
  }
  if(value>best){best=value;choice=q[0].uid}
 }
 return choice
}

// Keep the decision function isolated from the engine and its hidden data.
// A hidden gun is a placeholder, even when passed to a future heuristic.
function observation(s){
 return {n:s.n,cells:s.cells,removed:s.removed,park:s.park,
  lanes:s.lanes.map(q=>q.map(g=>g.hidden?{hidden:true}:g))}
}
export function SmartHumanBot(level){
 const e=new Engine(level)
 let peak=0,moves=0
 while(e.status==='play' && moves<300){
  const uid=humanChoice(observation(e.s))
  if(uid==null || !e.launch(uid))break
  moves++
  while(e.status==='play' && (e.occupancy || !e.ready))e.update(1/60)
  peak=Math.max(peak,e.s.park.length)
 }
 return {status:e.status,peak,moves}
}

// All three retry a parked gun at the first opportunity with a visible target.
// They never predict future exposure or inspect the deeper rows.
export function spam(level,mode,dt=1/60){
 let misses=0
 const e=new Engine(level,name=>{if(name==='miss')misses++})
 const {lanes,park}=e.s
 let cursor=0,peak=0,launches=0
 for(let tick=0;tick<600/dt && e.status==='play';tick++){
  if(e.ready){
   const open=exposed(e.s)
   let pick=(mode===1?[...park].reverse():park).find(g=>open.has(g.c))
   if(!pick){
    for(let i=0;i<lanes.length;i++){
     const lane=mode===1?lanes.length-i-1:(cursor+i)%lanes.length
     const g=lanes[lane][0]
     if(g && !locked(e.s,g) && pair(e.s,g) && (!g.linkId || e.occupancy+2<=e.limit)){
      pick=g
      if(mode===2)cursor=(lane+1)%lanes.length
      break
     }
    }
   }
   if(pick){
    if(!e.launch(pick.uid))throw Error('rejected legal launch')
    launches++
   }else if(!e.occupancy)break
  }
  e.update(dt)
  peak=Math.max(peak,park.length)
 }
 return {status:e.status,peak,launches,misses,overflow:!!e.overflow}
}

// Sequential play, with stable tie breaking. Only legal heads compete by depth.
export function longest(level,preferOpen,parking,right=false){
 let s=initial(level)
 while(s.cells.some(Boolean)){
  const legal=choices(s)
  let pick=parking && s.park.find(g=>legal.includes(g))
  if(!pick){
   const open=exposed(s)
   const lanes=s.lanes.filter(q=>legal.includes(q[0]))
   if(right)lanes.reverse()
   const live=preferOpen?lanes.filter(q=>open.has(q[0].c)):[]
   const ranked=live.length?live:lanes
   ranked.sort((a,b)=>b.length-a.length)
   pick=ranked[0]?.[0]
   if(!pick)return 'lost'
  }
  s=advance(s,pick.uid)
  if(!s)return 'lost'
 }
 return 'win'
}
export const LongestLaneParkBot=(level,right=false)=>longest(level,false,true,right)
export const LongestOpenParkBot=(level,right=false)=>longest(level,true,true,right)

// Reproducible sample of players who notice exposed colours but do not
// plan ahead. A pair is one decision. Park and queue get equal weight.
export function sampleWins(level){
 let wins=0
 for(let run=1;run<=100;run++){
  let seed=run*100003
  let s=initial(level)
  while(s && s.cells.some(Boolean)){
   const legal=choices(s).filter(g=>pair(s,g)[0]===g)
   if(!legal.length){s=null;break}
   const open=exposed(s)
   const visible=legal.filter(g=>pair(s,g).some(p=>open.has(p.c)))
   const pool=visible.length?visible:legal
   seed=Math.imul(seed,1664525)+1013904223>>>0
   s=advance(s,pool[Math.floor(seed/4294967296*pool.length)].uid)
  }
  if(s)wins++
 }
 return wins
}
