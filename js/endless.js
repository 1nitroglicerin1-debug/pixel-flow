import {recipes} from './recipes.js'
import {field,totals,fire,steps,exposed,ray} from './solver.js'
import {flags} from './config.js'

export const endlessOpen=progress=>flags.UNLOCK_ALL_FOR_TESTING || progress.completed.includes(9)

function random(seed,wave){
 let x=(seed^Math.imul(wave,0x9e3779b9))>>>0
 return n=>{
  x=x+0x6d2b79f5|0
  let v=Math.imul(x^x>>>15,1|x)
  v^=v+Math.imul(v^v>>>7,61|v)
  return Math.floor(((v^v>>>14)>>>0)/4294967296*n)
 }
}

// Each row describes the silhouette from the axis to the outermost tile.
// The coordinates of the ornament are normalized, so odd and even boards
// keep the same proportions. The outer contour follows the shape, not its box.
const profiles=[
 [2,3,4,5,5,6,6,5,5,4,3,2], // medallion
 [2,5,6,6,6,6,5,5,4,3,2,1], // crest
 [6,5,5,6,6,6,6,5,4,4,3,2], // mask
 [1,1,2,2,3,4,6,6,6,4,3,2], // starship
 [2,3,4,5,6,6,5,5,4,3,2,1], // crystal
 [2,2,5,5,6,6,6,6,5,5,2,2]  // flower
]
const themes=['KBYWRG','KRYWOB','KGPWYB','BKWYRG','ROYWBK','PKYWBG','KOBWYG','GKYWRP']
function paint(n,kind,count,colors,variant){
 const axis=(n-1)/2
 const grid=Array.from({length:n},()=>Array(n).fill('.'))
 const shape=(x,y)=>{
  if(y<0 || y>=n || x<0 || x>=n)return false
  const dx=Math.abs(x-axis),dy=Math.abs(y-axis)
  const u=(dx+.01)*12/n,v=(y+.5)*12/n
  if(kind===5){
   const f=variant%2?4:6
   const theta=Math.atan2(dy,dx)
   return Math.hypot(dx,dy)*12/n<5.4+.98*Math.cos(f*theta)*(variant&2?1:-1)
  }
  // Keep the wings broad enough for full magazines on the smallest ship.
  if(kind===3 && n<=11 && v>2 && v<10 && u<4.2)return true
  if(kind===3 && v>9 && u>1.4 && u<2.6)return false
  if(kind===3 && v>4 && v<=9 && u>4.8)return true
  if(kind===1 && v<1)return u<2.1 || u>3.7
  if(kind===2 && v<1.1)return u>3.4-(variant%2)
  const width=profiles[kind][Math.floor(v)]
  const expansion=(variant&1) && v>2 && v<8 ? .45 : 0
  return u<width+expansion
 }
 const detail=(u,v)=>{
  const y=Math.abs(v-6),d=u+y
  const gem=count-1,shine=count>=5?3:2,accent=count===6?4:2
  switch(kind){
   case 0:
    if(d<(variant&2?2.45:1.9))return gem
    if(d<3.1)return count===4?1:shine
    if(u<1 || y<1)return accent
    return 1
   case 1:
    if(u<.95 && v>2 && v<8 || y<.7 && u<2.8)return gem
    if(Math.abs(v-u-(variant&2?4.7:2.2))<.8)return accent
    return u<1.9?shine:1
   case 2:
    if(Math.abs(v+.35*u-(variant&2?6.2:5.6))<.94 && u>1 && u<4.2)return gem
    if(u<1 && v>5.4 && v<8)return shine
    if(v>8.5 && u<2)return 0
    return u<1 || Math.abs(v-u-5.6)<.8?accent:1
   case 3:
    if(u<(variant&2?1.85:1.25) && v>=3 && v<=6.5)return gem
    if(u<1 && v>8.5)return shine
    return Math.abs(v-u-4.1)<1 || u>3?accent:1
   case 4:
    if(y+u*(variant&2?1.15:1.5)<2.9)return gem
    if(v<4.5 && u+v<5.6)return shine
    return u<1.55 || Math.abs(v-u-4.3)<1?accent:1
   case 5:
    if(Math.hypot(u,y)<1.9)return gem
    if(Math.abs(u-y)<.75)return shine
    return u<1.2 || y<1.2?accent:1
  }
 }
 const groups=Array.from({length:count},()=>[])
 for(let y=0;y<n;y++)for(let x=0;x<=axis;x++){
  if(!shape(x,y))continue
  const rim=!shape(x-1,y) || !shape(x+1,y) || !shape(x,y-1) || !shape(x,y+1)
  const u=(axis-x)*12/n,v=(y+.5)*12/n
  const index=rim?0:detail(u,v)
  groups[index].push([x,y])
 }
 // Preserve small inlays when quantizing the motif to a coarser grid.
 for(let i=1;i<count;i++)if(!groups[i].length){
  const largest=groups.slice(1).reduce((a,b)=>a.length>b.length?a:b)
  groups[i].push(largest.pop())
 }
 groups.forEach((group,i)=>{
  for(const [x,y] of group)grid[y][x]=grid[y][n-1-x]=colors[i]
 })
 return grid.map(row=>row.join(''))
}

// A recipe fixes geometry and gun order. Theme substitution is bijective,
// so it preserves hits, locks, simultaneous launches and all solver paths.
const stageOf=wave=>wave<4?1:wave<9?4:wave<10?9:wave<16?10:wave<31?16:31
export function buildWave(wave,kind,seed,theme){
 const stage=stageOf(wave)
 const rnd=random(seed,stage)
 const n=stage===1?10+rnd(2):stage===4?11+rnd(2):stage<=10?12+rnd(2):stage===16?13+rnd(2):14
 const count=stage===1?4:stage===4?4+rnd(2):stage<=10?5:stage===16?5+rnd(2):6
 const colors=themes[theme],rim=colors[0]
 const rows=paint(n,kind,count,colors,rnd(4))
 const armor=[]
 if(stage<9){
  // Reinforce the leading edge symmetrically so the opener doesn't expose
  // all the inlays on small motifs.
  const trial=field({rows,armor:[]})
  const shot={c:rim,ammo:3}
  for(let i=1;i<=n && shot.ammo;i++)fire(trial,shot,i)
  for(let j=1;j<steps(n);j++){
   const k=ray(trial,j)
   if(k<0 || trial.cells[k].c===rim)continue
   const x=k%n,y=Math.floor(k/n),r=[...rows[y]]
   r[x]=r[n-1-x]=rim
   rows[y]=r.join('')
  }
 }
 // Two mirrored inlays on the far edge offer an immediate partial lap.
 const y=rnd(3),x=rows[y].search(/[^.]/),row=[...rows[y]]
 if(x<0)return null
 const bait=colors[1+rnd(count-1)]
 row[x]=row[n-1-x]=bait
 rows[y]=row.join('')
 if(stage>=4){
  const density=stage===4?10:stage<=10?7:stage===16?5:4
  for(let j=2;j<n;j++)for(let i=0;i<n/2;i++){
   if(rows[j][i]==='.' || rows[j][i]===rim || rnd(density))continue
   armor.push(j*n+i)
   if(i!==n-1-i)armor.push(j*n+n-1-i)
  }
  if(!armor.length)return null
 }
 const level={wave,kind,chapter:wave<12?2:3,rows,armor,lanes:4}
 const board=field(level),stock=totals(board.cells)
 if(Object.keys(stock).length!==count)return null
 const guns=[[],[],[],[]]
 // Never leave an unusable remainder. A small accent stays in one magazine.
 const take=(c,size)=>{
  const ammo=stock[c]<size+3?stock[c]:size
  stock[c]-=ammo
  return {c,ammo}
 }
 const front=rnd(4),opener=take(rim,stage<9?3:3+rnd(3))
 guns[front].push(opener)
 for(let i=1,shot={...opener};i<steps(n) && shot.ammo;i++)fire(board,shot,i)
 const lanes=[0,1,2,3].filter(i=>i!==front)
 const edge=lanes.splice(rnd(3),1)[0]
 const probe={c:bait,ammo:stock[bait]}
 for(let i=1;i<steps(n) && probe.ammo;i++)fire(board,probe,i)
 const hits=stock[bait]-probe.ammo
 if(hits<1 || hits>3 || !probe.ammo)return null
 guns[edge].push(take(bait,hits+2+rnd(5)))
 if(stage<9 && rnd(2))for(let i=1,shot={...guns[edge][0]};i<steps(n) && shot.ammo;i++)fire(board,shot,i)
 // Two independent starters stay accessible even when one lane is locked.
 const key=rnd(4)
 const blocked=lanes.splice(key===lanes[0]?1:key===lanes[1]?0:rnd(2),1)[0]
 const open=exposed(board),inner=[]
 for(const c of Object.keys(stock)){
  if(open.has(c))continue
  while(stock[c]>0)inner.push(take(c,3+rnd(stage<9?1:2)))
 }
 const depth=stage===1?1+rnd(2):stage<=10?1+rnd(3):2+rnd(3)
 if(inner.length<depth+2)return null
 const cover=i=>guns[i].push(inner.splice(rnd(inner.length),1)[0])
 for(let j=0;j<depth;j++)cover(key)
 // Leave the second rim magazine below a screen of interior colours.
 const others=[0,1,2,3].filter(i=>i!==key)
 for(let j=0;j<depth+1 && inner.length;j++){
  for(const i of others){
   if(!inner.length)break
   if(i===blocked && stage>=9 && j>0)continue
   if(stage===1 && j>0)continue
   cover(i)
  }
 }
 const chunk=stage===1?4+rnd(2):stage===4?5:stage<=10?6:7
 if(stage>=9)guns[blocked].push({...take(rim,chunk),lock:opener.ammo+4+rnd(3)})
 guns[key].push(take(rim,chunk+1))
 const tail=inner.map(g=>({...g,key:2+rnd(100)/100}))
 for(const c of Object.keys(stock)){
  while(stock[c]>0){
   const size=stage<9 && kind===3 && c!==rim?3:Math.max(3,chunk-1+rnd(3))
   const gun=take(c,size)
   tail.push({...gun,key:(c===rim?0:open.has(c)?1:2)+rnd(stage<9?950:350)/100})
  }
 }
 tail.sort((a,b)=>a.key-b.key)
 const start=guns.map(q=>q.length)
 // On small boards keep some rim shots together, within the same depth
 // budget as every other lane. Split the rest between the remaining lanes.
 if(stage<9){
  const depth=Math.floor((start.reduce((a,b)=>a+b)+tail.length)/guns.length)
  const order=[key,...others]
  while(order.length && tail.length){
   const lane=order.splice(order.length===4?0:rnd(order.length),1)[0]
   while(tail.length && guns[lane].length<depth){
    const i=tail.findIndex(g=>g.c===rim)
    guns[lane].push(tail.splice(i<0?rnd(tail.length):i,1)[0])
   }
  }
 }
 for(const g of tail){
  const shortest=Math.min(...guns.map(q=>q.length))
  const choices=guns.filter(q=>q.length===shortest)
  choices[rnd(choices.length)].push(g)
 }
 if(stage<9 && kind===3){
  // The ship has a small interior. Reserve inlays for all four heads
  // before dealing the remaining rim magazines from the key lane.
  const pool=guns.flatMap((q,i)=>q.slice(i===front || i===edge?1:0))
  const inside=pool.filter(g=>g.c!==rim),outside=pool.filter(g=>g.c===rim)
  const order=[key,...others]
  const second=others[rnd(3)]
  const fill=[key,second,...order.filter(i=>i!==key && i!==second)]
  const depths=guns.map((q,i)=>i===key?2:i===second?2+rnd(2):q.length-1)
  for(const i of fill){
   for(let j=i===front || i===edge?1:0;j<guns[i].length;j++){
    const source=(j<depths[i] || !outside.length) && inside.length?inside:outside
    guns[i][j]=source.splice(rnd(source.length),1)[0]
   }
  }
 }
 const lengths=guns.map(q=>q.length)
 if(Math.max(...lengths)-Math.min(...lengths)>1)return null
 if(stage>=10){
  // Join different depths without crossing the order of previous pairs.
  const link=(i,j,k,id)=>{
   const a=guns[i][j],b=guns[i+1][k]
   if(!a || !b || a.link || b.link || a.lock || b.lock)return false
   a.link=b.link=id
   return true
  }
  const join=rnd(3)
  if(!link(join,start[join]-1+rnd(3),start[join+1]-1+rnd(3),1))return null
  const side=rnd(2)*2
  if(stage===31 || stage===16 && rnd(2)){
   if(!link(side,guns[side].length-1-rnd(3),guns[side+1].length-1-rnd(3),2))return null
   if(stage===31 && rnd(2))link(2-side,guns[2-side].length-1,guns[3-side].length-1,3)
  }
  const lock=guns[lanes[0]][1]
  if(stage>=16 && lock && !lock.link)lock.lock=12+rnd(10)
 }
 // The low 32 bits generate the board and the ordinary deal. An optional
 // high part gives the offline search another order for loose magazines.
 const variant=Math.floor(seed/4294967296)
 if(variant){
  const roll=random(variant,stage)
  const loose=guns.flatMap(q=>q.slice(2)).filter(g=>!g.lock && !g.link)
  if(loose.length<2)return null
  const a=loose.splice(roll(loose.length),1)[0],b=loose[roll(loose.length)]
  if(a.c===b.c && a.ammo===b.ammo)return null
  ;[a.c,b.c]=[b.c,a.c]
  ;[a.ammo,b.ammo]=[b.ammo,a.ammo]
 }
 const deep=guns.flatMap(q=>q.slice(2)).filter(g=>!g.link && !g.lock && g.c!==rim)
 const masks=stage===1?1+rnd(2):stage===4?3:stage<=10?4:6
 for(let i=0;i<Math.min(deep.length,masks);i++){
  const j=i+rnd(deep.length-i)
  ;[deep[i],deep[j]]=[deep[j],deep[i]]
  deep[i].hidden=true
 }
 level.queue=guns.map(q=>q.map(g=>(g.hidden?'?':'')+g.c+g.ammo+(g.lock?'@'+g.lock:'')+(g.link?'~'+g.link:'')).join(' '))
 return level
}

// Shuffle the difficulty mix within each stretch. A run always has breathing
// room, but the placement of the harder puzzles depends on its seed.
function tactical(runSeed,wave){
 if(wave<4)return false
 const [start,size,hard]=wave<6?[4,2,1]:wave<16?[6,10,5]:wave<31?[16,15,11]:[31,20,17]
 const offset=(wave-start)%size
 const rnd=random(runSeed,wave-offset)
 const order=Array.from({length:size},(_,i)=>i<hard)
 for(let i=size-1;i>0;i--){
  const j=rnd(i+1)
  ;[order[i],order[j]]=[order[j],order[i]]
 }
 return order[offset]
}
function select(runSeed,wave,reserve){
 const kind=((runSeed>>>0)%6+(wave-1)%6)%6
 const bucket=recipes[stageOf(wave)][kind][Number(tactical(runSeed,wave))]
 // Reserve one proven recipe for each motif and difficulty. Rotate palettes
 // independently so repeating a motif doesn't repeat its art in the next cycle.
 const cycle=Math.floor((wave-1)/6)
 const theme=(random(runSeed,kind)(themes.length)+cycle*3)%themes.length
 const index=reserve?0:1+(random(runSeed,kind+6)(bucket.length-1)+cycle)%(bucket.length-1)
 return buildWave(wave,kind,bucket[index],theme)
}
export function fallbackWave(runSeed,wave){
 return select(runSeed,wave,true)
}
export function generateWave(runSeed,wave){
 if(!Number.isSafeInteger(wave) || wave<1)throw new RangeError('wave')
 // One procedural build, no solver or rejection loop on the UI thread.
 return select(runSeed,wave,false)??fallbackWave(runSeed,wave)
}
