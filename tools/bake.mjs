import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {levels} from '../js/levels.js'
import {field,totals,initial,solve,fire,steps} from '../js/solver.js'
import {queueError,spread,safeStarts,replay} from './quality.mjs'
import {sampleWins,spam,hits,SmartHumanBot,LongestLaneParkBot,LongestOpenParkBot} from './bots.mjs'

const peaks=[
 0,1,2,2,1,2,2,2,2,2,
 2,2,2,2,2,2,2,3,2,3,
 2,2,3,2,3,3,3,2,3,3,
 2,3,3,3,3,3,3,3,3,3,
 2,3,3,3,3,3,3,3,3,3,
 3,3,3,3,3,3,3,4,3,4,
 3,3,4,3,4,3,4,3,4,4]
// Guided openings for thin outlines and for introducing a specific interaction.
// The seed permutes the lanes and deals the rest from the remaining hit points.
const openings={
 9:['W5 B3 W3 W3','K3 B3','B4 B3 B3'],
 13:['Y4 P4 P4 P4','G3 P3 P4 P5','O4 P6 P3 P5'],
 15:['R3 K5 W3','W5 W3 W3','W3 W3'],
 18:['B3 B3 B3 R4','B3 B3 B3','T5 B3 B3 B3 B3'],
 21:['O3 O3 O3 O3','K5','K3 P2 O3','O4 O3 O3 O3'],
 22:['P3 B3 P3 B3','P5 B3','K5 B3 K8','K3 B3 B3'],
 23:['K3 W3 W3','K3 K4 K3','G5 P5 W3 K3','G3 W5 W3 W3'],
 24:['Y6 W3 W3 W3 W3','Y4 W3 W3','W3 W3 W3 B2','W3 W3 W3 W3'],
 26:['B3 B3 Y3','K3 K8@11','B3 B3 B3','K5 B4 B3 Y3@14'],
 40:['W4 W3 W3 W4','Y4 W4 W3','B5@11','Y7 K4@13 W3@16'],
 41:['Y2~1 W3 B4','B4 W3~1 K3@18','R4 R4@12','K6 B3 K3@13'],
 42:['G6 B3 G4 R4~2','R5@12 W4 K4~2','G3 B4 G4 G4~1 W3@19','Y5~1'],
 55:['P4 W4@13','B4 B3 O3~1','K1 B4 W5~1','W4 W4@12'],
 63:['K3 O5@11','O3 O5@9','O3 K3 K3 W2 Y5~1','K3~1 W2 O5@9'],
 66:['W5 O3 O5 Y4@22','O3 O3 W3 O3 O3 O3~1','O3 W3~1 O3 Y4@24','Y4@22']
}
// Reserve the last three rounds with each split. Small accent colors
// remain whole, even when they are buried behind the main outline.
export function layout(l,seed){
 const num=l.id+1
 if(num<=2)return num===1?['W2 P4','P5 R5 R5','R7 P6']:['W2 R6 G4','T3 R6 R5','R5 R5']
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
 const target=peaks[l.id]
 if(openings[num]){
  const free=[...lanes.keys()]
  const key=rnd(l.lanes)
  for(const [j,row] of openings[num].entries()){
   const q=lanes[num===9 || num>=41?j:draw(free)]
   for(const token of row.split(' ')){
    const [,c,a,lock,link]=token.match(/^([A-Z])(\d+)(?:@(\d+))?(?:~(\d+))?$/)
    const gun={c,ammo:+a}
    if(!(stock[c]>=gun.ammo))return
    stock[c]-=gun.ammo
    if(lock)gun.lock=Math.max(6,+lock+rnd(9)-4)
    if(link)gun.link=+link
    q.push(gun)
   }
  }
  const pool=[]
  for(const c of colors){
   const size=3+rnd(num>=31?4:6)
   while(stock[c]>0)pool.push(take(c,size))
  }
  const order=lanes.slice(key).concat(lanes.slice(0,key))
  while(pool.length){
   const min=Math.min(...lanes.map(q=>q.length))
   pick(order.filter(q=>q.length===min)).push(draw(pool))
  }
  if(num!==9 && num!==63){
   const movable=lanes.flat().filter(g=>!g.lock && !g.link)
   const swaps=rnd(7)
   for(let j=0;j<swaps;j++){
    const a=pick(movable),b=pick(movable)
    ;[a.c,b.c]=[b.c,a.c]
    ;[a.ammo,b.ammo]=[b.ammo,a.ammo]
   }
  }
 }else if(num<=11 || num===17){
  // On small boards deal within fixed capacities. The first chapter
  // groups outer colours together. Later boards alternate by depth.
  const key=rnd(l.lanes)
  const open=colors.filter(c=>hits(board,{c,ammo:stock[c]})>=2)
  const first=pick(open)
  if(num<=10){
   const gun=take(first,3+rnd(4))
   lanes[rnd(l.lanes)].push(gun)
  }else lanes[rnd(l.lanes)].push(take(first,3+rnd(3)))
  const inner=[],outer=[]
  const limit=num<=10?0:rnd(8)
  for(const c of colors){
   const visible=hits(board,{c,ammo:stock[c]})
   const active=num<=10?open.includes(c) && visible>rnd(7):visible>limit
   const size=num<=10?(active?4+rnd(5):3+rnd(2)):active?5+rnd(4):3
   const outside=num<=10?open.includes(c):active
   while(stock[c])(outside?outer:inner).push(take(c,size))
  }
  if(!outer.length)return
  const order=[key,...lanes.map((_,i)=>i).filter(i=>i!==key)]
  const cap=lanes.map(q=>q.length)
  for(let t=0;t<outer.length+inner.length;t++){
   const min=Math.min(...cap)
   cap[pick(order.filter(i=>cap[i]===min))]++
  }
  if(num<=10){
   for(const i of order){
    const q=lanes[i]
    const depth=i===key?rnd(target+2):rnd(cap[i]+1)
    for(let j=0;q.length<cap[i];j++){
     const source=(j<depth || !outer.length) && inner.length?inner:outer
     q.push(draw(source))
    }
   }
  }else{
   const depth=target-rnd(2)
   for(let j=0;j<depth;j++)for(const i of order){
    if(inner.length && lanes[i].length<cap[i])lanes[i].push(draw(inner))
   }
   const more=order.slice(1)
   while(inner.length && more.length){
    const i=draw(more)
    const extra=rnd(cap[i]+1)
    for(let j=0;j<extra && inner.length && lanes[i].length<cap[i];j++)lanes[i].push(draw(inner))
   }
   const pool=[...inner,...outer]
   for(const i of order)while(lanes[i].length<cap[i])lanes[i].push(draw(pool))
  }
 }else{
  const sparse=[46,47,61].includes(num)
  const active=[...lanes.keys()]
  const start=draw(active)
  const open=colors.filter(c=>hits(board,{c,ammo:stock[c]})>=2)
  const first=num===47?'G':pick(open)
  lanes[start].push(take(first,num===47?3:3+rnd(3)))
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
  const chunk=num<=30?5+rnd(5):Math.max(3,Math.floor(hp/(24+rnd(13))))
  const threshold=sparse?rnd(16):num<=15?2+rnd(6):rnd(num===67?12:num<=30?6:4)
  for(const c of colors){
   const exposed=hits(board,{c,ammo:stock[c]})
   const inside=exposed<=threshold && (!sparse || !exposed || rnd(3))
   while(stock[c]){
    const g=take(c,inside?3+rnd(num===60?6:num<=30?1:2):Math.min(8,chunk+rnd(2)))
    ;(inside?hidden:outer).push(g)
   }
  }
  if(!outer.length)return
  const key=rnd(l.lanes)
  const others=lanes.map((_,i)=>i).filter(i=>i!==key)
  if(num>=26){
   const i=draw(others)
   const gun=draw(outer)
   gun.lock=sparse?6+rnd(8):7+rnd(10)
   lanes[i].push(gun)
  }
  const depth=sparse?rnd(4):Math.max(1,target-rnd(3))
  for(let j=0;j<depth;j++)for(const i of [key,...others])if(hidden.length)lanes[i].push(draw(hidden))
  for(let j=0;j<2+rnd(4);j++)for(const i of others)if(hidden.length)lanes[i].push(draw(hidden))
  if(outer.length)lanes[key].push(draw(outer))
  const tail=[...outer,...hidden]
  while(tail.length){
   const min=Math.min(...lanes.map(q=>q.length))
   pick(lanes.filter(q=>q.length===min)).push(draw(tail))
  }
  if(num>=31){
   const q=pick(lanes.filter(q=>q.length>2))
   if(q)q[1+rnd(2)].lock=sparse?8+rnd(10):12+rnd(12)
  }
 }
 if(spread({lanes})>1 || lanes.some(q=>!q.length))return
 if(num>=41 && !openings[num]){
  const side=2*rnd(2)
  for(const i of [side,2-side]){
   const a=lanes[i],b=lanes[i+1]
   const j=rnd(Math.min(4,a.length)),k=rnd(Math.min(4,b.length))
   if(a[j]?.lock || b[k]?.lock || !b[k])continue
   a[j].link=b[k].link=i===side?1:2
   if(rnd(3)===0)break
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

 if(spread(s)>1)return
 if(n===41 && !(s.lanes[0][0].linkId && s.lanes[1][1]?.linkId))return
 if(n===2 && !s.lanes.some(q=>!hits(s,q[0])))return
 if(n===8 && !s.lanes.some(q=>q[0].c==='G'))return
 if(n>=41 && q.join(' ').split(' ').length>45)return
 if(n>=3 && s.lanes.filter(q=>hits(s,q[0])).length<s.lanes.length-2)return
 if(n===47 && !s.lanes.some(([g])=>g.c==='G' && g.ammo===3 && !g.lock && !g.linkId))return
 if(n>=6 && LongestLaneParkBot(item)==='win')return
 if(n>=6 && LongestLaneParkBot(item,true)==='win')return
 if(n>=8 && (LongestOpenParkBot(item)==='win' || LongestOpenParkBot(item,true)==='win'))return
 const result=optimal(item,target,250)
 if(!result || result.peak!==target)return
 const bots=[]
 for(let mode=0;mode<3;mode++){
  const r=spam(item,mode)
  if(r.status==='play' || n>=25 && r.status==='win')return
  bots.push(r)
 }
 if(n===2 && !bots.some(b=>b.misses || b.status==='lost'))return
 const human=SmartHumanBot(item)
 if(human.status==='play' || (n<=7 || n===11 || n===12) && human.status!=='win' || queueError(item))return
 const moves=result.path.length
 if(n>=31 && (moves+s.lanes.flat().filter(g=>g.linkId).length/2>48 || moves<26))return
 if(n===1 && (moves<6 || moves>9) || n<=10 && moves>26)return
 if(!safeStarts(item) || replay(item,result.path)!==result.peak)return
 const wins=n>=40 && n<=55?sampleWins(item):null
 if(wins!=null && (wins<15 || wins>45))return
 const spamWins=bots.filter(b=>b.status==='win').length
 const cost=spamWins*2+Number(harder.has(n)!==(human.status==='lost'))
 return {k,q,moves,peak:result.peak,human:human.status,bots:bots.map(b=>b.status[0]).join(''),wins,cost}
}

export const seeds=[10000,10000,10002,10132,10760,14155,10228,11614,10098,10028,10392,10267,12114,12024,11298,10037,10104,10947,10261,10063,11002,15428,10197,16651,11000,11031,10001,12987,10240,14261,10536,10332,10019,13410,10194,10006,10329,10259,10028,14288,25384,10382,11693,11758,23605,11004,12972,11096,10560,11784,20190,11499,11646,11611,24894,17966,18927,10981,10241,10330,11399,11148,10000,10018,10028,36034,10141,10873,10078,10051]
// A bounded search relaxes only the legacy spam and SmartHuman preferences.
// A pinned seed must still pass every hard check before any files are written.
function search(l,start,limit){
 let best
 for(let offset=0;offset<limit;offset++){
  const result=assess(l,start+offset)
  if(result && (!best || result.cost<best.cost))best=result
  if(best?.cost===0 || l.id<2)break
 }
 return best
}
function bake(){
 const [from=1,to=levels.length,limit,start=10000]=process.argv.slice(2).map(Number)
 if(![from,to,start,limit??1].every(Number.isSafeInteger) || from<1 || from>to || to>levels.length ||
    (limit??1)<1 || limit>50000 || start<0 || !Number.isSafeInteger((start+(limit??1))*11981+70000000))throw Error('Usage: bake.mjs [from to [limit<=50000 [start]]]')
 const results=[]
 for(const l of levels.slice(from-1,to)){
  const best=limit==null?assess(l,seeds[l.id]):search(l,start,limit)
  if(!best)throw Error('No certified layout for level '+(l.id+1)+'. Existing queues kept.')
  results.push(best)
  console.log(l.id+1,best.k,best.moves,best.peak,best.human,best.bots,best.wins??'')
 }
 if(from!==1 || to!==levels.length)return
 const url=new URL('../js/levels.js',import.meta.url)
 const data=results.map(r=>JSON.stringify(r.q)).join(',\n')
 const source=fs.readFileSync(url,'utf8')
 const updated=source.replace(/const baked=\[[\s\S]*?\r?\n\]/,'const baked=[\n'+data+'\n]')
 if(!updated.includes('const baked=[\n'+data+'\n]'))throw Error('Missing baked array')
 if(limit!=null){
  const script=fs.readFileSync(new URL(import.meta.url),'utf8')
  const ids=JSON.stringify(results.map(r=>r.k))
  fs.writeFileSync(new URL(import.meta.url),script.replace(/export const seeds=\[[^\]]+\]/,'export const seeds='+ids))
 }
 fs.writeFileSync(url,updated)
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)bake()
