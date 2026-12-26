import {localize} from './i18n.js'
class LocalAdapter{
 async init(){}
 ready(){}
 gameplayStart(){}
 gameplayStop(){}
 whenReadyLang(){return Promise.resolve(null)}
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
const SDK_WAIT=6000
// The game draws its first frame long before the SDK answers. Every platform
// call is queued behind a single background promise, so startup never waits for
// the network. A missing or frozen SDK simply keeps the local behaviour.
class YandexAdapter extends LocalAdapter{
 constructor(){
  super()
  this.sdk=null
  this.pending=null
  this.readyAsked=false
  this.gameplayAsked=false
 }
 waitForSdk(){
  if(this.pending)return this.pending
  this.pending=(async()=>{
   try{
    const until=performance.now()+SDK_WAIT
    await new Promise(resolve=>{
     const check=()=>{
      if(window.YaGames?.init || document.readyState==='complete' || performance.now()>=until)return resolve()
      setTimeout(check,60)
     }
     check()
    })
    if(!window.YaGames?.init)return null
    const sdk=await Promise.race([
     Promise.resolve().then(()=>window.YaGames.init()),
     new Promise(resolve=>setTimeout(()=>resolve(null),SDK_WAIT))
    ])
    if(!sdk)return null
    this.sdk=sdk
    if(this.readyAsked)this.markReady()
    if(this.gameplayAsked)this.startGameplay()
    return sdk
   }catch{return null}
  })()
  return this.pending
 }
 init(){return this.waitForSdk()}
 markReady(){try{this.sdk?.features?.LoadingAPI?.ready?.()}catch{}}
 startGameplay(){try{this.sdk?.features?.GameplayAPI?.start?.()}catch{}}
 stopGameplay(){try{this.sdk?.features?.GameplayAPI?.stop?.()}catch{}}
 ready(){
  this.readyAsked=true
  if(this.sdk)this.markReady()
  else this.waitForSdk()
 }
 gameplayStart(){
  this.gameplayAsked=true
  if(this.sdk)this.startGameplay()
  else this.waitForSdk()
 }
 gameplayStop(){
  this.gameplayAsked=false
  if(this.sdk)this.stopGameplay()
 }
 whenReadyLang(){
  if(this.sdk)return Promise.resolve(this.sdk.environment?.i18n?.lang||null)
  return this.waitForSdk().then(sdk=>sdk?.environment?.i18n?.lang||null)
 }
 getLang(){return this.sdk?.environment?.i18n?.lang||super.getLang()}
 async ad(method,reward,cancel){
  const sdk=this.sdk||await this.waitForSdk()
  if(!sdk?.adv?.[method])return cancel?.('noAd')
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
    sdk.adv[method]({callbacks:{
     onRewarded:()=>{earned=true},onClose:()=>finish(false),onError:fail,onOffline:fail
    }})?.catch?.(fail)
   }catch{fail()}
  })
 }
 async showInterstitial(){
  const sdk=this.sdk||await this.waitForSdk()
  if(!sdk?.adv?.showFullscreenAdv)return
  return this.ad('showFullscreenAdv')
 }
 async showRewarded(cb,cancel){
  const sdk=this.sdk||await this.waitForSdk()
  if(!sdk?.adv?.showRewardedVideo)return super.showRewarded(cb,cancel)
  return this.ad('showRewardedVideo',cb,cancel)
 }
 get hasSdk(){return !!this.sdk}
}
// One adapter for every host: it upgrades itself when the platform answers.
export const PlatformAdapter=new YandexAdapter()
