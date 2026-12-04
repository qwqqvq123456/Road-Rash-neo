// Native movie selection lives in pc-videos; this is only the browser host.
export class PCVideoPlayer{
 constructor({root=document.body}={}){
  this.element=document.createElement('section');this.element.className='pc-movie';this.element.hidden=true;
  this.element.setAttribute('aria-label','Road Rash 原版过场');
  this.element.innerHTML='<div class="pc-movie-frame"><video playsinline preload="none"></video></div><div class="pc-movie-controls"><button type="button" data-movie-play hidden>Play</button><button type="button" data-movie-skip>Skip / 跳过</button></div>';
  root.appendChild(this.element);this.video=this.element.querySelector('video');this.epoch=0;
  this.playButton=this.element.querySelector('[data-movie-play]');
  this.element.querySelector('[data-movie-skip]').onclick=()=>this.finish('skipped');
  this.playButton.onclick=()=>this.resume();
  this.video.onended=()=>this.finish('ended');this.video.onerror=()=>this.finish('error');
  this.video.onplaying=()=>{this.playButton.hidden=true;};
  this.video.onclick=()=>this.finish('skipped');
  this.key=event=>{
   if(!this.active)return;
   if(event.metaKey||event.ctrlKey||event.altKey||event.code==='PrintScreen')return;
   event.preventDefault();event.stopImmediatePropagation();
  };
  this.keyUp=event=>{
   if(!this.active||event.metaKey||event.ctrlKey||event.altKey||event.code==='PrintScreen')return;
   event.preventDefault();event.stopImmediatePropagation();this.finish('skipped');
  };
  window.addEventListener('keydown',this.key,true);
  window.addEventListener('keyup',this.keyUp,true);
 }
 play(asset,{muted=false,layout='full'}={}){
  this.finish('cancelled');if(!asset)return Promise.resolve({reason:'unavailable'});
  this.active=true;this.epoch++;this.element.hidden=false;this.playButton.hidden=true;
  this.element.dataset.movieLayout=layout==='shop'?'shop':'full';this.element.dataset.movieFile=asset.file??'';
  document.body.classList.add('movie-active');this.previousFocus=document.activeElement;
  this.video.muted=muted;this.video.src=asset.url;
  const result=new Promise(resolve=>this.resolve=resolve);this.resume();return result;
 }
 resume(){
  if(!this.active)return;
  const epoch=this.epoch;
  this.video.play().catch(error=>{
   if(!this.active||epoch!==this.epoch)return;
   if(error.name==='NotAllowedError'){this.playButton.hidden=false;this.playButton.focus();}
   else this.finish('error');
  });
 }
 setMuted(value){this.video.muted=Boolean(value);}
 finish(reason='cancelled'){
  if(!this.active)return;
  this.active=false;this.epoch++;this.video.pause();this.video.removeAttribute('src');this.video.load();
  this.element.hidden=true;document.body.classList.remove('movie-active');
  const resolve=this.resolve;this.resolve=null;resolve?.({reason});
  if(this.previousFocus?.isConnected)this.previousFocus.focus({preventScroll:true});
 }
 dispose(){this.finish();window.removeEventListener('keydown',this.key,true);window.removeEventListener('keyup',this.keyUp,true);this.element.remove();}
}
