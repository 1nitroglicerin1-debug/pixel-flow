import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {levels} from '../js/levels.js'
import {field,totals,initial,solve,fire,steps} from '../js/solver.js'
import {spam,hits,SmartHumanBot,liveStart} from './bots.mjs'

const peaks=[
 0,1,1,2,2,2,2,2,2,2,
 2,2,2,2,3,2,2,3,2,3,
 2,2,3,2,3,3,3,2,3,3,
 2,3,3,3,3,3,3,3,3,3,
 2,3,3,3,4,3,3,3,3,4,
 3,3,3,3,4,3,3,4,3,4,
 3,3,4,3,4,3,4,3,4,4]
// The first two tactical puzzles split the remaining outline across the edges.
// Tapping down the starting lane alone cannot clear the picture.
const opening={
 3:['Y2 Y2 Y1 Y2 Y2 Y1 O7','O2 Y2 O4 O6','Y2 K2 Y2 Y1 Y2 Y1 O7'],
 4:['Y2 Y1 Y3 Y1 Y2 Y1 K11','K2 W2 O3 K9','Y2 Y3 Y1 Y3 Y2 Y3 K6']
}
function innerSizes(num,focus){
 if([53,57,60].includes(num))return [4,5,6,7,8]
 if([43,46,48,50,59,63].includes(num))return [1,1,1,2]
 if(num>=41)return [1,2,2,3,4]
 if([7,11].includes(num))return [2,2,3,3]
 if(focus)return [1,1,2]
 return num<=10?[1,2,2,3]:[2,3,3,3,4]
}
export function layout(l,seed){
 if(opening[l.id+1])return opening[l.id+1]
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(rand()*a.length)]
 const s=field(l),counts=totals(s.cells),num=l.id+1,target=peaks[l.id]
 const tactical=num>=13 && num!==55 && seed%4!==0
 const pool=[],lanes=Array.from({length:l.lanes},()=>[])
 const focus=num>=41 || [5,7,11,13,28,31].includes(num)
 const start=pick([0,1,2,l.lanes-1])
 const first=pick(Object.keys(counts).filter(c=>hits(s,{c,ammo:10})>=2))
 const ammo=Math.min(counts[first],pick(focus?[2,2,3,4]:[3,4,5,6,7,9]))
 const gun={c:first,ammo}
 counts[first]-=ammo
 lanes[start].push(gun)
 const shot={...gun}
 for(let i=1;i<steps(s.n) && shot.ammo;i++)fire(s,shot,i)
 // After a cheap opener, offer partial shots before the buried continuation.
 // Place these guns outside the route to the first productive stack.
 const baits=[]
 if(tactical){
  for(const [c,count] of Object.entries(counts)){
   const exposed=hits(s,{c,ammo:count})
   if(exposed<1 || exposed>3 || exposed>=count)continue
   const ammo=Math.min(count,exposed+pick([2,3,4,5]))
   baits.push({c,ammo})
   counts[c]-=ammo
  }
 }
 const inner=[],outer=[]
 const compact=rand()<.45
 const small=pick(innerSizes(num,focus))
 const hp=Object.values(counts).reduce((a,b)=>a+b,0)
 const big=pick(num===7?[6,7,8,9]:[[4,5,6],[5,6,7,8],[6,7,8,9],[7,8,9,10,11,12]][l.chapter]??[18,21,24,27].map(n=>Math.max(3,Math.round(hp/n))))
 for(const [c,count] of Object.entries(counts)){
  const available=hits(s,{c,ammo:100})
  const threshold=num>=41?3:num===11?2:0
  const n=available<=threshold?0:available
  let rest=count
  while(rest){
   const size=n?big:small
   const a=rest<size+(n?3:Math.min(2,size))?rest:size+Math.floor(rand()*(n?2:1))
   pool.push({c,ammo:a,rank:n,r:rand()})
   rest-=a
  }
 }
 pool.sort((a,b)=>a.r-b.r)
 for(const g of pool)(g.rank?outer:inner).push(g)
 const safe=1+Math.floor(rand()*(l.lanes-2))
 const depth=Math.max(0,target-Number(shot.ammo>0))
 // Vary the distance to the productive gun, including the decoy lanes.
 const inversion=tactical?pick([0,1,1,2]):0
 const locks=num>=26?(safe===1?2:1):-1
 const single=compact && l.lanes===4 && locks<0 && start!==safe?start:-1
 for(let j=0;j<depth;j++)for(let i=0;i<lanes.length;i++){
  if(i===locks || i===single || !inner.length)continue
  lanes[i].push(inner.pop())
 }
 if(locks>=0){
  const g=inner.pop()||outer.pop()
  g.lock=9
  lanes[locks].push(g)
 }
 for(const g of baits){
  const i=pick(lanes.map((_,i)=>i).filter(i=>i!==safe && i!==locks && i!==single))
  lanes[i].splice(Number(i===start),0,g)
 }
 const edge=rand()<.5?0:lanes.length-1
 const extra=inversion+pick(focus?[3,4,5]:[2,3,4])
 for(let j=0;j<extra;j++){
  for(const i of [edge,lanes.length-1-edge]){
   if(i!==single && inner.length)lanes[i].push(inner.pop())
  }
 }
 if(outer.length)lanes[safe].push(outer.pop())
 const tail=[...outer,...inner].sort((a,b)=>a.r-b.r)
 // Alternate productive colors across lanes instead of stacking a single route.
 let last=safe
 while(tail.length){
  const active=lanes.filter((q,i)=>i!==single)
  const short=active.filter(q=>q.length<=Math.min(...active.map(r=>r.length))+1)
  const alternate=short.filter(q=>q!==lanes[last])
  const q=pick(inversion && alternate.length?alternate:short)
  if(tail.at(-1).rank)last=lanes.indexOf(q)
  q.push(tail.pop())
 }
 if(lanes.some(q=>!q.length))return ['']
 if(num>=31 && lanes[edge].length>2)lanes[edge][2].lock=18
 if(num>=41){
  // Disjoint column pairs cannot form a cycle of waiting dependencies.
  const sides=num===41?[pick([0,2])]:rand()<.5?[2,0]:[0,2]
  for(const [i,left] of sides.entries()){
   const a=lanes[left],b=lanes[left+1]
   const j=i?pick([1,2,3]):pick([0,0,1])
   const k=i?pick([1,2,3]):1-j
   if(!a[j] || !b[k] || a[j].lock || b[k].lock)continue
   a[j].link=b[k].link=i+1
  }
  if(!lanes.flat().some(g=>g.link===1))return ['']
 }
 if(num>=7){
  const deep=lanes.flatMap(q=>q.slice(1)).filter(g=>!g.lock && !g.link)
  deep.forEach(g=>g.mask=rand())
  if(num>=13)for(const lane of lanes)for(const g of lane.slice(1,3))g.mask=Infinity
  const n=num<=10?(num<=8?1:2):num<=20?2+Math.floor((num-11)/4):Math.max(2,Math.min(6,Math.floor(deep.length*.28)))
  deep.filter(g=>Number.isFinite(g.mask)).sort((a,b)=>a.mask-b.mask).slice(0,n).forEach(g=>g.hidden=true)
 }
 return lanes.map(q=>q.map(g=>(g.hidden?'?':'')+g.c+g.ammo+(g.lock?'@'+g.lock:'')+(g.link?'~'+g.link:'')).join(' '))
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
const harder=new Set([13,15,17,20,22,24,26,28,30,32,34,35,37,39,40,
 42,44,45,47,49,50,51,53,54,55,57,58,59,60,61,63,64,65,67,68,69,70])
export function assess(l,k){
 const q=layout(l,l.id*905319+k*11981+37)
 if(q.some(v=>!v))return
 const item={...l,queue:q}
 const target=peaks[l.id],n=l.id+1
 const s=initial(item)
 if(!liveStart(s))return
 if(n===41 && !(s.lanes[0][0].linkId && s.lanes[1][1]?.linkId))return
 if(n===2 && !s.lanes.some(q=>!hits(s,q[0])))return
 if(n===8 && !s.lanes.some(q=>q[0].c==='G'))return
 if(n>=41 && q.join(' ').split(' ').length>45)return
 const human=SmartHumanBot(item)
 if(human.status!==(harder.has(n)?'lost':'win'))return
 const result=optimal(item,target,180)
 if(!result || result.peak!==target)return
 const bots=[]
 for(let mode=0;mode<3;mode++){
  const r=spam(item,mode)
  if(r.status==='play' || n>=3 && r.status==='win')return
  bots.push(r)
 }
 if(n===2 && !bots.some(b=>b.misses || b.status==='lost'))return
 const moves=result.path.length
 if(n>=31 && (moves+s.lanes.flat().filter(g=>g.linkId).length/2>48 || moves<26))return
 if(n===1 && (moves<6 || moves>9) || n<=10 && moves>26)return
 return {k,q,moves,peak:target,human:human.status,bots:bots.map(b=>b.status[0]).join('')}
}
const seeds=[10001,10001,0,0,11438,10161,10023,10104,10042,10086,10004,10013,10204,10023,10033,10001,13202,10029,10023,10017,
 10001,11094,10012,13219,10005,10579,10000,10233,10046,10522,
 10002,10003,10016,10338,10000,10020,10056,10001,10005,10143,
 10712,10043,10113,10038,10002,10173,10765,10212,10273,10005,
 10466,10117,10459,10098,10254,10054,10068,13234,10206,11667,
 10032,10125,12186,10237,10104,10812,10426,10172,10004,10097]
function bake(){
 const [from=1,to=levels.length,limit=3000,start=10000]=process.argv.slice(2).map(Number)
 const results=[]
 for(const l of levels.slice(from-1,to)){
  const trial=process.argv.length>4?null:seeds[l.id]
  let best
  for(let k=trial??start;k<(trial==null?start+limit:trial+1);k++){
   best=assess(l,k)
   if(best)break
  }
  results.push(best)
  console.log(l.id+1,best?.k,best?.moves,best?.peak,best?.human,best?.bots)
 }
 if(from!==1 || to!==70)return
 if(results.some(r=>!r))throw Error('Missing valid layout. Existing queues kept.')
 const url=new URL('../js/levels.js',import.meta.url)
 fs.writeFileSync(url,fs.readFileSync(url,'utf8').replace(/const baked=[\s\S]*?\nexport const levels/, 'const baked=[\n'+results.map(r=>JSON.stringify(r.q)).join(',\n')+'\n]\nexport const levels'))
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)bake()
