import assert from 'node:assert/strict'
import {optimal} from './bake.mjs'
import {recipes} from '../js/recipes.js'
import {generateWave,fallbackWave,buildWave} from '../js/endless.js'
import {Engine} from '../js/engine.js'
import {initial,solve,advance,totals,exposed} from '../js/solver.js'
import {palette} from '../js/config.js'
import {queueError,spread,safeStarts} from './quality.mjs'
import {SmartHumanBot,spam,LongestLaneParkBot,LongestOpenParkBot} from './bots.mjs'

const between=(n,min,max)=>assert(n>=min && n<=max,`${n} outside [${min}, ${max}]`)
function inventory(e){
 const ammo={}
 for(const g of [...e.s.lanes.flat(),...e.s.park,...e.active,e.reserved].filter(Boolean)){
  assert(Number.isInteger(g.ammo) && g.ammo>0)
  ammo[g.c]=(ammo[g.c]??0)+g.ammo
 }
 assert(!e.overflow)
 assert.deepEqual(ammo,totals(e.s.cells))
}
function verify(level,w){
 const {rows,armor,wave,kind}=level
 assert.equal(wave,w)
 between(kind,0,5)
 const n=rows.length
 const size=w<4?10:w<=8?11:w<=15?12:w<=30?13:14
 between(n,size,w>=31?14:size+1)
 for(const row of rows){
  assert.equal(row.length,n)
  assert.equal(row,[...row].reverse().join(''))
  assert([...row].every(c=>c==='.' || palette[c]))
 }
 let s=initial(level)
 assert(spread(s)<=1)
 assert(safeStarts(level),'unsafe first move wave '+w)
 if(w>=4)assert.equal(LongestLaneParkBot(level),'lost')
 if(w>=9)assert.equal(LongestOpenParkBot(level),'lost')
 const count=Object.keys(totals(s.cells)).length
 between(count,w<=8?4:w<=30?5:6,w<=3?4:w<=15?5:6)
 assert(count>exposed(s).size)
 assert.equal(queueError(level),null,'queue quality wave '+w)
 const guns=s.lanes.flat(),masked=guns.filter(g=>g.hidden).length
 between(masked,1,w<=3?2:6)
 assert(s.lanes.every(q=>q.length && !q[0].hidden))
 assert.equal(armor.length>0,w>=4)
 assert.equal(armor.length,new Set(armor).size)
 for(const i of armor){
  assert.equal(s.cells[i]?.hp,2)
  assert(armor.includes(i+n-1-2*(i%n)))
 }
 assert.equal(guns.some(g=>g.lock>0),w>=9)
 const links=new Set(guns.map(g=>g.linkId).filter(Boolean))
 assert.equal(links.size>0,w>=10)
 if(w>=31)between(links.size,2,3)
 for(const id of links){
  const indices=s.lanes.flatMap((q,i)=>q.filter(g=>g.linkId===id).map(()=>i))
  assert.equal(indices.length,2)
  assert.equal(indices[1]-indices[0],1)
 }
 let launches=0,peak=0
 const e=new Engine(level,event=>{if(event==='launch')launches++})
 assert.equal(e.limit,w<12?3:4)
 inventory(e)
 const proof=optimal(level)
 const path=proof?.path
 assert(solve(s,100))
 assert(path?.length,'wave '+w+' unsolved')
 const parking=state=>state.park.map(g=>[g.uid,g.ammo])
 for(const uid of path){
  assert(e.launch(uid))
  inventory(e)
  s=advance(s,uid)
  assert(s)
  for(let f=0;f<300 && e.status==='play' && (e.occupancy || !e.ready);f++)e.update(1/60)
  assert.equal(e.occupancy,0)
  assert.equal(e.s.capacity,4)
  assert.deepEqual(e.s.cells,s.cells)
  assert.deepEqual(parking(e.s),parking(s))
  inventory(e)
  peak=Math.max(peak,e.s.park.length)
 }
 assert.equal(e.status,'win')
 between(launches,20,44)
 assert.equal(peak,proof.peak)
 between(peak,w>=31?3:0,w<31?3:4)
 return {moves:path.length,launches,peak}
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
const range=a=>[Math.min(...a),mean(a),Math.max(...a)].map(x=>+x.toFixed(3)).join('/')
function report(rows){
 const rate=(group,key)=>100*group.filter(r=>r[key]).length/group.length
 const tested=rows.filter(r=>r.wave>=3)
 const bots=['A','B','C'].map(key=>rate(tested,key))
 assert.deepEqual(bots,[0,0,0])
 const ms=rows.map(r=>r.ms)
 assert(mean(ms)<10 && Math.max(...ms)<50)
 const stats=k=>range(rows.map(r=>r[k]))
 console.log('waves',Math.min(...rows.map(r=>r.wave)),Math.max(...rows.map(r=>r.wave)),
  'ms',stats('ms'),'moves',stats('moves'),'launches',stats('launches'),'peak',stats('peak'),
  'human %',rate(rows,'human').toFixed(2),'A/B/C % (from 3)',bots.join('/'))
 return rate(rows,'human')
}
const all=[]
for(const seed of [0x1234abcd,0x76543210]){
 const rows=[],art=new Set(),kinds=new Set()
 for(let w=1;w<=50;w++){
  const t=performance.now(),l=generateWave(seed,w),ms=performance.now()-t
  assert.deepEqual(l,generateWave(seed,w))
  art.add(l.rows.join(''))
  kinds.add(l.kind)
  const result=verify(l,w)
  const bot=b=>{
   assert(['win','lost'].includes(b.status))
   return b.status==='win'
  }
  const [A,B,C]=[0,1,2].map(m=>bot(spam(l,m)))
  const human=bot(SmartHumanBot(l))
  rows.push({wave:w,ms,...result,human,A,B,C})
 }
 assert.equal(kinds.size,6)
 console.log('seed',seed,'50/50 PASS, distinct art',art.size)
 report(rows)
 all.push(...rows)
}
for(const [lo,hi,min,max] of [[1,5,70,100],[6,15,35,75],[16,30,10,50],[31,50,0,35]]){
 const group=all.filter(r=>r.wave>=lo && r.wave<=hi)
 assert.equal(group.length,(hi-lo+1)*2)
 between(report(group),min,max)
}
report(all)
console.log('50/50 PASS x 2 seeds')
// Check every recipe, including reserves, with both belt limits at wave 12.
let checked=0
for(const w of [1,4,9,10,12,16,31]){
 for(const [kind,buckets] of recipes[w===12?10:w].entries()){
  for(const [hard,seeds] of buckets.entries()){
   if(w===1 && hard)continue
   assert(seeds.length>=2)
   for(const seed of seeds){
    const l=buildWave(w,kind,seed,0)
    verify(l,w)
    assert.equal(SmartHumanBot(l).status,hard?'lost':'win')
    for(let mode=0;mode<3;mode++)assert.equal(spam(l,mode).status,'lost')
    checked++
   }
  }
 }
 for(let seed=0;seed<6;seed++)verify(fallbackWave(seed,w),w)
}
console.log(checked,'recipe and belt combinations PASS')
