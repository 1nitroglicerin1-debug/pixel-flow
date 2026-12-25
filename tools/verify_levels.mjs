import assert from 'node:assert/strict'
import {levels} from '../js/levels.js'
import {chapters,palette} from '../js/config.js'
import {totals,exposed,initial,advance,choices} from '../js/solver.js'
import {Engine} from '../js/engine.js'
import {spam,liveStart,SmartHumanBot} from './bots.mjs'
import {optimal} from './bake.mjs'

const seen=new Set(),stats=chapters.map(()=>[])
assert.equal(levels.length,40)
function inventory(e){
 const ammo={}
 for(const g of [...e.s.lanes.flat(),...e.s.park,...e.active,e.overflow].filter(Boolean)){
  assert(Number.isInteger(g.ammo) && g.ammo>0)
  ammo[g.c]=(ammo[g.c]||0)+g.ammo
 }
 assert.deepEqual(ammo,totals(e.s.cells))
}
for(const [id,l] of levels.entries()){
 const {chapter,rows,armor}=l,n=rows.length,cfg=chapters[chapter]
 assert.equal(l.id,id)
 assert.equal(chapter,Math.floor(id/10))
 assert(n>=cfg.min && n<=cfg.max && (id>=5 || n===7))
 assert(rows.every(r=>r.length===n && [...r].every(c=>c==='.' || palette[c])))
 assert(!seen.has(rows.join('')))
 seen.add(rows.join(''))
 let s=initial(l)
 const colors=Object.keys(totals(s.cells))
 assert(colors.length>=cfg.colors[0] && colors.length<=cfg.colors[1])
 if(id>=5)assert(colors.length>exposed(s).size)
 assert.equal(s.lanes.length,cfg.lanes)
 assert.equal(s.lanes.flat().some(g=>g.hidden),chapter>=1)
 assert(s.lanes.every(q=>!q[0]?.hidden))
 assert.equal(armor.length>0,chapter>=2)
 assert(armor.every(i=>s.cells[i]?.hp===2))
 const e=new Engine(l)
 assert.equal(e.limit,chapter<2?3:4)
 assert.equal(s.capacity,4)
 assert.equal(s.lanes.flat().some(g=>g.lock>0),chapter===3)
 for(const g of s.lanes.flat().filter(g=>g.lock))assert(!e.launch(g.uid))
 inventory(e)
 const initialState=s
 const proof=optimal(l)
 const path=proof?.path
 assert(path?.length,'unsolved '+(id+1))
 let peak=0
 for(const uid of path){
  assert(choices(s).some(g=>g.uid===uid))
  s=advance(s,uid)
  assert(s)
  assert(e.launch(uid))
  assert(!e.ready)
  for(let j=0;j<300 && e.status==='play' && (e.active.length || !e.ready);j++)e.update(1/60)
  assert.equal(e.active.length,0)
  assert.equal(e.s.capacity,4)
  assert.equal(e.s.removed,s.removed)
  assert.deepEqual(e.s.cells,s.cells)
  assert.deepEqual(e.s.park.map(g=>[g.uid,g.ammo]),s.park.map(g=>[g.uid,g.ammo]))
  inventory(e)
  peak=Math.max(peak,e.s.park.length)
 }
 assert.equal(e.status,'win')
 assert.equal(peak,proof.peak)
 const num=id+1
 const hidden=initialState.lanes.flat().filter(g=>g.hidden).length
 const live=liveStart(initialState)
 if(num!==35 && num!==40)assert(live,'no live start '+num)
 if(num===8)assert(initialState.lanes.some(q=>q[0].c==='G'))
 const human=SmartHumanBot(l)
 assert(['win','lost'].includes(human.status),'human stalled '+num)
 const bots=[0,1,2].map(mode=>spam(l,mode).status)
 assert(bots.every(v=>v==='lost' || v==='win'),'stall on '+num)
 const moves=path.length
 const check=(min,max,value=peak)=>assert(value>=min && value<=max,'level '+num+' out of range '+value)
 if(num<=4)check(0,1)
 else if(num<=9)check(1,2)
 else if(num===10)check(2,2)
 else if(num<=20){
  if(num<=13)check(2,3,hidden)
  else if(num<=17)check(3,5,hidden)
  else check(4,6,hidden)
  if(num<=14)check(1,2)
  else check(2,3)
 }else if(num<=30)check(2,3)
 else{
  if(num%5===0)check(3,4)
  else check(2,3)
  check(26,48,moves)
 }
 if(num<=14)assert.equal(human.status,'win')
 stats[chapter].push({n,moves,peak,bots,human:human.status==='win',hidden})
 console.log(num,'PASS',moves,peak,human.status,bots.join('/'),'hidden',hidden)
}
for(const j of [7,8]){
 assert(stats[0][j].peak<=stats[0][9].peak)
 assert(stats[0][j].moves<=stats[0][9].moves)
}
assert(stats[0].slice(5).filter(r=>r.bots[0]==='lost').length>=3)
let previous=0,previousMoves=0
for(const [i,data] of stats.entries()){
 const values=k=>data.map(x=>x[k])
 const avg=k=>values(k).reduce((a,b)=>a+b)/10
 const range=k=>[Math.min(...values(k)),avg(k),Math.max(...values(k))].join('/')
 const rates=[0,1,2].map(m=>10*data.filter(x=>x.bots[m]==='win').length)
 const human=10*data.filter(x=>x.human).length
 const peak=avg('peak')
 assert(human>=[100,90,80,60][i])
 assert(i===3?peak>=previous:peak>previous)
 assert(avg('moves')>previousMoves)
 previous=peak;previousMoves=avg('moves')
 if(i===1){
  assert(peak>=1.9 && peak<=2.5)
  assert(rates.reduce((a,b)=>a+b)<=60)
 }
 if(i===2)assert(peak>=2.4 && peak<=2.9)
 if(i===3)assert(peak>=2.8 && peak<=3.3)
 assert(rates.every(r=>r<=[100,30,20,10][i]))
 console.log('Chapter',i+1,'moves',range('moves'),'park',range('peak'),'human %',human,'spam %',rates.join('/'))
}
// Exercise a real overflow at each capacity with simultaneous blocked guns.
for(const [id,indices] of [[9,[0,0,0,0,2]],[9,[0,0,0,0,2,2]]]){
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
console.log('40/40 PASS')