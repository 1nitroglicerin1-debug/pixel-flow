import {palette} from './config.js'
import {sprites,getMutedSprite} from './assets.js'
export let ctx
export const ink='#602f1c'
export function box(x,y,w,h,r,fill,line,width=1){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r)
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(line){ctx.lineWidth=width;ctx.strokeStyle=line;ctx.stroke()}
}
// Gradients use local coordinates. Bound the cache even when scrolling the map.
const gradients=new Map()
function remember(key,g){
 if(gradients.size>=512)gradients.clear()
 gradients.set(key,g)
 return g
}
export function gradient(y,h,a,b,c,d,e){
 const key=y+':'+h+':'+a+b+(c||'')+(d||'')+(e||'')
 const cached=gradients.get(key)
 if(cached)return cached
 const g=ctx.createLinearGradient(0,y,0,y+h)
 const n=e?4:d?3:c?2:1
 g.addColorStop(0,a);g.addColorStop(1/n,b)
 if(c)g.addColorStop(2/n,c)
 if(d)g.addColorStop(3/n,d)
 if(e)g.addColorStop(1,e)
 return remember(key,g)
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
// The same paint is used for tiles, miniatures, turrets and their shots.
export const paint={...palette,R:'#fa2d29',G:'#5edf22',T:'#9a4b0f',W:'#eeeff2',
 Y:'#ffcf16',O:'#ff7811',P:'#ee59b4',B:'#159bfb',K:'#5444cd'}
const facets={
 [paint.R]:['#fa2d29','#b3080b','#ff8980','#810509'],
 [paint.G]:['#5edf22','#1c760f','#a7ff6a','#155306'],
 [paint.T]:['#9a4b0f','#572103','#ce8147','#451702'],
 [paint.W]:['#eeeff2','#9da4b1','#ffffff','#685e5c']
}
export function cube(x,y,s,c,armor=0){
 const [face,foot,shine,edge]=facets[c] || [c,shade(c,-.33),shade(c,.49),shade(c,-.55)]
 local(x,y,s/100,()=>{
  box(-47,-38,96,90,16,'#642f1966')
  box(-47,-46,94,93,15,gradient(-46,93,face,foot,foot),edge,3.2)
  box(-45,-46,90,83,14,gradient(-46,83,shine,face,shade(face,-.12)))
  box(-41,-41,82,74,11,gradient(-41,74,shade(face,.15),face,shade(face,-.04)))
  box(-34,-42,66,5,3,gradient(-42,5,shine,'#ffffff11'))
  poly([-39,5,-39,-25,-36,-35,-28,-39,19,-39],null,'#ffffff21',3)
  poly([-36,-30,-34,-35,-31,-36],null,'#ffffffad',5)
  poly([32,34,37,29],null,'#ffffff35',3)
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
  box(-14,-10,28,21,6,gradient(-10,21,'#fff4aa','#ffb332'),'#80440f',2)
  poly([-4,-6,6,0,-4,6],'#914514')
  for(const a of [-11,8])for(const b of [-6,-1,4])box(a,b,3,3,1,'#9b531b')
 })
}
// Door left ajar with a fat arrow leaving it: "exit back to campaign".
// Drawn in the caller's icon space (already scaled so 40 = icon size).
export function exitIcon(){
 const bar=5.4,head=9
 ctx.lineCap='butt'
 ctx.beginPath()
 ctx.moveTo(-3,-13);ctx.lineTo(14,-13);ctx.lineTo(14,13);ctx.lineTo(-3,13)
 ctx.lineWidth=bar;ctx.strokeStyle='#fff';ctx.stroke()
 ctx.lineCap='round'
 ctx.beginPath();ctx.moveTo(5,0);ctx.lineTo(-6,0)
 ctx.lineWidth=bar;ctx.strokeStyle='#fff';ctx.stroke()
 poly([-20,0,-6,-head,-6,head],'#fff')
}
export function oval(x,y,rx,ry,fill,line,width=1){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI)
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(line){ctx.lineWidth=width;ctx.strokeStyle=line;ctx.stroke()}
}
export function glow(x,y,r,center,edge){
 const key='r'+x+':'+y+':'+r+':'+center+edge
 const cached=gradients.get(key)
 if(cached)return cached
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,center);g.addColorStop(1,edge)
 return remember(key,g)
}
function ammoLabel(g,x,y,font,muted=false){
 const white=!g.hidden && g.c==='W'
 const light=muted?'#cdd6df':'#fff'
 const dark='#57403a'
 label(g.hidden?'?':g.ammo,x,y,font,white?dark:light,white?4.5:5.5,'center',white?light:dark)
}
export function gun(x,y,size,g,angle,{muted,locked,rear}={}){
 const top=angle!==undefined
 const key=top?'cannontop_'+g.c:'cannon34_'+(locked || g.hidden?'hidden':g.c)
 // Rear rows reuse the same hue-preserving muted plate as the parking lot, so
 // the playable head keeps full saturation and the deeper rows stay nameable.
 const image=muted || rear?getMutedSprite(key):sprites.get(key)
 if(!image){
  if(top)drawGun(x,y,size,g,angle)
  else local(x+.06*size,y+.035*size,1,()=>{
   if(rear)ctx.globalAlpha*=.82
   drawGun(0,0,size,g,-1.02,0,locked)
  })
  return
 }
 const kick=top?g.recoil||0:0
 local(x,y,size/100,()=>{
  // The barrel points up in the top view. Rotate only the image, then
  // project the centre of its breech into screen-aligned coordinates.
  const d=top?144:136
  let tx=d*.04,ty=-d*.135
  if(top){
   const back=kick*7,stretch=1-kick*.09
   local(0,0,1,()=>{
    ctx.translate(0,back)
    ctx.scale(1+kick*.035,stretch)
    ctx.drawImage(image,-d/2,-d/2,d,d)
   },angle)
   const offset=back+d*.17*stretch
   tx=-Math.sin(angle)*offset
   ty=Math.cos(angle)*offset
  }else{
   // Rear artwork is already muted; a light alpha dip is enough to recede.
   const alpha=ctx.globalAlpha
   if(rear)ctx.globalAlpha*=.9
   ctx.drawImage(image,-d/2,-d/2,d,d)
   ctx.globalAlpha=alpha
  }
  if(locked)return
  const double=!g.hidden && g.ammo>=10
  const font=top?(double?42:52):(double?39:46)
  ammoLabel(g,tx,ty,font,muted || rear)
 })
}
function drawGun(x,y,size,g,angle,carriage=angle,locked=false){
 const c=locked || g.hidden?'#8aa5bf':paint[g.c],kick=g.recoil||0
 const white=!locked && !g.hidden && g.c==='W'
 const rim=white?'#313752':'#461f18',dark=white?'#8590ab':shade(c,-.54)
 const trim=(y,h)=>white?gradient(y,h,'#fff','#b3bdd3','#606984','#dde3ee'):
  gradient(y,h,'#fff9b4','#ffc344','#ad510e','#ffca68')
 local(x,y,size/100,()=>{
  oval(0,28,58,27,'#53250d52')
  local(0,0,1,()=>{
   // Axle and matching bronze hubs turn with the carriage.
   box(-52,7,104,30,10,gradient(7,30,'#f8b558','#8a411e','#4c1d16'),rim,4)
   for(const d of [-1,1])local(d*43,24,1,()=>{
    oval(0,0,18,28,gradient(-26,52,'#ffb96c','#b8602c','#6a2c17'),rim,3.5)
    oval(d*5,-1,14,24,gradient(-23,44,'#ffe19a','#d78b44','#8d3917'),'#783010',2.5)
    oval(d*6,0,9,14,'#854020','#ffbb67',2)
    oval(d*6,-1,6,9,trim(-10,18),rim,2)
   })
   oval(0,2,46,44,trim(-42,88),rim,4)
  },carriage)
  oval(0,-2,43,42,glow(-13,-22,61,shade(c,.44),dark),rim,3)
  oval(-2,-6,39,36,glow(-14,-24,57,shade(c,.44),c))
  oval(-2,-5,40,38,gradient(-43,76,'#ffffff44','#ffffff00',dark))
  oval(10,-26,13,6,gradient(-32,13,'#fff9','#fff0'))
  oval(25,-20,4,3,'#fffa')
  ctx.beginPath();ctx.arc(0,-2,36,3.54,4.35)
  ctx.strokeStyle='#ffffffb0';ctx.lineWidth=5;ctx.stroke()
  local(0,0,1,()=>{
   // Foreshortened cone, breech band and a recessed bore.
   ctx.translate(0,kick*15+4)
   oval(0,-23,27,16,trim(-39,32),rim,3)
   const tube=ctx.createLinearGradient(-29,0,29,0),bands=[dark,c,shade(c,.48),c,dark]
   bands.forEach((v,i)=>tube.addColorStop(i/4,v))
   poly([-22,-21,-29,-57,29,-57,22,-21,14,-16,0,-14,-14,-16],tube,rim,3)
   oval(0,-49,31,22,trim(-71,44),rim,3.5)
   oval(0,-57,31,23,gradient(-80,46,'#fff9b4','#ffc344','#ad510e','#ffca68'),rim,3.5)
   oval(0,-57,22,16,gradient(-73,32,dark,'#271419','#0e101d'),'#fff1a7',2.5)
   oval(0,-54,16,11,gradient(-65,22,'#150c17','#361726'))
   poly([-24,-64,-19,-69,-12,-72],null,'#fffde1',4)
  },angle)
  if(!locked)local(-Math.sin(angle)*13,Math.cos(angle)*13,1+.11*Math.sin(kick*Math.PI),()=>{
   ammoLabel(g,0,0,g.ammo>=10?39:51)
  })
 })
}
// ---------------------------------------------------------------- chain links
// A linked pair is joined by a stamped metal chain. Each link is a cached
// bitmap (64x36 class), so the hot rAF loop only issues drawImage calls and
// allocates nothing. No shadowBlur anywhere: depth comes from a second pass
// shifted by (+1.5px, +2.5px) in translucent umber.
const chainSprites=new Map()
const chainPalette={
 ready:{top:'#fff3b0',mid:'#f5b935',low:'#b56812',edge:'#381d0a'},
 waiting:{top:'#cfa264',mid:'#8f5f28',low:'#563514',edge:'#2a1507'}
}
const CHAIN_W=64,CHAIN_H=36

// Three stamps per state, built once and reused every frame. The sampler gets
// a ready-made object, so the rAF loop performs no lookups or allocations.
const chainSets={}
function chainSet(state){
 const cached=chainSets[state]
 if(cached)return cached
 return chainSets[state]={oval:chainStamp('oval',state),pin:chainStamp('pin',state),shackle:chainStamp('shackle',state)}
}
function chainStamp(kind,state){
 const key=kind+':'+state
 const cached=chainSprites.get(key)
 if(cached)return cached
 const p=chainPalette[state] || chainPalette.waiting
 const w=kind==='pin'?CHAIN_W*.44:CHAIN_W,h=CHAIN_H
 const c=document.createElement('canvas')
 c.width=Math.ceil(w*3);c.height=Math.ceil(h*3)
 const g=c.getContext('2d')
 g.setTransform(c.width/w,0,0,c.height/h,w/2,h/2)
 g.lineJoin=g.lineCap='round'

 // Shape of the opening: every plate has a real hole, so the metal reads
 // as a cast link with thickness instead of a flat blob.
 const ring=kind==='pin'?[-7,-12,14,24,6]:kind==='shackle'?[-6,-5,12,10,5]:[-15,-6,30,12,6]
 const outer=kind==='pin'?[-9,-14,18,28,7]:kind==='shackle'?[-16,-15,32,30,12]:[-27,-14,54,28,13]

 // 1) hard shadow pass, offset only
 g.save()
 g.translate(1.5,2.5)
 g.globalAlpha=.42
 g.fillStyle='#1c0e06'
 g.beginPath()
 g.roundRect(outer[0],outer[1],outer[2],outer[3],outer[4])
 g.fill()
 g.globalCompositeOperation='destination-out'
 g.beginPath()
 g.roundRect(ring[0],ring[1],ring[2],ring[3],ring[4])
 g.fill()
 g.restore()

 // 2) shaded body
 const grad=g.createLinearGradient(0,-16,0,16)
 grad.addColorStop(0,p.top);grad.addColorStop(.5,p.mid);grad.addColorStop(1,p.low)
 g.beginPath()
 g.roundRect(outer[0],outer[1],outer[2],outer[3],outer[4])
 g.fillStyle=grad
 g.fill()

 // 3) rolled rim
 g.lineWidth=4.5;g.strokeStyle=p.edge
 g.beginPath()
 g.roundRect(outer[0]+1,outer[1]+1,outer[2]-2,outer[3]-2,outer[4]-1)
 g.stroke()

 // 4) punch the opening through both passes
 g.globalCompositeOperation='destination-out'
 g.beginPath()
 g.roundRect(ring[0],ring[1],ring[2],ring[3],ring[4])
 g.fill()
 g.globalCompositeOperation='source-over'

 // 5) inner wall of the opening + top glint of the polished face
 g.lineWidth=3.4;g.strokeStyle=p.edge
 g.beginPath()
 g.roundRect(ring[0],ring[1],ring[2],ring[3],ring[4])
 g.stroke()
 g.beginPath()
 if(kind==='pin'){g.moveTo(-4,-11);g.lineTo(4,-11)}
 else if(kind==='shackle'){g.moveTo(-10,-11);g.quadraticCurveTo(0,-14,10,-11)}
 else{g.moveTo(-20,-10);g.quadraticCurveTo(0,-13,20,-10)}
 g.lineWidth=2.8;g.strokeStyle=kind==='pin'?p.top:'#ffffff';g.globalAlpha=.72;g.stroke();g.globalAlpha=1

 chainSprites.set(key,c)
 return c
}

// Sample a polyline at even steps and stamp alternating links along it.
function chainPath(pts,spacing,sprites,sx,sy,scale){
 let acc=0,index=0
 for(let i=1;i<pts.length;i++){
  const ax=pts[i-1][0],ay=pts[i-1][1],bx=pts[i][0],by=pts[i][1]
  const len=Math.hypot(bx-ax,by-ay)
  if(len<.001)continue
  let dist=acc
  while(dist<len){
   const t=dist/len
   const px=ax+(bx-ax)*t,py=ay+(by-ay)*t
   const angle=Math.atan2(by-ay,bx-ax)
   const sprite=index%2?sprites.pin:sprites.oval
   const w=sprite.width/3*(sprite===sprites.oval?1:.86)*scale
   const h=sprite.height/3*(sprite===sprites.oval?1:.86)*scale
   ctx.save()
   ctx.translate(sx+px,sy+py)
   ctx.rotate(sprite===sprites.oval?angle:angle*1.58)
   ctx.drawImage(sprite,-w/2,-h/2,w,h)
   ctx.restore()
   dist+=spacing
   index++
  }
  acc=dist-len
 }
 return index
}

// One link line from lug to lug. Same row: a shallow sagging arc. Different
// rows: a route out through the lane gutter with rounded turns. When the
// partner is still hidden deeper in the queue only a 3-link stub is drawn
// downward and clipped at the queue edge, so it never crosses the plate.
function chainLink(link){
 const [a,b]=link.points
 if(!a || !b || !a.visible && !b.visible)return
 const state=link.state==='ready'?'ready':'waiting'
 const sprites=chainSet(state)
 const scale=Math.max(.62,Math.min(1.12,a.a/44))
 const spacing=Math.max(12,a.a*.30)
 const pulse=link.pulse?1+.1*Math.min(1,Math.max(0,1-link.pulse.age/.46)):1
 const head=a.visible?a:b,tail=a.visible?b:a
 const pts=[]
 const push=(x,y)=>pts.push([x,y])
  if(!head.visible || !tail.visible){
   // Hidden partner sits behind the queue edge: draw a 2-3 link stub heading
   // toward that edge and clip it at the head's own row so nothing leaks over
   // the wood plate or the scroll pill.
   const down=tail.y>=head.y
   const endY=head.y+(down?1:-1)*spacing*2.6
   push(head.x,head.y)
   push((head.x+head.seam)/2,head.y+(endY-head.y)*.5)
   push(head.seam,endY)
   const x0=Math.min(head.x,head.seam)-a*.7,x1=Math.max(head.x,head.seam)+a*.7
   const y0=Math.min(head.y,endY)-a*.6,y1=Math.max(head.y,endY)+a*.6
   ctx.save()
   ctx.beginPath()
   ctx.rect(x0,y0,x1-x0,y1-y0)
   ctx.clip()
   chainPath(pts,spacing,sprites,0,0,scale*pulse)
   const s=Math.max(.56,Math.min(1.05,head.a/44))*pulse
   const w=sprites.shackle.width/3*s,h=sprites.shackle.height/3*s
   ctx.save()
   ctx.translate(head.x,head.y+head.a*.43)
   ctx.rotate(-.3)
   ctx.drawImage(sprites.shackle,-w/2,-h/2,w,h)
   ctx.restore()
   ctx.restore()
   return
  }
 const deep=Math.abs(tail.y-head.y)>Math.min(head.a,tail.a)*.9
 push(head.x,head.y)
 if(deep){
  // Rounded detour: out to the gutter, turn, run down, turn back in.
  const from=head.seam,to=tail.seam
  const y0=head.y,y1=tail.y
  const bend=Math.min(12,Math.abs(y1-y0)*.32)
  const turn=Math.min(13,Math.abs(to-from)*.45)
  const d=Math.sign(to-from)||1
  push(from-d*turn*.15,y0+bend*.25)
  push(from+d*turn*.55,y0+bend)
  push(to-d*turn*.55,y1-bend)
  push(to+d*turn*.15,y1-bend*.25)
 }else{
  // Shallow sag: interior samples bow downward a few units.
  const sag=Math.min(8,Math.abs(tail.x-head.x)*.11)
  for(let i=1;i<5;i++){
   const t=i/5
   push(head.x+(tail.x-head.x)*t,head.y+(tail.y-head.y)*t+Math.sin(t*Math.PI)*sag)
  }
 }
 push(tail.x,tail.y)
 chainPath(pts,spacing,sprites,0,0,scale*pulse)
 // Cast mounting lugs sit in the lower zone of the carriage, clear of the
 // ammo number above and the padlock drawn beside the gun.
 const lugs=[a,b]
 for(const p of lugs){
  if(!p.visible)continue
  const s=Math.max(.56,Math.min(1.05,p.a/44))*pulse
  const w=sprites.shackle.width/3*s,h=sprites.shackle.height/3*s
  ctx.save()
  ctx.translate(p.x,p.y+p.a*.43)
  ctx.rotate(-.3)
  ctx.drawImage(sprites.shackle,-w/2,-h/2,w,h)
  ctx.restore()
 }
}

const skies=[
 ['#2388e5','#76bedf','#f9e0a6','#ffe9ae','#ffdc90'],
 ['#e5466d','#ffbc8f','#fff2c0','#ffbe82','#ff9576'],
 ['#009eac','#baf7de','#fffccb','#bde876','#70d294'],
 ['#6444cd','#d5baff','#ffd2d5','#b69dde','#9888d5'],
 ['#007bc9','#8bfff1','#dbffcf','#41d9ca','#00b9d1'],
 ['#f16a2a','#ffe48f','#fff2cf','#ffcb75','#eca75d'],
 ['#140e5f','#4836ad','#bb80eb','#6846b9','#48349a'],
 ['#0d0a37','#302279','#803eba','#42217b','#2d1c66']
]
export function spark(x,y,r,c){
 local(x,y,r,()=>poly(sparkPoints,c))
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
  ctx.fillStyle=gradient(-100,105,'#fff','#ffffffdc','#ffffff00')
  ctx.fill()
 })
}
function sky(w,h,k,wave){
 const [top,mid,base,far,near]=skies[k],night=k>=6,u=Math.min(w,h)
 const portrait=h>w
 const skyPaint=k===0?gradient(0,h,portrait?'#2284e9':top,'#309ce7',portrait?'#8dcee1':mid,
  '#ffefbf',portrait?'#fedf95':base):gradient(0,h,top,mid,base)
 box(0,0,w,h,0,skyPaint)
 if(k===0){
  local(w*.5,h*.56,1,()=>{
   ctx.scale(w,h)
   box(-.5,-.56,1,1,0,glow(0,0,.59,'#a4ffffa3','#96faff00'))
  })
  // Two translucent contours soften the edge on the half-size sky.
  for(const d of [0,1])for(const [b,z] of [[.31,1],[.35,.76],[.71,1.26],[.81,1.3]]){
   const y=h*(b-.024*d),scale=u/565*z
   cloud(w*d,y,scale*1.05,portrait?.07:.23)
   cloud(w*d,y,scale*.97,portrait?.12:.42)
  }
 }
 const x=w*(k===1?.83:.15),y=h*(k===1?.54:.24)
 const halo=ctx.createRadialGradient(x,y,0,x,y,u*.58)
 halo.addColorStop(0,night?'#f68cff66':'#fff5b999')
 halo.addColorStop(1,'#ffffff00')
 if(k)box(0,0,w,h,0,halo)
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
 for(let i=0;i<(night?135:24);i++){
  const a=night?random()*w:w*(i%2?.96-random()*.24:.04+random()*.24)
  const b=h*(night?random():.20+random()*.53),s=u*(.006+random()*(night?.006:.014))
  if(i%3===0 || night && i%4===0){
   box(a-2*s,b-2*s,4*s,4*s,0,glow(a,b,s*2,'#fff6a080','#fff6a000'))
   spark(a,b,s,'#fff9c1')
  }else if(night)box(a,b,s*.24,s*.24,s,'#fff7e6bf')
  else local(a,b,s,()=>{
   ctx.beginPath();ctx.moveTo(-.9,-.6);ctx.quadraticCurveTo(-.45,.38,.9,.42)
   ctx.lineWidth=.68;ctx.strokeStyle=['#ffd050','#3ee0fe','#ff7094','#4896df'][i%4];ctx.stroke()
  },random()*4)
 }
 if(!k)for(const d of [-1,1]){
  const cx=w*(.5+d*(portrait?.42:.23))
  for(const yy of [.36,.49])spark(cx+d*u*(yy-.4)*.23,h*yy,u*.019,'#fffad1')
 }
 if(k>0 && k!==7){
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
// Each named piece owns at most one bitmap. Animate its transform on screen.
const art=new Map()
export function bitmap(name,w,h,scale,draw,version){
 const cached=art.get(name)
 const width=Math.ceil(w*scale),height=Math.ceil(h*scale)
 const c=cached?.canvas??document.createElement('canvas')
 if(cached && c.width===width && c.height===height && cached.w===w && cached.h===h && cached.version===version)return c
 c.width=width;c.height=height
 const screen=ctx
 try{
  ctx=c.getContext('2d')
  ctx.setTransform(width/w,0,0,height/h,width/2,height/2)
  ctx.lineJoin=ctx.lineCap='round'
  draw()
 }finally{ctx=screen}
 art.set(name,{canvas:c,w,h,version})
 return c
}
function boardFrame(){
 ctx.translate(-500,-500)
 box(-2,-2,1004,1002,79,'#865124')
 box(0,14,1000,995,78,'#5e2a1238')
 box(0,7,1000,993,77,gradient(0,995,'#ffec9e','#eea647','#bc611f'),'#854521',5)
 box(1,0,998,989,76,gradient(0,989,'#fff2af','#fed679','#efad48','#ffe48a','#f7b347'),'#fff1ab',3)
 box(17,17,966,957,60,gradient(17,957,'#243249','#4c5c79','#39445d'),'#6a3d24',5)
}
function beltPlate(){
 box(-34,-40,68,80,4,gradient(-41,82,'#1c2639','#465570','#536681','#42506a','#222d46'),'#202c43',2)
 poly([-31,-36,30,-36,32,33],null,'#99a1ad7a',2)
}
function beltArrow(){
 poly([-19,-26,2,-26,21,0,2,26,-19,26,-1,0],gradient(-30,55,'#fff2ad','#fddf8e','#ffbd4f'),'#53331f',2.4)
 poly([-16,-24,1,-24,18,-1],null,'#fff2b0',3)
}
function beltSegment(){
 beltPlate()
 beltArrow()
}
// In the board's 1000-unit square, share the same grid and track with the effects.
const standardBoard={inset:128,track:63,belt:1}
const portraitBoard={inset:96,track:53,belt:.8}
// All boards of this shape share the same local track. Consumers unpack
// the result immediately, so guns and effects can reuse one scratch point.
function boardPath(n,portrait){
 const {inset,track,belt}=portrait?portraitBoard:standardBoard
 const unit=(1000-2*inset)/n,far=1000-track
 const grid=Array.from({length:n},(_,i)=>inset+(i+.5)*unit)
 const point={x:0,y:0,angle:0}
 function position(p){
  p=Math.max(0,Math.min(p,4*(n+1)))
  const side=Math.floor(p/(n+1))%4,k=p%(n+1)
  const z=k<1?track+(grid[0]-track)*k:k>n?grid[n-1]+(far-grid[n-1])*(k-n):inset+(k-.5)*unit
  const corner=k<1 && p>=1?(k-1)/2:k>n?(k-n)/2:0
  point.angle=-(side+corner)*Math.PI/2
  point.x=side===0?z:side===1?far:side===2?1000-z:track
  point.y=side===0?far:side===1?1000-z:side===2?track:z
  return point
 }
 return {n,portrait,inset,track,belt,far,unit,grid,position}
}
// Rotate one shared set of vertices per frame while keeping the lighting fixed.
const gear=[],teeth=new Float64Array(80)
for(let j=0;j<10;j++)for(const [f,r] of [[0,37],[.14,46],[.44,46],[.58,37]]){
 const theta=(j+f)*Math.PI/5
 gear.push(r*Math.cos(theta),r*Math.sin(theta))
}
const sparkPoints=[0,-1,.26,-.26,.83,0,.26,.26,0,1,-.26,.26,-.83,0,-.26,-.26]
const confetti=[paint.Y,paint.B,paint.W,paint.P]
export class Renderer{
 constructor(canvas){
  this.canvas=canvas
  ctx=canvas.getContext('2d',{alpha:false})
  this.fx=[]
  this.coarse=matchMedia('(pointer:coarse)')
 }
 // Decide once per viewport. Slow frames (especially the first raster) must
 // never feed back into canvas allocation or invalidate unrelated artwork.
 pick(w,h){
  const budget=this.coarse.matches?250000:3000000
  return Math.max(1,Math.min(devicePixelRatio||1,2,Math.sqrt(budget/(w*h))))
 }
 resize(){
  const c=this.canvas,{width:w,height:h}=c.getBoundingClientRect()
  if(!w || !h)return false
  const d=this.pick(w,h)
  if(w===this.w && h===this.h && d===this.dpr)return false
  if(w!==this.w || h!==this.h)this.bg=null
  this.w=w;this.h=h;this.dpr=d
  const width=Math.round(w*d),height=Math.round(h*d)
  if(c.width!==width)c.width=width
  if(c.height!==height)c.height=height
  ctx.setTransform(width/w,0,0,height/h,0,0)
  ctx.lineJoin=ctx.lineCap='round'
  return true
 }
 // The HUD is transparent over the moving board. Reuse its backing store
 // between updates, matching the screen transform even at fractional DPR.
 paintHud(draw){
  const screen=ctx,c=this.hud??=document.createElement('canvas')
  if(c.width!==this.canvas.width)c.width=this.canvas.width
  if(c.height!==this.canvas.height)c.height=this.canvas.height
  try{
   ctx=c.getContext('2d')
   ctx.resetTransform()
   ctx.clearRect(0,0,c.width,c.height)
   ctx.setTransform(screen.getTransform())
   ctx.lineJoin=ctx.lineCap='round'
   draw()
  }finally{ctx=screen}
  return c
 }
 scenery(level,t){
  const k=level.wave?7:level.chapter,wave=level.wave||0
  if(!this.bg || k!==this.theme || wave!==this.wave){
   this.theme=k;this.wave=wave
   const width=Math.ceil(this.w/2),height=Math.ceil(this.h/2),screen=ctx
   const c=this.bg??=typeof OffscreenCanvas==='function'?new OffscreenCanvas(width,height):
    Object.assign(document.createElement('canvas'),{width,height})
   try{
    ctx=c.getContext('2d',{alpha:false})
    ctx.setTransform(width/this.w,0,0,height/this.h,0,0)
    sky(this.w,this.h,k,wave)
   }finally{ctx=screen}
  }
  ctx.drawImage(this.bg,0,0,this.w,this.h)
  for(let i=0;i<6;i++){
   const p=t*1.35+i*2.7
   spark(this.w*(.04+i*.183),this.h*(.16+(i*7%5)*.165)+Math.sin(p*.43)*10,6+4*Math.sin(p),'#ffffefdc')
  }
 }
 advanceEffects(dt){
  let alive=0
  for(const f of this.fx){
   f.age+=dt
   if(f.age<(f.type==='win'?1.65:f.type==='unlock'?.6:.46))this.fx[alive++]=f
  }
  this.fx.length=alive
 }
 effect(type,data){
  if(['win','launch','miss','blocked','pop','crack','burst','unlock'].includes(type))this.fx.push({type,...data,age:0,first:true})
 }
 slotOffset(i,uid){
  const f=this.fx.findLast(v=>v.type==='miss' && v.slot===i && v.uid===uid)
  return f?Math.sin(f.age*86)*4.5*(1-f.age/.46)**2:0
 }
 slotFlash(i,uid,x,y,a){
  const f=this.fx.findLast(v=>v.type==='miss' && v.slot===i && v.uid===uid)
  if(!f)return
  const scale=ctx.getTransform().a,side=a+36/scale
  const flash=bitmap('miss',side,side,scale,()=>{
   ctx.shadowColor='#ff4929';ctx.shadowBlur=10
   box(-a/2,-a/2,a,a,10,'#ff541972','#ff6323',5)
   box(-a/2+2,-a/2+2,a-4,a-4,9,null,'#ffe774',2)
  })
  ctx.save()
  ctx.globalAlpha=1-f.age/.46
  ctx.drawImage(flash,x-side/2,y-side/2,side,side)
  ctx.restore()
 }
 linkPulse(id){
  return id && this.fx.findLast(f=>f.type==='blocked' && f.linkId===id)
 }
 links(points){
  for(const [id,link] of points){
   chainLink({points:link.points,state:link.state,pulse:this.linkPulse(id)})
  }
 }
 tiles(cells,n,transform,inset){
  // The board's 1000 local units include both the UI scale and the canvas DPR.
  const pixels=Math.round(1000*transform.a)
  if(!this.plate || this.plate.width!==pixels || this.gridSize!==n || this.inset!==inset){
   this.plate??=document.createElement('canvas')
   this.plate.width=this.plate.height=pixels
   this.gridSize=n
   this.inset=inset
   this.lastCells=new Array(cells.length)
   this.plateCtx=this.plate.getContext('2d')
   this.plateCtx.setTransform(pixels/1000,0,0,pixels/1000,0,0)
   this.plateCtx.lineJoin=this.plateCtx.lineCap='round'
   const screen=ctx
   ctx=this.plateCtx
   if(inset===portraitBoard.inset){
    box(80,80,840,834,32,gradient(80,834,'#fff5b4','#f9c25e','#ffc962'),'#292d3c',5)
    box(85,85,830,824,28,null,'#ffe593',3)
    box(90,90,820,816,20,gradient(90,816,'#b16b35','#ffdfa0','#ffe9b7'),'#9d5328',4)
   }else{
    box(96,96,808,800,41,gradient(96,800,'#fff5b4','#f9c25e','#ffc962'),'#292d3c',5)
    box(102,102,796,786,36,null,'#ffe593',4)
    box(113,113,774,762,28,gradient(113,762,'#b16b35','#ffdfa0','#ffe9b7'),'#9d5328',5)
    box(119,120,762,753,23,gradient(120,754,'#de9d60','#ffe2ab','#ffdfa6'))
   }
   ctx=screen
  }
  // Cells are immutable. Repaint only sockets whose contents changed.
  const screen=ctx,unit=(1000-2*inset)/n
  ctx=this.plateCtx
  for(let i=0;i<cells.length;i++){
   const b=cells[i]
   if(this.lastCells[i]===b)continue
   this.lastCells[i]=b
   const x=inset+(i%n+.5)*unit,y=inset+(Math.floor(i/n)+.5)*unit
   // Bake the socket and each colour/armour combination once per tile size.
   const armor=b?.armor?b.hp:0
   const tilePixels=unit*this.plate.width/1000
   const stamp=bitmap('tile-'+(b?b.c+armor:'empty'),100,100,2*tilePixels/100,()=>{
    box(-50,-50,100,100,0,'#ffdfa6')
    box(-46,-45,92,92,14,'#ffeab9')
    box(-46,-46,92,91,14,gradient(-46,91,'#e9bd8c','#f2c781','#f4c985'))
    if(b)cube(0,0,99,paint[b.c],armor)
   })
   ctx.drawImage(stamp,x-unit/2,y-unit/2,unit,unit)
  }
  ctx=screen
  // Blit at native resolution, including on fractional landscape scales.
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
      box(-3,-2,6+i%4,4,1,confetti[(i+k)%4])
     },a+age*3)
    }
   })
  }
 }
 board(e,x,y,size,t,portrait=false){
  const {n,cells}=e.s
  if(this.path?.n!==n || this.path.portrait!==portrait)this.path=boardPath(n,portrait)
  const {inset,track,belt,far,unit,grid,position}=this.path
  const shock=this.fx.find(f=>f.type==='crack' && f.age<.12)
  const kick=shock?Math.sin(95*shock.age)*(.12-shock.age)*size*.05:0
  local(x+kick,y-kick*.7,size/1000,()=>{
   const transform=ctx.getTransform(),scale=transform.a
   const frame=bitmap('board',1012,1024,scale,boardFrame)
   ctx.drawImage(frame,-6,-12,1012,1024)
   const segment=bitmap('belt',74,86,scale,beltSegment)
   const plate=bitmap('plate',74,86,scale,beltPlate)
   const arrow=bitmap('arrow',74,86,scale,beltArrow)
   const beltY=far-499-43*belt,start=-410+(t*.72)%1*68
   for(let k=0;k<4;k++)local(500,500,1,()=>{
    for(let i=0;i<13;i++){
     const a=start+i*68
     const edge=(portrait?404:387)-Math.abs(a)
     if(edge<0)continue
     ctx.drawImage(edge>=12?segment:plate,a-37,beltY,74,86*belt)
     if(edge<12){
      ctx.globalAlpha=edge/12
      ctx.drawImage(arrow,a-37,beltY,74,86*belt)
      ctx.globalAlpha=1
     }
    }
   },-k*Math.PI/2)
   const cos=Math.cos(t*1.1),sin=Math.sin(t*1.1)
   for(let i=0;i<gear.length;i+=2){
    teeth[i]=gear[i]*cos-gear[i+1]*sin
    teeth[i+1]=gear[i]*sin+gear[i+1]*cos
   }
   // Both adjacent runs must be behind the corner gear.
   for(let k=0;k<4;k++)local(500,500,1,()=>{
    local(track-499,498-track,belt,()=>{
     oval(0,3,48,48,'#18273c')
     poly(teeth,gradient(-45,90,'#ecfaff','#a0bcd5','#6482a5','#afcce8'),'#1a283c',3)
     oval(0,0,32,32,glow(-10,-16,48,'#eefaff','#7191b6'))
     oval(0,0,23,23,glow(-8,-10,32,'#fff7b4','#e7891e'),'#533627',3)
     oval(-7,-10,7,4,'#fffbc481')
    })
   },-k*Math.PI/2)
   this.tiles(cells,n,transform,inset)
   for(const g of e.active){
    if(g.pos<0)continue
    const {x:a,y:b,angle:r}=position(g.pos)
    const i=e.target(g)
    if(i>=0){
     const u=grid[i%n],v=grid[Math.floor(i/n)]
     box(u-unit*.45,v-unit*.45,.9*unit,.9*unit,unit*.09,null,'#fff',5)
     poly([a,b,u,v],null,'#ffffff69',3)
    }
    const launch=this.fx.findLast(f=>f.type==='launch' && f.uid===g.uid && f.age<.18)
    const phase=launch?launch.age/.18:1
    if(launch){
     const d=(76+phase*76)*belt
     ctx.save()
     ctx.globalAlpha=(1-phase)**2
     box(track-d/2,far-d/2,d,d,d/2,null,paint[g.c],7)
     ctx.restore()
    }
    const bounce=Math.sin(phase*Math.PI*2)*(1-phase)*.32
    local(a,b,1,()=>{
     ctx.scale(1+bounce,1-bounce)
     gun(0,0,100*belt,g,r)
    })
   }
   for(const f of this.fx){
    if(f.type!=='pop' && f.type!=='crack' && f.type!=='burst')continue
    const {x:a,y:b,angle}=position(f.j??f.pos)
    const u=f.i==null?a:grid[f.i%n],v=f.i==null?b:grid[Math.floor(f.i/n)],z=f.age/.46
    const mx=a+Math.sin(angle)*69*belt,my=b-Math.cos(angle)*69*belt
    ctx.save()
    if(f.i!=null && (f.first || f.age<.11)){
     ctx.globalAlpha=f.first?1:1-f.age/.11
     const beam=[mx,my,u,v]
     poly(beam,null,paint[f.c]+'55',27)
     poly(beam,null,paint[f.c],14)
     poly(beam,null,'#fff',4)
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
      box(-9,-7,18,18,3,shade(paint[f.c],-.48))
      box(-9,-10,18,16,3,k%4?paint[f.c]:'#fff')
      box(-7,-9,12,3,1,'#ffffffaa')
     },theta+z*8)
    }
    ctx.restore()
   }
  })
 }
}
