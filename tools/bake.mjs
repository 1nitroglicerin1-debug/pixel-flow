import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {levels} from '../js/levels.js'
import {field,totals,initial,solve,fire,steps} from '../js/solver.js'
import {queueError} from './quality.mjs'
import {spam,hits,SmartHumanBot} from './bots.mjs'

const peaks=[
 0,1,2,2,1,2,2,2,2,2,
 2,2,2,2,3,2,2,3,2,3,
 2,2,3,2,3,3,3,2,3,3,
 2,3,3,3,3,3,3,3,3,3,
 2,3,3,3,4,3,3,3,3,4,
 3,3,3,3,4,3,3,4,3,4,
 3,3,4,3,4,3,4,3,4,4]
// Hand-selected routes for narrow silhouettes and the two sparse late puzzles.
// They pass through the same inventory, opening, solver and bot gates as generated queues.
const fixed={
 3:["O3 Y3","K2 Y3 Y3 Y4 Y4 O3 O5 O7 O3 O5","Y3"],
 4:["W2 Y3 O3","Y3 Y3 Y3 Y3 K3 K3 K3 K10 K6","K3 Y3 Y3 Y3"],
 5:["P5 Y3 Y3","Y3 Y3 W2 K3 K3 K7 K5 K7 K4","K3 Y3 Y3 Y3 Y3 Y4"],
 7:["G6 ?R3","R3 G4 R3 K3 R3 W2 G6 K5 K4 K6 K3 K6","R4"],
 8:["Y3 P3","G3 P3 Y5 G6 G3 G4 ?R5 R4 R4 R4 R3 R8","P7 P3"],
 9:["W5 B3 W3 W3","K3 B3 B4 B3 K6 K5 K8 K8","B4 ?B3 B3"],
 13:["Y4 P4 P4 P4 W4 P3 P3 O5","G3 P3 P4 ?P5 O6 ?O4 O5 O6 O8 O4 O4 O6","O4 P6 P3 P5 P4 P5"],
 22:["P3 B3 P3 B3","P5 B3 W6 W6 W7 ?W7 ?W5 W7 W6 W7 W8 W7","K5 B3 K8 K3","K3 B3 B3 K8 W6 K8"],
 23:["K3 W3 W3","K3 K4 K3 G6 G10 G6 G8 G7","G5 P5 W3 K3 ?G8 ?G7 G8 G8 G6 G8 G8 G6","G3 W5 W3 W3"],
 63:["K3 O5@11 O5 Y5 ?Y4 Y5 Y5","O3 O5@9 Y5 Y5 Y5 Y5 ?Y5","O3 K3 K3 W2 Y5~1 Y5 O5 O5 ?O5","K3~1 W2 O5@9 O5 O6 ?Y5 O5 O5"],
 66:["W5 O3 O5 Y4@22 Y4 Y4 ?Y4","O3 O3 W3 O3 ?O3 O3~1 O3 O3 Y4","O3 W3~1 O3 Y4@24 Y4 ?R4 R4","Y4@22 Y4 Y4 Y4 ?R5 Y4"]
}
// Reserve the last three rounds with each split. Small accent colors
// remain whole, even when they are buried behind the main outline.
export function layout(l,seed){
 const num=l.id+1
 if(fixed[num])return fixed[num]
 if(num<=2)return num===1?['W2 P4','P5 R5 R5','R7 P6']:['W2 R6 G4','K3 R6 R5','R5 R5']
 const rnd=n=>Math.floor((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296*n)
 const pick=a=>a[rnd(a.length)]
 const draw=a=>a.splice(rnd(a.length),1)[0]
 const board=field(l),stock=totals(board.cells),colors=Object.keys(stock)
 const hp=Object.values(stock).reduce((a,b)=>a+b)
 const lanes=Array.from({length:l.lanes},()=>[])
 const take=(c,size)=>{
  const ammo=stock[c]<size+3?stock[c]:size
  stock[c]-=ammo
  return {c,ammo}
 }
 const active=[...lanes.keys()]
 const start=draw(active)
 const open=colors.filter(c=>hits(board,{c,ammo:stock[c]})>=2)
 const first=pick(open)
 lanes[start].push(take(first,3+rnd(num<=10?4:3)))
 if(l.lanes===4 || !rnd(5)){
  const available=colors.filter(c=>stock[c] && hits(board,{c,ammo:stock[c]}))
  const partial=available.filter(c=>{
   const n=hits(board,{c,ammo:stock[c]})
   return n<=3 && n<stock[c]
  })
  const c=pick(partial.length && rnd(4)?partial:available)
  if(!c)return
  lanes[draw(active)].push(take(c,3+rnd(5)))
 }
 for(const [g] of lanes)if(g){
  const shot={...g}
  for(let i=1;i<steps(board.n) && shot.ammo;i++)fire(board,shot,i)
 }
 const hidden=[],outer=[]
 const target=peaks[l.id],chunk=num<=10?4+rnd(4):num<=30?5+rnd(5):Math.max(3,Math.floor(hp/(24+rnd(13))))
 const threshold=num<=15?2+rnd(6):rnd([42,67].includes(num)?12:num<=30?6:4)
 for(const c of colors){
  const exposed=hits(board,{c,ammo:stock[c]})
  const inside=exposed<=threshold
  while(stock[c]){
   const g=take(c,inside?3+rnd(num===60?6:num<=30?1:2):Math.min(8,chunk+rnd(2)))
   ;(inside?hidden:outer).push(g)
  }
 }
 if(!outer.length)return
 const key=1+rnd(l.lanes-2)
 const others=lanes.map((_,i)=>i).filter(i=>i!==key)
 // A lock or a short lane can replace a deep stack on thin silhouettes.
 if(num>=26){
  const i=draw(others)
  const gun=draw(outer)
  gun.lock=7+rnd(10)
  lanes[i].push(gun)
 }
 const short=num>10 && rnd(2)?others.find(i=>lanes[i].length):undefined
 const order=[key,...others.filter(i=>i!==short)]
 for(let j=0;j<target;j++)for(const i of order)if(hidden.length)lanes[i].push(draw(hidden))
 for(let j=0;j<2+rnd(4);j++)for(const i of others)if(i!==short && hidden.length)lanes[i].push(draw(hidden))
 if(outer.length)lanes[key].push(draw(outer))
 const tail=[...outer,...hidden]
 const fill=lanes.filter((_,i)=>i!==short)
 const funnel=(num<=30 || [42,67].includes(num)) && rnd(4)
 if(funnel){
  const max=num<=10?7:10
  while(tail.length && lanes[key].length<max)lanes[key].push(draw(tail))
 }
 while(tail.length){
  const min=Math.min(...fill.map(q=>q.length))
  const q=pick(fill.filter(q=>q.length<=min+1))
  q.push(draw(tail))
 }
 if(lanes.some(q=>!q.length))return
 if(num>=31){
  const q=pick(lanes.filter(q=>q.length>2))
  if(q)q[1+rnd(2)].lock=12+rnd(12)
 }
 if(num>=41){
  const side=num===41?0:2*rnd(2)
  for(const i of [side,2-side]){
   const a=lanes[i],b=lanes[i+1]
   const j=num===41?0:rnd(Math.min(4,a.length)),k=num===41?1:rnd(Math.min(4,b.length))
   if(a[j]?.lock || b[k]?.lock || !b[k])continue
   a[j].link=b[k].link=i===side?1:2
   if(num===41 || rnd(3)===0)break
  }
  if(!lanes.flat().some(g=>g.link))return
 }
 if(num>=7){
  const deep=lanes.flatMap(q=>q.slice(num>=13?3:1)).filter(g=>!g.lock && !g.link)
  const n=num<=10?1:num<=20?2+Math.floor((num-11)/4):Math.max(2,Math.min(6,Math.floor(deep.length*.28)))
  if(deep.length<Math.min(n,2))return
  for(let i=0;i<n && deep.length;i++)draw(deep).hidden=true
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
 if(!q)return
 const item={...l,queue:q}
 const target=peaks[l.id],n=l.id+1
 const s=initial(item)

 if(n===41 && !(s.lanes[0][0].linkId && s.lanes[1][1]?.linkId))return
 if(n===2 && !s.lanes.some(q=>!hits(s,q[0])))return
 if(n===8 && !s.lanes.some(q=>q[0].c==='G'))return
 if(n>=41 && q.join(' ').split(' ').length>45)return
 if(n>=3 && s.lanes.filter(q=>hits(s,q[0])).length<s.lanes.length-2)return
 const result=optimal(item,target,180)
 if(!result || result.peak!==target)return
 const bots=[]
 for(let mode=0;mode<3;mode++){
  const r=spam(item,mode)
  if(r.status==='play' || n>=3 && r.status==='win')return
  bots.push(r)
 }
 if(n===2 && !bots.some(b=>b.misses || b.status==='lost'))return
 const human=SmartHumanBot(item)
 if(human.status!==(harder.has(n)?'lost':'win') || queueError(item))return
 const moves=result.path.length
 if(n>=31 && (moves+s.lanes.flat().filter(g=>g.linkId).length/2>48 || moves<26))return
 if(n===1 && (moves<6 || moves>9) || n<=10 && moves>26)return
 return {k,q,moves,peak:target,human:human.status,bots:bots.map(b=>b.status[0]).join('')}
}
const seeds=[0,0,0,0,0,10318,0,0,0,10099,10151,10267,0,10010,10288,10022,10021,10134,10003,10010,10136,0,0,11478,10041,10946,10001,10045,11066,10681,10878,10008,10027,12492,10618,10016,11360,10458,10014,15895,13783,11885,11693,10088,10092,11002,10017,10143,10666,10027,10320,10024,11850,10012,10790,10152,10020,10143,11278,12309,13131,10017,0,10059,10357,0,12222,10000,10051,10043]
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
