import {palette} from './config.js'
export let ctx
export const ink='#293562'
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
 ctx.font='900 '+size+'px Nunito,Rubik,"Trebuchet MS",system-ui,sans-serif'
 if(Number.isFinite(maxWidth)){
  const width=ctx.measureText(str).width
  if(width>maxWidth)ctx.font='900 '+size*maxWidth/width+'px Nunito,Rubik,"Trebuchet MS",system-ui,sans-serif'
 }
 ctx.textBaseline='middle';ctx.textAlign=align
 if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=border;ctx.strokeText(str,x,y+size*.055)}
 ctx.fillStyle=color;ctx.fillText(str,x,y+size*.055)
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
 const white=c===palette.W,yellow=c===palette.Y
 const face=yellow?'#ffdc19':c
 local(x,y,s/100,()=>{
  const edge=white?'#627da7':yellow?'#a66109':shade(c,-.44)
  const foot=white?'#99b6d6':yellow?'#eb8b06':shade(c,-.27)
  box(-48,-38,97,90,16,'#7c422577')
  box(-47,-44,94,92,15,foot,edge,3.8)
  box(-46,-48,92,82,14,gradient(-48,82,shade(c,.62),c,foot),edge,2.4)
  box(-41,-43,82,71,11,gradient(-43,71,white?'#fff':shade(face,.33),white?'#fff':face,white?'#e4f2ff':shade(face,-.06)))
  box(-39,-42,78,32,11,gradient(-42,32,'#ffffff51','#ffffff04'))
  poly([-35,-25,-33,-34,-26,-38,-9,-38],null,'#ffffffc9',5)
  poly([29,38,36,35,40,30],null,'#ffffff50',4)
  if(armor){
   box(-40,-41,80,78,12,null,'#283967',17)
   box(-40,-41,80,78,12,null,gradient(-41,78,'#fff','#b3def6','#8094b6','#effcff'),10)
   for(const a of [-34,34])for(const b of [-35,31]){
    box(a-8,b-8,16,16,8,'#2f436e')
    box(a-5,b-6,10,9,5,'#fff')
   }
   if(armor===1){
    const crack=[14,-43,-10,-9,7,-4,-16,34]
    poly(crack,null,'white',16)
    poly(crack,null,ink,9)
    poly([-4,-10,-21,-14,-32,-5],null,ink,6)
   }
  }
 })
}
export function lock(x,y,s){
 local(x,y,s/40,()=>{
  box(-10,-17,20,25,10,null,'#65432e',10)
  box(-10,-17,20,25,10,null,'#fffae5',5)
  box(-16,-5,32,24,6,gradient(-5,24,'#fff676','#ffbd17','#ed8411'),'#784227',3)
  box(-13,-3,26,4,2,'#fffac2')
  box(-3,4,6,10,3,'#75401e')
  box(-4,3,8,8,4,'#75401e')
 })
}
export function video(x,y,s){
 local(x,y,s/28,()=>{
  box(-14,-10,28,21,6,gradient(-10,21,'#495f94','#263869'),'#fff',2)
  poly([-4,-6,6,0,-4,6],'#fff')
 })
}
export function gun(x,y,size,g,angle=0){
 const c=g.hidden?'#8aa5bf':palette[g.c],kick=g.recoil||0
 const white=!g.hidden && g.c==='W',indigo=!g.hidden && g.c==='K'
 const rim=white?'#506790':indigo?'#daeaff':shade(c,-.56)
 const shadow=white?'#91b3da':shade(c,-.35)
 local(x,y,size/100,()=>{
  box(-51,-19,102,74,35,'#57332d55')
  box(-49,-20,98,68,31,gradient(-20,68,'#b1d5fa','#526795','#3e4972'),rim,4)
  box(-47,1,94,39,19,shadow)
  for(const a of [-51,36]){
   box(a,-8,15,32,7,gradient(-8,32,'#ffffcb','#ffbc28','#c57816'),rim,3)
   box(a+4,-4,7,9,3,'#fff7bd')
  }
  // Rotate the barrel around the socket. Keep the light and number upright.
  local(0,-2,1,()=>{
   const d=kick*16
   box(-19,-65+d,38,55,7,gradient(-65+d,48,shade(c,.38),c,shadow),ink,5)
   box(-10,-61+d,6,38,3,'#ffffff97')
   box(-25,-73+d,50,21,8,gradient(-73+d,22,'#fff6a0','#ffc73d','#e08217'),'#67412b',4)
   box(-23,-74+d,46,15,8,'#ffed93')
   box(-17,-72+d,34,11,5,'#43375a')
   box(-10,-70+d,20,4,2,'#151c43')
  },angle)
  local(-Math.sin(angle)*kick*6,Math.cos(angle)*kick*6,1-kick*.05,()=>{
   box(-43,-42,86,81,37,gradient(-42,84,shade(c,.56),c,shadow),rim,4.5)
   box(-40,-39,80,70,32,gradient(-39,70,shade(c,.65),c,white?'#dceaff':shade(c,-.1)),'#ffffff65',2.4)
   box(-32,-35,64,28,14,gradient(-35,28,'#ffffff60','#ffffff00'))
   poly([-33,-12,-29,-22,-21,-29,-14,-30],null,'#ffffffda',5)
   box(26,12,6,8,3,'#ffffff77')
   local(0,0,1+.17*Math.sin(kick*Math.PI),()=>{
    label(g.hidden?'?':g.ammo,0,0,g.ammo>=10?42:54,white?ink:'#fff',white?0:7,'center',g.hidden?'#425677':shade(c,-.62))
   })
  })
 })
}
// Zenith, horizon, lower sky, two layers of distant landscape.
const skies=[
 ['#49bcff','#a2e8ff','#fff1ce','#f4e3ba','#fff3d4'],
 ['#ff8291','#ffbc8f','#fff2c0','#ffbe82','#ff9576'],
 ['#46d8ca','#baf7de','#fffccb','#bde876','#70d294'],
 ['#987cfa','#d5baff','#ffd2d5','#b69dde','#9888d5'],
 ['#16bceb','#8bfff1','#dbffcf','#41d9ca','#00b9d1'],
 ['#ffad40','#ffe48f','#fff2cf','#ffcb75','#eca75d'],
 ['#201766','#4836ad','#bb80eb','#6846b9','#48349a'],
 ['#150d48','#302279','#803eba','#42217b','#2d1c66']
]
function spark(x,y,r,c){
 local(x,y,r,()=>poly([0,-1,.26,-.26,.83,0,.26,.26,0,1,-.26,.26,-.83,0,-.26,-.26],c))
}
function cloud(x,y,s,alpha){
 local(x,y,s,()=>{
  ctx.globalAlpha=alpha
  ctx.beginPath()
  ctx.moveTo(-92,0)
  ctx.bezierCurveTo(-128,-5,-112,-48,-76,-39)
  ctx.bezierCurveTo(-78,-83,-27,-91,-12,-67)
  ctx.bezierCurveTo(13,-122,85,-84,75,-40)
  ctx.bezierCurveTo(117,-49,139,-2,99,0)
  ctx.quadraticCurveTo(0,8,-92,0)
  ctx.fillStyle=gradient(-100,112,'#fff','#ffffffdf','#ffffff55')
  ctx.fill()
 })
}
function sky(w,h,k,wave){
 const [top,mid,base,far,near]=skies[k],night=k>=6,u=Math.min(w,h)
 box(0,0,w,h,0,gradient(0,h,top,mid,base))
 const x=w*(k===1?.83:.15),y=h*(k===1?.54:.24)
 const halo=ctx.createRadialGradient(x,y,0,x,y,u*.58)
 halo.addColorStop(0,night?'#f68cff66':'#fff5b999')
 halo.addColorStop(1,'#ffffff00')
 box(0,0,w,h,0,halo)
 if(k===1 || k===5){
  const r=u*.108
  box(x-r,y-r,2*r,2*r,r,gradient(y-r,2*r,'#fffed3','#ffda64'))
 }
 if(k===7){
  local(w*.85,h*.21,u/520,()=>{
   box(-37,-37,74,74,37,gradient(-37,74,'#b7b2ff','#815adc','#4529a0'))
   ctx.beginPath();ctx.ellipse(0,0,60,11,0,0,Math.PI)
   ctx.strokeStyle='#e2c8ff';ctx.lineWidth=5;ctx.stroke()
  },-.41)
 }
 // Seeded decoration stays fixed between frames and through resizes.
 let seed=137+wave*31+k
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<(night?135:31);i++){
  const a=random()*w,b=random()*h,s=u*(.003+random()*.009)
  if(i%4===0)spark(a,b,s*1.1,'#fffde6c9')
  else if(night)box(a,b,s*.42,s*.42,s,'#fff7e6bf')
  else local(a,b,s,()=>box(-.4,-1,.8,2,.38,['#ffbd55','#fff','#ff8a98','#62cfc5','#fff5a2'][i%5]),random()*4)
 }
 if(k!==7){
  for(const [a,b,size] of [[.06,.32,.94],[.93,.44,1],[.22,.62,.66],[.74,.19,.53],[.44,.38,.72],[.99,.74,.72],[.01,.8,1.14]])
   cloud(w*a,h*b,u/460*size,night?.14:.78)
  for(const i of [0,1]){
   const d=h*(i?.90:.82)
   ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(0,d)
   for(let j=0;j<4;j++)ctx.quadraticCurveTo(w*(j+.5)/4,d+Math.cos(j*2+i)*u*(k===4?.037:.19),w*(j+1)/4,d)
   ctx.lineTo(w,h);ctx.fillStyle=i?near:far;ctx.fill()
  }
  if(k===2 || k===4)for(let i=0;i<36;i++){
   const a=random()*w,b=h*(.885+.11*random())
   if(k===4)box(a,b,24*random()+6,3,2,'#acfff7a3')
   else local(a,b,.55+random()*.5,()=>{
    for(let j=0;j<5;j++){ctx.rotate(Math.PI*.4);box(-3,-8,6,9,3,'#ffffea')}
    box(-3,-3,6,6,3,'#ffb53b')
   })
  }
 }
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
  this.bg=null
 }
 scenery(level,t){
  const k=level.wave?7:level.chapter,wave=level.wave||0
  if(!this.bg || k!==this.theme || wave!==this.wave){
   this.theme=k;this.wave=wave
   const c=this.bg=document.createElement('canvas'),screen=ctx
   c.width=this.canvas.width;c.height=this.canvas.height
   ctx=c.getContext('2d',{alpha:false})
   ctx.setTransform(screen.getTransform())
   sky(this.w,this.h,k,wave)
   ctx=screen
  }
  ctx.drawImage(this.bg,0,0,this.w,this.h)
  for(let i=0;i<6;i++){
   const p=t*1.35+i*2.7
   spark(this.w*(.04+i*.183),this.h*(.16+(i*7%5)*.165)+Math.sin(p*.43)*10,6+4*Math.sin(p),'#ffffefdc')
  }
 }
 begin(dt,level,t){
  this.scenery(level,t)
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
   const light=pulse?'#fff76a':'#93ffff'
   const together=a.visible && b.visible && a.y===b.y
   const dy=together?a.a*.3:0
   if(together){
    a.x=a.cx+a.a*.36
    b.x=b.cx-b.a*.36
   }
   const line=[a.x,a.y+dy,b.x,b.y+dy]
   ctx.save()
   const width=pulse?9+2*Math.sin(pulse.age*36):8
   poly(line,null,'#00ffe967',width+6)
   poly(line,null,'#1c697c',width+2)
   poly(line,null,'#05ccc3',width)
   poly(line,null,light,width*.45)
   for(const p of [a,b]){
    if(!p.visible){
     poly([p.x-5,p.y-4,p.x,p.y+2,p.x+5,p.y-4],null,light,3)
     continue
    }
    if(pulse)box(p.cx-p.a*.51,p.y-p.a*.54,p.a*1.02,p.a*1.04,14,'#ffdc433a',light,3)
    local(p.x,p.y+dy,Math.min(1,p.a/48),()=>{
     box(-9,-7,18,14,5,'#198485','#965127',6)
     box(-9,-7,18,14,5,null,gradient(-7,14,'#fff9b1','#ffb414'),4)
     poly([-4,0,4,0],null,light,3)
    },-.53)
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
    box(-50,-50,100,100,0,'#ffe7b0')
    box(-46,-44,92,92,14,'#fff7db')
    box(-46,-46,92,91,14,'#ce9561')
    box(-43,-40,86,84,12,gradient(-40,84,'#e8b779','#f7d8a1'))
    if(b)cube(0,0,96,palette[b.c],b.armor?b.hp:0)
   })
  })
  ctx=screen
  // Blit at native resolution, including on fractional landscape scales.
  const transform=ctx.getTransform()
  ctx.setTransform(1,0,0,1,Math.round(transform.e),Math.round(transform.f))
  ctx.drawImage(this.plate,0,0)
  ctx.setTransform(transform)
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
   // Turn between the last ray on one side and the first ray on the next.
   const corner=k<1 && p>=1?(k-1)/2:k>n?(k-n)/2:0
   const angle=-(side+corner)*Math.PI/2
   const [x,y]=[[z,937],[937,1000-z],[1000-z,63],[63,z]][side]
   return [x,y,angle]
  }
  const shock=this.fx.find(f=>f.type==='crack' && f.age<.12)
  const kick=shock?Math.sin(95*shock.age)*(.12-shock.age)*size*.05:0
  local(x+kick,y-kick*.7,size/1000,()=>{
   box(-3,19,1006,1007,95,'#52336936')
   box(0,10,1000,998,93,'#c37431','#884726',5)
   box(0,0,1000,993,90,gradient(0,993,'#fff9cf','#ffcb59','#ffea95','#fba536'),'#fff8df',6)
   box(17,17,966,959,75,gradient(17,959,'#38619e','#739bc2','#477aae'),'#834c34',5)
   box(26,26,948,940,66,null,'#bde8fc',4)
   box(34,34,932,924,58,null,'#214986',6)
   for(let k=0;k<4;k++)local(500,500,1,()=>{
    for(let i=0;i<12;i++){
     const a=-410+(i+(t*.72)%1)*68
     ctx.globalAlpha=Math.min(1,Math.max(0,(393-Math.abs(a))/38))
     const points=[a-10,417,a+6,434,a-10,451]
     poly(points,null,'#204c83',15)
     poly(points,null,'#ffb137',10)
     poly([a-10,415,a+6,432,a-10,449],null,'#fff7b2',6)
    }
    ctx.globalAlpha=1
    local(-436,435,1,()=>{
     box(-44,-44,88,88,44,'#1b407a','#ffe996',4)
     for(let j=0;j<8;j++){
      ctx.rotate(Math.PI/4)
      box(-7,-39,14,19,3,'#c1e3ff')
     }
     box(-28,-28,56,56,28,'#94bde6','#e1faff',4)
     box(-21,-21,42,42,21,'#2e5892')
     box(-15,-15,30,30,15,'#ffb837','#fff2a7',3)
     poly([-7,0,7,0],null,'#a25922',5)
    },t*1.1)
   },-k*Math.PI/2)
   box(100,100,800,800,43,gradient(100,800,'#fff8ce','#ffbd4a','#fff2b6'),'#244e85',6)
   box(112,112,776,776,33,'#ffe7b0','#c58541',5)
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
    const launch=this.fx.findLast(f=>f.type==='launch' && f.uid===g.uid && f.age<.18)
    const phase=launch?launch.age/.18:1
    if(launch){
     const d=76+phase*76
     ctx.save()
     ctx.globalAlpha=(1-phase)**2
     box(63-d/2,937-d/2,d,d,d/2,null,palette[g.c],7)
     ctx.restore()
    }
    const bounce=Math.sin(phase*Math.PI*2)*(1-phase)*.32
    local(a,b,1,()=>{
     ctx.scale(1+bounce,1-bounce)
     gun(0,0,100,g,r)
    })
   }
   for(const f of this.fx){
    if(!['pop','crack','burst'].includes(f.type))continue
    const [a,b,angle]=position(f.j??f.pos)
    const [u,v]=f.i==null?[a,b]:center(f.i),z=f.age/.46
    const mx=a+Math.sin(angle)*69,my=b-Math.cos(angle)*69
    ctx.save()
    if(f.i!=null && (f.first || f.age<.11)){
     ctx.globalAlpha=f.first?1:1-f.age/.11
     poly([mx,my,u,v],null,palette[f.c]+'55',27)
     poly([mx,my,u,v],null,palette[f.c],14)
     poly([mx,my,u,v],null,'#fff',4)
     local(mx,my,1,()=>{
      spark(0,0,46,'#ffcc42b5')
      poly([0,-27,6,-6,19,0,5,4,0,14,-5,4,-19,0,-6,-6],'#fff4c4')
     },angle)
     if(f.first || f.age<.033)box(u-unit*.47,v-unit*.48,unit*.94,unit*.93,unit*.13,'#fff')
    }
    f.first=false
    ctx.globalAlpha=(1-z)**1.5
    for(let k=0;k<(f.type==='crack'?6:8);k++){
     const theta=k*2.4,r=(1-(1-z)**3)*(32+14*(k%5))
     local(u+Math.cos(theta)*r,v+Math.sin(theta)*r+178*z*z,1-z*.6,()=>{
      box(-9,-7,18,18,3,shade(palette[f.c],-.48))
      box(-9,-10,18,16,3,k%4?palette[f.c]:'#fff')
      box(-7,-9,12,3,1,'#ffffffaa')
     },theta+z*8)
    }
    ctx.restore()
   }
  })
 }
}
