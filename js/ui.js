import {sprites} from './assets.js'
import {ctx,bitmap,box,poly,gradient,local,label,cube,gun,ink,lock,video,oval,glow,spark,paint,exitIcon} from './renderer.js'
import {endlessOpen} from './endless.js'
import {pair,exposed} from './solver.js'
import {levels} from './levels.js'
import {slots,flags} from './config.js'

const chapterHeight=232
const headerButtons=['map','sound','reset']
const boosters=['hint','extra','shuffle','magnet']
const dash=[4,3],solid=[]
const guideShape=[-12,-5,-3,-5,-3,-11,11,0,-3,11,-3,5,-12,5]
const blue=['#39caff','#067dea','#063a9a']
const purple=['#ce81ff','#9441ec','#512194']
const amber=['#fff24f','#ffbf12','#c46209']
const green=['#60e568','#0eb146','#00622a']
const coral=['#ff6860','#ed2247','#99072a']
const exitAmber=['#ffd155','#f9921d','#b4530a']
const ice=['#fff8df','#f4c985','#b77736']
const bronze='#86421c'
const titleBronze='#995727'
const hudRim='#ce8748'
const menuFrame={shadow:'#54302055',base:bronze,rim:'#783917',baseWidth:1.8,rimWidth:1.6,edgeWidth:2,alpha:''}
const hudFrame={shadow:'#79402224',base:null,rim:'#ffefacb3',rimWidth:1,edgeWidth:1,alpha:'55'}
const boosterColors=[amber,green,blue,coral]
function gold(y,h){
 return gradient(y,h,'#fff8bc','#fed679','#ec9a37','#ffde87')
}
function stud(x,y,r){
 oval(x,y+1,r+.6,r+.6,'#87431f')
 oval(x,y,r,r,glow(x-r*.35,y-r*.5,r*1.5,'#fff7ad','#da802f'),'#965321',1)
}
function wood(x,y,w,h,parchment=false,r=17){
 const rim=Math.min(8,h*.08)
 box(x,y+8,w,h,r,'#6a371c38')
 box(x,y+4,w,h,r,'#a45829','#82411f',1.8)
 box(x,y,w,h,r,gradient(y,h,'#f3b573','#cb894e','#d89354','#c47a40'),bronze,1.8)
 box(x+2,y+2,w-4,h-4,r-2,null,gradient(y,h,'#ffecaf','#efb675','#ffc787'),2)
 for(let i=0;i<h/22;i++){
  const a=x+7,b=y+10+i*22
  poly([a,b,a+w*.35,b+1,a+w*.64,b-1,x+w-7,b],null,'#93482028',1.5)
  poly([a,b+3,a+w*.32,b+3,a+w*.48,b+2],null,'#fff0c52b',1.4)
 }
 if(parchment)box(x+rim,y+rim,w-rim*2,h-rim*2,r-5,gradient(y,h,'#ffedcb','#fff4dc','#fae2b9'),'#ab642e',1.7)
 for(const i of [0,1])for(const j of [0,1])local(i?x+w:x,j?y+h:y,1,()=>{
  ctx.scale(i?-1:1,j?-1:1)
  const d=Math.min(30,r*1.7)
  ctx.beginPath();ctx.moveTo(1,d);ctx.arcTo(1,1,d,1,r-2);ctx.lineTo(d,1)
  ctx.quadraticCurveTo(d,9,19,10);ctx.quadraticCurveTo(18,19,10,19)
  ctx.quadraticCurveTo(9,d,1,d);ctx.fillStyle=gold(0,d);ctx.fill()
  ctx.strokeStyle='#995020';ctx.lineWidth=1.2;ctx.stroke()
  stud(11,11,3.8)
 })
}
function panel(x,y,w,h,r=17){
 wood(x,y,w,h,true,r)
}
function key(x,y,w,h,paint=blue,r=14,frame=menuFrame){
 const [top,bottom,edge]=paint,depth=Math.min(4,h*.08),m=Math.min(4.5,h*.074)
 box(x,y+depth+3,w,h,r,frame.shadow)
 box(x,y+depth,w,h,r,gradient(y,h,'#fada77','#b66022'),frame.base,frame.baseWidth)
 box(x,y,w,h,r,gold(y,h),frame.rim,frame.rimWidth)
 box(x+1.6,y+1.5,w-3.2,h-3,r-1,null,'#fff4b1',1.4)
 const fill=gradient(y,h,top,bottom,edge)
 box(x+m,y+m,w-2*m,h-2*m,r-m+1,fill,edge+frame.alpha,frame.edgeWidth)
 box(x+m+1,y+m+1,w-2*m-2,h-2*m-2,r-m,null,gradient(y,h,'#fffacb','#ffffff15','#ffffff65'),1.6)
 box(x+m+2,y+m+2,w-2*m-4,h*.41,r-m-1,gradient(y,h*.52,'#ffffff70','#ffffff00'))
 box(x+m+2,y+m+2,w-2*m-4,h-2*m-4,r-m,glow(x+w*.42,y+h*.38,h*.61,'#ffffff27','#ffffff00'))
 oval(x+m+r*.43,y+m+r*.38,r*.22,r*.12,'#fffff8ea')
}
function portraitKey(x,y,w,h,paint,r){
 const [top,bottom,edge]=paint
 box(x,y+2,w,h,r,edge+'66')
 box(x,y,w,h,r,gradient(y,h,top,bottom,edge),'#ffffff99',1)
 box(x+3,y+2,w-6,h*.42,r-3,gradient(y,h*.45,'#ffffff50','#ffffff00'))
}
function guideArrow(x,y,t,direction){
 local(x+direction*3*Math.sin(t*6),y,1,()=>{
  ctx.scale(direction,1)
  poly(guideShape,'#ffb517','#73380d',5)
  poly(guideShape,gradient(-9,18,'#fff78d','#ffbf18','#ff8d11'),'#fff9d6',2)
 })
}
function toast(text,x,y,w){
 box(x-w/2,y-15,w,33,12,'#102d50')
 box(x-w/2,y-17,w,33,12,gradient(y-17,33,'#315f8a','#1b375a'),'#ffd679',1.8)
 label(text,x,y,15,'#fff7dd',0,'center',ink,w-16)
}
function plaque(x,y,w,h,text){
 local(x,y,h/40,()=>{
  const a=w*20/h
  const p=[-a,0,9-a,-20,a-9,-20,a,0,a-9,20,9-a,20]
  poly(p,'#9b4b1d','#87401b',9)
  poly(p,gradient(-20,40,'#9a4f26','#bc6e38','#87411d'),gold(-20,40),6)
  poly(p,null,'#743615',1.6)
  for(const d of [-1,1])stud(d*(a-9),0,3.9)
  label(text,0,0,24,'#fff5dc',3,'center',ink,2*a-35)
 })
}
function titleShadow(){
 const scale=ctx.getTransform().a
 ctx.shadowColor='#80431f80';ctx.shadowOffsetY=1.5*scale;ctx.shadowBlur=3*scale
}
// label() aligns by the advance box, which leaves wide glyphs ("П", "К", "M")
// visibly off-axis. These captions are the screen's centerpiece, so measure the
// real ink box from the left edge (metrics depend on textAlign, and a cached
// bitmap keeps whatever the previous draw left behind) and nudge the origin so
// the painted glyphs land exactly on `x`.
function centeredLabel(str,x,y,size,color,stroke,border,maxWidth=Infinity){
 ctx.font='900 '+size+'px Nunito,Rubik,"Trebuchet MS",system-ui,sans-serif'
 if(Number.isFinite(maxWidth)){
  const width=ctx.measureText(str).width
  if(width>maxWidth)ctx.font='900 '+size*maxWidth/width+'px Nunito,Rubik,"Trebuchet MS",system-ui,sans-serif'
 }
 ctx.textAlign='start'
 const m=ctx.measureText(str)
 const shift=m.width/2-(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2
 label(str,x+shift,y,size,color,stroke,'center',border,maxWidth)
}
// Ink box of a centered caption relative to its own origin. The difficulty
// plate hangs under the real glyph bottom, so descenders ("Кубок", "Кегля")
// can never leave a 2 px sliver, and the cap height never gets clipped.
function labelInk(str,size,maxWidth){
 ctx.font='900 '+size+'px Nunito,Rubik,"Trebuchet MS",system-ui,sans-serif'
 if(Number.isFinite(maxWidth)){
  const width=ctx.measureText(str).width
  if(width>maxWidth)ctx.font='900 '+size*maxWidth/width+'px Nunito,Rubik,"Trebuchet MS",system-ui,sans-serif'
 }
 // label() paints with textBaseline='middle', and Chrome reports the ink box
 // against the baseline that is active now, so match it before measuring.
 ctx.textBaseline='middle'
 ctx.textAlign='center'
 const m=ctx.measureText(str),shift=size*.055,stroke=2.8
 return {top:shift-m.actualBoundingBoxAscent-stroke,bottom:shift+m.actualBoundingBoxDescent+stroke}
}
function ribbon(x,y,w,h,text){
 local(x,y,1,()=>{
  const a=w/2
  for(const d of [-1,1])local(0,0,1,()=>{
   ctx.scale(d,1)
   poly([a-18,0,a+22,-4,a+14,h*.36,a+20,h*.93,a-22,h*.77],gold(0,h),bronze,1.7)
   poly([a-22,h*.36,a-2,h*.54,a-22,h*.77],'#9c4817')
  })
  ctx.beginPath();ctx.moveTo(-a,-h*.35);ctx.quadraticCurveTo(0,-h*.78,a,-h*.35)
  ctx.lineTo(a-4,h*.61);ctx.quadraticCurveTo(0,h*.32,-a+4,h*.61);ctx.closePath()
  ctx.fillStyle=gradient(-h*.6,h*1.2,'#fff495','#ffce50','#dc841f');ctx.fill()
  ctx.lineWidth=2;ctx.strokeStyle='#955224';ctx.stroke()
  for(const d of [-1,1])spark(d*(a-14),0,7,'#fff9c6')
  titleShadow()
  centeredLabel(text,0,0,h*.68,'#fff6d8',2.4,titleBronze,w-44)
 })
}
function jewel(x,y,size){
 local(x,y,size/50,()=>{
  const outline=[0,-26,24,-16,24,15,0,26,-24,15,-24,-16]
  poly(outline,'#ae0b0c','#843912',5)
  poly([-24,-16,0,-26,24,-16,0,-5],gradient(-26,22,'#ff7770','#fc2b24'),'#ffdf78',2.4)
  for(const d of [-1,1])poly([0,-5,24*d,-16,24*d,15,0,26],glow(14*d,8,19,d>0?'#ff3e1a':'#ff2521','#9d0711'),'#fed679',2.4)
  spark(15,9,6,'#fff9c9');spark(-11,-17,4,'#fff')
 })
}
function press(x,y,amount,fn){
 if(!amount)return fn()
 local(x,y,1,()=>{
  ctx.translate(0,3*amount)
  ctx.scale(1-.04*amount,1-.10*amount)
  ctx.translate(-x,-y)
  fn()
 })
}
function icon(type,x,y,size,muted=false,pulse=1){
 const image=sprites.get('icon_'+type)
 if(image && (type==='cube' || type==='belt')){
  ctx.drawImage(image,x-size/2,y-size/2,size,size)
  return
 }
 // Bake shadows at a fixed resolution, independent of press and hint animations.
 const side=size*1.6
 const stamp=bitmap('icon-'+type,side,side,2,()=>drawIcon(type,0,0,size,muted,image),
  type==='sound'?muted:image)
 const d=side*pulse
 ctx.drawImage(stamp,x-d/2,y-d/2,d,d)
}
function drawIcon(type,x,y,size,muted,image){
 if(image){
  const scale=ctx.getTransform().a
  ctx.shadowColor=type==='magnet'?'#90254299':'#8c481599'
  ctx.shadowBlur=size*.055*scale
  ctx.shadowOffsetY=size*.028*scale
  ctx.drawImage(image,x-size/2,y-size/2,size,size)
  return
 }
 if(type==='cube')return jewel(x,y,size)
 local(x,y,size/40,()=>{
  const stroke=(pts,w=4,c='white')=>poly(pts,null,c,w)
  ctx.shadowColor='#374c8077';ctx.shadowOffsetY=1.2*ctx.getTransform().a
  ctx.shadowBlur=2*ctx.getTransform().a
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
   const r=13,h=2.8,turn=Math.PI*1.5
   ctx.rotate(-Math.PI/5)
   ctx.beginPath()
   ctx.arc(0,0,r+h,0,turn)
   ctx.lineTo(0,-r-6)
   ctx.lineTo(9,-r)
   ctx.lineTo(0,-r+6)
   ctx.arc(0,0,r-h,turn,0,true)
   ctx.arc(r,0,h,Math.PI,0)
   ctx.closePath()
   ctx.fillStyle='#e7faff';ctx.fill()
  }
  if(type==='exit')exitIcon()
  if(type==='map'){
   poly([-17,-11,-6,-16,6,-11,17,-16,17,11,6,16,-6,11,-17,16],gradient(-16,32,'#92dfff','#6dc574','#148f44'),'#fff',2)
   stroke([-6,-15,-6,11],1.6,'#dafff4');stroke([6,-11,6,15],1.6,'#dafff4')
   poly([-8,-10,0,4,8,-10],'#da2022','#812321',1)
   oval(0,-11,8,8,gradient(-19,16,'#ff7461','#da2022'),'#812321',1)
   oval(0,-11,3.8,3.8,'#fff')
  }
  if(type==='sound'){
   poly([-17,-6,-10,-6,0,-15,0,15,-10,6,-17,6],'#fff')
   if(muted){stroke([6,-6,17,6]);stroke([6,6,17,-6])}
   else for(const r of [8,15]){
    ctx.beginPath();ctx.arc(0,0,r,-.83,.83);ctx.lineWidth=3.5;ctx.strokeStyle='white';ctx.stroke()
   }
  }
  if(type==='hint'){
   oval(0,-3,27,27,glow(0,-4,27,'#fffbd9','#ffff7100'))
   box(-7,7,14,12,4,gradient(7,12,'#fff','#7e899d','#4b4d60'),ink,1.5)
   for(const y of [12,15])stroke([-5,y,5,y-1],1.2,'#fffbd4')
   oval(0,-4,13,14,glow(0,-6,16,'#fff','#fff277'),'#c87513',1.8)
   stroke([-4,-3,-1,8,1,8,4,-3],1.5,'#ffb20e')
   stroke([-8,-5,-6,-9,-3,-10],3)
   for(const a of [-1,1])stroke([a*16,-12,a*19,-15],3,'#fff9a7')
  }
  if(type==='extra'){
   ctx.shadowOffsetY=ctx.shadowBlur=0
   for(const [w,c] of [[15,'#087956'],[9,'#fff']]){
    poly([-12,0,12,0],null,c,w);poly([0,-12,0,12],null,c,w)
   }
  }
  if(type==='shuffle'){
   ctx.lineJoin='round'
   for(const d of [1,-1]){
    const color=d===1?'#e1f4ff':'#86d6ff'
    const p=[-16,d*10,-10,d*10,7,-d*10,11,-d*10]
    const head=[9,-d*10-7,20,-d*10,9,-d*10+7]
    stroke(p,9,'#133169');poly(head,'#133169','#133169',4)
    stroke(p,5,color);poly(head,color)
   }
  }
  if(type==='magnet')local(0,0,1,()=>{
   stroke([-11,-13,-11,5,-8,11,0,14,8,11,11,5,11,-13],13,ink)
   stroke([-11,-13,-11,5,-8,11,0,14,8,11,11,5,11,-13],9,gradient(-13,26,'#ffeb96','#ff5231','#fb1621'))
   for(const a of [-16,6])box(a,-17,10,9,1,gradient(-17,9,'#fff','#92c6ef'))
   spark(0,-14,5,'#fffaf1')
  },.48)
  if(type==='belt'){
   local(0,0,1,()=>{
    box(-19,1,38,15,7,'#3a343d','#814221',3)
    box(-18,1,36,14,7,null,'#ffca65',1.5)
    for(const a of [-11,0,11])stud(a,8,3.8)
    box(-13,-12,25,14,6,gradient(-12,14,'#ffbd55','#d62621','#8d130e'),ink,1.4)
    for(const a of [-7,6])box(a,-13,3,16,2,gold(-13,16),ink,.6)
    oval(13,-6,5,8,'#ffbf57',ink,1.2);oval(14,-6,3,5,'#632215')
    stud(-9,-2,5)
   },-.37)
  }
  if(type==='close'){stroke([-10,-10,10,10]);stroke([10,-10,-10,10])}
 })
}
function preview(level,x,y,size){
 const rows=level.rows,u=size/rows.length
 for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
  const c=rows[j][i]
  if(c!=='.')box(x+u*i,y+u*j,u+.2,u+.2,.5,paint[c])
 }
}
function portraitLayout(W,H,step,tap){
 // Reserve three independent targets per lane (the last can be a scroll button).
 // Spend height on the square first, then grow the controls with any surplus.
 const header=step+40,parking=tap+4,keys=Math.max(46,tap)
 // CSS already excludes the OS insets. Only the key bevel and shadow extend below.
 const queue=3*tap+8,bottom=9
 const boardGap=5,parkGap=8,boosterGap=12
 const available=H-header-parking-queue-keys-bottom-boardGap-parkGap-boosterGap
 const size=Math.min(W*.93,available)
 const spare=available-size,room=Math.min(1,spare/90)
 const margin=Math.max(0,spare-110)/2
 const ty=step/2+1+margin+room*4
 const top=header+margin+room*15
 const ph=parking+room*14,boosterHeight=keys+room*11
 const boosterTop=H-margin-bottom-boosterHeight
 return {ty,top,size,ph,boosterHeight,boosterTop,
  sy:top+size+boardGap+room*4,parkGap:parkGap+room*4,
  queueBottom:boosterTop-boosterGap-room*3}
}
function makeLayout(w,h){
  const landscape=w/h>=1.26
  const wide=landscape && w>=980 && h>=620
  const compact=landscape && !wide
  // On short screens scale the board separately from the touch controls.
  const s=wide?Math.min(w/1220,h/720):compact?
   Math.min(w/720,h/344,1.3):Math.min(w/360,h/560,Math.max(1,h/730))
  const W=w/s,H=h/s,c=W/2
  const base=wide?(H-720)/2:0
  const tap=Math.max(40,44/s),pill=Math.max(wide?34:38,44/s)
  const step=wide?67:Math.max(compact?49:44,44/s)
  const portrait=landscape?null:portraitLayout(W,H,step,tap)
  const top=wide?base+157:compact?62:portrait.top
  const ph=wide?116:compact?68:portrait.ph
  const size=wide?528:compact?Math.min(H-72,W-2*(Math.max(198,220/s)+19)):portrait.size
  const sw=wide?276:compact?Math.min(Math.max(245,220/s),c-size/2-18):Math.min(W-24,420)
  const left=wide?c-592:c-size/2-10-sw
  const right=wide?c+316:c+size/2+10
  const mid=landscape?right+sw/2:c
  const btm=top+size,ty=wide?base+70:compact?Math.max(27,22/s):portrait.ty
  const a=wide?54:40
  const headerKey=landscape?key:portraitKey
  // Keep the outermost controls away from the screen edge: their hit boxes
  // used to graze it by two pixels on a 360 px phone.
  const hp=wide?0:Math.max(0,4.5/s)
  const mw=wide?168:a,mx=wide?right-30:step*1.55-mw/2+hp
  // One fixed order on every screen: Map, Sound, Restart. Each key gets its
  // own slot so neighbours can never swap places between layouts.
  const slotsX=headerButtons.map((name,i)=>{
   if(wide)return i===0?mx+a/2-step:right+sw-27-(2-i)*step
   return i===0?step*.55+hp:W-step*(2.55-i)-hp
  })
  return {w,h,landscape,wide,compact,s,W,H,c,base,tap,pill,step,portrait,top,ph,size,sw,left,right,mid,btm,ty,a,headerKey,hp,mw,mx,slotsX}
}
export class UI{
 constructor(renderer,strings){
  this.r=renderer;this.l=strings
  this.hits=[]
  this.targets=[]
  this.links=new Map()
  this.titleWords=strings.title.split(' ')
  this.waveWords=[strings.endless,strings.stream.split(' ').at(-1)]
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
  // Neighbouring keys share an edge in local units, but float multiplication
  // can leave a 1e-14 px sliver that reads as an overlap. Snap the edges.
  const k=this.scale,r=v=>Math.round(v*100)/100
  const x0=r(x*k),y0=r(y*k)
  const b=this.targets[this.hits.length]??={}
  b.action=action;b.value=value;b.x=x0;b.y=y0
  b.w=r((x+w)*k)-x0;b.h=r((y+h)*k)-y0
  this.hits.push(b)
 }
 guide(x,y,w,step,headerBottom){
  const lines=step===1?this.l.aimGuide:this.l.parkGuide
  const skip=84,h=Math.max(42,44/this.scale)
  const left=x-w/2,bx=left+w-skip
  const portrait=headerBottom>0,half=portrait?17:21
  box(left,y-half+2,w,half*2,14,'#153254')
  box(left,y-half,w,half*2,14,gradient(y-half,half*2,'#275e91','#18375f'),'#ffdc84',1.8)
  oval(left+20,y,12,12,gradient(y-12,24,'#fff396','#f6a729'),'#804320',1.4)
  label(step,left+20,y,16,ink)
  for(let i=0;i<2;i++)label(lines[i],left+39,y+(i-.5)*(portrait?14:16),portrait?13:14,i?'#ffdf84':'#fff',0,'left',ink,w-skip-45)
  box(bx,y-15,skip-6,30,10,gradient(y-15,30,'#fffae5','#ffd58e'),'#854521',1.2)
  label(this.l.skip,bx+(skip-6)/2,y,13,ink,0,'center',ink,skip-12)
  this.add('close',bx,Math.max(headerBottom,y-h/2),skip,h,'guide')
 }
 draw(e,t,dt,progress){
  this.r.advanceEffects(dt)
  const {w,h}=this.r,L=this.l
  if(this.layout?.w!==w || this.layout.h!==h || this.layout.dpr!==this.r.dpr){
   this.layout=makeLayout(w,h)
   this.layout.dpr=this.r.dpr
   this.backdrop=this.hud=null
  }
  const {landscape,wide,s,W,H,c,top,size}=this.layout
  this.scale=s
  if(!this.modal)this.backdrop=null
  if(!this.backdrop){
   this.r.scenery(e.level,t)
   local(0,0,s,()=>{
    this.r.board(e,c-size/2,top,size,t,!landscape)
    this.drawControls(e,t,dt,progress)
   })
   if(this.modal){
    // Freeze the finished board once. Map scrolling and win fireworks only
    // need a blit under the overlay, even on a large Retina canvas.
    const canvas=this.r.canvas
    const bg=this.backdrop=document.createElement('canvas')
    bg.width=canvas.width;bg.height=canvas.height
    bg.getContext('2d',{alpha:false}).drawImage(canvas,0,0)
   }
  }else ctx.drawImage(this.backdrop,0,0,w,h)
  if(!this.modal && !(e.magnet && this.until>t && this.notice==='noAd'))return
  local(0,0,s,()=>{
   if(this.modal){
    // Keep result buttons at full CSS size on scaled-down boards.
    const zoom=this.modal==='map'?s:Math.max(s,1)
    this.scale=zoom
    local(0,0,zoom/s,()=>this.overlay(e,w/zoom,h/zoom,wide,progress))
    this.scale=s
   }
   if(this.modal==='win')this.r.fireworks(c,H/2,W,H)
   if(this.until>t && this.notice==='noAd' && (this.modal || e.magnet)){
    panel(c-149,H/2-36,298,54,18)
    label(L.noAd,c,H/2-10,15,ink)
   }
  })
 }
 drawControls(e,t,dt,progress){
  // Event draws (dt=0) are synchronous: keep the hit targets current even
  // between two taps. During gameplay reuse the pixels and hit list together.
  if(this.lesson===2 && t>=this.lessonUntil)this.lesson=0
  const animated=this.modal || e.magnet || (this.hintRequested && e.hint!=null) ||
   e.s.park.length===e.s.capacity-1 || t-this.pressed?.t<.17 ||
   this.r.fx.some(f=>f.type==='miss' || f.type==='blocked' || f.type==='unlock')
  const h=this.hud
  if(!dt || animated || !h || h.hover!==this.hover || h.lesson!==this.lesson ||
     h.notice!==(this.until>t) || h.sprites!==sprites.size || h.font!==document.fonts.status){
   this.hud=null
   if(!dt || animated)this.controls(e,t,progress)
   else{
    const canvas=this.r.paintHud(()=>this.controls(e,t,progress))
    this.hud={canvas,hover:this.hover,lesson:this.lesson,notice:this.until>t,
     sprites:sprites.size,font:document.fonts.status}
   }
  }
  if(this.hud)ctx.drawImage(this.hud.canvas,0,0,this.layout.W,this.layout.H)
  const {arrow,hintIcon,counter}=this
  if(arrow)guideArrow(arrow.x,arrow.y,t,arrow.direction)
  if(hintIcon){
   const pulse=e.ready && progress.charges.hint?1+.055*Math.sin(t*4):1
   icon('hint',hintIcon.x,hintIcon.y,hintIcon.size,false,pulse)
  }
  if(counter){
   const {x,y,badge,bh}=counter
   const hit=this.r.fx.findLast(f=>f.type==='pop' && f.age<.2)
   local(x,y,hit?1+.12*Math.sin(hit.age*Math.PI/.2):1,()=>{
    box(-badge/2,-bh/2,badge,bh,this.layout.landscape?9:10,gradient(-bh/2,bh,'#aa632f','#894520'))
    label(e.count,0,0,this.layout.wide?23:16,'#fffde6',0,'center',ink,badge-4)
   })
  }
 }
 controls(e,t,progress){
  this.hits.length=0
  this.arrow=this.hintIcon=this.counter=null
  const L=this.l,id=e.level.id
  const {landscape,wide,compact,s,W,H,c,base,tap,pill,step,portrait,top,ph,size,sw,left,right,mid,btm,ty,a,headerKey,hp,mw,mx,slotsX}=this.layout
   const wave=e.level.wave
   const guide=this.lesson && !this.modal && !e.magnet && !(this.until>t)
   const feedback=!this.modal && this.until>t && this.feedback
   const useParking=feedback && !landscape && !e.s.park.length
   if(wide){
    const logo=sprites.get('icon_logo')
    if(logo)ctx.drawImage(logo,left-5,ty-56,112,112)
    else local(left+51,ty+6,1,()=>{
     cube(-16,14,40,paint.Y);cube(19,14,40,paint.R);cube(3,-17,40,paint.G)
    },-.16)
    const [first,last]=wave?this.waveWords:this.titleWords
    const logoText=bitmap('logoText',246,112,this.r.dpr*s,()=>{
     ctx.translate(-110,0)
     ctx.shadowColor='#9b4e14';ctx.shadowOffsetY=3*this.r.dpr*s;ctx.shadowBlur=this.r.dpr*s
     label(first,0,-19,40,gradient(-37,32,'#fff797','#ffa126'),7,'left',ink,212)
     label(last,29,21,39,gradient(4,32,'#fff','#58c5ff'),7,'left',ink,170)
    },first+last+document.fonts.status)
    ctx.drawImage(logoText,left+96,ty-56,246,112)
   }
    headerButtons.forEach((name,i)=>{
     const x=slotsX[i]
     press(x,ty,this.squeeze(name,t),()=>{
      headerKey(x-a/2,ty-a/2,a,a,blue,a*.31,hudFrame)
      icon(name,x,ty,a*.62,!progress.sound)
     })
     this.add(name,x-step/2,ty-step/2,step,step)
    })
    const unlocked=endlessOpen(progress)
    const mode=wave?'campaign':unlocked?'endless':'endlessLocked'
    press(mx+mw/2,ty,this.squeeze(mode,t),()=>{
     headerKey(mx,ty-a/2,mw,a,wave?exitAmber:purple,a*.31,hudFrame)
     icon(wave?'exit':'endless',mx+(wide?27:mw/2),ty,wide?36:28)
     if(wide)label(wave?L.campaign:L.endless,mx+104,ty,16,'#fff',2,'center',wave?'#8a3d05':'#65379c',113)
     if(!unlocked)lock(mx+mw-5,ty+a/2-5,18)
    })
    this.add(mode,mx-(step-a)/2,ty-step/2,mw+step-a,step)
    const caption=wave?L.wave(wave)+' · '+L.best(progress.endlessBestWave):L.level+' '+(id+1)
    // The ribbon, the level name and the difficulty badge share one axis: the
    // horizontal center of the board. The badge never pushes the ribbon aside;
    // it sits on its own line under the name, above the conveyor frame.
    const showDifficulty=wide && !wave && id%5===4
    const by=ty-(wide?(showDifficulty?28:23):compact?14:11)
    // On phones the heading must stay inside the corridor between the mode key
    // and the sound key: the longest localized name ("Tılsımlı Anahtar") used to
    // reach into their hit boxes. Six pixels of slack cover the ink stroke.
    const corridor=W-4.1*step-2*hp
    const room=wide?403:Math.min(W-4.3*step,corridor-6)
    const badgeWidth=84,badgeGap=8
    const captionWidth=wide?(wave?290:194):room
    const captionX=c
    const cw=captionWidth+(wide?52:14),ch=wide?76:34
    const textScale=Math.max(2,this.r.dpr*s)
    const captionArt=bitmap('caption',cw,ch,textScale,()=>{
     if(wide)ribbon(0,0,captionWidth,37,caption)
     else{
      titleShadow()
      centeredLabel(caption,0,0,compact?18:15,gradient(-9,19,'#fff8bd','#ffcf59'),2.3,titleBronze,captionWidth)
     }
    },caption+document.fonts.status)
    ctx.drawImage(captionArt,captionX-cw/2,by-ch/2,cw,ch)
    const title=wave?L.motifs[e.level.kind]:L.names[id],titleY=ty+(wide?(showDifficulty?26:34):compact?11:8)
    const tw=room+28,titleHeight=wide?96:62
    const heading=bitmap('heading',tw,titleHeight,textScale,()=>{
     titleShadow()
     centeredLabel(title,0,0,wide?54:compact?29:23,gradient(wide?-24:-13,wide?47:26,'#fff','#fff6c1'),wide?5:3,titleBronze,room)
     const l=ctx.measureText(title).width/2
     if(l+14<room/2)for(const d of [-1,1])spark(d*(l+12),-d*9,wide?10:6,'#fffbc1')
    },title+document.fonts.status)
    ctx.drawImage(heading,c-tw/2,titleY-titleHeight/2,tw,titleHeight)
    if(showDifficulty){
     // The plate hangs under the real glyph bottom, so descenders ("Кубок",
     // "Кегля") can never leave a sliver, and it never crosses the frame top.
     const bw=badgeWidth,bh=20
     if(this.layout.title!==title || this.layout.font!==document.fonts.status){
      this.layout.title=title;this.layout.font=document.fonts.status
      this.layout.bottom=labelInk(title,54,room).bottom
     }
     const y=Math.min(titleY+this.layout.bottom+5+bh/2,top-6-bh/2)
     box(c-bw/2,y-bh/2,bw,bh,bh/2,gradient(y-bh/2,bh,'#ff8480','#f12655'),'#fff3cd',1.6)
     centeredLabel(L.hard,c,y,12,'white',1.5,'#b82653',bw-8)
    }
   const banner=guide || (feedback && !useParking)
   if(banner){
    const x=wide?mid:compact?left+sw/2:c
    const y=wide?base+135:compact?96:top-20
    if(guide)this.guide(x,y,wide?sw+14:sw,this.lesson,landscape?0:ty+step/2)
    else toast(feedback,x,y,sw)
   }
   if(wide){
    panel(left,top+22,sw,207)
    plaque(left+sw/2,top+26,168,38,L.goals)
   }
   if(wide || !banner)for(let i=0;i<2;i++){
    const x=wide?left+21:compact?left:c-sw/2+i*(sw/2+5)
    const a=i?e.occupancy:e.count,b=i?e.limit:e.total
    const cw=wide?sw-42:compact?sw:sw/2-5,ch=wide?69:compact?33:28
    const y=wide?top+60+i*79:compact?60+i*42:(ty+step/2+top-ch)/2
    const cy=y+ch/2,ix=x+(wide?35:compact?21:17)
    if(wide){
     box(x,y+3,cw,ch,14,'#b5723638')
     box(x,y,cw,ch,14,gradient(y,ch,'#fff2db','#fff6e3','#ffeacf'),'#e1ba8c',1)
    }else if(compact){
     box(x,y+3,cw,ch,14,'#bc6523',hudRim,1)
     box(x,y,cw,ch,14,gold(y,ch),hudRim,1)
     box(x+3,y+3,cw-6,ch-6,11,gradient(y,ch,'#fff0c4','#fffae1','#ffe4a8'))
    }else{
     box(x,y+2,cw,ch,13,'#3866942b')
     box(x,y,cw,ch,13,gradient(y,ch,'#fffaf0','#ffeac7'))
    }
    icon(i?'belt':'cube',ix,cy,wide?60:compact?35:30)
    const dx=x+(wide?72:compact?43:39),badge=wide?52:compact?50:39
    const bx=x+cw-badge-(wide?12:3),bh=wide?34:ch-6
    label((i?L.belt:L.cubes)+':',dx,cy-(wide?12:i?4:0),wide?18:compact?15:13,'#75401f',0,'left',ink,bx-dx-3)
    if(wide && !i){
     box(dx,cy+6,85,13,7,'#e1ba8c','#ad7445',1)
     if(a)box(dx,cy+6,85*a/b,13,7,gradient(cy+6,13,'#fff8a2','#ffbc23'),'#b77021',1)
    }
    if(i)for(let k=0;k<b;k++){
     const r=wide?6:3
     oval(dx+r+(wide?20:11)*k,cy+(wide?13:7),r,r,k<a?'#249cff':'#dcb283','#b47a4477',1)
    }
    if(!i)this.counter={x:bx+badge/2,y:cy,badge,bh}
    else local(bx+badge/2,cy,1,()=>{
     box(-badge/2,-bh/2,badge,bh,landscape?9:10,gradient(-bh/2,bh,'#aa632f','#894520'))
     label(a+'/'+b,0,0,wide?23:16,'#fffde6',0,'center',ink,badge-4)
    })
   }
   const sy=wide?top+24:compact?68:portrait.sy
   const gutter=wide?Math.min(10,(sw-220/s)/2):0,px=mid-sw/2
   const counter=landscape?0:44,slotLeft=px+gutter+counter
   const f=(sw-2*gutter-counter)/(slots+1)
   box(px,sy+7,sw,ph,18,'#34507344')
   box(px,sy+5,sw,ph,18,gradient(sy,ph,'#eefaff','#76a8d1'),'#51799a',1.6)
   box(px,sy,sw,ph,18,gradient(sy,ph,'#daf0ff','#c5e3fc','#dbedfb'),'#7298b1',1.6)
   box(px+2,sy+2,sw-4,ph-4,16,null,'#ffffffaa',2)
   const count=e.s.park.length+'/'+e.s.capacity
   if(landscape)local(mid,sy+3,1,()=>{
    const th=wide?35:22,p=wide?93:69,q=th/2
    poly([-p,-q,p,-q,p-5,0,p,q,-p,q,5-p,0],gradient(-q,th,'#399de5','#217fda','#1469ba'),'#104786',2)
    poly([4-p,2-q,p-4,2-q],null,'#7ecaff',1.4)
    label(L.buffer+' '+count,0,0,wide?21:13,'#fff',2,'center','#12427a')
   })
   else{
    const y=sy+ph/2
    box(px+5,y-12,counter-6,24,10,gradient(y-12,24,'#399de5','#217fda','#1469ba'),'#104786',1.5)
    label(count,px+counter/2+2,y,15,'#fff',2,'center','#12427a')
   }
   // A launch cooldown alone should not change the appearance of the next gun.
   const full=e.occupancy>=e.limit
   // Only a removed cell can expose a new colour. Cracking armour leaves it in place.
   if(this.board!==e.s || this.removed!==e.s.removed){
    this.board=e.s;this.removed=e.s.removed;this.open=null
   }
   if(e.s.park.length || guide && this.lesson===1 && e.hint==null)this.open??=exposed(e.s)
   const open=this.open
   for(let i=0;i<=slots;i++){
    if(useParking && i<slots)continue
    const x=slotLeft+f*(i+.5),y=sy+(wide?69:compact?41:ph/2)
    const a=Math.min(f-(wide?7:compact?10:9),wide?47:compact?39:ph-8)
    const width=landscape?a:f-9
    const slotHit=landscape?tap:Math.max(tap,a)
    const warning=e.s.park.length===e.s.capacity-1 && i===e.s.capacity-1
    if(i===e.s.capacity){
     box(x-width/2,y-a/2,width,a,9,gradient(y-a/2,a,'#bc5a11','#f6b235','#ffdc65'),'#ffec93',3)
     box(x-width/2+1,y-a/2+1,width-2,a-2,8,null,'#bc721b',1.4)
     lock(x-2,y-2,a*.76)
     video(x+width*.34,y+a*.32,a*.52)
     this.add('slot',x-f/2,y-slotHit/2,f,slotHit)
     continue
    }
    const parked=e.s.park[i]
    const quiet=!landscape && !parked
    box(x-width/2,y-a/2,width,a,9,gradient(y-a/2,a,'#679acc','#aacce5','#b4d7f0'),quiet?'#effbff99':'#effbff',quiet?1:2)
    if(!parked){
     ctx.setLineDash(dash)
     box(x-width/2+4,y-a/2+4,width-8,a-8,6,null,quiet?'#5781a694':'#5781a6',1.2)
     ctx.setLineDash(solid)
    }
    if(warning)box(x-width/2,y-a/2,width,a,9,'rgba(250,35,55,'+(.60+.25*Math.sin(t*7))+')','#ff4057',2)
    if(parked){
     const live=open.has(parked.c)
     this.r.slotFlash(i,parked.uid,x,y,a)
     this.turret(e,parked,x,y,a*(landscape?.81:.76),t,f,slotHit,live,this.r.slotOffset(i,parked.uid),!live || full)
    }
   }
   if(useParking)toast(feedback,slotLeft+slots*f/2,sy+ph/2,slots*f-6)
   const qy=wide?top+190:compact?sy+ph+24:sy+ph+portrait.parkGap
   const qh=wide?333:compact?H-qy-10:portrait.queueBottom-qy
   const lanes=e.s.lanes,inset=wide?10:4,fw=(sw-2*inset)/lanes.length
   const frame=bitmap('queue',sw+6,qh+20,this.r.dpr*s,()=>wood(-sw/2,-qh/2,sw,qh))
   ctx.drawImage(frame,px-3,qy-10,sw+6,qh+20)
   if(landscape)plaque(mid,qy+3,wide?168:118,wide?38:24,L.queue)
   const start=qy+(wide?36:compact?19:4),end=qy+qh-(landscape?6:4)
   const rows=compact?Math.max(2,Math.min(3,Math.floor((end-start)/tap))):3
   const extra=lanes.some(q=>q.length>rows)?pill:0
   const space=end-start-extra
   const visible=wide?rows:Math.max(2,Math.min(rows,Math.floor((space+1e-6)/tap)))
   // Give the head more depth without borrowing any of the rear tap targets.
   const row=space/visible
   const head=landscape?row:Math.min(row*1.22,space-(visible-1)*tap)
   const back=landscape?row:(space-head)/(visible-1)
   const links=this.links
   links.clear()
   let aim
   if(guide && this.lesson===1){
    aim=e.hint
    if(aim==null){
     aim=lanes.find(q=>q[0] && open.has(q[0].c))?.[0].uid
    }
   }
    lanes.forEach((q,i)=>{
     const x=px+inset+(i+.5)*fw,lane=x-fw/2+4
     box(lane,start,fw-8,end-start,12,'#1b2434','#ffca87',2)
     box(lane+1,start+2,fw-10,end-start-3,11,gradient(start,end-start,'#2b3a51','#3d4d68','#2b3a51'))
     // Slate socket under the active head keeps reds, pinks and whites off
     // the warm wood and off the bronze behind them.
     if(q.length){
      box(lane+1,start+2,fw-10,head-3,10,gradient(start,head,'#3a4c66','#5c7590','#3a4c66'),'#cfe2f3',1.4)
      box(lane+5,start+head*.30,fw-18,head*.50,8,'#0e1726',0,'#ffffff26',1)
     }
     for(let j=2;j<visible;j++){
      const y=start+head+(j-1)*back
      poly([lane+9,y,lane+fw-17,y],null,'#16202ecc',1.6)
      poly([lane+9,y+1.6,lane+fw-17,y+1.6],null,'#b4d7f04d',1.4)
     }
     const offset=Math.min(this.offset?.[i]||0,Math.max(0,q.length-visible))
     const more=q.length>visible
     q.forEach((g,index)=>{
      // Keep the playable head pinned while browsing deeper rows.
      const j=index===0?0:index-offset,shown=index===0 || j>0 && j<visible
      // cannon34 artwork is 1.16 times the nominal gun height.
      const rear=index>0 && !e.magnet
      const height=index===0?head:back
      const y=index===0?start+head/2:start+head+(j-.5)*back
      const depth=landscape?(rear?.82:1):j===2?.78:j===1?.88:1
      const a=Math.min((fw-8)*.81,height*.82)*depth
      const pulse=this.r.linkPulse(g.linkId)
      const cx=x+(pulse?Math.sin(pulse.age*77)*4*(1-pulse.age/.46):0)
      if(g.linkId){
       if(!links.has(g.linkId))links.set(g.linkId,{points:[],state:'waiting'})
       const link=links.get(g.linkId)
       const points=link.points
       const direction=points.length?-1:1
       points.push({x:cx+direction*a*.41,a,seam:x+direction*fw/2,above:j<=0,
        y:shown?y+a*.14:j<=0?start+7:end-extra-7,visible:shown})
      }
      if(!shown)return
      const enabled=(index===0 || e.magnet) && !(g.lock>e.s.removed)
      const blocked=g.linkId && !e.magnet && (pair(e.s,g)&&e.occupancy+2>e.limit)
      this.turret(e,g,x,y,a,t,fw,height,enabled,cx-x,enabled && (full || blocked),rear)
      if(g.uid===aim){
       const direction=i===0?-1:1
       this.arrow={x:x-direction*(fw/2-9),y:y+a*.12,direction}
      }
     })
     if(more){
      // Reserve the entire tap area below the gun rows, including in magnet mode.
      const y=end-pill/2,width=Math.min(58,fw-10),hit=Math.min(70,fw-2)
      const ph=wide?26:28
      box(x-width/2,y-ph/2+2,width,ph,12,'#b7672c')
      box(x-width/2,y-ph/2,width,ph,12,e.magnet?'#ed375c':gradient(y-ph/2,ph,'#fff9e6','#ffe2b7'),'#995527',1.5)
      const remaining=q.length-visible-offset
      if(remaining)label('+'+remaining,x-8,y,14,e.magnet?'white':'#8c441e')
      const dx=remaining?x+14:x,d=remaining?1:-1
      poly([dx-4,y-2*d,dx,y+2.5*d,dx+4,y-2*d],null,e.magnet?'white':'#8c441e',2.5)
      this.add('scroll',x-hit/2,y-pill/2,hit,pill,{i,pages:q.length-visible+1})
     }
    })
    // Resolve each chain's state once from the live board: polished gold only
    // when both partners sit in the first row and the pair can fire now.
     if(links.size)for(const [id,link] of links){
      const both=e.s.lanes.map(q=>q[0]).filter(g=>g?.linkId===id)
      link.state=!e.magnet && both.length===2 && both.every(g=>!(g.lock>e.s.removed)) ? 'ready' : 'waiting'
     }
    if(links.size)this.r.links(links)
   const panelY=wide?top+271:155
   if(landscape){
    wood(left,panelY,sw,wide?252:H-panelY-10)
    plaque(left+sw/2,panelY+3,wide?168:124,wide?38:24,L.powers)
   }
   boosters.forEach((name,i)=>{
    const bh=wide?86:compact?Math.min(77,(H-panelY-58)/2):portrait.boosterHeight
    const bw=wide?108:compact?Math.min((sw-30)/2,bh*1.35):sw/4-7
    const x=landscape?left+sw/2+(i%2-.5)*(bw+(wide?20:10))-bw/2:px+(i+.5)*sw/4-bw/2
    const y=landscape?panelY+(wide?39:23)+Math.floor(i/2)*(bh+(wide?17:12)):portrait.boosterTop
    const enabled=!(i===1 && e.s.capacity>slots || i>=2 && !lanes.some(q=>q.length))
    const color=boosterColors[i]
    ctx.globalAlpha=enabled?1:.55
     press(x+bw/2,y+bh/2,this.squeeze(name,t),()=>{
      const back=bitmap('key-'+name,bw+6,bh+20,textScale,()=>{
       key(-bw/2,-bh/2,bw,bh,color,wide?19:13,hudFrame)
       const border=i?color[2]:'#5a2405'
       if(!i){
        // Yellow key needs its own dark slate plate: the bulb and the caption
        // sat directly on amber and washed out on phones.
        const r=bh*.3
        oval(0,-bh*.16,r*1.14,r*1.14,gradient(-bh*.46,2*r*1.14,'#20304a','#3a4f70'),'#0b1526',1.8)
        const pad=Math.max(5,bh*.06)
        box(-bw/2+pad,bh*.055,bw-2*pad,bh*.44,7,'#22344f','#0b1526',1.6)
       }
       // Keep at least the bevel and outline clear as label fits the localized text.
       const padding=Math.max(6,bh*.09)
       const text=L[name]
       // Long localizations ("Перемешать", "Karıştır") shrink instead of clipping
       // the bevel, so the label never rides over the key edge.
       const room=bw-2*padding
       ctx.font='900 '+(wide?16:compact?14:12)+'px Nunito,Rubik,"Trebuchet MS",system-ui,sans-serif'
       const need=ctx.measureText(text).width
       const size=need>room ? (wide?16:compact?14:12)*room/need : (wide?16:compact?14:12)
       label(text,0,bh*.265,Math.max(9,size),'#fff',i?2:3,'center',border,room)
      },L[name]+document.fonts.status)
      ctx.drawImage(back,x-3,y-10,bw+6,bh+20)
      if(i===0 && !this.squeeze(name,t))this.hintIcon={x:x+bw/2,y:y+bh*.36,size:bh*.68}
      else icon(name,x+bw/2,y+bh*.36,bh*(i===0?.68:.62))
      const badgeX=x+bw-5,badgeY=y+5
      if(progress.charges[name]){
       const r=wide?13:9
       oval(badgeX,badgeY+1,r,r,'#ba6d21',hudRim,1)
       oval(badgeX,badgeY,r,r,gradient(badgeY-r,r*2,'#fffef0','#ffe191'),'#e79732',1)
       label(progress.charges[name],badgeX,badgeY,wide?16:13,ink)
      }else video(badgeX,badgeY,wide?25:20)
     })
    ctx.globalAlpha=1
    if(enabled)this.add(name,x,y,bw,bh+4)
   })
   const message=this.until>t?L[this.notice]:e.magnet?L.pick:null
   if(message){
    panel(c-170,btm-46,340,36,16)
    label(message,c,btm-28,message.length>40?11:14,ink,0,'center',ink,322)
   }
 }
 turret(e,g,x,y,a,t,w,h,enabled,offset,muted,rear=false){
  const locked=g.lock>e.s.removed
  // Keep unavailable guns tappable for feedback. Engine.launch still validates the move.
  if(enabled || locked || g.linkId || e.occupancy>=e.limit || e.s.park.includes(g))
   this.add('launch',x-w/2,y-h/2,w,h,g.uid)
  x+=offset
  // The engine also precomputes an opening move for the tutorial.
  const hint=this.hintRequested && e.hint!=null &&
   (g.uid===e.hint || g.linkId && pair(e.s,g)?.some(p=>p.uid===e.hint))
  // Only an explicit hint or the magnet spotlight may light a gun. A ready
  // head used to glow on its own, which read as "tap me" on every frame.
  if(!locked && !muted && (hint || e.magnet)){
   const r=a*(1.06+.05*Math.sin(t*6))
   local(x,y,r,()=>oval(0,0,1,1,glow(0,0,1,'#fff67a','#ffbe1300')))
   oval(x,y,a*.59,a*.59,glow(x,y,a*.6,'#ffd322','#ffde57bc'),'#fff5b1',1.8)
   for(const d of [-1,1])spark(x+a*d*.5,y-a*.43,5+2*Math.sin(t*5+d),'#fffbc8')
  }
   if(enabled && !muted && g.uid===this.hover){y-=1;a*=1.04}
   // The first row keeps full colour; rear rows get the hue-preserving muted
   // sprite inside gun(), so the playable head stays clearly crisper.
   press(x,y,this.squeeze('launch',t,g.uid),()=>gun(x,y,a,g,undefined,{muted,locked,rear}))
  if(locked){
   lock(x+a*.05,y-a*.21,a*.5)
   label(g.lock-e.s.removed,x+a*.05,y+a*.2,a*.4,'#fff6bb',2.2,'center','#50352e')
   return
  }
  if(g.flash>0){
   const b=a*(1.55-g.flash)
   local(x,y,1,()=>{
    ctx.globalAlpha*=Math.min(1,g.flash*2)
    oval(0,0,b/2,b/2,null,'#fff76a',3)
    for(let i=0;i<6;i++){
     ctx.rotate(Math.PI/3)
     poly([0,b*.43,0,b*.6],null,'#fff',3)
    }
   })
  }
 }
 scrollMap(offset){
  this.mapY=Math.max(0,Math.min(this.l.chapters.length*chapterHeight-this.mapHeight,offset))
 }
 showPage(i){this.mapY=i*chapterHeight}
 overlay(e,W,H,wide,progress){
  this.hits.length=0
  const L=this.l,x=W/2,y=H/2
  const winFx=this.r.fx.find(f=>f.type==='win')
  const alpha=this.modal==='win' && winFx?Math.min(1,winFx.age/.32):1
  ctx.globalAlpha=alpha
  box(0,0,W,H,0,'#302036a6')
  if(this.modal==='map'){
   const side=W>H && this.r.h<490
   // Fit one full chapter in landscape and three complete card rows in portrait.
   const a=wide?1.26:side?Math.min(W/540,H/266,1.3/this.scale):Math.min(W/(this.r.w<344?320:344),H/524)
   const mapHeight=this.mapHeight=side?chapterHeight:362
   const mapY=y-(side?0:14*a)
   this.scrollMap(this.mapY)
   local(x,mapY,a,()=>{
    if(side)panel(-262,-125,524,250)
    else if(this.r.w<344)panel(-158,-239,316,144+mapHeight)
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
      box(u,v+2,56,89,11,active?'#e78727':'#b97541')
      box(u,v,56,89,11,active?'#fff1c1':'#fff0d0',active?'#ffaf20':'#deab6d',2)
      box(u+3,v+3,50,51,9,'#efc183')
      preview(levels[id],u+5,v+6,46)
      if(progress.completed.includes(id))poly([u+38,v+7,u+43,v+12,u+51,v+3],null,'#5cff9f',4)
      label(id+1,u+28,v+63,17,ink)
      if(j%5===4)label(L.hard,u+28,v+79,9,'#ce3d54')
      if(!flags.UNLOCK_ALL_FOR_TESTING && id>progress.unlocked){
       box(u+1,v+1,54,60,10,'#0e224699')
       lock(u+28,v+31,26)
      }else{
       const y1=Math.max(v,top),height=Math.min(v+89,bottom)-y1
       if(height*this.mapScale>=44)button('level',dx+u,y1,56,height,id)
      }
     }
    })
    ctx.restore()
    const ratio=mapHeight/(chapterHeight*L.chapters.length)
    box(dx+153,top,5,mapHeight,3,'#dfb278')
    box(dx+153,top+this.mapY*ratio,5,mapHeight*ratio,3,'#a35222')
   })
  }else{
   const win=this.modal==='win'
   const short=H<390
   const half=short?154:182
   panel(x-158,y-half,316,2*half)
   const wave=e.level.wave
   const title=wave?L.waveWin(wave):e.level.id===levels.length-1?L.done:L.win
   const loss=e.s.park.length<e.s.capacity?L.noMoves:L.lost
   label(win?title:loss,x,y-(short?126:143),win && title.length<13?31:23,win?'#a95614':ink,0,'center',ink,294)
   if(!win){
    const a=short?70:88
    preview(e.level,x-a/2,y-a-23,a)
    if(e.canRescue){
     key(x-143,y-6,286,49,green)
     video(x-121,y+18,24)
     const rescue=wave?L.saveWave:L.rescue,clear=wave?L.clearWave:L.clear
     label(e.s.capacity===slots?rescue:clear,x+14,y+18,16,'white',3,'center','#146446',235)
     this.add('rescue',x-143,y-6,286,53)
    }else if(wave)label(L.best(progress.endlessBestWave),x,y+18,18,ink)
    key(x-123,y+57,246,44)
    label(wave?L.restartRun:L.reset,x,y+79,wave?15:18)
    this.add(wave?'restartRun':'reset',x-123,y+57,246,48)
    const mapY=y+(short?128:137)
    label(L.map,x,mapY,17,'#883d18')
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
   const mapTop=y+(short?101:108)
   key(x-123,mapTop,246,45)
   label(L.map,x,mapTop+22,18,'white',2,'center','#235db8')
   this.add('map',x-123,mapTop,246,50)
  }
 }
}
