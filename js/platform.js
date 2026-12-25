import {localize} from './i18n.js'
class LocalAdapter{
 async init(){}
 ready(){}
 gameplayStart(){}
 gameplayStop(){}
 async showInterstitial(){}
 async showRewarded(onRewarded,onCancel){
  if(!['127.0.0.1','localhost'].includes(location.hostname) || window.YaGames)return onCancel('noAd')
  const l=localize(this.getLang())
  return new Promise(resolve=>{
   const dialog=document.createElement('dialog')
   const title=document.createElement('strong'),text=document.createElement('p')
   const meter=document.createElement('div'),button=document.createElement('button')
   title.textContent=l.adTitle;text.textContent=l.adWait;button.textContent=l.cancel
   dialog.append(title,text,meter,button)
   document.body.append(dialog)
   let finished=false
   const finish=reward=>{
    if(finished)return
    finished=true
    clearTimeout(timer)
    dialog.close()
    dialog.remove()
    if(reward)onRewarded()
    else onCancel()
    resolve()
   }
   const timer=setTimeout(()=>finish(true),1200)
   button.onclick=dialog.oncancel=()=>finish(false)
   dialog.showModal()
  })
 }
 loadProgress(){
  try{return JSON.parse(localStorage.getItem('pixel-flow.v1'))||{}}catch{return {}}
 }
 saveProgress(data){
  try{localStorage.setItem('pixel-flow.v1',JSON.stringify(data))}catch{}
 }
 getLang(){return navigator.language.split('-')[0]}
}
class YandexAdapter extends LocalAdapter{
 async init(){
  try{this.sdk=await Promise.race([window.YaGames.init(),new Promise(r=>setTimeout(r,3500))])}catch{}
 }
 ready(){try{this.sdk?.features?.LoadingAPI?.ready()}catch{}}
 gameplayStart(){try{this.sdk?.features?.GameplayAPI?.start()}catch{}}
 gameplayStop(){try{this.sdk?.features?.GameplayAPI?.stop()}catch{}}
 getLang(){return this.sdk?.environment?.i18n?.lang||super.getLang()}
 async ad(method,reward,cancel){
  if(!this.sdk?.adv?.[method])return cancel?.('noAd')
  return new Promise(resolve=>{
   let earned=false,done=false
   const finish=error=>{
    if(done)return
    done=true
    if(earned && !error)reward?.()
    else cancel?.(error?'noAd':null)
    resolve()
   }
   const fail=()=>finish(true)
   try{
    this.sdk.adv[method]({callbacks:{
     onRewarded:()=>{earned=true},onClose:()=>finish(false),onError:fail,onOffline:fail
    }})?.catch?.(fail)
   }catch{fail()}
  })
 }
 showInterstitial(){return this.ad('showFullscreenAdv')}
 showRewarded(cb,cancel){return this.ad('showRewardedVideo',cb,cancel)}
}
export const PlatformAdapter=window.YaGames?new YandexAdapter():new LocalAdapter()