import {slots} from './config.js'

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
export function fire(board,g,step){
 const i=ray(board,step), b=board.cells[i]
 if(!b || b.c!==g.c || !g.ammo)return -1
 g.ammo--
 board.cells[i]=b.hp===1?null:{...b,hp:1}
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
  const [,mask,c,a,lock]=token.match(/^(\??)([A-Z])(\d+)(?:@(\d+))?$/)
  return {uid:uid++,hidden:!!mask,c,ammo:Number(a),lock:Number(lock||0)}
 }))
 return {...board,lanes,park:[],capacity:slots,removed:0}
}
export const locked=(s,g)=>g.lock>s.removed
export function dead(s){
 if(s.grace || s.park.length<s.capacity)return false
 const open=exposed(s)
 return !s.park.some(g=>open.has(g.c))
}
export function choices(s){
 return [...s.park,...s.lanes.map(q=>q[0]).filter(g=>g && !locked(s,g))]
}
export function advance(s,uid){
 const park=s.park.filter(g=>g.uid!==uid)
 const gun=choices(s).find(g=>g.uid===uid)
 if(!gun)return null
 const lanes=s.lanes.map(q=>q[0]?.uid===uid?q.slice(1):q)
 const next={...s,grace:false,cells:s.cells.slice(),lanes,park}
 const g={...gun}
 lap(next,g)
 next.removed+=s.cells.reduce((n,b,i)=>n+(b && !next.cells[i]?1:0),0)
 if(g.ammo)park.push(g)
 if(park.length>s.capacity || dead(next))return null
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
   const next=advance(state,g.uid)
   if(!next || next.park.length>maxPeak)continue
   const used=g.ammo-(next.park.find(p=>p.uid===g.uid)?.ammo||0)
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