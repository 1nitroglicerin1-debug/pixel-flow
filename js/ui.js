import {ctx,box,poly,gradient,local,label,cube,gun,ink,lock,video} from './renderer.js'
import {endlessOpen} from './endless.js'
import {pair,exposed} from './solver.js'
import {levels} from './levels.js'
import {palette,slots,flags} from './config.js'

const chapterHeight=232
const blue=['#54daff','#1683ef','#2454af']
const purple=['#c389ff','#873aef','#522599']
const amber=['#ffef70','#ffa215','#cf6513']
const green=['#a4f858','#1acd74','#00895a']
const coral=['#ff9b9e','#ff4272','#c3295d']
const ice=['#fcffff','#bfeaff','#69afd7']
function panel(x,y,w,h,r=17){
 box(x,y+7,w,h,r,'#39407733')
 box(x,y+4,w,h,r,'#73b5de','#497eb7',1.5)
 box(x,y,w,h,r,gradient(y,h,'#fffef2','#e1f6ff'),'#fff',3)
 box(x+3,y+3,w-6,h-6,r-3,null,'#acdff870',1.5)
}
function key(x,y,w,h,paint=blue,r=14){
 const [top,bottom,edge]=paint,depth=Math.min(6,h*.11)
 box(x,y+depth+2,w,h,r,'#38316a44')
 box(x,y+depth,w,h,r,edge,'#fff6d8',2.4)
 box(x,y,w,h,r,gradient(y,h,top,bottom),edge,1.4)
 box(x+1.6,y+1.6,w-3.2,h-3.2,r-1,null,gradient(y,h,'#ffffffea','#ffffff33','#ffffff65'),1.8)
 box(x+4,y+3,w-8,h*.41,r-3,gradient(y,h*.46,'#ffffff5e','#ffffff03'))
 poly([x+r*.75,y+5,x+r*1.25,y+5],null,'#ffffffcc',2.4)
}
function wood(x,y,w,h){
 box(x,y+7,w,h,19,'#53344655')
 box(x,y+4,w,h,19,'#ba622b','#7e4227',2)
 box(x,y,w,h,19,gradient(y,h,'#ffd57f','#efa451','#e58b39'),'#fff1c4',2.5)
 box(x+3,y+3,w-6,h-6,16,null,'#fff5b786',2)
 for(let i=0;i<5;i++){
  const a=x+w*(.06+i*.18),b=y+8+(i%3)*3
  poly([a,b,a+w*.06,b-1,a+w*.12,b],null,'#a74e1c33',1.7)
 }
}
function ribbon(x,y,w,h,text){
 local(x,y,1,()=>{
  for(const d of [-1,1])local(0,0,1,()=>{
   ctx.scale(d,1)
   const a=w/2
   poly([a-6,-h*.23,a+9,-h*.23,a+5,h*.2,a+9,h*.62,a-6,h*.62],'#ffb92c','#b75d1c',1.3)
  })
  box(-w/2,-h/2,w,h,h*.3,gradient(-h/2,h,'#fff699','#ffce35','#ffb127'),'#c8751e',1.4)
  box(-w/2+1,-h/2+1,w-2,h-2,h*.27,null,'#fff6b8',1)
  label(text,0,0,h*.72,'#783b1a',0,'center',ink,w-8)
 })
}
function press(x,y,amount,fn){
 local(x,y,1,()=>{
  ctx.translate(0,3*amount)
  ctx.scale(1-.04*amount,1-.10*amount)
  ctx.translate(-x,-y)
  fn()
 })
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
   box(-14,-16,28,27,14,gradient(-16,27,'#fffde4','#fff563','#ffb714'),ink,3)
   stroke([-4,1,0,5,4,1],3,'#e7830c')
   stroke([-8,-5,-6,-9,-3,-10],3)
   for(const a of [-1,1])stroke([a*16,-12,a*19,-15],3,'#fff9a7')
  }
  if(type==='extra'){
   for(const [w,c] of [[15,'#087956'],[9,'#fff']]){
    stroke([-12,0,12,0],w,c);stroke([0,-12,0,12],w,c)
   }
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
   stroke([-11,-13,-11,5,-8,11,0,14,8,11,11,5,11,-13],8,'#ff334f')
   for(const a of [-16,6])box(a,-17,10,9,1,'#eee')
  },.48)
  if(type==='belt'){
   box(-18,-9,36,19,10,'#152e63','#83ceff',3)
   for(const a of [-13,-4,5])box(a,-4,8,8,4,'#ffd960')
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
 pressFx(b,t){
  this.pressed={...b,t}
 }
 squeeze(action,t,value){
  const b=this.pressed
  if(b?.action!==action || b.value!==value || t-b.t>=.17)return 0
  return Math.sin((t-b.t)*Math.PI/.17)
 }
 hit(x,y){
  return this.hits.findLast(b=>x>=b.x && x<b.x+b.w && y>=b.y && y<b.y+b.h)
 }
 add(action,x,y,w,h,value){
  this.hits.push({action,x:x*this.scale,y:y*this.scale,w:w*this.scale,h:h*this.scale,value})
 }
 draw(e,t,dt,progress){
  this.hits=[]
  this.r.begin(dt,e.level,t)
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
   const reserve=91+12+63+77+12+2*tap+pill
   const size=wide?584:compact?Math.min(H-70,W-436):Math.min(W-20,H-reserve,448)
   const top=wide?base+104:compact?58+(H-70-size)/2:91+(H-size-reserve)*.15
   const sw=wide?248:compact?Math.min(264,c-size/2-20):Math.min(W-20,420)
   const left=compact?c-size/2-11-sw:c-553-gap
   const right=compact?c+size/2+11:c+305+gap
   const mid=landscape?right+sw/2:c
   const btm=top+size
   const ty=wide?base+43:27
   const wave=e.level.wave
   if(wide){
    local(left+25,ty+3,1,()=>{
     cube(-5,5,26,palette.Y);cube(19,5,26,palette.R);cube(7,-17,26,palette.G)
    },-.16)
    label(wave?L.stream:L.title,left+65,ty,wave?23:27,'#fff',5,'left',ink,246)
   }
   for(const [i,name] of ['map','reset','sound'].entries()){
    const x=wide?right+222-(2-i)*64:i===0?26:W-26-(2-i)*50
    const a=wide?50:38
    press(x,ty,this.squeeze(name,t),()=>{
     key(x-a/2,ty-a/2,a,a,blue,13)
     icon(name,x,ty,a*.72,!progress.sound)
    })
    if(wide)this.add(name,x-a/2-3,ty-a/2-3,a+6,a+7)
    else this.add(name,x-24.75,ty-25,49.5,50)
   }
   const unlocked=endlessOpen(progress)
   const mode=wave?'campaign':unlocked?'endless':'endlessLocked'
   const mx=wide?right-104:57,mw=wide?160:38,mh=wide?50:38
   press(mx+mw/2,ty,this.squeeze(mode,t),()=>{
    key(mx,ty-mh/2,mw,mh,purple)
    icon('endless',mx+(wide?24:19),ty,wide?35:30)
    if(wide)label(wave?L.campaign:L.endless,mx+98,ty,15,'#fff',2,'center','#65379c',112)
    if(!unlocked)lock(mx+mw-5,ty+mh/2-5,18)
   })
   if(wide)this.add(mode,mx-3,ty-mh/2-3,mw+6,mh+7)
   else this.add(mode,mx-5.75,ty-25,49.5,50)
   const caption=wave?L.wave(wave)+' · '+L.best(progress.endlessBestWave):L.level+' '+(id+1)
   const hard=!wave && id%5===4,by=ty-(wide?20:13)
   const rw=wave?(wide?254:Math.min(212,W-224)):wide?122:hard?74:88
   ribbon(c-(hard?(wide?46:32):0),by,rw,wide?24:18,caption)
   const title=wave?L.motifs[e.level.kind]:L.names[id]
   ctx.save()
   ctx.shadowColor='#41307885';ctx.shadowOffsetY=2*this.r.dpr*s
   label(title,c,ty+(wide?14:11),wide?36:23,'#fff',wide?6:4,'center',ink,wide?390:W-212)
   ctx.restore()
   if(hard){
    const x=c+(wide?72:49),bw=wide?84:54,bh=wide?23:17
    box(x-bw/2,by-bh/2,bw,bh,bh/2,gradient(by-bh/2,bh,'#ff8480','#f12655'),'#fff3cd',1.6)
    label(L.hard,x,by,wide?14:10,'white',1.5,'center','#b82653')
   }
   this.r.board(e,c-size/2,top,size,t)
   const hit=this.r.fx.findLast(f=>f.type==='pop' && f.age<.2)
   for(let i=0;i<2;i++){
    const x=wide || compact?left:c-158+i*164
    const y=wide?top+i*104:compact?58+i*40:top-34
    const a=i?e.occupancy:e.count,b=i?e.limit:e.total
    const cw=landscape?sw:152,ch=wide?89:compact?30:24
    panel(x,y,cw,ch,wide?20:13)
    const cy=y+(wide?30:ch/2),ix=x+(wide?36:compact?21:17)
    if(i)icon('belt',ix,cy,wide?48:compact?31:26)
    else local(ix,cy,1,()=>cube(0,0,wide?34:compact?21:17,palette.R),-.16)
    label(i?L.belt:L.cubes,x+(wide?65:compact?42:33),cy,wide?18:compact?15:13,ink,0,'left')
    local(x+cw-(wide?18:12),cy,hit && !i?1+.17*Math.sin(hit.age*Math.PI/.2):1,()=>{
     label(i?a+'/'+b:a,0,0,wide?25:compact?19:16,i?'#246acf':'#e54843',0,'right')
    })
    if(wide){
     box(x+18,y+56,212,16,8,'#b3d5eb','#99bddc',1)
     const bar=gradient(y+59,10,'#ff967c','#ff4953')
     if(!i && a)box(x+21,y+59,206*a/b,10,5,bar)
     if(i)for(let k=0;k<b;k++)box(x+21+210/b*k,y+59,210/b-4,10,5,k<a?'#249cff':'#edfaff')
    }
   }
   const sy=wide?top:compact?58:btm+12
   const f=sw/(slots+1),ph=wide?110:compact?76:52
   const px=mid-sw/2
   box(px,sy+5,sw,ph,16,'#548fc8','#4775ab',2)
   box(px,sy,sw,ph,16,gradient(sy,ph,'#dbfaff','#89d1ff'),'#fff',2.5)
   if(landscape)label(L.buffer+'  '+e.s.park.length+'/'+e.s.capacity,mid,sy+(wide?22:14),wide?19:15,ink)
   for(let i=0;i<=slots;i++){
    const x=px+f*(i+.5)+this.r.slotOffset(i,e.s.park[i]?.uid),y=sy+(wide?70:compact?49:27)
    const a=Math.min(f-6,wide?44:42)
    const warning=e.s.park.length===e.s.capacity-1 && i===e.s.capacity-1
    if(i===e.s.capacity){
     local(x,y-2,a/42,()=>{
      key(-21,-21,42,42,amber,11)
      ctx.save()
      ctx.beginPath();ctx.roundRect(-20,-20,40,40,10);ctx.clip()
      const d=(t%3)*51-58
      poly([d-24,21,d-11,21,d+11,-21,d-2,-21],'#ffffef99')
      ctx.restore()
      lock(-3,-3,29)
      video(11,12,20)
     })
     this.add('slot',x-f/2,y-25,f,50)
     continue
    }
    box(x-a/2,y-a/2+1,a,a,11,'#417eb8','#e6fbff',2)
    box(x-a/2,y-a/2+4,a,a-4,10,gradient(y-a/2,a,'#60a6de','#a4deff'))
    if(warning)box(x-a/2,y-a/2,a,a,10,'rgba(250,35,55,'+(.60+.25*Math.sin(t*7))+')','#ff4057',2)
    if(!e.s.park[i])label('+',x,y,25,warning?'white':'#d7f6ff',2,'center',warning?'#e0433e':'#5595c8')
    else{
     const live=exposed(e.s).has(e.s.park[i].c)
     ctx.globalAlpha=live ? 1 : .5
     this.turret(e,e.s.park[i],x,y+2,a*.88,t,f,wide?60:47,live)
     ctx.globalAlpha=1
     this.r.slotFlash(i,e.s.park[i].uid,x,y,a)
    }
   }
   const qy=sy+(wide?132:compact?88:63),qh=wide?452:H-qy-(compact?12:77)
   const lanes=e.s.lanes,fw=sw/lanes.length
   wood(px,qy,sw,qh)
   if(landscape)label(L.queue,mid,qy+(wide?24:15),wide?22:16,'#fff8d5',3,'center','#97471e')
   const start=qy+(wide?47:compact?30:6),end=qy+qh-6
   const rows=wide?5:compact?Math.max(2,Math.floor((end-start)/tap)):Math.max(2,Math.floor((end-start-pill)/58))
   const extra=lanes.some(q=>q.length>rows)?pill:0
   const count=compact?Math.max(2,Math.floor((end-start-extra)/tap)):rows
   const row=Math.min(wide?86:78,(end-start-extra)/count)
   const visible=Math.floor((end-start-extra)/row+.001)
   const links=new Map()
   lanes.forEach((q,i)=>{
    const x=px+(i+.5)*fw,lane=x-fw/2+4
    box(lane,start,fw-8,end-start,12,'#aa5829','#ffdc90',1.8)
    box(lane+1,start+4,fw-10,end-start-5,10,gradient(start,end-start,'#dc8943','#f9be73','#d98943'))
    // A subtle wood grain also marks empty stretches of each lane.
    for(let j=0;j<3;j++){
     const x0=lane+8+(j%2)*(fw-24),y0=start+(end-start)*(.28+j*.21)
     poly([x0,y0-16,x0+2,y0,x0,y0+18],null,'#b964232f',1.8)
    }
    if(q.length)box(lane+2,start+2,fw-12,row-3,11,gradient(start,row,'#ffecaa','#ffcd74'),'#fff2bb',1.4)
    const offset=Math.min(this.offset?.[i]||0,Math.max(0,q.length-visible))
    const more=q.length>visible
    q.forEach((g,index)=>{
     // Keep the playable head pinned while browsing deeper rows.
     const j=index===0?0:index-offset,shown=index===0 || j>0 && j<visible
     const y=start+row*(j+.58),a=Math.min(fw*.78,row*.74)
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
     ctx.globalAlpha=enabled || g.lock>e.s.removed?1:.94
     this.turret(e,g,cx,y,a*(enabled?1:.94),t,fw,row,enabled)
     if(g.linkId && enabled && !e.magnet && (!pair(e.s,g) || e.occupancy+2>e.limit))
      box(cx-a*.4,y-a*.4,a*.8,a*.82,a*.19,'#505d9726')
     ctx.globalAlpha=1
    })
    if(more){
     // Reserve the entire tap area below the gun rows, including in magnet mode.
     const y=end-pill/2+1,width=Math.min(58,fw-10),hit=Math.min(70,fw-2)
     const ph=wide?26:28
     box(x-width/2,y-ph/2+2,width,ph,12,'#b7672c')
     box(x-width/2,y-ph/2,width,ph,12,e.magnet?'#ff648b':'#fff4d8','#fff',1.5)
     const remaining=q.length-visible-offset
     if(remaining)label('+'+remaining,x-8,y,14,e.magnet?'white':'#8c441e')
     const dx=remaining?x+14:x,d=remaining?1:-1
     poly([dx-4,y-2*d,dx,y+2.5*d,dx+4,y-2*d],null,e.magnet?'white':'#8c441e',2.5)
     this.add('scroll',x-hit/2,y-pill/2,hit,pill,{i,pages:q.length-visible+1})
    }
   })
   this.r.links(links)
   if(landscape){
    const y=wide?top+224:138
    panel(left,y,sw,wide?360:H-150)
    label(L.powers,left+sw/2,y+(wide?29:15),wide?21:16,ink)
   }
   const names=['hint','extra','shuffle','magnet']
   names.forEach((name,i)=>{
    const bw=wide?101:compact?(sw-30)/2:sw/4-8,bh=wide?126:compact?(H-208)/2:56
    const x=wide?left+17+i%2*113:compact?left+10+i%2*(bw+10):px+i*sw/4+4
    const y=wide?top+282+Math.floor(i/2)*147:compact?168+Math.floor(i/2)*(bh+12):H-68
    const enabled=!(i===1 && e.s.capacity>slots || i>=2 && !lanes.some(q=>q.length))
    const color=[amber,green,blue,coral][i]
    ctx.globalAlpha=enabled?1:.55
    press(x+bw/2,y+bh/2,this.squeeze(name,t),()=>{
     key(x,y,bw,bh,color,wide?19:13)
     const pulse=i===0 && e.ready && progress.charges.hint?1+.055*Math.sin(t*4):1
     icon(name,x+bw/2,y+bh*.39,pulse*(wide?57:compact?Math.min(54,bh*.51):31))
     const badgeX=x+bw-(wide?13:8),badgeY=y+(wide?12:6)
     if(progress.charges[name]){
      const r=wide?13:10
      box(badgeX-r,badgeY-r+1,r*2,r*2,r,'#ba6d21')
      box(badgeX-r,badgeY-r,r*2,r*2,r,gradient(badgeY-r,r*2,'#fffef0','#ffe99a'),'#e79732',1.8)
      label(progress.charges[name],badgeX,badgeY,wide?16:13,'#854112')
     }else video(badgeX,badgeY,wide?25:20)
     label(L[name],x+bw/2,y+bh*.8,wide?16:compact?14:13,'#fff',3,'center',i?'#293569':'#924510',bw-7)
    })
    ctx.globalAlpha=1
    if(enabled)this.add(name,x,y,bw,bh+4)
   })
   const message=this.until>t?L[this.notice]:e.magnet?L.pick:null
   if(message){
    panel(c-170,btm-46,340,36,16)
    label(message,c,btm-28,message.length>40?11:14,ink,0,'center',ink,322)
   }
   if(this.modal)this.overlay(e,W,H,wide,progress)
   if(this.modal==='win')this.r.fireworks(c,H/2,W,H)
   if(this.until>t && this.notice==='noAd' && (this.modal || e.magnet)){
    panel(c-149,H/2-36,298,54,18)
    label(L.noAd,c,H/2-10,15,ink)
   }
  })
 }
 turret(e,g,x,y,a,t,w,h,enabled=true){
  if(g.lock>e.s.removed){
   gun(x,y,a,{...g,hidden:true})
   box(x-a*.45,y-a*.43,a*.90,a*.88,a*.28,gradient(y-a*.43,a,'#516991','#2d406b'),'#ffda67',1.7)
   lock(x,y-a*.21,a*.54)
   label(g.lock-e.s.removed,x,y+a*.2,a*.39,'#fff6bb',2)
   return
  }
  if(g.uid===e.hint || g.linkId && pair(e.s,g)?.some(p=>p.uid===e.hint) || e.magnet){
   const b=a*(1.12+.05*Math.sin(t*6))
   box(x-b*.56,y-b*.61,b*1.12,b*1.12,b*.47,'#ffb30066','#ffbc0a',3)
   box(x-b/2,y-b*.55,b,b,b*.43,'#fff77a','#fffdea',2)
  }
  if(enabled && e.ready && g.uid===this.hover){y-=1;a*=1.04}
  press(x,y,this.squeeze('launch',t,g.uid),()=>gun(x,y,a,g))
  if(g.flash>0){
   const b=a*(1.55-g.flash)
   local(x,y,1,()=>{
    ctx.globalAlpha*=Math.min(1,g.flash*2)
    box(-b/2,-b/2,b,b,b*.4,'#fff7b976','#fff76a',4)
    for(let i=0;i<6;i++){
     ctx.rotate(Math.PI/3)
     poly([0,b*.43,0,b*.6],null,'#fff',3)
    }
   })
  }
  if(enabled && !e.ready)box(x-a*.45,y-a*.42,a*.9,a*.88,a*.37,'#47567b57')
  if(enabled)this.add('launch',x-w/2,y-h*.58,w,h,g.uid)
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
  box(0,0,W,H,0,'#25306499')
  if(this.modal==='map'){
   const side=W>H && this.r.h<490
   // Fit one full chapter in landscape and three complete card rows in portrait.
   const a=wide?1.26:side?Math.min(W/540,H/266,1.3/this.scale):Math.min(W/344,H/524)
   const mapHeight=this.mapHeight=side?chapterHeight:362
   const mapY=y-(side?0:14*a)
   this.scrollMap(this.mapY)
   local(x,mapY,a,()=>{
    if(side)panel(-262,-125,524,250)
    else panel(-167,-239,334,144+mapHeight)
    const closeX=side?-102:136,closeY=side?-94:-209
    key(closeX-18,closeY-17,36,35,coral);icon('close',closeX,closeY,24)
    this.mapScale=a*this.scale
    const button=(name,u,v,w,h,val)=>this.add(name,x+a*u,mapY+a*v,w*a,h*a,val)
    button('close',closeX-23,closeY-23,46,46)
    const unlocked=endlessOpen(progress)
    const selected=amber
    const ax=side?-250:-151,ay=side?-114:-228
    key(ax,ay,107,39,!e.level.wave?blue:ice)
    label(L.campaign,ax+53,ay+19,15,e.level.wave?ink:'#fff')
    button('campaign',ax,ay-2,107,46)
    const bx=side?-250:-38,by=side?-60:-228,bw=side?168:145
    key(bx,by,bw,39,purple)
    const textX=bx+Math.floor(bw/2)
    label(unlocked?L.stream:L.endless,textX+(unlocked?0:11),by+12,unlocked?13:14)
    if(unlocked){
     label(L.wave(progress.endlessCurrentRun?.wave??1),textX,by+28,11,'#fff4cc')
     button('endless',bx,by-2,bw,46)
    }else{
     lock(bx+16,by+19,20)
     label(L.unlockEndless,textX+11,by+28,11,'#ced9ee')
    }
    const page=Math.floor((this.mapY+mapHeight*.45)/chapterHeight)
    L.chapters.forEach((name,i)=>{
     const u=side?-251+44*(i%4):-151+44*i,v=side?1+55*Math.floor(i/4):-175
     key(u,v,38,36,page===i?selected:blue,10)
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
     label(name,-4,pos+18,20,ink)
     for(let j=0;j<10;j++){
      const id=i*10+j,u=-154+j%5*60,v=pos+38+Math.floor(j/5)*96
      const active=id===e.level.id
      box(u,v+2,56,89,11,active?'#e78727':'#8ebfdf')
      box(u,v,56,89,11,active?'#fff1c1':'#fffdf4',active?'#ffaf20':'#b8e3f7',2)
      box(u+3,v+3,50,51,9,'#c4e6f4')
      preview(levels[id],u+5,v+6,46)
      if(progress.completed.includes(id))poly([u+38,v+7,u+43,v+12,u+51,v+3],null,'#5cff9f',4)
      label(id+1,u+28,v+63,17,ink)
      if(j%5===4)label(L.hard,u+28,v+79,9,'#ce3d54')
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
    box(dx+153,top,5,mapHeight,3,'#b3d4ea')
    box(dx+153,top+this.mapY*ratio,5,mapHeight*ratio,3,'#268ded')
   })
  }else{
   const win=this.modal==='win'
   const short=H<390
   const half=short?158:182
   panel(x-158,y-half,316,2*half)
   const wave=e.level.wave
   const title=wave?L.waveWin(wave):e.level.id===levels.length-1?L.done:L.win
   label(win?title:L.lost,x,y-(short?126:143),win && title.length<13?31:23,win?'#2176c6':ink,0,'center',ink,294)
   if(!win){
    const a=short?70:88
    preview(e.level,x-a/2,y-a-23,a)
    if(!wave || !e.clearedSlots){
     key(x-143,y-6,286,49,green)
     video(x-121,y+18,24)
     const rescue=wave?L.saveWave:L.rescue,clear=wave?L.clearWave:L.clear
     label(e.s.capacity===slots?rescue:clear,x+14,y+18,16,'white',3,'center','#146446',235)
     this.add('rescue',x-143,y-6,286,53)
    }else label(L.best(progress.endlessBestWave),x,y+18,18,ink)
    key(x-123,y+57,246,44)
    label(wave?L.restartRun:L.reset,x,y+79,wave?15:18)
    this.add(wave?'restartRun':'reset',x-123,y+57,246,48)
    const mapY=y+(short?130:137)
    label(L.map,x,mapY,17,'#2863ae')
    this.add('map',x-123,mapY-22,246,45)
    return
   }
   const a=short?92:114
   preview(e.level,x-a/2,y-a-1,a)
   if(this.justUnlocked){
    box(x-133,y+5,266,28,12,'#9346ef','#d79bff',1.5)
    icon('endless',x-114,y+19,23)
    label(L.endlessUnlocked,x+13,y+19,15,'#edfbff',0,'center',ink,226)
   }
   if(wave)label((this.newBest?L.newBest:L.best)(progress.endlessBestWave),x,y+18,17,ink)
   key(x-123,y+40,246,52,green)
   label(wave?L.wave(wave+1):e.level.id<levels.length-1?L.next:L.retry,x,y+65,22,'#fff',3,'center','#157654')
   if(wave)this.add('nextWave',x-123,y+40,246,56)
   else this.add('level',x-123,y+40,246,56,Math.min(e.level.id+1,levels.length-1))
   key(x-123,y+108,246,45)
   label(L.map,x,y+130,18,'white',2,'center','#235db8')
   this.add('map',x-123,y+108,246,50)
  }
 }
}
