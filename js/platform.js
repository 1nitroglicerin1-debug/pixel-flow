import {localize,normalizeLang} from './i18n.js'
import {levels} from './levels.js'
const KEY='pixel-flow.v1'
class LocalAdapter{
 async init(){}
 ready(){}
 gameplayStart(){}
 gameplayStop(){}
  // Без платформы платформенной паузы и баннеров не бывает: подписка пустая.
  onPlatformPause(){}
  get platformPaused(){return false}
  async showBanner(){return false}
  async hideBanner(){}
 whenReadyLang(){return Promise.resolve(null)}
 async showInterstitial(){return false}
 async showRewarded(onRewarded,onCancel){
  if(!['127.0.0.1','localhost'].includes(location.hostname) || window.YaGames){onCancel?.('noAd');return false}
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
    else onCancel?.()
    resolve(reward===true)
   }
   const timer=setTimeout(()=>finish(true),1200)
   button.onclick=dialog.oncancel=()=>finish(false)
   dialog.showModal()
  })
 }
 // A save file is untrusted input: a single wrong type used to throw inside
 // unlock() and leave the board blank. Everything is coerced here instead.
 loadProgress(){return sanitizeProgress(this.readProgress())}
 readProgress(){
  try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}
 }
 saveProgress(data){
  try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}
 }
 getLang(){return navigator.language.split('-')[0]}
}
export function sanitizeProgress(raw){
 const data=raw && typeof raw==='object' && !Array.isArray(raw)?raw:{}
 const out={}
 if(Array.isArray(data.completed)){
  out.completed=[...new Set(data.completed.filter(id=>Number.isInteger(id) && id>=0 && id<levels.length))]
 }else out.completed=[]
 out.level=Number.isInteger(data.level)?Math.min(Math.max(data.level,0),levels.length-1):0
 const charges=data.charges && typeof data.charges==='object' && !Array.isArray(data.charges)?data.charges:{}
 out.charges={}
 for(const [name,value] of Object.entries(charges)){
  if(typeof value==='number' && Number.isFinite(value) && value>=0)out.charges[name]=Math.floor(value)
 }
 out.sound=data.sound!==false
 out.guideDone=data.guideDone===true
 out.lang=normalizeLang(data.lang)
 const best=data.endlessBestWave
 out.endlessBestWave=typeof best==='number' && Number.isFinite(best) && best>=0?Math.floor(best):0
 const run=data.endlessCurrentRun
 out.endlessCurrentRun=run && typeof run==='object' && !Array.isArray(run) &&
  Number.isInteger(run.wave) && run.wave>=1 && Number.isInteger(run.runSeed) && run.runSeed>=0
  ?{runSeed:run.runSeed,wave:run.wave}:null
 if(data.mode==='endless')out.mode='endless'
 return out
}
const SDK_WAIT=6000
// A platform that never answers onClose/onError used to freeze `busy` forever.
const AD_WATCHDOG={rewarded:90000,fullscreen:45000}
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
   this.paused=false
   this.pauseHandlers=[]
   this.bannerWanted=null
  }
  // Платформа (Яндекс Игры) сама ставит игру на паузу: реклама, оверлей,
  // сворачивание вкладки. Подписка необязательна — старые SDK её не имеют.
  onPlatformPause(handler){
   if(typeof handler==='function')this.pauseHandlers.push(handler)
  }
  notifyPause(paused){
   if(this.paused===paused)return
   this.paused=paused
   if(paused)this.gameplayStop()
   for(const handler of this.pauseHandlers){
    try{handler(paused)}catch{}
   }
  }
  subscribePause(sdk){
   try{
    if(typeof sdk?.on!=='function')return
    sdk.on('game_api_pause',()=>this.notifyPause(true))
    sdk.on('game_api_resume',()=>this.notifyPause(false))
   }catch{}
  }
  get platformPaused(){return this.paused}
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
    this.subscribePause(sdk)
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
 // Single funnel for every platform ad: the promise resolves to true only when
 // the ad really opened and closed, so the caller never burns a cooldown on
 // an offline/error/watchdog path.
 async ad(method,reward,cancel,watchdog=AD_WATCHDOG.rewarded){
  const sdk=this.sdk||await this.waitForSdk()
  if(!sdk?.adv?.[method]){cancel?.('noAd');return false}
  return new Promise(resolve=>{
   let earned=false,closed=false,settled=false,timer=0
   // Idempotent finish: watchdog, callbacks and a late SDK event all funnel here
   // exactly once, so busy/sound/GameplayAPI are always restored.
   const finish=(error,timedOut=false)=>{
    if(settled)return
    settled=true
    clearTimeout(timer)
    if(timedOut)cancel?.('noAd')
    else if(earned && !error)reward?.()
    else cancel?.(error?'noAd':null)
    // A clean onClose without an error means the ad was really on screen. A
    // watchdog timeout and onError/onOffline never count as a shown ad.
    resolve(closed && !error && !timedOut)
   }
   const fail=()=>finish(true)
   // A hung ad never calls onClose/onError: the watchdog releases the game and
   // treats it as "no ad", never as a silent free reward.
   timer=setTimeout(()=>finish(true,true),watchdog)
   const callbacks={
    onOpen:()=>{},
    onRewarded:()=>{earned=true},
    onClose:()=>{closed=true;finish(false)},
    onError:fail,
    onOffline:fail
   }
   try{
    sdk.adv[method]({callbacks})?.catch?.(fail)
   }catch{fail()}
  })
 }
 async showInterstitial(){
  const sdk=this.sdk||await this.waitForSdk()
  if(!sdk?.adv?.showFullscreenAdv)return false
  return this.ad('showFullscreenAdv',null,null,AD_WATCHDOG.fullscreen)
 }
  // Sticky banner is best effort: any refusal, limit or missing method is a no-op.
  // The requested state is remembered before the SDK call, so a resize storm can
  // never spam show/hide while the network answer is still in flight.
  async showBanner(){
   if(this.bannerWanted===true)return true
   this.bannerWanted=true
   const sdk=this.sdk||await this.waitForSdk()
   try{
    const adv=sdk?.adv
    if(typeof adv?.showBannerAdv!=='function')return false
    if(typeof adv.getBannerAdvStatus==='function'){
     const status=await adv.getBannerAdvStatus()
     if(status?.stickyAdvIsShowing)return true
    }
    await adv.showBannerAdv()
    return true
   }catch{return false}
  }
  // hideBannerAdv is safe to call even when nothing is showing: the platform
  // answers with a reason instead of throwing, and the call is guarded anyway.
  async hideBanner(){
   this.bannerWanted=false
   const sdk=this.sdk||await this.waitForSdk()
   try{
    const adv=sdk?.adv
    if(typeof adv?.hideBannerAdv!=='function')return
    await adv.hideBannerAdv()
   }catch{}
  }
  async showRewarded(cb,cancel){
   // With a real platform present but no rewarded video method, cancel inside
   // the adapter instead of falling through to the local debug dialog.
   if(window.YaGames){
   const sdk=this.sdk||await this.waitForSdk()
   if(!sdk?.adv?.showRewardedVideo){cancel?.('noAd');return}
   return this.ad('showRewardedVideo',cb,cancel,AD_WATCHDOG.rewarded)
  }
  return super.showRewarded(cb,cancel)
 }
 get hasSdk(){return !!this.sdk}
}
// One adapter for every host: it upgrades itself when the platform answers.
export const PlatformAdapter=new YandexAdapter()
