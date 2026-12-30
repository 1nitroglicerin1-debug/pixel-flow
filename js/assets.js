import {palette} from './config.js'

export const sprites=new Map()
const mutedSprites=new Map()

// Deepen and cool the artwork instead of bleaching it. The old 42% grey wash
// collapsed cyan, white and yellow into the same mud, so the next two moves
// could not be read. White stays the brightest plate and pink is pushed into a
// clearly purple hue, otherwise W reads as pale blue and P drifts into R.
const mutedLook={
 W:{filter:'saturate(1.30) brightness(.955) contrast(.96)',wash:'rgba(56,70,98,.11)'},
 P:{filter:'saturate(1.90) brightness(.88) contrast(.96)',wash:'rgba(56,70,98,.14)'}
}
const mutedDefault={filter:'saturate(1.55) brightness(.84) contrast(.94)',wash:'rgba(56,70,98,.20)'}

export function getMutedSprite(key){
 const cached=mutedSprites.get(key)
 if(cached)return cached
 const image=sprites.get(key)
 if(!image)return // A late download can still populate the cache.
 const canvas=document.createElement('canvas')
 canvas.width=image.naturalWidth
 canvas.height=image.naturalHeight
 const ctx=canvas.getContext('2d')
 const look=mutedLook[key.slice(-1)]||mutedDefault
 // Old iOS Safari has no ctx.filter (typeof is 'undefined'). The sprite must
 // still be drawn, otherwise the whole cannon disappears from the rear rows:
 // only the cooling wash is lost there.
 let filtered=false
 if(typeof ctx.filter==='string'){
  try{
   ctx.filter=look.filter
   ctx.drawImage(image,0,0)
   ctx.filter='none'
   filtered=true
  }catch{
   try{ctx.filter='none'}catch{}
  }
 }
 if(!filtered)ctx.drawImage(image,0,0)
 ctx.globalCompositeOperation='source-atop'
 ctx.fillStyle=look.wash
 ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.globalCompositeOperation='source-over'
 mutedSprites.set(key,canvas)
 return canvas
}

const names=[
 ...['cube','belt','hint','extra','shuffle','magnet','logo'].map(name=>'icon_'+name),
 ...Object.keys(palette).flatMap(c=>['cannon34_'+c,'cannontop_'+c]),
 'cannon34_hidden'
]

function load(name){
 return new Promise((resolve,reject)=>{
  const image=new Image()
  image.onload=()=>{
   sprites.set(name,image)
   resolve()
  }
  image.onerror=reject
  image.src='assets/'+name+'.webp'
 })
}

async function preloadAssets(){
 // Slow images can still replace the fallback on a later frame.
 let timer
 await Promise.race([
  Promise.allSettled(names.map(load)),
  new Promise(resolve=>{timer=setTimeout(resolve,2500)})
 ])
 clearTimeout(timer)
}

// Start fetching in parallel with the rest of the module graph. The entry
// point imports the same module, so there is only one batch of requests.
export const assetsReady=preloadAssets().catch(()=>{})
