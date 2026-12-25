import {palette} from './config.js'
export let ctx
export const ink='#102855'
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
export function label(str,x,y,size,color='#fff',stroke=0,align='center',border=ink){
 ctx.font='1000 '+size+'px "Arial Black",Arial,sans-serif'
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
  box(-49,-48,98,99,15,shade(c,-.44))
  box(-49,-46,98,87,14,shade(c,-.18))
  box(-47,-49,94,83,13,gradient(-49,83,shade(c,.36),c,shade(c,-.05)))
  box(-41,-44,82,9,5,'#ffffff68')
  box(-38,-40,24,7,4,'#ffffffa0')
  box(-43,-29,5,32,3,'#ffffff38')
  if(armor){
   box(-42,-42,84,78,10,null,ink,10)
   box(-42,-42,84,78,10,null,gradient(-45,82,'white','#9edbff','#faffff'),7)
   for(const a of [-35,29])for(const b of [-35,23])box(a,b,7,7,3,ink)
   if(armor===1)poly([15,-42,-8,-10,8,-2,-18,36],null,ink,8)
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
  box(-14,-10,28,20,6,'#1c3465','#aceaff',1.8)
  poly([-4,-6,6,0,-4,6],'#fff')
 })
}
export function gun(x,y,size,g,angle=0){
 const c=g.hidden?'#7988b6':palette[g.c]
 local(x,y,size/100,()=>{
  box(-47,-29,94,78,22,'#06163b70')
  local(0,0,1,()=>{
   for(const a of [-47,26]){
    box(a,-24,21,66,8,'#24396b',ink,4)
    for(let i=0;i<4;i++)box(a+3,-20+15*i,15,9,3,'#5574a6')
   }
   const d=(g.recoil||0)*19
   box(-18,-61+d,36,49,6,shade(c,-.35),ink,5)
   box(-22,-64+d,44,21,6,c,ink,5)
   box(-15,-62+d,30,7,3,ink)
   box(-11,-43+d,7,17,3,'#ffffff6b')
   box(-16,-52+d,32,4,2,'#ffffff77')
  },angle)
  box(-39,-38,78,81,24,shade(c,-.4),ink,5)
  box(-38,-38,76,71,22,gradient(-38,71,shade(c,.55),c,shade(c,-.13)))
  box(-25,-33,45,6,4,'#ffffff91')
  box(-29,-29,11,6,4,'#fff')
  for(const a of [-30,24])box(a,17,6,6,3,'#ffffff9a')
  label(g.hidden?'?':g.ammo,0,2,g.ammo>=10?37:46,'white',8)
 })
}
function scenery(w,h){
 box(0,0,w,h,0,gradient(0,h,'#308fff','#60dafa','#c1f9ff','#66ddec'))
 const u=Math.max(w,h)/125
 local(0,0,u,()=>{
  const W=w/u,H=h/u
  for(let i=0;i<66;i++){
   const x=(i*17.73)%W,y=(i*i*3.71)%H
   box(x,y,.42,.42,0,'#ffffff65')
   if(i%4===0){
    box(x-.42,y,1.26,.42,0,'#ffffff94');box(x,y-.42,.42,1.26,0,'#ffffff94')
   }
  }
  for(let i=0;i<12;i++){
   const x=(i*31.4)%(W+15)-13,y=H*(.15+(i*17%27)/48)
   local(x,y,.6+i%3*.25,()=>{
    poly([0,0,0,-1,2,-1,2,-2,5,-2,5,-4,7,-4,7,-5,12,-5,12,-4,14,-4,14,-2,18,-2,18,-1,20,-1,20,0],'#ffffff75')
    box(2,0,15,.6,0,'#ffffff37')
   })
  }
  for(let k=0;k<3;k++){
   for(let x=0;x<W;x+=1.5){
    const y=H-Math.round((.29-k*.09)*H*(.68+.21*Math.sin(x/6+k*2)+.1*Math.cos(x/2+k)))
    box(x,y,1.55,H-y+1,0,['#55cbea','#33b7dc','#2698d4'][k])
    box(x,y,1.55,1,0,'#ffffff26')
   }
  }
 })
}
export class Renderer{
 constructor(canvas){
  this.canvas=canvas
  ctx=canvas.getContext('2d',{alpha:false})
  this.fx=[]
 }
 resize(){
  const c=this.canvas,d=devicePixelRatio,style=getComputedStyle(c)
  this.w=c.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)
  this.h=c.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)
  c.width=Math.round(this.w*d);c.height=Math.round(this.h*d)
  ctx.setTransform(d,0,0,d,0,0)
  ctx.lineJoin=ctx.lineCap='round'
  scenery(this.w,this.h)
  this.bg=document.createElement('canvas')
  this.bg.width=c.width;this.bg.height=c.height
  this.bg.getContext('2d').drawImage(c,0,0)
 }
 begin(dt){
  ctx.drawImage(this.bg,0,0,this.w,this.h)
  this.fx=this.fx.filter(f=>(f.age+=dt)<.46)
 }
 effect(type,data){
  if(['pop','crack','burst'].includes(type))this.fx.push({type,...data,age:0})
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
   box(0,14,1000,1000,94,'#104e9d76')
   box(0,5,1000,995,94,'#143569',ink,9)
   box(0,0,1000,984,90,gradient(0,980,'#cef7ff','#5995df','#3769b9'),ink,9)
   box(15,15,970,970,76,'#213662',ink,7)
   for(let k=0;k<4;k++)local(500,500,1,()=>{
    for(let i=0;i<12;i++){
     const a=-410+(i+(t*.92)%1)*68
     poly([a-16,414,a+4,437,a-16,460],null,'#668bc4',12)
     poly([a-12,407,a-12,402],null,'#132854',5)
    }
    box(-466,408,58,58,20,'#142d59','#4b679e',4)
    box(-455,419,36,36,15,'#ed8729')
    box(-455,416,36,32,13,'#ffde5a')
    box(-448,420,17,6,3,'#fff6b8')
   },-k*Math.PI/2)
   box(103,103,794,794,40,'#5279b3',ink,8)
   box(115,115,770,770,31,gradient(115,770,'#13254e','#203f72'),ink,5)
   cells.forEach((b,i)=>{
    const [a,d]=center(i)
    if(!b)box(a-unit*.46,d-unit*.46,unit*.92,unit*.92,unit*.13,'#87c5ff0d')
    else cube(a,d,unit,b && palette[b.c],b.armor?b.hp:0)
   })
   for(const g of e.active){
    if(g.pos<0)continue
    const [a,b,r]=position(g.pos)
    const i=e.target(g)
    if(i>=0){
     const [u,v]=center(i)
     box(u-unit*.45,v-unit*.45,.9*unit,.9*unit,unit*.09,null,'#fff',5)
     poly([a,b,u,v],null,'#ffffff69',3)
    }
    gun(a,b,103,g,r)
   }
   for(const f of this.fx){
    const [a,b]=position(f.j??f.pos)
    const [u,v]=f.i==null?[a,b]:center(f.i),z=f.age/.46
    ctx.save();ctx.globalAlpha=(1-z)**2
    if(z<.32){
     poly([a,b,u,v],null,palette[f.c],17)
     poly([a,b,u,v],null,'white',6)
     box(u-22,v-22,44,44,22,'white')
    }
    for(let k=0;k<14;k++){
     const angle=k*2.4,r=(1-(1-z)**3)*(45+17*(k%5))
     local(u+Math.cos(angle)*r,v+Math.sin(angle)*r+100*z*z,1,()=>{
      box(-9,-9,18,18,3,k%3?palette[f.c]:'#fff')
     },angle+z*6)
    }
    ctx.restore()
   }
  })
 }
}