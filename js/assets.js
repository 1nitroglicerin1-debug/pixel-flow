import {palette} from './config.js'

export const sprites=new Map()
const names=[
 ...['cube','belt','hint','extra','shuffle','magnet'].map(name=>'icon_'+name),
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
