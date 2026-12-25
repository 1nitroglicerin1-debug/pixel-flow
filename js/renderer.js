import {palette} from './config.js'
export let ctx
export const ink='#0b101d'
export function box(x,y,w,h,r,fill,line,width=1){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r)
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(line){ctx.lineWidth=width;ctx.strokeStyle=line;ctx.stroke()}
}
export function gradient(y,h,...colors){
 const g=ctx.createLinearGradient(0,y,0,y+h)
 colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
 return g
}
export function poly(points,fill,line,w=1){
 ctx.beginPath()
 for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
 if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
 if(line){ctx.lineWidth=w;ctx.strokeStyle=line;ctx.stroke()}
}
export function label(str,x,y,size,color='#fff',stroke=0,align='center',border=ink,maxWidth=Infinity){
 ctx.font='700 '+size+'px "Segoe UI",Arial,sans-serif'
 if(Number.isFinite(maxWidth)){
  const width=ctx.measureText(str).width
  if(width>maxWidth)ctx.font='700 '+size*maxWidth/width+'px "Segoe UI",Arial,sans-serif'
 }
 ctx.textBaseline='middle';ctx.textAlign=align
 if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=border;ctx.strokeText(str,x,y+size*.04)}
 ctx.fillStyle=color;ctx.fillText(str,x,y+size*.04)
}
export function local(x,y,s,fn,angle=0){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.rotate(angle);fn();ctx.restore()
}
const shades=new Map()
function shade(c,a){
 const k=c+a
 if(!shades.has(k))shades.set(k,'rgb('+[1,3,5].map(i=>{
  const v=parseInt(c.slice(i,i+2),16)
  return Math.round(v+(a>0?255-v:v)*a)
 }).join(',')+')')
 return shades.get(k)
}
export function cube(x,y,s,c,armor=0){
 local(x,y,s/100,()=>{
  // The foot, bevel and top face are independently lit.
  box(-48,-38,98,90,15,'#070a12aa')
  box(-47,-43,94,92,14,shade(c,-.47))
  box(-47,-45,94,89,13,gradient(-45,89,c,shade(c,-.32)))
  box(-47,-49,94,84,13,gradient(-49,84,shade(c,.52),shade(c,.1),shade(c,-.2)))
  box(-42,-43,84,73,10,gradient(-43,73,shade(c,.21),c,shade(c,-.06)))
  poly([-39,-19,-39,-32,-33,-39,-12,-39],null,'#ffffff51',4)
  if(armor){
   box(-41,-43,82,79,12,null,'#111728cc',11)
   box(-41,-43,82,79,12,null,gradient(-43,79,'#ffffff','#b6c8db','#7c92b1','#e6f4ff'),8)
   for(const a of [-36,26])for(const b of [-37,20]){
    box(a,b,10,11,5,'#435269')
    box(a+1,b,8,7,4,'#eaf6ff')
   }
   if(armor===1){
    const crack=[14,-43,-10,-9,7,-4,-16,34]
    poly(crack,null,'white',14)
    poly(crack,null,ink,8)
    poly([-4,-10,-21,-14,-32,-5],null,ink,5)
   }
  }
 })
}
export function lock(x,y,s){
 local(x,y,s/40,()=>{
  box(-10,-17,20,25,10,null,ink,10)
  box(-10,-17,20,25,10,null,'#fff1c4',5)
  box(-16,-5,32,23,5,'#ffb626',ink,3)
  box(-13,-3,26,4,2,'#ffea82')
  box(-3,4,6,9,3,ink)
 })
}
export function video(x,y,s){
 local(x,y,s/28,()=>{
  box(-14,-10,28,20,6,'#141b29','#a9bdd3',1.8)
  poly([-4,-6,6,0,-4,6],'#fff')
 })
}
export function gun(x,y,size,g,angle=0){
 const c=g.hidden?'#465264':palette[g.c],kick=g.recoil||0
 const white=!g.hidden && g.c==='W',indigo=!g.hidden && g.c==='K'
 local(x,y,size/100,()=>{
  box(-48,-30,96,81,20,'#060915a6')
  local(0,0,1,()=>{
   for(const a of [-49,28]){
    box(a,-26,21,68,8,'#1d2635',ink,4)
    for(let i=0;i<4;i++)box(a+3,-22+16*i,15,10,3,'#59677b')
   }
   const d=kick*17
   box(-16,-62+d,32,49,6,'#465369',ink,5)
   box(-10,-52+d,20,25,4,shade(c,-.18))
   box(-22,-71+d,44,24,7,c,indigo?'#c2d5ff':ink,indigo?3:5)
   box(-16,-67+d,32,10,4,ink)
   box(-13,-55+d,26,4,2,'#ffffff91')
  },angle)
  local(-Math.sin(angle)*kick*8,Math.cos(angle)*kick*8,1-kick*.045,()=>{
   box(-41,-36,82,80,22,shade(c,-.47),ink,5)
   if(g.hidden){
    box(-41,-39,82,78,19,'#384252','#94a4b9',3)
    ctx.save()
    ctx.clip()
    for(let i=-80;i<=80;i+=16)poly([i,40,i+70,-40],null,'#566376',7)
    ctx.restore()
    poly([-26,-25,26,-25,26,17,0,33,-26,17],'#1b2432','#acbbce',3)
    label('?',0,-1,48,'#fff7cd')
    return
   }
   box(-41,-39,82,75,21,gradient(-39,75,shade(c,.48),c,shade(c,-.1)),indigo?'#cbdbff':null,4)
   poly([-33,-12,-32,-23,-24,-31,-10,-31],null,'#ffffff92',4)
   box(-29,-22,58,51,16,white?'#fffef7':shade(c,-.59),white?'#b4b6bc':'#ffffff4a',2)
   label(g.ammo,0,1,g.ammo>=10?36:43,white?'#20283a':'#fff',white?0:4)
  })
 })
}
function scenery(w,h){
 const wide=w/h>=1.26
 const cx=w*.5,cy=h*(wide?.52:.39)
 const light=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.hypot(w,h)*.59)
 light.addColorStop(0,'#394762')
 light.addColorStop(.38,'#202a40')
 light.addColorStop(.75,'#131929')
 light.addColorStop(1,'#0a0e19')
 box(0,0,w,h,0,light)
 const fill=ctx.createRadialGradient(w*.2,0,0,w*.2,0,w*.68)
 fill.addColorStop(0,'#747aa11a')
 fill.addColorStop(1,'#393e5700')
 box(0,0,w,h,0,fill)
}
export class Renderer{
 constructor(canvas){
  this.canvas=canvas
  ctx=canvas.getContext('2d',{alpha:false})
  this.fx=[]
 }
 resize(){
  const c=this.canvas,d=Math.min(devicePixelRatio,3)
  const {width:w,height:h}=c.getBoundingClientRect()
  if(!w || !h || (w===this.w && h===this.h && d===this.dpr))return
  this.w=w;this.h=h;this.dpr=d
  c.width=Math.round(w*d);c.height=Math.round(h*d)
  ctx.setTransform(c.width/w,0,0,c.height/h,0,0)
  ctx.lineJoin=ctx.lineCap='round'
  scenery(this.w,this.h)
  this.bg=document.createElement('canvas')
  this.bg.width=c.width;this.bg.height=c.height
  this.bg.getContext('2d').drawImage(c,0,0)
 }
 begin(dt){
  ctx.drawImage(this.bg,0,0,this.w,this.h)
  this.fx=this.fx.filter(f=>(f.age+=dt)<(f.type==='win'?1.65:.46))
 }
 effect(type,data){
  if(['win','launch','miss','blocked','pop','crack','burst'].includes(type))this.fx.push({type,...data,age:0,first:true})
 }
 slotOffset(i,uid){
  const f=this.fx.findLast(v=>v.type==='miss' && v.slot===i && v.uid===uid)
  return f?Math.sin(f.age*86)*4.5*(1-f.age/.46)**2:0
 }
 slotFlash(i,uid,x,y,a){
  const f=this.fx.findLast(v=>v.type==='miss' && v.slot===i && v.uid===uid)
  if(!f)return
  ctx.save()
  ctx.globalAlpha=1-f.age/.46
  ctx.shadowColor='#ff4929';ctx.shadowBlur=10
  box(x-a/2,y-a/2,a,a,10,'#ff541972','#ff6323',5)
  box(x-a/2+2,y-a/2+2,a-4,a-4,9,null,'#ffe774',2)
  ctx.restore()
 }
 linkPulse(id){
  return id && this.fx.findLast(f=>f.type==='blocked' && f.linkId===id)
 }
 links(points){
  for(const [id,[a,b]] of points){
   if(!b || !a.visible && !b.visible)continue
   const pulse=this.linkPulse(id)
   const light=pulse?'#ffeb57':'#7bffff'
   // On a horizontal link, put the nodes on the lower corners, clear of the ammo.
   const together=a.visible && b.visible && a.y===b.y
   if(together){
    a.x=a.cx+a.a*.35
    b.x=b.cx-b.a*.35
   }
   const dy=together?a.a*.32:0
   const line=[a.x,a.y+dy,b.x,b.y+dy]
   ctx.save()
   ctx.shadowBlur=pulse?14:6
   ctx.shadowColor=light
   poly(line,null,ink,10)
   poly(line,null,'#9badd4',7)
   poly(line,null,'#284875',4)
   poly(line,null,light,2)
   for(const p of [a,b]){
    if(!p.visible){
     poly([p.x-5,p.y-4,p.x,p.y+2,p.x+5,p.y-4],null,light,3)
     continue
    }
    if(pulse)box(p.cx-p.a*.51,p.y-p.a*.54,p.a*1.02,p.a*1.04,10,'#ffdc433a',light,3)
    local(p.x,p.y+dy,Math.min(1,p.a/36),()=>{
     box(-10,-10,20,20,10,'#132f60',light,2)
     for(const x of [-7,-1])box(x,-3,8,6,3,null,'white',2)
     poly([-3,0,3,0],null,light,2)
    },-.72)
   }
   ctx.restore()
  }
 }
 tiles(cells,n){
  // The board's 1000 local units include both the UI scale and the canvas DPR.
  const pixels=Math.round(1000*ctx.getTransform().a)
  if(!this.plate || this.plate.width!==pixels || this.gridSize!==n){
   this.plate=document.createElement('canvas')
   this.plate.width=this.plate.height=pixels
   this.gridSize=n
   this.lastCells=[]
  }
  // Cells are immutable. Repaint only sockets whose contents changed.
  const screen=ctx,unit=744/n
  ctx=this.plate.getContext('2d')
  ctx.setTransform(pixels/1000,0,0,pixels/1000,0,0)
  ctx.lineJoin=ctx.lineCap='round'
  cells.forEach((b,i)=>{
   if(this.lastCells[i]===b)return
   this.lastCells[i]=b
   const x=128+(i%n+.5)*unit,y=128+(Math.floor(i/n)+.5)*unit
   local(x,y,unit/100,()=>{
    box(-50,-50,100,100,0,'#2c3546')
    box(-46,-44,92,92,14,'#536075')
    box(-46,-46,92,91,14,'#0e1420')
    box(-43,-40,86,84,12,gradient(-40,84,'#161e2d','#222b3b'))
    if(b)cube(0,-2,99,palette[b.c],b.armor?b.hp:0)
   })
  })
  ctx=screen
  ctx.drawImage(this.plate,0,0,1000,1000)
 }
 fireworks(x,y,width,height){
  const f=this.fx.find(v=>v.type==='win')
  if(!f)return
  const spread=Math.min(width*.37,265)
  for(let k=0;k<6;k++){
   const age=f.age-.12*k
   if(age<=0 || age>1)continue
   const cx=x+(k%2?1:-1)*spread*(.7+.13*(k%3))
   const cy=y-height*(.21-.115*(k%3))
   local(cx,cy,1,()=>{
    ctx.globalAlpha=(1-age)**1.45
    for(let i=0;i<20;i++){
     const a=i*2.4,r=(1-(1-age)**3)*(42+11*(i%6))
     local(Math.cos(a)*r,Math.sin(a)*r+85*age*age,1,()=>{
      box(-3,-2,6+i%4,4,1,[palette.Y,palette.B,palette.W,palette.P][(i+k)%4])
     },a+age*3)
    }
   })
  }
 }
 board(e,x,y,size,t){
  const {n,cells}=e.s, unit=744/n
  const grid=i=>128+(i+.5)*unit
  const center=i=>[grid(i%n),grid(Math.floor(i/n))]
  const position=p=>{
   p=Math.max(0,Math.min(p,4*(n+1)))
   const side=Math.floor(p/(n+1))%4,k=p%(n+1)
   const z=k<1?63+(grid(0)-63)*k:k>n?grid(n-1)+(937-grid(n-1))*(k-n):grid(k-1)
   return [[z,937,0],[937,1000-z,-Math.PI/2],[1000-z,63,Math.PI],[63,z,Math.PI/2]][side]
  }
  const shock=this.fx.find(f=>f.type==='crack' && f.age<.12)
  const kick=shock?Math.sin(95*shock.age)*(.12-shock.age)*size*.05:0
  local(x+kick,y-kick*.7,size/1000,()=>{
   box(-3,15,1006,1007,95,'#04081366')
   box(0,7,1000,996,93,'#283344',ink,8)
   box(0,0,1000,989,90,gradient(0,989,'#95a4b9','#526179','#354157'),ink,7)
   box(14,14,972,968,79,'#151c2a',ink,6)
   box(21,21,958,954,72,null,'#3a485a',3)
   for(let k=0;k<4;k++)local(500,500,1,()=>{
    for(let i=0;i<12;i++){
     const a=-410+(i+(t*.72)%1)*68
     ctx.globalAlpha=Math.min(1,Math.max(0,(393-Math.abs(a))/38))
     const points=[a-12,419,a+3,436,a-12,453]
     poly(points,null,'#38557b55',15)
     poly(points,null,'#849cbb',7)
    }
    ctx.globalAlpha=1
    box(-472,401,70,70,35,gradient(401,70,'#7c8da3','#313d51'),ink,6)
    box(-461,412,48,48,24,'#1c2432','#47566a',3)
    local(-437,436,1,()=>{
     box(-15,-15,30,30,15,'#65758c')
     poly([-8,0,8,0],null,'#212b3c',5)
    },t*1.1)
   },-k*Math.PI/2)
   box(101,101,798,798,42,gradient(101,798,'#546278','#8e9db1'),ink,6)
   box(112,112,776,776,33,'#2c3546','#101620',5)
   this.tiles(cells,n)
   for(const g of e.active){
    if(g.pos<0)continue
    const [a,b,r]=position(g.pos)
    const i=e.target(g)
    if(i>=0){
     const [u,v]=center(i)
     box(u-unit*.45,v-unit*.45,.9*unit,.9*unit,unit*.09,null,'#fff',5)
     poly([a,b,u,v],null,'#ffffff69',3)
    }
    const launch=this.fx.findLast(f=>f.type==='launch' && f.uid===g.uid && f.age<.2)
    const phase=launch?launch.age/.2:1
    if(launch){
     const d=76+phase*76
     ctx.save()
     ctx.globalAlpha=(1-phase)**2
     box(63-d/2,937-d/2,d,d,d/2,null,palette[g.c],7)
     ctx.restore()
    }
    gun(a,b,103*(1+Math.sin(phase*Math.PI)*.14),g,r)
   }
   for(const f of this.fx){
    if(!['pop','crack','burst'].includes(f.type))continue
    const [a,b,angle]=position(f.j??f.pos)
    const [u,v]=f.i==null?[a,b]:center(f.i),z=f.age/.46
    const mx=a+Math.sin(angle)*63,my=b-Math.cos(angle)*63
    ctx.save()
    if(f.i!=null && (f.first || f.age<.11)){
     ctx.globalAlpha=f.first?1:1-f.age/.11
     poly([mx,my,u,v],null,palette[f.c],12)
     poly([mx,my,u,v],null,'#fff',4)
     local(mx,my,1,()=>{
      poly([0,-27,6,-6,19,0,5,4,0,14,-5,4,-19,0,-6,-6],'#fff4c4')
     },angle)
     if(f.first)box(u-unit*.47,v-unit*.48,unit*.94,unit*.93,unit*.13,'#fff')
    }
    f.first=false
    ctx.globalAlpha=(1-z)**1.5
    for(let k=0;k<(f.type==='crack'?4:8);k++){
     const theta=k*2.4,r=(1-(1-z)**3)*(32+14*(k%5))
     local(u+Math.cos(theta)*r,v+Math.sin(theta)*r+100*z*z,1-z*.6,()=>{
      box(-9,-7,18,18,3,shade(palette[f.c],-.48))
      box(-9,-10,18,16,3,k%4?palette[f.c]:'#fff')
      box(-7,-9,12,3,1,'#ffffffaa')
     },theta+z*6)
    }
    ctx.restore()
   }
  })
 }
}
