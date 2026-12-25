import {ctx,box,poly,gradient,local,label,cube,gun,ink,lock,video} from './renderer.js'
import {endlessOpen} from './endless.js'
import {pair,exposed} from './solver.js'
import {levels} from './levels.js'
import {palette,slots,flags} from './config.js'

const chapterHeight=232
const panel=(x,y,w,h,r=17)=>{
 box(x,y+5,w,h,r,'#06091480')
 box(x,y,w,h,r,gradient(y,h,'#303a4d','#1b2232'),ink,2)
 box(x+1.5,y+1.5,w-3,h-3,r-1,null,gradient(y,h,'#697588','#344056','#414c61'),1.4)
}
function key(x,y,w,h,top='#475369',bottom='#2d374a',r=14){
 box(x,y+3,w,h,r,'#101623',ink,2)
 box(x,y,w,h,r,gradient(y,h,top,bottom),ink,2)
 box(x+1.5,y+1.5,w-3,h-3,r-1,null,gradient(y,h,'#ffffff68','#a4bbd328','#ffffff20'),1.5)
 poly([x+r,y+2,x+w-r,y+2],null,'#ffffff3b',1.5)
}
function icon(type,x,y,size,muted=false){
 local(x,y,size/40,()=>{
  const stroke=(pts,w=4,c='white')=>poly(pts,null,c,w)
  if(type==='endless'){
   ctx.beginPath()
   ctx.moveTo(0,0)
   ctx.bezierCurveTo(-23,-35,-23,35,0,0)
   ctx.bezierCurveTo(23,-35,23,35,0,0)
   ctx.lineWidth=5
   ctx.strokeStyle='#edfbff'
   ctx.stroke()
  }
  if(type==='reset'){
   const r=13,h=2.5,turn=Math.PI*1.5
   ctx.rotate(-Math.PI/3)
   ctx.beginPath()
   ctx.arc(0,0,r+h,0,turn)
   ctx.lineTo(0,-r-6)
   ctx.lineTo(9,-r)
   ctx.lineTo(0,-r+6)
   ctx.arc(0,0,r-h,turn,0,true)
   ctx.arc(r,0,h,Math.PI,0)
   ctx.closePath()
   ctx.fillStyle='white';ctx.fill()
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
   ctx.lineJoin='round'
   for(const d of [1,-1]){
    const color=d===1?'#e1f4ff':'#64c0ff'
    const p=[-16,d*10,-10,d*10,7,-d*10,11,-d*10]
    const head=[9,-d*10-7,20,-d*10,9,-d*10+7]
    stroke(p,9,ink);poly(head,ink,ink,4)
    stroke(p,5,color);poly(head,color)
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
function preview(level,x,y,size){
 const rows=level.rows,u=size/rows.length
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
  const landscape=w/h>=1.26
  const wide=landscape && w>=980 && h>=620
  const compact=landscape && !wide
  // On short screens scale the board separately from the touch controls.
  const s=this.scale=wide?Math.min(w/1150,h/720):compact?
   Math.min(w/720,h/344,1.3):Math.min(w/360,h/560,Math.max(1,h/730))
  const W=w/s,H=h/s,c=W/2
  local(0,0,s,()=>{
   const base=wide?(H-720)/2:0
   const gap=wide?Math.min(W*.25-275,64):0
   const tap=Math.max(42,44/s)
   const pill=wide?34:Math.max(38,40/s)
   const reserve=82+9+61+77+12+2*tap+pill
   const size=wide?584:compact?Math.min(H-70,W-436):Math.min(W-20,H-reserve,448)
   const top=wide?base+104:compact?58+(H-70-size)/2:82+(H-size-reserve)*.15
   const sw=wide?248:compact?Math.min(264,c-size/2-20):Math.min(W-20,420)
   const left=compact?c-size/2-11-sw:c-553-gap
   const right=compact?c+size/2+11:c+305+gap
   const mid=landscape?right+sw/2:c
   const btm=top+size
   const ty=wide?base+43:26
   const wave=e.level.wave
   if(wide){
    panel(left-3,ty-35,right-left+254,70,19)
    local(left+26,ty,1,()=>{
     cube(-5,5,25,palette.Y);cube(19,5,25,palette.R);cube(7,-17,25,palette.G)
    },-.16)
    label(wave?L.stream:L.title,left+66,ty,wave?22:26,'#eef3ff',0,'left')
   }
   for(const [i,name] of ['map','reset','sound'].entries()){
    const x=wide?right+222-(2-i)*64:i===0?26:W-26-(2-i)*50
    const a=wide?50:38
    key(x-a/2,ty-a/2,a,a,undefined,undefined,12)
    icon(name,x,ty,a*.69,!progress.sound)
    if(wide)this.add(name,x-a/2-3,ty-a/2-3,a+6,a+7)
    else this.add(name,x-24.75,ty-25,49.5,50)
   }
   const unlocked=endlessOpen(progress)
   const mode=wave?'campaign':unlocked?'endless':'endlessLocked'
   const mx=wide?right-90:57,mw=wide?146:38,mh=wide?50:38
   key(mx,ty-mh/2,mw,mh,unlocked?'#5965bf':'#475369',unlocked?'#35468b':'#2d374a',12)
   icon('endless',mx+(wide?24:19),ty,wide?35:30)
   if(wide)label(wave?L.campaign:L.endless,mx+90,ty,14,'#fff',0,'center',ink,102)
   if(!unlocked)lock(mx+mw-5,ty+mh/2-5,18)
   if(wide)this.add(mode,mx-3,ty-mh/2-3,mw+6,mh+7)
   else this.add(mode,mx-5.75,ty-25,49.5,50)
   const tx=c
   const caption=wave?L.wave(wave)+'   ·   '+L.best(progress.endlessBestWave):L.level+' '+(id+1)
   label(caption,tx-(!wide && id%5===4?36:0),ty-(wide?16:10),wide?17:13,'#b3c5df',0,'center',ink,wide?340:W-(id%5===4?284:212))
   label(wave?L.motifs[e.level.kind]:L.names[id],tx,ty+(wide?12:9),wide?31:21,'#f5f8ff',0,'center',ink,wide?350:W-212)
   if(!wave && id%5===4){
    const x=tx+(wide?110:43),by=ty-(wide?16:10)
    box(x-32,by-9,64,18,9,'#f44960',ink,2)
    label(L.hard,x,by,10)
   }
   this.r.board(e,c-size/2,top,size,t)
   // Counters
   if(wide)panel(left,top,248,203)
   for(let i=0;i<2;i++){
    const x=wide?left+18:compact?left:c-152+i*158
    const y=wide?top+20+i*91:compact?58+i*38:top-27
    const a=i?e.occupancy:e.count,b=i?e.limit:e.total
    if(compact){
     box(x,y,sw,32,14,'#263143','#445269',1)
     if(i)icon('belt',x+21,y+16,31)
     else cube(x+21,y+16,21,palette.R)
     label(i?L.belt:L.cubes,x+43,y+16,15,'#c7d3e6',0,'left')
     label(i?a+'/'+b:a,x+sw-13,y+16,19,'white',2,'right')
     continue
    }
    if(!wide)box(x,y-1,146,23,11,'#263143','#445269',1)
    if(i)icon('belt',x+(wide?22:14),y+(wide?24:10),wide?49:23)
    else cube(x+(wide?22:14),y+(wide?24:10),wide?35:16,palette.R)
    label(i?L.belt:L.cubes,x+(wide?55:30),y+(wide?23:10),wide?17:12,'#c7d3e6',0,'left')
    label(i?a+'/'+b:a,x+(wide?210:136),y+(wide?23:10),wide?27:15,'white',wide?4:2,'right')
    if(wide){
     box(x,y+54,212,15,8,ink)
     if(!i && a)box(x+3,y+57,206*a/b,9,5,'#b5c9e6')
     if(i)for(let k=0;k<b;k++)box(x+3+210/b*k,y+57,210/b-4,9,4,k<a?'#aec7df':'#374258')
    }
   }
   const sy=wide?top:compact?58:btm+9
   const f=sw/(slots+1)
   panel(mid-sw/2,sy,sw,wide?110:compact?76:52,15)
   if(wide)label(L.buffer+'  '+e.s.park.length+'/'+e.s.capacity,mid,sy+22,18,'white',3)
   if(compact)label(L.buffer+'  '+e.s.park.length+'/'+e.s.capacity,mid,sy+14,14,'white',2)
   for(let i=0;i<=slots;i++){
    const x=mid-sw/2+f*(i+.5)+this.r.slotOffset(i,e.s.park[i]?.uid),y=sy+(wide?70:compact?49:27),a=Math.min(f-6,wide?44:42)
    const warning=e.s.park.length===e.s.capacity-1 && i===e.s.capacity-1
    box(x-a/2,y-a/2,a,a,10,warning?'rgba(246,57,71,'+(.55+.27*Math.sin(t*7))+')':'#111827',warning?'#ff9b98':'#47566b',2)
    if(i===e.s.capacity){
     lock(x-3,y-3,30)
     video(x+11,y+12,21)
     this.add('slot',x-f/2,y-25,f,50)
     continue
    }
    if(!e.s.park[i])label('+',x,y,22,warning?'white':'#6c7d96')
    else{
     // Приглушаем пушку парковки, если её цвет сейчас не открыт (запуск всё равно запрещён).
     const live=exposed(e.s).has(e.s.park[i].c)
     ctx.globalAlpha=live?1:.5
     this.turret(e,e.s.park[i],x,y,a,t,f,wide?66:52,live)
     ctx.globalAlpha=1
     this.r.slotFlash(i,e.s.park[i].uid,x,y,a)
    }
   }
   const qy=sy+(wide?132:compact?86:61),qh=wide?452:H-qy-(compact?12:77)
   const lanes=e.s.lanes,fw=sw/lanes.length
   panel(mid-sw/2,qy,sw,qh,17)
   if(wide)label(L.queue,mid,qy+26,21,'#fff',4)
   if(compact)label(L.queue,mid,qy+15,15,'#fff',3)
   const start=qy+(wide?51:compact?30:6),end=qy+qh-6
   const rows=wide?4:compact?Math.max(2,Math.floor((end-start)/tap)):2
   const extra=lanes.some(q=>q.length>rows)?(wide?32:pill):0
   const count=compact?Math.max(2,Math.floor((end-start-extra)/tap)):rows
   const row=wide?Math.min(fw*1.12,(end-start-extra)/4):Math.min(76,(end-start-extra)/count)
   const visible=Math.floor((end-start-extra)/row+.001)
   const links=new Map()
   lanes.forEach((q,i)=>{
    const x=mid-sw/2+(i+.5)*fw
    box(x-fw/2+5,start,fw-10,end-start,12,'#111725bc')
    if(q.length)box(x-fw/2+6,start+1,fw-12,row-2,11,'#afc6e01f','#7187a2',1.5)
    const offset=Math.min(this.offset?.[i]||0,Math.max(0,q.length-visible))
    const more=q.length>visible
    q.forEach((g,index)=>{
     // Keep the playable head pinned while browsing deeper rows.
     const j=index===0?0:index-offset,shown=index===0 || j>0 && j<visible
     const y=start+row*(j+.55),a=Math.min(fw*.8,row*.79)
     const pulse=this.r.linkPulse(g.linkId)
     const cx=x+(pulse?Math.sin(pulse.age*77)*4*(1-pulse.age/.46):0)
     if(g.linkId){
      if(!links.has(g.linkId))links.set(g.linkId,[])
      const points=links.get(g.linkId)
      points.push({x:cx+(points.length?-1:1)*a*.54,cx,a,
       y:shown?y:j<=0?start+6:end-extra-6,visible:shown})
     }
     if(!shown)return
     const enabled=(index===0 || e.magnet) && !(g.lock>e.s.removed)
     ctx.globalAlpha=enabled || g.lock>e.s.removed?1:.84
     this.turret(e,g,cx,y,a*(enabled?1:.89),t,fw,row,enabled)
     if(g.linkId && enabled && !e.magnet && (!pair(e.s,g) || e.occupancy+2>e.limit))
      box(cx-a*.4,y-a*.4,a*.8,a*.82,a*.19,'#12285155')
     ctx.globalAlpha=1
    })
    if(more){
     // Reserve the entire tap area below the gun rows, including in magnet mode.
     const y=end-(wide?13:pill/2-1),width=Math.min(58,fw-10),hit=Math.min(70,fw-2)
     const ph=wide?26:32
     box(x-width/2,y-ph/2,width,ph,12,e.magnet?'#bc375b':'#111725','#647a98',1.3)
     const remaining=q.length-visible-offset
     if(remaining)label('+'+remaining,x-8,y,14,'#fff',2)
     const dx=remaining?x+14:x,d=remaining?1:-1
     poly([dx-4,y-2*d,dx,y+2.5*d,dx+4,y-2*d],null,'#fff',2)
     this.add('scroll',x-hit/2,y-pill/2,hit,pill,{i,pages:q.length-visible+1})
    }
   })
   this.r.links(links)
   if(wide){
    panel(left,top+225,248,359)
    label(L.powers,left+124,top+256,21,'#fff',4)
   }
   if(compact){
    panel(left,136,sw,H-148)
    label(L.powers,left+sw/2,152,15,'#fff',3)
   }
   const names=['hint','extra','shuffle','magnet']
   names.forEach((name,i)=>{
    const bw=wide?101:compact?(sw-26)/2:sw/4-5,bh=wide?129:compact?(H-198)/2:58
    const x=wide?left+17+i%2*113:compact?left+9+i%2*(bw+8):mid-sw/2+i*sw/4+2
    const y=wide?top+285+Math.floor(i/2)*145:compact?166+Math.floor(i/2)*(bh+9):H-69
    const enabled=!(i===1 && e.s.capacity>slots || i>=2 && !lanes.flat().length)
    ctx.globalAlpha=enabled?1:.5
    key(x,y,bw,bh,undefined,undefined,wide?16:12)
    icon(name,x+bw/2,y+bh*.39,wide?60:compact?Math.min(54,bh*.51):33)
    const badgeX=x+bw-(wide?15:11),badgeY=y+(wide?14:10)
    if(progress.charges[name]){
     box(badgeX-8,badgeY-8,16,16,8,'#dbe6f8',ink,1.5)
     label(progress.charges[name],badgeX,badgeY,11,ink)
    }else video(badgeX,badgeY,wide?24:19)
    label(L[name],x+bw/2,y+bh*.81,wide?(i===2?13:15):compact?14:13,'#eff4ff',3,'center',ink,bw-5)
    ctx.globalAlpha=1
    if(enabled)this.add(name,x,y,bw,bh+4)
   })
   const message=this.until>t?L[this.notice]:e.magnet?L.pick:null
   if(message){
    box(c-170,btm-46,340,36,16,ink)
    label(message,c,btm-28,message.length>40?11:14)
   }
   if(this.modal)this.overlay(e,W,H,wide,progress)
   if(this.modal==='win')this.r.fireworks(c,H/2,W,H)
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
  if(g.uid===e.hint || g.linkId && pair(e.s,g)?.some(p=>p.uid===e.hint) || e.magnet){
   const b=a*(1.07+.07*Math.sin(t*6))
   ctx.save();ctx.shadowColor='#ffed45';ctx.shadowBlur=14
   box(x-b/2,y-b*.56,b,b,b*.32,'#ffde3459','#fff271',3)
   ctx.restore()
  }
  if(enabled && e.ready && g.uid===this.hover){y-=2;a*=1.07}
  gun(x,y,a,g)
  if(enabled && !e.ready)box(x-a*.41,y-a*.42,a*.82,a*.88,a*.22,'#12285167')
  if(enabled)this.add('launch',x-w/2,y-h*.55,w,h,g.uid)
 }
 scrollMap(offset){
  this.mapY=Math.max(0,Math.min(this.l.chapters.length*chapterHeight-this.mapHeight,offset))
 }
 showPage(i){this.mapY=i*chapterHeight}
 overlay(e,W,H,wide,progress){
  this.hits=[]
  const L=this.l,x=W/2,y=H/2
  const winFx=this.r.fx.find(f=>f.type==='win')
  const alpha=this.modal==='win' && winFx?Math.min(1,winFx.age/.32):1
  ctx.globalAlpha=alpha
  box(0,0,W,H,0,'#060a14bd')
  if(this.modal==='map'){
   const side=W>H && this.r.h<490
   // Fit one full chapter in landscape and three complete card rows in portrait.
   const a=wide?1.26:side?Math.min(W/540,H/266,1.3/this.scale):Math.min(W/344,H/524)
   const mapHeight=this.mapHeight=side?chapterHeight:wide?334:362
   const mapY=y-(side || wide?0:14*a)
   this.scrollMap(this.mapY)
   local(x,mapY,a,()=>{
    if(side)panel(-262,-125,524,250)
    else panel(-167,-239,334,144+mapHeight)
    const closeX=side?-102:136,closeY=side?-94:-209
    key(closeX-18,closeY-17,36,35);icon('close',closeX,closeY,24)
    this.mapScale=a*this.scale
    const button=(name,u,v,w,h,val)=>this.add(name,x+a*u,mapY+a*v,w*a,h*a,val)
    button('close',closeX-23,closeY-23,46,46)
    const unlocked=endlessOpen(progress)
    const selected=['#677993','#42536d']
    const ax=side?-250:-151,ay=side?-114:-228
    key(ax,ay,107,39,...(!e.level.wave?selected:[]))
    label(L.campaign,ax+53,ay+19,15)
    button('campaign',ax,ay-2,107,46)
    const bx=side?-250:-38,by=side?-60:-228,bw=side?168:145
    key(bx,by,bw,39,...(e.level.wave?selected:[]))
    const textX=bx+Math.floor(bw/2)
    label(unlocked?L.stream:L.endless,textX+(unlocked?0:11),by+12,unlocked?13:14)
    if(unlocked){
     label(L.wave(progress.endlessCurrentRun?.wave??1),textX,by+28,11,'#d3deef')
     button('endless',bx,by-2,bw,46)
    }else{
     lock(bx+16,by+19,20)
     label(L.unlockEndless,textX+11,by+28,11,'#ced9ee')
    }
    const page=Math.floor((this.mapY+mapHeight*.45)/chapterHeight)
    L.chapters.forEach((name,i)=>{
     const u=side?-251+44*(i%4):-151+44*i,v=side?1+55*Math.floor(i/4):-175
     key(u,v,38,36,...(page===i?selected:[undefined,undefined]),10)
     label(i+1,u+19,v+18,18,'#fff',3)
     button('page',u-3,v-4,44,46,i)
    })
    const top=side?-116:-118,bottom=top+mapHeight,dx=side?94:0
    this.mapRect={x:(x+(dx-160)*a)*this.scale,y:(mapY+a*top)*this.scale,w:320*this.mapScale,h:mapHeight*this.mapScale}
    ctx.save()
    ctx.translate(dx,0)
    ctx.beginPath();ctx.rect(-158,top,308,mapHeight);ctx.clip()
    L.chapters.forEach((name,i)=>{
     const pos=top+i*chapterHeight-this.mapY
     if(pos>=bottom || pos+chapterHeight<=top)return
     label(name,-4,pos+18,20,'#d3deef',3)
     for(let j=0;j<10;j++){
      const id=i*10+j,u=-154+j%5*60,v=pos+38+Math.floor(j/5)*96
      box(u,v,56,89,11,'#111927',id===e.level.id?'#cbdbf4':'#44536a',2)
      preview(levels[id],u+5,v+6,46)
      if(progress.completed.includes(id))poly([u+38,v+7,u+43,v+12,u+51,v+3],null,'#5cff9f',4)
      label(id+1,u+28,v+63,17,'#fff',3)
      if(j%5===4)label(L.hard,u+28,v+79,9,'#ffc056')
      if(!flags.UNLOCK_ALL_FOR_TESTING && id>progress.unlocked){
       box(u+1,v+1,54,60,10,'#0e224699')
       lock(u+28,v+31,26)
      }else{
       const y1=Math.max(v,top),height=Math.min(v+89,bottom)-y1
       if(height*this.mapScale>=40)button('level',dx+u,y1,56,height,id)
      }
     }
    })
    ctx.restore()
    const ratio=mapHeight/(chapterHeight*L.chapters.length)
    box(dx+153,top,5,mapHeight,3,ink)
    box(dx+153,top+this.mapY*ratio,5,mapHeight*ratio,3,'#9de9ff')
   })
  }else{
   const win=this.modal==='win'
   const short=H<390
   const half=short?158:182
   panel(x-158,y-half,316,2*half)
   const wave=e.level.wave
   const title=wave?L.waveWin(wave):e.level.id===levels.length-1?L.done:L.win
   label(win?title:L.lost,x,y-(short?126:143),win && title.length<13?29:22,'#f0f5ff')
   if(!win){
    const a=short?70:88
    preview(e.level,x-a/2,y-a-23,a)
    if(!wave || !e.clearedSlots){
     key(x-143,y-6,286,49)
     video(x-121,y+18,24)
     const rescue=wave?L.saveWave:L.rescue,clear=wave?L.clearWave:L.clear
     label(e.s.capacity===slots?rescue:clear,x+14,y+18,15)
     this.add('rescue',x-143,y-6,286,53)
    }else label(L.best(progress.endlessBestWave),x,y+18,18)
    key(x-123,y+57,246,44)
    label(wave?L.restartRun:L.reset,x,y+79,wave?15:18)
    this.add(wave?'restartRun':'reset',x-123,y+57,246,48)
    const mapY=y+(short?130:137)
    label(L.map,x,mapY,16,'#caf3ff',2)
    this.add('map',x-123,mapY-22,246,45)
    return
   }
   const a=short?92:114
   preview(e.level,x-a/2,y-a-1,a)
   if(this.justUnlocked){
    box(x-133,y+5,266,28,12,'#384b91','#90afff',1.5)
    icon('endless',x-114,y+19,23)
    label(L.endlessUnlocked,x+13,y+19,15,'#edfbff',0,'center',ink,226)
   }
   if(wave)label((this.newBest?L.newBest:L.best)(progress.endlessBestWave),x,y+18,17,'#d4e4ff')
   key(x-123,y+40,246,52,'#607796','#405470')
   label(wave?L.wave(wave+1):e.level.id<levels.length-1?L.next:L.retry,x,y+65,22)
   if(wave)this.add('nextWave',x-123,y+40,246,56)
   else this.add('level',x-123,y+40,246,56,Math.min(e.level.id+1,levels.length-1))
   key(x-123,y+108,246,45)
   label(L.map,x,y+130,18,'white',3)
   this.add('map',x-123,y+108,246,50)
  }
 }
}
