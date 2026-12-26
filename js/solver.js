import {slots,lapTime,spacing,cooldown} from './config.js'

export function field(level){
 const {rows,armor}=level
 return {n:rows.length,cells:[...rows.join('')].map((c,i)=>c==='.'?null:
  {c,hp:armor.includes(i)?2:1,armor:armor.includes(i)})}
}
export function totals(cells){
 const out={}
 for(const b of cells) if(b) out[b.c]=(out[b.c]||0)+b.hp
 return out
}
export const steps=n=>4*(n+1)
export function ray({n,cells},step){
 const side=Math.floor(step/(n+1)), k=step%(n+1)-1
 if(k<0)return -1
 let i=[n*n-n+k,n*n-1-k*n,n-1-k,k*n][side]
 const d=[-n,-1,n,1][side]
 for(let j=0;j<n;j++,i+=d)if(cells[i])return i
 return -1
}
export function target(board,g,step){
 const i=ray(board,step)
 return g.ammo>0 && board.cells[i]?.c===g.c?i:-1
}
export function fire(board,g,step){
 const i=target(board,g,step)
 if(i<0)return -1
 const b=board.cells[i]
 g.ammo--
 if(b.hp===1){
  board.cells[i]=null
  // Only gameplay states track locks. A crack spends ammo but leaves the cell in place.
  if(board.removed!=null)board.removed++
 }else board.cells[i]={...b,hp:1}
 return i
}
export function exposed(board){
 const colors=new Set()
 for(let j=1;j<steps(board.n);j++){
  const b=board.cells[ray(board,j)]
  if(b)colors.add(b.c)
 }
 return colors
}
function lap(board,g){
 for(let j=1;j<steps(board.n) && g.ammo;j++)fire(board,g,j)
}
export function initial(level){
 const board=field(level)
 let uid=0
 const lanes=level.queue.map(q=>q.split(' ').map(token=>{
  const [,mask,c,a,lock,link]=token.match(/^(\??)([A-Z])(\d+)(?:@(\d+))?(?:~(\d+))?$/)
  return {uid:uid++,hidden:!!mask,c,ammo:Number(a),lock:Number(lock||0),linkId:link?Number(link):null}
 }))
 return {...board,lanes,park:[],capacity:slots,removed:0}
}
export const locked=(s,g)=>g.lock>s.removed
export const lapFrames=Math.round(60*lapTime)
export const gapFrames=Math.ceil(Math.max(cooldown*60,spacing*lapFrames))
// Always fire the left member first, regardless of the half tapped.
export function pair(s,g){
 if(!g.linkId)return [g]
 const both=s.lanes.map(q=>q[0]).filter(p=>p?.linkId===g.linkId)
 return both.length===2 && both.every(p=>!locked(s,p))?both:null
}
function readyHead(s,g){
 return g && !locked(s,g) && pair(s,g)
}
export function choices(s){
 const queue=s.lanes.map(q=>q[0]).filter(g=>readyHead(s,g))
 if(!s.park.length)return queue
 // Пустой запуск с парковки запрещён движком: берём только пушки с открытым цветом.
 const open=exposed(s)
 return [...s.park.filter(g=>open.has(g.c)),...queue]
}
// Разрядится ли группа (одна пушка или сцепленная пара) в ноль ровно за один круг.
// Клетки — объекты {c,hp,armor}, поэтому копируем каждую; s не мутируется.
function burstPreview(s,group){
 const board={n:s.n,cells:s.cells.map(b=>b?{...b}:b)}
 const guns=group.map(g=>({c:g.c,ammo:g.ammo}))
 if(guns.length===1)lap(board,guns[0])
 else doubleLap(board,guns)
 return guns.every(g=>!g.ammo)
}
export function dead(s){
 // Rescue can waive the full-park burst requirement, never the need for a legal move.
 const needsBurst=s.park.length>=s.capacity && !s.grace
 if(!needsBurst && s.lanes.some(q=>readyHead(s,q[0])))return false
 const open=exposed(s)
 if(s.park.some(g=>open.has(g.c)))return false
 if(!needsBurst)return true
 for(const q of s.lanes){
  const g=q[0]
  const group=readyHead(s,g)
  if(!group || group[0]!==g || !group.some(p=>open.has(p.c)))continue
  if(burstPreview(s,group))return false
 }
 return true
}
// Merge ray events in the same order as the engine's fixed ticks.
// On a shared frame the earlier gun fires first.
function doubleLap(board,[a,b]){
 const end=steps(board.n)
 let i=1,j=1
 while(i<end || j<end){
  if(j===end || i<end && Math.ceil(i*lapFrames/end)<=gapFrames+Math.ceil(j*lapFrames/end))fire(board,a,i++)
  else fire(board,b,j++)
 }
}
export function advance(s,uid){
 const park=s.park.filter(g=>g.uid!==uid)
 const gun=choices(s).find(g=>g.uid===uid)
 if(!gun)return null
 const group=pair(s,gun)
 const lanes=s.lanes.map(q=>{
  if(!group.includes(q[0]))return q
  const rest=q.slice(1)
  if(rest.length)rest[0]={...rest[0],hidden:false}
  return rest
 })
 const next={...s,grace:false,cells:s.cells.slice(),lanes,park}
 const guns=group.map(g=>({...g,hidden:false,linkId:null}))
 if(guns.length===1)lap(next,guns[0])
 else doubleLap(next,guns)
 for(const g of guns)if(g.ammo)park.push(g)
 if(park.length>s.capacity || dead(next) && next.cells.some(Boolean))return null
 return next
}
export function solve(s,budget=3000,deadline=Infinity,maxPeak=s.capacity,report={}){
 const seen=new Set()
 function search(state){
  if(!state.cells.some(Boolean))return []
  if(--budget<0 || (deadline!==Infinity && performance.now()>deadline)){
   report.truncated=true
   return null
  }
  if(dead(state))return null
  const key=state.cells.map(b=>b?.hp||0).join('')+'|'+state.lanes.map(q=>q.length).join(',')+'|'+state.park.map(g=>g.uid+':'+g.ammo).sort().join(',')
  if(seen.has(key))return null
  seen.add(key)
  const moves=[]
  for(const g of choices(state)){
   if(g.linkId && pair(state,g)[0]!==g)continue
   const next=advance(state,g.uid)
   if(!next || next.park.length>maxPeak)continue
   const used=pair(state,g).reduce((sum,p)=>sum+p.ammo-(next.park.find(v=>v.uid===p.uid)?.ammo||0),0)
   if(!used && next.park.length===state.park.length)continue
   moves.push({next,id:g.uid,score:used-10*next.park.length})
  }
  for(const m of moves.sort((a,b)=>b.score-a.score)){
   const path=search(m.next)
   if(path)return [m.id,...path]
   if(budget<0 || (deadline!==Infinity && performance.now()>deadline))break
  }
  return null
 }
 return search(s)
}
