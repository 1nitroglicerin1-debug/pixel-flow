import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {levels} from '../js/levels.js'
import {field,totals,initial,solve,fire,steps} from '../js/solver.js'
import {spam,hits,SmartHumanBot,liveStart} from './bots.mjs'

const peaks=[0,0,0,1,1,1,1,1,2,2, 1,2,2,2,2,2,2,2,3,3, 2,2,2,3,3,2,3,2,2,3, 2,3,3,3,3,3,3,3,3,3]
const masks=[2,2,3,3,3,4,4,4,5,6]
export function layout(l,seed){
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const s=field(l),counts=totals(s.cells),id=l.id
 const pick=a=>a[Math.floor(rand()*a.length)]
 const pool=[],lanes=Array.from({length:l.lanes},()=>[])
 const start=pick([0,1,2,l.lanes-1])
 const first=pick(Object.keys(counts).filter(c=>hits(s,{c,ammo:10})>=2))
 const ammo=Math.min(counts[first],pick([3,4,5,6,7,9]))
 const gun={c:first,ammo}
 counts[first]-=ammo
 lanes[start].push(gun)
 const shot={...gun}
 for(let i=1;i<steps(s.n) && shot.ammo;i++)fire(s,shot,i)
 const inner=[],outer=[]
 const late=l.chapter===3
 const compact=rand()<.45
 const small=pick([2,3,3,3,4])
 const big=pick([[4,5,6],[5,6,7,8],[6,7,8,9],[7,8,9,10,11,12]][l.chapter])
 for(const [c,count] of Object.entries(counts)){
  const n=hits(s,{c,ammo:100})
  let rest=count
  while(rest){
   const size=n?big:small
   const a=rest<size+(n?3:2)?rest:size+Math.floor(rand()*(n?2:1))
   pool.push({c,ammo:a,rank:n,r:rand()})
   rest-=a
  }
 }
 pool.sort((a,b)=>a.r-b.r)
 for(const g of pool)(g.rank?outer:inner).push(g)
 // Choose a reachable route through the inner colors. Alternate which
 // column has the first useful reveal. The others need not be equally deep.
 const safe=1+Math.floor(rand()*(l.lanes-2))
 const depth=Math.max(0,peaks[id]-Number(shot.ammo>0))
 const locks=late?(safe===1?2:1):-1
 const single=compact && l.lanes===4 && !late && start!==safe?start:-1
 for(let j=0;j<depth;j++)for(let i=0;i<lanes.length;i++){
  if(i===locks || i===single || !inner.length)continue
  lanes[i].push(inner.pop())
 }
 if(locks>=0){
  const g=inner.pop()||outer.pop()
  g.lock=9
  lanes[locks].push(g)
 }
 const edge=rand()<.5?0:lanes.length-1
 const extra=pick([2,3,4])
 for(let j=0;j<extra;j++){
  for(const i of [edge,lanes.length-1-edge]){
   if(i!==single && inner.length)lanes[i].push(inner.pop())
  }
 }
 if(outer.length)lanes[safe].push(outer.pop())
 const tail=[...outer,...inner].sort((a,b)=>a.r-b.r)
 while(tail.length){
  const active=lanes.filter((q,i)=>i!==single)
  const q=pick(active.filter(q=>q.length<=Math.min(...active.map(r=>r.length))+1))
  q.push(tail.pop())
 }
 if(lanes.some(q=>!q.length))return ['']
 if(late){
  const q=lanes[edge]
  if(q.length>2)q[2].lock=18
 }
 if(l.chapter){
  const deep=lanes.flatMap(q=>q.slice(1)).filter(g=>!g.lock)
  deep.forEach(g=>g.mask=rand())
  const n=l.chapter===1?masks[id-10]:Math.max(1,Math.floor(deep.length*.43))
  deep.sort((a,b)=>a.mask-b.mask).slice(0,n).forEach(g=>g.hidden=true)
 }
 return lanes.map(q=>q.map(g=>(g.hidden?'?':'')+g.c+g.ammo+(g.lock?'@'+g.lock:'')).join(' '))
}

// Search with a peak bound, while retaining the four physical slots and
// their deadlock rule. Never interpret a search budget cutoff as a proof.
export function optimal(level,max=4,budget=30000){
 const s=initial(level)
 for(let peak=0;peak<=max;peak++){
  const report={}
  const path=solve(s,budget,Infinity,peak,report)
  if(path)return {peak,path}
  if(report.truncated)return null
 }
}
export function assess(l,k){
 const q=layout(l,l.id*905319+k*11981+37)
 if(q.some(v=>!v))return
 const item={...l,queue:q}
 const target=peaks[l.id],n=l.id+1
 const s=initial(item)
 if(n!==35 && n!==40 && !liveStart(s))return
 if(n===8 && !s.lanes.some(q=>q[0].c==='G'))return
 if(n>=11 && n<=20 && s.lanes.flat().filter(g=>g.hidden).length!==masks[n-11])return
 const result=optimal(item,target,100)
 if(!result || result.peak!==target)return
 const moves=result.path.length
 if(n>=31 && (moves>48 || moves<26))return
 if(n===10 && moves<20 || [8,9].includes(n) && moves>20 || n===12 && moves>27)return
 const human=SmartHumanBot(item)
 if(human.status!=='win')return
 const bots=[0,1,2].map(m=>spam(item,m).status[0]).join('')
 if(bots.includes('p'))return
 return {k,q,moves,peak:target,human:human.peak,bots}
}
const seeds=[10001,10000,10001,10001,10000,10387,10268,10011,10295,10043,10103,14619,11128,11239,10354,10033,11357,10537,10078,10160,10011,10029,10907,11241,11111,10715,10022,10773,10056,10055,10056,10025,10028,10091,10057,10098,10105,10052,10060,10592]
function bake(){
 const range=process.argv.slice(2).map(Number)
 const from=range[0]||1,to=range[1]||40
 const results=[]
 for(const l of levels.slice(from-1,to)){
  const trial=seeds[l.id]
  let best,score=-1
  for(let k=trial??10000;k<(trial==null?10000+(range[2]||500):trial+1);k++){
   const r=assess(l,k)
   if(!r)continue
   const grade=10*r.bots.split('l').length+(r.bots[0]==='l'?2:0)-(r.human-r.peak)
   if(grade>score){best=r;score=grade}
   if(l.id<5 || l.id<10 && r.bots[0]==='l' || r.bots==='lll')break
  }
  results.push(best)
  console.log(l.id+1,best?.k,best?.moves,best?.peak,best?.human,best?.bots)
 }
 if(from!==1 || to!==40)return
 if(results.some(r=>!r))throw Error('Missing valid layout. Existing queues kept.')
 const url=new URL('../js/levels.js',import.meta.url)
 fs.writeFileSync(url,fs.readFileSync(url,'utf8').replace(/const baked=[\s\S]*?\nexport const levels/, 'const baked=[\n'+results.map(r=>JSON.stringify(r.q)).join(',\n')+'\n]\nexport const levels'))
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)bake()