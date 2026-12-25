import {ctx,box,poly,gradient,local,label,cube,gun,ink,lock,video} from './renderer.js'
import {levels} from './levels.js'
import {palette,slots,flags} from './config.js'

const panel=(x,y,w,h,r=20)=>{
 box(x,y+5,w,h,r,'#154b9fcc')
 box(x,y,w,h,r,gradient(y,h,'#3369b9','#21448c'),ink,3)
 box(x+3,y+3,w-6,h-6,r-3,null,'#81cfff66',2)
}
function key(x,y,w,h,top='#58dbff',bottom='#1671e9',r=14){
 box(x,y+4,w,h,r,'#143778',ink,2.5)
 box(x,y,w,h,r,gradient(y,h,top,bottom),ink,2.5)
 box(x+3,y+3,w-6,h-7,r-3,null,'#ffffff50',2)
}
function icon(type,x,y,size,muted=false){
 local(x,y,size/40,()=>{
  const stroke=(pts,w=4,c='white')=>poly(pts,null,c,w)
  if(type==='reset'){
   ctx.beginPath();ctx.arc(0,1,13,-1,4.14);ctx.strokeStyle='white';ctx.lineWidth=5;ctx.stroke()
   poly([-16,-16,-15,-3,-3,-6],'white')
  }
  if(type==='map'){
   poly([-17,-11,-6,-16,6,-11,17,-16,17,11,6,16,-6,11,-17,16],'#fff')
   stroke([-6,-15,-6,11],2,'#4396df');stroke([6,-11,6,15],2,'#4396df')
   box(-6,-11,13,13,7,'#ff4962');poly([-6,-5,0,6,7,-5],'#ff4962');box(-2,-8,5,5,3,'#fff')
  }
  if(type==='sound'){
   poly([-17,-6,-10,-6,0,-15,0,15,-10,6,-17,6],'#fff')
   if(muted){stroke([6,-6,17,6]);stroke([6,6,17,-6])}
   else for(const r of [8,15]){
    ctx.beginPath();ctx.arc(0,0,r,-.83,.83);ctx.lineWidth=3.5;ctx.strokeStyle='white';ctx.stroke()
   }
  }
  if(type==='hint'){
   box(-8,7,16,12,4,'#a6d9fc',ink,3)
   box(-14,-16,28,27,14,'#ffdc38',ink,3)
   stroke([-4,1,0,5,4,1],3,'#e7830c')
   stroke([-8,-5,-6,-9,-3,-10],3)
   for(const a of [-1,1])stroke([a*16,-12,a*19,-15],3,'#fff9a7')
  }
  if(type==='extra'){
   box(-16,-15,32,31,8,'#105f71',ink,3)
   box(-13,-12,26,25,6,'#49e994')
   stroke([-8,0,8,0],5);stroke([0,-8,0,8],5)
  }
  if(type==='shuffle'){
   for(const d of [1,-1]){
    const p=[-16,d*10,-10,d*10,8,-d*10,13,-d*10]
    stroke(p,9,ink);stroke(p,5,d===1?'#fff':'#ffe34b')
    poly([8,-d*10-8,20,-d*10,8,-d*10+8],d===1?'#fff':'#ffe34b')
   }
  }
  if(type==='magnet')local(0,0,1,()=>{
   stroke([-11,-13,-11,5,-8,11,0,14,8,11,11,5,11,-13],13,ink)
   stroke([-11,-13,-11,5,-8,11,0,14,8,11,11,5,11,-13],8,'#ff405e')
   for(const a of [-16,6])box(a,-17,10,9,1,'#eee')
  },.48)
  if(type==='belt'){
   box(-18,-9,36,19,10,'#152e63','#83ceff',3)
   for(const a of [-13,-4,5])box(a,-4,8,8,4,'#72bfff')
  }
  if(type==='close'){stroke([-10,-10,10,10]);stroke([10,-10,-10,10])}
 })
}
function preview(id,x,y,size){
 const rows=levels[id].rows,u=size/rows.length
 rows.forEach((r,j)=>[...r].forEach((c,i)=>{
  if(c!=='.')box(x+u*i,y+u*j,u+.2,u+.2,.5,palette[c])
 }))
}
export class UI{
 constructor(renderer,strings){
  this.r=renderer;this.l=strings
 }
 hit(x,y){
  return this.hits.findLast(b=>x>=b.x && x<b.x+b.w && y>=b.y && y<b.y+b.h)
 }
 add(action,x,y,w,h,value){
  this.hits.push({action,x:x*this.scale,y:y*this.scale,w:w*this.scale,h:h*this.scale,value})
 }
 draw(e,t,dt,progress){
  this.hits=[]
  this.r.begin(dt)
  const {w,h}=this.r,L=this.l,id=e.level.id
  const wide=w/h>=1.26
  const s=this.scale=wide?Math.min(w/1150,h/720):Math.min(w/360,h/640)
  const W=w/s,H=h/s,c=W/2
  local(0,0,s,()=>{
   const base=wide?(H-720)/2:0
   const gap=wide?Math.min(W*.25-275,64):0
   const left=c-553-gap,right=c+305+gap
   const size=wide?584:Math.min(W-20,H-336,432)
   const top=wide?base+104:82+(H-size-336)*.18
   const mid=wide?right+124:c
   const btm=top+size
   const ty=wide?base+43:26
   if(wide){
    local(left+21,ty,1,()=>{
     cube(-5,5,25,palette.Y);cube(19,5,25,palette.R);cube(7,-17,25,palette.G)
    },-.16)
    label(L.title,left+65,ty,27,'#fff',6,'left')
   }
   for(const [i,name] of ['map','reset','sound'].entries()){
    const x=wide?right+222-(2-i)*64:i===0?28:W-25-(2-i)*48
    const a=wide?50:38
    key(x-a/2,ty-a/2,a,a,undefined,undefined,12)
    icon(name,x,ty,a*.69,!progress.sound)
    this.add(name,x-a/2-3,ty-a/2-3,a+6,a+7)
   }
   const tx=wide?c:c-21
   label(L.level+' '+(id+1),tx-(!wide && id%5===4?36:0),ty-(wide?16:10),wide?19:13,'#fff2a1',wide?5:3)
   label(L.names[id],tx,ty+(wide?13:9),wide?35:21,'white',wide?7:4)
   if(id%5===4){
    const x=tx+(wide?170:36),by=ty-(wide?0:10)
    box(x-32,by-9,64,18,9,'#f44960',ink,2)
    label(L.hard,x,by,10)
   }
   this.r.board(e,c-size/2,top,size,t)
   // Counters
   if(wide)panel(left,top,248,203)
   for(let i=0;i<2;i++){
    const x=wide?left+18:c-152+i*158,y=wide?top+20+i*91:top-27
    const a=i?e.active.length:e.count,b=i?e.limit:e.total
    if(!wide)box(x,y-1,146,23,11,'#1c478acc')
    if(i)icon('belt',x+(wide?22:14),y+(wide?24:10),wide?49:23)
    else cube(x+(wide?22:14),y+(wide?24:10),wide?35:16,palette.R)
    label(i?L.belt:L.cubes,x+(wide?55:30),y+(wide?23:10),wide?17:12,'#dcf7ff',0,'left')
    label(i?a+'/'+b:a,x+(wide?210:136),y+(wide?23:10),wide?27:15,'white',wide?4:2,'right')
    if(wide){
     box(x,y+54,212,15,8,ink)
     if(!i && a)box(x+3,y+57,206*a/b,9,5,'#57f2a4')
     if(i)for(let k=0;k<b;k++)box(x+3+210/b*k,y+57,210/b-4,9,4,k<a?'#ffcd36':'#345594')
    }
   }
   const sy=wide?top:btm+9,sw=wide?248:Math.min(W-20,400)
   const f=sw/(slots+1)
   panel(mid-sw/2,sy,sw,wide?110:52,15)
   if(wide)label(L.buffer+'  '+e.s.park.length+'/'+e.s.capacity,mid,sy+22,18,'white',3)
   for(let i=0;i<=slots;i++){
    const x=mid-sw/2+f*(i+.5),y=sy+(wide?70:27),a=Math.min(f-6,wide?44:42)
    const warning=e.s.park.length===e.s.capacity-1 && i===e.s.capacity-1
    box(x-a/2,y-a/2,a,a,10,warning?'rgba(246,57,71,'+(.55+.27*Math.sin(t*7))+')':'#163569',warning?'#ff9b98':'#5288cc',2)
    if(i===e.s.capacity){
     lock(x-3,y-3,30)
     video(x+11,y+12,21)
     this.add('slot',x-f/2,y-25,f,50)
     continue
    }
    if(!e.s.park[i])label('+',x,y,22,warning?'white':'#446fa9')
    else this.turret(e,e.s.park[i],x,y,a,t,f,wide?66:52)
   }
   const qy=sy+(wide?132:61),qh=wide?452:H-qy-77
   const lanes=e.s.lanes,fw=sw/lanes.length
   panel(mid-sw/2,qy,sw,qh,17)
   if(wide)label(L.queue,mid,qy+26,21,'#fff',4)
   const start=qy+(wide?51:6),end=qy+qh-6
   const extra=lanes.some(q=>q.length>(wide?4:2))?16:0
   const row=wide?Math.min(fw*1.12,(end-start-extra)/4):Math.min(76,(end-start-extra)/2)
   const visible=Math.floor((end-start-extra)/row+.001)
   lanes.forEach((q,i)=>{
    const x=mid-sw/2+(i+.5)*fw
    box(x-fw/2+5,start,fw-10,end-start,12,'#102b5f9e')
    if(q.length)box(x-fw/2+6,start+1,fw-12,row-2,11,'#82faff29','#94dfff',2)
    const offset=Math.min(this.offset?.[i]||0,Math.max(0,q.length-visible))
    const more=q.length>visible
    q.slice(offset,offset+visible).forEach((g,j)=>{
     const y=start+row*(j+.55)
     const a=Math.min(fw*.8,row*.79)
     const enabled=(j+offset===0 || e.magnet) && !(g.lock>e.s.removed)
     ctx.globalAlpha=enabled || g.lock>e.s.removed?1:.6
     this.turret(e,g,x,y,a*(enabled?1:.89),t,fw,row,enabled)
     ctx.globalAlpha=1
    })
    if(more){
     const y=end-6
     box(x-17,y-9,34,19,8,e.magnet?'#ed586c':ink)
     label(e.magnet?'▼':'+'+(q.length-visible),x,y,12)
     if(e.magnet)this.add('scroll',x-26,y-19,52,34,{i,pages:q.length-visible+1})
    }
   })
   if(wide){
    panel(left,top+225,248,359)
    label(L.powers,left+124,top+256,21,'#fff',4)
   }
   const names=['hint','extra','shuffle','magnet']
   names.forEach((name,i)=>{
    const bw=wide?101:sw/4-5,bh=wide?129:58
    const x=wide?left+17+i%2*113:mid-sw/2+i*sw/4+2
    const y=wide?top+285+Math.floor(i/2)*145:H-69
    const enabled=!(i===1 && e.s.capacity>slots || i>=2 && !lanes.flat().length)
    const colors=[['#ffce46','#ee8612'],['#43eda4','#0ca473'],['#6bcbff','#2179e4'],['#d494ff','#883ae4']][i]
    ctx.globalAlpha=enabled?1:.5
    key(x,y,bw,bh,...colors,wide?17:12)
    icon(name,x+bw/2,y+bh*.39,wide?60:33)
    const badgeX=x+bw-(wide?15:11),badgeY=y+(wide?14:10)
    if(progress.charges[name]){
     box(badgeX-8,badgeY-8,16,16,8,ink)
     label(1,badgeX,badgeY,11)
    }else video(badgeX,badgeY,wide?24:19)
    label(L[name],x+bw/2,y+bh*.81,wide?(i===2?12:14):(i===2?10:11),'white',wide?3:2)
    ctx.globalAlpha=1
    if(enabled)this.add(name,x,y,bw,bh+4)
   })
   const message=e.magnet?L.pick:this.until>t?L[this.notice]:null
   if(message){
    box(c-170,btm-46,340,36,16,ink)
    label(message,c,btm-28,message.length>40?11:14)
   }
   if(this.modal)this.overlay(e,W,H,wide,progress)
   if(this.until>t && this.notice==='noAd' && (this.modal || e.magnet)){
    box(c-149,H/2-36,298,54,18,ink)
    label(L.noAd,c,H/2-10,15)
   }
  })
 }
 turret(e,g,x,y,a,t,w,h,enabled=true){
  if(g.lock>e.s.removed){
   gun(x,y,a,{...g,hidden:true})
   box(x-a*.44,y-a*.43,a*.88,a*.88,9,'#122851')
   lock(x,y-a*.23,a*.53)
   label(g.lock-e.s.removed,x,y+a*.18,a*.38,'#ffec93',2)
   return
  }
  if(g.flash>0){
   const b=a*(1.55-g.flash)
   box(x-b/2,y-b/2,b,b,14,null,'rgba(255,230,89,'+g.flash*1.6+')',4)
  }
  if(g.uid===e.hint || e.magnet){
   const b=a*(1.07+.07*Math.sin(t*6))
   ctx.save();ctx.shadowColor='#ffed45';ctx.shadowBlur=14
   box(x-b/2,y-b*.56,b,b,b*.32,'#ffde3459','#fff271',3)
   ctx.restore()
  }
  gun(x,y,a,g)
  if(enabled && !e.ready)box(x-a*.41,y-a*.42,a*.82,a*.88,a*.22,'#12285167')
  if(enabled)this.add('launch',x-w/2,y-h*.55,w,h,g.uid)
 }
 overlay(e,W,H,wide,progress){
  this.hits=[]
  const L=this.l,x=W/2,y=H/2
  box(0,0,W,H,0,'#061739ba')
  if(this.modal==='map'){
   local(x,y,wide?1.26:1,()=>{
    panel(-167,-225,334,450)
    label(L.map,0,-191,23,'white',4)
    key(118,-212,36,35);icon('close',136,-195,24)
    const a=wide?1.26:1
    const button=(name,u,v,w,h,val)=>this.add(name,x+a*u,y+a*v,w*a,h*a,val)
    button('close',112,-217,46,46)
    for(let i=0;i<4;i++){
     key(-145+74*i,-150,67,40,...(this.page===i?['#ffda51','#ef9027']:[]))
     label(i+1,-112+i*74,-130,20,'#fff',3)
     button('page',-145+74*i,-150,67,44,i)
    }
    label(L.chapters[this.page],0,-75,21,'#fff0af',3)
    for(let j=0;j<10;j++){
     const id=this.page*10+j,u=-149+j%5*60,v=-45+Math.floor(j/5)*124
     box(u,v,56,110,11,'#152c5e',id===e.level.id?'#ffd145':'#4980cf',2)
     preview(id,u+5,v+10,46)
     if(progress.completed.includes(id))poly([u+38,v+7,u+43,v+12,u+51,v+3],null,"#5cff9f",4)
     label(id+1,u+28,v+74,18,'#fff',3)
     if(j%5===4)label(L.hard,u+28,v+95,9,'#ffc056')
     if(!flags.UNLOCK_ALL_FOR_TESTING && id>progress.unlocked){
      box(u+1,v+1,54,60,10,'#0e224699')
      lock(u+28,v+31,26)
     }else button('level',u,v,56,110,id)
    }
   })
  }else{
   const win=this.modal==='win'
   panel(x-158,y-182,316,364)
   label(win?(e.level.id===39?L.done:L.win):L.lost,x,y-143,win && e.level.id<39?29:20,'#ffed86',4)
   if(!win){
    preview(e.level.id,x-44,y-111,88)
    key(x-143,y-6,286,49,'#56e78a','#0ba16c')
    video(x-121,y+18,24)
    label(e.s.capacity===slots?L.rescue:L.clear,x+14,y+18,15,'white',3)
    this.add('rescue',x-143,y-6,286,53)
    key(x-123,y+57,246,44)
    label(L.reset,x,y+79,18,'white',3)
    this.add('reset',x-123,y+57,246,48)
    label(L.map,x,y+137,16,'#caf3ff',2)
    this.add('map',x-123,y+115,246,45)
    return
   }
   preview(e.level.id,x-63,y-110,126)
   key(x-123,y+40,246,52,'#63f79f','#0aaf70')
   label(win && e.level.id<39?L.next:L.retry,x,y+65,22,'white',4)
   this.add('level',x-123,y+40,246,56,e.level.id+(win && e.level.id<39?1:0))
   key(x-123,y+108,246,45)
   label(L.map,x,y+130,18,'white',3)
   this.add('map',x-123,y+108,246,50)
  }
 }
}