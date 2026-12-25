import {palette} from './config.js'

export const sprites=new Map()
const mutedSprites=new Map()

export function getMutedSprite(key){
 const cached=mutedSprites.get(key)
 if(cached)return cached
 const image=sprites.get(key)
 if(!image)return // A late download can still populate the cache.
 const canvas=document.createElement('canvas')
 canvas.width=image.naturalWidth
 canvas.height=image.naturalHeight
 const ctx=canvas.getContext('2d')
 ctx.drawImage(image,0,0)
 // Mix in cool grey without changing the original alpha at the edges.
 ctx.globalCompositeOperation='source-atop'
 ctx.fillStyle='rgba(48,61,80,.42)'
 ctx.fillRect(0,0,canvas.width,canvas.height)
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

export async function preloadAssets(){
 // Slow images can still replace the fallback on a later frame.
 let timer
 await Promise.race([
  Promise.allSettled(names.map(load)),
  new Promise(resolve=>{timer=setTimeout(resolve,2500)})
 ])
 clearTimeout(timer)
}
