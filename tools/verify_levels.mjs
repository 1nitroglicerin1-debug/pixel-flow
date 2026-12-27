import assert from 'node:assert/strict'
import {levels} from '../js/levels.js'
import {chapters,palette} from '../js/config.js'
import {totals,initial,advance,choices,pair,gapFrames,dead,exposed,locked} from '../js/solver.js'
import {Engine} from '../js/engine.js'
import {queueError,spread,safeStarts} from './quality.mjs'
import {sampleWins,LongestLaneParkBot,LongestOpenParkBot,spam,hits,SmartHumanBot} from './bots.mjs'
import {layout,seeds,optimal} from './bake.mjs'

const seen=new Set(),stats=chapters.map(()=>[])
import {localize} from '../js/i18n.js'
const strings=localize('ru')
assert.equal(levels.length,70)
assert.equal(chapters.length,7)
assert.equal(strings.chapters.length,7)
assert.equal(new Set(strings.names).size,70)
function inventory(e){
 const ammo={}
 for(const g of [...e.s.lanes.flat(),...e.s.park,...e.active,e.reserved,e.overflow].filter(Boolean)){
  assert(Number.isInteger(g.ammo) && g.ammo>0)
  ammo[g.c]=(ammo[g.c]||0)+g.ammo
 }
 assert.deepEqual(ammo,totals(e.s.cells))
}
function links(s){
 const ids=new Map()
 s.lanes.forEach((lane,i)=>lane.forEach((g,j)=>{
  if(g.linkId==null)return
  assert(Number.isInteger(g.linkId) && g.linkId>0)
  if(!ids.has(g.linkId))ids.set(g.linkId,[])
  ids.get(g.linkId).push([i,j,g.uid])
 }))
 for(const ends of ids.values()){
  assert.equal(ends.length,2)
  assert.equal(ends[1][0]-ends[0][0],1)
 }
 return ids
}
function boosters(l){
 const e=new Engine(l),before=links(e.s)
 e.boost('shuffle')
 assert.deepEqual(links(e.s),before)
 assert(e.s.lanes.every(q=>!q[0].hidden))
 inventory(e)
 const target=e.s.lanes.flat().find(g=>g.linkId && !g.lock)
 const id=target.linkId
 e.boost('magnet')
 assert(e.launch(target.uid))
 assert.equal(e.occupancy,1)
 assert.equal(e.active[0].linkId,null)
 before.delete(id)
 assert.deepEqual(links(e.s),before)
 inventory(e)
}
// Explore distinct sequential launches until the last lock opens. advance() prunes
// losing moves, so replay those in the engine to distinguish a trap from overflow.
function checkLockTraps(level){
 const start=initial(level),seen=new Set()
 const threshold=Math.max(...start.lanes.flat().map(g=>g.lock))
 function visit(s,path){
  if(s.removed>=threshold)return
  const key=[s.cells.map(b=>b?.hp||0).join(''),s.lanes.map(q=>q.length),
   s.park.map(g=>g.uid+':'+g.ammo).sort()].join('|')
  if(seen.has(key))return
  seen.add(key)
  const moves=choices(s)
  if(s.park.length<s.capacity)assert(moves.length,'No moves on level '+(level.id+1)+' after '+path)
  for(const g of moves){
   if(g.linkId && pair(s,g)[0]!==g)continue
   const next=advance(s,g.uid)
   if(next){visit(next,[...path,g.uid]);continue}
   const e=new Engine(level)
   e.s=structuredClone(s)
   e.count=e.s.cells.filter(Boolean).length
   assert(e.launch(g.uid))
   e.update(5)
   assert.equal(e.status,'lost')
   assert.equal(e.s.park.length,s.capacity,'Trapped on level '+(level.id+1)+' after '+[...path,g.uid])
  }
 }
 visit(start,[])
 return seen.size
}
let lockStates=0
for(const [id,l] of levels.entries()){
 const {chapter,rows,armor}=l,n=rows.length,cfg=chapters[chapter],num=id+1
 const check=(min,max,value)=>assert(value>=min && value<=max,'level '+num+' out of range '+value)
 assert.equal(l.id,id)
 assert.equal(chapter,Math.floor(id/10))
 check(cfg.min,Math.min(cfg.max,14),n)
 if(num<=2)assert.equal(n,7)
 if(num>=3 && num<=6)check(8,10,n)
 assert(rows.every(r=>r.length===n && [...r].every(c=>c==='.' || palette[c])))
 assert(!seen.has(rows.join('')))
 seen.add(rows.join(''))
 assert.deepEqual(l.queue,layout(l,id*905319+seeds[id]*11981+37),'seed mismatch '+num)
 let s=initial(l)
 assert(spread(s)<=1,'uneven lanes '+num)
 assert(safeStarts(l),'unsafe first move '+num)
 for(const right of [false,true]){
  if(num>=6)assert.equal(LongestLaneParkBot(l,right),'lost','longest '+num)
  if(num>=8)assert.equal(LongestOpenParkBot(l,right),'lost','open longest '+num)
 }
 if(num>=40 && num<=55)check(15,45,sampleWins(l))
 const colors=Object.keys(totals(s.cells)),guns=s.lanes.flat()
 check(...cfg.colors,colors.length)
 if(num===1)assert.equal(colors.length,3)
 assert.equal(s.lanes.length,cfg.lanes)
 const hidden=guns.filter(g=>g.hidden).length
 if(num<7)assert.equal(hidden,0)
 else if(num<=10)check(1,2,hidden)
 else if(num<=20)check(2,4,hidden)
 else check(1,6,hidden)
 if(num>=13)assert(s.lanes.every(q=>q.slice(0,3).every(g=>!g.hidden)),'masked opening '+num)
 assert(s.lanes.every(q=>q.length && !q[0].hidden))
 assert.equal(armor.length>0,num>=16)
 assert.equal(new Set(armor).size,armor.length)
 assert(armor.every(i=>s.cells[i]?.hp===2))
 const pairs=links(s).size
 if(num<41)assert.equal(pairs,0)
 else {check(1,2,pairs);boosters(l)}
 assert.equal(guns.some(g=>g.lock>0),num>=26)
 lockStates+=checkLockTraps(l)
 assert.equal(queueError(l),null,'queue quality '+num)
 if(num===2)assert(s.lanes.some(q=>hits(s,q[0])===0))
 if(num===8)assert(s.lanes.some(q=>q[0].c==='G'))
 const e=new Engine(l)
 assert.equal(e.limit,chapter<3?3:4)
 assert.equal(s.capacity,4)
 for(const g of guns.filter(g=>g.lock))assert(!e.launch(g.uid))
 inventory(e)
 const proof=optimal(l)
 assert(proof?.path.length,'unsolved '+num)
 let peak=0,launches=0
 const parked=state=>state.park.map(g=>[g.uid,g.ammo])
 const queues=state=>state.lanes.map(q=>q.map(g=>[g.uid,g.hidden,g.linkId]))
 for(const uid of proof.path){
  const open=exposed(s)
  for(const g of s.park)assert.equal(open.has(g.c),hits(s,g)>0,'live mismatch on level '+num)
  const g=choices(s).find(g=>g.uid===uid)
  assert(g)
  const group=pair(s,g)
  launches+=group.length
  s=advance(s,uid)
  assert(s)
  assert(e.launch(uid))
  assert(!e.ready)
  if(group.length===2){
   assert.equal(e.reserved.uid,group[1].uid)
   assert.equal(e.occupancy,2)
   inventory(e)
   e.update((gapFrames-1)/60)
   assert(e.reserved && !e.ready)
   e.update(1/60)
   assert(!e.reserved && e.active.at(-1).uid===group[1].uid)
   inventory(e)
  }
  for(let j=0;j<300 && e.status==='play' && (e.occupancy || !e.ready);j++)e.update(1/60)
  assert.equal(e.occupancy,0)
  assert.equal(e.s.capacity,4)
  assert.equal(e.s.removed,s.removed)
  assert.deepEqual(e.s.cells,s.cells)
  assert.deepEqual(parked(e.s),parked(s))
  assert.deepEqual(queues(e.s),queues(s))
  assert(e.s.park.every(g=>!g.linkId))
  inventory(e)
  peak=Math.max(peak,e.s.park.length)
 }
 assert.equal(e.status,'win')
 assert.equal(peak,proof.peak)
 const human=SmartHumanBot(l)
 assert(['win','lost'].includes(human.status),'human stalled '+num)
 const results=[0,1,2].map(mode=>spam(l,mode))
 const bots=results.map(r=>r.status)
 assert(bots.every(v=>v==='lost' || v==='win'),'stall on '+num)
 if(num===2)assert(results.some(r=>r.status==='lost' || r.misses>0))
 const moves=proof.path.length
 if(num<=55)check(0,3,peak)
 if(num===1){check(0,1,peak);check(6,9,moves)}
 else if(num===2)assert.equal(peak,1)
 else if(num<=10)check(num<=6?1:2,2,peak)
 else if(num<=30)check(2,num<=14?2:3,peak)
 else{
  check(num>=51 || num%5===0?3:2,4,peak)
  if(num===65 || num===70)assert.equal(peak,4)
  check(26,48,moves)
  check(26,48,launches)
 }
 if(num<=7 || num===11 || num===12)assert.equal(human.status,'win')
 if([30,40,50,60,65,70].includes(num))check(3,4,peak)
 if(num>=25)assert(bots.every(v=>v==='lost'),'spam win on '+num)
 stats[chapter].push({n,moves,peak,bots,human:human.status==='win',hidden})
 console.log(num,'PASS',moves,peak,human.status,bots.join('/'),'hidden',hidden)
}
console.log(lockStates,'distinct states before final unlock PASS')
// Balanced lanes make exhausting one side a different strategy from
// following the longest lane. Keep a separate bound on conveyor spam.
const tested=stats.flat().slice(5)
for(let m=0;m<3;m++){
 const wins=tested.filter(r=>r.bots[m]==='win').length
 assert(wins/tested.length<=.15,'spam wins '+wins)
}
let previous=0
for(const [i,data] of stats.entries()){
 assert.equal(data.length,10)
 const values=k=>data.map(x=>x[k])
 const avg=k=>values(k).reduce((a,b)=>a+b)/10
 const range=k=>[Math.min(...values(k)),avg(k),Math.max(...values(k))].join('/')
 const rates=[0,1,2].map(m=>10*data.filter(x=>x.bots[m]==='win').length)
 const human=10*data.filter(x=>x.human).length
 const peak=avg('peak')
 assert(human>=[80,50,40,30,20,10,10][i] && human<=[100,80,70,60,50,40,40][i], 'SmartHumanBot chapter '+(i+1))
 // Chapters 4 and 5 share the three-slot ceiling.
 assert(i===4?peak>=previous:peak>previous)
 previous=peak
 assert(peak>=[1.6,2.2,2.4,2.7,2.8,3,3.4][i] && peak<=[1.8,2.6,2.9,3.2,3.3,3.5,3.7][i])
 console.log('Chapter',i+1,'belt',i<3?3:4,'grid',Math.min(...values('n'))+'-'+Math.max(...values('n')),'moves',range('moves'),'park',range('peak'),'human %',human,'spam %',rates.join('/'))
}
// A partially buried pair, a lock and insufficient free space all reject atomically.
for(const reason of ['deep','lock','space','left','right']){
 const level={...levels[40],queue:['W1~1',reason==='deep'?'B1 W1~1':reason==='lock'?'W1@1~1':'W1~1','B1 B1 B1','R3']}
 const e=new Engine(level)
 if(reason==='space')for(let j=0;j<3;j++){
  assert(e.launch(e.s.lanes[2][0].uid))
  e.update(gapFrames/60)
 }
 const before=JSON.stringify(e.s)
 const ok=e.launch(e.s.lanes[reason==='right'?1:0][0].uid)
 if(reason==='left' || reason==='right'){
  assert(ok && e.active[0].uid===0 && e.reserved.uid===1)
  assert(!e.launch(e.s.lanes[3][0].uid))
 }else{
  assert(!ok && !e.reserved)
  assert.equal(JSON.stringify(e.s),before)
 }
}
// Exercise a real overflow at each capacity with simultaneous blocked guns.
for(const [id,indices] of [[8,[0,0,0,0,2]],[8,[0,0,0,0,2,2]]]){
 const e=new Engine(levels[id])
 const expanded=indices.length===6
 if(expanded)e.boost('extra')
 for(const [i,lane] of indices.entries()){
  for(let f=0;f<250 && (!e.ready || i===3 && e.active.length);f++)e.update(1/60)
  assert(e.launch(e.s.lanes[lane][0].uid))
 }
 for(let f=0;f<300;f++)e.update(1/60)
 assert.equal(e.status,'lost')
 inventory(e)
 const overflow=e.overflow.uid,edge=[e.s.park.at(0),e.s.park.at(-1)]
 e.rescue()
 e.update(1/60)
 assert.equal(e.status,'play')
 assert.equal(e.s.capacity,5)
 assert.equal(e.s.park.at(-1).uid,overflow)
 if(expanded)assert(edge.every(g=>e.s.lanes.some(q=>q[0]?.uid===g.uid)))
 inventory(e)
}
// Reproduce both 3/4 positions on the original train. @12 and @19 show
// 2 and 9 with a live cracked yellow tile, then 1 and 8 with no targets.
{
 const level={...levels[41],queue:["G6 B3 G4 R4~2 K3 K4 ?W5 K4 ?K4 R3 K3","R5@12 W4 K4~2 K4 ?K3 W3 R4 ?K3 K3 R3 ?K3 W3","G3 B4~1 G4@19 G4 W3 R4 K3 K3 W4 K4 ?K4","Y5~1"]}
 const events=[],e=new Engine(level,name=>events.push(name)),s=e.s
 for(const uid of [0,0,1,2,2,23,24]){
  assert(e.launch(uid))
  e.update(5)
 }
 assert.equal(s.removed,10)
 assert.equal(s.park.length,3)
 assert(s.cells[110].armor && s.cells[110].hp===1)
 assert.deepEqual(s.lanes.flat().filter(g=>locked(s,g)).map(g=>g.lock-s.removed),[2,9])
 assert(!pair(s,s.lanes[0][0]))
 assert.deepEqual(choices(s).map(g=>g.uid),[34])
 assert(!dead(s) && !e.launch(1) && !e.launch(24))
 assert(e.launch(34))
 e.update(5)
 assert.equal(s.removed,11)
 assert.equal(s.park.length,3)
 assert.deepEqual(s.park.map(g=>g.c+g.ammo),['B3','B4','Y2'])
 assert(!s.cells[110] && s.park.every(g=>!hits(s,g)))
 assert.deepEqual(choices(s),[])
 assert(dead(s) && dead({...s,grace:true}))
 assert.equal(e.status,'lost')
 assert.equal(events.filter(n=>n==='lost').length,1)
 inventory(e)
 assert(e.canRescue)
 e.rescue()
 e.update(1)
 assert(e.magnet && e.status==='play' && !e.launch(11))
 assert(e.launch(3))
 inventory(e)
}
// With every head locked, a magnet is useful only if it can actually select a gun.
{
 const e=new Engine({...levels[41],rows:['RRRRR','R...R','RBBBR','R...R','RRRRR'],armor:[],
  queue:['B1 R4@2','B1 R4@9','B1 R4@2','R4@9']})
 for(const uid of [0,2,4]){
  assert(e.launch(uid))
  e.update(5)
 }
 inventory(e)
 assert.equal(e.s.park.length,3)
 assert.equal(e.status,'lost')
 assert(!e.canRescue)
 e.rescue()
 assert.equal(e.s.capacity,4)
 assert.equal(e.status,'lost')
}
// The first gun cracks armour and bursts before its reserved partner launches.
{
 const events=[],level={...levels[41],rows:['RB','..'],armor:[0],queue:['R1~1','R1~1','B1@1']}
 const e=new Engine(level,name=>events.push(name)),s=e.s,next=advance(s,0)
 assert(e.launch(1))
 e.update(1/60)
 assert(e.active.length && dead(s) && e.status==='play')
 assert.equal(e.target(e.active[0]),0)
 assert(exposed(s).has('R'))
 e.update((gapFrames-2)/60)
 assert(!e.active.length && e.reserved && dead(s))
 assert.equal(e.status,'play')
 assert.equal(s.removed,0)
 assert(locked(s,s.lanes[2][0]) && exposed(s).has('R'))
 e.update(5)
 assert.deepEqual(events.filter(n=>['crack','pop','unlock'].includes(n)),['crack','unlock','pop'])
 assert.equal(s.removed,1)
 assert.equal(s.removed,next.removed)
 assert(!dead(s) && e.launch(2))
 e.update(5)
 assert.equal(e.status,'win')
}
console.log('70/70 PASS')
